import { redirect } from "next/navigation";
import { eq, and, asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { posts, postLoginBooks } from "@/db/schema/attendance";
import { auth } from "@/auth";
import PostLoginBookClient from "./PostLoginBookClient";

const ALLOWED_ROLES = new Set([
  "gate_keeper",
  "reception",
  "do",
  "hr",
  "admin",
]);

export default async function PostLoginBookPage() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const username = session?.user?.email ?? null;
  if (!userId && !username) redirect("/login");

  const [actor] = await db
    .select({
      id: users.id,
      role: users.role,
      facilityId: users.facility,
      facilityName: facilities.name,
      facilityType: facilities.type,
    })
    .from(users)
    .leftJoin(facilities, eq(users.facility, facilities.id))
    .where(userId ? eq(users.id, userId) : eq(users.username, username!))
    .limit(1);

  if (!actor || !ALLOWED_ROLES.has(actor.role)) redirect("/login");

  const isGlobal =
    actor.role === "admin" ||
    actor.role === "hr" ||
    actor.facilityType === "headquarters";
  const canAssignOthers = isGlobal || actor.role === "do";

  const [activePosts, officerList, rawEntries] = await Promise.all([
    db
      .select({
        id: posts.id,
        name: posts.name,
        facilityId: posts.facilityId,
      })
      .from(posts)
      .where(
        isGlobal
          ? eq(posts.isActive, true)
          : and(
              eq(posts.isActive, true),
              eq(posts.facilityId, actor.facilityId ?? -1)
            )
      )
      .orderBy(asc(posts.name)),

    db
      .select({
        id: users.id,
        servicenumber: users.servicenumber,
        firstname: users.firstname,
        surname: users.surname,
        facility: users.facility,
      })
      .from(users)
      .where(
        isGlobal ? undefined : eq(users.facility, actor.facilityId ?? -1)
      )
      .orderBy(asc(users.surname)),

    db
      .select({
        id: postLoginBooks.id,
        postId: postLoginBooks.postId,
        postName: posts.name,
        facilityId: postLoginBooks.facilityId,
        facilityName: facilities.name,
        officerId: users.id,
        officerServiceNumber: users.servicenumber,
        officerName: users.name,
        officerRank: users.rank,
        timeIn: postLoginBooks.timeIn,
        timeOut: postLoginBooks.timeOut,
        shift: postLoginBooks.shift,
        remarks: postLoginBooks.remarks,
      })
      .from(postLoginBooks)
      .innerJoin(posts, eq(postLoginBooks.postId, posts.id))
      .innerJoin(users, eq(postLoginBooks.officerId, users.id))
      .leftJoin(facilities, eq(postLoginBooks.facilityId, facilities.id))
      .where(
        isGlobal
          ? undefined
          : eq(postLoginBooks.facilityId, actor.facilityId ?? -1)
      )
      .orderBy(desc(postLoginBooks.timeIn))
      .limit(100),
  ]);

  const entries = rawEntries.map((e) => ({
    ...e,
    facilityName: e.facilityName ?? "Unassigned Facility",
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Post Login &amp; Occurrence Book
        </h1>
        <p className="text-sm text-base-content/70">
          {isGlobal
            ? "All Correctional Facilities — Republic of Zambia"
            : `Station: ${actor.facilityName ?? "Assigned Facility"}`}
        </p>
      </div>

      <PostLoginBookClient
        entries={entries}
        posts={activePosts}
        officers={officerList}
        currentUserId={actor.id}
        canAssignOthers={canAssignOthers}
      />
    </div>
  );
}
