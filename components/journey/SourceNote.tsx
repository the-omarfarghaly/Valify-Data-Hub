import { SOURCE_COPY } from "@/lib/journey/copy";

/** What the two data sources mean, one line each. */
export function SourceNote() {
  return (
    <span style={{ display: "block" }}>
      <strong>{SOURCE_COPY.app.label}:</strong> {SOURCE_COPY.app.text}
      <br />
      <strong>{SOURCE_COPY.server.label}:</strong> {SOURCE_COPY.server.text}
      <br />
      Web SDK sessions are not logged.
    </span>
  );
}
