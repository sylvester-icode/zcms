"use client";

import { useActionState, useState, useMemo } from "react";
import {
  ClipboardCheck,
  Search,
  Building2,
  MapPin,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Users,
} from "lucide-react";
import {
  recordAttendance,
  updateAttendancePost,
  deleteAttendanceRecord,
  type AttendanceActionState,
} from "../actions/attendance";

export type OfficerItem = {
  id: number;
  servicenumber: number;
  rank: string | null;
  firstname: string;
  surname: string;
  facility: number | null;
};

export type PostItem = {
  id: number;
  name: string;
  facilityId: number;
};

export type FacilityItem = {
  id: number;
  name: string;
};

export type AttendanceLogItem = {
  id: number;
  servicenumber: number;
  rank: string | null;
  firstname: string;
  surname: string;
  postId: number;
  postName: string;
  facilityId: number;
  facilityName: string;
  createdAt: Date;
};

function formatRank(rank: string | null) {
  if (!rank) return "—";
  return rank
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function AttendanceBoard({
  officers,
  posts,
  facilities,
  todayLogs,
}: {
  officers: OfficerItem[];
  posts: PostItem[];
  facilities: FacilityItem[];
  todayLogs: AttendanceLogItem[];
}) {
  const initialState: AttendanceActionState = {};
  const [state, formAction, isPending] = useActionState(
    recordAttendance,
    initialState
  );

  const [selectedOfficerId, setSelectedOfficerId] = useState<string>("");
  const [selectedFacilityFilter, setSelectedFacilityFilter] =
    useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const selectedOfficer = useMemo(
    () => officers.find((o) => o.id === Number(selectedOfficerId)),
    [officers, selectedOfficerId]
  );

  const availablePostsForOfficer = useMemo(() => {
    if (!selectedOfficer?.facility) return [];
    return posts.filter((p) => p.facilityId === selectedOfficer.facility);
  }, [posts, selectedOfficer]);

  const filteredLogs = useMemo(() => {
    return todayLogs.filter((log) => {
      const matchesFacility =
        selectedFacilityFilter === "all" ||
        log.facilityId === Number(selectedFacilityFilter);

      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        log.firstname.toLowerCase().includes(q) ||
        log.surname.toLowerCase().includes(q) ||
        String(log.servicenumber).includes(q) ||
        log.postName.toLowerCase().includes(q);

      return matchesFacility && matchesQuery;
    });
  }, [todayLogs, selectedFacilityFilter, searchQuery]);

  const loggedServiceNumbers = useMemo(
    () => new Set(todayLogs.map((l) => l.servicenumber)),
    [todayLogs]
  );

  return (
    <div className="space-y-6">
      <div className="stats stats-vertical sm:stats-horizontal shadow bg-base-100 w-full">
        <div className="stat">
          <div className="stat-figure text-primary">
            <UserCheck className="w-7 h-7" />
          </div>
          <div className="stat-title">Present Today</div>
          <div className="stat-value text-primary">{todayLogs.length}</div>
          <div className="stat-desc">Officers logged on duty</div>
        </div>

        <div className="stat">
          <div className="stat-figure text-secondary">
            <Users className="w-7 h-7" />
          </div>
          <div className="stat-title">Total Strength</div>
          <div className="stat-value">{officers.length}</div>
          <div className="stat-desc">Registered officers</div>
        </div>

        <div className="stat">
          <div className="stat-figure text-accent">
            <MapPin className="w-7 h-7" />
          </div>
          <div className="stat-title">Active Posts</div>
          <div className="stat-value">{posts.length}</div>
          <div className="stat-desc">Across {facilities.length} facilities</div>
        </div>
      </div>

      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-primary" />
            Log Officer Attendance &amp; Post Deployment
          </h2>

          {state?.error && (
            <div role="alert" className="alert alert-error text-sm py-2">
              <AlertCircle className="w-4 h-4" />
              <span>{state.error}</span>
            </div>
          )}

          {state?.success && (
            <div role="alert" className="alert alert-success text-sm py-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{state.success}</span>
            </div>
          )}

          <form
            action={formAction}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mt-2"
          >
            <div className="form-control">
              <label htmlFor="officerId" className="label">
                <span className="label-text font-medium">Select Officer *</span>
              </label>
              <select
                id="officerId"
                name="officerId"
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(e.target.value)}
                required
                className="select select-bordered w-full"
              >
                <option value="">-- Choose Officer --</option>
                {officers.map((officer) => {
                  const alreadyLogged = loggedServiceNumbers.has(
                    officer.servicenumber
                  );
                  return (
                    <option key={officer.id} value={officer.id}>
                      #{officer.servicenumber} - {formatRank(officer.rank)}{" "}
                      {officer.firstname} {officer.surname}
                      {alreadyLogged ? " (Logged)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-control">
              <label htmlFor="postId" className="label">
                <span className="label-text font-medium">Assigned Post *</span>
              </label>
              <select
                id="postId"
                name="postId"
                required
                disabled={
                  !selectedOfficer || availablePostsForOfficer.length === 0
                }
                className="select select-bordered w-full"
              >
                <option value="">
                  {!selectedOfficer
                    ? "Select an officer first"
                    : availablePostsForOfficer.length === 0
                    ? "No active posts for officer's facility"
                    : "-- Choose Post --"}
                </option>
                {availablePostsForOfficer.map((post) => (
                  <option key={post.id} value={post.id}>
                    {post.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending || !selectedOfficerId}
              className="btn btn-primary w-full"
            >
              {isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Logging...
                </>
              ) : (
                "Mark Present"
              )}
            </button>
          </form>
        </div>
      </div>
            <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <h2 className="card-title text-lg">Today&apos;s Attendance Roll</h2>

            <div className="flex flex-col sm:flex-row gap-3">
              <label className="input input-bordered flex items-center gap-2">
                <Building2 className="w-4 h-4 opacity-70" />
                <select
                  value={selectedFacilityFilter}
                  onChange={(e) => setSelectedFacilityFilter(e.target.value)}
                  className="bg-transparent focus:outline-none text-sm"
                >
                  <option value="all">All Facilities</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="input input-bordered flex items-center gap-2">
                <Search className="w-4 h-4 opacity-70" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name, Service #, or Post..."
                  className="grow text-sm"
                />
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Service #</th>
                  <th>Rank &amp; Name</th>
                  <th>Facility</th>
                  <th>Assigned Post</th>
                  <th>Time</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-8 text-base-content/60"
                    >
                      No attendance records found for today.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const facilityPosts = posts.filter(
                      (p) => p.facilityId === log.facilityId
                    );
                    return (
                      <tr key={log.id}>
                        <td className="font-mono font-medium">
                          {log.servicenumber}
                        </td>
                        <td>
                          <div className="font-semibold">
                            {log.firstname} {log.surname}
                          </div>
                          <div className="text-xs text-base-content/60">
                            {formatRank(log.rank)}
                          </div>
                        </td>
                        <td>{log.facilityName}</td>
                        <td>
                          <form
                            action={updateAttendancePost}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="hidden"
                              name="attendanceId"
                              value={log.id}
                            />
                            <select
                              name="postId"
                              defaultValue={log.postId}
                              className="select select-bordered select-xs"
                            >
                              {facilityPosts.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="btn btn-xs btn-ghost"
                            >
                              Save
                            </button>
                          </form>
                        </td>
                        <td className="text-sm">
                          {new Date(log.createdAt).toLocaleTimeString("en-ZM", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="text-right">
                          <form action={deleteAttendanceRecord}>
                            <input
                              type="hidden"
                              name="attendanceId"
                              value={log.id}
                            />
                            <button
                              type="submit"
                              className="btn btn-ghost btn-xs text-error"
                              title="Remove record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </form>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
