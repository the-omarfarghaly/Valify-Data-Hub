import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "@/lib/db";
import { buildAuthOptions } from "./options";
import { missingAuthSettings } from "./rules";
import { audit, emailOfUser } from "./store";

/**
 * The Better Auth instance, created on first use. When a setting is missing it returns null and
 * every page stays locked (fail closed); the sign-in page says that sign-in is not set up.
 */
function create() {
  return betterAuth({
    ...buildAuthOptions(getPool(), process.env, {
      emailOf: emailOfUser,
      onRefused: (email, reason) => audit(email || "unknown", "sign_in_refused", email || null, reason),
      onSignIn: async (userId) => {
        const email = await emailOfUser(userId);
        await audit(email ?? userId, "sign_in");
      },
    }),
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof create> | null = null;

export function getAuth(): ReturnType<typeof create> | null {
  if (missingAuthSettings().length > 0) return null;
  if (!instance) instance = create();
  return instance;
}
