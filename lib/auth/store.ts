import "server-only";
import { getPool } from "@/lib/db";
import type { AccessStatus, StoredRole } from "./rules";

/** Access list, requests and activity log in Postgres. Every query is parameterized. */

export interface AccessEntry {
  email: string;
  role: StoredRole;
  status: AccessStatus;
  addedBy: string;
  addedAt: Date;
  updatedBy: string;
  updatedAt: Date;
  lastSignIn: Date | null;
}

export interface AccessRequest {
  email: string;
  name: string | null;
  requestedAt: Date;
  status: "pending" | "declined";
}

export interface AuditEvent {
  id: string;
  at: Date;
  actor: string;
  action: string;
  target: string | null;
  detail: string | null;
}

export type AuditAction =
  | "sign_in"
  | "sign_in_refused"
  | "access_added"
  | "role_changed"
  | "access_paused"
  | "access_resumed"
  | "access_removed"
  | "request_sent"
  | "request_approved"
  | "request_declined"
  | "signed_out_everywhere";

export async function audit(actor: string, action: AuditAction, target: string | null = null, detail: string | null = null): Promise<void> {
  try {
    await getPool().query("INSERT INTO pp_audit (actor, action, target, detail) VALUES ($1, $2, $3, $4)", [actor, action, target, detail]);
  } catch (err) {
    // The log must never block a sign-in or a page, but a failure should be visible in Vercel logs.
    console.error("Activity log write failed:", err instanceof Error ? err.message : err);
  }
}

export async function emailOfUser(userId: string): Promise<string | null> {
  const { rows } = await getPool().query<{ email: string }>('SELECT email FROM "user" WHERE id = $1', [userId]);
  return rows[0]?.email?.toLowerCase() ?? null;
}

export async function getAccess(email: string): Promise<{ role: StoredRole; status: AccessStatus } | null> {
  const { rows } = await getPool().query<{ role: StoredRole; status: AccessStatus }>("SELECT role, status FROM pp_access WHERE email = $1", [email]);
  return rows[0] ?? null;
}

export async function listAccess(): Promise<AccessEntry[]> {
  const { rows } = await getPool().query(
    `SELECT a.email, a.role, a.status, a.added_by, a.added_at, a.updated_by, a.updated_at,
            (SELECT max(s."createdAt") FROM session s JOIN "user" u ON u.id = s."userId" WHERE lower(u.email) = a.email) AS last_sign_in
       FROM pp_access a
      ORDER BY a.role, a.email`,
  );
  return rows.map((r) => ({
    email: r.email,
    role: r.role,
    status: r.status,
    addedBy: r.added_by,
    addedAt: r.added_at,
    updatedBy: r.updated_by,
    updatedAt: r.updated_at,
    lastSignIn: r.last_sign_in,
  }));
}

/** Last sign-in for emails outside the list (the super admins). */
export async function lastSignIn(email: string): Promise<Date | null> {
  const { rows } = await getPool().query<{ at: Date | null }>(
    'SELECT max(s."createdAt") AS at FROM session s JOIN "user" u ON u.id = s."userId" WHERE lower(u.email) = $1',
    [email],
  );
  return rows[0]?.at ?? null;
}

/** Adds a person. Returns false when the email is already on the list. */
export async function addAccess(email: string, role: StoredRole, by: string): Promise<boolean> {
  const res = await getPool().query(
    "INSERT INTO pp_access (email, role, added_by, updated_by) VALUES ($1, $2, $3, $3) ON CONFLICT (email) DO NOTHING",
    [email, role, by],
  );
  if (res.rowCount) await getPool().query("DELETE FROM pp_access_request WHERE email = $1", [email]);
  return (res.rowCount ?? 0) > 0;
}

export async function updateAccess(email: string, change: { role?: StoredRole; status?: AccessStatus }, by: string): Promise<void> {
  await getPool().query(
    `UPDATE pp_access SET role = COALESCE($2, role), status = COALESCE($3, status), updated_by = $4, updated_at = now() WHERE email = $1`,
    [email, change.role ?? null, change.status ?? null, by],
  );
}

export async function removeAccess(email: string): Promise<void> {
  await getPool().query("DELETE FROM pp_access WHERE email = $1", [email]);
}

/** Ends every session of this person, so a removal or pause takes effect on their next click. */
export async function endSessions(email: string): Promise<void> {
  await getPool().query('DELETE FROM session WHERE "userId" IN (SELECT id FROM "user" WHERE lower(email) = $1)', [email]);
}

export async function listRequests(): Promise<AccessRequest[]> {
  const { rows } = await getPool().query("SELECT email, name, requested_at, status FROM pp_access_request WHERE status = 'pending' ORDER BY requested_at");
  return rows.map((r) => ({ email: r.email, name: r.name, requestedAt: r.requested_at, status: r.status }));
}

export async function getRequest(email: string): Promise<AccessRequest | null> {
  const { rows } = await getPool().query("SELECT email, name, requested_at, status FROM pp_access_request WHERE email = $1", [email]);
  const r = rows[0];
  return r ? { email: r.email, name: r.name, requestedAt: r.requested_at, status: r.status } : null;
}

/** Records a request. Returns false when this person already has one (pending or declined). */
export async function createRequest(email: string, name: string | null): Promise<boolean> {
  const res = await getPool().query("INSERT INTO pp_access_request (email, name) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING", [
    email,
    name?.slice(0, 120) ?? null,
  ]);
  return (res.rowCount ?? 0) > 0;
}

export async function declineRequest(email: string, by: string): Promise<void> {
  await getPool().query("UPDATE pp_access_request SET status = 'declined', decided_by = $2, decided_at = now() WHERE email = $1", [email, by]);
}

export async function listAudit(limit = 100): Promise<AuditEvent[]> {
  const { rows } = await getPool().query("SELECT id, at, actor, action, target, detail FROM pp_audit ORDER BY at DESC LIMIT $1", [limit]);
  return rows.map((r) => ({ id: String(r.id), at: r.at, actor: r.actor, action: r.action, target: r.target, detail: r.detail }));
}
