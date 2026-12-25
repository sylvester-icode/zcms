import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getAuthorizedOfficerViewer,
  getOfficers,
  getAllFacilitiesForFilter,
} from "@/app/actions/officers";
import { users } from "@/db/schema/users";



type SearchParams = Promise<{
  search?: string;
  facilityId?: string;
  role?: string;
}>;

function formatLabel(value: string | null) {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default async function OfficersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const actor = await getAuthorizedOfficerViewer();
  if (!actor) {
    redirect("/");
  }

  const params = await searchParams;
  const search = params.search || "";
  const facilityId =
    actor.isHeadquarters && params.facilityId
      ? Number(params.facilityId)
      : undefined;
  const role = params.role as typeof users.$inferSelect.role | undefined;

  const [officers, facilityList] = await Promise.all([
    getOfficers({ search, facilityId, role }),
    actor.isHeadquarters ? getAllFacilitiesForFilter() : Promise.resolve([]),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Officers Directory</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters ? (
              <span>
                Viewing <strong className="text-primary">All Facilities</strong>{" "}
                (Headquarters Access)
              </span>
            ) : (
              <span>
                Stationed at:{" "}
                <strong>{actor.facilityName ?? "Unassigned Facility"}</strong>
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-neutral badge-lg">
            {officers.length} {officers.length === 1 ? "Officer" : "Officers"}
          </span>
          {actor.canEdit && (
            <Link href="/register" className="btn btn-primary btn-sm">
              + Register Officer
            </Link>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <form
        method="GET"
        className="card bg-base-200 p-4 flex flex-col md:flex-row gap-3 items-end"
      >
        <div className="form-control w-full md:flex-1">
          <label className="label py-1">
            <span className="label-text text-xs font-semibold">
              Search Officer
            </span>
          </label>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Name, Service No., Employee No., or NRC..."
            className="input input-bordered input-sm w-full"
          />
        </div>

        {/* Facility dropdown only rendered for Headquarters users */}
        {actor.isHeadquarters && (
          <div className="form-control w-full md:w-60">
            <label className="label py-1">
              <span className="label-text text-xs font-semibold">Facility</span>
            </label>
            <select
              name="facilityId"
              defaultValue={facilityId ?? ""}
              className="select select-bordered select-sm w-full"
            >
              <option value="">All Facilities</option>
              {facilityList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({formatLabel(f.type)})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-control w-full md:w-44">
          <label className="label py-1">
            <span className="label-text text-xs font-semibold">System Role</span>
          </label>
          <select
            name="role"
            defaultValue={role ?? ""}
            className="select select-bordered select-sm w-full"
          >
            <option value="">All Roles</option>
            <option value="gate_keeper">Gate Keeper</option>
            <option value="reception">Reception</option>
            <option value="do">DO</option>
            <option value="hr">HR</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button type="submit" className="btn btn-primary btn-sm">
            Filter
          </button>
          {(search || facilityId || role) && (
            <Link href="/officers" className="btn btn-ghost btn-sm">
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Officers Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {officers.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No officers found matching your criteria.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Service No.</th>
                <th>Full Name</th>
                <th>Rank</th>
                <th>NRC</th>
                <th>Phone</th>
                <th>Facility</th>
                <th>Role</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {officers.map((officer) => (
                <tr key={officer.id} className="hover">
                  <td className="font-mono font-semibold">
                    {officer.servicenumber}
                  </td>
                  <td>
                    <div className="font-medium">
                      {officer.surname}, {officer.firstname}
                    </div>
                    <div className="text-xs text-base-content/60">
                      Emp #: {officer.employeenumber}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      {formatLabel(officer.rank)}
                    </span>
                  </td>
                  <td className="font-mono text-xs">{officer.nrc}</td>
                  <td className="text-sm">{officer.phone}</td>
                  <td>
                    {officer.facilityName ? (
                      <div>
                        <div className="text-sm font-medium">
                          {officer.facilityName}
                        </div>
                        <div className="text-xs text-base-content/60">
                          {formatLabel(officer.facilityType)}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-warning">Unassigned</span>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-ghost badge-sm uppercase">
                      {officer.role.replace("_", " ")}
                    </span>
                  </td>
                  <td className="text-right">
                    <Link
                      href={`/officers/${officer.id}`}
                      className="btn btn-xs btn-outline btn-primary"
                    >
                      View File
                    </Link>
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
