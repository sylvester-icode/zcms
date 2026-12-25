import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getGangActor,
  getGangs,
  getGangFormOptions,
  createGang,
  updateGangCounts,
  assignInmateToGang,
} from "@/app/actions/gangs";

export default async function GangsPage() {
  const actor = await getGangActor();
  if (!actor) redirect("/");

  const [gangList, options] = await Promise.all([
    getGangs(),
    getGangFormOptions(),
  ]);

  const totalOut = gangList.reduce((sum, g) => sum + (g.numberOut ?? 0), 0);
  const totalIn = gangList.reduce((sum, g) => sum + (g.numberIn ?? 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Labor Gangs &amp; Work Parties</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "All Correctional Facilities"
              : `Station: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-lg">
            {totalOut} Out on Duty
          </span>
          <span className="badge badge-success badge-lg">
            {totalIn} Checked In
          </span>
          <Link href="/inmates" className="btn btn-outline btn-sm">
            ← Inmates
          </Link>
        </div>
      </div>

      {/* Create Gang & Assign Inmate Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base">Create Labor Gang / Party</h2>
            <form
              action={createGang}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end"
            >
              <input
                type="text"
                name="gangName"
                required
                placeholder="Gang Name (e.g. Farm Party A, Workshop) *"
                className="input input-bordered input-sm sm:col-span-2"
              />

              <select
                name="userId"
                defaultValue=""
                className="select select-bordered select-sm"
              >
                <option value="">Officer In Charge (Optional)</option>
                {options.officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.servicenumber})
                  </option>
                ))}
              </select>

              <input
                type="number"
                name="serviceNumber"
                placeholder="Officer Service No. (Optional)"
                className="input input-bordered input-sm"
              />

              {actor.isHeadquarters && (
                <select
                  name="facilityId"
                  required
                  defaultValue=""
                  className="select select-bordered select-sm sm:col-span-2"
                >
                  <option value="" disabled>
                    Select Facility *
                  </option>
                  {options.facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-sm sm:col-span-2"
              >
                + Create Gang
              </button>
            </form>
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base">Assign Inmate to Gang</h2>
            <form
              action={assignInmateToGang}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end"
            >
              <select
                name="inmateId"
                required
                defaultValue=""
                className="select select-bordered select-sm sm:col-span-2"
              >
                <option value="" disabled>
                  Select Active Inmate *
                </option>
                {options.inmates.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.inmateNumber} — {i.lastName}, {i.firstName}
                  </option>
                ))}
              </select>

              <select
                name="gangId"
                defaultValue=""
                className="select select-bordered select-sm sm:col-span-2"
              >
                <option value="">Unassign (Remove from Gang)</option>
                {gangList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.gangName}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="btn btn-secondary btn-sm sm:col-span-2"
              >
                Update Inmate Assignment
              </button>
            </form>
          </div>
        </div>
      </div>


      {/* Gangs Register & Muster Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {gangList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No labor gangs created yet.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Gang Name</th>
                <th>Officer In Charge</th>
                <th>Facility</th>
                <th>Assigned Inmates</th>
                <th>Approved By</th>
                <th className="text-right">Daily Muster (Out / In)</th>
              </tr>
            </thead>
            <tbody>
              {gangList.map((g) => (
                <tr key={g.id}>
                  <td className="font-semibold">{g.gangName}</td>
                  <td className="text-sm">
                    {g.officerName ?? "Unassigned"}
                    {g.serviceNumber ? ` (${g.serviceNumber})` : ""}
                  </td>
                  <td className="text-sm">{g.facilityName ?? "—"}</td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      {g.memberCount} Inmates
                    </span>
                  </td>
                  <td className="text-xs opacity-70">
                    {g.approvedByName ?? "Pending DO"}
                  </td>
                  <td className="text-right">
                    <form
                      action={updateGangCounts}
                      className="inline-flex items-center justify-end gap-2"
                    >
                      <input type="hidden" name="gangId" value={g.id} />
                      <label className="text-xs flex items-center gap-1">
                        Out:
                        <input
                          type="number"
                          name="numberOut"
                          min={0}
                          defaultValue={g.numberOut ?? 0}
                          className="input input-bordered input-xs w-16"
                        />
                      </label>
                      <label className="text-xs flex items-center gap-1">
                        In:
                        <input
                          type="number"
                          name="numberIn"
                          min={0}
                          defaultValue={g.numberIn ?? 0}
                          className="input input-bordered input-xs w-16"
                        />
                      </label>
                      <button type="submit" className="btn btn-xs btn-primary">
                        Save
                      </button>
                    </form>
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
