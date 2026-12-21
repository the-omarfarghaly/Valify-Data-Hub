/**
 * Better Auth settings, shared by the app (`lib/auth/auth.ts`) and the schema script
 * (`scripts/db-migrate.ts`). No "server-only" here so the script can import it; nothing in this file
 * reaches the browser because only server modules import it.
 */
import type { BetterAuthOptions } from "better-auth";
import type { Pool } from "pg";
import { ALLOWED_DOMAIN, isValifyEmail, SESSION_IDLE_DAYS } from "./rules";

type Env = Record<string, string | undefined>;

export interface AuthHooks {
  /** Called when a sign-in is refused, for the activity log. */
  onRefused?: (email: string, reason: string) => Promise<void>;
  /** Called after a session starts, for the activity log. */
  onSignIn?: (userId: string) => Promise<void>;
  /** Looks up a user's email by id (session hooks only carry the user id). */
  emailOf?: (userId: string) => Promise<string | null>;
}

export function buildAuthOptions(pool: Pool, env: Env, hooks: AuthHooks = {}): BetterAuthOptions {
  const baseURL = env.BETTER_AUTH_URL;
  return {
    appName: "Product Pulse",
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    database: pool,
    // Only this site may start a sign-in or send a form to the auth routes.
    trustedOrigins: baseURL ? [baseURL] : [],
    // No email and password: Google only (owner decision, 2026-12-21).
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
        // Sent to Google and checked against the token's hosted domain claim by Better Auth.
        hd: ALLOWED_DOMAIN,
        prompt: "select_account",
      },
    },
    session: {
      // Sliding: a session expires after 30 days without use. The 90-day hard limit is in the guard.
      expiresIn: SESSION_IDLE_DAYS * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
      // No cookie cache: every request reads the session from the database, so removing someone
      // takes effect on their next click.
      cookieCache: { enabled: false },
    },
    // Stored in the database so the limit holds across serverless instances.
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
    advanced: {
      useSecureCookies: baseURL?.startsWith("https://") ?? true,
      // Session cookie is HttpOnly and SameSite=Lax by default; keep it that way.
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
    databaseHooks: {
      user: {
        create: {
          // Second check after Google's hosted domain: a verified valify.me address, or no account.
          before: async (user) => {
            if (!user.emailVerified || !isValifyEmail(user.email)) {
              await hooks.onRefused?.(String(user.email ?? ""), "not a verified valify.me account");
              return false;
            }
            return { data: { ...user, email: user.email.toLowerCase() } };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const email = (await hooks.emailOf?.(session.userId)) ?? null;
            if (!email || !isValifyEmail(email)) {
              await hooks.onRefused?.(email ?? "", "session for a non valify.me account");
              return false;
            }
          },
          after: async (session) => {
            await hooks.onSignIn?.(session.userId);
          },
        },
      },
    },
  };
}
