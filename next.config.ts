import { createHash } from "node:crypto";
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import type { NextConfig } from "next";

// Pictures keep their names when they are drawn again, and caches hold them: old pictures under new code showed him lying on his side.
// So the page asks for copies in a folder named after what is in them (lib/pictureUrl.ts), which browsers may keep for a year (netlify.toml).
// A picture changed while `next dev` runs shows after a restart.
const names = [
  "kofi-badge.png",
  ...readdirSync("public/desk").filter((name) => /^(peek-|home-|webdev200)/.test(name)).map((name) => `desk/${name}`),
  ...readdirSync("public/projects").map((name) => `projects/${name}`),
];
const hash = names.reduce((sum, name) => sum.update(name).update(readFileSync(`public/${name}`)), createHash("sha1")).digest("hex").slice(0, 8);
const pictures = `/v/${hash}`;
if (!existsSync(`public${pictures}`)) {
  rmSync("public/v", { recursive: true, force: true });
  for (const name of names) cpSync(`public/${name}`, `public/v/part/${name}`);
  renameSync("public/v/part", `public${pictures}`); // never half of them under the real name
}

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
