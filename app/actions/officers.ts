"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { eq, desc, asc, and, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  promotions,
  educationBackgrounds,
  nextOfKin,
  children,
  fingerprints,
} from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { auth } from "@/auth";

const OFFICER_VIEW_ROLES = new Set(["do", "hr", "admin"]);
const OFFICER_EDIT_ROLES = new Set(["hr", "admin"]);

export type OfficerActor = {
  id: number;
  role: typeof users.$inferSelect.role;
  facilityId: number | null;
  facilityName: string | null;
  facilityType: typeof facilities.$inferSelect.type | null;
  isHeadquarters: boolean;
  canEdit: boolean;
};

export async function getAuthorizedOfficerViewer(): Promise<OfficerActor | null> {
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

  if (!actor || !OFFICER_VIEW_ROLES.has(actor.role)) {
    return null;
  }

  return {
    ...actor,
    isHeadquarters: actor.facilityType === "headquarters",
    canEdit: OFFICER_EDIT_ROLES.has(actor.role),
  };
}

async function getAuthorizedOfficerEditor(): Promise<OfficerActor | null> {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor || !actor.canEdit) return null;
  return actor;
}

export type OfficerFilters = {
  search?: string;
  facilityId?: number;
  role?: typeof users.$inferSelect.role;
};

export async function getOfficers(filters: OfficerFilters = {}) {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor) return [];

  const conditions = [];

  if (actor.isHeadquarters) {
    if (filters.facilityId) {
      conditions.push(eq(users.facility, filters.facilityId));
    }
  } else {
    if (!actor.facilityId) return [];
    conditions.push(eq(users.facility, actor.facilityId));
  }

  if (filters.role) {
    conditions.push(eq(users.role, filters.role));
  }

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(users.name, term),
        ilike(users.firstname, term),
        ilike(users.surname, term),
        ilike(users.nrc, term),
        sql`CAST(${users.servicenumber} AS TEXT) ILIKE ${term}`,
        sql`CAST(${users.employeenumber} AS TEXT) ILIKE ${term}`
      )
    );
  }

  return await db
    .select({
      id: users.id,
      servicenumber: users.servicenumber,
      employeenumber: users.employeenumber,
      firstname: users.firstname,
      surname: users.surname,
      name: users.name,
      nrc: users.nrc,
      gender: users.gender,
      phone: users.phone,
      rank: users.rank,
      role: users.role,
      imageUrl: users.imageUrl,
      dateOfEmployment: users.dateOfEmployment,
      facilityId: users.facility,
      facilityName: facilities.name,
      facilityType: facilities.type,
    })
    .from(users)
    .leftJoin(facilities, eq(users.facility, facilities.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(users.surname), asc(users.firstname));
}

export async function getOfficerById(officerId: number) {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor || !officerId) return null;

  const [officer] = await db
    .select({
      id: users.id,
      username: users.username,
      servicenumber: users.servicenumber,
      employeenumber: users.employeenumber,
      firstname: users.firstname,
      surname: users.surname,
      name: users.name,
      nrc: users.nrc,
      religion: users.religion,
      gender: users.gender,
      maritalStatus: users.maritalStatus,
      dateOfBirth: users.dateOfBirth,
      dateOfEmployment: users.dateOfEmployment,
      phone: users.phone,
      rank: users.rank,
      role: users.role,
      imageUrl: users.imageUrl,
      bankName: users.bankName,
      bankAccountNumber: users.bankAccountNumber,
      facilityId: users.facility,
      facilityName: facilities.name,
      facilityType: facilities.type,
    })
    .from(users)
    .leftJoin(facilities, eq(users.facility, facilities.id))
    .where(eq(users.id, officerId))
    .limit(1);

  if (!officer) return null;

  if (!actor.isHeadquarters && officer.facilityId !== actor.facilityId) {
    return null;
  }

  const [
    promotionHistory,
    education,
    kin,
    officerChildren,
    enrolledFingerprints,
  ] = await Promise.all([
    db
      .select()
      .from(promotions)
      .where(eq(promotions.userId, officerId))
      .orderBy(desc(promotions.dateOfPromotion)),
    db
      .select()
      .from(educationBackgrounds)
      .where(eq(educationBackgrounds.userId, officerId))
      .orderBy(desc(educationBackgrounds.startYear)),
    db.select().from(nextOfKin).where(eq(nextOfKin.userId, officerId)),
    db
      .select()
      .from(children)
      .where(eq(children.userId, officerId))
      .orderBy(asc(children.dateOfBirth)),
    db
      .select({
        id: fingerprints.id,
        finger: fingerprints.finger,
        qualityScore: fingerprints.qualityScore,
        isActive: fingerprints.isActive,
        createdAt: fingerprints.createdAt,
      })
      .from(fingerprints)
      .where(eq(fingerprints.userId, officerId)),
  ]);

  return {
    ...officer,
    bankName: actor.canEdit ? officer.bankName : null,
    bankAccountNumber: actor.canEdit ? officer.bankAccountNumber : null,
    promotions: promotionHistory,
    education,
    nextOfKin: kin,
    children: officerChildren,
    fingerprints: enrolledFingerprints,
  };
}

export async function getAllFacilitiesForFilter() {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor || !actor.isHeadquarters) return [];

  return await db
    .select({
      id: facilities.id,
      name: facilities.name,
      type: facilities.type,
    })
    .from(facilities)
    .orderBy(asc(facilities.name));
}

export async function recordPromotion(formData: FormData) {
  const actor = await getAuthorizedOfficerEditor();
  if (!actor) return;

  const officerId = Number(formData.get("officerId"));
  const rankName = formData.get("rankName") as typeof users.$inferInsert.rank;
  const dateOfPromotion = String(formData.get("dateOfPromotion") || "");
  const remarks = String(formData.get("remarks") || "").trim() || null;

  if (!officerId || !rankName || !dateOfPromotion) return;

  if (!actor.isHeadquarters) {
    const [target] = await db
      .select({ facility: users.facility })
      .from(users)
      .where(eq(users.id, officerId))
      .limit(1);
    if (!target || target.facility !== actor.facilityId) return;
  }

  await db.insert(promotions).values({
    userId: officerId,
    rankName,
    dateOfPromotion,
    remarks,
  });

  await db
    .update(users)
    .set({ rank: rankName })
    .where(eq(users.id, officerId));

  revalidatePath(`/officers/${officerId}`);
  revalidatePath("/officers");
}

export async function updateOfficerDeployment(formData: FormData) {
  const actor = await getAuthorizedOfficerEditor();
  if (!actor) return;

  const officerId = Number(formData.get("officerId"));
  const facilityRaw = String(formData.get("facility") || "");
  const newFacilityId = facilityRaw ? Number(facilityRaw) : null;
  const role = formData.get("role") as typeof users.$inferInsert.role;

  if (!officerId || !role) return;

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ facility: users.facility })
      .from(users)
      .where(eq(users.id, officerId))
      .limit(1);

    if (!existing) return;

    if (!actor.isHeadquarters) {
      if (existing.facility !== actor.facilityId) return;
      if (newFacilityId !== actor.facilityId) return;
    }

    await tx
      .update(users)
      .set({ facility: newFacilityId, role })
      .where(eq(users.id, officerId));

    if (existing.facility && existing.facility !== newFacilityId) {
      await tx
        .update(facilities)
        .set({
          numberofOfficers: sql`GREATEST(${facilities.numberofOfficers} - 1, 0)`,
        })
        .where(eq(facilities.id, existing.facility));
    }

    if (newFacilityId && existing.facility !== newFacilityId) {
      await tx
        .update(facilities)
        .set({ numberofOfficers: sql`${facilities.numberofOfficers} + 1` })
        .where(eq(facilities.id, newFacilityId));
    }
  });

  revalidatePath(`/officers/${officerId}`);
  revalidatePath("/officers");
  revalidatePath("/facilities");
}

export type ResetPasswordResult = {
  success: boolean;
  message: string;
} | null;

export async function resetOfficerPassword(
  _prevState: ResetPasswordResult,
  formData: FormData
): Promise<ResetPasswordResult> {
  const actor = await getAuthorizedOfficerEditor();
  if (!actor) {
    return {
      success: false,
      message: "Only HR or Admin officers can reset passwords.",
    };
  }

  const targetOfficerId = Number(formData.get("officerId"));
  const newPassword = String(formData.get("newPassword") || "").trim();
  const confirmPassword = String(formData.get("confirmPassword") || "").trim();

  if (!targetOfficerId || newPassword.length < 8) {
    return {
      success: false,
      message: "New password must be at least 8 characters long.",
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      success: false,
      message: "Passwords do not match.",
    };
  }

  const [target] = await db
    .select({ id: users.id, facilityId: users.facility, name: users.name })
    .from(users)
    .where(eq(users.id, targetOfficerId))
    .limit(1);

  if (!target) {
    return { success: false, message: "Officer record not found." };
  }

  if (!actor.isHeadquarters && target.facilityId !== actor.facilityId) {
    return {
      success: false,
      message: "You can only reset passwords for officers at your facility.",
    };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, targetOfficerId));

  revalidatePath(`/officers/${targetOfficerId}`);
  return {
    success: true,
    message: `Password reset successfully for ${target.name}.`,
  };
}


