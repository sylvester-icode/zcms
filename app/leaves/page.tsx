import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getLeaveActor,
  getOfficerLeaves,
  getOfficersWithLeaveBalance,
  decideOfficerLeave,
} from "@/app/actions/leaves";
import { LeaveRequestForm } from "./LeaveRequestForm";

function formatLabel(val: string) {
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function OfficerLeavesPage() {
  const actor = await getLeaveActor();
  if (!actor) redirect("/");

  const [leavesList, officersWithBalances] = await Promise.all([
    getOfficerLeaves(),
    getOfficersWithLeaveBalance(),
  ]);

  const pendingCount = leavesList.filter((l) => l.status === "pending").length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Officer Leave &amp; Duty Register</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "National HR & Station Leave Management (All Facilities)"
              : `Station: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-lg">
            {pendingCount} Pending Approval
          </span>
          <Link href="/officers" className="btn btn-outline btn-sm">
            ← Officers Directory
          </Link>
        </div>
      </div>

      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">
            Apply / Record Officer Leave or Duty Status
          </h2>
          <LeaveRequestForm
            canSelectAnyOfficer={actor.canApprove}
            currentUserId={actor.id}
            officers={officersWithBalances}
          />
        </div>
      </div>

      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {leavesList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No leave or duty records found.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Officer</th>
                <th>Leave / Duty Type</th>
                <th>Dates</th>
                <th>Days</th>
                <th>Reason / Remarks</th>
                <th>Status</th>
                <th className="text-right">HR / DO Action</th>
              </tr>
            </thead>
            <tbody>
              {leavesList.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link
                      href={`/officers/${l.officerId}`}
                      className="link link-hover font-medium"
                    >
                      {l.officerName}
                    </Link>
                    <div className="text-xs opacity-60">
                      {l.serviceNumber} • {l.facilityName}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      {formatLabel(l.leaveType)}
                    </span>
                  </td>
                  <td className="text-xs font-mono">
                    {l.startDate} → {l.endDate}
                  </td>
                  <td className="font-mono font-semibold text-sm">
                    {l.daysCount}d
                  </td>
                  <td className="text-xs max-w-xs">{l.reason}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${
                        l.status === "approved"
                          ? "badge-success"
                          : l.status === "rejected"
                          ? "badge-error text-white"
                          : "badge-warning"
                      }`}
                    >
                      {formatLabel(l.status)}
                    </span>
                  </td>
                  <td className="text-right">
                    {l.status === "pending" && actor.canApprove ? (
                      <form
                        action={decideOfficerLeave}
                        className="inline-flex gap-1"
                      >
                        <input type="hidden" name="leaveId" value={l.id} />
                        <button
                          type="submit"
                          name="status"
                          value="approved"
                          className="btn btn-xs btn-success"
                        >
                          Approve
                        </button>
                        <button
                          type="submit"
                          name="status"
                          value="rejected"
                          className="btn btn-xs btn-error btn-outline"
                        >
                          Reject
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs opacity-60">
                        {l.approvedByName ? `By ${l.approvedByName}` : "—"}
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
