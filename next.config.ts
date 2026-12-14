import type { NextConfig } from "next";

// Every page here depends on the signed-in user or live data, so we use the
// classic fully-dynamic rendering model instead of Cache Components.
const nextConfig: NextConfig = {
  // Ship data.json with every server function (it's read at runtime with fs).
  outputFileTracingIncludes: { "/**": ["./data.json"] },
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
