import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { db } from "../../db";
import { visitors, inmates, facilities } from "../../db/schema";
import VisitorsClient from "./VisitorsClient";

async function VisitorsData() {
  const [allVisitors, allFacilities, allInmates] = await Promise.all([
    db.query.visitors.findMany({
      orderBy: [desc(visitors.createdAt)],
      with: {
        facilityDetails: {
          columns: {
            id: true,
            name: true,
          },
        },
        inmateDetails: {
          columns: {
            id: true,
            firstName: true,
            lastName: true,
            inmateNumber: true,
          },
        },
        preparer: {
          columns: {
            name: true,
          },
        },
      },
    }),
    db
      .select({
        id: facilities.id,
        name: facilities.name,
      })
      .from(facilities),
    db
      .select({
        id: inmates.id,
        firstName: inmates.firstName,
        lastName: inmates.lastName,
        inmateNumber: inmates.inmateNumber,
        facilityId: inmates.facilityId,
      })
      .from(inmates),
  ]);

  return (
    <VisitorsClient
      visitors={allVisitors}
      facilities={allFacilities}
      inmates={allInmates}
    />
  );
}

export default function VisitorsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-64">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      }
    >
      <VisitorsData />
    </Suspense>
  );
}
