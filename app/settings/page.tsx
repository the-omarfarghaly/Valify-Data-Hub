import type { Metadata } from "next";
import { Notice } from "@/components/auth/Notice";
import { ROLE_LABEL } from "@/components/auth/UserMenu";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { AddPersonForm, PersonActions, RequestActions, SignOutEverywhereButton } from "@/components/settings/SettingsForms";
import { requireAdmin } from "@/lib/auth/guard";
import { canManage, superAdmins } from "@/lib/auth/rules";
import { lastSignIn, listAccess, listAudit, listRequests, type AuditEvent } from "@/lib/auth/store";
import { formatCairoDateTime } from "@/lib/dates";
import s from "@/components/pulse/pulse.module.css";
import a from "@/components/auth/auth.module.css";

export const metadata: Metadata = { title: "Settings: Product Pulse" };
export const dynamic = "force-dynamic";

const ACTION_LABEL: Record<string, string> = {
  sign_in: "Signed in",
  sign_in_refused: "Sign-in refused",
  access_added: "Added",
  role_changed: "Role changed",
  access_paused: "Paused",
  access_resumed: "Resumed",
  access_removed: "Removed",
  request_sent: "Asked for access",
  request_approved: "Approved request",
  request_declined: "Declined request",
  signed_out_everywhere: "Signed out on every device",
};

function when(d: Date | null): string {
  return d ? formatCairoDateTime(new Date(d).toISOString()) : "Never";
}

export default async function SettingsPage() {
  const me = await requireAdmin("/settings");
  const isSuper = me.role === "super";
  const [people, requests, events, supers] = await Promise.all([
    listAccess(),
    listRequests(),
    listAudit(100),
    Promise.all(superAdmins().map(async (email) => ({ email, lastSignIn: await lastSignIn(email) }))),
  ]);

  return (
    <div className={s.page}>
      <PulseHeader
        current="settings"
        title="Settings"
        lead="Who can open Product Pulse. Only @valify.me Google accounts on this list can sign in."
        art={false}
      />
      <main className={a.main}>
        <section className={a.section} aria-labelledby="add-h">
          <h2 id="add-h" className={a.h2}>
            Add a person
          </h2>
          <div className={a.panel}>
            <AddPersonForm canAddAdmin={isSuper} />
          </div>
          <p className={a.fine}>
            Viewers see every page. Admins also refresh data from BigQuery and manage viewers.{" "}
            {isSuper ? "Only super admins add or change admins." : "Only a super admin can add or change admins."}
          </p>
        </section>

        <section className={a.section} aria-labelledby="req-h">
          <h2 id="req-h" className={a.h2}>
            Access requests ({requests.length})
          </h2>
          {requests.length === 0 ? (
            <div className={a.tableWrap}>
              <p className={a.empty}>No requests waiting. People who sign in without access can ask for it, and their request shows here.</p>
            </div>
          ) : (
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th scope="col">Person</th>
                    <th scope="col">Asked</th>
                    <th scope="col">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.email}>
                      <td>
                        <div className={a.strong}>{r.email}</div>
                        {r.name && <div className={a.muted}>{r.name}</div>}
                      </td>
                      <td className={a.muted}>{when(r.requestedAt)}</td>
                      <td>
                        <RequestActions email={r.email} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={a.section} aria-labelledby="people-h">
          <h2 id="people-h" className={a.h2}>
            People with access ({supers.length + people.filter((p) => p.status === "active").length})
          </h2>
          <div className={a.tableWrap}>
            <table className={a.table}>
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Last sign-in</th>
                  <th scope="col">Added</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {supers.map((p) => (
                  <tr key={p.email}>
                    <td className={a.strong}>{p.email}</td>
                    <td>
                      <span className={a.pill}>{ROLE_LABEL.super}</span>
                    </td>
                    <td>Active</td>
                    <td className={a.muted}>{when(p.lastSignIn)}</td>
                    <td className={a.muted}>Server setting</td>
                    <td className={a.muted}>Set in Vercel (SUPER_ADMIN_EMAIL)</td>
                  </tr>
                ))}
                {people.map((p) => {
                  const manageable = canManage(me.role, p.role) && p.email !== me.email;
                  return (
                    <tr key={p.email}>
                      <td className={a.strong}>{p.email}</td>
                      <td>
                        <span className={a.pill}>{ROLE_LABEL[p.role]}</span>
                      </td>
                      <td>{p.status === "paused" ? <span className={`${a.pill} ${a.statusPaused}`}>Paused</span> : "Active"}</td>
                      <td className={a.muted}>{when(p.lastSignIn)}</td>
                      <td className={a.muted}>
                        {when(p.addedAt)}
                        <br />
                        by {p.addedBy}
                      </td>
                      <td>
                        {manageable ? (
                          <PersonActions email={p.email} role={p.role} paused={p.status === "paused"} canChangeRole={isSuper} />
                        ) : (
                          <span className={a.muted}>{p.email === me.email ? "You" : "Super admin only"}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className={a.fine}>Pausing or removing someone signs them out at once. Their next click shows the sign-in page.</p>
        </section>

        <section className={a.section} aria-labelledby="log-h">
          <h2 id="log-h" className={a.h2}>
            Activity (last 100)
          </h2>
          <ActivityTable events={events} />
        </section>

        <section className={a.section} aria-labelledby="me-h">
          <h2 id="me-h" className={a.h2}>
            Your sessions
          </h2>
          <Notice>Lost a laptop or signed in on a shared computer? This ends your sessions on every device, including this one.</Notice>
          <SignOutEverywhereButton />
        </section>
      </main>
    </div>
  );
}

function ActivityTable({ events }: { events: AuditEvent[] }) {
  if (events.length === 0) {
    return (
      <div className={a.tableWrap}>
        <p className={a.empty}>Nothing yet. Sign-ins and access changes show here.</p>
      </div>
    );
  }
  return (
    <div className={a.tableWrap}>
      <table className={a.table}>
        <thead>
          <tr>
            <th scope="col">When (Cairo)</th>
            <th scope="col">Who</th>
            <th scope="col">What</th>
            <th scope="col">Person</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id}>
              <td className={a.muted}>{when(e.at)}</td>
              <td>{e.actor}</td>
              <td>{ACTION_LABEL[e.action] ?? e.action}</td>
              <td>{e.target && e.target !== e.actor ? e.target : ""}</td>
              <td className={a.muted}>{e.detail ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
