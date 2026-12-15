# Deploy do site estático (pasta site/) no Railway, a partir da raiz do repo.
# Caddy serve o site; site/api/server.py guarda os leads (rotas /api/*).
FROM caddy:2-alpine
RUN apk add --no-cache python3 py3-pip && pip3 install --no-cache-dir --break-system-packages pg8000==1.31.2 scramp==1.4.5
COPY site/Caddyfile /etc/caddy/Caddyfile
COPY site/api /app/api
COPY site/start.sh /start.sh
COPY site/index.html /srv/index.html
COPY site/assets /srv/assets
EXPOSE 80
CMD ["sh", "/start.sh"]
