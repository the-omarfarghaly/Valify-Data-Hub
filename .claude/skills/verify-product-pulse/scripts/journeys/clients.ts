import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Ctx, Journey, Page } from "./types";

// Real fixtures needed (see SKILL.md): production Last 30 days, Last 90 days and 25 Nov to 6 Dec 2026,
// with PP_TODAY=2026-12-16. `clients-no-flags` needs the synthetic folder instead (features/clients.md).
const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const SUMMARY = /^\d[\d,]* active clients? \d[\d,]* needs? attention( of which \d+ churned)?( \d+ stage only)? [\d.]+% of volume from the top 5 clients$/;

export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.getByRole("heading", { level: 1 }).waitFor();
  // Let the card fade and the rolling digits finish (300 ms plus 40 ms per digit).
  await page.waitForTimeout(900);
}

const summaryText = async (page: Page) => (await page.getByTestId("summary-banner").innerText()).replace(/\s+/g, " ").trim();

export async function axe(ctx: Ctx, label: string) {
  await ctx.page.addScriptTag({ content: AXE });
  const result = await ctx.page.evaluate(async () => {
    // @ts-expect-error axe is injected above
    const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
    return r.violations.map((v: { id: string; nodes: unknown[] }) => `${v.id} (${v.nodes.length})`);
  });
  ctx.check(result.length === 0, `axe WCAG AA, ${label}: ${result.length ? result.join(", ") : "no violations"}`);
}

export const clientsJourneys: Record<string, Journey> = {
  "clients-default": async (ctx) => {
    const { page, base, check, shot } = ctx;
    await open(page, `${base}/clients`);
    check((await page.getByRole("heading", { level: 1 }).innerText()) === "Clients Portfolio", "H1 is Clients Portfolio");
    check(SUMMARY.test(await summaryText(page)), `summary banner reads as specified: "${await summaryText(page)}"`);
    const cards = await page.getByTestId("attention-card").count();
    check(cards >= 1 && cards <= 5, `1 to 5 attention cards (saw ${cards})`);
    check((await page.getByTestId("client-row").count()) === 25, "first page shows 25 rows");
    const vols = await page.locator("[data-testid=client-volume]").allInnerTexts();
    const nums = vols.map((v: string) => Number(v.split("\n")[0].replace(/,/g, "")));
    check(nums.every((n: number, i: number) => i === 0 || nums[i - 1] >= n), "default sort is Volume, highest first");
    await shot("clients-default");
    await axe(ctx, "default view, light");
  },

  "clients-search": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    await page.keyboard.press("/");
    check(await page.getByTestId("client-search").evaluate((el: Element) => el === document.activeElement), '"/" focuses the search box');
    await page.keyboard.type("nawy");
    await page.waitForURL(/q=nawy/);
    const names = await page.locator("[data-testid=client-row] [data-client-name]").allInnerTexts();
    check(names.length > 1 && names.every((n: string) => n.toLowerCase().includes("nawy")), `search filters the list instantly (${names.join(", ")})`);
    await shot("clients-search");
    await page.getByTestId("client-search").fill("zzzz");
    check((await page.getByTestId("no-match").innerText()) === 'No client matches "zzzz".', "no-match message");
    await page.getByTestId("client-search").fill("klivvr");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/clients\/klivvr/);
    check(true, "Enter opens the only match (/clients/klivvr)");
  },

  "clients-90d": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    const before = await summaryText(page);
    await page.getByTestId("range-90d").click();
    await page.waitForURL(/range=90d/);
    await page.getByTestId("summary-banner").waitFor();
    await page.waitForTimeout(900);
    const after = await summaryText(page);
    check(after !== before && SUMMARY.test(after), `summary follows the range ("${before}" to "${after}")`);
    const sentences = await page.getByTestId("attention-card").allInnerTexts();
    check(sentences.some((s: string) => /previous 90 days|No traffic for \d+ days/.test(s)), "card sentences name the 90-day comparison");
    await shot("clients-90d");
  },

  "clients-custom": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    await page.getByTestId("range-custom").click();
    await page.getByLabel("Start date").fill("2026-11-25");
    await page.getByLabel("End date").fill("2026-12-06");
    await page.getByTestId("range-apply").click();
    await page.waitForURL(/from=2026-11-25&to=2026-12-06/);
    await page.getByTestId("summary-banner").waitFor();
    await page.waitForTimeout(900);
    const sentences = await page.getByTestId("attention-card").allInnerTexts();
    check(sentences.some((s: string) => s.includes("previous 12 days")), `a 12-day range says "previous 12 days" (${sentences.length} cards)`);
    await shot("clients-custom");
  },

  "clients-services": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    const toggle = page.getByTestId("services-toggle").first();
    const label = await toggle.innerText();
    await toggle.focus();
    await page.keyboard.press("Enter");
    check((await toggle.getAttribute("aria-expanded")) === "true" && (await toggle.innerText()) === "Show less", `"${label}" expands by keyboard and reads "Show less"`);
    check(/\/clients$/.test(page.url()), "the toggle does not open the client");
    await page.waitForTimeout(300);
    await shot("clients-services-expanded");
    await page.keyboard.press("Enter");
    check((await toggle.innerText()) === label, "Show less collapses it");
  },

  "clients-card": async ({ page, base, check }) => {
    await open(page, `${base}/clients`);
    const card = page.getByTestId("attention-card").first();
    const name = (await card.locator("[data-client-name]").innerText()).trim();
    await card.click();
    await page.waitForURL(/\/clients\/[^/?]+/);
    await page.getByRole("heading", { level: 1 }).waitFor();
    check((await page.getByRole("heading", { level: 1 }).innerText()) === name, `card click opens ${name}`);
  },

  "clients-row": async (ctx) => {
    const { page, base, check, shot } = ctx;
    await open(page, `${base}/clients?q=klivvr`);
    await page.getByTestId("client-importance").first().click();
    await page.waitForURL(/\/clients\/klivvr/);
    await page.getByTestId("client-labels").waitFor();
    check((await page.getByRole("heading", { level: 1 }).innerText()) === "Klivvr", "row click opens the Client Profile of Klivvr");
    check((await page.getByTestId("client-labels").innerText()).replace(/\s+/g, " ") === "High importance SDK", "labels: High importance, SDK");
    const href = await page.getByTestId("view-failures").first().getAttribute("href");
    check(href === "/failures?service=ocr&tab=clients&client=klivvr-CF", `View failures is filtered to the client and service (${href})`);
    await shot("client-page");
    await axe(ctx, "client page");
  },

  "clients-flagged": async ({ page, base, check }) => {
    await open(page, `${base}/clients`);
    const n = Number((await page.getByTestId("see-all-flagged").innerText()).match(/\d+/)?.[0]);
    await page.getByTestId("see-all-flagged").click();
    await page.waitForURL(/show=flagged/);
    // The list shows 25 rows a page: read every page.
    const statuses: string[] = [];
    for (;;) {
      statuses.push(...(await page.getByTestId("status-pill").allInnerTexts()));
      const next = page.getByTestId("page-next");
      if (!(await next.count()) || (await next.isDisabled())) break;
      await next.click();
    }
    check(statuses.length === n && statuses.every((s: string) => /Churned|Stage only|At risk|Declining/.test(s)), `"See all ${n} flagged clients" lists exactly those ${n}`);
  },

  "clients-rank": async ({ page, base, check }) => {
    await open(page, `${base}/clients`);
    const nawyRow = page.locator("[data-testid=client-row]", { has: page.locator('[data-client-name="Nawy"]') });
    const before = await nawyRow.getByTestId("client-rank").innerText();
    await page.getByTestId("client-search").fill("nawy");
    await page.waitForURL(/q=nawy/);
    check((await nawyRow.getByTestId("client-rank").innerText()) === before && before !== "1", `rank by volume stays ${before} while searching`);
  },

  "clients-service-filter": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    await page.getByTestId("service-filter").click();
    await page.getByTestId("service-filter-list").waitFor();
    await page.locator('[data-testid=service-option][data-service="otp"]').check();
    await page.waitForURL(/services=otp/);
    const services = await page.getByTestId("client-services").allInnerTexts();
    check(services.length > 0 && services.every((t: string) => /Phone OTP|\+\d+ more/.test(t)), `only clients using Phone OTP (${services.length})`);
    await shot("clients-service-filter");
    await page.keyboard.press("Escape");
    check((await page.getByTestId("service-filter-list").count()) === 0 && (await page.getByTestId("service-filter").innerText()).startsWith("Services (1)"), "Escape closes the list; the button shows 1 selected");
  },

  "clients-churned": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients?range=90d`);
    const n = Number((await page.getByTestId("banner-churned").innerText()).match(/\d+/)?.[0]);
    await page.getByTestId("banner-churned").click();
    await page.waitForURL(/show=churned/);
    const statuses = await page.getByTestId("status-pill").allInnerTexts();
    check(n > 0 && statuses.length === n && statuses.every((s: string) => s.trim() === "Churned"), `"of which ${n} churned" lists exactly ${n} churned clients`);
    await shot("clients-churned");
  },

  "clients-stage-only": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    const n = Number((await page.getByTestId("banner-stage").innerText()).match(/\d+/)?.[0]);
    await page.getByTestId("banner-stage").click();
    await page.waitForURL(/show=stage/);
    const statuses = await page.getByTestId("status-pill").allInnerTexts();
    const names = await page.locator("[data-testid=client-row] [data-client-name]").allInnerTexts();
    check(n > 0 && statuses.length === n && statuses.every((s: string) => s.trim() === "Stage only") && names.includes("BankFAB"), `"${n} stage only" lists BankFAB and the others, none churned (${names.join(", ")})`);
    await shot("clients-stage-only");
  },

  "clients-status-note": async ({ page, base, check }) => {
    await open(page, `${base}/clients`);
    await page.getByRole("button", { name: "About Status" }).focus();
    const tip = await page.getByRole("tooltip").filter({ hasText: "Churned" }).first().innerText();
    check(/At risk/.test(tip) && /Declining/.test(tip) && /60 days/.test(tip), "the Status note explains every status and its numbers");
  },

  "clients-tooltip": async ({ page, base, check }) => {
    await open(page, `${base}/clients?show=flagged`);
    const pill = page.getByTestId("status-pill").first();
    await pill.focus();
    const tip = page.getByRole("tooltip").filter({ hasText: /dropped|No traffic/ }).first();
    check(await tip.isVisible(), `focusing a status shows its reason ("${await tip.innerText()}")`);
  },

  "clients-mobile": async ({ page, base, check, shot }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, `${base}/clients`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 0, `no page-wide horizontal scroll at 375 px (overflow ${overflow}px)`);
    const xs = await page.getByTestId("attention-card").evaluateAll((els: Element[]) => els.map((e) => Math.round(e.getBoundingClientRect().x)));
    check(new Set(xs).size === 1, "cards stack in one column");
    await shot("clients-mobile-375");
  },

  "clients-dark": async (ctx) => {
    const { page, base, shot } = ctx;
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => localStorage.setItem("pp-theme", "dark"));
    await open(page, `${base}/clients`);
    await shot("clients-dark");
    await axe(ctx, "default view, dark");
  },

  "clients-no-flags-synthetic": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients`);
    check((await page.getByTestId("no-flags").innerText()) === "No client needs attention in this period.", "no-flags line replaces the cards");
    await shot("clients-no-flags-synthetic");
  },
};
