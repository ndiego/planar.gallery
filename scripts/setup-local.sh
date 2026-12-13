#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
site="$(cd local/site && pwd -P)"
studio --version
sh scripts/sync-local.sh
node scripts/seed-local.mjs
wp_local() {
  studio wp --path "$site" "$@"
}
wp_local option update blogname 'Planar Gallery'
wp_local option update blog_public 0
wp_local plugin activate planar-collection
wp_local theme activate planar-gallery
wp_local rewrite structure '/%postname%/'
scratch="$(mktemp -d "$site/pg-import.XXXXXX")"
trap 'rm -f "$scratch/import.php" "$scratch/pg-seed.json"; rmdir "$scratch"' EXIT
cp scripts/import.php local/pg-seed.json "$scratch/"
wp_local eval-file "${scratch##*/}/import.php" "${scratch##*/}/pg-seed.json"
