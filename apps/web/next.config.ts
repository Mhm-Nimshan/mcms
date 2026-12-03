import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @mcms/shared ships compiled CommonJS from the workspace; transpile it into
  // the bundle so the deployed server needs no copy of it in node_modules.
  transpilePackages: ["@mcms/shared"],
};

export default nextConfig;
