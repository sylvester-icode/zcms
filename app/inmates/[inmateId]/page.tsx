import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getAuthorizedInmateActor,
  getInmateById,
} from "@/app/actions/inmates";
import { AdjustEpdForm, UpdateStatusForm } from "./InmateActionForms";
import Image from "next/image";

function formatLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());
}

export default async function InmateDetailPage({
  params,
}: {
  params: Promise<{ inmateId: string }>;
}) {
  const actor = await getAuthorizedInmateActor();
  if (!actor) redirect("/");

  const { inmateId: rawId } = await params;
  const inmateId = Number(rawId);
  if (!Number.isInteger(inmateId) || inmateId <= 0) notFound();

  const inmate = await getInmateById(inmateId);
  if (!inmate) notFound();

  const sentenceParts = [
    inmate.sentenceYears ? `${inmate.sentenceYears}y` : null,
    inmate.sentenceMonths ? `${inmate.sentenceMonths}m` : null,
    inmate.sentenceDays ? `${inmate.sentenceDays}d` : null,
  ].filter(Boolean);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-sm breadcrumbs">
           {inmate.imageUrl ? (
              <Image
                src={inmate.imageUrl}
                alt={`${inmate.firstName} ${inmate.lastName}`}
                fill
                unoptimized
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <span className="text-[10px] uppercase opacity-50 text-center px-1">
                No Photo
              </span>
            )}
            <ul>
              
              <li>
                <Link href="/inmates">Inmates Register</Link>
              </li>
              <li>{inmate.inmateNumber}</li>
            </ul>
          </div>
          <h1 className="text-2xl font-bold mt-1">

            {inmate.lastName}, {inmate.firstName}
            {inmate.otherName ? ` (${inmate.otherName})` : ""}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {inmate.cellNumber ? (
             <span
               className={`badge ${
                 inmate.cellCategory === "penal_block" ||
                 inmate.cellCategory === "isolation"
                   ? "badge-error text-white"
                   : "badge-info badge-outline"
               }`}
             >
               {inmate.cellBlock} • {inmate.cellNumber}
               {inmate.cellCategory === "penal_block" ? " (Penal Block)" : ""}
             </span>
           ) : (
             <span className="badge badge-ghost">Unassigned Cell</span>
           )}
            <span className="badge badge-primary">
              {formatLabel(inmate.category)}
            </span>
            <span className="badge badge-success badge-outline">
              {formatLabel(inmate.status)}
            </span>
            <span className="badge badge-ghost">{inmate.facilityName}</span>
            {inmate.epdHistory.length > 1 && (
              <span className="badge badge-warning">EPD Amended</span>
            )}
          </div>
        </div>
        <Link href="/inmates" className="btn btn-outline btn-sm">
          ← Back
        </Link>
      </div>

      {/* Bio & Legal Particulars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body text-sm space-y-2">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Personal &amp; Origin Details
            </h2>
            <p>
              <strong>Inmate No:</strong> {inmate.inmateNumber}{" "}
              {inmate.serial ? `(Serial: ${inmate.serial})` : ""}
            </p>
           <p>
           <strong>Housing / Cell:</strong>{" "}
           {inmate.cellNumber
             ? `${inmate.cellBlock} — ${inmate.cellNumber} (${formatLabel(
                 inmate.cellCategory
               )})`
             : "Not yet allocated"}{" "}
           <Link href="/cells" className="link link-primary text-xs ml-1">
             [Manage Cells]
           </Link>
         </p>
            <p>
              <strong>Gender / DOB:</strong> {formatLabel(inmate.gender)} •{" "}
              {inmate.dateOfBirth ?? "—"}{" "}
              {inmate.age ? `(${inmate.age} yrs)` : ""}
            </p>
            <p>
              <strong>Marital / Religion:</strong>{" "}
              {formatLabel(inmate.maritalStatus)} • {inmate.religion}
            </p>
            <p>
              <strong>Origin:</strong>{" "}
              {[inmate.village, inmate.district, inmate.province, inmate.country]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
            <p>
              <strong>Tribe / Chief:</strong> {inmate.tribe ?? "—"} /{" "}
              {inmate.chief ?? "—"}
            </p>
            <p>
              <strong>Next of Kin:</strong>{" "}
              {inmate.nextOfKinFirstName
                ? `${inmate.nextOfKinFirstName} ${
                    inmate.nextOfKinLastName ?? ""
                  } (${inmate.nextOfKinRelationship ?? "Relative"}) — ${
                    inmate.nextOfKinContact ?? "No phone"
                  }`
                : "—"}
            </p>
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body text-sm space-y-2">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Legal &amp; Aggregate Sentence
            </h2>
            <p>
              <strong>Crime:</strong> {inmate.crime}
            </p>
            <p>
              <strong>Court / Police:</strong> {inmate.courtOfTrial ?? "—"} •{" "}
              {inmate.policeStation ?? "—"}
            </p>
            <p>
              <strong>Aggregate Sentence:</strong>{" "}
              {sentenceParts.length > 0
                ? sentenceParts.join(" ")
                : "Remand / Unsentenced"}
            </p>
            <p>
              <strong>Conviction Date:</strong> {inmate.convictionDate ?? "—"}
            </p>
            <p>
              <strong>Current EPD:</strong>{" "}
              <span className="font-mono font-bold text-primary">
                {inmate.epd ?? "—"}
              </span>{" "}
              • <strong>Expiry:</strong>{" "}
              <span className="font-mono">{inmate.expiryDate ?? "—"}</span>
            </p>
            <p>
              <strong>Release Date:</strong> {inmate.releaseDate ?? "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Recorded Sentence Counts (Substantive / Subsequent) */}
      {inmate.sentences.length > 0 && (
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              Recorded Sentence Counts ({inmate.sentences.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr>
                    <th>Count</th>
                    <th>Type</th>
                    <th>Execution</th>
                    <th>Offence</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {inmate.sentences.map((s) => (
                    <tr key={s.id}>
                      <td className="font-semibold">Count {s.countNumber}</td>
                      <td>
                        <span
                          className={`badge badge-xs ${
                            s.sentenceType === "subsequent"
                              ? "badge-secondary"
                              : "badge-primary"
                          }`}
                        >
                          {formatLabel(s.sentenceType)}
                        </span>
                      </td>
                      <td>{formatLabel(s.execution)}</td>
                      <td>{s.offence}</td>
                      <td className="font-mono">
                        {s.years}y {s.months}m {s.days}d
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
              {/* EPD Adjustments & Audit History */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body space-y-4">
          <div className="flex items-center justify-between border-b border-base-200 pb-2">
            <h2 className="card-title text-base">
              EPD Adjustments &amp; Audit History ({inmate.epdHistory.length})
            </h2>
            {inmate.epdHistory.length > 1 && (
              <span className="badge badge-warning badge-sm">
                Modified {inmate.epdHistory.length - 1}x
              </span>
            )}
          </div>

          {actor.canAdmit && <AdjustEpdForm inmateId={inmate.id} />}

          {inmate.epdHistory.length === 0 ? (
            <p className="text-sm opacity-60">
              No EPD history recorded for this inmate.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Reason</th>
                    <th>Previous EPD</th>
                    <th>New EPD</th>
                    <th>Days</th>
                    <th>Remarks</th>
                    <th>Recorded By</th>
                  </tr>
                </thead>
                <tbody>
                  {inmate.epdHistory.map((h) => (
                    <tr key={h.id}>
                      <td>
                        {h.createdAt instanceof Date
                          ? h.createdAt.toLocaleDateString("en-GB")
                          : String(h.createdAt)}
                      </td>
                      <td className="font-medium">{formatLabel(h.reason)}</td>
                      <td className="font-mono">{h.previousEpd ?? "—"}</td>
                      <td className="font-mono font-semibold">{h.newEpd}</td>
                      <td>
                        {h.daysAdjusted > 0
                          ? `+${h.daysAdjusted}d`
                          : h.daysAdjusted < 0
                          ? `${h.daysAdjusted}d`
                          : "—"}
                      </td>
                      <td>{h.remarks}</td>
                      <td>{h.recordedByName ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Classification & Custody Status Update */}
      {actor.canAdmit && (
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base">
              Update Classification &amp; Custody Status
            </h2>
            <UpdateStatusForm
              inmateId={inmate.id}
              currentCategory={inmate.category}
              currentStatus={inmate.status}
              currentReleaseDate={inmate.releaseDate}
            />
          </div>
        </div>
      )}

      {/* Property & Transfers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <div className="flex justify-between items-center border-b border-base-200 pb-2">
              <h2 className="card-title text-base">
                Logged Property ({inmate.properties.length})
              </h2>
              <Link href="/properties" className="btn btn-xs btn-ghost">
                Manage →
              </Link>
            </div>
            {inmate.properties.length === 0 ? (
              <p className="text-sm opacity-60">No property logged.</p>
            ) : (
              <ul className="text-sm space-y-1">
                {inmate.properties.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span>
                      {p.itemName} ({formatLabel(p.category)})
                    </span>
                    <span className="badge badge-xs badge-outline">
                      {formatLabel(p.status)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <div className="flex justify-between items-center border-b border-base-200 pb-2">
              <h2 className="card-title text-base">
                Transfers ({inmate.transfers.length})
              </h2>
              <Link
                href="/transfers?tab=inmates"
                className="btn btn-xs btn-ghost"
              >
                Transfers →
              </Link>
            </div>
            {inmate.transfers.length === 0 ? (
              <p className="text-sm opacity-60">No transfers recorded.</p>
            ) : (
              <ul className="text-sm space-y-1">
                {inmate.transfers.map((t) => (
                  <li key={t.id} className="flex justify-between">
                    <span>
                      {t.fromFacilityName} → {t.toFacilityName}
                    </span>
                    <span className="badge badge-xs badge-outline">
                      {formatLabel(t.status)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
