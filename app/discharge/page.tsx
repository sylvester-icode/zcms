import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getDischargeActor,
  getDischarges,
  getActiveInmatesForDischarge,
  createDischargeRequest,
  approveDischargeRequest,
  deleteDischargeRequest,
} from "@/app/actions/discharges";

const DISCHARGE_REASONS = [
  "Sentence Completed (EPD)",
  "Sentence Expired (LPD)",
  "Court Acquittal / Case Withdrawn",
  "Released on Bail",
  "Fine Paid",
  "Presidential Pardon / Amnesty",
  "Other",
] as const;

export default async function DischargePage() {
  const actor = await getDischargeActor();
  if (!actor) redirect("/");

  const [dischargeList, activeInmates] = await Promise.all([
    getDischarges(),
    getActiveInmatesForDischarge(),
  ]);

  const pendingCount = dischargeList.filter((d) => !d.approved).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inmate Discharges</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "Viewing discharge clearances across all facilities"
              : `Facility: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-lg">
            {pendingCount} Pending Approval
          </span>
          <Link href="/inmates" className="btn btn-outline btn-sm">
            ← Inmates Register
          </Link>
        </div>
      </div>

      {/* Prepare Discharge Form */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">Prepare Inmate Discharge</h2>
          <form
            action={createDischargeRequest}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div className="form-control md:col-span-2">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Select Active Inmate *
                </span>
              </label>
              <select
                name="inmateId"
                required
                defaultValue=""
                className="select select-bordered select-sm w-full"
              >
                <option value="" disabled>
                  Choose inmate to discharge...
                </option>
                {activeInmates.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.inmateNumber} — {i.lastName}, {i.firstName} (
                    {i.facilityName})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Discharge Ground / Status *
                </span>
              </label>
              <select
                name="status"
                defaultValue="Sentence Completed (EPD)"
                className="select select-bordered select-sm w-full"
              >
                {DISCHARGE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              Submit for Approval
            </button>
          </form>
        </div>
      </div>
            {/* Discharges Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {dischargeList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No discharge records found.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Date</th>
                <th>Inmate</th>
                <th>Ground / Status</th>
                <th>Facility</th>
                <th>Prepared By</th>
                <th>Approval</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {dischargeList.map((d) => (
                <tr key={d.id}>
                  <td className="text-sm">
                    {d.createdAt instanceof Date
                      ? d.createdAt.toLocaleDateString("en-GB")
                      : String(d.createdAt ?? "—")}
                  </td>
                  <td>
                    {d.inmateId ? (
                      <Link
                        href={`/inmates/${d.inmateId}`}
                        className="link link-hover font-medium"
                      >
                        {d.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{d.name}</span>
                    )}
                  </td>
                  <td className="text-sm">{d.status ?? "—"}</td>
                  <td className="text-sm">{d.facilityName ?? "—"}</td>
                  <td className="text-xs text-base-content/70">
                    {d.preparedByName ?? "—"}
                  </td>
                  <td>
                    {d.approved ? (
                      <span className="badge badge-success badge-sm">
                        Approved &amp; Released
                      </span>
                    ) : (
                      <span className="badge badge-warning badge-sm">
                        Pending DO / Admin
                      </span>
                    )}
                  </td>
                  <td className="text-right">
                    {!d.approved ? (
                      <div className="inline-flex gap-1">
                        {actor.canApprove && (
                          <form action={approveDischargeRequest}>
                            <input
                              type="hidden"
                              name="dischargeId"
                              value={d.id}
                            />
                            <button
                              type="submit"
                              className="btn btn-xs btn-success"
                            >
                              Approve Release
                            </button>
                          </form>
                        )}
                        <form action={deleteDischargeRequest}>
                          <input
                            type="hidden"
                            name="dischargeId"
                            value={d.id}
                          />
                          <button
                            type="submit"
                            className="btn btn-xs btn-error btn-outline"
                          >
                            Cancel
                          </button>
                        </form>
                      </div>
                    ) : (
                      <span className="text-xs text-base-content/50">
                        Completed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
