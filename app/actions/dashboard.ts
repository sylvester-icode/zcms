"use server";

import { eq, and, asc, gte, lte, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { inmates, inmateEscapes } from "@/db/schema/inmates";
import { cells } from "@/db/schema/cells";
import { gangs } from "@/db/schema/gangs";
import { visitors, otherPersons, discharges } from "@/db/schema/gateLogs";
import { inmateTransfers } from "@/db/schema/transfers";
import { officerLeaves } from "@/db/schema/leaves";
import { users } from "@/db/schema/users";
import { facilities } from "@/db/schema/facilities";
import { auth } from "@/auth";

const DASHBOARD_ROLES = new Set([
  "gate_keeper",
  "reception",
  "do",
  "hr",
  "admin",
]);

export async function getDashboardData() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const username = session?.user?.email ?? null;
  if (!userId && !username) return null;

  const [actor] = await db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      facilityId: users.facility,
      facilityName: facilities.name,
      facilityType: facilities.type,
    })
    .from(users)
    .leftJoin(facilities, eq(users.facility, facilities.id))
    .where(userId ? eq(users.id, userId) : eq(users.username, username!))
    .limit(1);

  if (!actor || !DASHBOARD_ROLES.has(actor.role)) return null;

  const isHeadquarters = actor.facilityType === "headquarters";
  const todayIso = new Date().toISOString().split("T")[0];
  const in30DaysIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const inmateScope = isHeadquarters
    ? eq(inmates.status, "active")
    : and(
        eq(inmates.status, "active"),
        eq(inmates.facilityId, actor.facilityId ?? -1)
      );

  const [
    categoryCounts,
    upcomingReleases,
    atLargeEscapes,
    gangOutStats,
    penalBlockRes,
    officerCountRes,
    activeLeaves,
    pendingVisitorsRes,
    pendingDischargesRes,
    pendingTransfersRes,
    insideGateRes,
    stationBreakdown,
  ] = await Promise.all([
    // 1. categoryCounts
    db
      .select({
        category: inmates.category,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(inmates)
      .where(inmateScope)
      .groupBy(inmates.category),

    // 2. upcomingReleases
    db
      .select({
        id: inmates.id,
        inmateNumber: inmates.inmateNumber,
        firstName: inmates.firstName,
        lastName: inmates.lastName,
        category: inmates.category,
        epd: inmates.epd,
        expiryDate: inmates.expiryDate,
        facilityName: facilities.name,
      })
      .from(inmates)
      .leftJoin(facilities, eq(inmates.facilityId, facilities.id))
      .where(
        and(
          inmateScope,
          gte(inmates.epd, todayIso),
          lte(inmates.epd, in30DaysIso)
        )
      )
      .orderBy(asc(inmates.epd))
      .limit(10),

    // 3. atLargeEscapes
    db
      .select({
        id: inmateEscapes.id,
        inmateId: inmates.id,
        inmateNumber: inmates.inmateNumber,
        firstName: inmates.firstName,
        lastName: inmates.lastName,
        escapeDate: inmateEscapes.escapeDate,
        facilityName: facilities.name,
      })
      .from(inmateEscapes)
      .innerJoin(inmates, eq(inmateEscapes.inmateId, inmates.id))
      .leftJoin(facilities, eq(inmateEscapes.facilityId, facilities.id))
      .where(
        isHeadquarters
          ? eq(inmateEscapes.status, "at_large")
          : and(
              eq(inmateEscapes.status, "at_large"),
              eq(inmateEscapes.facilityId, actor.facilityId ?? -1)
            )
      )
      .orderBy(asc(inmateEscapes.escapeDate)),

    // 4. gangOutStats
    db
      .select({
        totalOut: sql<number>`COALESCE(SUM(${gangs.numberOut}), 0)::int`,
      })
      .from(gangs)
      .where(
        isHeadquarters
          ? undefined
          : eq(gangs.facilityId, actor.facilityId ?? -1)
      ),

    // 5. penalBlockRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(inmates)
      .innerJoin(cells, eq(inmates.cellId, cells.id))
      .where(
        and(
          inmateScope,
          sql`${cells.category}::text IN ('penal_block', 'isolation')`
        )
      ),

    // 6. officerCountRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(users)
      .where(
        isHeadquarters
          ? undefined
          : eq(users.facility, actor.facilityId ?? -1)
      ),

    // 7. activeLeaves
    db
      .select({
        id: officerLeaves.id,
        officerName: users.name,
        serviceNumber: users.servicenumber,
        leaveType: officerLeaves.leaveType,
        endDate: officerLeaves.endDate,
        facilityName: facilities.name,
      })
      .from(officerLeaves)
      .innerJoin(users, eq(officerLeaves.officerId, users.id))
      .leftJoin(facilities, eq(officerLeaves.facilityId, facilities.id))
      .where(
        and(
          sql`${officerLeaves.status}::text = 'approved'`,
          lte(officerLeaves.startDate, todayIso),
          gte(officerLeaves.endDate, todayIso),
          isHeadquarters
            ? undefined
            : eq(officerLeaves.facilityId, actor.facilityId ?? -1)
        )
      ),

    // 8. pendingVisitorsRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(visitors)
      .where(
        and(
          eq(visitors.approved, false),
          isHeadquarters
            ? undefined
            : eq(visitors.facility, actor.facilityId ?? -1)
        )
      ),

    // 9. pendingDischargesRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(discharges)
      .where(
        and(
          eq(discharges.approved, false),
          isHeadquarters
            ? undefined
            : eq(discharges.facility, actor.facilityId ?? -1)
        )
      ),

    // 10. pendingTransfersRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(inmateTransfers)
      .where(
        and(
          sql`${inmateTransfers.status}::text IN ('pending', 'in_transit')`,
          isHeadquarters
            ? undefined
            : eq(inmateTransfers.toFacilityId, actor.facilityId ?? -1)
        )
      ),

    // 11. insideGateRes
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(otherPersons)
      .where(
        and(
          isNull(otherPersons.timeOut),
          isHeadquarters
            ? undefined
            : eq(otherPersons.facility, actor.facilityId ?? -1)
        )
      ),

    // 12. stationBreakdown
    isHeadquarters
      ? db
          .select({
            id: facilities.id,
            name: facilities.name,
            type: facilities.type,
            activeInmates: sql<number>`(
              SELECT COUNT(*)::int FROM ${inmates}
              WHERE ${inmates.facilityId} = ${facilities.id} AND ${inmates.status} = 'active'
            )`,
            assignedOfficers: sql<number>`(
              SELECT COUNT(*)::int FROM ${users}
              WHERE ${users.facility} = ${facilities.id}
            )`,
          })
          .from(facilities)
          .orderBy(asc(facilities.name))
      : Promise.resolve([]),
  ]);

  const byCategory: Record<string, number> = {};
  let totalActiveInmates = 0;
  for (const row of categoryCounts) {
    byCategory[row.category] = row.count;
    totalActiveInmates += row.count;
  }

  return {
    actor: { ...actor, isHeadquarters },
    todayIso,
    lockup: {
      totalActive: totalActiveInmates,
      convict: (byCategory.convict ?? 0) + (byCategory.h_e_p ?? 0),
      remand: (byCategory.remand ?? 0) + (byCategory.juvenile_remand ?? 0),
      juvenile: byCategory.juvenile ?? 0,
      lifeAndCondemned:
        (byCategory.life ?? 0) + (byCategory.condemned ?? 0),
      outOnGangs: gangOutStats[0]?.totalOut ?? 0,
      penalBlock: penalBlockRes[0]?.count ?? 0,
      atLarge: atLargeEscapes.length,
    },
    staff: {
      totalOfficers: officerCountRes[0]?.count ?? 0,
      awayToday: activeLeaves.length,
      activeLeaves,
    },
    alerts: {
      pendingVisitors: pendingVisitorsRes[0]?.count ?? 0,
      pendingDischarges: pendingDischargesRes[0]?.count ?? 0,
      incomingTransfers: pendingTransfersRes[0]?.count ?? 0,
      insideGate: insideGateRes[0]?.count ?? 0,
    },
    upcomingReleases,
    atLargeEscapes,
    stationBreakdown,
  };
}
