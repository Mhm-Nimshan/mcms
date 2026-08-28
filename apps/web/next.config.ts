import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mcms/shared"],
  // Self-contained server.js output (only the deps actually used, no
  // symlinked workspace node_modules) — required for deploying to hosts
  // that don't understand pnpm workspaces, e.g. cPanel's Node.js Selector.
  output: "standalone",
};

export default nextConfig;
