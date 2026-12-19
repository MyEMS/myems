#!/bin/sh
set -eu

template=/etc/nginx/nginx.docker.conf
output=/etc/nginx/nginx.conf

if [ ! -f "$template" ]; then
    exit 0
fi

# A read-only bind mount of nginx.conf cannot be replaced; keep the mount.
if [ -e "$output" ] && [ ! -w "$output" ]; then
    echo "myems-admin-next: using mounted $output"
    exit 0
fi

upstream="${MYEMS_API_UPSTREAM:-http://host.docker.internal:8000/}"
case "$upstream" in
    */) ;;
    *) upstream="${upstream}/" ;;
esac

if ! printf '%s\n' "$upstream" | grep -Eq '^https?://[A-Za-z0-9._-]+(:[0-9]+)?/$'; then
    echo "myems-admin-next: invalid MYEMS_API_UPSTREAM: $upstream" >&2
    exit 1
fi

sed "s|__MYEMS_API_UPSTREAM__|${upstream}|g" "$template" > "$output"
echo "myems-admin-next: proxy /api to ${upstream}"
