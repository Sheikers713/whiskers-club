import type { MetadataRoute } from "next";
import { indexingAllowed, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Open to search engines unless ALLOW_INDEXING=false (keep that on temporary domains).
export default function robots(): MetadataRoute.Robots {
  if (!indexingAllowed()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // Application forms are not blocked here: crawlers must open them to see their noindex.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/files"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
