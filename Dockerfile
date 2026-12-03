# Deploy do site estático (pasta site/) no Railway, a partir da raiz do repo.
FROM caddy:2-alpine
COPY site/Caddyfile /etc/caddy/Caddyfile
COPY site/index.html /srv/index.html
COPY site/assets /srv/assets
EXPOSE 80
