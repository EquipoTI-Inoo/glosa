import type { NextConfig } from "next";
import { robotsHeaderRules, wwwRedirectRules } from "./src/lib/seo/http-rules";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["unpdf", "mammoth", "docx", "pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return robotsHeaderRules();
  },
  async redirects() {
    return wwwRedirectRules();
  },
};

export default nextConfig;
