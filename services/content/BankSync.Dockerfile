FROM node:20-bookworm-slim AS formulas
WORKDIR /opt/formulas
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund katex@0.18.4

FROM python:3.12-slim-bookworm AS bank
ENV PYTHONUNBUFFERED=1 NODE_PATH=/opt/formulas/node_modules
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl libstdc++6 tzdata \
    && rm -rf /var/lib/apt/lists/*
COPY --from=formulas /usr/local/bin/node /usr/local/bin/node
COPY --from=formulas /opt/formulas/node_modules /opt/formulas/node_modules
COPY shared/schemas /opt/sfc/schemas
COPY services/content/pyproject.toml /app/
RUN python -c "import tomllib; p=tomllib.load(open('pyproject.toml','rb'))['project']; print(*[x for x in p['dependencies'] if x != 'sfc-schemas'], *p['optional-dependencies']['bank'], sep='\n')" > /tmp/requirements.txt \
    && pip install --no-cache-dir /opt/sfc/schemas -r /tmp/requirements.txt
COPY services/content /app
CMD ["python", "-m", "app.sync_bank", "--every", "604800"]

FROM bank AS variant-import
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/chromium
RUN pip install --no-cache-dir playwright==1.56.0 \
    && python -m playwright install --with-deps --only-shell chromium \
    && rm -rf /var/lib/apt/lists/*
CMD ["python", "-m", "app.daily_import", "variants", "/var/cache/variant-import"]

FROM bank AS task-bank
