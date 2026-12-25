"use client";

import { useActionState, useState, useMemo } from "react";
import {
  BookOpenCheck,
  LogOut,
  Building2,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  signInToPost,
  signOutFromPost,
  type LoginBookActionState,
} from "../actions/post-login-book";

export type LoginBookEntry = {
  id: number;
  postId: number;
  postName: string;
  facilityId: number;
  facilityName: string;
  officerId: number;
  officerServiceNumber: number;
  officerName: string;
  officerRank: string | null;
  timeIn: Date;
  timeOut: Date | null;
  shift: string | null;
  remarks: string | null;
};

export type PostOption = {
  id: number;
  name: string;
  facilityId: number;
};

export type OfficerOption = {
  id: number;
  servicenumber: number;
  firstname: string;
  surname: string;
  facility: number | null;
};

export default function PostLoginBookClient({
  entries,
  posts,
  officers,
  currentUserId,
  canAssignOthers,
}: {
  entries: LoginBookEntry[];
  posts: PostOption[];
  officers: OfficerOption[];
  currentUserId: number;
  canAssignOthers: boolean;
}) {
  const initialState: LoginBookActionState = {};
  const [state, formAction, isPending] = useActionState(
    signInToPost,
    initialState
  );

  const [selectedOfficerId, setSelectedOfficerId] = useState<string>(
    String(currentUserId)
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "closed">(
    "all"
  );

  const filteredPosts = useMemo(() => {
    const targetOfficer = officers.find(
      (o) => o.id === Number(selectedOfficerId)
    );
    if (!targetOfficer?.facility) return posts;
    return posts.filter((p) => p.facilityId === targetOfficer.facility);
  }, [officers, selectedOfficerId, posts]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (statusFilter === "active") return e.timeOut === null;
      if (statusFilter === "closed") return e.timeOut !== null;
      return true;
    });
  }, [entries, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Sign In to Post Card */}
      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-primary" />
            Sign Into Duty Post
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
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end mt-2"
          >
            {canAssignOthers ? (
              <div className="form-control">
                <label htmlFor="officerId" className="label">
                  <span className="label-text font-medium">Officer *</span>
                </label>
                <select
                  id="officerId"
                  name="officerId"
                  value={selectedOfficerId}
                  onChange={(e) => setSelectedOfficerId(e.target.value)}
                  className="select select-bordered w-full"
                >
                  {officers.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.servicenumber} - {o.firstname} {o.surname}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <input type="hidden" name="officerId" value={currentUserId} />
            )}

            <div className="form-control">
              <label htmlFor="postId" className="label">
                <span className="label-text font-medium">Duty Post *</span>
              </label>
              <select
                id="postId"
                name="postId"
                required
                disabled={filteredPosts.length === 0}
                className="select select-bordered w-full"
              >
                <option value="">
                  {filteredPosts.length === 0
                    ? "No active posts available"
                    : "-- Select Post --"}
                </option>
                {filteredPosts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label htmlFor="shift" className="label">
                <span className="label-text font-medium">Shift *</span>
              </label>
              <select
                id="shift"
                name="shift"
                defaultValue="Day"
                className="select select-bordered w-full"
              >
                <option value="Day">Day Shift</option>
                <option value="Night">Night Shift</option>
              </select>
            </div>

            <div className="form-control lg:col-span-3">
              <label htmlFor="remarks" className="label">
                <span className="label-text font-medium">
                  Handover / Equipment Check Remarks
                </span>
              </label>
              <input
                id="remarks"
                type="text"
                name="remarks"
                placeholder="e.g. Keys, radio, and register handed over in good order"
                className="input input-bordered w-full"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || filteredPosts.length === 0}
              className="btn btn-primary w-full"
            >
              {isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Signing In...
                </>
              ) : (
                "Sign In to Post"
              )}
            </button>
          </form>
        </div>
      </div>

            {/* Post Login Book Log Table */}
      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="card-title text-lg">
              Post Occurrence &amp; Login Register ({filteredEntries.length})
            </h2>

            <div className="join">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`btn btn-xs join-item ${
                  statusFilter === "all" ? "btn-primary" : ""
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`btn btn-xs join-item ${
                  statusFilter === "active" ? "btn-primary" : ""
                }`}
              >
                On Post
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("closed")}
                className={`btn btn-xs join-item ${
                  statusFilter === "closed" ? "btn-primary" : ""
                }`}
              >
                Signed Off
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Post &amp; Facility</th>
                  <th>Officer</th>
                  <th>Shift</th>
                  <th>Time In / Out</th>
                  <th>Remarks / Handover Notes</th>
                  <th className="text-right">Status / Sign Off</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-8 text-base-content/60"
                    >
                      No login book entries found.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => {
                    const isOpen = entry.timeOut === null;
                    const canSignOff =
                      isOpen &&
                      (canAssignOthers || entry.officerId === currentUserId);

                    return (
                      <tr key={entry.id}>
                        <td>
                          <div className="font-semibold">{entry.postName}</div>
                          <div className="text-xs text-base-content/60 flex items-center gap-1">
                            <Building2 className="w-3 h-3" />
                            {entry.facilityName}
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{entry.officerName}</div>
                          <div className="text-xs font-mono text-base-content/60">
                            #{entry.officerServiceNumber}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-outline badge-sm">
                            {entry.shift || "—"}
                          </span>
                        </td>
                        <td className="text-xs space-y-1">
                          <div>
                            <span className="font-medium">In:</span>{" "}
                            {new Date(entry.timeIn).toLocaleString("en-ZM", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                          {entry.timeOut && (
                            <div className="text-base-content/70">
                              <span className="font-medium">Out:</span>{" "}
                              {new Date(entry.timeOut).toLocaleString("en-ZM", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          )}
                        </td>
                        <td className="text-sm max-w-xs">
                          {entry.remarks || "—"}
                        </td>
                        <td className="text-right">
                          {canSignOff ? (
                            <form
                              action={signOutFromPost}
                              className="inline-flex items-center justify-end gap-1.5"
                            >
                              <input
                                type="hidden"
                                name="entryId"
                                value={entry.id}
                              />
                              <input
                                type="text"
                                name="closingRemarks"
                                placeholder="Closing note..."
                                className="input input-bordered input-xs w-32"
                              />
                              <button
                                type="submit"
                                className="btn btn-xs btn-warning gap-1"
                              >
                                <LogOut className="w-3 h-3" />
                                Sign Off
                              </button>
                            </form>
                          ) : isOpen ? (
                            <span className="badge badge-success badge-sm gap-1">
                              <Clock className="w-3 h-3" />
                              On Post
                            </span>
                          ) : (
                            <span className="badge badge-ghost badge-sm">
                              Signed Off
                            </span>
                          )}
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

