import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getAuthorizedPropertyActor,
  getActiveInmatesForProperty,
  getInmateProperties,
  logInmateProperty,
  updatePropertyStatus,
} from "@/app/actions/properties";
import {
  propertyCategoryEnum,
  propertyStatusEnum,
} from "@/db/schema/inmates";



type SearchParams = Promise<{
  search?: string;
  status?: string;
}>;

function formatLabel(value: string | null) {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const actor = await getAuthorizedPropertyActor();
  if (!actor) redirect("/");

  const params = await searchParams;
  const search = params.search || "";
  const status = params.status as
    | (typeof propertyStatusEnum.enumValues)[number]
    | undefined;

  const [propertiesList, activeInmates] = await Promise.all([
    getInmateProperties({ search, status }),
    getActiveInmatesForProperty(),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inmate Property & Valuables</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "Viewing property logs across all facilities"
              : `Property Store: ${actor.facilityName ?? "Assigned Facility"}`}
          </p>
        </div>
        <Link href="/inmates" className="btn btn-outline btn-sm">
          ← Inmates Register
        </Link>
      </div>

      {/* Log New Property Form */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">Log Confiscated / Stored Item</h2>
          <form
            action={logInmateProperty}
            className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div className="form-control md:col-span-2">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Inmate *
                </span>
              </label>
              <select
                name="inmateId"
                required
                defaultValue=""
                className="select select-bordered select-sm w-full"
              >
                <option value="" disabled>
                  Select inmate...
                </option>
                {activeInmates.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.inmateNumber} — {i.lastName}, {i.firstName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Category *
                </span>
              </label>
              <select
                name="category"
                defaultValue="other"
                className="select select-bordered select-sm w-full"
              >
                {propertyCategoryEnum.enumValues.map((c) => (
                  <option key={c} value={c}>
                    {formatLabel(c)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control md:col-span-2">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Item Name *
                </span>
              </label>
              <input
                type="text"
                name="itemName"
                required
                placeholder="e.g. Samsung Phone, Cash (ZMW), NRC..."
                className="input input-bordered input-sm w-full"
              />
            </div>

            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">Qty</span>
              </label>
              <input
                type="number"
                name="quantity"
                defaultValue={1}
                min={1}
                className="input input-bordered input-sm w-full"
              />
            </div>

            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Cash (ZMW)
                </span>
              </label>
              <input
                type="number"
                step="0.01"
                name="cashAmount"
                placeholder="0.00"
                className="input input-bordered input-sm w-full"
              />
            </div>

            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Storage Location
                </span>
              </label>
              <input
                type="text"
                name="storageLocation"
                placeholder="e.g. Locker B-14"
                className="input input-bordered input-sm w-full"
              />
            </div>

            <div className="form-control md:col-span-2">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Serial Number
                </span>
              </label>
              <input
                type="text"
                name="serialNumber"
                placeholder="IMEI / Serial #"
                className="input input-bordered input-sm w-full"
              />
            </div>

            <div className="form-control md:col-span-1">
              <label className="label py-1">
                <span className="label-text text-xs font-semibold">
                  Description
                </span>
              </label>
              <input
                type="text"
                name="description"
                placeholder="Color, condition"
                className="input input-bordered input-sm w-full"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              Log Item
            </button>
          </form>
        </div>
      </div>
            {/* Filter Bar */}
      <form
        method="GET"
        className="card bg-base-200 p-4 flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="form-control flex-1 w-full">
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search item, serial #, locker, inmate number, or name..."
            className="input input-bordered input-sm w-full"
          />
        </div>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="select select-bordered select-sm w-full sm:w-48"
        >
          <option value="">All Statuses</option>
          {propertyStatusEnum.enumValues.map((s) => (
            <option key={s} value={s}>
              {formatLabel(s)}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary btn-sm">
          Filter
        </button>
        {(search || status) && (
          <Link href="/properties" className="btn btn-ghost btn-sm">
            Reset
          </Link>
        )}
      </form>

      {/* Property Inventory Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {propertiesList.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No property items recorded.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Location</th>
                <th>Inmate</th>
                <th>Item</th>
                <th>Category</th>
                <th>Qty / Cash</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {propertiesList.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono text-xs font-semibold">
                    {item.storageLocation ?? "—"}
                  </td>
                  <td>
                    <Link
                      href={`/inmates/${item.inmateId}`}
                      className="link link-hover font-medium"
                    >
                      {item.lastName}, {item.firstName}
                    </Link>
                    <div className="text-xs font-mono text-base-content/60">
                      {item.inmateNumber}
                    </div>
                  </td>
                  <td>
                    <div className="font-medium">{item.itemName}</div>
                    <div className="text-xs text-base-content/60">
                      {[
                        item.serialNumber ? `S/N: ${item.serialNumber}` : null,
                        item.description,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      {formatLabel(item.category)}
                    </span>
                  </td>
                  <td className="text-sm">
                    {item.cashAmount
                      ? `ZMW ${Number(item.cashAmount).toFixed(2)}`
                      : `Qty: ${item.quantity}`}
                  </td>
                  <td>
                    <span
                      className={`badge badge-sm ${
                        item.status === "stored"
                          ? "badge-warning"
                          : item.status === "returned"
                          ? "badge-success"
                          : "badge-ghost"
                      }`}
                    >
                      {formatLabel(item.status)}
                    </span>
                  </td>
                  <td className="text-right">
                    {item.status === "stored" ? (
                      <form
                        action={updatePropertyStatus}
                        className="inline-flex gap-1"
                      >
                        <input
                          type="hidden"
                          name="propertyId"
                          value={item.id}
                        />
                        <button
                          type="submit"
                          name="status"
                          value="returned"
                          className="btn btn-xs btn-success"
                        >
                          Return
                        </button>
                        <button
                          type="submit"
                          name="status"
                          value="confiscated"
                          className="btn btn-xs btn-error btn-outline"
                        >
                          Confiscate
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-base-content/50">
                        Closed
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
