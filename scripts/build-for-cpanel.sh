#!/usr/bin/env bash
# Builds both apps for deployment to a host that doesn't understand pnpm
# workspaces (e.g. cPanel's Node.js Selector). Run this ON THE SERVER over
# SSH/Terminal, not on your laptop — native deps (Prisma's query engine,
# Next's optional `sharp`) are platform-specific and must be built where
# they'll actually run.
set -euo pipefail
cd "$(dirname "$0")/.."

pnpm --filter @mcms/shared run build
pnpm --filter @mcms/api run build
pnpm --filter @mcms/web run build

# Next's standalone output traces only the modules actually imported and
# omits static assets/public files — copy them in by hand.
rm -rf apps/web/.next/standalone/apps/web/.next/static
cp -r apps/web/.next/static apps/web/.next/standalone/apps/web/.next/static
if [ -d apps/web/public ]; then
  rm -rf apps/web/.next/standalone/apps/web/public
  cp -r apps/web/public apps/web/.next/standalone/apps/web/public
fi

echo ""
echo "Build complete. Point cPanel's Node.js apps at:"
echo "  API : apps/api                              (startup file: dist/main.js)"
echo "  Web : apps/web/.next/standalone/apps/web     (startup file: server.js)"
