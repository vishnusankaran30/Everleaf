import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true }, // Cloudinary does all image transformation (free plan friendly)
  serverExternalPackages: ["pdf-lib"],
};

export default nextConfig;
