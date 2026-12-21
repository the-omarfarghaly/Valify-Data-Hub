"use client";

import { useActionState, useEffect, useState } from "react";
import { addPerson, changeRole, decideRequest, removePerson, setPaused, signOutEverywhere, type FormState } from "@/app/settings/actions";
import { Notice } from "@/components/auth/Notice";
import a from "@/components/auth/auth.module.css";

const IDLE: FormState = { ok: true, message: "" };

function Message({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <div className={a.formMessage}>
      <Notice tone={state.ok ? "ok" : "error"} live>
        {state.message}
      </Notice>
    </div>
  );
}

/** Add person. Admins can add viewers; only a super admin can add an admin. */
export function AddPersonForm({ canAddAdmin }: { canAddAdmin: boolean }) {
  const [state, action, pending] = useActionState(addPerson, IDLE);
  return (
    <form action={action} className={a.form}>
      <label className={a.field}>
        Email
        <input
          className={a.input}
          name="email"
          type="email"
          required
          autoComplete="off"
          spellCheck={false}
          placeholder="name@valify.me"
          pattern=".+@valify\.me"
          title="A @valify.me address"
        />
      </label>
      <label className={a.field}>
        Role
        <select className={a.select} name="role" defaultValue="viewer">
          <option value="viewer">Viewer</option>
          {canAddAdmin && <option value="admin">Admin</option>}
        </select>
      </label>
      <button type="submit" className={`pp-btn ${a.primary}`} disabled={pending}>
        {pending ? "Adding" : "Add person"}
      </button>
      <Message state={state} />
    </form>
  );
}

/** Row actions for one person: role (super admin only), pause or resume, remove with confirmation. */
export function PersonActions({ email, role, paused, canChangeRole }: { email: string; role: "admin" | "viewer"; paused: boolean; canChangeRole: boolean }) {
  const [roleState, roleAction, rolePending] = useActionState(changeRole, IDLE);
  const [pauseState, pauseAction, pausePending] = useActionState(setPaused, IDLE);
  const [removeState, removeAction, removePending] = useActionState(removePerson, IDLE);
  const [confirming, setConfirming] = useState(false);
  const last = [removeState, pauseState, roleState].find((s) => s.message) ?? IDLE;

  return (
    <div className={a.actions}>
      {canChangeRole && (
        <form action={roleAction} className={a.actions}>
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="role" value={role === "admin" ? "viewer" : "admin"} />
          <button type="submit" className={`pp-btn ${a.secondary} ${a.small}`} disabled={rolePending}>
            {role === "admin" ? "Make viewer" : "Make admin"}
          </button>
        </form>
      )}
      <form action={pauseAction}>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="pause" value={paused ? "0" : "1"} />
        <button type="submit" className={`pp-btn ${a.secondary} ${a.small}`} disabled={pausePending}>
          {paused ? "Resume" : "Pause"}
        </button>
      </form>
      {confirming ? (
        <form action={removeAction} className={a.actions}>
          <input type="hidden" name="email" value={email} />
          <span>Remove {email}?</span>
          <button type="submit" className={`pp-btn ${a.danger} ${a.small}`} disabled={removePending}>
            {removePending ? "Removing" : "Yes, remove"}
          </button>
          <button type="button" className={`pp-btn ${a.secondary} ${a.small}`} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" className={`pp-btn ${a.secondary} ${a.small}`} onClick={() => setConfirming(true)} aria-label={`Remove ${email}`}>
          Remove
        </button>
      )}
      {last.message && !last.ok && <Message state={last} />}
    </div>
  );
}

export function RequestActions({ email }: { email: string }) {
  const [state, action, pending] = useActionState(decideRequest, IDLE);
  return (
    <form action={action} className={a.actions}>
      <input type="hidden" name="email" value={email} />
      <button type="submit" name="decision" value="approve" className={`pp-btn ${a.primary} ${a.small}`} disabled={pending}>
        Approve as viewer
      </button>
      <button type="submit" name="decision" value="decline" className={`pp-btn ${a.secondary} ${a.small}`} disabled={pending}>
        Decline
      </button>
      {state.message && !state.ok && <Message state={state} />}
    </form>
  );
}

export function SignOutEverywhereButton() {
  const [state, action, pending] = useActionState(signOutEverywhere, IDLE);
  const done = state.ok && state.message !== "";
  useEffect(() => {
    if (done) window.location.assign("/sign-in");
  }, [done]);
  return (
    <form action={action} className={a.row}>
      <button type="submit" className={`pp-btn ${a.secondary}`} disabled={pending}>
        {pending ? "Signing out" : "Sign out on every device"}
      </button>
      {!state.ok && <Message state={state} />}
    </form>
  );
}
