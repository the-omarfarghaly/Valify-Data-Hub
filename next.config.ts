import type { NextConfig } from "next";

const JOURNEY_FILES = ["./data/journey/snapshot-*.json", "./data/journey/names.json", "./data/journey/product-bundles.json", "./sql/journey/*.sql"];

/**
 * Security headers on every response (auth plan, 2026-12-21).
 * - frame-ancestors 'none' and X-Frame-Options DENY: no other site can embed Product Pulse in a frame
 *   (stops embedding and clickjacking).
 * - form-action 'self' and base-uri 'self': forms and relative links cannot be pointed elsewhere.
 * - HSTS: browsers only use HTTPS for this site.
 * - Referrer-Policy same-origin: other sites never see Product Pulse URLs (filters can name clients).
 *   Not no-referrer: that makes browsers send "Origin: null" on our own POSTs, which breaks sign-in.
 * - X-Robots-Tag: search engines do not list any page.
 */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Keep the Google client out of the bundler; it only runs on the server.
  serverExternalPackages: ["@google-cloud/bigquery"],
  // The Journey page reads its snapshot and SQL files at runtime; ship them with its functions.
  // The live source (D-21) also runs the snapshot SQL files, from the pages and the weekly cron route.
  outputFileTracingIncludes: {
    "/journey": JOURNEY_FILES,
    "/journey/**": JOURNEY_FILES,
    "/api/journey/**": JOURNEY_FILES,
  },
};

export default nextConfig;
