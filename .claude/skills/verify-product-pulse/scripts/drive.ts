/**
 * Drive Product Pulse like a user and save evidence. Needs a server from launch.sh.
 *
 *   npx tsx .claude/skills/verify-product-pulse/scripts/drive.ts <journey|all> [--port 3100] [--out dir] [--mask]
 *
 * Each journey prints PASS or FAIL lines and saves screenshots to --out (default .verify/evidence).
 * --mask replaces client names with "Client 01", "Client 02" in the page before each screenshot.
 * Exit code 1 if any check failed. Journeys live in ./journeys/*.ts. "all" skips journeys whose
 * name ends in "-synthetic": they need a server started on synthetic fixtures (features/clients.md).
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { clientsJourneys } from "./journeys/clients";
import { servicePerformanceJourneys } from "./journeys/service-performance";
import type { Ctx, Journey } from "./journeys/types";

const require = createRequire(import.meta.url);
// Playwright is provided by the cloud image (NODE_PATH), not a project dependency.
const { chromium } = require("playwright");

const JOURNEYS: Record<string, Journey> = { ...servicePerformanceJourneys, ...clientsJourneys };

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const which = process.argv[2];
const port = arg("--port") ?? "3100";
const out = path.resolve(arg("--out") ?? ".verify/evidence");
const mask = process.argv.includes("--mask");

async function main() {
  const names = which === "all" ? Object.keys(JOURNEYS).filter((n) => !n.endsWith("-synthetic")) : [which];
  if (!which || names.some((n) => !JOURNEYS[n])) {
    console.error(`Usage: drive.ts <${["all", ...Object.keys(JOURNEYS)].join("|")}> [--port n] [--out dir] [--mask]`);
    process.exit(2);
  }
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const failures: string[] = [];
  try {
    for (const name of names) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e: Error) => errors.push(e.message));
      page.on("console", (m: { type(): string; text(): string }) => m.type() === "error" && errors.push(m.text()));
      const ctx: Ctx = {
        page,
        base: `http://localhost:${port}`,
        check(ok, msg) {
          console.log(`${ok ? "PASS" : "FAIL"}  [${name}] ${msg}`);
          if (!ok) failures.push(`${name}: ${msg}`);
        },
        async shot(file) {
          if (mask) await maskNames(page);
          const p = path.join(out, `${file}.png`);
          await page.screenshot({ path: p, fullPage: true });
          console.log(`SHOT  ${p}`);
        },
      };
      await JOURNEYS[name](ctx);
      ctx.check(errors.length === 0, `no browser errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nALL CHECKS PASSED");
  process.exit(failures.length ? 1 : 0);
}

/**
 * Swap every client name (elements marked data-client-name, including account names) for a stable
 * placeholder, page-wide, and blank a search box holding part of a name.
 */
async function maskNames(page: { evaluate(fn: () => void): Promise<void> }) {
  await page.evaluate(() => {
    const names = [...new Set([...document.querySelectorAll("[data-client-name]")].map((e) => e.getAttribute("data-client-name") ?? ""))]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    const map = new Map(names.map((n, i) => [n, `Client ${String(i + 1).padStart(2, "0")}`]));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      let t = n.textContent ?? "";
      for (const [name, alias] of map) t = t.split(name).join(alias);
      n.textContent = t;
    }
    // The search box may hold part of a name in any case ("nawy"): replace it whole.
    document.querySelectorAll<HTMLInputElement>("input[type=search]").forEach((i) => {
      const typed = i.value.trim().toLowerCase();
      if (typed && [...map.keys()].some((n) => n.toLowerCase().includes(typed))) i.value = "Client";
    });
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
