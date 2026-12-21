/**
 * Access rules for Product Pulse. Pure functions, no database and no Next.js, so they are unit tested.
 *
 * Who can get in (owner decisions, 2026-12-21):
 * - Only verified Google accounts in the valify.me Workspace can sign in.
 * - Signing in is not enough: the email must also be on the access list, or be a super admin.
 * - Access is all pages or nothing. There is no per-page access.
 *
 * Roles:
 * - super: set by the server (SUPER_ADMIN_EMAIL), never stored in the access list, so the owner can
 *   never be locked out from the Settings page.
 * - admin: sees every page, can refresh data from BigQuery, can add, pause and remove viewers.
 * - viewer: sees every page. Cannot refresh and cannot open Settings.
 */

export const ALLOWED_DOMAIN = "valify.me";

export type Role = "super" | "admin" | "viewer";
/** Roles that can be stored in the access list. The super admin comes from the server settings. */
export type StoredRole = Exclude<Role, "super">;
export type AccessStatus = "active" | "paused";

export const STORED_ROLES: readonly StoredRole[] = ["admin", "viewer"];

/** A session older than this is ended, even when it was used every day. */
export const SESSION_MAX_AGE_DAYS = 90;
/** A session not used for this long expires (Better Auth `expiresIn`, extended on use). */
export const SESSION_IDLE_DAYS = 30;

type Env = Record<string, string | undefined>;

const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

/** Lower-case and trim. Returns null when the text is not an email address. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return null;
  return email;
}

/** True only for an address whose domain is exactly valify.me (not a subdomain, not a look-alike). */
export function isValifyEmail(raw: unknown): boolean {
  const email = normalizeEmail(raw);
  return email !== null && email.endsWith(`@${ALLOWED_DOMAIN}`) && email.split("@").length === 2;
}

/** Super admin emails from SUPER_ADMIN_EMAIL (comma separated). Only valify.me addresses count. */
export function superAdmins(env: Env = process.env): string[] {
  return (env.SUPER_ADMIN_EMAIL ?? "")
    .split(",")
    .map((e) => normalizeEmail(e))
    .filter((e): e is string => e !== null && isValifyEmail(e));
}

export function isSuperAdmin(email: string, env: Env = process.env): boolean {
  const e = normalizeEmail(email);
  return e !== null && superAdmins(env).includes(e);
}

export function databaseUrl(env: Env = process.env): string | null {
  return env.DATABASE_URL || env.POSTGRES_URL || null;
}

/** The settings sign-in needs. When any is missing, sign-in is off and every page stays locked. */
export function missingAuthSettings(env: Env = process.env): string[] {
  const missing: string[] = [];
  if (!databaseUrl(env)) missing.push("DATABASE_URL");
  for (const name of ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]) {
    if (!env[name]) missing.push(name);
  }
  if (superAdmins(env).length === 0) missing.push("SUPER_ADMIN_EMAIL");
  return missing;
}

/**
 * Local checks only (the verify skill, no Google sign-in): PP_DEV_USER="email" or "email:role".
 * Ignored in production builds, like PP_FIXTURE_DIR.
 */
export function devUser(env: Env = process.env): { email: string; role: Role } | null {
  if (env.NODE_ENV === "production" || !env.PP_DEV_USER) return null;
  const [rawEmail, rawRole] = env.PP_DEV_USER.split(":");
  const email = normalizeEmail(rawEmail);
  if (!email) return null;
  const role: Role = rawRole === "viewer" || rawRole === "admin" ? rawRole : "super";
  return { email, role };
}

export function canRefresh(role: Role): boolean {
  return role === "super" || role === "admin";
}

export function canOpenSettings(role: Role): boolean {
  return role === "super" || role === "admin";
}

/**
 * Whether `actor` may add, change, pause or remove a person who has (or will have) `targetRole`.
 * Super admins manage everyone in the list. Admins manage viewers only.
 */
export function canManage(actor: Role, targetRole: StoredRole): boolean {
  if (actor === "super") return true;
  if (actor === "admin") return targetRole === "viewer";
  return false;
}

export function isStoredRole(value: unknown): value is StoredRole {
  return typeof value === "string" && (STORED_ROLES as readonly string[]).includes(value);
}

export type AddCheck = { ok: true; email: string; role: StoredRole } | { ok: false; error: string };

/** Validates the "Add person" form. */
export function checkAddPerson(actor: Role, rawEmail: unknown, rawRole: unknown, env: Env = process.env): AddCheck {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, error: "Enter a full email address, such as name@valify.me." };
  if (!isValifyEmail(email)) return { ok: false, error: "Only @valify.me addresses can have access." };
  if (isSuperAdmin(email, env)) return { ok: false, error: "This person is a super admin already." };
  if (!isStoredRole(rawRole)) return { ok: false, error: "Choose Admin or Viewer." };
  if (!canManage(actor, rawRole)) return { ok: false, error: "Only a super admin can add an admin." };
  return { ok: true, email, role: rawRole };
}

/** True when a session started more than SESSION_MAX_AGE_DAYS ago. */
export function sessionTooOld(createdAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - createdAt.getTime() > SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Where to go after sign-in. Only paths on this site: a value such as "//evil.com" or
 * "https://evil.com" would send people to another site (open redirect).
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (raw.length > 500 || /[\u0000-\u001f]/.test(raw)) return "/";
  if (raw.startsWith("/sign-in") || raw.startsWith("/api/")) return "/";
  return raw;
}
