import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getAuthorizedInmateActor,
  getInmateById,
} from "@/app/actions/inmates";
import { PrintButton } from "@/app/components/PrintButton";

function formatLabel(val: string | null | undefined) {
  if (!val) return "—";
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function InmateClearanceSheetPage({
  params,
}: {
  params: Promise<{ inmateId: string }>;
}) {
  const actor = await getAuthorizedInmateActor();
  if (!actor) redirect("/login");

  const { inmateId: rawId } = await params;
  const inmateId = Number(rawId);
  if (!Number.isInteger(inmateId) || inmateId <= 0) notFound();

  const inmate = await getInmateById(inmateId);
  if (!inmate) notFound();

  const today = new Date().toLocaleDateString("en-GB");

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 bg-white text-black print:p-0 print:max-w-none">
      {/* Screen-Only Action Bar */}
      <div className="flex items-center justify-between border-b pb-4 print:hidden">
        <Link
          href={`/inmates/${inmate.id}`}
          className="btn btn-outline btn-sm"
        >
          ← Back to Inmate Profile
        </Link>
        <PrintButton label="Print Clearance & Property Receipt" />
      </div>

      {/* Official ZCS Header */}
      <div className="text-center border-b-2 border-black pb-4 space-y-1">
        <div className="text-xs font-bold uppercase tracking-widest">
          Republic of Zambia
        </div>
        <h1 className="text-xl font-extrabold uppercase tracking-wide">
          Zambia Correctional Service
        </h1>
        <div className="text-sm font-semibold">
          {inmate.facilityName ?? "Correctional Facility"} — Reception &amp; Records Office
        </div>
        <div className="text-xs uppercase underline pt-1 font-bold">
          Inmate Warrant Summary, Property Receipt &amp; Discharge Clearance
        </div>
      </div>

      {/* Section A: Custodial & Warrant Particulars */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs border border-black p-4">
        <div>
          <strong>Inmate Number:</strong> {inmate.inmateNumber}
        </div>
        <div>
          <strong>Serial Number:</strong> {inmate.serial ?? "—"}
        </div>
        <div>
          <strong>Full Name:</strong> {inmate.lastName}, {inmate.firstName}{" "}
          {inmate.otherName ?? ""}
        </div>
        <div>
          <strong>Gender / Age:</strong> {formatLabel(inmate.gender)} /{" "}
          {inmate.age ?? "—"} yrs
        </div>
        <div>
          <strong>Classification:</strong> {formatLabel(inmate.category)}
        </div>
        <div>
          <strong>Custody Status:</strong> {formatLabel(inmate.status)}
        </div>
        <div className="col-span-2">
          <strong>Offence / Crime:</strong> {inmate.crime}
        </div>
        <div>
          <strong>Court of Trial:</strong> {inmate.courtOfTrial ?? "—"}
        </div>
        <div>
          <strong>Conviction Date:</strong> {inmate.convictionDate ?? "—"}
        </div>
        <div>
          <strong>Aggregate Sentence:</strong> {inmate.sentenceYears ?? 0}y{" "}
          {inmate.sentenceMonths ?? 0}m {inmate.sentenceDays ?? 0}d
        </div>
        <div>
          <strong>EPD / LPD:</strong> {inmate.epd ?? "—"} /{" "}
          {inmate.expiryDate ?? "—"}
        </div>
        <div>
          <strong>Next of Kin:</strong>{" "}
          {inmate.nextOfKinFirstName
            ? `${inmate.nextOfKinFirstName} ${inmate.nextOfKinLastName ?? ""} (${
                inmate.nextOfKinContact ?? "No Phone"
              })`
            : "—"}
        </div>
        <div>
          <strong>Date Issued:</strong> {today}
        </div>
      </div>

      {/* Section B: Personal Property Schedule */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider">
          Schedule of Logged Personal Property
        </h2>
        <table className="w-full text-xs border-collapse border border-black">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-black p-2 text-left">#</th>
              <th className="border border-black p-2 text-left">Item Description</th>
              <th className="border border-black p-2 text-left">Category</th>
              <th className="border border-black p-2 text-center">Qty</th>
              <th className="border border-black p-2 text-left">Serial / Cash</th>
              <th className="border border-black p-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {inmate.properties.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="border border-black p-3 text-center italic"
                >
                  Nil property recorded on admission.
                </td>
              </tr>
            ) : (
              inmate.properties.map((p, idx) => (
                <tr key={p.id}>
                  <td className="border border-black p-2">{idx + 1}</td>
                  <td className="border border-black p-2 font-medium">
                    {p.itemName}
                  </td>
                  <td className="border border-black p-2">
                    {formatLabel(p.category)}
                  </td>
                  <td className="border border-black p-2 text-center">
                    {p.quantity}
                  </td>
                  <td className="border border-black p-2">
                    {p.serialNumber || (p.cashAmount ? `ZMW ${p.cashAmount}` : "—")}
                  </td>
                  <td className="border border-black p-2">
                    {formatLabel(p.status)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Section C: Official Signatures & Stamp */}
      <div className="grid grid-cols-2 gap-8 pt-6 text-xs">
        <div className="space-y-6">
          <div>
            <div className="border-b border-black h-6" />
            <p className="mt-1 font-semibold">
              Inmate Signature / Left Thumbprint
            </p>
          </div>
          <div>
            <div className="border-b border-black h-6" />
            <p className="mt-1 font-semibold">
              Reception Officer (Name, Rank &amp; Service No.)
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="border-b border-black h-6" />
            <p className="mt-1 font-semibold">
              Property Storekeeper Signature &amp; Date
            </p>
          </div>
          <div>
            <div className="border-b border-black h-6" />
            <p className="mt-1 font-semibold">
              Officer-in-Charge / Duty Officer Approval &amp; Official Stamp
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
