import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardData } from "@/app/actions/dashboard";

function formatLabel(val: string) {
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function CommandDashboardPage() {
  const data = await getDashboardData();
  if (!data) redirect("/login");

  const { actor, todayIso, lockup, staff, alerts } = data;
  const onDutyEstimate = Math.max(0, staff.totalOfficers - staff.awayToday);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Parade Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-base-300 pb-4">
        <div>
          <span className="badge badge-primary badge-outline badge-xs uppercase font-semibold">
            {actor.isHeadquarters ? "National Headquarters Command" : "Station Parade Return"}
          </span>
          <h1 className="text-2xl font-bold mt-1">
            Daily Lock-Up &amp; Parade State
          </h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "All Correctional Facilities — Republic of Zambia"
              : actor.facilityName ?? "Assigned Station"}{" "}
            • Date: <span className="font-mono font-semibold">{todayIso}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/inmates" className="btn btn-outline btn-sm">
            Inmates Register
          </Link>
          <Link href="/attendance" className="btn btn-primary btn-sm">
            Mark Attendance
          </Link>
        </div>
      </div>

      {/* Top Lock-Up & Strength KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
          <div className="stat-title text-xs">Total Lock-Up</div>
          <div className="stat-value text-2xl text-primary">
            {lockup.totalActive}
          </div>
          <div className="stat-desc text-[11px]">Active Custody</div>
        </div>

        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
          <div className="stat-title text-xs">Convicts &amp; HEP</div>
          <div className="stat-value text-2xl">{lockup.convict}</div>
          <div className="stat-desc text-[11px]">Sentenced</div>
        </div>

        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
          <div className="stat-title text-xs">Remandees</div>
          <div className="stat-value text-2xl">{lockup.remand}</div>
          <div className="stat-desc text-[11px]">Awaiting Trial</div>
        </div>

        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
           <div className="stat-title text-xs">Penal / Isolation</div>
       <div
         className={`stat-value text-2xl ${
           lockup.penalBlock > 0 ? "text-warning" : "text-base-content"
         }`}
       >
         {lockup.penalBlock}
       </div>
       <div className="stat-desc text-[11px]">
         <Link href="/cells" className="link">
           View Cells →
         </Link>
       </div>
          <div className="stat-title text-xs">Out on Gangs</div>
          <div className="stat-value text-2xl text-secondary">
            {lockup.outOnGangs}
          </div>
          <div className="stat-desc text-[11px]">Labor Parties</div>
        </div>

        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
          <div className="stat-title text-xs">Officers Strength</div>
          <div className="stat-value text-2xl text-success">
            {onDutyEstimate}/{staff.totalOfficers}
          </div>
          <div className="stat-desc text-[11px]">
            {staff.awayToday} On Leave / Away
          </div>
        </div>

        <div className="stat bg-base-100 shadow rounded-xl border border-base-200 p-4">
          <div className="stat-title text-xs">Escapes At Large</div>
          <div
            className={`stat-value text-2xl ${
              lockup.atLarge > 0 ? "text-error" : "text-base-content"
            }`}
          >
            {lockup.atLarge}
          </div>
          <div className="stat-desc text-[11px]">
            <Link href="/escapes" className="link">
              View Register →
            </Link>
          </div>
        </div>
      </div>

      {/* Actionable Operational Alerts Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/visitors"
          className="alert bg-base-100 shadow-sm border border-base-200 hover:border-primary transition"
        >
          <div className="flex justify-between w-full items-center">
            <span className="text-xs font-semibold">Pending Visitor Approvals</span>
            <span className="badge badge-warning">{alerts.pendingVisitors}</span>
          </div>
        </Link>

        <Link
          href="/discharge"
          className="alert bg-base-100 shadow-sm border border-base-200 hover:border-primary transition"
        >
          <div className="flex justify-between w-full items-center">
            <span className="text-xs font-semibold">Pending Discharges</span>
            <span className="badge badge-warning">{alerts.pendingDischarges}</span>
          </div>
        </Link>

        <Link
          href="/transfers?tab=inmates"
          className="alert bg-base-100 shadow-sm border border-base-200 hover:border-primary transition"
        >
          <div className="flex justify-between w-full items-center">
            <span className="text-xs font-semibold">Incoming / Active Transfers</span>
            <span className="badge badge-info">{alerts.incomingTransfers}</span>
          </div>
        </Link>

        <Link
          href="/gate-logs"
          className="alert bg-base-100 shadow-sm border border-base-200 hover:border-primary transition"
        >
          <div className="flex justify-between w-full items-center">
            <span className="text-xs font-semibold">Guests Inside Gate</span>
            <span className="badge badge-neutral">{alerts.insideGate}</span>
          </div>
        </Link>
      </div>

      {/* Upcoming EPD Releases & Officers on Leave */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming 30-Day EPD Release Watchlist */}
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <div className="flex items-center justify-between border-b border-base-200 pb-2">
              <h2 className="card-title text-base">
                Upcoming Releases (Next 30 Days)
              </h2>
              <Link href="/discharge" className="btn btn-xs btn-ghost">
                Discharge Desk →
              </Link>
            </div>

            {data.upcomingReleases.length === 0 ? (
              <p className="text-sm opacity-60 py-4">
                No inmates due for EPD discharge within the next 30 days.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-xs">
                  <thead>
                    <tr>
                      <th>Inmate</th>
                      <th>Category</th>
                      <th>EPD</th>
                      <th>LPD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.upcomingReleases.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link
                            href={`/inmates/${r.id}`}
                            className="link link-hover font-medium"
                          >
                            {r.lastName}, {r.firstName}
                          </Link>
                          <div className="text-[11px] font-mono opacity-60">
                            {r.inmateNumber}
                          </div>
                        </td>
                        <td>{formatLabel(r.category)}</td>
                        <td className="font-mono font-bold text-primary">
                          {r.epd}
                        </td>
                        <td className="font-mono opacity-70">
                          {r.expiryDate ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Officers Away on Leave / Duty Today */}
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <div className="flex items-center justify-between border-b border-base-200 pb-2">
              <h2 className="card-title text-base">
                Officers on Leave / Detached Today ({staff.awayToday})
              </h2>
              <Link href="/leaves" className="btn btn-xs btn-ghost">
                Leave Register →
              </Link>
            </div>

            {staff.activeLeaves.length === 0 ? (
              <p className="text-sm opacity-60 py-4">
                All assigned officers are on station strength today.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-xs">
                  <thead>
                    <tr>
                      <th>Officer</th>
                      <th>Status / Type</th>
                      <th>Returns After</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff.activeLeaves.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <div className="font-medium">{l.officerName}</div>
                          <div className="text-[11px] opacity-60">
                            {l.serviceNumber}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-outline badge-xs">
                            {formatLabel(l.leaveType)}
                          </span>
                        </td>
                        <td className="font-mono">{l.endDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Headquarters Station-by-Station Breakdown */}
      {actor.isHeadquarters && data.stationBreakdown.length > 0 && (
        <div className="card bg-base-100 shadow border border-base-200">
          <div className="card-body">
            <h2 className="card-title text-base border-b border-base-200 pb-2">
              National Station Strength &amp; Lock-Up Summary
            </h2>
            <div className="overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <th>Facility</th>
                    <th>Type</th>
                    <th>Active Inmates</th>
                    <th>Assigned Officers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.stationBreakdown.map((f) => (
                    <tr key={f.id}>
                      <td className="font-medium">{f.name}</td>
                      <td>{formatLabel(f.type)}</td>
                      <td className="font-mono font-semibold">
                        {f.activeInmates}
                      </td>
                      <td className="font-mono">{f.assignedOfficers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
