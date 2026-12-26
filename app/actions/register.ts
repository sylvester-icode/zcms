"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema/users";

export type RegisterFieldErrors = Partial<
  Record<
    | "firstname"
    | "surname"
    | "nrc"
    | "gender"
    | "maritalStatus"
    | "dateOfBirth"
    | "religion"
    | "phone"
    | "servicenumber"
    | "employeenumber"
    | "dateOfEmployment"
    | "rank"
    | "role"
    | "facility"
    | "bankName"
    | "bankAccountNumber"
    | "username"
    | "password",
    string
  >
>;

export type RegisterState = {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: RegisterFieldErrors;
  user?: {
    firstname?: string;
    surname?: string;
    username?: string;
    servicenumber?: string;
    employeenumber?: string;
    nrc?: string;
    phone?: string;
    gender?: "male" | "female";
    maritalStatus?: "single" | "married" | "divorced" | "widowed";
    religion?: string;
    rank?: string;
    role?: "gate_keeper" | "reception" | "do" | "hr" | "admin";
    dateOfBirth?: string;
    dateOfEmployment?: string;
    bankName?: string;
    bankAccountNumber?: string;
    facility?: string;
    imageUrl?: string;
  };
};

export async function registerUser(
  _prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const firstname = String(formData.get("firstname") || "").trim();
  const surname = String(formData.get("surname") || "").trim();
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");
  const servicenumberRaw = String(formData.get("servicenumber") || "").trim();
  const employeenumberRaw = String(formData.get("employeenumber") || "").trim();
  const nrc = String(formData.get("nrc") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const gender = formData.get("gender") as "male" | "female";
  const maritalStatus = formData.get("maritalStatus") as
    | "single"
    | "married"
    | "divorced"
    | "widowed";
  const religion = String(formData.get("religion") || "").trim();
  const rankRaw = String(formData.get("rank") || "");
  const rank = rankRaw
    ? (rankRaw as typeof users.$inferInsert.rank)
    : null;
  const role = (formData.get("role") || "gate_keeper") as
    | "gate_keeper"
    | "reception"
    | "do"
    | "hr"
    | "admin";
  const dateOfBirth = String(formData.get("dateOfBirth") || "");
  const dateOfEmployment = String(formData.get("dateOfEmployment") || "");
  const bankName = String(formData.get("bankName") || "").trim();
  const bankAccountNumber = String(formData.get("bankAccountNumber") || "").trim();
  const facilityRaw = String(formData.get("facility") || "");
  const facility = facilityRaw ? Number(facilityRaw) : null;
  const imageUrl = String(formData.get("imageUrl") || "").trim() || null;

  const preservedFields: RegisterState["user"] = {
    firstname,
    surname,
    username,
    servicenumber: servicenumberRaw,
    employeenumber: employeenumberRaw,
    nrc,
    phone,
    gender,
    maritalStatus,
    religion,
    rank: rankRaw,
    role,
    dateOfBirth,
    dateOfEmployment,
    bankName,
    bankAccountNumber,
    facility: facilityRaw,
    imageUrl: imageUrl ?? undefined,
  };

  const fieldErrors: RegisterFieldErrors = {};

  if (!firstname) fieldErrors.firstname = "First name is required.";
  if (!surname) fieldErrors.surname = "Surname is required.";
  if (!nrc) {
    fieldErrors.nrc = "NRC number is required.";
  } else if (nrc.length !== 11) {
    fieldErrors.nrc = "NRC must be 11 characters (e.g. 123456/10/1).";
  }
  if (!dateOfBirth) fieldErrors.dateOfBirth = "Date of birth is required.";
  if (!religion) fieldErrors.religion = "Religion is required.";
  if (!phone) {
    fieldErrors.phone = "Phone number is required.";
  } else if (phone.length < 10) {
    fieldErrors.phone = "Enter a valid phone number (e.g. 097XXXXXXX).";
  }
  if (!servicenumberRaw || Number.isNaN(Number(servicenumberRaw))) {
    fieldErrors.servicenumber = "Valid service number is required.";
  }
  if (!employeenumberRaw || Number.isNaN(Number(employeenumberRaw))) {
    fieldErrors.employeenumber = "Valid employee number is required.";
  }
  if (!dateOfEmployment) {
    fieldErrors.dateOfEmployment = "Date of employment is required.";
  }
  if (!bankName) fieldErrors.bankName = "Bank name is required.";
  if (!bankAccountNumber) {
    fieldErrors.bankAccountNumber = "Bank account number is required.";
  }
  if (!username) {
    fieldErrors.username = "Username is required.";
  } else if (username.length < 3) {
    fieldErrors.username = "Username must be at least 3 characters.";
  }
  if (!password) {
    fieldErrors.password = "Password is required.";
  } else if (password.length < 6) {
    fieldErrors.password = "Password must be at least 6 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      error: "Please fix the highlighted fields below.",
      fieldErrors,
      user: preservedFields,
    };
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    await db.insert(users).values({
      firstname,
      surname,
      name: `${firstname} ${surname}`,
      username,
      passwordHash,
      servicenumber: Number(servicenumberRaw),
      employeenumber: Number(employeenumberRaw),
      nrc,
      phone,
      gender,
      maritalStatus,
      religion,
      rank,
      role,
      dateOfBirth,
      dateOfEmployment,
      bankName,
      bankAccountNumber,
      facility,
      imageUrl,
    });

    revalidatePath("/officers");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Officer ${firstname} ${surname} (#${servicenumberRaw}) registered successfully!`,
    };
  } catch (err: unknown) {
    const pgErr = err as {
      message?: string;
      cause?: { detail?: string; constraint?: string; message?: string };
    };
    const combined = [
      pgErr?.message,
      pgErr?.cause?.message,
      pgErr?.cause?.detail,
      pgErr?.cause?.constraint,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const dbFieldErrors: RegisterFieldErrors = {};

    if (combined.includes("username")) {
      dbFieldErrors.username = "This username is already taken.";
    }
    if (combined.includes("nrc")) {
      dbFieldErrors.nrc = "This NRC is already registered.";
    }
    if (combined.includes("servicenumber")) {
      dbFieldErrors.servicenumber = "This service number is already registered.";
    }
    if (combined.includes("employee_number") || combined.includes("employeenumber")) {
      dbFieldErrors.employeenumber = "This employee number is already registered.";
    }
    if (combined.includes("phone")) {
      dbFieldErrors.phone = "This phone number is already registered.";
    }

    if (Object.keys(dbFieldErrors).length > 0) {
      return {
        error: "Some details are already registered to another officer.",
        fieldErrors: dbFieldErrors,
        user: preservedFields,
      };
    }

    return {
      error: "Failed to register officer. Check all fields and try again.",
      user: preservedFields,
    };
  }
}
