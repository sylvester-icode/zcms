"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, desc, asc, and, ilike, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  inmates,
  inmateProperties,
  inmateSentences,
  inmateEpdHistory,
  categoryEnum,
  inmateStatusEnum,
  epdAdjustmentReasonEnum,
} from "@/db/schema/inmates";
import { inmateTransfers } from "@/db/schema/transfers";
import { users, maritalStatusEnum } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { gangs } from "@/db/schema/gangs";
import { auth } from "@/auth";
import { cells } from "@/db/schema/cells";

const INMATE_VIEW_ROLES = new Set(["reception", "do", "admin"]);
const INMATE_ADMIT_ROLES = new Set(["reception", "admin"]);

export type ActionResult = {
  success: boolean;
  message: string;
} | null;

export type InmateActor = {
  id: number;
  role: typeof users.$inferSelect.role;
  facilityId: number | null;
  facilityName: string | null;
  isHeadquarters: boolean;
  canAdmit: boolean;
};

export async function getAuthorizedInmateActor(): Promise<InmateActor | null> {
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

  if (!actor || !INMATE_VIEW_ROLES.has(actor.role)) {
    return null;
  }

  return {
    id: actor.id,
    role: actor.role,
    facilityId: actor.facilityId,
    facilityName: actor.facilityName,
    isHeadquarters: actor.facilityType === "headquarters",
    canAdmit: INMATE_ADMIT_ROLES.has(actor.role),
  };
}

export type InmateFilters = {
  search?: string;
  facilityId?: number;
  category?: (typeof categoryEnum.enumValues)[number];
  status?: (typeof inmateStatusEnum.enumValues)[number];
};

export async function getInmates(filters: InmateFilters = {}) {
  const actor = await getAuthorizedInmateActor();
  if (!actor) return [];

  const conditions = [];

  if (actor.isHeadquarters) {
    if (filters.facilityId) {
      conditions.push(eq(inmates.facilityId, filters.facilityId));
    }
  } else {
    if (!actor.facilityId) return [];
    conditions.push(eq(inmates.facilityId, actor.facilityId));
  }

  if (filters.category) {
    conditions.push(eq(inmates.category, filters.category));
  }

  if (filters.status) {
    conditions.push(eq(inmates.status, filters.status));
  }

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(inmates.inmateNumber, term),
        ilike(inmates.serial, term),
        ilike(inmates.firstName, term),
        ilike(inmates.lastName, term),
        ilike(inmates.otherName, term),
        ilike(inmates.crime, term)
      )
    );
  }

  return await db
    .select({
      id: inmates.id,
      inmateNumber: inmates.inmateNumber,
      serial: inmates.serial,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      gender: inmates.gender,
      category: inmates.category,
      status: inmates.status,
      crime: inmates.crime,
      admissionDate: inmates.admissionDate,
      epd: inmates.epd,
      facilityId: inmates.facilityId,
      facilityName: facilities.name,
      facilityType: facilities.type,
    })
    .from(inmates)
    .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(inmates.createdAt));
}

export async function getInmateById(inmateId: number) {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !inmateId) return null;

  const [inmate] = await db
    .select({
      id: inmates.id,
      inmateNumber: inmates.inmateNumber,
      serial: inmates.serial,
      firstName: inmates.firstName,
      lastName: inmates.lastName,
      otherName: inmates.otherName,
      dateOfBirth: inmates.dateOfBirth,
      age: inmates.age,
      gender: inmates.gender,
      maritalStatus: inmates.maritalStatus,
      religion: inmates.religion,
      children: inmates.children,
      height: inmates.height,
      placeOfBirth: inmates.placeOfBirth,
      education: inmates.education,
      occupation: inmates.occupation,
      employmentStatus: inmates.employmentStatus,
      village: inmates.village,
      district: inmates.district,
      province: inmates.province,
      country: inmates.country,
      tribe: inmates.tribe,
      chief: inmates.chief,
      colorOfHair: inmates.colorOfHair,
      complexion: inmates.complexion,
      bodyMark: inmates.bodyMark,
      nextOfKinRelationship: inmates.nextOfKinRelationship,
      nextOfKinFirstName: inmates.nextOfKinFirstName,
      nextOfKinLastName: inmates.nextOfKinLastName,
      nextOfKinContact: inmates.nextOfKinContact,
      fatherFirstName: inmates.fatherFirstName,
      fatherLastName: inmates.fatherLastName,
      status: inmates.status,
      category: inmates.category,
      crime: inmates.crime,
      courtOfTrial: inmates.courtOfTrial,
      policeStation: inmates.policeStation,
      admissionDate: inmates.admissionDate,
      convictionDate: inmates.convictionDate,
      epd: inmates.epd,
      expiryDate: inmates.expiryDate,
      releaseDate: inmates.releaseDate,
      sentenceDays: inmates.sentenceDays,
      sentenceMonths: inmates.sentenceMonths,
      sentenceYears: inmates.sentenceYears,
      facilityId: inmates.facilityId,
      facilityName: facilities.name,
      facilityType: facilities.type,
      gangName: gangs.gangName,
      imageUrl: inmates.imageUrl,
      cellId: inmates.cellId,
      cellNumber: cells.cellNumber,
      cellBlock: cells.blockName,
      cellCategory: cells.category,
    })
    .from(inmates)
    .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
    .leftJoin(gangs, eq(inmates.gangId, gangs.id))
    .leftJoin(cells, eq(inmates.cellId, cells.id))
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return null;
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) {
    return null;
  }

  const fromFac = alias(facilities, "from_fac");
  const toFac = alias(facilities, "to_fac");

  const [transferHistory, propertyHistory, sentenceList, epdAuditLog] =
    await Promise.all([
      db
        .select({
          id: inmateTransfers.id,
          fromFacilityName: fromFac.name,
          toFacilityName: toFac.name,
          reason: inmateTransfers.reason,
          notes: inmateTransfers.notes,
          status: inmateTransfers.status,
          transferDate: inmateTransfers.transferDate,
        })
        .from(inmateTransfers)
        .leftJoin(fromFac, eq(inmateTransfers.fromFacilityId, fromFac.id))
        .leftJoin(toFac, eq(inmateTransfers.toFacilityId, toFac.id))
        .where(eq(inmateTransfers.inmateId, inmateId))
        .orderBy(desc(inmateTransfers.createdAt)),
      db
        .select()
        .from(inmateProperties)
        .where(eq(inmateProperties.inmateId, inmateId))
        .orderBy(desc(inmateProperties.createdAt)),
      db
        .select()
        .from(inmateSentences)
        .where(eq(inmateSentences.inmateId, inmateId))
        .orderBy(asc(inmateSentences.countNumber)),
      db
        .select({
          id: inmateEpdHistory.id,
          previousEpd: inmateEpdHistory.previousEpd,
          newEpd: inmateEpdHistory.newEpd,
          reason: inmateEpdHistory.reason,
          daysAdjusted: inmateEpdHistory.daysAdjusted,
          remarks: inmateEpdHistory.remarks,
          recordedByName: users.name,
          createdAt: inmateEpdHistory.createdAt,
        })
        .from(inmateEpdHistory)
        .leftJoin(users, eq(inmateEpdHistory.recordedById, users.id))
        .where(eq(inmateEpdHistory.inmateId, inmateId))
        .orderBy(desc(inmateEpdHistory.createdAt)),
    ]);

  return {
    ...inmate,
    transfers: transferHistory,
    properties: propertyHistory,
    sentences: sentenceList,
    epdHistory: epdAuditLog,
  };
}


export async function admitInmate(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !actor.canAdmit) {
    return { success: false, message: "Unauthorized to admit inmates." };
  }

  const inmateNumber = String(formData.get("inmateNumber") || "").trim();
  const serial = String(formData.get("serial") || "").trim() || null;
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const otherName = String(formData.get("otherName") || "").trim() || null;
  const dateOfBirth = String(formData.get("dateOfBirth") || "").trim() || null;
  const ageRaw = String(formData.get("age") || "").trim();
  const age = ageRaw ? Number(ageRaw) : null;

  const genderRaw = String(formData.get("gender") || "").trim();
  if (genderRaw !== "male" && genderRaw !== "female") {
    return { success: false, message: "Please select a valid gender." };
  }
  const gender: "male" | "female" = genderRaw;

  const maritalStatus =
    (formData.get(
      "maritalStatus"
    ) as (typeof maritalStatusEnum.enumValues)[number]) || "single";
  const religion = String(formData.get("religion") || "Christian").trim();
  const children = Number(formData.get("children") || 0);
  const occupation = String(formData.get("occupation") || "").trim() || null;

  const empRaw = String(formData.get("employmentStatus") || "").trim();
  const employmentStatus: "employed" | "self_employed" | "unemployed" | null =
    empRaw === "employed" ||
    empRaw === "self_employed" ||
    empRaw === "unemployed"
      ? empRaw
      : null;

  const village = String(formData.get("village") || "").trim() || null;
  const district = String(formData.get("district") || "").trim() || null;
  const province = String(formData.get("province") || "").trim() || null;
  const country = String(formData.get("country") || "Zambia").trim();
  const tribe = String(formData.get("tribe") || "").trim() || null;
  const chief = String(formData.get("chief") || "").trim() || null;

  const nextOfKinRelationship =
    String(formData.get("nextOfKinRelationship") || "").trim() || null;
  const nextOfKinFirstName =
    String(formData.get("nextOfKinFirstName") || "").trim() || null;
  const nextOfKinLastName =
    String(formData.get("nextOfKinLastName") || "").trim() || null;
  const nextOfKinContact =
    String(formData.get("nextOfKinContact") || "").trim() || null;

  const category =
    (formData.get("category") as (typeof categoryEnum.enumValues)[number]) ||
    "remand";
  const crime = String(formData.get("crime") || "").trim();
  const courtOfTrial =
    String(formData.get("courtOfTrial") || "").trim() || null;
  const policeStation =
    String(formData.get("policeStation") || "").trim() || null;
  const convictionDate =
    String(formData.get("convictionDate") || "").trim() || null;
  const epd = String(formData.get("epd") || "").trim() || null;
  const expiryDate = String(formData.get("expiryDate") || "").trim() || null;

  const sentenceYears = Number(formData.get("sentenceYears") || 0);
  const sentenceMonths = Number(formData.get("sentenceMonths") || 0);
  const sentenceDays = Number(formData.get("sentenceDays") || 0);

  const gangRaw = String(formData.get("gangId") || "").trim();
  const gangId = gangRaw ? Number(gangRaw) : null;

  const requestedFacility = Number(formData.get("facilityId"));
  const facilityId = actor.isHeadquarters
    ? requestedFacility
    : actor.facilityId;

  if (!inmateNumber || !firstName || !lastName || !crime) {
    return {
      success: false,
      message: "Inmate Number, First Name, Last Name, and Crime are required.",
    };
  }

  if (!facilityId) {
    return { success: false, message: "Please select a valid holding facility." };
  }

  const sentencesRaw = String(formData.get("sentencesJson") || "[]");
  let parsedCounts: {
    sentenceType: "substantive" | "subsequent";
    execution: "concurrent" | "consecutive";
    offence?: string;
    years: number;
    months: number;
    days: number;
  }[] = [];

  try {
    parsedCounts = JSON.parse(sentencesRaw);
  } catch {
    parsedCounts = [];
  }

  try {
    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(inmates)
        .values({
          inmateNumber,
          serial,
          firstName,
          lastName,
          otherName,
          dateOfBirth,
          age,
          gender,
          maritalStatus,
          religion,
          children,
          occupation,
          employmentStatus,
          village,
          district,
          province,
          country,
          tribe,
          chief,
          nextOfKinRelationship,
          nextOfKinFirstName,
          nextOfKinLastName,
          nextOfKinContact,
          status: "active",
          category,
          crime,
          courtOfTrial,
          policeStation,
          convictionDate,
          epd,
          expiryDate,
          sentenceYears,
          sentenceMonths,
          sentenceDays,
          facilityId,
          gangId,
        }).returning();


      const newInmateId = Array.isArray(inserted) ? inserted[0]?.id : undefined;
      if (!newInmateId) return;

      const validCounts = parsedCounts.filter(
        (c) => c.years > 0 || c.months > 0 || c.days > 0
      );

      for (let idx = 0; idx < validCounts.length; idx++) {
        const c = validCounts[idx];
        await tx.insert(inmateSentences).values({
          inmateId: newInmateId,
          countNumber: idx + 1,
          sentenceType: c.sentenceType || "substantive",
          execution: idx === 0 ? "concurrent" : c.execution || "concurrent",
          offence: c.offence?.trim() || crime,
          courtOfTrial,
          convictionDate,
          years: c.years,
          months: c.months,
          days: c.days,
          epd,
          expiryDate,
        });
      }

      if (epd) {
        await tx.insert(inmateEpdHistory).values({
          inmateId: newInmateId,
          previousEpd: null,
          newEpd: epd,
          previousExpiryDate: null,
          newExpiryDate: expiryDate,
          reason: "initial_admission",
          daysAdjusted: 0,
          remarks: "Initial EPD calculated on admission",
          recordedById: actor.id,
        });
      }
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Database error";
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return {
        success: false,
        message: `Inmate number "${inmateNumber}" already exists.`,
      };
    }
    return { success: false, message: `Failed to admit inmate: ${msg}` };
  }

  revalidatePath("/inmates");
  redirect("/inmates");
}


export async function adjustInmateEpd(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !actor.canAdmit) {
    return { success: false, message: "Unauthorized to adjust EPD." };
  }

  const inmateId = Number(formData.get("inmateId"));
  const reason = formData.get(
    "reason"
  ) as (typeof epdAdjustmentReasonEnum.enumValues)[number];
  const daysAdjusted = Number(formData.get("daysAdjusted") || 0);
  const manualNewEpd = String(formData.get("newEpd") || "").trim();
  const remarks = String(formData.get("remarks") || "").trim();

  if (!inmateId || !reason || !remarks) {
    return { success: false, message: "Reason and remarks are required." };
  }

  const [inmate] = await db
    .select({
      id: inmates.id,
      facilityId: inmates.facilityId,
      epd: inmates.epd,
      expiryDate: inmates.expiryDate,
    })
    .from(inmates)
    .where(eq(inmates.id, inmateId))
    .limit(1);

  if (!inmate) return { success: false, message: "Inmate not found." };
  if (!actor.isHeadquarters && inmate.facilityId !== actor.facilityId) {
    return { success: false, message: "Inmate belongs to another facility." };
  }

  let computedNewEpd = manualNewEpd;
  let computedNewExpiry = inmate.expiryDate;

  if (!computedNewEpd && inmate.epd) {
    const parts = inmate.epd.split("-").map(Number);
    const baseUtc = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const msPerDay = 1000 * 60 * 60 * 24;
    computedNewEpd = new Date(baseUtc.getTime() + daysAdjusted * msPerDay)
      .toISOString()
      .split("T")[0];
  }

  if (reason === "remand_deduction" && inmate.expiryDate && daysAdjusted < 0) {
    const expParts = inmate.expiryDate.split("-").map(Number);
    const expUtc = new Date(
      Date.UTC(expParts[0], expParts[1] - 1, expParts[2])
    );
    const msPerDay = 1000 * 60 * 60 * 24;
    computedNewExpiry = new Date(expUtc.getTime() + daysAdjusted * msPerDay)
      .toISOString()
      .split("T")[0];
  }

  if (!computedNewEpd) {
    return {
      success: false,
      message: "Enter a new EPD date or ensure an existing EPD is set.",
    };
  }

  try {
    await db.transaction(async (tx) => {
      await tx.insert(inmateEpdHistory).values({
        inmateId,
        previousEpd: inmate.epd,
        newEpd: computedNewEpd,
        previousExpiryDate: inmate.expiryDate,
        newExpiryDate: computedNewExpiry,
        reason,
        daysAdjusted,
        remarks,
        recordedById: actor.id,
      });

      await tx
        .update(inmates)
        .set({
          epd: computedNewEpd,
          expiryDate: computedNewExpiry,
          updatedAt: new Date(),
        })
        .where(eq(inmates.id, inmateId));
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Database error";
    return { success: false, message: `Failed to update EPD: ${msg}` };
  }

  revalidatePath(`/inmates/${inmateId}`);
  revalidatePath("/inmates");
  return {
    success: true,
    message: `EPD updated to ${computedNewEpd} and logged.`,
  };
}

export async function updateInmateStatus(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !actor.canAdmit) {
    return { success: false, message: "Unauthorized to update status." };
  }

  const inmateId = Number(formData.get("inmateId"));
  const status = formData.get(
    "status"
  ) as (typeof inmateStatusEnum.enumValues)[number];
  const category = formData.get(
    "category"
  ) as (typeof categoryEnum.enumValues)[number];
  const releaseDate =
    String(formData.get("releaseDate") || "").trim() || null;

  if (!inmateId || !status || !category) {
    return { success: false, message: "Invalid status or category." };
  }

  if (!actor.isHeadquarters) {
    const [target] = await db
      .select({ facilityId: inmates.facilityId })
      .from(inmates)
      .where(eq(inmates.id, inmateId))
      .limit(1);
    if (!target || target.facilityId !== actor.facilityId) {
      return { success: false, message: "Inmate belongs to another facility." };
    }
  }

  try {
    await db
      .update(inmates)
      .set({
        status,
        category,
        releaseDate: status === "released" ? releaseDate : null,
        updatedAt: new Date(),
      })
      .where(eq(inmates.id, inmateId));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Database error";
    return { success: false, message: `Failed to update status: ${msg}` };
  }

  revalidatePath(`/inmates/${inmateId}`);
  revalidatePath("/inmates");
  return {
    success: true,
    message: "Classification and custody status updated.",
  };
}

export async function getInmateFormOptions() {
  const [facilityList, gangList] = await Promise.all([
    db
      .select({ id: facilities.id, name: facilities.name, type: facilities.type })
      .from(facilities)
      .orderBy(asc(facilities.name)),
    db
      .select({ id: gangs.id, name: gangs.gangName })
      .from(gangs)
      .orderBy(asc(gangs.gangName)),
  ]);

  return {
    facilities: facilityList,
    gangs: gangList,
  };
}

export async function updateInmatePhoto(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !actor.canAdmit) {
    return { success: false, message: "Unauthorized to update inmate photo." };
  }

  const inmateId = Number(formData.get("inmateId"));
  const imageUrl = String(formData.get("imageUrl") || "").trim() || null;

  if (!inmateId || !imageUrl) {
    return { success: false, message: "Please select and upload a photo first." };
  }

  if (!actor.isHeadquarters) {
    const [target] = await db
      .select({ facilityId: inmates.facilityId })
      .from(inmates)
      .where(eq(inmates.id, inmateId))
      .limit(1);
    if (!target || target.facilityId !== actor.facilityId) {
      return { success: false, message: "Inmate belongs to another facility." };
    }
  }

  await db
    .update(inmates)
    .set({ imageUrl, updatedAt: new Date() })
    .where(eq(inmates.id, inmateId));

  revalidatePath(`/inmates/${inmateId}`);
  revalidatePath("/inmates");
  return { success: true, message: "Inmate identification photo updated." };
}

