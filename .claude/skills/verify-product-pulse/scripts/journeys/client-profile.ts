import { axe, open } from "./clients";
import type { Journey } from "./types";

// Real fixtures (PP_TODAY=2026-12-16): Level 1's three ranges plus the Failures base for the same
// ranges and the lifetime list (features/client-profile.md). Clients: Safe live bundle (flagged,
// with other clients' figures), Klivvr (healthy, two account names), Empire of Gold (new),
// Khazna (no calls in the period).

const SUMMARY = /^[\d,]+ transactions · [\d.]+% success rate · Last transaction .+ ago$/;

export const clientProfileJourneys: Record<string, Journey> = {
  "profile-from-card": async ({ page, base, check }) => {
    await open(page, `${base}/clients`);
    const card = page.getByTestId("attention-card").first();
    const name = (await card.locator("[data-client-name]").innerText()).trim();
    await card.click();
    // A churned client's page shows the no-transactions state instead of the summary line.
    await page.locator('[data-testid="profile-summary"], [data-testid="client-no-traffic"]').first().waitFor();
    check((await page.getByRole("heading", { level: 1 }).innerText()) === name, `a Level 1 card opens ${name}`);
    const summary = page.getByTestId("profile-summary");
    check((await summary.count()) === 0 || SUMMARY.test(await summary.innerText()), "summary line reads as specified, or the client has no calls in the period");
  },

  "profile-from-search": async (ctx) => {
    const { page, base, check, shot } = ctx;
    await open(page, `${base}/clients`);
    await page.keyboard.press("/");
    await page.keyboard.type("safe live");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/clients\/safe-live-bundle\?q=safe/);
    await page.getByTestId("service-cards").waitFor();
    await page.waitForTimeout(600);
    const cards = await page.getByTestId("service-card").allInnerTexts();
    check(cards.length >= 1 && cards.length <= 3, `1 to 3 service cards (${cards.length})`);
    check(cards.some((t: string) => /Other clients using .+? (stayed at|also dropped, to|rose to) \d+%\./.test(t)), "a card states what other clients saw");
    check((await page.getByTestId("client-labels").innerText()).replace(/\s+/g, " ") === "Medium importance SDK", "labels: Medium importance, SDK");
    await shot("profile-flagged");
    await axe(ctx, "flagged client, light");
  },

  "profile-card-highlight": async ({ page, base, check }) => {
    await open(page, `${base}/clients/safe-live-bundle`);
    const card = page.getByTestId("service-card").nth(1);
    const service = await card.getAttribute("data-service");
    await card.click();
    await page.waitForTimeout(150);
    const row = page.locator(`[data-testid=service-row][data-service="${service}"]`);
    const state = await row.evaluate((el: HTMLElement) => ({ focused: document.activeElement === el, cls: el.className }));
    check(state.focused && /flash/.test(state.cls), `card click focuses and highlights the ${service} row`);
    const box = await row.boundingBox();
    check(box !== null && box.y >= 0 && box.y < 900, "the row is scrolled into view");
  },

  "profile-healthy": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients?q=klivvr`);
    await page.getByTestId("client-importance").first().click();
    await page.waitForURL(/\/clients\/klivvr\?q=klivvr/);
    await page.getByTestId("no-signals").waitFor();
    check((await page.getByTestId("no-signals").innerText()) === "Nothing needs attention for this client in this period.", "healthy client: no cards, one muted line");
    const statuses = await page.getByTestId("status-pill").allInnerTexts();
    check(statuses.length > 0 && statuses.every((s: string) => /Healthy|Not enough data|New/.test(s)), `no service flagged (${statuses.join(", ")})`);
    await shot("profile-healthy");
  },

  "profile-new": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients/empire-of-gold`);
    await page.getByTestId("services-table").waitFor();
    const statuses = await page.getByTestId("status-pill").allInnerTexts();
    check(statuses.every((s: string) => s.trim() === "New"), `new client: every service New (${statuses.join(", ")})`);
    check((await page.getByTestId("no-signals").count()) === 1, "new client: no comparisons, no cards");
    await shot("profile-new");
  },

  "profile-ranges": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients/safe-live-bundle`);
    const before = await page.getByTestId("profile-summary").innerText();
    await page.getByTestId("range-90d").click();
    await page.waitForURL(/range=90d/);
    await page.getByTestId("profile-summary").waitFor();
    await page.waitForTimeout(600);
    check((await page.getByTestId("profile-summary").innerText()) !== before, "90 days: the summary follows the range");
    check((await page.getByTestId("volume-chart-title").innerText()).startsWith("Production: daily transactions ("), "90 days is still daily (weekly only over 90)");
    await shot("profile-90d");
    await page.getByTestId("range-custom").click();
    await page.getByLabel("Start date").fill("2026-11-25");
    await page.getByLabel("End date").fill("2026-12-06");
    await page.getByTestId("range-apply").click();
    await page.waitForURL(/from=2026-11-25&to=2026-12-06/);
    await page.getByTestId("volume-chart").waitFor();
    await page.waitForTimeout(600);
    const cards = await page.getByTestId("service-card").allInnerTexts();
    check(cards.every((t: string) => !t.includes("compared with") || t.includes("previous 12 days")), "custom 12 days: cards compare with the previous 12 days");
    await shot("profile-custom");
  },

  "profile-chart-keyboard": async ({ page, base, check }) => {
    await open(page, `${base}/clients/safe-live-bundle`);
    await page.getByTestId("volume-chart-plot").focus();
    await page.keyboard.press("ArrowRight");
    const tip = await page.getByTestId("volume-chart-tooltip").innerText();
    check(/^\d+ \w{3} 2026: [\d,]+ transactions$/.test(tip), `arrow key reads a point ("${tip}")`);
  },

  "profile-view-failures": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients/safe-live-bundle`);
    const row = page.locator('[data-testid=service-row][data-service="facial_recognition"]');
    await row.getByTestId("view-failures").click();
    await page.waitForURL(/\/failures\?service=facial_recognition&tab=clients&client=Safe\+live\+bundle/);
    await page.getByRole("heading", { level: 1, name: "Failures" }).waitFor();
    await page.waitForTimeout(1200);
    const text = await page.locator("main").innerText();
    check(text.includes("Safe live bundle") && !text.includes("could not be loaded"), "Failures opens filtered to the client and service");
    await shot("profile-failures-from-row");
  },

  "profile-view-journey": async ({ page, base, check }) => {
    await open(page, `${base}/clients/safe-live-bundle`);
    await page.getByTestId("view-journey").first().click();
    await page.waitForURL(/\/journey\?client=Safe\+live\+bundle/);
    const note = await page.getByTestId("journey-client-filter").innerText();
    check(/^(Showing Safe live bundle only\.|Journey has no sessions for Safe live bundle in this period\.)/.test(note), `Journey opens filtered to the client ("${note.split(".")[0]}.")`);
  },

  "profile-back": async ({ page, base, check, shot }) => {
    const level1 = "range=90d&q=nawy&importance=low&sort=client&dir=asc";
    await open(page, `${base}/clients?${level1}`);
    await page.getByTestId("client-importance").first().click();
    await page.waitForURL(/\/clients\/nawy/);
    await page.getByTestId("back-to-clients").click();
    await page.waitForURL(new RegExp(`/clients\\?${level1.replace(/[?&]/g, (m) => `\\${m}`)}$`));
    await page.getByTestId("client-search").waitFor();
    await page.waitForTimeout(900);
    const restored = {
      q: await page.getByTestId("client-search").inputValue(),
      low: await page.getByTestId("importance-low").getAttribute("aria-pressed"),
      range: await page.getByTestId("range-90d").getAttribute("aria-pressed"),
    };
    check(restored.q === "nawy" && restored.low === "true" && restored.range === "true", `back link restores Level 1 (${JSON.stringify(restored)})`);
    await shot("profile-back-restores-level1");
  },

  "profile-states": async ({ page, base, check }) => {
    await open(page, `${base}/clients/khazna`);
    check((await page.getByTestId("client-no-traffic").innerText()) === "No production transactions for this client in this period. Last transaction: 14 Oct 2026.", "no calls in the period: plain line with the last transaction");
    await open(page, `${base}/clients/no-such-client`);
    check((await page.getByRole("heading", { level: 1 }).innerText()) === "Client not found", "unknown ID: Client not found");
  },

  "profile-mobile": async ({ page, base, check, shot }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, `${base}/clients/safe-live-bundle`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 0, `no page-wide horizontal scroll at 375 px (overflow ${overflow}px)`);
    const chartW = await page.getByTestId("volume-chart").evaluate((el: Element) => el.getBoundingClientRect().width);
    check(chartW >= 330, `chart keeps the full width (${Math.round(chartW)} px)`);
    await shot("profile-mobile-375");
  },

  "profile-stage": async ({ page, base, check, shot }) => {
    await open(page, `${base}/clients/bankfab?range=90d`);
    await page.getByTestId("stage-chart").waitFor();
    const prod = await page.getByTestId("volume-chart-title").innerText();
    const stage = await page.getByTestId("stage-chart-title").innerText();
    check(/^Production: daily transactions \([\d,]+ in this period\)$/.test(prod) && /^Stage: daily transactions \([\d,]+ in this period\)$/.test(stage), `production and stage charts on the same dates ("${prod}" / "${stage}")`);
    await shot("profile-stage-bankfab-90d");
  },

  "profile-dark": async (ctx) => {
    const { page, base, shot } = ctx;
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => localStorage.setItem("pp-theme", "dark"));
    await open(page, `${base}/clients/safe-live-bundle`);
    await shot("profile-dark");
    await axe(ctx, "flagged client, dark");
  },
};
