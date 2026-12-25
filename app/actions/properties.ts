"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import {
  inmates,
  inmateProperties,
  propertyCategoryEnum,
  propertyStatusEnum,
} from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const PROPERTY_ROLES = new Set(["reception", "admin"]);

export async function getAuthorizedPropertyActor() {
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

  if (!actor || !PROPERTY_ROLES.has(actor.role)) {
    return null;
  }

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
  };
}

export async function getActiveInmatesForProperty() {
  const actor = await getAuthorizedPropertyActor();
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
    })
    .from(inmates)
    .where(and(...conditions))
    .orderBy(desc(inmates.createdAt));
}

export async function getInmateProperties(
  filters: {
    search?: string;
    status?: (typeof propertyStatusEnum.enumValues)[number];
  } = {}
) {
  const actor = await getAuthorizedPropertyActor();
  if (!actor) return [];

  const conditions = [];

  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(inmateProperties.facilityId, actor.facilityId));
  }

  if (filters.status) {
    conditions.push(eq(inmateProperties.status, filters.status));
  }

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(inmateProperties.itemName, term),
        ilike(inmateProperties.serialNumber, term),
        ilike(inmateProperties.storageLocation, term),
        ilike(inmates.inmateNumber, term),
        ilike(inmates.firstName, term),
        ilike(inmates.lastName, term)
      )
    );
  }

  return await db
    .select({
      id: inmateProperties.id,
      inmateId: inmates.id,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      category: inmateProperties.category,
      itemName: inmateProperties.itemName,
      description: inmateProperties.description,
      serialNumber: inmateProperties.serialNumber,
      quantity: inmateProperties.quantity,
      cashAmount: inmateProperties.cashAmount,
      storageLocation: inmateProperties.storageLocation,
      status: inmateProperties.status,
      createdAt: inmateProperties.createdAt,
      facilityName: facilities.name,
    })
    .from(inmateProperties)
    .innerJoin(inmates, eq(inmateProperties.inmateId, inmates.id))
    .leftJoin(facilities, eq(inmateProperties.facilityId, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(inmateProperties.createdAt));
}

export async function logInmateProperty(formData: FormData) {
  const actor = await getAuthorizedPropertyActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const category = formData.get(
    "category"
  ) as (typeof propertyCategoryEnum.enumValues)[number];
  const itemName = String(formData.get("itemName") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const serialNumber =
    String(formData.get("serialNumber") || "").trim() || null;
  const quantity = Math.max(1, Number(formData.get("quantity") || 1));
  const cashRaw = String(formData.get("cashAmount") || "").trim();
  const cashAmount = cashRaw && Number(cashRaw) > 0 ? cashRaw : null;
  const storageLocation =
    String(formData.get("storageLocation") || "").trim() || null;

  if (!inmateId || !itemName) return;

  const [inmate] = await db
    .select({ id: inmates.id, facilityId: inmates.facilityId })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  await db.insert(inmateProperties).values({
    inmateId,
    facilityId: inmate.facilityId,
    category: category || "other",
    itemName,
    description,
    serialNumber,
    quantity,
    cashAmount,
    storageLocation,
    status: "stored",
    receivedById: actor.id,
  });

  revalidatePath("/properties");
  revalidatePath(`/inmates/${inmateId}`);
}

export async function updatePropertyStatus(formData: FormData) {
  const actor = await getAuthorizedPropertyActor();
  if (!actor) return;

  const propertyId = Number(formData.get("propertyId"));
  const status = formData.get(
    "status"
  ) as (typeof propertyStatusEnum.enumValues)[number];

  if (!propertyId || !status) return;

  const [prop] = await db
    .select({
      id: inmateProperties.id,
      facilityId: inmateProperties.facilityId,
      inmateId: inmateProperties.inmateId,
    })
    .from(inmateProperties)
    .where(eq(inmateProperties.id, propertyId))
    .limit(1);

  if (!prop) return;
  if (!actor.isHeadquarters && prop.facilityId !== actor.facilityId) return;

  await db
    .update(inmateProperties)
    .set({
      status,
      returnedById: status === "returned" ? actor.id : null,
      returnedDate: status === "returned" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(inmateProperties.id, propertyId));

  revalidatePath("/properties");
  revalidatePath(`/inmates/${prop.inmateId}`);
}

