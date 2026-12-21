"use client";

import { useActionState } from "react";
import { requestAccess, type RequestState } from "@/app/no-access/actions";
import { Notice } from "./Notice";
import a from "./auth.module.css";

export function RequestAccessButton() {
  const [state, action, pending] = useActionState<RequestState>(requestAccess, { status: "idle" });
  if (state.status === "sent" || state.status === "already") {
    return (
      <Notice tone="ok" live>
        Request sent. An admin will review it. You can close this page; sign in again once you hear back.
      </Notice>
    );
  }
  return (
    <form action={action} className={a.row}>
      <button type="submit" className={`pp-btn ${a.primary}`} disabled={pending}>
        {pending ? "Sending request" : "Request access"}
      </button>
      {state.status === "error" && <Notice tone="error">The request did not go through. Try again in a minute.</Notice>}
    </form>
  );
}
