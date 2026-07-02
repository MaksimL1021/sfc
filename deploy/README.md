# Deployment

Single-origin site behind the server's system nginx (the gateway):

```
http://<server>/        → landing  (Next.js container, host :3000)
http://<server>/api/... → auth API (container, host :8080; /api stripped, FastAPI root_path=/api)
```

Internally the services stay separate (microservices); the gateway unifies them
into one site for the browser (no CORS, one URL).

## Containers

`docker-compose.prod.yml`: postgres + redis + auth + landing, all
`restart: unless-stopped`. Run on the server from `deploy/`:

```bash
cp .env.prod.example .env   # fill secrets; set AUTH_PORT/LANDING_PORT
docker compose -f docker-compose.prod.yml up -d --build
```

CI/CD: merging to `main` triggers `.github/workflows/deploy.yml`, which rsyncs the
repo to the server and runs the compose `up -d --build` over SSH. `deploy/.env` is
preserved (excluded from rsync).

## Gateway (nginx)

`nginx/sfc.conf` is the gateway config. It is NOT deployed by CD, so re-install it
on the server whenever `nginx/sfc.conf` changes (a stale copy makes `/api/*` 404
into the Next.js app):

```bash
~/sfc/deploy/install-gateway.sh   # cp + nginx -t + graceful reload
```

First-time install only (sets this as the default_server and drops the distro default):

```bash
sudo cp deploy/nginx/sfc.conf /etc/nginx/conf.d/sfc.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx   # restart, not reload, for default_server
```

Notes:
- The box also hosts an unrelated site (egesosite.ru) on :443 via Certbot — its
  server block is separate; do not modify it.
- A dedicated domain + HTTPS (Certbot) for this project can be added later.
