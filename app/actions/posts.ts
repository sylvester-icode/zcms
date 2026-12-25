"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { posts } from "@/db/schema/attendance"; // adjust if posts is in a separate schema file
import { auth } from "@/auth";

export type PostActionState = {
  error?: string;
  success?: string;
};

async function getCurrentOfficer() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId) return null;

  const [officer] = await db
    .select({
      id: users.id,
      role: users.role,
      facility: users.facility,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return officer ?? null;
}

export async function createPost(
  _prevState: PostActionState,
  formData: FormData
): Promise<PostActionState> {
  try {
    const officer = await getCurrentOfficer();
    if (!officer) {
      return { error: "Unauthorized. Please sign in." };
    }

    const canManage =
      officer.role === "admin" ||
      officer.role === "hr" ||
      officer.role === "do";

    if (!canManage) {
      return { error: "You do not have permission to create duty posts." };
    }

    const isGlobal = officer.role === "admin" || officer.role === "hr";
    const name = (formData.get("name") as string)?.trim();
    const description = (formData.get("description") as string)?.trim() || null;
    const requestedFacilityId = Number(formData.get("facilityId"));

    // Lock DOs to their own assigned facility
    const targetFacilityId = isGlobal ? requestedFacilityId : officer.facility;

    if (!name || !targetFacilityId) {
      return { error: "Please provide a post name and facility." };
    }

    await db.insert(posts).values({
      name,
      description,
      facilityId: targetFacilityId,
      isActive: true,
      createdBy: officer.id,
    });

    revalidatePath("/posts");
    revalidatePath("/attendance");
    revalidatePath("/post-login-book");
    return { success: `Duty post "${name}" created.` };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("facility_post_name_idx") || message.includes("unique")) {
      return { error: "A duty post with that name already exists in this facility." };
    }
    console.error("Failed to create post:", err);
    return { error: "Failed to create duty post. Please try again." };
  }
}

export async function togglePostStatus(formData: FormData) {
  const officer = await getCurrentOfficer();
  if (!officer) return;

  const isGlobal = officer.role === "admin" || officer.role === "hr";
  if (!isGlobal && officer.role !== "do") return;

  const postId = Number(formData.get("postId"));
  const nextActive = formData.get("isActive") === "true";

  if (!postId) return;

  await db
    .update(posts)
    .set({
      isActive: nextActive,
      updatedAt: new Date(),
    })
    .where(
      isGlobal
        ? eq(posts.id, postId)
        : and(eq(posts.id, postId), eq(posts.facilityId, officer.facility!))
    );

  revalidatePath("/posts");
  revalidatePath("/attendance");
  revalidatePath("/post-login-book");
}

export async function deletePost(formData: FormData) {
  const officer = await getCurrentOfficer();
  if (!officer) return;

  const isGlobal = officer.role === "admin" || officer.role === "hr";
  if (!isGlobal && officer.role !== "do") return;

  const postId = Number(formData.get("postId"));
  if (!postId) return;

  try {
    await db
      .delete(posts)
      .where(
        isGlobal
          ? eq(posts.id, postId)
          : and(eq(posts.id, postId), eq(posts.facilityId, officer.facility!))
      );

    revalidatePath("/posts");
    revalidatePath("/attendance");
    revalidatePath("/post-login-book");
  } catch (err) {
    console.error("Cannot delete post in use:", err);
  }
}
