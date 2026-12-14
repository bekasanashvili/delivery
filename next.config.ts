import type { NextConfig } from "next";

// Every page here depends on the signed-in user or live DB data, so we use the
// classic fully-dynamic rendering model instead of Cache Components.
const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
