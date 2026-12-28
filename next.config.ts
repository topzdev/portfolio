import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
