"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { visitors } from "@/db/schema/gateLogs";
import { auth } from "@/auth";

export async function createVisitor(formData: FormData) {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : 1;

  const facilityId = Number(formData.get("facility"));
  const inmateId = Number(formData.get("inmate"));
  const nrc = String(formData.get("nrc") || "").trim();
  const firstname = String(formData.get("firstname") || "").trim();
  const lastname = String(formData.get("lastname") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const contact = String(formData.get("contact") || "").trim();

  const item1 = String(formData.get("item1") || "").trim();
  const item2 = String(formData.get("item2") || "").trim();
  const item3 = String(formData.get("item3") || "").trim();
  const itemsBrought =
    item1 || item2 || item3 ? [{ item1, item2, item3 }] : [];

  await db.insert(visitors).values({
    nrc,
    firstname,
    lastname,
    relationship,
    address,
    contact,
    inmate: inmateId,
    facility: facilityId,
    preparedBy: userId,
    approved: false,
    itemsBrought,
  });

  revalidatePath("/visitors");
}

export async function approveVisitor(visitorId: number) {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : 1;

  await db
    .update(visitors)
    .set({
      approved: true,
      receivedBy: userId,
      updatedAt: new Date(),
    })
    .where(eq(visitors.id, visitorId));

  revalidatePath("/visitors");
}
