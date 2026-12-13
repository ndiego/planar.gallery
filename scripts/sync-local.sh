#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
site="local/site/wp-content"
test -d "$site/themes"
mkdir -p "$site/themes/planar-gallery" "$site/plugins/planar-collection"
cp -R theme/planar-gallery/. "$site/themes/planar-gallery/"
cp -R plugin/planar-collection/. "$site/plugins/planar-collection/"
cp scripts/pg-mobile.html "$site/../pg-mobile.html"
