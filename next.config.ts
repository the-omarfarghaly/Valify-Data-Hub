import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the Google client out of the bundler; it only runs on the server.
  serverExternalPackages: ["@google-cloud/bigquery"],
  // The Journey page reads its snapshot and SQL files at runtime; ship them with its functions.
  outputFileTracingIncludes: {
    "/journey": ["./data/journey/snapshot-*.json", "./sql/journey/summary_read.sql"],
    "/journey/**": ["./data/journey/snapshot-*.json", "./sql/journey/summary_read.sql"],
  },
};

export default nextConfig;
