"use client";

import { useActionState, useState } from "react";
import { submitOfficerLeave, type LeaveActionResult } from "@/app/actions/leaves";
import { useNotification } from "@/app/components/NotificationContext";

const LEAVE_TYPES = [
  "vacation",
  "local_leave",
  "occasional_leave",
  "sick_in_quarters",
  "study_leave",
  "permission",
  "on_duty",
  "off_duty",
  "maternity",
  "paternity",
  "compassionate_leave",
  "on_suspension",
  "deserter",
] as const;

function formatLabel(val: string) {
  return val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function LeaveRequestForm({
  canSelectAnyOfficer,
  currentUserId,
  officers,
}: {
  canSelectAnyOfficer: boolean;
  currentUserId: number;
  officers: {
    id: number;
    name: string;
    servicenumber: number;
    annualDaysUsed: number;
  }[];
}) {
  const { showNotification } = useNotification();
  const [formKey, setFormKey] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [, action, isPending] = useActionState<LeaveActionResult, FormData>(
    async (prevState, formData) => {
      const result = await submitOfficerLeave(prevState, formData);
      if (result) {
        showNotification(result.message, result.success ? "success" : "error");
        if (result.success) {
          setStartDate("");
          setEndDate("");
          setFormKey((k) => k + 1);
        }
      }
      return result;
    },
    null
  );

  let previewDays = 0;
  if (startDate && endDate) {
    const s = startDate.split("-").map(Number);
    const e = endDate.split("-").map(Number);
    const diff = Math.round(
      (Date.UTC(e[0], e[1] - 1, e[2]) - Date.UTC(s[0], s[1] - 1, s[2])) /
        (1000 * 60 * 60 * 24)
    );
    if (diff >= 0) previewDays = diff + 1;
  }

  return (
    <form
      key={formKey}
      action={action}
      className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
    >
      {canSelectAnyOfficer ? (
        <select
          name="officerId"
          required
          defaultValue={String(currentUserId)}
          className="select select-bordered select-sm md:col-span-2"
        >
          {officers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} ({o.servicenumber}) — {Math.max(0, 30 - o.annualDaysUsed)}/30d left
            </option>
          ))}
        </select>
      ) : (
        <input type="hidden" name="officerId" value={currentUserId} />
      )}

      <select
        name="leaveType"
        defaultValue="vacation"
        className="select select-bordered select-sm"
      >
        {LEAVE_TYPES.map((t) => (
          <option key={t} value={t}>
            {formatLabel(t)}
          </option>
        ))}
      </select>

      <div className="text-xs font-mono opacity-80">
        Duration: <strong>{previewDays} day(s)</strong>
      </div>

      <div>
        <label className="text-xs opacity-70 block mb-1">Start Date *</label>
        <input
          type="date"
          name="startDate"
          required
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="input input-bordered input-sm w-full"
        />
      </div>

      <div>
        <label className="text-xs opacity-70 block mb-1">End Date *</label>
        <input
          type="date"
          name="endDate"
          required
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="input input-bordered input-sm w-full"
        />
      </div>

      <input
        type="text"
        name="reason"
        required
        placeholder="Reason / Relief Officer / Remarks *"
        className="input input-bordered input-sm md:col-span-2"
      />

      <button type="submit" disabled={isPending} className="btn btn-primary btn-sm">
        {isPending ? "Submitting..." : "Submit Leave / Status"}
      </button>
    </form>
  );
}
