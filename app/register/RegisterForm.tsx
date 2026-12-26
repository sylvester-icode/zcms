"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  UserRound,
  AtSign,
  KeyRound,
  Phone,
  IdCard,
  Briefcase,
  Building2,
  Landmark,
  AlertCircle,
  Camera,
} from "lucide-react";
import { registerUser, type RegisterState } from "../actions/register";
import { useNotification } from "@/app/components/NotificationContext";

export type FacilityOption = {
  id: number;
  name: string;
  type:
    | "region"
    | "headquarters"
    | "open_air"
    | "medium"
    | "maximum"
    | "reformatory"
    | "college";
};

const RANKS = [
  { value: "trainee", label: "Trainee" },
  { value: "warder", label: "Warder" },
  { value: "wardress", label: "Wardress" },
  { value: "Sergeant", label: "Sergeant" },
  { value: "sub_inpector", label: "Sub Inspector" },
  { value: "inspector", label: "Inspector" },
  { value: "chief_inspector", label: "Chief Inspector" },
  { value: "assintant_superintendant", label: "Assistant Superintendent" },
  { value: "superintendant", label: "Superintendent" },
  { value: "senior_superintendant", label: "Senior Superintendent" },
  { value: "assitant_commissioner", label: "Assistant Commissioner" },
  {
    value: "senior_assitant_commissioner",
    label: "Senior Assistant Commissioner",
  },
  { value: "deputy_commissioner", label: "Deputy Commissioner" },
  { value: "commissioner", label: "Commissioner" },
  {
    value: "deputy_commissioner_general",
    label: "Deputy Commissioner General",
  },
  { value: "commissioner_general", label: "Commissioner General" },
];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="mt-1.5 inline-block rounded bg-error px-2.5 py-1 text-xs font-medium text-error-content">
      {message}
    </span>
  );
}

export default function RegisterForm({
  facilities = [],
}: {
  facilities?: FacilityOption[];
}) {
  const router = useRouter();
  const { showNotification } = useNotification();
  const initialState: RegisterState = {};
  const [state, formAction, isPending] = useActionState(
    registerUser,
    initialState
  );

  const [imageUrl, setImageUrl] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const saved = state?.user;
  const errors = state?.fieldErrors;

  const previewUrl = imageUrl || saved?.imageUrl || "";



  useEffect(() => {
    if (state?.error) {
      showNotification(state.error, "error");
    } else if (state?.success && state.message) {
      showNotification(state.message, "success");
      router.push("/officers");
      router.refresh();
    }
  }, [state, showNotification, router]);

   async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/officer-photo", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        showNotification(
          data.error || "Failed to upload officer photo.",
          "error"
        );
      } else {
        setImageUrl(data.url);
        showNotification("Officer portrait uploaded.", "success");
      }
    } catch {
      showNotification("Network error uploading photo.", "error");
    } finally {
      setUploadingPhoto(false);
    }
  }


  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <div className="card w-full max-w-4xl bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex flex-col items-center text-center mb-4">
            <Image
              src="/zcs.png"
              alt="ZCS Logo"
              width={90}
              height={90}
              unoptimized
              className="w-20 h-auto mb-2"
            />
            <h1 className="text-2xl font-bold">Officer Registration</h1>
            <p className="text-sm text-base-content/70">
              Create a new ZCMS officer account
            </p>
          </div>

          {state?.error && (
            <div role="alert" className="alert alert-error mb-4">
              <AlertCircle className="w-5 h-5" />
              <span>{state.error}</span>
            </div>
          )}

          <form
            key={JSON.stringify({ saved, errors })}
            action={formAction}
            noValidate
            className="space-y-6"
          >
            <input type="hidden" name="imageUrl" value={previewUrl} />

            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-base-200/60 border border-base-300">
               <div className="relative w-20 h-24 rounded-lg overflow-hidden bg-base-300 border border-base-300 shrink-0 flex items-center justify-center">
                {previewUrl ? (
                  <Image
                    src={previewUrl}
                    alt="Officer Portrait Preview"
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 opacity-40" />
                )}
              </div>

              <div className="space-y-1 text-center sm:text-left">
                <label className="text-sm font-semibold block">
                  Officer Service Portrait (Optional)
                </label>
                <p className="text-xs text-base-content/70">
                  Upload a clear passport/uniform photo (JPG, PNG, or WEBP, max
                  5MB).
                </p>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="file-input file-input-bordered file-input-xs max-w-xs mt-1"
                />
                {uploadingPhoto && (
                  <span className="text-xs text-primary ml-2">
                    Uploading...
                  </span>
                )}
              </div>
            </div>
                     <div>
              <h2 className="font-semibold text-base border-b border-base-300 pb-1 mb-3 flex items-center gap-2">
                <UserRound className="w-4 h-4 text-primary" />
                Personal Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-control">
                  <label htmlFor="firstname" className="label">
                    <span className="label-text">First Name *</span>
                  </label>
                  <input
                    id="firstname"
                    type="text"
                    name="firstname"
                    required
                    defaultValue={saved?.firstname}
                    className={`input input-bordered w-full ${
                      errors?.firstname ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.firstname} />
                </div>

                <div className="form-control">
                  <label htmlFor="surname" className="label">
                    <span className="label-text">Surname *</span>
                  </label>
                  <input
                    id="surname"
                    type="text"
                    name="surname"
                    required
                    defaultValue={saved?.surname}
                    className={`input input-bordered w-full ${
                      errors?.surname ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.surname} />
                </div>

                <div className="form-control">
                  <label htmlFor="nrc" className="label">
                    <span className="label-text flex items-center gap-1">
                      <IdCard className="w-4 h-4" /> NRC (11 chars) *
                    </span>
                  </label>
                  <input
                    id="nrc"
                    type="text"
                    name="nrc"
                    maxLength={11}
                    placeholder="123456/10/1"
                    required
                    defaultValue={saved?.nrc}
                    className={`input input-bordered w-full ${
                      errors?.nrc ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.nrc} />
                </div>

                <div className="form-control">
                  <label htmlFor="gender" className="label">
                    <span className="label-text">Gender *</span>
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    required
                    defaultValue={saved?.gender || "male"}
                    className="select select-bordered w-full"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <FieldError message={errors?.gender} />
                </div>

                <div className="form-control">
                  <label htmlFor="maritalStatus" className="label">
                    <span className="label-text">Marital Status *</span>
                  </label>
                  <select
                    id="maritalStatus"
                    name="maritalStatus"
                    required
                    defaultValue={saved?.maritalStatus || "single"}
                    className="select select-bordered w-full"
                  >
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </select>
                  <FieldError message={errors?.maritalStatus} />
                </div>

                <div className="form-control">
                  <label htmlFor="dateOfBirth" className="label">
                    <span className="label-text">Date of Birth *</span>
                  </label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    name="dateOfBirth"
                    required
                    defaultValue={saved?.dateOfBirth}
                    className={`input input-bordered w-full ${
                      errors?.dateOfBirth ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.dateOfBirth} />
                </div>

                <div className="form-control">
                  <label htmlFor="religion" className="label">
                    <span className="label-text">Religion *</span>
                  </label>
                  <input
                    id="religion"
                    type="text"
                    name="religion"
                    required
                    defaultValue={saved?.religion}
                    className={`input input-bordered w-full ${
                      errors?.religion ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.religion} />
                </div>

                <div className="form-control">
                  <label htmlFor="phone" className="label">
                    <span className="label-text flex items-center gap-1">
                      <Phone className="w-4 h-4" /> Phone *
                    </span>
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    maxLength={15}
                    placeholder="097..."
                    required
                    defaultValue={saved?.phone}
                    className={`input input-bordered w-full ${
                      errors?.phone ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.phone} />
                </div>
              </div>
            </div>
            <div>
              <h2 className="font-semibold text-base border-b border-base-300 pb-1 mb-3 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" />
                Service &amp; Station Assignment
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-control">
                  <label htmlFor="servicenumber" className="label">
                    <span className="label-text">Service Number *</span>
                  </label>
                  <input
                    id="servicenumber"
                    type="number"
                    name="servicenumber"
                    required
                    defaultValue={saved?.servicenumber}
                    className={`input input-bordered w-full ${
                      errors?.servicenumber ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.servicenumber} />
                </div>

                <div className="form-control">
                  <label htmlFor="employeenumber" className="label">
                    <span className="label-text">Employee Number *</span>
                  </label>
                  <input
                    id="employeenumber"
                    type="number"
                    name="employeenumber"
                    required
                    defaultValue={saved?.employeenumber}
                    className={`input input-bordered w-full ${
                      errors?.employeenumber ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.employeenumber} />
                </div>

                <div className="form-control">
                  <label htmlFor="dateOfEmployment" className="label">
                    <span className="label-text">Date of Employment *</span>
                  </label>
                  <input
                    id="dateOfEmployment"
                    type="date"
                    name="dateOfEmployment"
                    required
                    defaultValue={saved?.dateOfEmployment}
                    className={`input input-bordered w-full ${
                      errors?.dateOfEmployment ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.dateOfEmployment} />
                </div>

                <div className="form-control">
                  <label htmlFor="rank" className="label">
                    <span className="label-text">Rank</span>
                  </label>
                  <select
                    id="rank"
                    name="rank"
                    defaultValue={saved?.rank || ""}
                    className="select select-bordered w-full"
                  >
                    <option value="">Select Rank</option>
                    {RANKS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors?.rank} />
                </div>

                <div className="form-control">
                  <label htmlFor="role" className="label">
                    <span className="label-text">System Role *</span>
                  </label>
                  <select
                    id="role"
                    name="role"
                    defaultValue={saved?.role || "gate_keeper"}
                    required
                    className="select select-bordered w-full"
                  >
                    <option value="gate_keeper">Gate Keeper</option>
                    <option value="reception">Reception</option>
                    <option value="do">DO</option>
                    <option value="hr">HR</option>
                    <option value="admin">Admin</option>
                  </select>
                  <FieldError message={errors?.role} />
                </div>

                <div className="form-control">
                  <label htmlFor="facility" className="label">
                    <span className="label-text flex items-center gap-1">
                      <Building2 className="w-4 h-4" /> Assigned Facility
                    </span>
                  </label>
                  <select
                    id="facility"
                    name="facility"
                    defaultValue={saved?.facility || ""}
                    className="select select-bordered w-full"
                  >
                    <option value="">Unassigned</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.type.replace("_", " ")})
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors?.facility} />
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-semibold text-base border-b border-base-300 pb-1 mb-3 flex items-center gap-2">
                <Landmark className="w-4 h-4 text-primary" />
                Banking &amp; Login Credentials
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="bankName" className="label">
                    <span className="label-text">Bank Name *</span>
                  </label>
                  <input
                    id="bankName"
                    type="text"
                    name="bankName"
                    required
                    defaultValue={saved?.bankName}
                    className={`input input-bordered w-full ${
                      errors?.bankName ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.bankName} />
                </div>

                <div className="form-control">
                  <label htmlFor="bankAccountNumber" className="label">
                    <span className="label-text">Bank Account Number *</span>
                  </label>
                  <input
                    id="bankAccountNumber"
                    type="text"
                    name="bankAccountNumber"
                    maxLength={30}
                    required
                    defaultValue={saved?.bankAccountNumber}
                    className={`input input-bordered w-full ${
                      errors?.bankAccountNumber ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.bankAccountNumber} />
                </div>

                <div className="form-control">
                  <label htmlFor="username" className="label">
                    <span className="label-text flex items-center gap-1">
                      <AtSign className="w-4 h-4" /> Username *
                    </span>
                  </label>
                  <input
                    id="username"
                    type="text"
                    name="username"
                    required
                    defaultValue={saved?.username}
                    className={`input input-bordered w-full ${
                      errors?.username ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.username} />
                </div>

                <div className="form-control">
                  <label htmlFor="password" className="label">
                    <span className="label-text flex items-center gap-1">
                      <KeyRound className="w-4 h-4" /> Password *
                    </span>
                  </label>
                  <input
                    id="password"
                    type="password"
                    name="password"
                    required
                    className={`input input-bordered w-full ${
                      errors?.password ? "input-error" : ""
                    }`}
                  />
                  <FieldError message={errors?.password} />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-base-300">
              <p className="text-sm">
                Already have an account?{" "}
                <Link href="/login" className="link link-primary font-medium">
                  Sign in
                </Link>
              </p>
              <button
                type="submit"
                disabled={isPending || uploadingPhoto}
                className="btn btn-primary w-full sm:w-auto"
              >
                {isPending ? (
                  <>
                    <span className="loading loading-spinner loading-sm" />
                    Registering...
                  </>
                ) : (
                  "Register Officer"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
