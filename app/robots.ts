import type { MetadataRoute } from "next";

/** Internal tool: no search engine may list any page. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
