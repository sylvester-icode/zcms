"use client";

import { useActionState, useEffect } from "react";
import { admitInmate, type ActionResult } from "@/app/actions/inmates";
import { useNotification } from "@/app/components/NotificationContext";

export function AdmitFormWrapper({ children }: { children: React.ReactNode }) {
  const { showNotification } = useNotification();
  const [state, formAction] = useActionState<ActionResult, FormData>(
    admitInmate,
    null
  );

  useEffect(() => {
    if (state && !state.success) {
      showNotification(state.message, "error");
    }
  }, [state, showNotification]);

  return (
    <form
      action={formAction}
      className="card bg-base-100 shadow border border-base-200"
    >
      {children}
    </form>
  );
}
