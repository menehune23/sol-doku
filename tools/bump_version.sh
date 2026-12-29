#!/bin/sh
# Stamp the version into index.html, print.html, sw.js, and version.json.
#   bump_version.sh [rc] [patch|minor|major]  Staging build: the next prerelease, e.g. 1.0.1-rc.3.
#                                             From a release it starts the next patch (or minor, major) at rc.1.
#   bump_version.sh release                   Prod release: drops the prerelease part, e.g. 1.0.1.
set -e
cd "$(dirname "$0")/../static"
cur=$(sed -E 's/.*"v":"([^"]*)".*/\1/' version.json)
base=${cur%%-*}
rc=0
case "$cur" in *-rc.*) rc=${cur##*-rc.} ;; esac
mode=${1:-rc}
[ "$mode" = rc ] && part=${2:-patch} || part=$mode
if [ "$mode" = release ]; then
  [ "$rc" -gt 0 ] || { echo "$cur is already a release" >&2; exit 1; }
  v=$base
elif [ "$rc" -gt 0 ] && [ -z "$2" ] && [ "$mode" = rc ]; then
  v="$base-rc.$((rc + 1))"
else
  IFS=. read -r major minor patch <<EOF
$base
EOF
  case "$part" in
    major) major=$((major + 1)); minor=0; patch=0 ;;
    minor) minor=$((minor + 1)); patch=0 ;;
    patch) [ "$rc" -gt 0 ] || patch=$((patch + 1)) ;;
    *) echo "unknown: $part" >&2; exit 1 ;;
  esac
  v="$major.$minor.$patch-rc.1"
fi
V='[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?'
sed -i -E "s#\?v=$V#?v=$v#g; s#(id=\"version\"[^>]*aria-label=\"Version )$V#\1$v#; s#(id=\"version\"[^>]*>v)$V#\1$v#" index.html
sed -i -E "s#\?v=$V#?v=$v#g" print.html
sed -i -E "s#^const V = \"$V\";#const V = \"$v\";#" sw.js
printf '{"v":"%s"}\n' "$v" > version.json
echo "$v"
