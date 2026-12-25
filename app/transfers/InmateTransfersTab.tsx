import Link from "next/link";
import {
  getInmateTransfers,
  getTransferFormOptions,
  requestInmateTransfer,
  resolveInmateTransfer,
} from "@/app/actions/transfers";

type InmateTransferRow = Awaited<
  ReturnType<typeof getInmateTransfers>
>[number];
type TransferOptions = Awaited<ReturnType<typeof getTransferFormOptions>>;

function formatLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());
}

export function InmateTransfersTab({
  transfers,
  inmates,
  facilities,
  actorFacilityId,
  isHeadquarters,
}: {
  transfers: InmateTransferRow[];
  inmates: TransferOptions["inmates"];
  facilities: TransferOptions["facilities"];
  actorFacilityId: number | null;
  isHeadquarters: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">Initiate Inmate Transfer</h2>
          <form
            action={requestInmateTransfer}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <select
              name="inmateId"
              required
              defaultValue=""
              className="select select-bordered select-sm md:col-span-2"
            >
              <option value="" disabled>
                Select inmate...
              </option>
              {inmates.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.inmateNumber} — {i.lastName}, {i.firstName} (
                  {i.facilityName})
                </option>
              ))}
            </select>

            <select
              name="toFacilityId"
              required
              defaultValue=""
              className="select select-bordered select-sm"
            >
              <option value="" disabled>
                Destination facility...
              </option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="transferDate"
              required
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="notes"
              placeholder="Escort / Notes (Optional)"
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="reason"
              required
              placeholder="Reason for transfer..."
              className="input input-bordered input-sm md:col-span-4"
            />

            <button type="submit" className="btn btn-primary btn-sm">
              Request Transfer
            </button>
          </form>
        </div>
      </div>

      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {transfers.length === 0 ? (
          <div className="p-8 text-center text-base-content/60">
            No inmate transfers found.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Date</th>
                <th>Inmate</th>
                <th>From</th>
                <th>To</th>
                <th>Reason / Notes</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => {
                const canConfirm =
                  t.status === "pending" &&
                  (isHeadquarters || t.toFacilityId === actorFacilityId);

                return (
                  <tr key={t.id}>
                    <td>
                      {t.transferDate instanceof Date
                        ? t.transferDate.toLocaleDateString("en-GB")
                        : String(t.transferDate ?? "—")}
                    </td>
                    <td>
                      <Link
                        href={`/inmates/${t.inmateId}`}
                        className="link font-medium"
                      >
                        {t.lastName}, {t.firstName}
                      </Link>
                      <div className="text-xs font-mono opacity-60">
                        {t.inmateNumber}
                      </div>
                    </td>
                    <td>{t.fromFacilityName}</td>
                    <td className="font-medium">{t.toFacilityName}</td>
                    <td className="text-xs">
                      <div className="font-medium">{t.reason}</div>
                      {t.notes && (
                        <div className="opacity-60">Notes: {t.notes}</div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge badge-sm ${
                          t.status === "completed"
                            ? "badge-success"
                            : t.status === "pending"
                            ? "badge-warning"
                            : "badge-ghost"
                        }`}
                      >
                        {formatLabel(t.status)}
                      </span>
                    </td>
                    <td className="text-right">
                      {canConfirm ? (
                        <form
                          action={resolveInmateTransfer}
                          className="inline-flex gap-1"
                        >
                          <input type="hidden" name="transferId" value={t.id} />
                          <button
                            type="submit"
                            name="actionType"
                            value="complete"
                            className="btn btn-xs btn-success"
                          >
                            Receive
                          </button>
                          <button
                            type="submit"
                            name="actionType"
                            value="cancel"
                            className="btn btn-xs btn-error btn-outline"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        "—"
                      )}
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
