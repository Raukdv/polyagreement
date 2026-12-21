"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/types";

/** Shows a toast for every new Server Action result. */
export function useActionToast(state: ActionState, onSuccess?: () => void) {
  const lastId = useRef<number | undefined>(undefined);
  const handleSuccess = useEffectEvent(() => onSuccess?.());

  useEffect(() => {
    if (state.id === undefined || state.id === lastId.current) return;
    lastId.current = state.id;
    if (state.status === "success") {
      if (state.message) toast.success(state.message);
      handleSuccess();
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [state]);
}
