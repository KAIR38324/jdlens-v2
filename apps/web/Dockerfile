# syntax=docker/dockerfile:1
# JDLens Web（Next.js 16，output: "standalone"）多阶段构建（M5-FE-A05 / NFR-07）。
# 构建上下文必须是仓库根（docker-compose.yml: build.context = "."）。
#
# 生产构建：不注入任何 E2E / mock 场景开关；API 默认走同源反代
# （NEXT_PUBLIC_JDLENS_API_BASE 留空）。
FROM node:22.13.1-alpine3.21 AS build
WORKDIR /workspace
RUN corepack enable
# 仅先拷贝 manifests，最大化依赖层缓存命中率。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/contract-client/package.json packages/contract-client/package.json
COPY packages/domain/package.json packages/domain/package.json
COPY packages/local-data/package.json packages/local-data/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN pnpm install --frozen-lockfile --filter @jdlens/web...
# 工作区包以 TS 源码形式分发（transpilePackages），需要完整源码。
COPY packages/contracts packages/contracts
COPY packages/contract-client packages/contract-client
COPY packages/domain packages/domain
COPY packages/local-data packages/local-data
COPY packages/ui packages/ui
COPY apps/web apps/web
RUN pnpm --filter @jdlens/web run build

FROM node:22.13.1-alpine3.21 AS runtime
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
RUN addgroup --system --gid 10001 jdlens && adduser --system --uid 10001 --ingroup jdlens jdlens
# standalone 产物按 monorepo 布局镜像：server.js 位于 apps/web/ 下。
COPY --from=build --chown=jdlens:jdlens /workspace/apps/web/.next/standalone ./
COPY --from=build --chown=jdlens:jdlens /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=jdlens:jdlens /workspace/apps/web/public ./apps/web/public
USER 10001:10001
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
