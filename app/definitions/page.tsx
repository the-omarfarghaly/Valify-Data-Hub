import Link from "next/link";
import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth/guard";
import { PulseHeader } from "@/components/pulse/PulseHeader";
import { CLIENTS_DEFINITIONS } from "@/lib/clients/definitions";
import s from "@/components/pulse/pulse.module.css";
import c from "@/components/clients/clients.module.css";

export const metadata: Metadata = {
  title: "Definitions: Product Pulse",
};
// Checked per request: who is signed in decides whether the page shows.
export const dynamic = "force-dynamic";

/** What each number means. Clients Portfolio for now; Journey keeps its own page (linked). */
export default async function DefinitionsPage() {
  await requireAccess("/definitions");
  return (
    <div className={s.page}>
      <PulseHeader current="definitions" title="Definitions" lead="What each number on Product Pulse means." art={false} />
      <main className={c.main}>
        <section aria-labelledby="def-clients" className={c.listBlock}>
          <h2 id="def-clients" className={c.h2}>
            Clients Portfolio
          </h2>
          {CLIENTS_DEFINITIONS.map((g) => (
            <div key={g.title} className={c.listBlock}>
              <h3 className={c.h3}>{g.title}</h3>
              <dl className={c.definitions}>
                {g.items.map((i) => (
                  <div key={i.term}>
                    <dt>{i.term}</dt>
                    <dd>{i.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
        <p className={c.quiet}>
          Journey definitions are on{" "}
          <Link className={`pp-focus ${c.textLink}`} href="/journey/how-we-count">
            How we count
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
