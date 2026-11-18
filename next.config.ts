import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  /* Indicateur de dev déplacé en haut à droite pour ne pas masquer le dock mobile */
  devIndicators: {
    position: "top-right",
  },
};

export default nextConfig;
