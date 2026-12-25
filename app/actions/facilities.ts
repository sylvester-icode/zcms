"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";

type FacilityInsert = typeof facilities.$inferInsert;

export async function createFacility(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const type = formData.get("type")
    ? (String(formData.get("type")) as FacilityInsert["type"])
    : undefined;
  const capacityRaw = formData.get("capacity");
  const capacity = capacityRaw ? Number(capacityRaw) : undefined;

  if (!name) {
    throw new Error("Facility name is required.");
  }

  await db.insert(facilities).values({
    name,
    ...(type ? { type } : {}),
    numberofOfficers: 0,
    numberofEmployees: 0,
    ...(capacity !== undefined ? { capacity } : {}),
  });

  revalidatePath("/facilities");
  revalidatePath("/register");
  revalidatePath("/visitors");
}

export async function deleteFacility(id: number) {
  await db.delete(facilities).where(eq(facilities.id, id));
  revalidatePath("/facilities");
}
