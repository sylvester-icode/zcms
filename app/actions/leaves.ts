"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  officerLeaves,
  leaveTypeEnum,
  leaveStatusEnum,
} from "@/db/schema/leaves";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { auth } from "@/auth";

const LEAVE_VIEW_ROLES = new Set(["hr", "do", "admin", "gate_keeper", "reception"]);
const LEAVE_APPROVE_ROLES = new Set(["hr", "do", "admin"]);

export type LeaveActionResult = {
  success: boolean;
  message: string;
} | null;

export async function getLeaveActor() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const username = session?.user?.email ?? null;
  if (!userId && !username) return null;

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

  if (!actor || !LEAVE_VIEW_ROLES.has(actor.role)) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canApprove: LEAVE_APPROVE_ROLES.has(actor.role),
  };
}

export async function getOfficerLeaves() {
  const actor = await getLeaveActor();
  if (!actor) return [];

  const targetOfficer = alias(users, "leave_officer");
  const approver = alias(users, "leave_approver");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(officerLeaves.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: officerLeaves.id,
      officerId: targetOfficer.id,
      officerName: targetOfficer.name,
      serviceNumber: targetOfficer.servicenumber,
      rank: targetOfficer.rank,
      facilityName: facilities.name,
      leaveType: officerLeaves.leaveType,
      startDate: officerLeaves.startDate,
      endDate: officerLeaves.endDate,
      daysCount: officerLeaves.daysCount,
      reason: officerLeaves.reason,
      status: officerLeaves.status,
      decisionRemarks: officerLeaves.decisionRemarks,
      approvedByName: approver.name,
      createdAt: officerLeaves.createdAt,
    })
    .from(officerLeaves)
    .innerJoin(targetOfficer, eq(officerLeaves.officerId, targetOfficer.id))
    .leftJoin(facilities, eq(officerLeaves.facilityId, facilities.id))
    .leftJoin(approver, eq(officerLeaves.approvedById, approver.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(officerLeaves.status), desc(officerLeaves.startDate));
}

export async function getOfficersWithLeaveBalance() {
  const actor = await getLeaveActor();
  if (!actor) return [];

  const currentYear = new Date().getFullYear();
  const yearStart = `${currentYear}-01-01`;

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(users.facility, actor.facilityId));
  }

  return await db
    .select({
      id: users.id,
      name: users.name,
      servicenumber: users.servicenumber,
      rank: users.rank,
      facilityId: users.facility,
      facilityName: facilities.name,
      annualDaysUsed: sql<number>`COALESCE((
        SELECT SUM(${officerLeaves.daysCount})::int
        FROM ${officerLeaves}
        WHERE ${officerLeaves.officerId} = ${users.id}
          AND ${officerLeaves.leaveType} IN ('vacation', 'local_leave', 'occasional_leave')
          AND ${officerLeaves.status} IN ('approved', 'completed')
          AND ${officerLeaves.startDate} >= ${yearStart}
      ), 0)`,
    })
    .from(users)
    .leftJoin(facilities, eq(users.facility, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(users.name));
}


export async function submitOfficerLeave(
  _prevState: LeaveActionResult,
  formData: FormData
): Promise<LeaveActionResult> {
  const actor = await getLeaveActor();
  if (!actor) return { success: false, message: "Unauthorized." };

  const officerIdRaw = Number(formData.get("officerId"));
  const officerId = actor.canApprove && officerIdRaw ? officerIdRaw : actor.id;
  const leaveType = formData.get(
    "leaveType"
  ) as (typeof leaveTypeEnum.enumValues)[number];
  const startDate = String(formData.get("startDate") || "").trim();
  const endDate = String(formData.get("endDate") || "").trim();
  const reason = String(formData.get("reason") || "").trim();

  if (!officerId || !leaveType || !startDate || !endDate || !reason) {
    return {
      success: false,
      message: "Officer, leave type, start/end dates, and reason are required.",
    };
  }

  const sParts = startDate.split("-").map(Number);
  const eParts = endDate.split("-").map(Number);
  const startUtc = Date.UTC(sParts[0], sParts[1] - 1, sParts[2]);
  const endUtc = Date.UTC(eParts[0], eParts[1] - 1, eParts[2]);
  const msPerDay = 1000 * 60 * 60 * 24;

  if (endUtc < startUtc) {
    return {
      success: false,
      message: "End date cannot be earlier than start date.",
    };
  }

  const daysCount = Math.round((endUtc - startUtc) / msPerDay) + 1;

  const [officer] = await db
    .select({ id: users.id, facility: users.facility })
    .from(users)
    .where(eq(users.id, officerId))
    .limit(1);

  if (!officer || !officer.facility) {
    return {
      success: false,
      message: "Officer must be assigned to a facility before applying for leave.",
    };
  }

  if (!actor.isHeadquarters && officer.facility !== actor.facilityId) {
    return { success: false, message: "Officer belongs to another facility." };
  }

  try {
    await db.insert(officerLeaves).values({
      officerId: officer.id,
      facilityId: officer.facility,
      leaveType,
      startDate,
      endDate,
      daysCount,
      reason,
      status: "pending",
      requestedById: actor.id,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Database error";
    return { success: false, message: `Failed to submit leave: ${msg}` };
  }

  revalidatePath("/leaves");
  return {
    success: true,
    message: `Record submitted (${daysCount} day${daysCount === 1 ? "" : "s"}).`,
  };
}

export async function decideOfficerLeave(formData: FormData) {
  const actor = await getLeaveActor();
  if (!actor || !actor.canApprove) return;

  const leaveId = Number(formData.get("leaveId"));
  const status = formData.get(
    "status"
  ) as (typeof leaveStatusEnum.enumValues)[number];
  const decisionRemarks =
    String(formData.get("decisionRemarks") || "").trim() || null;

  if (!leaveId || (status !== "approved" && status !== "rejected")) return;

  const [record] = await db
    .select({ id: officerLeaves.id, facilityId: officerLeaves.facilityId })
    .from(officerLeaves)
    .where(eq(officerLeaves.id, leaveId))
    .limit(1);

  if (!record) return;
  if (!actor.isHeadquarters && record.facilityId !== actor.facilityId) return;

  await db
    .update(officerLeaves)
    .set({
      status,
      decisionRemarks,
      approvedById: actor.id,
      updatedAt: new Date(),
    })
    .where(eq(officerLeaves.id, leaveId));

  revalidatePath("/leaves");
}
