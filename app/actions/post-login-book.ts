"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gte, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { attendance, posts, postLoginBooks } from "@/db/schema/attendance"; // adjust to your schema path
import { auth } from "@/auth";

export type PostBookState = {
  error?: string;
  success?: string;
};

export type LoginBookActionState = PostBookState;

async function getCurrentUser() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId) return null;

  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      facility: users.facility,
      servicenumber: users.servicenumber,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}

async function verifyOfficerAccessToPost(postId: number) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized. Please sign in." };

  const [post] = await db
    .select({
      id: posts.id,
      name: posts.name,
      facilityId: posts.facilityId,
      isActive: posts.isActive,
    })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post || !post.isActive) {
    return { error: "This duty post does not exist or is inactive." };
  }

  // Must belong to the same facility
  if (user.facility !== post.facilityId) {
    return { error: "You do not belong to this post's facility." };
  }

  // DOs of that facility have access; other officers must be deployed to this post today
  if (user.role !== "do") {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [deployment] = await db
      .select({ id: attendance.id })
      .from(attendance)
      .where(
        and(
          eq(attendance.servicenumber, user.servicenumber),
          eq(attendance.postId, postId),
          gte(attendance.createdAt, startOfToday)
        )
      )
      .limit(1);

    if (!deployment) {
      return {
        error: "Access denied. You are not posted to this duty location today.",
      };
    }
  }

  return { user, post };
}

// --- Post-Specific Actions (used by /posts/[postId]/login-book) ---

export async function signIntoSpecificPost(
  _prevState: PostBookState,
  formData: FormData
): Promise<PostBookState> {
  try {
    const postId = Number(formData.get("postId"));
    const shift = (formData.get("shift") as string)?.trim() || "Day";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!postId) {
      return { error: "Invalid duty post." };
    }

    const access = await verifyOfficerAccessToPost(postId);
    if ("error" in access) {
      return { error: access.error };
    }

    // Prevent signing in twice without signing off
    const [openEntry] = await db
      .select({ id: postLoginBooks.id })
      .from(postLoginBooks)
      .where(
        and(
          eq(postLoginBooks.postId, postId),
          eq(postLoginBooks.officerId, access.user.id),
          isNull(postLoginBooks.timeOut)
        )
      )
      .limit(1);

    if (openEntry) {
      return {
        error: "You are already signed into this post. Sign off first.",
      };
    }

    await db.insert(postLoginBooks).values({
      postId: access.post.id,
      facilityId: access.post.facilityId,
      officerId: access.user.id,
      shift,
      remarks,
    });

    revalidatePath(`/posts/${postId}/login-book`);
    revalidatePath("/post-login-book");
    return { success: `Signed into ${access.post.name} (${shift} shift).` };
  } catch (err) {
    console.error("Failed to sign into post:", err);
    return { error: "Failed to record post sign-in. Please try again." };
  }
}

export async function signOutOfSpecificPost(formData: FormData) {
  const entryId = Number(formData.get("entryId"));
  const postId = Number(formData.get("postId"));
  const closingRemarks = (formData.get("closingRemarks") as string)?.trim();

  if (!entryId || !postId) return;

  const access = await verifyOfficerAccessToPost(postId);
  if ("error" in access) return;

  const [entry] = await db
    .select({
      id: postLoginBooks.id,
      officerId: postLoginBooks.officerId,
      remarks: postLoginBooks.remarks,
    })
    .from(postLoginBooks)
    .where(eq(postLoginBooks.id, entryId))
    .limit(1);

  if (!entry) return;

  // Only the officer who signed in or the facility DO can sign off
  if (access.user.role !== "do" && entry.officerId !== access.user.id) return;

  const updatedRemarks = closingRemarks
    ? entry.remarks
      ? `${entry.remarks} | Sign-off: ${closingRemarks}`
      : `Sign-off: ${closingRemarks}`
    : entry.remarks;

  await db
    .update(postLoginBooks)
    .set({
      timeOut: new Date(),
      remarks: updatedRemarks,
      updatedAt: new Date(),
    })
    .where(eq(postLoginBooks.id, entryId));

  revalidatePath(`/posts/${postId}/login-book`);
  revalidatePath("/post-login-book");
}

// --- General Login Book Actions (used by /post-login-book) ---

export async function signInToPost(
  _prevState: LoginBookActionState,
  formData: FormData
): Promise<LoginBookActionState> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return { error: "Unauthorized. Please sign in." };
    }

    const isGlobal =
      currentUser.role === "admin" || currentUser.role === "hr";
    const isSupervisor = isGlobal || currentUser.role === "do";

    const postId = Number(formData.get("postId"));
    const shift = (formData.get("shift") as string)?.trim() || "Day";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    const requestedOfficerId = Number(formData.get("officerId"));
    const targetOfficerId =
      isSupervisor && requestedOfficerId ? requestedOfficerId : currentUser.id;

    if (!postId) {
      return { error: "Please select a duty post." };
    }

    const [post] = await db
      .select({
        id: posts.id,
        name: posts.name,
        facilityId: posts.facilityId,
        isActive: posts.isActive,
      })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);

    if (!post || !post.isActive) {
      return { error: "Selected post is invalid or inactive." };
    }

    if (!isGlobal && post.facilityId !== currentUser.facility) {
      return {
        error: "You can only sign into posts at your assigned facility.",
      };
    }

    const [existingOpenEntry] = await db
      .select({ id: postLoginBooks.id })
      .from(postLoginBooks)
      .where(
        and(
          eq(postLoginBooks.officerId, targetOfficerId),
          isNull(postLoginBooks.timeOut)
        )
      )
      .limit(1);

    if (existingOpenEntry) {
      return {
        error:
          "This officer is already signed into an active post. Sign off first.",
      };
    }

    await db.insert(postLoginBooks).values({
      postId: post.id,
      facilityId: post.facilityId,
      officerId: targetOfficerId,
      shift,
      remarks,
    });

    revalidatePath("/post-login-book");
    revalidatePath(`/posts/${post.id}/login-book`);
    return { success: `Signed into ${post.name} (${shift} shift).` };
  } catch (err) {
    console.error("Failed to sign into post:", err);
    return { error: "Failed to record post sign-in. Please try again." };
  }
}

export async function signOutFromPost(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return;

  const entryId = Number(formData.get("entryId"));
  const closingRemarks = (formData.get("closingRemarks") as string)?.trim();
  if (!entryId) return;

  const [entry] = await db
    .select({
      id: postLoginBooks.id,
      postId: postLoginBooks.postId,
      officerId: postLoginBooks.officerId,
      facilityId: postLoginBooks.facilityId,
      remarks: postLoginBooks.remarks,
    })
    .from(postLoginBooks)
    .where(eq(postLoginBooks.id, entryId))
    .limit(1);

  if (!entry) return;

  const isGlobal =
    currentUser.role === "admin" || currentUser.role === "hr";
  const isFacilityDo =
    currentUser.role === "do" && entry.facilityId === currentUser.facility;
  const isOwner = entry.officerId === currentUser.id;

  if (!isGlobal && !isFacilityDo && !isOwner) return;

  const updatedRemarks = closingRemarks
    ? entry.remarks
      ? `${entry.remarks} | Sign-off: ${closingRemarks}`
      : `Sign-off: ${closingRemarks}`
    : entry.remarks;

  await db
    .update(postLoginBooks)
    .set({
      timeOut: new Date(),
      remarks: updatedRemarks,
      updatedAt: new Date(),
    })
    .where(eq(postLoginBooks.id, entryId));

  revalidatePath("/post-login-book");
  revalidatePath(`/posts/${entry.postId}/login-book`);
}
