import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * The dev server rejects cross-origin requests for /_next/* assets, which
   * breaks tunnels (Cloudflare quick tunnels, localtunnel) used to show the
   * site to someone else from a laptop. Dev-only — has no effect on a build.
   */
  allowedDevOrigins: [
    "*.trycloudflare.com",
    "*.loca.lt",
    "*.ngrok-free.app",
    "*.ngrok.io",
  ],
};

export default nextConfig;
