# QA1-A10 安全依赖修复候选

日期：2026-10-09。独占分支 `codex/qa1-a10-security-patches`，工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a10`，基线 `daf1462b3b268e24d0e08176340c15fbf6c366f4`；生产与哨兵提交 `58d230b9fb470ee00db77da9d6264107abc29f76`。下述门禁运行于该提交对应的同一源码/锁文件内容，提交仅固定已验证内容。生产修复作者与原审计作者分离；本文为作者交付证据，独立裁决与合并由主持人执行。

## 修复与责任边界

按 `FULL-QA-DEPENDENCY-AUDIT.md` 指定的官方公告补丁下限，固定 Web/API 直接版本，并以主版本限定的根 `pnpm.overrides` 覆盖共享与传递依赖。未扩大开发依赖更新，Ajv 6 的开发依赖解析保留原主版本。

| 包 | 基线实际解析 | 候选实际解析 |
|---|---|---|
| next | 16.3.1 | 16.3.8 |
| fastify | 5.8.5 | 5.12.5 |
| ajv（8.x） | 8.17.1、8.18.0 | 8.18.0 |
| sharp | 0.35.3 | 0.35.5 |
| source-map-js | 1.2.1 | 1.2.2 |
| undici | 6.28.0、7.29.0 | 6.28.1、7.29.1 |
| fast-uri | 3.1.5、4.1.2 | 3.1.8、4.1.5 |

锁文件由官方 registry 安装实际生成，包含对应 Next SWC、sharp 原生二进制与 libvips 更新，以及同版本重复解析合并。React 19.2.8、Playwright 1.59.0 保持既有解析。Next 配置、Web/API 业务代码、旧测试、共享包 manifest 与冻结契约目录均无作者改动。

全部交付文件限定为 `apps/web/package.json`、`apps/api/package.json`、根 `package.json`、`pnpm-lock.yaml`、新 `apps/web/app/__tests__/qa1-a10-security-lock.test.ts` 及本报告。

## 官方来源与兼容性

实施前读取本树 `AGENTS.md`、PRD、Frontend/Backend TRD、冻结报告、原依赖审计，以及已安装 Next 的 `docs/01-app/03-api-reference/05-config/01-next-config-js/webpack.md`、`docs/01-app/02-guides/upgrading/version-16.md`、`docs/01-app/01-getting-started/17-deploying.md`。保留现有 webpack、ESM extensionAlias 与 standalone 配置。

直接核验 [Next 官方 Windows RCE 公告](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36)，没有执行危险利用。对上表九个具体版本分别运行 `pnpm view <package>@<version> version engines peerDependencies optionalDependencies --registry=https://registry.npmjs.org --json`，均 exit0 且版本存在。Next/sharp 要求 Node >=20.9，Undici 6 要求 >=18.17，Undici 7 要求 >=20.18.1；本机实际 Node v25.6.1、pnpm 10.5.2 满足。Next 的 React/Playwright peers 与当前安装兼容；其余响应未声明额外 engine/peer 阻塞。

## 审计与锁文件验证

所有网络依赖命令使用命令级官方 npm registry，未修改用户或全局配置。

- `pnpm install --registry=https://registry.npmjs.org`：exit0。
- `pnpm install --frozen-lockfile --offline`：exit0，lock up to date，证明候选锁可冻结复装。
- `pnpm audit --prod --registry=https://registry.npmjs.org --json`：真实 exit0，172 production dependencies，`advisories={}`，`muted=[]`，info/low/moderate/high/critical 全部为 0。未 ignore、降级阈值或关闭检测。JSON 存本机临时目录，不提交缓存。
- 新安全哨兵覆盖上表全部锁解析及 Web/API 实际直接安装版本。基线 9 红 / 1 绿（exit1），升级后 10/10 绿（exit0）。固定补丁下限哨兵用于防止此次依赖回退，实时公告检测仍由上述审计承担。
- `packages/contracts` 全部 337 个 tracked 文件安装前后 SHA-256 逐项相同。原始按文件名排序 JSON 摘要 SHA-256：`2bf654309048cd7406e6299ca50f6d27c8ef1aca983ddf5fb4cdae9424b5a463`。

## 门禁记录

`$env:TURBO_FORCE='true'; pnpm run check`：完整串行五阶段真实 exit0，各阶段均 `cache bypass, force executing`，成功任务与缓存如下：

| 阶段 | 成功任务 / 总任务 | 缓存命中 |
|---|---:|---:|
| lint | 9/9 | 0 |
| typecheck（含构建依赖） | 16/16 | 0 |
| test（含构建依赖） | 16/16 | 0 |
| test:contract（含构建依赖） | 9/9 | 0 |
| build | 8/8 | 0 |

全仓测试：Web 522、API 112、extension 77、domain 196、local-data 156、mock-server 58、ui 43、contract-client 28 全通过。API 契约测试 67/67。Web Next 16.3.8 production webpack 构建、API tsc、extension Chrome/Edge 构建与权限/生成审计均 exit0。Turbo 在 Windows standalone 收集后提示 picocolors 链接名过长 IO warning，但完整退出码为 0；未修改 Next 配置处理该非失败提示。

额外只读契约门禁依次执行：`pnpm --filter @jdlens/contracts run lint`（12 APIs/107 schemas）、`run validate`（107 schemas/118 fixtures）、`run check:breaking`，均 exit0。为保持冻结目录零写，不执行会重新写冻结产物的 `contracts:check` 中 generate 子步骤。`pnpm --filter @jdlens/contract-client run check:drift`（108 sources）与 `run check:determinism`（111 generated files 两次 byte-identical、git diff empty）均 exit0。所有门禁后 337 个冻结文件 SHA-256 仍逐项相同。

完整根 production build 退出后，串行 `pnpm --filter @jdlens/web run build:e2e`：真实 exit0，Next 16.3.8 webpack compile/type/19 静态页与路由构建通过。没有并发 Next 构建锁冲突。主持人明确要求作者不再增加浏览器：固定 3100/4010 由主持人/其他独立作者占用，本作者没有启动服务器、占用或关闭他人进程；实际浏览器与组合主线门禁留待主持人独立运行。

## 后续独立验收

本树基线尚不含 QA1-A09 生产修复；不在依赖任务中修补其业务或修改原红测。主持人安排已复审修复的组合及最终浏览器回归。作者不记录 PASS/REVIEWED，不自行合并、推送、部署或发布。

## 独立复审后的 libc 元数据收口

主持人发现官方 registry 重生成的锁同时删除了 Linux 原生包的 `libc` 平台选择字段。按再次授予的独占范围定向修正：相对首轮候选 `82c05e235c3d998ddc34814977c83d11d7982b1e`，锁文件仅新增 47 行 `libc: [glibc]` / `libc: [musl]`；未变更任何版本、integrity、CPU/OS、依赖或 snapshot 解析。

- 同名同版本的 27 个 package block：canvas 5、lzma 1、rollup 13、tailwind oxide 4、lightningcss 4。精确保留基线原字段，并逐 block 证明与 `daf1462` 完全一致。该基线不存在需要恢复的 oxc-parser package block。
- 新版本 Linux 包 20 个：sharp 0.35.5 的 8 个、libvips 1.3.4 的 8 个、Next SWC 16.3.8 的 4 个。逐个执行 `pnpm view <exact-package-version> libc cpu os dist.integrity --registry=https://registry.npmjs.org --json`，全部 exit0；确认候选 CPU/OS/integrity 与官方一致，仅按各新版本官方响应补缺失 `libc`，未盲抄旧版本元数据。
- 最终 `pnpm install --frozen-lockfile --offline` exit0，整个锁文件安装前后 SHA-256 相同，47 行全部保留；没有自动删除字段的现象。
- 最后重跑安全哨兵 10/10 exit0、官方 `pnpm audit --prod --registry=https://registry.npmjs.org --json` exit0（172 dependencies，各级别 0，`advisories={}` / `muted=[]`）、契约 lint/validate（107 schemas、118 fixtures）/breaking 与客户端 drift（108 sources）全部 exit0。冻结 337 文件最终 SHA-256 仍逐项相同。

本轮元数据修正未重复前节昂贵 FORCEcheck/build:e2e，前节完整结果对应首轮提交内容；主持人将在最终组合候选执行全门禁和浏览器。Linux/Docker 实际安装与运行 **NOT RUN**，没有据 Windows 安装宣称 Linux 行为已验收。此次仅锁元数据与本报告变化，没有扩大业务或冻结契约范围。
