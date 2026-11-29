# syntax=docker/dockerfile:1.4
FROM node:24-bookworm-slim

ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl tini \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system dot-bridge \
  && useradd --system --gid dot-bridge --home-dir /var/lib/dot-bridge --shell /usr/sbin/nologin dot-bridge \
  && install -d -m 0700 -o dot-bridge -g dot-bridge /var/lib/dot-bridge

WORKDIR /opt/dot-bridge

COPY package.json package-lock.json components.lock.json source-revision.txt LICENSE README.md README.en.md ./
COPY vendor/ ./vendor/
COPY bin/ ./bin/
COPY src/ ./src/
COPY scripts/ ./scripts/
COPY test/ ./test/
COPY examples/ ./examples/
COPY docs/ ./docs/

RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
  && npm run check \
  && chmod -R a+rX,go-w /opt/dot-bridge

USER dot-bridge
VOLUME ["/var/lib/dot-bridge"]

ENTRYPOINT ["tini", "--", "node", "scripts/docker-entrypoint.mjs"]
CMD ["run", "--config", "/var/lib/dot-bridge/bridge.json", "--confirm-live"]
