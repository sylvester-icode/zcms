import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getGateActor,
  getGateLogs,
  logGateEntry,
  logGateExit,
} from "@/app/actions/gateLogs";

export default async function GateLogsPage() {
  const actor = await getGateActor();
  if (!actor) redirect("/");

  const logs = await getGateLogs();
  const insideCount = logs.filter((l) => !l.timeOut).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gate Movement Register</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "All Facilities Gate Logs"
              : `Gate Post: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-lg">
            {insideCount} Currently Inside
          </span>
          <Link href="/visitors" className="btn btn-outline btn-sm">
            ← Inmate Visitors
          </Link>
        </div>
      </div>

      {/* Check-In Form */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">
            Log Contractor / Official / Guest Entry
          </h2>
          <form
            action={logGateEntry}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <input
              type="text"
              name="name"
              required
              placeholder="Full Name / Official / Contractor *"
              className="input input-bordered input-sm"
            />
            <input
              type="text"
              name="description"
              placeholder="Purpose / Organization / Vehicle Reg"
              className="input input-bordered input-sm"
            />
            <input
              type="text"
              name="description2"
              placeholder="NRC / ID / Additional Notes"
              className="input input-bordered input-sm"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Check In at Gate
            </button>
          </form>
        </div>
      </div>

      {/* Movement Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No gate entries recorded.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Name</th>
                <th>Purpose / Vehicle</th>
                <th>ID / Notes</th>
                <th>Time In</th>
                <th>Time Out</th>
                <th>Logged By</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="font-medium">{log.name}</td>
                  <td className="text-sm">{log.description ?? "—"}</td>
                  <td className="text-xs opacity-70">
                    {log.description2 ?? "—"}
                  </td>
                  <td className="text-xs font-mono">
                    {log.timeIn instanceof Date
                      ? log.timeIn.toLocaleString("en-GB", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : String(log.timeIn)}
                  </td>
                  <td className="text-xs font-mono">
                    {log.timeOut ? (
                      log.timeOut instanceof Date ? (
                        log.timeOut.toLocaleString("en-GB", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      ) : (
                        String(log.timeOut)
                      )
                    ) : (
                      <span className="badge badge-warning badge-xs">
                        On Premises
                      </span>
                    )}
                  </td>
                  <td className="text-xs opacity-70">
                    {log.updatedByName ?? "—"}
                  </td>
                  <td className="text-right">
                    {!log.timeOut ? (
                      <form action={logGateExit}>
                        <input type="hidden" name="logId" value={log.id} />
                        <button
                          type="submit"
                          className="btn btn-xs btn-outline btn-error"
                        >
                          Sign Out
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs opacity-50">Exited</span>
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
