import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getAuthorizedInmateActor,
  getInmateFormOptions,
} from "@/app/actions/inmates";
import { SentenceCalculatorFields } from "./SentenceCalculatorFields";
import {InmatePhotoUploader } from "@/app/components/InmatePhotoUploader"
import { AdmitFormWrapper } from "./AdmitFormWrapper";

const MARITAL_STATUSES = ["single", "married", "divorced", "widowed"] as const;
const EMPLOYMENT_STATUSES = ["employed", "self_employed", "unemployed"] as const;

function formatLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
}

export default async function AdmitInmatePage() {
  const actor = await getAuthorizedInmateActor();
  if (!actor || !actor.canAdmit) redirect("/inmates");

  const options = await getInmateFormOptions();

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admit New Inmate</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "Headquarters Intake"
              : `Facility: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>
        <Link href="/inmates" className="btn btn-outline btn-sm">
          ← Back to Register
        </Link>
      </div>
       <AdmitFormWrapper>
        <div className="card-body space-y-6">
          {/* 1. Identification */}
          <div>
            <h2 className="font-semibold text-base border-b border-base-200 pb-2 mb-4">
              1. Identification &amp; Personal Details
            </h2>

            <InmatePhotoUploader/>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                name="inmateNumber"
                required
                placeholder="Inmate Number *"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="serial"
                placeholder="Serial Number (Optional)"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="firstName"
                required
                placeholder="First Name *"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="lastName"
                required
                placeholder="Last Name *"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="otherName"
                placeholder="Other Name / Alias"
                className="input input-bordered input-sm"
              />
              <select
                name="gender"
                required
                defaultValue=""
                className="select select-bordered select-sm"
              >
                <option value="" disabled>
                  Gender *
                </option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <div>
                <label className="text-xs opacity-70 block mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  className="input input-bordered input-sm w-full"
                />
              </div>
              <input
                type="number"
                name="age"
                placeholder="Age"
                min={10}
                max={120}
                className="input input-bordered input-sm self-end"
              />
              <select
                name="maritalStatus"
                defaultValue="single"
                className="select select-bordered select-sm self-end"
              >
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {formatLabel(m)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                name="religion"
                required
                defaultValue="Christian"
                placeholder="Religion *"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="occupation"
                placeholder="Occupation"
                className="input input-bordered input-sm"
              />
              <select
                name="employmentStatus"
                defaultValue=""
                className="select select-bordered select-sm"
              >
                <option value="">Employment Status...</option>
                {EMPLOYMENT_STATUSES.map((e) => (
                  <option key={e} value={e}>
                    {formatLabel(e)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Origin & Next of Kin */}
          <div>
            <h2 className="font-semibold text-base border-b border-base-200 pb-2 mb-4">
              2. Origin &amp; Next of Kin
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                name="country"
                defaultValue="Zambia"
                placeholder="Country"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="province"
                placeholder="Province"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="district"
                placeholder="District"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="village"
                placeholder="Village / Compound"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="tribe"
                placeholder="Tribe"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="chief"
                placeholder="Chief"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="nextOfKinFirstName"
                placeholder="Next of Kin First Name"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="nextOfKinLastName"
                placeholder="Next of Kin Last Name"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="nextOfKinRelationship"
                placeholder="Relationship (e.g. Spouse)"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="nextOfKinContact"
                placeholder="Next of Kin Phone"
                className="input input-bordered input-sm"
              />
            </div>
          </div>
          {/* 3. Interactive Sentence & EPD Calculator */}
          <SentenceCalculatorFields
            isHeadquarters={actor.isHeadquarters}
            facilityId={actor.facilityId}
            facilityName={actor.facilityName}
            facilities={options.facilities}
            gangs={options.gangs}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Link href="/inmates" className="btn btn-ghost btn-sm">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary btn-sm">
              Complete Admission
            </button>
          </div>
        </div>
      </AdmitFormWrapper>
    </div>
  );
}
