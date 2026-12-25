import { Suspense } from "react";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { posts } from "@/db/schema/attendance";
import { auth } from "@/auth";
import PostsManager from "./PostsManager";

async function PostsDataLoader() {
  await connection();

  const session = await auth();
  const currentUserId = session?.user?.id ? Number(session.user.id) : null;

  const currentUser = currentUserId
    ? await db
        .select({
          id: users.id,
          role: users.role,
          facility: users.facility,
        })
        .from(users)
        .where(eq(users.id, currentUserId))
        .limit(1)
        .then((rows) => rows[0] ?? null)
    : null;

  if (!currentUser || currentUser.role !== "do") {
    return (
      <div role="alert" className="alert alert-error">
        <span>Access Denied. Only Duty Officers (DO) can manage facility posts.</span>
      </div>
    );
  }

  if (!currentUser.facility) {
    return (
      <div role="alert" className="alert alert-warning">
        <span>
          Your account is not assigned to a facility yet. Contact HR or an
          Administrator.
        </span>
      </div>
    );
  }

  const facilityId = currentUser.facility;

  const [facilityRow, facilityPosts] = await Promise.all([
    db
      .select({ id: facilities.id, name: facilities.name })
      .from(facilities)
      .where(eq(facilities.id, facilityId))
      .limit(1)
      .then((rows) => rows[0] ?? null),

    db
      .select({
        id: posts.id,
        name: posts.name,
        description: posts.description,
        isActive: posts.isActive,
      })
      .from(posts)
      .where(eq(posts.facilityId, facilityId))
      .orderBy(asc(posts.name)),
  ]);

  return (
    <PostsManager
      facilityName={facilityRow?.name ?? "Assigned Facility"}
      dutyPosts={facilityPosts}
    />
  );
}

export default function PostsPage() {
  return (
    <div className="min-h-screen bg-base-200 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            Facility Duty Posts
          </h1>
          <p className="text-sm text-base-content/70">
            Configure guard posts and deployment locations for your station
          </p>
        </div>

        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          }
        >
          <PostsDataLoader />
        </Suspense>
      </div>
    </div>
  );
}
