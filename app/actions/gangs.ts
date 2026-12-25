"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { gangs } from "@/db/schema/gangs";
import { inmates } from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const GANG_ROLES = new Set(["reception", "do", "admin"]);
const GANG_APPROVE_ROLES = new Set(["do", "admin"]);

export async function getGangActor() {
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

  if (!actor || !GANG_ROLES.has(actor.role)) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canApprove: GANG_APPROVE_ROLES.has(actor.role),
  };
}

export async function getGangs() {
  const actor = await getGangActor();
  if (!actor) return [];

  const assignedOfficer = alias(users, "gang_officer");
  const approver = alias(users, "gang_approver");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(gangs.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: gangs.id,
      gangName: gangs.gangName,
      serviceNumber: gangs.serviceNumber,
      numberIn: gangs.numberIn,
      numberOut: gangs.numberOut,
      facilityId: gangs.facilityId,
      facilityName: facilities.name,
      officerId: assignedOfficer.id,
      officerName: assignedOfficer.name,
      approvedByName: approver.name,
      memberCount: sql<number>`(
        SELECT COUNT(*)::int FROM ${inmates}
        WHERE ${inmates.gangId} = ${gangs.id} AND ${inmates.status} = 'active'
      )`,
    })
    .from(gangs)
    .leftJoin(facilities, eq(gangs.facilityId, facilities.id))
    .leftJoin(assignedOfficer, eq(gangs.userId, assignedOfficer.id))
    .leftJoin(approver, eq(gangs.approvedById, approver.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(gangs.createdAt));
}

export async function getGangFormOptions() {
  const actor = await getGangActor();
  if (!actor) return { officers: [], inmates: [], facilities: [] };

  const facilityFilter = actor.isHeadquarters
    ? undefined
    : eq(users.facility, actor.facilityId!);

  const [officerList, inmateList, facilityList] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        servicenumber: users.servicenumber,
      })
      .from(users)
      .where(facilityFilter)
      .orderBy(asc(users.name)),
    db
      .select({
        id: inmates.id,
        inmateNumber: inmates.inmateNumber,
        firstName: inmates.firstName,
        lastName: inmates.lastName,
        gangId: inmates.gangId,
      })
      .from(inmates)
      .where(
        actor.isHeadquarters
          ? eq(inmates.status, "active")
          : and(
              eq(inmates.status, "active"),
              eq(inmates.facilityId, actor.facilityId!)
            )
      )
      .orderBy(asc(inmates.lastName)),
    db
      .select({ id: facilities.id, name: facilities.name })
      .from(facilities)
      .orderBy(asc(facilities.name)),
  ]);

  return {
    officers: officerList,
    inmates: inmateList,
    facilities: facilityList,
  };
}

export async function createGang(formData: FormData) {
  const actor = await getGangActor();
  if (!actor) return;

  const gangName = String(formData.get("gangName") || "").trim();
  const userIdRaw = String(formData.get("userId") || "").trim();
  const userId = userIdRaw ? Number(userIdRaw) : null;
  const serviceNumberRaw = String(formData.get("serviceNumber") || "").trim();
  const serviceNumber = serviceNumberRaw ? Number(serviceNumberRaw) : null;
  const requestedFacility = Number(formData.get("facilityId"));
  const facilityId = actor.isHeadquarters
    ? requestedFacility || actor.facilityId
    : actor.facilityId;

  if (!gangName || !facilityId) return;

  await db.insert(gangs).values({
    gangName,
    userId,
    serviceNumber,
    numberIn: 0,
    numberOut: 0,
    facilityId,
    approvedById: actor.canApprove ? actor.id : null,
    updatedById: actor.id,
  });

  revalidatePath("/gangs");
  revalidatePath("/admit");
}

export async function updateGangCounts(formData: FormData) {
  const actor = await getGangActor();
  if (!actor) return;

  const gangId = Number(formData.get("gangId"));
  const numberIn = Math.max(0, Number(formData.get("numberIn") || 0));
  const numberOut = Math.max(0, Number(formData.get("numberOut") || 0));

  if (!gangId) return;

  await db
    .update(gangs)
    .set({
      numberIn,
      numberOut,
      updatedById: actor.id,
      approvedById: actor.canApprove ? actor.id : undefined,
      updatedAt: new Date(),
    })
    .where(eq(gangs.id, gangId));

  revalidatePath("/gangs");
}

export async function assignInmateToGang(formData: FormData) {
  const actor = await getGangActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const gangIdRaw = String(formData.get("gangId") || "").trim();
  const gangId = gangIdRaw ? Number(gangIdRaw) : null;

  if (!inmateId) return;

  await db
    .update(inmates)
    .set({ gangId, updatedAt: new Date() })
    .where(eq(inmates.id, inmateId));

  revalidatePath("/gangs");
  revalidatePath(`/inmates/${inmateId}`);
}
