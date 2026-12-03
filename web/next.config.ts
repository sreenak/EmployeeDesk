import type { NextConfig } from "next";

// The browser only ever talks to this Next.js app; /api/* is proxied to the
// Rails API, so there is one origin and no CORS. API_URL is read at build
// time (rewrites are compiled into the build).
const apiUrl = process.env.API_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
