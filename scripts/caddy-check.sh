#!/usr/bin/env bash
# Serve dist/ with the deploy's own Caddyfile in the Caddy image and check
# what a reader with no JavaScript gets: song pages with their lyrics, the
# text files with their types, a 404 for a text file that is not there, and
# the app shell for a client route. CI runs it after the build; locally it
# needs Docker and a built dist/.
#
#   pnpm build && scripts/caddy-check.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${CADDY_CHECK_PORT:-8089}"
NAME="fire-and-water-caddy-check"
BASE="http://127.0.0.1:${PORT}"

docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" -p "${PORT}:8080" \
  -v "${ROOT}/deploy/railway/Caddyfile:/etc/caddy/Caddyfile:ro" \
  -v "${ROOT}/dist:/srv:ro" caddy:2-alpine >/dev/null
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT

for _ in $(seq 1 30); do
  curl -fs -o /dev/null "${BASE}/robots.txt" && break
  sleep 1
done

failed=0
# check <path> <status> <content type prefix> [text the body must contain]
check() {
  local path="$1" want_status="$2" want_type="$3" want_text="${4:-}"
  local body headers status type
  body="$(mktemp)"
  headers="$(curl -s -D - -o "$body" "${BASE}${path}")"
  status="$(printf '%s' "$headers" | head -1 | awk '{print $2}')"
  type="$(printf '%s' "$headers" | tr -d '\r' | awk -F': ' 'tolower($1)=="content-type"{print $2}')"
  if [ "$status" != "$want_status" ] || [[ "$type" != "$want_type"* ]] ||
    { [ -n "$want_text" ] && ! grep -qF -- "$want_text" "$body"; }; then
    echo "FAIL ${path}: ${status} ${type} (wanted ${want_status} ${want_type} ${want_text})"
    failed=1
  else
    echo "ok   ${path}: ${status} ${type}"
  fi
  rm -f "$body"
}

check /lyrics/fire 200 'text/html' 'You lit the fire'
check /lyrics/fire/ 200 'text/html' 'You lit the fire'
check / 200 'text/html' 'data-static="home"'
check /albums 200 'text/html' 'data-static="home"'
check /llms.txt 200 'text/plain; charset=utf-8' '/songs/fire.md'
check /llms-full.txt 200 'text/plain; charset=utf-8' 'You lit the fire'
check /songs.json 200 'application/json; charset=utf-8' 'You lit the fire'
check /songs/fire.md 200 'text/markdown; charset=utf-8' 'You lit the fire'
check /sitemap.xml 200 'text/xml' '/lyrics/fire'
check /robots.txt 200 'text/plain; charset=utf-8' 'Sitemap:'
check /manifest.webmanifest 200 'application/manifest+json'
check /songs/no-such-song.md 404 ''
check /no-such-file.txt 404 ''
check /no-such-file.json 404 ''

exit "$failed"
