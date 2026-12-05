/**
 * Journey end-to-end checks (prompt acceptance criteria: axe-core per state, keyboard, copy).
 * Needs a production build first: `npm run build`, then `npm run e2e:journey`.
 *
 * Starts three servers:
 *   real   the committed snapshot (states: default, opened rows, Can't compare, old snapshot via JOURNEY_TODAY)
 *   empty  a small synthetic snapshot whose last week has no session (empty period state)
 *   error  JOURNEY_SOURCE=summary with no credential (error state with retry)
 * For every state: axe-core (WCAG 2.1 A and AA) in light and dark, at 1440 and 1024 px wide, no
 * console errors, no banned word in the rendered text. Plus keyboard and badge checks.
 * --screens <dir> saves a screenshot of each state (light, 1440 px).
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildSnapshot, type SigRow } from "../lib/journey/build";

const require = createRequire(import.meta.url);
// Playwright is not a project dependency: the cloud image and CI provide it globally (NODE_PATH).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;
const { chromium } = require("playwright") as { chromium: { launch(): Promise<Page> } };
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BANNED = [/\busers\b/i, /\bpeople\b/i, /\bfunnel/i, /\bleak/i, /\bon fire\b/i, /—/, /–/];

const screensArg = process.argv.indexOf("--screens");
const SCREENS = screensArg > 0 ? process.argv[screensArg + 1] : null;

function startServer(port: number, env: Record<string, string>): ChildProcess {
  // Own process group, so stopping it also stops the next-server child that npx starts.
  return spawn("npx", ["next", "start", "-p", String(port)], { env: { ...process.env, ...env }, stdio: "ignore", detached: true });
}

async function waitFor(url: string) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500 || r.status === 500) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server did not start: ${url}`);
}

/** A synthetic snapshot (made-up counts) whose last week is empty, for the empty-period state. */
function writeEmptyFixture(dir: string) {
  const row = (week: string, n: number): SigRow => ({
    env: "production", bundle: "Synthetic", week, inSpec: false, state: "complete_success", started: true,
    platform: "", seq: "ocr>liveness_detection", multi: "", anyBack: true, ocrOk: true, last: null, n,
  });
  const { snapshot } = buildSnapshot(
    {
      sig: [row("2026-11-09", 120), row("2026-11-16", 130)],
      dur: [],
      clients: [{ env: "production", bundle: "Synthetic", org: "Synthetic", n: 250 }],
      stillOpen: {},
      app: { logs: [], screens: [], nocall: [], back: [], lexit: [], ocrstop: [] },
    },
    { firstMonday: "2026-11-09", dataThrough: "2026-11-29", queriedAt: "2026-12-03T00:00:00Z", productBundles: new Set() },
  );
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "snapshot-2026-11-29.json"), JSON.stringify(snapshot));
}

interface Check {
  name: string;
  url: string;
  /** Text that must be on the page, proving the state rendered. */
  expect: string;
}

const failures: string[] = [];
const log = (ok: boolean, msg: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};

async function axe(page: Page): Promise<{ id: string; impact: string | null; nodes: number }[]> {
  await page.addScriptTag({ content: AXE });
  return page.evaluate(async () => {
    // @ts-expect-error axe is injected above
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return r.violations.map((v: { id: string; impact: string | null; nodes: unknown[] }) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
  });
}

async function run() {
  const fixture = path.join(tmpdir(), `journey-e2e-${process.pid}`);
  writeEmptyFixture(fixture);
  const servers = [
    startServer(3201, { JOURNEY_NAMES: "", JOURNEY_DATA_DIR: "" }),
    startServer(3202, { JOURNEY_DATA_DIR: fixture, JOURNEY_NAMES: "" }),
    startServer(3203, { JOURNEY_SOURCE: "summary", GOOGLE_SERVICE_ACCOUNT_KEY: "", JOURNEY_NAMES: "" }),
    startServer(3204, { JOURNEY_TODAY: "2027-01-15", JOURNEY_NAMES: "" }),
    // Live source with no credential: falls back to the committed snapshot and says so (D-21).
    startServer(3205, { JOURNEY_SOURCE: "live", JOURNEY_PRODUCT_BUNDLES: '["x"]', GOOGLE_SERVICE_ACCOUNT_KEY: "", JOURNEY_NAMES: "" }),
  ];
  try {
    await Promise.all([3201, 3202, 3203, 3204, 3205].map((p) => waitFor(`http://localhost:${p}/journey/how-we-count`)));
    const R = "http://localhost:3201";
    const checks: Check[] = [
      { name: "default", url: `${R}/journey`, expect: "Clients and products" },
      { name: "opened-app", url: `${R}/journey?open=c07-b07-p1`, expect: "expected flow has 3 services" },
      { name: "opened-server", url: `${R}/journey?open=c03-b03-p1`, expect: "No in-app detail" },
      { name: "opened-no-order", url: `${R}/journey?open=c22-b23-p1`, expect: "Services called, in order, in this period" },
      { name: "opened-other", url: `${R}/journey?open=c14-b13-other`, expect: "fits no product" },
      { name: "opened-app-no-data", url: `${R}/journey?open=c33-b40-p1`, expect: "no session in this period has app data" },
      { name: "cant-compare", url: `${R}/journey?period=custom&from=2026-09-07&to=2026-09-13`, expect: "Can't compare" },
      { name: "server-only-filter", url: `${R}/journey?source=server`, expect: "Clients and products" },
      { name: "stage", url: `${R}/journey?env=stage`, expect: "Clients and products" },
      { name: "report-steps", url: `${R}/journey/c07/b07-p1`, expect: "Steps reached, in order" },
      { name: "report-trend", url: `${R}/journey/c07/b07-p1?tab=trend`, expect: "Passed share by week" },
      { name: "report-app", url: `${R}/journey/c07/b07-p1?tab=app`, expect: "runs" },
      { name: "report-back", url: `${R}/journey/c07/b07-p1?tab=back`, expect: "Came back within 7 days" },
      { name: "report-sessions", url: `${R}/journey/c07/b07-p1?tab=sessions`, expect: "Sessions in this period" },
      { name: "report-server-app-tab", url: `${R}/journey/c03/b03-p1?tab=app`, expect: "No in-app detail" },
      { name: "how-we-count", url: `${R}/journey/how-we-count`, expect: "Definitions used on the Journey page" },
      { name: "stale", url: "http://localhost:3204/journey", expect: "days old" },
      { name: "empty", url: "http://localhost:3202/journey?period=1w", expect: "No sessions in Production" },
      { name: "error", url: "http://localhost:3203/journey", expect: "could not be loaded" },
      { name: "live-fallback", url: "http://localhost:3205/journey", expect: "Live data could not be loaded" },
    ];

    const browser = await chromium.launch();
    for (const c of checks) {
      for (const theme of ["light", "dark"] as const) {
        for (const width of [1440, 1024]) {
          const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
          await ctx.addInitScript((t: string) => {
            try {
              localStorage.setItem("pp-theme", t);
            } catch {
              /* ignore */
            }
          }, theme);
          const page = await ctx.newPage();
          const errors: string[] = [];
          page.on("console", (m: { type(): string; text(): string }) => {
            // The error state is expected to log the failed load.
            if (m.type() === "error" && c.name !== "error" && c.name !== "live-fallback") errors.push(m.text());
          });
          await page.goto(c.url, { waitUntil: "networkidle" });
          await page.evaluate((t: string) => document.documentElement.setAttribute("data-theme", t), theme);
          const label = `${c.name} ${theme} ${width}`;
          const text = await page.locator("body").innerText();
          log(text.includes(c.expect), `${label}: shows "${c.expect}"`);
          const v = await axe(page);
          log(v.length === 0, `${label}: axe ${v.length ? JSON.stringify(v) : "no violations"}`);
          if (theme === "light" && width === 1440) {
            const banned = BANNED.filter((re) => re.test(text));
            log(banned.length === 0, `${label}: no banned word ${banned.map(String).join(" ")}`);
            log(errors.length === 0, `${label}: no console error ${errors.slice(0, 2).join(" | ")}`);
            if (SCREENS) {
              mkdirSync(SCREENS, { recursive: true });
              await page.screenshot({ path: path.join(SCREENS, `${c.name}.png`), fullPage: c.name !== "default" && c.name !== "stage" });
            }
          }
          await ctx.close();
        }
      }
    }

    // Keyboard: open a row with Enter, the URL keeps it, Escape closes the badge popover.
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${R}/journey`, { waitUntil: "networkidle" });
    const first = page.locator("tbody button[aria-expanded]").first();
    await first.focus();
    await page.keyboard.press("Enter");
    log((await first.getAttribute("aria-expanded")) === "true", "keyboard: Enter opens a row (aria-expanded)");
    log(/[?&]open=/.test(page.url()), "keyboard: the opened row is kept in the URL");
    const sorted = await page.locator("th[aria-sort='descending']").count();
    log(sorted === 1, "table: one column carries aria-sort");
    await page.keyboard.press("Enter");
    log((await first.getAttribute("aria-expanded")) === "false", "keyboard: Enter closes the row");
    const badge = page.locator("tbody button", { hasText: "SDK + API" }).first();
    await badge.focus();
    log((await page.locator("[role=tooltip]").count()) === 1, "badge: keyboard focus shows the tooltip");
    await page.keyboard.press("Enter");
    log(await page.locator("[role=note]:visible", { hasText: "SDK data exists for" }).first().isVisible(), "badge: Enter opens the popover");
    await page.keyboard.press("Escape");
    log((await page.locator("[role=note]:visible", { hasText: "SDK data exists for" }).count()) === 0, "badge: Escape closes the popover");
    // Touch: a tap opens the popover.
    const touch = await browser.newContext({ viewport: { width: 1024, height: 900 }, hasTouch: true });
    const tp = await touch.newPage();
    await tp.goto(`${R}/journey`, { waitUntil: "networkidle" });
    await tp.locator("tbody button", { hasText: "API only" }).first().tap();
    log(await tp.locator("[role=note]:visible", { hasText: "Calls our API directly" }).first().isVisible(), "badge: a tap opens the popover");
    // Reduced motion: the row panel has no animation.
    const rm = await browser.newContext({ reducedMotion: "reduce" });
    const rp = await rm.newPage();
    await rp.goto(`${R}/journey?open=c07-b07-p1`, { waitUntil: "networkidle" });
    const anim = await rp.locator("[role=region][aria-label$='detail']").evaluate((el: Element) => getComputedStyle(el).animationName);
    log(anim === "none", `reduced motion: no row animation (${anim})`);
    // Error state: the retry button is there.
    const ep = await browser.newPage();
    await ep.goto("http://localhost:3203/journey", { waitUntil: "networkidle" });
    log(await ep.getByRole("button", { name: "Try again" }).isVisible(), "error: Try again button");
    await browser.close();
  } finally {
    for (const s of servers) {
      try {
        if (s.pid) process.kill(-s.pid, "SIGTERM");
      } catch {
        // already stopped
      }
    }
  }
  console.log(failures.length ? `\n${failures.length} check(s) failed.` : "\nAll checks passed.");
  process.exit(failures.length ? 1 : 0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
