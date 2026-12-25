import { Suspense } from "react";
import { asc, eq, count } from "drizzle-orm";
import { db } from "../../db";
import { facilities, users } from "../../db/schema";
import FacilitiesClient from "./FacilitiesClient";


async function FacilitiesData() {
  const allFacilities = await db
    .select({
      id: facilities.id,
      name: facilities.name,
      type: facilities.type,
      numberofOfficers: count(users.id), // Live count of officers assigned to this facility
      numberofEmployees: facilities.numberofEmployees,
      capacity: facilities.capacity,
    })
    .from(facilities)
    .leftJoin(users, eq(users.facility, facilities.id))
    .groupBy(facilities.id)
    .orderBy(asc(facilities.name));

  return <FacilitiesClient facilities={allFacilities} />;
}

export default function FacilitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-64">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      }
    >
      <FacilitiesData />
    </Suspense>
  );
}
