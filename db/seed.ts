import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { facilities } from "./schema/facilities";
import { users } from "./schema/users";

async function seed() {
  console.log("Starting ZCMS database seed...");

  // 1. Ensure ZCS National Headquarters (Kabwe) exists
  const hqName = "ZCS National Headquarters (Lusaka)";
  let [hq] = await db
    .select()
    .from(facilities)
    .where(eq(facilities.name, hqName))
    .limit(1);

  if (!hq) {
    await db.execute(
      sql`INSERT INTO "facilities" ("name", "type", "number_of_officers", "number_of_employees", "capacity")
          VALUES (${hqName}, 'headquarters', 0, 0, 0)`
    );
    [hq] = await db
      .select()
      .from(facilities)
      .where(eq(facilities.name, hqName))
      .limit(1);
    console.log(`Created facility: ${hq.name} (ID: ${hq.id})`);
  } else {
    console.log(`Facility already exists: ${hq.name} (ID: ${hq.id})`);
  }

  // 2. Ensure initial Admin user exists
  const adminUsername = process.env.SEED_ADMIN_USERNAME || "admin";
  const rawAdminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@ZCMS2026!";

  const [existingAdmin] = await db
    .select()
    .from(users)
    .where(eq(users.username, adminUsername))
    .limit(1);

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(rawAdminPassword, 12);

    await db.execute(
      sql`INSERT INTO "users" (
            "username",
            "marital_status",
            "firstname",
            "surname",
            "servicenumber",
            "name",
            "password_hash",
            "nrc",
            "religion",
            "gender",
            "rank",
            "role",
            "dateofbirth",
            "date_of_employment",
            "phone",
            "employee_number",
            "bank_name",
            "bank_account_number",
            "facility"
          ) VALUES (
            ${adminUsername},
            'single',
            'System',
            'Administrator',
            9920,
            'System Administrator',
            ${hashedPassword},
            '000000/00/1',
            'Christian',
            'male',
            'warder',
            'admin',
            '1985-01-01',
            '2015-01-01',
            '0970000000',
            10001,
            'Zanaco',
            '0000000000000',
            ${hq.id}
          )`
    );

    console.log(`Created Admin user "${adminUsername}" (hashed with bcrypt cost 12).`);
  } else {
    console.log(`Admin user "${adminUsername}" already exists.`);
  }

  console.log("ZCMS seed completed successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
