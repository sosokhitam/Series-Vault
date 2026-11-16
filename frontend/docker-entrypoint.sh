set -e

LOCK_HASH="$(sha256sum package-lock.json | awk '{print $1}')"
STAMP="node_modules/.lock-hash"

if [ ! -f "$STAMP" ] || [ "$(cat "$STAMP")" != "$LOCK_HASH" ]; then
  npm ci
  printf '%s' "$LOCK_HASH" > "$STAMP"
fi

exec "$@"
