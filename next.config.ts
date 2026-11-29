import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the Google client out of the bundler; it only runs on the server.
  serverExternalPackages: ["@google-cloud/bigquery"],
};

export default nextConfig;
