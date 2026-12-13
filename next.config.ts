import type { NextConfig } from "next";

// Static export: `npm run build` writes a fully static site to /out
// that you can host anywhere (Vercel, Netlify, GitHub Pages, S3...).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
