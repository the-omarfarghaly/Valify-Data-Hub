"use client";

import { useState } from "react";
import a from "./auth.module.css";

/** Ends this browser's session, then opens the sign-in page. */
export function SignOutButton({ label = "Sign out", className }: { label?: string; className?: string }) {
  const [pending, setPending] = useState(false);
  const signOut = async () => {
    setPending(true);
    await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => null);
    window.location.assign("/sign-in");
  };
  return (
    <button type="button" className={`pp-btn ${className ?? a.headerLink}`} onClick={signOut} disabled={pending}>
      {pending ? "Signing out" : label}
    </button>
  );
}
