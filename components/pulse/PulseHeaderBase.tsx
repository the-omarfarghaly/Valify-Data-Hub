import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";
import s from "./pulse.module.css";

/** Product Pulse pages, in nav order. Add a page here when it is built. */
const PAGES = [
  { id: "pulse", label: "Pulse", ready: false },
  { id: "service-performance", label: "Service health", ready: true },
  { id: "failures", label: "Failures", ready: true },
  { id: "journey", label: "Journey", ready: true },
  { id: "clients", label: "Clients", ready: true },
  { id: "definitions", label: "Definitions", ready: true },
] as const;

export interface PulseHeaderProps {
  /** The page being shown. "settings" is not in the page nav; it is reached from the user menu. */
  current: (typeof PAGES)[number]["id"] | "settings";
  title: ReactNode;
  /** One line under the title. Leave out for pages without a lead. */
  lead?: string;
  /** Line under the lead, such as when the data was updated. */
  meta?: ReactNode;
  /** Shown on the right of the title block (wraps under it on narrow screens). */
  aside?: ReactNode;
  /** The decorative header artwork. Default true. */
  art?: boolean;
  /** A line above the title, such as a back link. */
  above?: ReactNode;
  /** Shown beside the title, such as small labels. */
  titleAddon?: ReactNode;
  /** Signed-in person and Sign out, added by `PulseHeader` (server). Client pages leave it out. */
  userMenu?: ReactNode;
}

/** The header frame without the user menu, safe for client components such as error pages. */
export function PulseHeaderBase({ current, title, lead, meta, aside, art = true, above, titleAddon, userMenu }: PulseHeaderProps) {
  return (
    <header className={s.header}>
      {art && <HeaderArt />}
      <div className={s.headerInner}>
        <div className={s.topRow}>
          <nav aria-label="Product Pulse pages" className={s.nav}>
            <span className={s.brand}>
              <svg role="img" aria-label="Valify" viewBox="0 0 2257 974" className={s.brandMark}>
                <polygon points="0,1 645,1 645,648 1607,1 2252,1 968,973" fill="currentColor" />
              </svg>
              Product Pulse
            </span>
            {PAGES.map((p) =>
              p.id === current ? (
                <span key={p.id} aria-current="page" className={s.navActive}>
                  {p.label}
                </span>
              ) : p.ready ? (
                <a key={p.id} href={`/${p.id}`} className={`pp-focus ${s.navSoon}`}>
                  {p.label}
                </a>
              ) : (
                <span key={p.id} className={`pp-nav-soon ${s.navSoon}`}>
                  {p.label} <span className={s.navSoonTag}>(soon)</span>
                </span>
              ),
            )}
          </nav>
          <div className={s.topActions}>
            {userMenu}
            <ThemeToggle />
          </div>
        </div>
        <div className={s.titleRow}>
          <div className={s.titleBlock}>
            {above}
            {titleAddon ? (
              <div className={s.titleLine}>
                <h1 className={s.title}>{title}</h1>
                {titleAddon}
              </div>
            ) : (
              <h1 className={s.title}>{title}</h1>
            )}
            {lead && <p className={s.lead}>{lead}</p>}
            {meta}
          </div>
          {aside && <div className={s.titleAside}>{aside}</div>}
        </div>
      </div>
    </header>
  );
}

function HeaderArt() {
  return (
    <svg className={`pp-art ${s.art}`} aria-hidden="true" viewBox="0 0 420 180">
      <circle cx="360" cy="40" r="120" fill="none" stroke="#5DBCC3" strokeOpacity="0.22" strokeWidth="1.5" />
      <circle cx="360" cy="40" r="88" fill="none" stroke="#4A90B8" strokeOpacity="0.20" strokeWidth="1.5" />
      <circle cx="360" cy="40" r="56" fill="none" stroke="#6B5B95" strokeOpacity="0.18" strokeWidth="1.5" />
      <path
        d="M150 150 L210 150 L250 110 L290 130 L330 70 L370 90 L420 40"
        fill="none"
        stroke="#5DBCC3"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="330" cy="70" r="4" fill="#5DBCC3" fillOpacity="0.6" />
      <g fill="#4A90B8" fillOpacity="0.18">
        <circle cx="180" cy="40" r="2" />
        <circle cx="200" cy="40" r="2" />
        <circle cx="220" cy="40" r="2" />
        <circle cx="180" cy="60" r="2" />
        <circle cx="200" cy="60" r="2" />
        <circle cx="220" cy="60" r="2" />
        <circle cx="180" cy="80" r="2" />
        <circle cx="200" cy="80" r="2" />
        <circle cx="220" cy="80" r="2" />
      </g>
    </svg>
  );
}
