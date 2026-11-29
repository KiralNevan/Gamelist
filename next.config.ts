import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MVP uses the dynamic rendering model; caching is a post-MVP optimization.
  cacheComponents: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "media.rawg.io", pathname: "/**" },
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/**" },
    ],
  },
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
