#!/bin/sh
# API de leads em segundo plano (reinicia sozinha se cair) + Caddy na frente.
( while true; do python3 /app/api/server.py; echo "api de leads caiu, reiniciando"; sleep 2; done ) &
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
