/**
 * Product Pulse's own tables, next to the Better Auth tables ("user", "session", "account",
 * "verification", "rateLimit"). Every statement is safe to run again.
 */
export const APP_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS pp_access (
  email       text PRIMARY KEY CHECK (email = lower(email)),
  role        text NOT NULL CHECK (role IN ('admin', 'viewer')),
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  added_by    text NOT NULL,
  added_at    timestamptz NOT NULL DEFAULT now(),
  updated_by  text NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pp_access_request (
  email        text PRIMARY KEY CHECK (email = lower(email)),
  name         text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'declined')),
  decided_by   text,
  decided_at   timestamptz
);

CREATE TABLE IF NOT EXISTS pp_audit (
  id      bigserial PRIMARY KEY,
  at      timestamptz NOT NULL DEFAULT now(),
  actor   text NOT NULL,
  action  text NOT NULL,
  target  text,
  detail  text
);
CREATE INDEX IF NOT EXISTS pp_audit_at ON pp_audit (at DESC);
`;
