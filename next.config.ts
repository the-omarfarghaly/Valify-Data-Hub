import type { NextConfig } from "next";

const JOURNEY_FILES = ["./data/journey/snapshot-*.json", "./data/journey/names.json", "./data/journey/product-bundles.json", "./sql/journey/*.sql"];

const nextConfig: NextConfig = {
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
