import { Suspense } from "react";
import { connection } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { attendance, posts } from "@/db/schema/attendance";
import { auth } from "@/auth";
import AttendanceBoard from "./AttendanceBoard";
import MyAttendanceCard from "./MyAttendanceCard";

async function AttendanceDataLoader() {
  await connection();

  const session = await auth();
  const currentUserId = session?.user?.id ? Number(session.user.id) : null;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const currentUser = currentUserId
    ? await db
        .select({
          id: users.id,
          servicenumber: users.servicenumber,
          firstname: users.firstname,
          surname: users.surname,
          rank: users.rank,
          role: users.role,
          facility: users.facility,
        })
        .from(users)
        .where(eq(users.id, currentUserId))
        .limit(1)
        .then((rows) => rows[0] ?? null)
    : null;

  if (!currentUser) {
    return (
      <div role="alert" className="alert alert-warning">
        <span>Please sign in to view and record officer attendance.</span>
      </div>
    );
  }

  const isGlobalViewer =
    currentUser.role === "admin" || currentUser.role === "hr";

  if (!isGlobalViewer && !currentUser.facility) {
    return (
      <div role="alert" className="alert alert-warning">
        <span>
          Your account is not assigned to a facility yet. Contact HR or an
          Administrator.
        </span>
      </div>
    );
  }

  const facilityId = currentUser.facility!;

  const [myLogs, scopedOfficers, scopedPosts, scopedFacilities, todayLogs] =
    await Promise.all([
      db
        .select({
          id: attendance.id,
          postId: attendance.postId,
          postName: posts.name,
          facilityName: facilities.name,
          createdAt: attendance.createdAt,
        })
        .from(attendance)
        .innerJoin(posts, eq(attendance.postId, posts.id))
        .innerJoin(facilities, eq(attendance.facility, facilities.id))
        .where(eq(attendance.servicenumber, currentUser.servicenumber))
        .orderBy(desc(attendance.createdAt))
        .limit(15),

      isGlobalViewer
        ? db
            .select({
              id: users.id,
              servicenumber: users.servicenumber,
              rank: users.rank,
              firstname: users.firstname,
              surname: users.surname,
              facility: users.facility,
            })
            .from(users)
        : db
            .select({
              id: users.id,
              servicenumber: users.servicenumber,
              rank: users.rank,
              firstname: users.firstname,
              surname: users.surname,
              facility: users.facility,
            })
            .from(users)
            .where(eq(users.facility, facilityId)),

      isGlobalViewer
        ? db
            .select({
              id: posts.id,
              name: posts.name,
              facilityId: posts.facilityId,
            })
            .from(posts)
            .where(eq(posts.isActive, true))
        : db
            .select({
              id: posts.id,
              name: posts.name,
              facilityId: posts.facilityId,
            })
            .from(posts)
            .where(
              and(eq(posts.isActive, true), eq(posts.facilityId, facilityId))
            ),

      isGlobalViewer
        ? db
            .select({
              id: facilities.id,
              name: facilities.name,
            })
            .from(facilities)
        : db
            .select({
              id: facilities.id,
              name: facilities.name,
            })
            .from(facilities)
            .where(eq(facilities.id, facilityId)),

      db
        .select({
          id: attendance.id,
          servicenumber: attendance.servicenumber,
          rank: attendance.rank,
          firstname: attendance.firstname,
          surname: attendance.surname,
          postId: attendance.postId,
          postName: posts.name,
          facilityId: attendance.facility,
          facilityName: facilities.name,
          createdAt: attendance.createdAt,
        })
        .from(attendance)
        .innerJoin(posts, eq(attendance.postId, posts.id))
        .innerJoin(facilities, eq(attendance.facility, facilities.id))
        .where(
          isGlobalViewer
            ? gte(attendance.createdAt, startOfToday)
            : and(
                gte(attendance.createdAt, startOfToday),
                eq(attendance.facility, facilityId)
              )
        )
        .orderBy(desc(attendance.createdAt)),
    ]);

  const todayEntry = myLogs.find(
    (log) => new Date(log.createdAt) >= startOfToday
  );

  return (
    <div className="space-y-6">
      <MyAttendanceCard
        officer={currentUser}
        myLogs={myLogs}
        todayPostId={todayEntry?.postId ?? null}
        todayPostName={todayEntry?.postName ?? null}
      />

      <AttendanceBoard
        officers={scopedOfficers}
        posts={scopedPosts}
        facilities={scopedFacilities}
        todayLogs={todayLogs}
      />
    </div>
  );
}

export default function AttendancePage() {
  return (
    <div className="min-h-screen bg-base-200 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            Daily Officer Attendance
          </h1>
          <p className="text-sm text-base-content/70">
            Record duty check-ins and manage facility post deployments
          </p>
        </div>

        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          }
        >
          <AttendanceDataLoader />
        </Suspense>
      </div>
    </div>
  );
}
