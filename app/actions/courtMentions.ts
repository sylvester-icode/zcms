"use server";

import { revalidatePath } from "next/cache";
import { eq, asc, and, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  courtMentions,
  courtAppearancePurposeEnum,
  courtAppearanceStatusEnum,
} from "@/db/schema/courtMentions";
import { inmates } from "@/db/schema/inmates";
import { facilities } from "@/db/schema/facilities";
import { users } from "@/db/schema/users";
import { auth } from "@/auth";

const COURT_ROLES = new Set(["reception", "do", "admin"]);

export async function getCourtActor() {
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

  if (!actor || !COURT_ROLES.has(actor.role)) return null;

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
  };
}

export async function getCourtMentions() {
  const actor = await getCourtActor();
  if (!actor) return [];

  const conditions = [];
  if (!actor.isHeadquarters) {
    if (!actor.facilityId) return [];
    conditions.push(eq(courtMentions.facilityId, actor.facilityId));
  }

  return await db
    .select({
      id: courtMentions.id,
      inmateId: inmates.id,
      inmateNumber: inmates.inmateNumber,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      crime: inmates.crime,
      facilityName: facilities.name,
      courtName: courtMentions.courtName,
      causeNumber: courtMentions.causeNumber,
      mentionDate: courtMentions.mentionDate,
      purpose: courtMentions.purpose,
      status: courtMentions.status,
      escortOfficers: courtMentions.escortOfficers,
      outcomeRemarks: courtMentions.outcomeRemarks,
      nextMentionDate: courtMentions.nextMentionDate,
    })
    .from(courtMentions)
    .innerJoin(inmates, eq(courtMentions.inmateId, inmates.id))
    .leftJoin(facilities, eq(courtMentions.facilityId, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(courtMentions.status), asc(courtMentions.mentionDate));
}

export async function getRemandeesForCourtForm() {
  const actor = await getCourtActor();
  if (!actor) return [];

  const conditions = [
    eq(inmates.status, "active"),
    sql`${inmates.category}::text IN ('remand', 'juvenile_remand')`,
  ];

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
      courtOfTrial: inmates.courtOfTrial,
      facilityName: facilities.name,
    })
    .from(inmates)
    .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
    .where(and(...conditions))
    .orderBy(asc(inmates.lastName));
}

export async function scheduleCourtMention(formData: FormData) {
  const actor = await getCourtActor();
  if (!actor) return;

  const inmateId = Number(formData.get("inmateId"));
  const courtName = String(formData.get("courtName") || "").trim();
  const causeNumber = String(formData.get("causeNumber") || "").trim() || null;
  const mentionDate = String(formData.get("mentionDate") || "").trim();
  const purpose = formData.get(
    "purpose"
  ) as (typeof courtAppearancePurposeEnum.enumValues)[number];
  const escortOfficers =
    String(formData.get("escortOfficers") || "").trim() || null;

  if (!inmateId || !courtName || !mentionDate) return;

  const [inmate] = await db
    .select({ id: inmates.id, facilityId: inmates.facilityId })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) return;

  await db.insert(courtMentions).values({
    inmateId: inmate.id,
    facilityId: inmate.facilityId,
    courtName,
    causeNumber,
    mentionDate,
    purpose: purpose || "mention",
    status: "scheduled",
    escortOfficers,
    recordedById: actor.id,
  });

  revalidatePath("/court-calendar");
}

export async function recordCourtOutcome(formData: FormData) {
  const actor = await getCourtActor();
  if (!actor) return;

  const mentionId = Number(formData.get("mentionId"));
  const status = formData.get(
    "status"
  ) as (typeof courtAppearanceStatusEnum.enumValues)[number];
  const nextMentionDate =
    String(formData.get("nextMentionDate") || "").trim() || null;
  const outcomeRemarks =
    String(formData.get("outcomeRemarks") || "").trim() || null;

  if (!mentionId || !status) return;

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(courtMentions)
      .where(eq(courtMentions.id, mentionId))
      .limit(1);

    if (!existing) return;
    if (!actor.isHeadquarters && existing.facilityId !== actor.facilityId) return;

    await tx
      .update(courtMentions)
      .set({
        status,
        nextMentionDate,
        outcomeRemarks,
        updatedAt: new Date(),
      })
      .where(eq(courtMentions.id, mentionId));

    // Automatically schedule next mention if adjourned with a new date
    if (status === "produced_adjourned" && nextMentionDate) {
      await tx.insert(courtMentions).values({
        inmateId: existing.inmateId,
        facilityId: existing.facilityId,
        courtName: existing.courtName,
        causeNumber: existing.causeNumber,
        mentionDate: nextMentionDate,
        purpose: existing.purpose,
        status: "scheduled",
        escortOfficers: existing.escortOfficers,
        recordedById: actor.id,
      });
    }
  });

  revalidatePath("/court-calendar");
}
