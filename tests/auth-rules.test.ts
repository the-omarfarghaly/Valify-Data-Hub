import { describe, expect, it } from "vitest";
import {
  canManage,
  canOpenSettings,
  canRefresh,
  checkAddPerson,
  devUser,
  isSuperAdmin,
  isValifyEmail,
  missingAuthSettings,
  normalizeEmail,
  safeNextPath,
  sessionTooOld,
  superAdmins,
} from "@/lib/auth/rules";

const ENV = { SUPER_ADMIN_EMAIL: "Boss@Valify.me, outsider@gmail.com" };

describe("emails", () => {
  it("normalizes and rejects non-emails", () => {
    expect(normalizeEmail("  Name@Valify.ME ")).toBe("name@valify.me");
    expect(normalizeEmail("not an email")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });

  it("accepts only the exact valify.me domain", () => {
    expect(isValifyEmail("a@valify.me")).toBe(true);
    expect(isValifyEmail("a@VALIFY.me")).toBe(true);
    expect(isValifyEmail("a@sub.valify.me")).toBe(false);
    expect(isValifyEmail("a@valify.me.evil.com")).toBe(false);
    expect(isValifyEmail("a@notvalify.me")).toBe(false);
    expect(isValifyEmail("a@gmail.com")).toBe(false);
  });
});

describe("super admins", () => {
  it("reads only valify.me addresses from the setting", () => {
    expect(superAdmins(ENV)).toEqual(["boss@valify.me"]);
    expect(isSuperAdmin("BOSS@valify.me", ENV)).toBe(true);
    expect(isSuperAdmin("outsider@gmail.com", ENV)).toBe(false);
    expect(superAdmins({})).toEqual([]);
  });
});

describe("roles", () => {
  it("lets only admins and super admins refresh and open Settings", () => {
    expect(canRefresh("super")).toBe(true);
    expect(canRefresh("admin")).toBe(true);
    expect(canRefresh("viewer")).toBe(false);
    expect(canOpenSettings("viewer")).toBe(false);
  });

  it("lets admins manage viewers only", () => {
    expect(canManage("super", "admin")).toBe(true);
    expect(canManage("admin", "viewer")).toBe(true);
    expect(canManage("admin", "admin")).toBe(false);
    expect(canManage("viewer", "viewer")).toBe(false);
  });
});

describe("add person", () => {
  it("accepts a valid viewer", () => {
    expect(checkAddPerson("admin", " New@valify.me ", "viewer", ENV)).toEqual({ ok: true, email: "new@valify.me", role: "viewer" });
  });

  it("refuses other domains, super admins, unknown roles and admins added by admins", () => {
    expect(checkAddPerson("super", "x@gmail.com", "viewer", ENV).ok).toBe(false);
    expect(checkAddPerson("super", "boss@valify.me", "viewer", ENV).ok).toBe(false);
    expect(checkAddPerson("super", "x@valify.me", "super", ENV).ok).toBe(false);
    expect(checkAddPerson("admin", "x@valify.me", "admin", ENV).ok).toBe(false);
  });
});

describe("settings check", () => {
  it("lists what is missing and is empty when complete", () => {
    expect(missingAuthSettings({})).toEqual([
      "DATABASE_URL",
      "BETTER_AUTH_SECRET",
      "BETTER_AUTH_URL",
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "SUPER_ADMIN_EMAIL",
    ]);
    expect(
      missingAuthSettings({
        POSTGRES_URL: "postgres://x",
        BETTER_AUTH_SECRET: "s",
        BETTER_AUTH_URL: "https://x",
        GOOGLE_CLIENT_ID: "i",
        GOOGLE_CLIENT_SECRET: "c",
        SUPER_ADMIN_EMAIL: "a@valify.me",
      }),
    ).toEqual([]);
  });
});

describe("dev user", () => {
  it("is ignored in production builds", () => {
    expect(devUser({ NODE_ENV: "production", PP_DEV_USER: "a@valify.me" })).toBeNull();
  });

  it("reads email and role in development", () => {
    expect(devUser({ NODE_ENV: "development", PP_DEV_USER: "a@valify.me:viewer" })).toEqual({ email: "a@valify.me", role: "viewer" });
    expect(devUser({ NODE_ENV: "development", PP_DEV_USER: "a@valify.me" })).toEqual({ email: "a@valify.me", role: "super" });
  });
});

describe("sessions and redirects", () => {
  it("ends sessions older than 90 days", () => {
    const now = new Date("2026-12-21T00:00:00Z");
    expect(sessionTooOld(new Date("2026-09-01T00:00:00Z"), now)).toBe(true);
    expect(sessionTooOld(new Date("2026-12-01T00:00:00Z"), now)).toBe(false);
  });

  it("keeps the next path on this site", () => {
    expect(safeNextPath("/failures?env=stage")).toBe("/failures?env=stage");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("/sign-in")).toBe("/");
    expect(safeNextPath("/api/auth/x")).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
  });
});
