import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getAuthorizedInmateActor,
  getInmates,
  getInmateFormOptions,
} from "@/app/actions/inmates";
import { categoryEnum, inmateStatusEnum } from "@/db/schema/inmates";


type SearchParams = Promise<{
  search?: string;
  facilityId?: string;
  category?: string;
  status?: string;
}>;

function formatLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());
}

export default async function InmatesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const actor = await getAuthorizedInmateActor();
  console.log("INMATES PAGE ACTOR:", actor);
  if (!actor) redirect("/");

  const params = await searchParams;
  const search = params.search || "";
  const facilityId =
    actor.isHeadquarters && params.facilityId
      ? Number(params.facilityId)
      : undefined;
  const category = params.category as
    | (typeof categoryEnum.enumValues)[number]
    | undefined;
  const status = params.status as
    | (typeof inmateStatusEnum.enumValues)[number]
    | undefined;

  const [inmateList, options] = await Promise.all([
    getInmates({ search, facilityId, category, status }),
    actor.isHeadquarters
      ? getInmateFormOptions()
      : Promise.resolve({ facilities: [], gangs: [] }),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inmates Register</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "Viewing all custodial facilities (Headquarters)"
              : `Facility: ${actor.facilityName ?? "Unassigned"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-neutral badge-lg">
            {inmateList.length} Inmates
          </span>
          <Link href="/transfers?tab=inmates" className="btn btn-outline btn-sm">
            Transfers
          </Link>
          {actor.canAdmit && (
            <Link href="/admit" className="btn btn-primary btn-sm">
              + Admit Inmate
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <form
        method="GET"
        className="card bg-base-200 p-4 flex flex-col md:flex-row gap-3 items-end"
      >
        <div className="form-control w-full md:flex-1">
          <label className="label py-1">
            <span className="label-text text-xs font-semibold">Search</span>
          </label>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Inmate No., Serial, Name, or Crime..."
            className="input input-bordered input-sm w-full"
          />
        </div>

        {actor.isHeadquarters && (
          <div className="form-control w-full md:w-56">
            <label className="label py-1">
              <span className="label-text text-xs font-semibold">Facility</span>
            </label>
            <select
              name="facilityId"
              defaultValue={facilityId ?? ""}
              className="select select-bordered select-sm w-full"
            >
              <option value="">All Facilities</option>
              {options.facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-control w-full md:w-44">
          <label className="label py-1">
            <span className="label-text text-xs font-semibold">Category</span>
          </label>
          <select
            name="category"
            defaultValue={category ?? ""}
            className="select select-bordered select-sm w-full"
          >
            <option value="">All Categories</option>
            {categoryEnum.enumValues.map((c) => (
              <option key={c} value={c}>
                {formatLabel(c)}
              </option>
            ))}
          </select>
        </div>

        <div className="form-control w-full md:w-40">
          <label className="label py-1">
            <span className="label-text text-xs font-semibold">Status</span>
          </label>
          <select
            name="status"
            defaultValue={status ?? ""}
            className="select select-bordered select-sm w-full"
          >
            <option value="">All Statuses</option>
            {inmateStatusEnum.enumValues.map((s) => (
              <option key={s} value={s}>
                {formatLabel(s)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary btn-sm">
            Filter
          </button>
          {(search || facilityId || category || status) && (
            <Link href="/inmates" className="btn btn-ghost btn-sm">
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Inmates Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {inmateList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No inmates found.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Inmate No.</th>
                <th>Full Name</th>
                <th>Category</th>
                <th>Crime</th>
                <th>EPD</th>
                <th>Status</th>
                <th>Facility</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {inmateList.map((inmate) => (
                <tr key={inmate.id} className="hover">
                  <td className="font-mono font-semibold">
                    {inmate.inmateNumber}
                    {inmate.serial && (
                      <div className="text-xs opacity-60">
                        S/N: {inmate.serial}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="font-medium">
                      {inmate.lastName}, {inmate.firstName}
                    </div>
                    <div className="text-xs text-base-content/60">
                      {formatLabel(inmate.gender)} • Admitted:{" "}
                      {inmate.admissionDate instanceof Date
                        ? inmate.admissionDate.toLocaleDateString("en-GB")
                        : String(inmate.admissionDate ?? "—")}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      {formatLabel(inmate.category)}
                    </span>
                  </td>
                  <td className="text-sm max-w-xs truncate">{inmate.crime}</td>
                  <td className="text-xs font-mono">{inmate.epd ?? "—"}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${
                        inmate.status === "active"
                          ? "badge-success"
                          : inmate.status === "transferred"
                          ? "badge-warning"
                          : "badge-ghost"
                      }`}
                    >
                      {formatLabel(inmate.status)}
                    </span>
                  </td>
                  <td className="text-sm">{inmate.facilityName ?? "—"}</td>
                  <td className="text-right">
                    <Link
                      href={`/inmates/${inmate.id}`}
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

