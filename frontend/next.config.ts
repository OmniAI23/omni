import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: 'export', // Commented out for dev to allow rewrites
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://0.0.0.0:8080/api/:path*',
      },
    ];
  },
};

export default nextConfig;
