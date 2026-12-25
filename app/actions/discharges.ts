"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { discharges } from "@/db/schema/gateLogs";
import { inmates } from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const DISCHARGE_PREPARE_ROLES = new Set(["reception", "do", "admin"]);
const DISCHARGE_APPROVE_ROLES = new Set(["do", "admin"]);

export async function getDischargeActor() {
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

  if (!actor || !DISCHARGE_PREPARE_ROLES.has(actor.role)) {
    return null;
  }

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canApprove: DISCHARGE_APPROVE_ROLES.has(actor.role),
  };
}

export async function getDischarges() {
  const actor = await getDischargeActor();
  if (!actor) return [];

  const preparer = alias(users, "discharge_preparer");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(discharges.facility, actor.facilityId));
  }

  return await db
    .select({
      id: discharges.id,
      name: discharges.name,
      status: discharges.status,
      approved: discharges.approved,
      inmateId: discharges.inmateId,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      facilityId: discharges.facility,
      facilityName: facilities.name,
      preparedByName: preparer.name,
      createdAt: discharges.createdAt,
    })
    .from(discharges)
    .leftJoin(inmates, eq(discharges.inmateId, inmates.id))
    .leftJoin(facilities, eq(discharges.facility, facilities.id))
    .leftJoin(preparer, eq(discharges.preparedBy, preparer.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(discharges.approved), desc(discharges.createdAt));
}

export async function getActiveInmatesForDischarge() {
  const actor = await getDischargeActor();
  if (!actor) return [];

  const conditions = [eq(inmates.status, "active")];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(inmates.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: inmates.id,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      facilityId: inmates.facilityId,
      facilityName: facilities.name,
    })
    .from(inmates)
    .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
    .where(and(...conditions))
    .orderBy(asc(inmates.lastName));
}

export async function createDischargeRequest(formData: FormData) {
  const actor = await getDischargeActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const status = String(formData.get("status") || "Sentence Completed (EPD)").trim();

  if (!inmateId) return;

  const [inmate] = await db
    .select({
      id: inmates.id,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      inmateNumber: inmates.inmateNumber,
      facilityId: inmates.facilityId,
    })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  await db.insert(discharges).values({
    name: `${inmate.lastName}, ${inmate.firstName} (${inmate.inmateNumber})`,
    status,
    approved: false,
    inmateId: inmate.id,
    preparedBy: actor.id,
    facility: inmate.facilityId,
  });

  revalidatePath("/discharge");
}

export async function approveDischargeRequest(formData: FormData) {
  const actor = await getDischargeActor();
  if (!actor || !actor.canApprove) return;

  const dischargeId = Number(formData.get("dischargeId"));
  if (!dischargeId) return;

  await db.transaction(async (tx) => {
    const [record] = await tx
      .select()
      .from(discharges)
      .where(eq(discharges.id, dischargeId))
      .limit(1);

    if (!record || record.approved) return;
    if (!actor.isHeadquarters && record.facility !== actor.facilityId) return;

    await tx
      .update(discharges)
      .set({
        approved: true,
        updatedAt: new Date(),
      })
      .where(eq(discharges.id, dischargeId));

    if (record.inmateId) {
      const today = new Date().toISOString().split("T")[0];
      await tx
        .update(inmates)
        .set({
          status: "released",
          releaseDate: today,
          updatedAt: new Date(),
        })
        .where(eq(inmates.id, record.inmateId));
    }
  });

  revalidatePath("/discharge");
  revalidatePath("/inmates");
}

export async function deleteDischargeRequest(formData: FormData) {
  const actor = await getDischargeActor();
  if (!actor) return;

  const dischargeId = Number(formData.get("dischargeId"));
  if (!dischargeId) return;

  const [record] = await db
    .select()
    .from(discharges)
    .where(eq(discharges.id, dischargeId))
    .limit(1);

  if (!record || record.approved) return;
  if (!actor.isHeadquarters && record.facility !== actor.facilityId) return;

  await db.delete(discharges).where(eq(discharges.id, dischargeId));

  revalidatePath("/discharge");
}
