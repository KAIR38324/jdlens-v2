# syntax=docker/dockerfile:1
FROM node:22.13.1-alpine3.21 AS build
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/contract-client/package.json packages/contract-client/package.json
RUN pnpm install --frozen-lockfile --filter @jdlens/api... 
COPY apps/api apps/api
COPY packages/contracts packages/contracts
COPY packages/contract-client packages/contract-client
RUN pnpm --filter @jdlens/api run build \
  && pnpm --filter @jdlens/api deploy --legacy --prod /out

FROM node:22.13.1-alpine3.21 AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup --system --gid 10001 jdlens && adduser --system --uid 10001 --ingroup jdlens jdlens \
  && mkdir -p /tmp/jdlens && chown jdlens:jdlens /tmp/jdlens
COPY --from=build --chown=jdlens:jdlens /out /app/apps/api
# The contract is loaded at runtime and is not user data.
COPY --from=build --chown=jdlens:jdlens /workspace/packages/contracts /app/packages/contracts
USER 10001:10001
EXPOSE 3001
CMD ["node", "apps/api/dist/server.js"]
