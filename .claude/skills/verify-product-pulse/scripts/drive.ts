/**
 * Drive Product Pulse like a user and save evidence. Needs a server from launch.sh.
 *
 *   npx tsx .claude/skills/verify-product-pulse/scripts/drive.ts <journey|prefix*|all> [--port 3100] [--out dir]
 *
 * Each journey prints PASS or FAIL lines and saves screenshots to --out (default .verify/evidence).
 * Exit code 1 if any check failed. Journeys live in ./journeys/*.ts. "all" skips journeys whose
 * name ends in "-synthetic": they need a server started on synthetic fixtures (features/clients.md).
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { clientProfileJourneys } from "./journeys/client-profile";
import { clientsJourneys } from "./journeys/clients";
import { refreshJourneys } from "./journeys/refresh";
import { servicePerformanceJourneys } from "./journeys/service-performance";
import type { Ctx, Journey } from "./journeys/types";

const require = createRequire(import.meta.url);
// Playwright is provided by the cloud image (NODE_PATH), not a project dependency.
const { chromium } = require("playwright");

const JOURNEYS: Record<string, Journey> = { ...servicePerformanceJourneys, ...clientsJourneys, ...clientProfileJourneys, ...refreshJourneys };

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const which = process.argv[2];
const port = arg("--port") ?? "3100";
const out = path.resolve(arg("--out") ?? ".verify/evidence");

async function main() {
  // "all", a prefix group such as "profile-*", or one journey name.
  const group = which?.endsWith("*") ? which.slice(0, -1) : which === "all" ? "" : null;
  const names = group !== null ? Object.keys(JOURNEYS).filter((n) => n.startsWith(group) && !n.endsWith("-synthetic")) : [which];
  if (!which || names.some((n) => !JOURNEYS[n])) {
    console.error(`Usage: drive.ts <${["all", ...Object.keys(JOURNEYS)].join("|")}> [--port n] [--out dir]`);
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

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
