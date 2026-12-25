"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  adjustInmateEpd,
  updateInmateStatus,
  updateInmatePhoto,
  type ActionResult,
} from "@/app/actions/inmates";
import { useNotification } from "@/app/components/NotificationContext";
import { InmatePhotoUploader } from "@/app/components/InmatePhotoUploader";


const CATEGORIES = [
  "remand",
  "h_e_p",
  "convict",
  "juvenile",
  "juvenile_remand",
  "life",
  "condemned",
] as const;

const STATUSES = ["active", "released", "transferred"] as const;

function formatLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AdjustEpdForm({ inmateId }: { inmateId: number }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { showNotification } = useNotification();
  const [state, action, isPending] = useActionState<ActionResult, FormData>(
    adjustInmateEpd,
    null
  );

  useEffect(() => {
    if (!state) return;
    showNotification(state.message, state.success ? "success" : "error");
    if (state.success) formRef.current?.reset();
  }, [state, showNotification]);

  return (
    <form
      ref={formRef}
      action={action}
      className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end bg-base-200/60 p-3 rounded-lg"
    >
      <input type="hidden" name="inmateId" value={inmateId} />

      <select
        name="reason"
        required
        defaultValue="forfeited_remission"
        className="select select-bordered select-xs"
      >
        <option value="forfeited_remission">Forfeited Remission (+Days)</option>
        <option value="remand_deduction">Remand Deduction (-Days)</option>
        <option value="remission_restored">Remission Restored (-Days)</option>
        <option value="subsequent_sentence">Subsequent Sentence (+Days)</option>
        <option value="manual_correction">Manual Correction</option>
      </select>

      <input
        type="number"
        name="daysAdjusted"
        placeholder="Days (+14 or -30)"
        className="input input-bordered input-xs"
      />

      <input
        type="date"
        name="newEpd"
        title="Override New EPD directly (Optional)"
        className="input input-bordered input-xs"
      />

      <input
        type="text"
        name="remarks"
        required
        placeholder="Order / Warrant Ref & Reason *"
        className="input input-bordered input-xs"
      />

      <button
        type="submit"
        disabled={isPending}
        className="btn btn-warning btn-xs"
      >
        {isPending ? "Saving..." : "Update & Log EPD"}
      </button>
    </form>
  );
}

export function UpdateStatusForm({
  inmateId,
  currentCategory,
  currentStatus,
  currentReleaseDate,
}: {
  inmateId: number;
  currentCategory: string;
  currentStatus: string;
  currentReleaseDate: string | null;
}) {
  const { showNotification } = useNotification();
  const [state, action, isPending] = useActionState<ActionResult, FormData>(
    updateInmateStatus,
    null
  );

  useEffect(() => {
    if (!state) return;
    showNotification(state.message, state.success ? "success" : "error");
  }, [state, showNotification]);

  return (
    <form action={action} className="flex flex-wrap gap-3 items-end">
      <input type="hidden" name="inmateId" value={inmateId} />
      <select
        name="category"
        defaultValue={currentCategory}
        className="select select-bordered select-sm"
      >
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {formatLabel(c)}
          </option>
        ))}
      </select>
      <select
        name="status"
        defaultValue={currentStatus}
        className="select select-bordered select-sm"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {formatLabel(s)}
          </option>
        ))}
      </select>
      <input
        type="date"
        name="releaseDate"
        defaultValue={currentReleaseDate ?? ""}
        className="input input-bordered input-sm"
      />
      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary btn-sm"
      >
        {isPending ? "Saving..." : "Save Status"}
      </button>
    </form>
  );
}

export function UpdateInmatePhotoForm({
  inmateId,
  currentImageUrl,
}: {
  inmateId: number;
  currentImageUrl: string | null;
}) {
  const { showNotification } = useNotification();
  const [state, action, isPending] = useActionState<ActionResult, FormData>(
    updateInmatePhoto,
    null
  );

  useEffect(() => {
    if (!state) return;
    showNotification(state.message, state.success ? "success" : "error");
  }, [state, showNotification]);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="inmateId" value={inmateId} />
      <InmatePhotoUploader
        initialUrl={currentImageUrl}
        label="Update Identification Mugshot"
      />
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary btn-xs"
        >
          {isPending ? "Saving Photo..." : "Save Photo to Record"}
        </button>
      </div>
    </form>
  );
}
