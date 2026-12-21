import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { canOpenSettings, canRefresh, devUser, isSuperAdmin, isValifyEmail, normalizeEmail, sessionTooOld, type Role } from "./rules";
import { getAccess } from "./store";

/**
 * Who is asking, checked on the server for every page, server action and route that shows data.
 * Middleware only redirects early; it is never the only check (Next.js middleware bypasses:
 * CVE-2025-29927, CVE-2026-44575).
 */
export type Identity =
  | { state: "signed-out" }
  | { state: "no-access"; email: string; name: string | null; userId: string; paused: boolean }
  | { state: "ok"; email: string; name: string | null; userId: string; role: Role };

/** Read once per request (React `cache`), from the database every time: no cookie cache. */
export const getIdentity = cache(async (): Promise<Identity> => {
  const dev = devUser();
  if (dev) return { state: "ok", email: dev.email, name: "Local check", userId: "dev", role: dev.role };

  const auth = getAuth();
  if (!auth) return { state: "signed-out" };

  const h = await headers();
  const result = await auth.api.getSession({ headers: h });
  if (!result) return { state: "signed-out" };

  const email = normalizeEmail(result.user.email);
  if (!email || !isValifyEmail(email) || !result.user.emailVerified) {
    await auth.api.revokeSession({ headers: h, body: { token: result.session.token } }).catch(() => {});
    return { state: "signed-out" };
  }
  if (sessionTooOld(new Date(result.session.createdAt))) {
    await auth.api.revokeSession({ headers: h, body: { token: result.session.token } }).catch(() => {});
    return { state: "signed-out" };
  }

  const base = { email, name: result.user.name || null, userId: result.user.id };
  if (isSuperAdmin(email)) return { ...base, state: "ok", role: "super" };
  const access = await getAccess(email);
  if (access?.status === "active") return { ...base, state: "ok", role: access.role };
  return { ...base, state: "no-access", paused: access?.status === "paused" };
});

export type Allowed = Extract<Identity, { state: "ok" }>;

/** For pages: sends people who are signed out to sign-in, and people without access to /no-access. */
export async function requireAccess(nextPath = "/"): Promise<Allowed> {
  const id = await getIdentity();
  if (id.state === "signed-out") redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  if (id.state === "no-access") redirect("/no-access");
  return id;
}

/** For the Settings page: admins and super admins only. Viewers are sent to the home page. */
export async function requireAdmin(nextPath = "/settings"): Promise<Allowed> {
  const id = await requireAccess(nextPath);
  if (!canOpenSettings(id.role)) redirect("/");
  return id;
}

export class NotAllowedError extends Error {
  constructor() {
    super("Not allowed");
    this.name = "NotAllowedError";
  }
}

/** For server actions, which anyone can call with a crafted request: throws instead of redirecting. */
export async function assertAccess(): Promise<Allowed> {
  const id = await getIdentity();
  if (id.state !== "ok") throw new NotAllowedError();
  return id;
}

export async function assertRefresh(): Promise<Allowed> {
  const id = await assertAccess();
  if (!canRefresh(id.role)) throw new NotAllowedError();
  return id;
}

export async function assertAdmin(): Promise<Allowed> {
  const id = await assertAccess();
  if (!canOpenSettings(id.role)) throw new NotAllowedError();
  return id;
}
