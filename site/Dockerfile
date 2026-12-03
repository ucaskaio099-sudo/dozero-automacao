# Site estático "Acolhimento Brasil" servido com Caddy no Railway.
# O Railway injeta a porta em $PORT; o Caddyfile escuta nela.
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY index.html /srv/index.html
COPY assets /srv/assets

EXPOSE 80
