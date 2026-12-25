import { Suspense } from "react";
import { connection } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema/facilities";
import RegisterForm, { type FacilityOption } from "./RegisterForm";

async function RegisterFormLoader() {
  await connection();

  let rows: FacilityOption[] = [];
  try {
    rows = await db
      .select({
        id: facilities.id,
        name: facilities.name,
        type: facilities.type,
      })
      .from(facilities)
      .orderBy(asc(facilities.name));
  } catch (err) {
    console.error("Failed to load facilities for registration:", err);
  }

  return <RegisterForm facilities={rows} />;
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <span className="loading loading-spinner loading-lg text-primary" />
            <p className="text-sm text-base-content/70">
              Loading registration form...
            </p>
          </div>
        </div>
      }
    >
      <RegisterFormLoader />
    </Suspense>
  );
}
