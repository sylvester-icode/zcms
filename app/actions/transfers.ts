"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { inmates } from "@/db/schema/inmates";
import { inmateTransfers, officerTransfers } from "@/db/schema/transfers";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const INMATE_TRANSFER_ROLES = new Set(["reception", "do", "admin"]);
const OFFICER_TRANSFER_ROLES = new Set(["hr", "admin"]);

export async function getTransferActor() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId) return null;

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
    .where(eq(users.id, userId))
    .limit(1);

  if (!actor) return null;

  const canManageInmates = INMATE_TRANSFER_ROLES.has(actor.role);
  const canManageOfficers = OFFICER_TRANSFER_ROLES.has(actor.role);
  if (!canManageInmates && !canManageOfficers) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canManageInmates,
    canManageOfficers,
  };
}

export async function getInmateTransfers() {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageInmates) return [];

  const fromFac = alias(facilities, "inmate_from_fac");
  const toFac = alias(facilities, "inmate_to_fac");
  const receivingOfficer = alias(users, "receiving_officer");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(
      or(
        eq(inmateTransfers.fromFacilityId, actor.facilityId),
        eq(inmateTransfers.toFacilityId, actor.facilityId)
      )
    );
  }

  return await db
    .select({
      id: inmateTransfers.id,
      inmateId: inmates.id,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      fromFacilityId: inmateTransfers.fromFacilityId,
      fromFacilityName: fromFac.name,
      toFacilityId: inmateTransfers.toFacilityId,
      toFacilityName: toFac.name,
      receivingOfficerName: receivingOfficer.name,
      reason: inmateTransfers.reason,
      notes: inmateTransfers.notes,
      status: inmateTransfers.status,
      transferDate: inmateTransfers.transferDate,
    })
    .from(inmateTransfers)
    .innerJoin(inmates, eq(inmateTransfers.inmateId, inmates.id))
    .leftJoin(fromFac, eq(inmateTransfers.fromFacilityId, fromFac.id))
    .leftJoin(toFac, eq(inmateTransfers.toFacilityId, toFac.id))
    .leftJoin(receivingOfficer, eq(inmateTransfers.to, receivingOfficer.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(inmateTransfers.createdAt));
}

export async function requestInmateTransfer(formData: FormData) {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageInmates) return;

  const inmateId = Number(formData.get("inmateId"));
  const toFacilityId = Number(formData.get("toFacilityId"));
  const receivingUserId = Number(formData.get("to")) || actor.id;
  const reason = String(formData.get("reason") || "").trim();
  const notes = String(formData.get("notes") || "").trim() || null;
  const transferDateRaw = String(formData.get("transferDate") || "");

  if (!inmateId || !toFacilityId || !reason) return;

  const [inmate] = await db
    .select({ id: inmates.id, facilityId: inmates.facilityId })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate || inmate.facilityId === toFacilityId) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  await db.insert(inmateTransfers).values({
    inmateId,
    from: actor.id,
    to: receivingUserId,
    fromFacilityId: inmate.facilityId,
    toFacilityId,
    reason,
    notes,
    transferDate: transferDateRaw ? new Date(transferDateRaw) : new Date(),
    status: "pending",
  });

  revalidatePath("/transfers");
  revalidatePath("/inmates");
}

export async function resolveInmateTransfer(formData: FormData) {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageInmates) return;

  const transferId = Number(formData.get("transferId"));
  const actionType = String(formData.get("actionType"));
  if (!transferId || !["complete", "cancel"].includes(actionType)) return;

  await db.transaction(async (tx) => {
    const [transfer] = await tx
      .select()
      .from(inmateTransfers)
      .where(eq(inmateTransfers.id, transferId))
      .limit(1);

    if (!transfer || transfer.status !== "pending") return;
    if (!actor.isHeadquarters && transfer.toFacilityId !== actor.facilityId) {
      return;
    }

    if (actionType === "complete") {
      await tx
        .update(inmateTransfers)
        .set({
          status: "completed",
          to: actor.id,
          completedDate: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(inmateTransfers.id, transferId));

      await tx
        .update(inmates)
        .set({
          facilityId: transfer.toFacilityId,
          status: "active",
          updatedAt: new Date(),
        })
        .where(eq(inmates.id, transfer.inmateId));
    } else {
      await tx
        .update(inmateTransfers)
        .set({
          status: "cancelled",
          updatedAt: new Date(),
        })
        .where(eq(inmateTransfers.id, transferId));
    }
  });

  revalidatePath("/transfers");
  revalidatePath("/inmates");
}


export async function getOfficerTransfers() {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageOfficers) return [];

  const fromFac = alias(facilities, "officer_from_fac");
  const toFac = alias(facilities, "officer_to_fac");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(
      or(
        eq(officerTransfers.fromFacilityId, actor.facilityId),
        eq(officerTransfers.toFacilityId, actor.facilityId)
      )
    );
  }

  return await db
    .select({
      id: officerTransfers.id,
      officerId: users.id,
      servicenumber: users.servicenumber,
      firstname: users.firstname,
      surname: users.surname,
      rank: users.rank,
      fromFacilityId: officerTransfers.fromFacilityId,
      fromFacilityName: fromFac.name,
      toFacilityId: officerTransfers.toFacilityId,
      toFacilityName: toFac.name,
      reason: officerTransfers.reason,
      orderReference: officerTransfers.orderReference,
      status: officerTransfers.status,
      effectiveDate: officerTransfers.effectiveDate,
    })
    .from(officerTransfers)
    .innerJoin(users, eq(officerTransfers.officerId, users.id))
    .leftJoin(fromFac, eq(officerTransfers.fromFacilityId, fromFac.id))
    .leftJoin(toFac, eq(officerTransfers.toFacilityId, toFac.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(officerTransfers.createdAt));
}

export async function requestOfficerTransfer(formData: FormData) {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageOfficers) return;

  const officerId = Number(formData.get("officerId"));
  const toFacilityId = Number(formData.get("toFacilityId"));
  const reason = String(formData.get("reason") || "").trim();
  const orderReference =
    String(formData.get("orderReference") || "").trim() || null;
  const effectiveDate = String(formData.get("effectiveDate") || "");

  if (!officerId || !toFacilityId || !reason || !effectiveDate) return;

  const [officer] = await db
    .select({ id: users.id, facility: users.facility })
    .from(users)
    .where(eq(users.id, officerId))
    .limit(1);

  if (!officer || officer.facility === toFacilityId) return;
  if (!actor.isHeadquarters && officer.facility !== actor.facilityId) return;

  await db.insert(officerTransfers).values({
    officerId,
    fromFacilityId: officer.facility,
    toFacilityId,
    reason,
    orderReference,
    effectiveDate,
    status: "pending",
    requestedById: actor.id,
  });

  revalidatePath("/transfers");
  revalidatePath("/officers");
}

export async function resolveOfficerTransfer(formData: FormData) {
  const actor = await getTransferActor();
  if (!actor || !actor.canManageOfficers) return;

  const transferId = Number(formData.get("transferId"));
  const actionType = String(formData.get("actionType"));
  if (!transferId || !["complete", "cancel"].includes(actionType)) return;

  await db.transaction(async (tx) => {
    const [transfer] = await tx
      .select()
      .from(officerTransfers)
      .where(eq(officerTransfers.id, transferId))
      .limit(1);

    if (!transfer || transfer.status !== "pending") return;
    if (!actor.isHeadquarters && transfer.toFacilityId !== actor.facilityId) {
      return;
    }

    if (actionType === "complete") {
      await tx
        .update(officerTransfers)
        .set({
          status: "completed",
          approvedById: actor.id,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(officerTransfers.id, transferId));

      await tx
        .update(users)
        .set({ facility: transfer.toFacilityId })
        .where(eq(users.id, transfer.officerId));

      if (transfer.fromFacilityId) {
        await tx
          .update(facilities)
          .set({
            numberofOfficers: sql`GREATEST(${facilities.numberofOfficers} - 1, 0)`,
          })
          .where(eq(facilities.id, transfer.fromFacilityId));
      }

      await tx
        .update(facilities)
        .set({
          numberofOfficers: sql`${facilities.numberofOfficers} + 1`,
        })
        .where(eq(facilities.id, transfer.toFacilityId));
    } else {
      await tx
        .update(officerTransfers)
        .set({
          status: "cancelled",
          approvedById: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(officerTransfers.id, transferId));
    }
  });

  revalidatePath("/transfers");
  revalidatePath("/officers");
  revalidatePath("/facilities");
}

export async function getTransferFormOptions() {
  const actor = await getTransferActor();
  if (!actor) return { inmates: [], officers: [], facilities: [] };

  const allFacilities = await db
    .select({ id: facilities.id, name: facilities.name })
    .from(facilities)
    .orderBy(asc(facilities.name));

  const inmateList = actor.canManageInmates
    ? await db
        .select({
          id: inmates.id,
          inmateNumber: inmates.inmateNumber,
          firstName: inmates.firstName,
          lastName: inmates.lastName,
          facilityName: facilities.name,
        })
        .from(inmates)
        .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
        .where(
          actor.isHeadquarters
            ? eq(inmates.status, "active")
            : and(
                eq(inmates.status, "active"),
                eq(inmates.facilityId, actor.facilityId!)
              )
        )
        .orderBy(asc(inmates.lastName))
    : [];

  const officerList = actor.canManageOfficers
    ? await db
        .select({
          id: users.id,
          servicenumber: users.servicenumber,
          firstname: users.firstname,
          surname: users.surname,
          facilityName: facilities.name,
        })
        .from(users)
        .leftJoin(facilities, eq(users.facility, facilities.id))
        .where(
          actor.isHeadquarters
            ? undefined
            : eq(users.facility, actor.facilityId!)
        )
        .orderBy(asc(users.surname))
    : [];

  return { inmates: inmateList, officers: officerList, facilities: allFacilities };
}
