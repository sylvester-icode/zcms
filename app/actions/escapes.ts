"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, asc, and } from "drizzle-orm";
import { db } from "@/db";
import {
  inmates,
  inmateEscapes,
  inmateEpdHistory,
  escapeStatusEnum,
} from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const ESCAPE_ROLES = new Set(["reception", "do", "admin"]);

export async function getEscapeActor() {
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

  if (!actor || !ESCAPE_ROLES.has(actor.role)) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
  };
}

export async function getInmateEscapes() {
  const actor = await getEscapeActor();
  if (!actor) return [];

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(inmateEscapes.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: inmateEscapes.id,
      inmateId: inmates.id,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      crime: inmates.crime,
      facilityName: facilities.name,
      escapeDate: inmateEscapes.escapeDate,
      escapeLocation: inmateEscapes.escapeLocation,
      circumstances: inmateEscapes.circumstances,
      escortOfficers: inmateEscapes.escortOfficers,
      status: inmateEscapes.status,
      recaptureDate: inmateEscapes.recaptureDate,
      recaptureLocation: inmateEscapes.recaptureLocation,
      reportedByName: users.name,
    })
    .from(inmateEscapes)
    .innerJoin(inmates, eq(inmateEscapes.inmateId, inmates.id))
    .leftJoin(facilities, eq(inmateEscapes.facilityId, facilities.id))
    .leftJoin(users, eq(inmateEscapes.reportedById, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(inmateEscapes.status), desc(inmateEscapes.escapeDate));
}

export async function getActiveInmatesForEscape() {
  const actor = await getEscapeActor();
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

export async function reportInmateEscape(formData: FormData) {
  const actor = await getEscapeActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const escapeDate = String(formData.get("escapeDate") || "").trim();
  const escapeLocation =
    String(formData.get("escapeLocation") || "").trim() || null;
  const circumstances = String(formData.get("circumstances") || "").trim();
  const escortOfficers =
    String(formData.get("escortOfficers") || "").trim() || null;

  if (!inmateId || !escapeDate || !circumstances) return;

  const [inmate] = await db
    .select({ id: inmates.id, facilityId: inmates.facilityId })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  await db.insert(inmateEscapes).values({
    inmateId,
    facilityId: inmate.facilityId,
    escapeDate,
    escapeLocation,
    circumstances,
    escortOfficers,
    status: "at_large",
    reportedById: actor.id,
  });

  revalidatePath("/escapes");
  revalidatePath("/inmates");
}

export async function updateEscapeRecord(formData: FormData) {
  const actor = await getEscapeActor();
  if (!actor) return;

  const escapeId = Number(formData.get("escapeId"));
  const status = formData.get(
    "status"
  ) as (typeof escapeStatusEnum.enumValues)[number];
  const recaptureDate =
    String(formData.get("recaptureDate") || "").trim() || null;
  const recaptureLocation =
    String(formData.get("recaptureLocation") || "").trim() || null;

  if (!escapeId || !status) return;

  const [record] = await db
    .select()
    .from(inmateEscapes)
    .where(eq(inmateEscapes.id, escapeId))
    .limit(1);

  if (!record) return;
  if (!actor.isHeadquarters && record.facilityId !== actor.facilityId) return;

  await db.transaction(async (tx) => {
    await tx
      .update(inmateEscapes)
      .set({
        status,
        recaptureDate: status === "recaptured" ? recaptureDate : null,
        recaptureLocation: status === "recaptured" ? recaptureLocation : null,
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(inmateEscapes.id, escapeId));

    if (status === "recaptured" && recaptureDate && record.escapeDate) {
      const escParts = record.escapeDate.split("-").map(Number);
      const recParts = recaptureDate.split("-").map(Number);
      const escUtc = Date.UTC(
        escParts.at(0)!,
        escParts.at(1)! - 1,
        escParts.at(2)!
      );
      const recUtc = Date.UTC(
        recParts.at(0)!,
        recParts.at(1)! - 1,
        recParts.at(2)!
      );
      const msPerDay = 1000 * 60 * 60 * 24;
      const daysAtLarge = Math.max(0, Math.round((recUtc - escUtc) / msPerDay));

      if (daysAtLarge > 0) {
        const [inmate] = await tx
          .select({ epd: inmates.epd, expiryDate: inmates.expiryDate })
          .from(inmates)
          .where(eq(inmates.id, record.inmateId))
          .limit(1);

        if (inmate?.epd) {
          const epdParts = inmate.epd.split("-").map(Number);
          const epdUtc = Date.UTC(
            epdParts.at(0)!,
            epdParts.at(1)! - 1,
            epdParts.at(2)!
          );
          const newEpd = new Date(epdUtc + daysAtLarge * msPerDay)
            .toISOString()
            .split("T")
            .at(0)!;

          let newExpiry = inmate.expiryDate;
          if (inmate.expiryDate) {
            const expParts = inmate.expiryDate.split("-").map(Number);
            const expUtc = Date.UTC(
              expParts.at(0)!,
              expParts.at(1)! - 1,
              expParts.at(2)!
            );
            newExpiry = new Date(expUtc + daysAtLarge * msPerDay)
              .toISOString()
              .split("T")
              .at(0)!;
          }

          await tx.insert(inmateEpdHistory).values({
            inmateId: record.inmateId,
            previousEpd: inmate.epd,
            newEpd,
            previousExpiryDate: inmate.expiryDate,
            newExpiryDate: newExpiry,
            reason: "manual_correction",
            daysAdjusted: daysAtLarge,
            remarks: `Recaptured on ${recaptureDate} after ${daysAtLarge} day(s) at large`,
            recordedById: actor.id,
          });

          await tx
            .update(inmates)
            .set({
              epd: newEpd,
              expiryDate: newExpiry,
              updatedAt: new Date(),
            })
            .where(eq(inmates.id, record.inmateId));
        }
      }
    }
  });

  revalidatePath("/escapes");
  revalidatePath(`/inmates/${record.inmateId}`);
  revalidatePath("/inmates");
}
