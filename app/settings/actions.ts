"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin, NotAllowedError, type Allowed } from "@/lib/auth/guard";
import { canManage, checkAddPerson, isStoredRole, normalizeEmail, type StoredRole } from "@/lib/auth/rules";
import {
  addAccess,
  audit,
  declineRequest,
  endSessions,
  getAccess,
  getRequest,
  removeAccess,
  updateAccess,
} from "@/lib/auth/store";

/**
 * Settings changes. Every action checks the caller again on the server: hiding a button is not
 * protection, because a server action can be called directly.
 */

export interface FormState {
  ok: boolean;
  message: string;
}

const DENIED: FormState = { ok: false, message: "You cannot make this change." };

async function run(fn: (actor: Allowed) => Promise<FormState>): Promise<FormState> {
  try {
    const actor = await assertAdmin();
    const result = await fn(actor);
    revalidatePath("/settings");
    return result;
  } catch (err) {
    if (err instanceof NotAllowedError) return DENIED;
    console.error("Settings change failed:", err instanceof Error ? err.message : err);
    return { ok: false, message: "The change did not save. Try again." };
  }
}

/** The person being changed must be on the list, and the actor must be allowed to manage their role. */
async function target(actor: Allowed, rawEmail: unknown): Promise<{ email: string; role: StoredRole } | null> {
  const email = normalizeEmail(rawEmail);
  if (!email || email === actor.email) return null;
  const current = await getAccess(email);
  if (!current || !canManage(actor.role, current.role)) return null;
  return { email, role: current.role };
}

export async function addPerson(_prev: FormState, form: FormData): Promise<FormState> {
  return run(async (actor) => {
    const check = checkAddPerson(actor.role, form.get("email"), form.get("role"));
    if (!check.ok) return { ok: false, message: check.error };
    const added = await addAccess(check.email, check.role, actor.email);
    if (!added) return { ok: false, message: `${check.email} is already on the list.` };
    await audit(actor.email, "access_added", check.email, check.role);
    return { ok: true, message: `${check.email} can now sign in as ${check.role === "admin" ? "an admin" : "a viewer"}.` };
  });
}

export async function changeRole(_prev: FormState, form: FormData): Promise<FormState> {
  return run(async (actor) => {
    const t = await target(actor, form.get("email"));
    const role = form.get("role");
    if (!t || !isStoredRole(role) || !canManage(actor.role, role)) return DENIED;
    if (role === t.role) return { ok: true, message: "No change." };
    await updateAccess(t.email, { role }, actor.email);
    await audit(actor.email, "role_changed", t.email, `${t.role} to ${role}`);
    return { ok: true, message: `${t.email} is now ${role === "admin" ? "an admin" : "a viewer"}.` };
  });
}

export async function setPaused(_prev: FormState, form: FormData): Promise<FormState> {
  return run(async (actor) => {
    const t = await target(actor, form.get("email"));
    if (!t) return DENIED;
    const pause = form.get("pause") === "1";
    await updateAccess(t.email, { status: pause ? "paused" : "active" }, actor.email);
    if (pause) await endSessions(t.email);
    await audit(actor.email, pause ? "access_paused" : "access_resumed", t.email);
    return { ok: true, message: pause ? `${t.email} is paused and was signed out.` : `${t.email} has access again.` };
  });
}

export async function removePerson(_prev: FormState, form: FormData): Promise<FormState> {
  return run(async (actor) => {
    const t = await target(actor, form.get("email"));
    if (!t) return DENIED;
    await removeAccess(t.email);
    await endSessions(t.email);
    await audit(actor.email, "access_removed", t.email, t.role);
    return { ok: true, message: `${t.email} was removed and signed out.` };
  });
}

/** Approving adds the person as a viewer. A super admin can make them an admin afterwards. */
export async function decideRequest(_prev: FormState, form: FormData): Promise<FormState> {
  return run(async (actor) => {
    const email = normalizeEmail(form.get("email"));
    const approve = form.get("decision") === "approve";
    if (!email || !canManage(actor.role, "viewer")) return DENIED;
    const request = await getRequest(email);
    if (!request || request.status !== "pending") return { ok: false, message: "This request was already handled." };
    if (approve) {
      const check = checkAddPerson(actor.role, email, "viewer");
      if (!check.ok) return { ok: false, message: check.error };
      await addAccess(email, "viewer", actor.email);
      await audit(actor.email, "request_approved", email);
      return { ok: true, message: `${email} can now sign in as a viewer.` };
    }
    await declineRequest(email, actor.email);
    await audit(actor.email, "request_declined", email);
    return { ok: true, message: `Request from ${email} declined.` };
  });
}

/** Ends every session of the signed-in person, on all devices. */
export async function signOutEverywhere(): Promise<FormState> {
  return run(async (actor) => {
    await endSessions(actor.email);
    await audit(actor.email, "signed_out_everywhere", actor.email);
    return { ok: true, message: "Signed out on every device." };
  });
}
