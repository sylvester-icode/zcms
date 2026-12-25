"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  BookOpenCheck,
  Building2,
  LogOut,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import {
  signIntoSpecificPost,
  signOutOfSpecificPost,
  type PostBookState,
} from "@/app/actions/post-login-book";

type EntryItem = {
  id: number;
  officerId: number;
  officerName: string;
  officerServiceNumber: number;
  timeIn: Date;
  timeOut: Date | null;
  shift: string | null;
  remarks: string | null;
};

export default function SinglePostBookClient({
  post,
  entries,
  currentUserId,
  isDo,
}: {
  post: {
    id: number;
    name: string;
    description: string | null;
    facilityName: string;
  };
  entries: EntryItem[];
  currentUserId: number;
  isDo: boolean;
}) {
  const initialState: PostBookState = {};
  const [state, formAction, isPending] = useActionState(
    signIntoSpecificPost,
    initialState
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{post.name} — Login Book</h1>
            <span className="badge badge-primary badge-outline gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {post.facilityName}
            </span>
          </div>
          <p className="text-sm text-base-content/70">
            {post.description || "Post shift handover and occurrence register"}
          </p>
        </div>

        <Link
          href={isDo ? "/posts" : "/attendance"}
          className="btn btn-ghost btn-sm gap-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
      </div>

      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-primary" />
            Sign Into {post.name}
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
            className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mt-2"
          >
            <input type="hidden" name="postId" value={post.id} />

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
                <option value="Day">A Shift</option>
                <option value="Day">B Shift</option>
                <option value="Day">Night Shift</option>
                <option value="Night">Submain Shift</option>
                <option value="Night">Main Shift</option>
              </select>
            </div>

            <div className="form-control md:col-span-2">
              <label htmlFor="remarks" className="label">
                <span className="label-text font-medium">
                  Handover / Equipment Check Remarks
                </span>
              </label>
              <input
                id="remarks"
                type="text"
                name="remarks"
                placeholder="e.g. Gate keys, radio, and register checked in good order"
                className="input input-bordered w-full"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary w-full"
            >
              {isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-lg mb-2">
            Post Register ({entries.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Officer</th>
                  <th>Shift</th>
                  <th>Time In / Out</th>
                  <th>Remarks</th>
                  <th className="text-right">Status / Sign Off</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-8 text-base-content/60"
                    >
                      No entries recorded at {post.name} yet.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const isOpen = entry.timeOut === null;
                    const canSignOff =
                      isOpen && (isDo || entry.officerId === currentUserId);

                    return (
                      <tr key={entry.id}>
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
                              action={signOutOfSpecificPost}
                              className="inline-flex items-center justify-end gap-1.5"
                            >
                              <input
                                type="hidden"
                                name="entryId"
                                value={entry.id}
                              />
                              <input
                                type="hidden"
                                name="postId"
                                value={post.id}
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
                            <span className="badge badge-success badge-sm">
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
