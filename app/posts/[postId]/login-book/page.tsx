import { Suspense } from "react";
import { connection } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { attendance, posts, postLoginBooks } from "@/db/schema/attendance";
import { auth } from "@/auth";
import SinglePostBookClient from "./SinglePostBookClient";

async function SinglePostBookLoader({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  await connection();

  const { postId: rawPostId } = await params;
  const postId = Number(rawPostId);

  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;

  if (!userId || !postId) {
    return (
      <div role="alert" className="alert alert-warning">
        <span>Invalid post or unauthorized session.</span>
      </div>
    );
  }

  const [currentUser, postRow] = await Promise.all([
    db
      .select({
        id: users.id,
        role: users.role,
        facility: users.facility,
        servicenumber: users.servicenumber,
        name: users.name,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
      .then((r) => r[0] ?? null),

    db
      .select({
        id: posts.id,
        name: posts.name,
        description: posts.description,
        facilityId: posts.facilityId,
        facilityName: facilities.name,
      })
      .from(posts)
      .innerJoin(facilities, eq(posts.facilityId, facilities.id))
      .where(eq(posts.id, postId))
      .limit(1)
      .then((r) => r[0] ?? null),
  ]);

  if (!currentUser || !postRow) {
    return (
      <div role="alert" className="alert alert-error">
        <span>Duty post not found.</span>
      </div>
    );
  }

  if (currentUser.facility !== postRow.facilityId) {
    return (
      <div role="alert" className="alert alert-error">
        <span>Access Denied. This post belongs to another facility.</span>
      </div>
    );
  }

  // Non-DO officers must be assigned to this post today in attendance
  if (currentUser.role !== "do") {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const deployment = await db
      .select({ id: attendance.id })
      .from(attendance)
      .where(
        and(
          eq(attendance.servicenumber, currentUser.servicenumber),
          eq(attendance.postId, postId),
          gte(attendance.createdAt, startOfToday)
        )
      )
      .limit(1)
      .then((r) => r[0] ?? null);

    if (!deployment) {
      return (
        <div role="alert" className="alert alert-warning">
          <span>
            You are not posted to <strong>{postRow.name}</strong> today. Ask
            your DO to log your attendance at this post first.
          </span>
        </div>
      );
    }
  }

  const entries = await db
    .select({
      id: postLoginBooks.id,
      officerId: postLoginBooks.officerId,
      officerName: users.name,
      officerServiceNumber: users.servicenumber,
      timeIn: postLoginBooks.timeIn,
      timeOut: postLoginBooks.timeOut,
      shift: postLoginBooks.shift,
      remarks: postLoginBooks.remarks,
    })
    .from(postLoginBooks)
    .innerJoin(users, eq(postLoginBooks.officerId, users.id))
    .where(eq(postLoginBooks.postId, postId))
    .orderBy(desc(postLoginBooks.timeIn))
    .limit(50);

  return (
    <SinglePostBookClient
      post={postRow}
      entries={entries}
      currentUserId={currentUser.id}
      isDo={currentUser.role === "do"}
    />
  );
}

export default function SinglePostLoginBookPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  return (
    <div className="min-h-screen bg-base-200 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          }
        >
          <SinglePostBookLoader params={params} />
        </Suspense>
      </div>
    </div>
  );
}
