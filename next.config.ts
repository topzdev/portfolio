import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

// His pictures keep their names when they are drawn again, and caches hold one for a day or more: old pictures under new code showed him
// lying on his side. This goes in their addresses, so a new drawing is a new address.
const pictures = readdirSync("public/desk")
  .filter((name) => name.startsWith("peek-"))
  .reduce((hash, name) => hash.update(readFileSync(`public/desk/${name}`)), createHash("sha1"))
  .digest("hex")
  .slice(0, 8);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_PICTURES: pictures },
  // The desk design was at /draft before it became the home page.
  redirects: async () =>
    ["", "/setup", "/work"].map((page) => ({ source: `/draft${page}`, destination: page || "/", permanent: true })),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/topzdev/image/upload/**",
      },
    ],
  },
};

export default nextConfig;
