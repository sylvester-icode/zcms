import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCourtActor,
  getCourtMentions,
  getRemandeesForCourtForm,
  scheduleCourtMention,
  recordCourtOutcome,
} from "@/app/actions/courtMentions";

const PURPOSES = [
  "mention",
  "plea",
  "trial_continuation",
  "bail_hearing",
  "ruling_judgment",
  "sentencing",
  "committal",
] as const;

const OUTCOME_STATUSES = [
  "produced_adjourned",
  "convicted_sentenced",
  "acquitted_discharged",
  "released_on_bail",
  "not_produced",
] as const;

function formatLabel(val: string) {
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function CourtCalendarPage() {
  const actor = await getCourtActor();
  if (!actor) redirect("/login");

  const [mentions, remandees] = await Promise.all([
    getCourtMentions(),
    getRemandeesForCourtForm(),
  ]);

  const todayIso = new Date().toISOString().split("T")[0];
  const scheduledList = mentions.filter((m) => m.status === "scheduled");
  const todayCount = scheduledList.filter((m) => m.mentionDate === todayIso).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Remand Court Mention Calendar</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "All Correctional Facilities"
              : `Station: ${actor.facilityName ?? "Assigned Facility"}`}{" "}
            • Today: <span className="font-mono font-semibold">{todayIso}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-lg">
            {todayCount} Due Today
          </span>
          <span className="badge badge-primary badge-outline badge-lg">
            {scheduledList.length} Scheduled
          </span>
          <Link href="/dashboard" className="btn btn-outline btn-sm">
            ← Dashboard
          </Link>
        </div>
      </div>

      {/* Schedule Court Production Form */}
      <div className="card bg-base-100 shadow border border-base-200">
        <div className="card-body">
          <h2 className="card-title text-base">
            Schedule Remandee Court Production
          </h2>
          <form
            action={scheduleCourtMention}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <select
              name="inmateId"
              required
              defaultValue=""
              className="select select-bordered select-sm md:col-span-2"
            >
              <option value="" disabled>
                Select Remandee *
              </option>
              {remandees.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.inmateNumber} — {r.lastName}, {r.firstName} (
                  {r.courtOfTrial ?? r.facilityName})
                </option>
              ))}
            </select>

            <input
              type="text"
              name="courtName"
              required
              placeholder="Court Name (e.g. Lusaka Sub. Court II) *"
              className="input input-bordered input-sm"
            />

            <input
              type="text"
              name="causeNumber"
              placeholder="Cause / Case No. (Optional)"
              className="input input-bordered input-sm"
            />

            <div>
              <label className="text-xs opacity-70 block mb-1">
                Court Date *
              </label>
              <input
                type="date"
                name="mentionDate"
                required
                defaultValue={todayIso}
                className="input input-bordered input-sm w-full"
              />
            </div>

            <select
              name="purpose"
              defaultValue="mention"
              className="select select-bordered select-sm"
            >
              {PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {formatLabel(p)}
                </option>
              ))}
            </select>

            <input
              type="text"
              name="escortOfficers"
              placeholder="Assigned Escort Officer(s)"
              className="input input-bordered input-sm"
            />

            <button type="submit" className="btn btn-primary btn-sm">
              + Schedule Production
            </button>
          </form>
        </div>
      </div>
            {/* Court Production Schedule Table */}
      <div className="card bg-base-100 shadow border border-base-200 overflow-x-auto">
        {mentions.length === 0 ? (
          <div className="p-10 text-center text-base-content/60">
            No court mentions scheduled.
          </div>
        ) : (
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Court Date</th>
                <th>Remandee</th>
                <th>Court &amp; Cause No.</th>
                <th>Purpose</th>
                <th>Escort</th>
                <th>Status</th>
                <th className="text-right">Record Outcome / Adjourn</th>
              </tr>
            </thead>
            <tbody>
              {mentions.map((m) => {
                const isToday =
                  m.status === "scheduled" && m.mentionDate === todayIso;
                const isOverdue =
                  m.status === "scheduled" && m.mentionDate < todayIso;

                return (
                  <tr key={m.id}>
                    <td className="font-mono text-xs">
                      <div className="font-bold">{m.mentionDate}</div>
                      {isToday && (
                        <span className="badge badge-warning badge-xs">
                          Today
                        </span>
                      )}
                      {isOverdue && (
                        <span className="badge badge-error badge-xs text-white">
                          Overdue
                        </span>
                      )}
                    </td>
                    <td>
                      <Link
                        href={`/inmates/${m.inmateId}`}
                        className="link link-hover font-medium text-sm"
                      >
                        {m.lastName}, {m.firstName}
                      </Link>
                      <div className="text-xs font-mono opacity-60">
                        {m.inmateNumber} • {m.crime}
                      </div>
                    </td>
                    <td className="text-xs">
                      <div className="font-semibold">{m.courtName}</div>
                      <div className="opacity-60">{m.causeNumber ?? "—"}</div>
                    </td>
                    <td>
                      <span className="badge badge-outline badge-sm">
                        {formatLabel(m.purpose)}
                      </span>
                    </td>
                    <td className="text-xs">{m.escortOfficers ?? "—"}</td>
                    <td>
                      <span
                        className={`badge badge-sm ${
                          m.status === "scheduled"
                            ? "badge-primary"
                            : m.status === "not_produced"
                            ? "badge-error text-white"
                            : "badge-success"
                        }`}
                      >
                        {formatLabel(m.status)}
                      </span>
                    </td>
                    <td className="text-right">
                      {m.status === "scheduled" ? (
                        <form
                          action={recordCourtOutcome}
                          className="inline-flex flex-wrap justify-end gap-1"
                        >
                          <input type="hidden" name="mentionId" value={m.id} />
                          <select
                            name="status"
                            defaultValue="produced_adjourned"
                            className="select select-bordered select-xs"
                          >
                            {OUTCOME_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {formatLabel(s)}
                              </option>
                            ))}
                          </select>
                          <input
                            type="date"
                            name="nextMentionDate"
                            title="Next Mention Date (if adjourned)"
                            className="input input-bordered input-xs"
                          />
                          <button
                            type="submit"
                            className="btn btn-xs btn-success"
                          >
                            Save
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs opacity-60">
                          {m.nextMentionDate
                            ? `Next: ${m.nextMentionDate}`
                            : m.outcomeRemarks ?? "Closed"}
                        </span>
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

