import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getEscapeActor,
  getInmateEscapes,
  getActiveInmatesForEscape,
  reportInmateEscape,
  updateEscapeRecord,
} from "@/app/actions/escapes";

export default async function EscapesPage() {
  const actor = await getEscapeActor();
  if (!actor) redirect("/");

  const [escapesList, activeInmates] = await Promise.all([
    getInmateEscapes(),
    getActiveInmatesForEscape(),
  ]);

  const atLargeCount = escapesList.filter((e) => e.status === "at_large").length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inmate Escapes &amp; Recaptures</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "National Escape & Recapture Register (All Facilities)"
              : `Station: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-error badge-lg text-white">
            {atLargeCount} At Large
          </span>
          <Link href="/inmates" className="btn btn-outline btn-sm">
            ← Inmates Register
          </Link>
        </div>
      </div>

      {/* Report Escape Form */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base text-error">
            Report Escape Incident
          </h2>
          <form
            action={reportInmateEscape}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <select
              name="inmateId"
              required
              defaultValue=""
              className="select select-bordered select-sm md:col-span-2"
            >
              <option value="" disabled>
                Select Inmate *
              </option>
              {activeInmates.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.inmateNumber} — {i.lastName}, {i.firstName} ({i.facilityName})
                </option>
              ))}
            </select>

            <div>
              <label className="text-xs opacity-70 block mb-1">Escape Date *</label>
              <input
                type="date"
                name="escapeDate"
                required
                className="input input-bordered input-sm w-full"
              />
            </div>

            <input
              type="text"
              name="escapeLocation"
              placeholder="Location (e.g. Farm, Hospital)"
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="escortOfficers"
              placeholder="Escort / Duty Officer(s)"
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="circumstances"
              required
              placeholder="Circumstances of escape *"
              className="input input-bordered input-sm md:col-span-2"
            />

            <button type="submit" className="btn btn-error btn-sm text-white">
              Log Escape Report
            </button>
          </form>
        </div>
      </div>

      {/* Escapes Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {escapesList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No escape incidents recorded.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Escape Date</th>
                <th>Inmate</th>
                <th>Location &amp; Circumstances</th>
                <th>Escort Officer(s)</th>
                <th>Status</th>
                <th className="text-right">Recapture / Update</th>
              </tr>
            </thead>
            <tbody>
              {escapesList.map((e) => (
                <tr key={e.id}>
                  <td className="text-sm font-mono">{e.escapeDate}</td>
                  <td>
                    <Link
                      href={`/inmates/${e.inmateId}`}
                      className="link link-hover font-medium"
                    >
                      {e.lastName}, {e.firstName}
                    </Link>
                    <div className="text-xs font-mono opacity-60">
                      {e.inmateNumber} • {e.facilityName}
                    </div>
                  </td>
                  <td className="text-xs max-w-xs">
                    {e.escapeLocation && (
                      <div className="font-semibold">{e.escapeLocation}</div>
                    )}
                    <div>{e.circumstances}</div>
                  </td>
                  <td className="text-xs">{e.escortOfficers ?? "—"}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${
                        e.status === "at_large"
                          ? "badge-error text-white"
                          : e.status === "recaptured"
                          ? "badge-success"
                          : "badge-ghost"
                      }`}
                    >
                      {e.status === "at_large"
                        ? "At Large"
                        : e.status === "recaptured"
                        ? `Recaptured (${e.recaptureDate ?? ""})`
                        : "Deceased"}
                    </span>
                  </td>
                  <td className="text-right">
                    {e.status === "at_large" ? (
                      <form
                        action={updateEscapeRecord}
                        className="inline-flex flex-wrap justify-end gap-1"
                      >
                        <input type="hidden" name="escapeId" value={e.id} />
                        <input
                          type="date"
                          name="recaptureDate"
                          required
                          className="input input-bordered input-xs"
                        />
                        <input
                          type="text"
                          name="recaptureLocation"
                          placeholder="Where recaptured"
                          className="input input-bordered input-xs w-32"
                        />
                        <button
                          type="submit"
                          name="status"
                          value="recaptured"
                          className="btn btn-xs btn-success"
                        >
                          Mark Recaptured
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs opacity-60">
                        {e.recaptureLocation ?? "Closed"}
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
