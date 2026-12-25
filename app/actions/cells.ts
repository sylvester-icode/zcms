"use server";

import { revalidatePath } from "next/cache";
import { eq, asc, and, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  cells,
  cellCategoryEnum,
  cellStatusEnum,
} from "@/db/schema/cells";
import { inmates } from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const CELL_ROLES = new Set(["reception", "do", "admin"]);

export async function getCellActor() {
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

  if (!actor || !CELL_ROLES.has(actor.role)) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
  };
}

export async function getCellsWithOccupancy() {
  const actor = await getCellActor();
  if (!actor) return [];

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(cells.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: cells.id,
      cellNumber: cells.cellNumber,
      blockName: cells.blockName,
      category: cells.category,
      capacity: cells.capacity,
      status: cells.status,
      notes: cells.notes,
      facilityId: cells.facilityId,
      facilityName: facilities.name,
      currentOccupancy: sql<number>`(
        SELECT COUNT(*)::int FROM ${inmates}
        WHERE ${inmates.cellId} = ${cells.id} AND ${inmates.status} = 'active'
      )`,
    })
    .from(cells)
    .leftJoin(facilities, eq(cells.facilityId, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(facilities.name), asc(cells.blockName), asc(cells.cellNumber));
}

export async function getCellFormOptions() {
  const actor = await getCellActor();
  if (!actor) return { inmates: [], facilities: [] };

  const [inmateList, facilityList] = await Promise.all([
    db
      .select({
        id: inmates.id,
        inmateNumber: inmates.inmateNumber,
        firstName: inmates.firstName,
        lastName: inmates.lastName,
        category: inmates.category,
        cellId: inmates.cellId,
      })
      .from(inmates)
      .where(
        actor.isHeadquarters
          ? eq(inmates.status, "active")
          : and(
              eq(inmates.status, "active"),
              eq(inmates.facilityId, actor.facilityId ?? -1)
            )
      )
      .orderBy(asc(inmates.lastName)),
    db
      .select({ id: facilities.id, name: facilities.name })
      .from(facilities)
      .orderBy(asc(facilities.name)),
  ]);

  return { inmates: inmateList, facilities: facilityList };
}

export async function createCell(formData: FormData) {
  const actor = await getCellActor();
  if (!actor) return;

  const cellNumber = String(formData.get("cellNumber") || "").trim();
  const blockName = String(formData.get("blockName") || "").trim();
  const category = formData.get(
    "category"
  ) as (typeof cellCategoryEnum.enumValues)[number];
  const capacity = Math.max(1, Number(formData.get("capacity") || 10));
  const notes = String(formData.get("notes") || "").trim() || null;

  const requestedFacility = Number(formData.get("facilityId"));
  const facilityId = actor.isHeadquarters
    ? requestedFacility || actor.facilityId
    : actor.facilityId;

  if (!cellNumber || !blockName || !facilityId) return;

  await db.insert(cells).values({
    cellNumber,
    blockName,
    category: category || "general",
    capacity,
    status: "active",
    notes,
    facilityId,
  });

  revalidatePath("/cells");
}

export async function assignInmateToCell(formData: FormData) {
  const actor = await getCellActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const cellIdRaw = String(formData.get("cellId") || "").trim();
  const cellId = cellIdRaw ? Number(cellIdRaw) : null;

  if (!inmateId) return;

  await db
    .update(inmates)
    .set({ cellId, updatedAt: new Date() })
    .where(eq(inmates.id, inmateId));

  revalidatePath("/cells");
  revalidatePath(`/inmates/${inmateId}`);
}

export async function updateCellStatus(formData: FormData) {
  const actor = await getCellActor();
  if (!actor) return;

  const cellId = Number(formData.get("cellId"));
  const status = formData.get(
    "status"
  ) as (typeof cellStatusEnum.enumValues)[number];

  if (!cellId || !status) return;

  await db
    .update(cells)
    .set({ status, updatedAt: new Date() })
    .where(eq(cells.id, cellId));

  revalidatePath("/cells");
}
