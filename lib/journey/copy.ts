/** Shared Journey wording, so the badge, the filter note and How we count say the same thing. */

export const SOURCE_COPY = {
  app: {
    label: "SDK + API",
    text: "Uses our Android or iOS SDK inside its own app. We see the API calls and what happened on screen: screens shown, exits, retries.",
  },
  server: {
    label: "API only",
    text: "Calls our API directly, without our SDK. We see only the API calls, not what happened on screen.",
  },
} as const;

export const SOURCE_NOTE = `${SOURCE_COPY.app.label}: ${SOURCE_COPY.app.text} ${SOURCE_COPY.server.label}: ${SOURCE_COPY.server.text} Web SDK sessions are not logged.`;
