import { Suspense } from "react";
import { eq, count } from "drizzle-orm";
import { db } from "../../db";
import { discharges, inmateTransfers } from "../../db/schema";
import NavLinks from "./NavLinks";

async function NavbarWithCounts() {
  let pendingDischarges = 0;
  let incomingTransfers = 0;

  try {
    const [[dischargeRow], [transferRow]] = await Promise.all([
      db
        .select({ value: count() })
        .from(discharges)
        .where(eq(discharges.approved, false)),
      db
        .select({ value: count() })
        .from(inmateTransfers)
        .where(eq(inmateTransfers.status, "pending")),
    ]);

    pendingDischarges = Number(dischargeRow?.value ?? 0);
    incomingTransfers = Number(transferRow?.value ?? 0);
  } catch (error) {
    console.error("Navbar counts query failed:", error);
  }

  return (
    <NavLinks
      counts={{
        pendingDischarges,
        incomingTransfers,
        outgoingTransfers: 0,
      }}
    />
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavLinks />}>
      <NavbarWithCounts />
    </Suspense>
  );
}
