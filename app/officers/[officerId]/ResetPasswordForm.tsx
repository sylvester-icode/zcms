"use client";

import { useActionState, useState } from "react";
import {
  resetOfficerPassword,
  type ResetPasswordResult,
} from "@/app/actions/officers";
import { useNotification } from "@/app/components/NotificationContext";

export function ResetPasswordForm({ officerId }: { officerId: number }) {
  const { showNotification } = useNotification();
  const [formKey, setFormKey] = useState(0);

  const [, action, isPending] = useActionState<ResetPasswordResult, FormData>(
    async (prevState, formData) => {
      const result = await resetOfficerPassword(prevState, formData);
      if (result) {
        showNotification(result.message, result.success ? "success" : "error");
        if (result.success) {
          setFormKey((k) => k + 1);
        }
      }
      return result;
    },
    null
  );

  return (
    <form
      key={formKey}
      action={action}
      className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
    >
      <input type="hidden" name="officerId" value={officerId} />

      <div>
        <label className="text-xs opacity-70 block mb-1">
          New Temporary Password *
        </label>
        <input
          type="password"
          name="newPassword"
          required
          minLength={8}
          placeholder="Min. 8 characters"
          className="input input-bordered input-sm w-full"
        />
      </div>

      <div>
        <label className="text-xs opacity-70 block mb-1">
          Confirm Password *
        </label>
        <input
          type="password"
          name="confirmPassword"
          required
          minLength={8}
          placeholder="Re-enter password"
          className="input input-bordered input-sm w-full"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="btn btn-warning btn-sm"
      >
        {isPending ? "Resetting..." : "Reset Password"}
      </button>
    </form>
  );
}
