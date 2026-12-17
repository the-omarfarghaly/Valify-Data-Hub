/** Plain definitions for the Definitions page, built from clients.config.ts so they never drift. */
import { SOURCE_COPY } from "@/lib/journey/copy";
import { clientsConfig as cfg } from "./clients.config";
import { STATUS_LABEL } from "./signals";

export interface DefinitionGroup {
  title: string;
  items: { term: string; text: string }[];
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

export const CLIENTS_DEFINITIONS: DefinitionGroup[] = [
  {
    title: "Status",
    items: [
      {
        term: STATUS_LABEL.churned,
        text: `No calls for ${cfg.churnDays} days or more, in production and in stage. Clients that stopped up to ${cfg.churnLookbackDays} days before the end of the selected period are listed.`,
      },
      {
        term: STATUS_LABEL.stage_only,
        text: `No production calls for ${cfg.churnDays} days or more, but the client's stage accounts were used in that time: likely testing or integration. Not churned, but worth watching.`,
      },
      {
        term: STATUS_LABEL.at_risk,
        text: `The success rate dropped by ${cfg.qualityDropPts} percentage points or more, the client had no traffic for ${cfg.silentDays} days or more, or volume dropped ${cfg.volumeDropRisk}% or more.`,
      },
      { term: STATUS_LABEL.declining, text: `Volume dropped ${cfg.volumeDropWatch}% or more, but less than ${cfg.volumeDropRisk}%.` },
      { term: STATUS_LABEL.healthy, text: "None of the signals below." },
      { term: STATUS_LABEL.new, text: "No calls in the previous period, so there is nothing to compare. No signal is shown." },
      { term: STATUS_LABEL.not_enough_data, text: `Fewer than ${cfg.minPrevVolume} calls in the previous period, too few to compare. No signal is shown.` },
    ],
  },
  {
    title: "Signals",
    items: [
      { term: "Volume dropped", text: `The client made ${cfg.volumeDropWatch}% or more fewer calls than in the previous period.` },
      {
        term: "Success rate dropped",
        text: `The share of successful calls fell by ${cfg.qualityDropPts} percentage points or more. Only judged when the client made at least ${cfg.minPrevVolume} calls in both periods.`,
      },
      { term: "No traffic", text: `No calls for ${cfg.silentDays} days or more before the end of the selected period, after calls earlier.` },
    ],
  },
  {
    title: "Numbers and rules",
    items: [
      {
        term: "Date comparison",
        text: "Every change compares the selected period with the period of the same length just before it. Last 30 days and Last 90 days end yesterday. Days follow Cairo time.",
      },
      {
        term: "Importance",
        text: `Based on each client's share of all calls over the last ${cfg.tierDays} days. High: the largest clients that together make ${pct(cfg.tierCutoffs.A)} of calls. Medium: the next ${pct(cfg.tierCutoffs.B - cfg.tierCutoffs.A)}. Low: the rest.`,
      },
      { term: "Active clients", text: "Clients with at least one call in the selected period." },
      { term: "Need attention", text: `Clients that are ${STATUS_LABEL.at_risk} or ${STATUS_LABEL.declining}.` },
      {
        term: `Top ${cfg.topShareCount} share`,
        text: `Calls made by the ${cfg.topShareCount} clients with the most calls, as a share of all calls in the selected period.`,
      },
      { term: "Volume", text: "The number of API calls in the selected period, all services together." },
      { term: "Success rate", text: "Calls that succeeded divided by all calls, the same rule as on Service health." },
      { term: "API or SDK", text: `${SOURCE_COPY.app.label}: used our mobile SDK in the last ${cfg.tierDays} days. ${SOURCE_COPY.server.label}: calls our API directly.` },
      { term: "Account names", text: "A few clients moved to a new account name. Their old and new account names are shown as one client." },
      {
        term: "Stage accounts",
        text: "Each client's stage (testing) accounts are linked to it by name, as BigQuery has no shared ID. Only clear matches are linked.",
      },
    ],
  },
  {
    title: "Client page",
    items: [
      {
        term: "Other clients",
        text: `When a service's success rate dropped for a client, the card says what the other clients using that service saw over the same two periods: stayed (changed by less than ${cfg.qualityDropPts} percentage points), also dropped, or rose. Shown only when at least ${cfg.peerMinClients} other clients used the service in the selected period. It states a fact, not a cause.`,
      },
      { term: "Service stopped", text: `A service the client used had no calls for ${cfg.silentDays} days or more before the end of the selected period.` },
      {
        term: "Weekly points",
        text: `For a period longer than ${cfg.dailyChartMaxDays} days the chart shows one point per 7 days, counted from the first day of the period. The last point can cover fewer days.`,
      },
      {
        term: "Our side and User side",
        text: "From the failure categories on the Failures page: Our side means a Valify platform failure, User side means the end user's image or input could not be used. Other categories have no label.",
      },
    ],
  },
];

/** One plain text for the Status column note: what each status means and how it is decided. */
export function statusRuleText(): string {
  const status = CLIENTS_DEFINITIONS[0].items.map((i) => `${i.term}: ${i.text}`).join(" ");
  return `Each client is compared with the previous period of the same length. ${status}`;
}
