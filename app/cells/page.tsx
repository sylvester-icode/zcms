import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCellActor,
  getCellsWithOccupancy,
  getCellFormOptions,
  createCell,
  assignInmateToCell,
  updateCellStatus,
} from "@/app/actions/cells";

const CELL_CATEGORIES = [
  "general",
  "remand",
  "convict",
  "juvenile",
  "penal_block",
  "female",
  "maximum_security",
  "isolation",
  "medical_bay",
] as const;

const CELL_STATUSES = ["active", "maintenance", "quarantine", "closed"] as const;

function formatLabel(val: string) {
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function CellsManagementPage() {
  const actor = await getCellActor();
  if (!actor) redirect("/login");

  const [cellList, options] = await Promise.all([
    getCellsWithOccupancy(),
    getCellFormOptions(),
  ]);

  const totalCapacity = cellList.reduce((sum, c) => sum + c.capacity, 0);
  const totalOccupied = cellList.reduce((sum, c) => sum + c.currentOccupancy, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Cells &amp; Housing Blocks</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "All Correctional Facilities"
              : `Station: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`badge badge-lg ${
              totalOccupied > totalCapacity ? "badge-error text-white" : "badge-primary"
            }`}
          >
            Occupancy: {totalOccupied} / {totalCapacity}
          </span>
          <Link href="/inmates" className="btn btn-outline btn-sm">
            ← Inmates Register
          </Link>
        </div>
      </div>

      {/* Add Cell & Assign Inmate Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base">Add Cell / Dormitory</h2>
            <form
              action={createCell}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end"
            >
              <input
                type="text"
                name="blockName"
                required
                placeholder="Block / Wing (e.g. Block A, Remand Wing) *"
                className="input input-bordered input-sm"
              />
              <input
                type="text"
                name="cellNumber"
                required
                placeholder="Cell Number (e.g. Cell 01) *"
                className="input input-bordered input-sm"
              />
              <select
                name="category"
                defaultValue="general"
                className="select select-bordered select-sm"
              >
                {CELL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {formatLabel(c)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                name="capacity"
                min={1}
                defaultValue={12}
                required
                placeholder="Capacity *"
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
                + Register Cell
              </button>
            </form>
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base">Allocate Inmate to Cell</h2>
            <form
              action={assignInmateToCell}
              className="grid grid-cols-1 gap-3 items-end"
            >
              <select
                name="inmateId"
                required
                defaultValue=""
                className="select select-bordered select-sm"
              >
                <option value="" disabled>
                  Select Active Inmate *
                </option>
                {options.inmates.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.inmateNumber} — {i.lastName}, {i.firstName} (
                    {formatLabel(i.category)})
                  </option>
                ))}
              </select>

              <select
                name="cellId"
                defaultValue=""
                className="select select-bordered select-sm"
              >
                <option value="">Unassign Cell</option>
                {cellList
                  .filter((c) => c.status === "active")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.blockName} — {c.cellNumber} ({c.currentOccupancy}/
                      {c.capacity} occupied)
                    </option>
                  ))}
              </select>

              <button type="submit" className="btn btn-secondary btn-sm">
                Assign Cell
              </button>
            </form>
          </div>
        </div>
      </div>
           {/* Cells Occupancy Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {cellList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No cells or housing blocks configured yet.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Block / Wing</th>
                <th>Cell No.</th>
                <th>Category</th>
                <th>Occupancy / Capacity</th>
                <th>Facility</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {cellList.map((c) => {
                const isOvercrowded = c.currentOccupancy > c.capacity;
                return (
                  <tr key={c.id}>
                    <td className="font-semibold">{c.blockName}</td>
                    <td className="font-mono">{c.cellNumber}</td>
                    <td>
                      <span className="badge badge-outline badge-sm">
                        {formatLabel(c.category)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`font-mono font-bold ${
                          isOvercrowded ? "text-error" : "text-success"
                        }`}
                      >
                        {c.currentOccupancy} / {c.capacity}
                      </span>
                      {isOvercrowded && (
                        <span className="badge badge-error badge-xs text-white ml-2">
                          Over Capacity
                        </span>
                      )}
                    </td>
                    <td className="text-sm">{c.facilityName ?? "—"}</td>
                    <td className="text-right">
                      <form
                        action={updateCellStatus}
                        className="inline-flex items-center gap-1"
                      >
                        <input type="hidden" name="cellId" value={c.id} />
                        <select
                          name="status"
                          defaultValue={c.status}
                          className="select select-bordered select-xs"
                        >
                          {CELL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {formatLabel(s)}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="btn btn-xs btn-ghost">
                          Update
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
