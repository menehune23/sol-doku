#!/bin/sh
# Stamp the next semver release into index.html and version.json.
# Run once per prod release, not per staging build (staging serves no-cache).
# Usage: bump_version.sh [patch|minor|major]   (default: patch)
set -e
cd "$(dirname "$0")/../static"
cur=$(sed -E 's/.*"v":"([^"]*)".*/\1/' version.json)
case "$cur" in *.*.*) ;; *) cur=1.0.0; set -- none ;; esac
IFS=. read -r major minor patch <<EOF
$cur
EOF
case "${1:-patch}" in
  major) major=$((major + 1)); minor=0; patch=0 ;;
  minor) minor=$((minor + 1)); patch=0 ;;
  patch) patch=$((patch + 1)) ;;
esac
v="$major.$minor.$patch"
sed -i -E "s#\?v=[0-9.]+[a-z]*#?v=$v#g; s#(id=\"version\"[^>]*aria-label=\"Version )[0-9.]+#\1$v#; s#(id=\"version\"[^>]*>v)[0-9.]+#\1$v#" index.html
printf '{"v":"%s"}\n' "$v" > version.json
echo "$v"
