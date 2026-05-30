import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/generate": ["./knowledge/**/*", "./styles/**/*"],
  },
};

export default nextConfig;
