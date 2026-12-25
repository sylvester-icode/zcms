import Link from "next/link";
import {
  getOfficerTransfers,
  getTransferFormOptions,
  requestOfficerTransfer,
  resolveOfficerTransfer,
} from "@/app/actions/transfers";

type OfficerTransferRow = Awaited<
  ReturnType<typeof getOfficerTransfers>
>[number];
type TransferOptions = Awaited<ReturnType<typeof getTransferFormOptions>>;

function formatLabel(value: string | null | undefined) {
  if (!value) return "—";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function OfficerTransfersTab({
  transfers,
  officers,
  facilities,
  actorFacilityId,
  isHeadquarters,
}: {
  transfers: OfficerTransferRow[];
  officers: TransferOptions["officers"];
  facilities: TransferOptions["facilities"];
  actorFacilityId: number | null;
  isHeadquarters: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">Initiate Officer Posting</h2>
          <form
            action={requestOfficerTransfer}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <select
              name="officerId"
              required
              defaultValue=""
              className="select select-bordered select-sm md:col-span-2"
            >
              <option value="" disabled>
                Select officer...
              </option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.servicenumber} — {o.surname}, {o.firstname} (
                  {o.facilityName ?? "Unassigned"})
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
                New station...
              </option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="effectiveDate"
              required
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="orderReference"
              placeholder="Order Ref # (Optional)"
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="reason"
              required
              placeholder="Reason for posting..."
              className="input input-bordered input-sm md:col-span-4"
            />

            <button type="submit" className="btn btn-primary btn-sm">
              Submit Posting
            </button>
          </form>
        </div>
      </div>

      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {transfers.length === 0 ? (
          <div className="p-8 text-center text-base-content/60">
            No officer transfer orders found.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Effective Date</th>
                <th>Officer</th>
                <th>From</th>
                <th>To</th>
                <th>Order / Reason</th>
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
                    <td>{t.effectiveDate}</td>
                    <td>
                      <Link
                        href={`/officers/${t.officerId}`}
                        className="link font-medium"
                      >
                        {t.surname}, {t.firstname}
                      </Link>
                      <div className="text-xs font-mono opacity-60">
                        Svc #{t.servicenumber} • {formatLabel(t.rank)}
                      </div>
                    </td>
                    <td>{t.fromFacilityName ?? "Unassigned"}</td>
                    <td className="font-medium">{t.toFacilityName}</td>
                    <td className="text-xs">
                      {t.orderReference && (
                        <div className="font-mono font-semibold">
                          {t.orderReference}
                        </div>
                      )}
                      <div>{t.reason}</div>
                    </td>
                    <td>
                      <span className="badge badge-sm badge-outline">
                        {formatLabel(t.status)}
                      </span>
                    </td>
                    <td className="text-right">
                      {canConfirm ? (
                        <form
                          action={resolveOfficerTransfer}
                          className="inline-flex gap-1"
                        >
                          <input type="hidden" name="transferId" value={t.id} />
                          <button
                            type="submit"
                            name="actionType"
                            value="complete"
                            className="btn btn-xs btn-success"
                          >
                            Confirm
                          </button>
                          <button
                            type="submit"
                            name="actionType"
                            value="reject"
                            className="btn btn-xs btn-error btn-outline"
                          >
                            Reject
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
