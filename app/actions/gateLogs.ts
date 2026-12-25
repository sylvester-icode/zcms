"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  visitors,
  otherPersons,
  type VisitorBroughtItem,
} from "@/db/schema/gateLogs";
import { inmates } from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const GATE_ROLES = new Set(["gate_keeper", "do", "admin"]);
const VISITOR_APPROVE_ROLES = new Set(["do", "admin"]);

export async function getGateActor() {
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

  if (!actor || !GATE_ROLES.has(actor.role)) {
    return null;
  }

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canApproveVisitors: VISITOR_APPROVE_ROLES.has(actor.role),
  };
}

export async function getVisitors() {
  const actor = await getGateActor();
  if (!actor) return [];

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(visitors.facility, actor.facilityId));
  }

  return await db
    .select({
      id: visitors.id,
      nrc: visitors.nrc,
      firstname: visitors.firstname,
      lastname: visitors.lastname,
      relationship: visitors.relationship,
      address: visitors.address,
      contact: visitors.contact,
      approved: visitors.approved,
      itemsBrought: visitors.itemsBrought,
      inmateId: inmates.id,
      inmateNumber: inmates.inmateNumber,
      inmateFirstName: inmates.firstName,
      inmateLastName: inmates.lastName,
      facilityId: visitors.facility,
      facilityName: facilities.name,
      createdAt: visitors.createdAt,
    })
    .from(visitors)
    .innerJoin(inmates, eq(visitors.inmate, inmates.id))
    .leftJoin(facilities, eq(visitors.facility, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(visitors.approved), desc(visitors.createdAt));
}

export async function getInmatesForVisitorForm() {
  const actor = await getGateActor();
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
      facilityName: facilities.name,
    })
    .from(inmates)
    .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
    .where(and(...conditions))
    .orderBy(asc(inmates.lastName));
}

export async function logInmateVisitor(formData: FormData) {
  const actor = await getGateActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const nrc = String(formData.get("nrc") || "").trim();
  const firstname = String(formData.get("firstname") || "").trim();
  const lastname = String(formData.get("lastname") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const contact = String(formData.get("contact") || "").trim();

  const item1 = String(formData.get("item1") || "").trim();
  const item2 = String(formData.get("item2") || "").trim();
  const item3 = String(formData.get("item3") || "").trim();

  if (
    !inmateId ||
    !nrc ||
    !firstname ||
    !lastname ||
    !relationship ||
    !address ||
    !contact
  ) {
    return;
  }

  const [inmate] = await db
    .select({ id: inmates.id, facilityId: inmates.facilityId })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  const itemsBrought: VisitorBroughtItem[] =
    item1 || item2 || item3 ? [{ item1, item2, item3 }] : [];

  await db.insert(visitors).values({
    nrc,
    firstname,
    lastname,
    relationship,
    address,
    contact,
    approved: false,
    itemsBrought,
    facility: inmate.facilityId,
    inmate: inmate.id,
    preparedBy: actor.id,
  });

  revalidatePath("/visitors");
}

export async function approveVisitor(formData: FormData) {
  const actor = await getGateActor();
  if (!actor || !actor.canApproveVisitors) return;

  const visitorId = Number(formData.get("visitorId"));
  if (!visitorId) return;

  const [record] = await db
    .select({ id: visitors.id, facility: visitors.facility })
    .from(visitors)
    .where(eq(visitors.id, visitorId))
    .limit(1);

  if (!record) return;
  if (!actor.isHeadquarters && record.facility !== actor.facilityId) return;

  await db
    .update(visitors)
    .set({
      approved: true,
      receivedBy: actor.id,
      updatedAt: new Date(),
    })
    .where(eq(visitors.id, visitorId));

  revalidatePath("/visitors");
}


export async function getGateLogs() {
  const actor = await getGateActor();
  if (!actor) return [];

  const updater = alias(users, "gate_updater");

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(otherPersons.facility, actor.facilityId));
  }

  return await db
    .select({
      id: otherPersons.id,
      name: otherPersons.name,
      description: otherPersons.description,
      description2: otherPersons.description2,
      timeIn: otherPersons.timeIn,
      timeOut: otherPersons.timeOut,
      facilityId: otherPersons.facility,
      facilityName: facilities.name,
      updatedByName: updater.name,
    })
    .from(otherPersons)
    .leftJoin(facilities, eq(otherPersons.facility, facilities.id))
    .leftJoin(updater, eq(otherPersons.updatedBy, updater.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(otherPersons.timeOut), desc(otherPersons.timeIn));
}

export async function logGateEntry(formData: FormData) {
  const actor = await getGateActor();
  if (!actor || !actor.facilityId) return;

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const description2 =
    String(formData.get("description2") || "").trim() || null;

  if (!name) return;

  await db.insert(otherPersons).values({
    name,
    description,
    description2,
    timeIn: new Date(),
    facility: actor.facilityId,
    updatedBy: actor.id,
  });

  revalidatePath("/gate-logs");
}

export async function logGateExit(formData: FormData) {
  const actor = await getGateActor();
  if (!actor) return;

  const logId = Number(formData.get("logId"));
  if (!logId) return;

  const [entry] = await db
    .select({ id: otherPersons.id, facility: otherPersons.facility })
    .from(otherPersons)
    .where(and(eq(otherPersons.id, logId), isNull(otherPersons.timeOut)))
    .limit(1);

  if (!entry) return;
  if (!actor.isHeadquarters && entry.facility !== actor.facilityId) return;

  await db
    .update(otherPersons)
    .set({
      timeOut: new Date(),
      updatedBy: actor.id,
      updatedAt: new Date(),
    })
    .where(eq(otherPersons.id, logId));

  revalidatePath("/gate-logs");
}
