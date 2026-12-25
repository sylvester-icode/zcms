"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { attendance } from "@/db/schema/attendance"; // adjust to your attendance schema path
import { auth } from "@/auth"; // your NextAuth v5 auth() helper

export type AttendanceActionState = {
  error?: string;
  success?: string;
};

export async function recordAttendance(
  _prevState: AttendanceActionState,
  formData: FormData
): Promise<AttendanceActionState> {
  try {
    const session = await auth();
    const currentUserId = session?.user?.id ? Number(session.user.id) : null;

    if (!currentUserId) {
      return { error: "Unauthorized. Please sign in to record attendance." };
    }

    const officerId = Number(formData.get("officerId"));
    const postId = Number(formData.get("postId"));

    if (!officerId || !postId) {
      return { error: "Please select both an officer and an assigned post." };
    }

    // Fetch officer details to populate the attendance snapshot fields
    const [officer] = await db
      .select({
        servicenumber: users.servicenumber,
        rank: users.rank,
        firstname: users.firstname,
        surname: users.surname,
        facility: users.facility,
      })
      .from(users)
      .where(eq(users.id, officerId))
      .limit(1);

    if (!officer) {
      return { error: "Selected officer was not found." };
    }

    if (!officer.facility) {
      return {
        error: `${officer.firstname} ${officer.surname} is not assigned to a facility yet.`,
      };
    }

    await db.insert(attendance).values({
      servicenumber: officer.servicenumber,
      rank: officer.rank,
      firstname: officer.firstname,
      surname: officer.surname,
      postId,
      facility: officer.facility,
      createdBy: currentUserId,
    });

    revalidatePath("/attendance");
    return {
      success: `Logged ${officer.firstname} ${officer.surname} (#${officer.servicenumber}).`,
    };
  } catch (err) {
    console.error("Error recording attendance:", err);
    return { error: "Failed to save attendance record. Please try again." };
  }
}

export async function updateAttendancePost(formData: FormData) {
  const session = await auth();
  const currentUserId = session?.user?.id ? Number(session.user.id) : null;
  if (!currentUserId) return;

  const attendanceId = Number(formData.get("attendanceId"));
  const postId = Number(formData.get("postId"));

  if (!attendanceId || !postId) return;

  await db
    .update(attendance)
    .set({
      postId,
      updatedBy: currentUserId,
      updatedAt: new Date(),
    })
    .where(eq(attendance.id, attendanceId));

  revalidatePath("/attendance");
}

export async function deleteAttendanceRecord(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) return;

  const attendanceId = Number(formData.get("attendanceId"));
  if (!attendanceId) return;

  await db.delete(attendance).where(eq(attendance.id, attendanceId));
  revalidatePath("/attendance");
}

