import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getAuthorizedOfficerViewer,
  getOfficerById,
  getAllFacilitiesForFilter,
  recordPromotion,
  updateOfficerDeployment,
} from "@/app/actions/officers";
import { rankEnum, roleEnum } from "@/db/schema/users";



type PageProps = {
  params: Promise<{ officerId: string }>;
};

function formatLabel(value: string | null | undefined) {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default async function OfficerDetailPage({ params }: PageProps) {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor) {
    redirect("/");
  }

  const { officerId: rawId } = await params;
  const officerId = Number(rawId);
  if (!Number.isInteger(officerId) || officerId <= 0) {
    notFound();
  }

  const [officer, allFacilities] = await Promise.all([
    getOfficerById(officerId),
    actor.isHeadquarters ? getAllFacilitiesForFilter() : Promise.resolve([]),
  ]);

  if (!officer) {
    notFound();
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-sm breadcrumbs">
            <ul>
              <li>
                <Link href="/officers">Officers Directory</Link>
              </li>
              <li>Service No. {officer.servicenumber}</li>
            </ul>
          </div>
          <h1 className="text-2xl font-bold mt-1">
            {officer.surname}, {officer.firstname}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="badge badge-primary">
              {formatLabel(officer.rank)}
            </span>
            <span className="badge badge-outline uppercase">
              {officer.role.replace("_", " ")}
            </span>
            <span className="badge badge-ghost">
              {officer.facilityName
                ? `${officer.facilityName} (${formatLabel(officer.facilityType)})`
                : "Unassigned Facility"}
            </span>
          </div>
        </div>

        <Link href="/officers" className="btn btn-outline btn-sm">
          ← Back to Roster
        </Link>
      </div>

      {/* Personal & Service Bio Card */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-lg border-b border-base-200 pb-2">
            Service & Personal Particulars
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2 text-sm">
            <div>
              <span className="text-base-content/60 block text-xs">
                Service Number
              </span>
              <span className="font-mono font-semibold">
                {officer.servicenumber}
              </span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Employee Number
              </span>
              <span className="font-mono font-semibold">
                {officer.employeenumber}
              </span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Username
              </span>
              <span className="font-medium">{officer.username}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">NRC</span>
              <span className="font-mono">{officer.nrc}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">Phone</span>
              <span>{officer.phone}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">Gender</span>
              <span>{formatLabel(officer.gender)}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Date of Birth
              </span>
              <span>{officer.dateOfBirth}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Date of Employment
              </span>
              <span>{officer.dateOfEmployment}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Marital Status
              </span>
              <span>{formatLabel(officer.maritalStatus)}</span>
            </div>
            <div>
              <span className="text-base-content/60 block text-xs">
                Religion
              </span>
              <span>{officer.religion}</span>
            </div>

            {actor.canEdit && (
              <>
                <div>
                  <span className="text-base-content/60 block text-xs">
                    Bank Name
                  </span>
                  <span>{officer.bankName ?? "—"}</span>
                </div>
                <div>
                  <span className="text-base-content/60 block text-xs">
                    Bank Account Number
                  </span>
                  <span className="font-mono">
                    {officer.bankAccountNumber ?? "—"}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* HR / Admin Management Actions */}
      {actor.canEdit && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Update Deployment / Role */}
          <div className="card bg-base-100 shadow border border-base-200">
            <div className="card-body">
              <h2 className="card-title text-base">
                Deployment & System Role
              </h2>
              <form action={updateOfficerDeployment} className="space-y-3">
                <input type="hidden" name="officerId" value={officer.id} />

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      Assigned Facility
                    </span>
                  </label>
                  {actor.isHeadquarters ? (
                    <select
                      name="facility"
                      defaultValue={officer.facilityId ?? ""}
                      className="select select-bordered select-sm w-full"
                    >
                      <option value="">Unassigned</option>
                      {allFacilities.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({formatLabel(f.type)})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input
                        type="hidden"
                        name="facility"
                        value={officer.facilityId ?? ""}
                      />
                      <input
                        type="text"
                        disabled
                        value={officer.facilityName ?? "Current Facility"}
                        className="input input-bordered input-sm w-full"
                      />
                      <span className="text-xs text-base-content/60 mt-1">
                        Only Headquarters HR/Admin can transfer officers between
                        facilities.
                      </span>
                    </>
                  )}
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      System Role
                    </span>
                  </label>
                  <select
                    name="role"
                    defaultValue={officer.role}
                    className="select select-bordered select-sm w-full"
                  >
                    {roleEnum.enumValues.map((r) => (
                      <option key={r} value={r}>
                        {formatLabel(r)}
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  Save Deployment
                </button>
              </form>
            </div>
          </div>
          {/* Record Promotion */}
          <div className="card bg-base-100 shadow border border-base-200">
            <div className="card-body">
              <h2 className="card-title text-base">Record Promotion</h2>
              <form action={recordPromotion} className="space-y-3">
                <input type="hidden" name="officerId" value={officer.id} />

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      New Rank
                    </span>
                  </label>
                  <select
                    name="rankName"
                    defaultValue={officer.rank ?? ""}
                    required
                    className="select select-bordered select-sm w-full"
                  >
                    <option value="" disabled>
                      Select rank...
                    </option>
                    {rankEnum.enumValues.map((rank) => (
                      <option key={rank} value={rank}>
                        {formatLabel(rank)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      Date of Promotion
                    </span>
                  </label>
                  <input
                    type="date"
                    name="dateOfPromotion"
                    required
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-semibold">
                      Remarks (Optional)
                    </span>
                  </label>
                  <input
                    type="text"
                    name="remarks"
                    placeholder="e.g. Annual board promotion"
                    className="input input-bordered input-sm w-full"
                  />
                </div>

                <button type="submit" className="btn btn-secondary btn-sm">
                  Record Promotion
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Promotions & Education */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Promotion History
            </h2>
            {officer.promotions.length === 0 ? (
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
                    {officer.promotions.map((p) => (
                      <tr key={p.id}>
                        <td className="font-medium">
                          {formatLabel(p.rankName)}
                        </td>
                        <td>{p.dateOfPromotion}</td>
                        <td>{p.remarks ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Education Background
            </h2>
            {officer.education.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No education records added.
              </p>
            ) : (
              <div className="space-y-3">
                {officer.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-3 rounded-lg bg-base-200/60 text-sm"
                  >
                    <div className="font-semibold">
                      {formatLabel(edu.qualification)}
                      {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                    </div>
                    <div className="text-xs text-base-content/70">
                      {edu.institution} ({edu.startYear} –{" "}
                      {edu.endYear ?? "Present"})
                      {edu.gradeOrResult ? ` • Result: ${edu.gradeOrResult}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Next of Kin & Children */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Next of Kin
            </h2>
            {officer.nextOfKin.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No next of kin recorded.
              </p>
            ) : (
              <div className="space-y-3">
                {officer.nextOfKin.map((kin) => (
                  <div
                    key={kin.id}
                    className="p-3 rounded-lg bg-base-200/60 text-sm"
                  >
                    <div className="font-semibold">
                      {kin.fullName}{" "}
                      <span className="badge badge-sm badge-ghost ml-1">
                        {kin.relationship}
                      </span>
                    </div>
                    <div className="text-xs text-base-content/70 mt-1">
                      Phone: {kin.phone}
                      {kin.nrc ? ` • NRC: ${kin.nrc}` : ""}
                    </div>
                    {kin.address && (
                      <div className="text-xs text-base-content/60">
                        {kin.address}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Children / Dependents
            </h2>
            {officer.children.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No children recorded.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Full Name</th>
                      <th>Gender</th>
                      <th>Date of Birth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officer.children.map((child) => (
                      <tr key={child.id}>
                        <td className="font-medium">{child.fullName}</td>
                        <td>{formatLabel(child.gender)}</td>
                        <td>{child.dateOfBirth}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Biometric Fingerprints Enrollment Status */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <div className="flex items-center justify-between border-b border-base-200 pb-2">
            <h2 className="card-title text-base">
              Enrolled Biometric Fingerprints
            </h2>
            <span className="badge badge-neutral">
              {officer.fingerprints.length} / 10 Enrolled
            </span>
          </div>

          {officer.fingerprints.length === 0 ? (
            <p className="text-sm text-base-content/60 pt-2">
              No fingerprints enrolled for this officer yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {officer.fingerprints.map((fp) => (
                <div
                  key={fp.id}
                  className={`badge badge-lg gap-2 ${
                    fp.isActive ? "badge-success badge-outline" : "badge-ghost"
                  }`}
                >
                  <span>{formatLabel(fp.finger)}</span>
                  {fp.qualityScore !== null && (
                    <span className="text-xs opacity-75">
                      (Q: {fp.qualityScore})
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
