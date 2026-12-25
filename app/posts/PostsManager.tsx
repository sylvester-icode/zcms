"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  MapPinPlus,
  Building2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import {
  createPost,
  togglePostStatus,
  deletePost,
  type PostActionState,
} from "../actions/posts";

export type DutyPostItem = {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
};

export default function PostsManager({
  facilityName,
  dutyPosts,
}: {
  facilityName: string;
  dutyPosts: DutyPostItem[];
}) {
  const initialState: PostActionState = {};
  const [state, formAction, isPending] = useActionState(
    createPost,
    initialState
  );

  return (
    <div className="space-y-6">
      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="card-title text-lg flex items-center gap-2">
              <MapPinPlus className="w-5 h-5 text-primary" />
              Add Duty Post
            </h2>
            <span className="badge badge-primary badge-outline gap-1.5 py-3">
              <Building2 className="w-3.5 h-3.5" />
              {facilityName}
            </span>
          </div>

          {state?.error && (
            <div role="alert" className="alert alert-error text-sm py-2 mt-2">
              <AlertCircle className="w-4 h-4" />
              <span>{state.error}</span>
            </div>
          )}

          {state?.success && (
            <div role="alert" className="alert alert-success text-sm py-2 mt-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{state.success}</span>
            </div>
          )}

          <form
            action={formAction}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mt-2"
          >
            <div className="form-control">
              <label htmlFor="name" className="label">
                <span className="label-text font-medium">Post Name *</span>
              </label>
              <input
                id="name"
                type="text"
                name="name"
                placeholder="e.g. Main Gate, Watchtower A"
                required
                className="input input-bordered w-full"
              />
            </div>

            <div className="form-control">
              <label htmlFor="description" className="label">
                <span className="label-text font-medium">
                  Description / Notes
                </span>
              </label>
              <input
                id="description"
                type="text"
                name="description"
                placeholder="Optional post details"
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
                  Saving...
                </>
              ) : (
                "Create Post"
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            {facilityName} Duty Posts ({dutyPosts.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Post Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {dutyPosts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-center py-8 text-base-content/60"
                    >
                      No duty posts configured for {facilityName} yet.
                    </td>
                  </tr>
                ) : (
                  dutyPosts.map((post) => (
                    <tr key={post.id}>
                      <td className="font-semibold">{post.name}</td>
                      <td className="text-sm text-base-content/70">
                        {post.description || "—"}
                      </td>
                      <td>
                        {post.isActive ? (
                          <span className="badge badge-success badge-sm">
                            Active
                          </span>
                        ) : (
                          <span className="badge badge-ghost badge-sm">
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/posts/${post.id}/login-book`}
                            className="btn btn-xs btn-primary gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Login Book
                          </Link>

                          <form action={togglePostStatus}>
                            <input
                              type="hidden"
                              name="postId"
                              value={post.id}
                            />
                            <input
                              type="hidden"
                              name="isActive"
                              value={String(!post.isActive)}
                            />
                            <button
                              type="submit"
                              className="btn btn-xs btn-outline"
                            >
                              {post.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </form>

                          <form action={deletePost}>
                            <input
                              type="hidden"
                              name="postId"
                              value={post.id}
                            />
                            <button
                              type="submit"
                              title="Delete unused post"
                              className="btn btn-ghost btn-xs text-error"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
