"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Award,
  GraduationCap,
  Users,
  Baby,
  Fingerprint,
  Landmark,
} from "lucide-react";
import {
  recordPromotion,
  updateOfficerDeployment,
} from "@/app/actions/officers";

const RANKS = [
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
  { value: "senior_assitant_commissioner", label: "Senior Assistant Commissioner" },
  { value: "deputy_commissioner", label: "Deputy Commissioner" },
  { value: "commissioner", label: "Commissioner" },
  { value: "deputy_commissioner_general", label: "Deputy Commissioner General" },
  { value: "commissioner_general", label: "Commissioner General" },
];

function formatLabel(val: string | null) {
  if (!val) return "—";
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export type OfficerProfileData = {
  id: number;
  firstname: string;
  surname: string;
  servicenumber: number;
  employeenumber: number;
  nrc: string;
  gender: string;
  maritalStatus: string;
  religion: string;
  rank: string | null;
  role: string;
  dateOfBirth: string;
  dateOfEmployment: string;
  phone: string;
  bankName: string;
  bankAccountNumber: string;
  facilityId: number | null;
  facilityName: string | null;
  facilityType: string | null;
};

export default function OfficerFileClient({
  officer,
  allFacilities,
  eduList,
  kinList,
  promoList,
  kidsList,
  fpList,
  isHrOrAdmin,
}: {
  officer: OfficerProfileData;
  allFacilities: { id: number; name: string; type: string }[];
  eduList: {
    id: number;
    institution: string;
    qualification: string;
    fieldOfStudy: string | null;
    startYear: number;
    endYear: number | null;
    gradeOrResult: string | null;
  }[];
  kinList: {
    id: number;
    fullName: string;
    relationship: string;
    phone: string;
    nrc: string | null;
    address: string | null;
  }[];
  promoList: {
    id: number;
    rankName: string;
    dateOfPromotion: string;
    remarks: string | null;
  }[];
  kidsList: {
    id: number;
    fullName: string;
    gender: string;
    dateOfBirth: string;
  }[];
  fpList: {
    id: number;
    finger: string;
    qualityScore: number | null;
    isActive: boolean;
  }[];
  isHrOrAdmin: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">
              {officer.firstname} {officer.surname}
            </h1>
            <span className="badge badge-primary font-mono">
              #{officer.servicenumber}
            </span>
            <span className="badge badge-outline">
              {formatLabel(officer.rank)}
            </span>
          </div>
          <p className="text-sm text-base-content/70 mt-1">
            {officer.facilityName
              ? `${officer.facilityName} (${formatLabel(officer.facilityType)})`
              : "Unassigned Facility"}
          </p>
        </div>

        <Link href="/officers" className="btn btn-ghost btn-sm gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back to Directory
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-300 pb-2">
              Personal &amp; Service Record
            </h2>
            <div className="grid grid-cols-2 gap-y-2 text-sm mt-2">
              <span className="text-base-content/60">Employee #:</span>
              <span className="font-mono">{officer.employeenumber}</span>
              <span className="text-base-content/60">NRC:</span>
              <span className="font-mono">{officer.nrc}</span>
              <span className="text-base-content/60">Gender / Marital:</span>
              <span className="capitalize">
                {officer.gender} • {officer.maritalStatus}
              </span>
              <span className="text-base-content/60">Date of Birth:</span>
              <span>{officer.dateOfBirth}</span>
              <span className="text-base-content/60">Employment Date:</span>
              <span>{officer.dateOfEmployment}</span>
              <span className="text-base-content/60">Phone:</span>
              <span>{officer.phone}</span>
              <span className="text-base-content/60">Religion:</span>
              <span>{officer.religion}</span>
            </div>
          </div>
        </div>

        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-300 pb-2 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" />
              Banking &amp; Deployment
            </h2>
            <div className="grid grid-cols-2 gap-y-2 text-sm mt-2">
              <span className="text-base-content/60">Bank Name:</span>
              <span>{officer.bankName}</span>
              <span className="text-base-content/60">Account Number:</span>
              <span className="font-mono">{officer.bankAccountNumber}</span>
              <span className="text-base-content/60">System Role:</span>
              <span className="uppercase font-medium">
                {officer.role.replace("_", " ")}
              </span>
            </div>

            {isHrOrAdmin && (
              <form
                action={updateOfficerDeployment}
                className="mt-4 pt-3 border-t border-base-300 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end"
              >
                <input type="hidden" name="officerId" value={officer.id} />
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs">Reassign Facility</span>
                  </label>
                  <select
                    name="facility"
                    defaultValue={officer.facilityId ?? ""}
                    className="select select-bordered select-xs w-full"
                  >
                    <option value="">Unassigned</option>
                    {allFacilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({formatLabel(f.type)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs">System Role</span>
                  </label>
                  <select
                    name="role"
                    defaultValue={officer.role}
                    className="select select-bordered select-xs w-full"
                  >
                    <option value="gate_keeper">Gate Keeper</option>
                    <option value="reception">Reception</option>
                    <option value="do">DO</option>
                    <option value="hr">HR</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary btn-xs">
                  Save Deployment
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
            <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-base flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" />
            Promotion History ({promoList.length})
          </h2>

          {isHrOrAdmin && (
            <form
              action={recordPromotion}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-base-200 p-3 rounded-lg my-2"
            >
              <input type="hidden" name="officerId" value={officer.id} />
              <div className="form-control">
                <label className="label py-0.5">
                  <span className="label-text text-xs">New Rank *</span>
                </label>
                <select
                  name="rankName"
                  required
                  className="select select-bordered select-sm w-full"
                >
                  <option value="">Select Rank</option>
                  {RANKS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-control">
                <label className="label py-0.5">
                  <span className="label-text text-xs">Promotion Date *</span>
                </label>
                <input
                  type="date"
                  name="dateOfPromotion"
                  required
                  className="input input-bordered input-sm w-full"
                />
              </div>
              <div className="form-control">
                <label className="label py-0.5">
                  <span className="label-text text-xs">Remarks</span>
                </label>
                <input
                  type="text"
                  name="remarks"
                  placeholder="Optional authority/notes"
                  className="input input-bordered input-sm w-full"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                Record Promotion
              </button>
            </form>
          )}

          {promoList.length === 0 ? (
            <p className="text-sm text-base-content/60">
              No promotions recorded.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Date</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {promoList.map((p) => (
                    <tr key={p.id}>
                      <td className="font-medium">{formatLabel(p.rankName)}</td>
                      <td>{p.dateOfPromotion}</td>
                      <td>{p.remarks || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              Education ({eduList.length})
            </h2>
            {eduList.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No education records.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {eduList.map((e) => (
                  <li key={e.id} className="border-b border-base-200 pb-2">
                    <div className="font-semibold">{e.institution}</div>
                    <div>
                      {formatLabel(e.qualification)}
                      {e.fieldOfStudy ? ` — ${e.fieldOfStudy}` : ""} (
                      {e.startYear}–{e.endYear || "Present"})
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
                <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Next of Kin ({kinList.length})
            </h2>
            {kinList.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No next of kin listed.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {kinList.map((k) => (
                  <li key={k.id} className="border-b border-base-200 pb-2">
                    <div className="font-semibold">
                      {k.fullName} ({k.relationship})
                    </div>
                    <div className="text-base-content/70">
                      Phone: {k.phone} {k.nrc ? `• NRC: ${k.nrc}` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base flex items-center gap-2">
              <Baby className="w-4 h-4 text-primary" />
              Children / Dependents ({kidsList.length})
            </h2>
            {kidsList.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No children recorded.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {kidsList.map((c) => (
                  <li
                    key={c.id}
                    className="flex justify-between border-b border-base-200 pb-1"
                  >
                    <span className="font-medium">{c.fullName}</span>
                    <span className="text-base-content/70 capitalize">
                      {c.gender} • DOB: {c.dateOfBirth}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h2 className="card-title text-base flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-primary" />
              Enrolled Fingerprints ({fpList.length})
            </h2>
            {fpList.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No biometrics enrolled.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 mt-1">
                {fpList.map((fp) => (
                  <span
                    key={fp.id}
                    className={`badge ${
                      fp.isActive ? "badge-success" : "badge-ghost"
                    }`}
                  >
                    {formatLabel(fp.finger)}
                    {fp.qualityScore ? ` (${fp.qualityScore}%)` : ""}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

