# Windows 桌面版与首发收尾设计

日期：2026-10-16（Asia/Shanghai）。状态：D0 方案候选，尚非桌面实现、独立接受或发布批准。

## 目标与权限

交付 Windows x64、按用户安装的首个 `2.0.0-alpha.0` 桌面预发布候选。用户双击程序即可使用既有求职工作台，不安装 Node、pnpm 或数据库。保留唯一事实母版、JD 逐提案审核、自定义原文组装与可选 AI、自动保存、CAS、事务、历史快照和旧备份兼容。

用户已授权计划、开发、独立复审、本地提交及经复审的本地合并。推送、tag、Release、公开仓库、部署、制品上传、付费签名和付费 Provider 调用仍须最终明确授权。视频、视频源码/说明、真实个人资料、真实 Key、安装包和运行证据不进入 Git 或安装资源。

权威依次为 PRD、获批决策、冻结契约、TRD、实现。完整恢复了交接必读 PRD/TRD/M0/CCR-13、主持手册、运营状态、版本及根文档；`packages/contracts` 的树身份必须维持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。本文件不更改产品范围或契约。

## D0 事实和证据边界

- 作者独占树：`C:/Users/KAIR/.codex/worktrees/windows-desktop/JDLENS-V2`，`codex/windows-desktop`，起点 `b415a1dc8966cd9d3855f76db461769c6fcb2ae8`。主持人在主仓完成全部 60 棵树实核；三棵历史脏树原样保留。
- Next 是 `16.3.8`。已读安装版 `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`。现 `next.config.ts` 已启用 standalone 与仓库根 tracing；不需要为桌面重写路由或变为静态导出。
- standalone 入口保留 monorepo 路径 `apps/web/server.js`；Next 不自动复制 `public`、`.next/static`。后两目录必须显式加入。
- API 的生产 `@jdlens/contract-client` 引用目前全为 `import type`，现有编译 JS 无运行时 TS workspace import。不能根据 manifest 的 TS exports 单独断言当前 API 不可移植；后续 SSE 共用领域验证器会新增精准 `@jdlens/domain/interview-report` 运行时依赖，届时必须重新验证生产依赖闭集。
- 根 Node 实测 `25.6.1`、pnpm `10.5.2`。开发机 Node 可行性不替代 Electron 内置 Node 和实际安装包验证。
- npm 官方 registry 精确版本查询：Electron `44.8.0`（engines Node >=22.12.0）、electron-builder `26.15.3`（>=14）、esbuild `0.28.2`（>=18），均 MIT；只核元数据，D0 未新增这些生产/构建依赖。主持人已核 Electron 官方支持期至 2027-03-02。锁定前还需相关官方文档和可达漏洞审计。
- D0 实际命令/退出码/资源收据在本文件末尾补齐；当前方案不能冒称已启动 Electron 或产出 Setup.exe。

## 运行结构与取舍

优先采用两个由主进程管理的 Electron `utilityProcess`：

1. Web utility：运行原 Next standalone `apps/web/server.js`，仅监听 `127.0.0.1` 的内部端口，携带正式构建的程序资源。它没有 API rewrite、业务数据或 Provider Key。内部 `/api/*` 与 `/health/*` 必须真实返回非 API 结果（404），不能绕过入口调用 Fastify。
2. Gateway utility：载入真实 Fastify `buildApp()`，`await app.ready()`，但不执行 Fastify `listen()`。唯一对外入口固定 `http://127.0.0.1:31873`；经过入口校验后，`/api/` 与 `/health/` 直接交给 `app.routing(req,res)`，其余转发给内部 Next。API 没有第二个可绕过认证的监听端口。

该结构复用 Next 官方 standalone 启动入口，避免为节约一个进程而长期依赖 Next 私有 `getRequestHandlers`。单 utility 的私有 API 组合仅可作 D0 探索；未经稳定性证据不作为生产首选。内部 Web 端口可以改变；用户资料 origin 不改变。内部端口选取竞争只能使启动失败或有界重试，不得连接已有未知服务。公开 31873 冲突时必须停止并显示恢复指引，不能自动改 origin 或终止未知进程。

前端 API base 在经过结构校验的桌面 bridge 存在时强制同源，忽略 localStorage 与构建期远端覆盖。桌面网络仅允许工作台 origin、内置静态资源及明确受控的请求；AI/抓取均经本机无状态 API 使用已有 Provider 安全策略。网页模式原覆盖能力保持。

## 精确资源布局

`apps/desktop` 构建生成 ignored `resources/runtime`，通过 electron-builder `extraResources` 携带到安装目录 `resources/runtime`。服务资源放在 ASAR 外，以保持动态 ESM、PDF.js 和原生 `.node` 的正常文件语义。

```text
resources/runtime/
  web/                         # apps/web/.next/standalone 的完整自含复制
    apps/web/server.js
    apps/web/package.json
    apps/web/.next/**           # 构建 server、manifest、BUILD_ID 等
    apps/web/.next/static/**    # 单独由生产 .next/static 复制
    apps/web/public/sw.js
    apps/web/public/fonts/pdf/{metrics.json,NotoSansSC-Regular.subset.ttf.z,
                              NotoSansSC-Bold.subset.ttf.z,OFL.txt,README.md}
    node_modules/**            # Next tracing 结果，symlink 目标必须自含
  api/
    apps/api/package.json
    apps/api/dist/**            # 只包含生产入口可达 JS，排除 test/eval/bench/helper
    apps/api/prompts/{api04,api06,api07,api08,api09,api10,api11,api12}/
      2.0.0-prompt.1/{system.md,rules.zh-CN.md,rules.en-US.md,
                      examples.json,provider-overrides.json}
    apps/api/node_modules/**    # pnpm deploy --legacy --prod 依赖闭集
    packages/contracts/manifest.json
    packages/contracts/errors/error-codes.v2.json
    packages/contracts/schemas/v2/*.json
    packages/contracts/schemas/v2.1/*.json
    # SSE集成后：@jdlens/domain/package.json 与 dist/packages/domain/src/
    # {interview-report,interview-report-facts}.js，通过精准compiled subpath消费
  THIRD-PARTY-NOTICES.txt
  components.json
  resources-manifest.json       # 相对路径、大小、SHA256，不含开发机绝对路径
```

API `import.meta.dirname` 的 `../prompts` 和 `../../../packages/contracts` 相对布局保持。API-13 递归载入结果 schema，两个 `ContractValidator` 又枚举整版 schema，所以携带两版 schema 全集而非只挑请求文件。fixtures、OpenAPI、baseline、源代码、评测报告都不是 API 生产必需资源。API部署生成的Windows CLI `.bin` 警告不据此判模块失败；正式stage剔除`.bin`、tests、evals和开发源。

D0已发现Windows standalone内junction直接指向原仓`node_modules/.pnpm`。简单解引用复制到`apps/web/node_modules/next`会破坏原pnpm相邻依赖解析，外置Next缺`@swc/helpers`。D0可用重定位的内部junction确认模块闭集，但正式安装资源必须采用无运行期symlink的物化布局（保留canonical包路径，在正确package context中物化相邻依赖，并对循环/同版本祖先去重）或其他经移动/安装路径验证的方案。仅把junction改为staging绝对路径不算可移植交付，也不能要求用户启用symlink权限；D2必须实测从最终安装路径运行。

PDF.js 动态导入 `pdfjs-dist/legacy/build/pdf.mjs`，并在 Node fake-worker 路径动态导入邻接 `pdf.worker.mjs`。必须携带其 `legacy/build`、`cmaps`、`standard_fonts`、`wasm`、需要的 decoder/ICC 资源和许可证，以及 `@napi-rs/canvas` 与锁定的 Windows x64 `.node` 组件；打包脚本校验真实解引用路径与本架构，不能只复制入口。当前 `file-parser.ts` 没显式设置 `cMapUrl`、`standardFontDataUrl`、`wasmUrl`；在该文件做最小本地路径适配，保持禁止网络/脚本/恶意文件的现有配置。缺资源须明确失败，不能用成功但空文本掩盖。

十五模板和备份 Worker 已由 webpack 编入 `.next` JS chunks，不另外复制 TS 模板或整个仓库。PDF Noto 子集、字体度量与 OFL 必须存在且 hash 可核。包中还须保留 PDF.js 标准字体及原生依赖各自许可，根 MIT 不代替第三方许可。

## 稳定数据身份与升级

固定 `appId=io.jdlens.desktop`、`productName=JDLens`、`app.setName("JDLens")`，在 ready 前固定 `userData=app.getPath("appData")/JDLens` 与 `sessionData=userData`；固定 `persist:jdlens-workbench-v2` partition 和 origin `http://127.0.0.1:31873`。启动前单实例锁，第二次启动聚焦现有窗口。测试只能使用明确的隔离 profile，生产不读取测试 profile 环境变量。

Dexie 的业务库与 secrets 库仍是唯一真值；不引入 SQLite、文件业务副本或服务端数据库。网页资料通过现有 ZIP 备份导入，不读取 Chrome/Edge 私有目录。安装位置变化或覆盖安装不能改变 appId/profile/partition/origin。默认卸载不删除用户资料，主动清空使用现有确认词和备份边界。

升级演练先向旧候选写入合成母版、自定义/JD版本、投递历史、面试和 Key，再覆盖安装新候选，比较全部业务对象/ID/revision/关系及密钥可用性；重启与卸载重装也比较。没有旧桌面正式版本时使用本轮两个真实候选构建，不把一次启动假装升级证明。干净用户/VM不可用时如实 NOT RUN。

## 本机入口与 Electron 权限

- Gateway 只绑定 IPv4 loopback；逐请求验证唯一、精确 `Host:127.0.0.1:31873`、Origin 缺省或精确工作台 origin（跨源一律拒绝）、每次启动随机 256-bit 应用会话头。校验在 Fastify/Next 之前，未经认证不解析业务正文、不转发请求。
- 会话凭据只在 main/utility 内存，通过父子 IPC 传递；不放 URL、Cookie、进程参数、继承环境、renderer global、Provider、日志、备份或诊断。Cookie 不区分端口，故不采用 cookie 作为会话凭据。
- 专属 Electron session 的 `webRequest.onBeforeSendHeaders` 仅为精确 gateway origin 添加会话头；外部请求不携带。配合 session 网络限制、导航/窗口限制和精确可信窗口身份，防止未受信网页继承凭据。其他浏览器、curl 和未知本机程序没有会话头时均拒绝。
- 窗口设置 `sandbox:true`、`contextIsolation:true`、`nodeIntegration:false`、`webSecurity:true`；禁用远程模块、任意 Node/文件/命令 IPC。permission request/check 默认拒绝；拒绝任意导航、新窗口、webview、下载自动执行和 file/javascript/custom scheme。
- 发布阶段通过锁定electron-builder的实际fuses配置关闭`RunAsNode`、`EnableNodeOptionsEnvironmentVariable`、`EnableNodeCliInspectArguments`，并读取最终EXE验证；不能仅依赖子进程白名单，因为父进程在main JS前可能已经读取这些环境/CLI。正式包不开放外部调试端口；支持时再启ASAR完整性/只加载ASAR并验证utility和资源可用。
- 外部帮助链接只有用户主动点击、经严格 URL/协议检查的 HTTPS 可调用系统浏览器；不暴露 renderer 任意 `openExternal` bridge。下载仅用户明确导出，由原文件名安全规则与受控保存动作处理。
- CSP 与网络限制以真实 Next生产资源验证；不以关闭 webSecurity、禁 sandbox、开放任意脚本/远程资源排除故障。

## Key 保护协议与兼容

与 Key 适配作者约定唯一窄 bridge：

```ts
type DesktopSecretResult =
  | { ok: true; value: string }
  | { ok: false; code: "SECRET_PROTECTION_UNAVAILABLE" | "SECRET_ENCRYPT_FAILED"
      | "SECRET_DECRYPT_FAILED" | "SECRET_INPUT_INVALID" };
// 此 version 是桥协议号，产品版本从根 manifest 构建植入。
window.jdlensDesktop = Object.freeze({
  version: 1,
  protect(value: string): Promise<DesktopSecretResult>,
  unprotect(ciphertext: string): Promise<DesktopSecretResult>,
});
```

main 每次操作验证 owner WebContents、主 frame 和固定 origin，Key 输入最大4096 UTF8字节，密文最大64KiB。`safeStorage.isEncryptionAvailable()` 为假时拒绝保存 Key，绝不回退明文；IPC/preload/renderer 只传静态错误码，不传原异常。错误后非 AI 业务继续可用，用户可重输或删除配置。本轮不扩大成另一套会话配置真值。

`packages/local-data` 使用可选注入 `SecretProtector`；网页路径保持兼容。桌面 secrets IDB 只保存密文、版本/保护标记和掩码，metadata 修改不解密。旧明文迁移先读取快照，事务外 IPC 加密，再以 CAS 全量原子写入；失败/坏密文不回退、不静默删除。Key不进入业务库/备份/URL/日志；Windows DPAPI 不承诺抵御同一已登录用户的所有恶意程序，也不宣称业务库加密。

## 生命周期、环境与恢复

状态为 `starting → ready → stopping → stopped`，故障进入 `failed`。main 获取单实例锁后创建受控启动页，启动Next utility并核就绪，再启动gateway；两者和资源验证就绪后才导航工作台。Next就绪必须由自有进程绑定后握手证明，不能只向预先选出的端口fetch成功就连接未知服务；端口获取竞态必须失败闭合。任何启动有有限总deadline，检查精确自有进程/端口；异常显示静态码、资料位置、重试/退出与备份指引。有限重试必须先回收该次全部自有进程；禁止无界重启。

关窗/quit/启动超时/任一服务崩溃统一触发停止：先停止接收新请求，Fastify beginShutdown/宽限/abortInFlight/close、关闭代理连接和Next；到deadline只终止应用自己持有的 utilityProcess，禁止按端口或进程名杀未知程序。实际测试主进程异常与 utility owner 退出是否产生孤儿，不能仅靠 API 文档推断。

构建与子进程环境使用白名单：Windows必要系统变量、受控temp、NODE_ENV=production、显式loopback Host/PORT/限额；移除代理、NODE_OPTIONS/NODE_PATH、Electron run-as-node、inspect、mock/E2E、Provider Key和其他开发变量。用户代理需求独立配置和验证，不继承开发机代理。测试入口由测试可执行项/脚本注入，不能留在正式包环境开关中。

## 写域与集成

| Owner | 独占写域 |
|---|---|
| 桌面作者 | `apps/desktop/**`，必要 `apps/api/src/file-parser.ts` 与对应解析测试，根 `package.json`/`pnpm-lock.yaml`/`.gitignore`/`turbo.json`，本两份计划；根锁仅该作者串行修改 |
| Key适配作者 | `packages/local-data/src/{types.ts,gateways/secrets.ts,db/secrets.ts,index.ts,__tests__/secrets.test.ts}`及新保护负例；Web `app/app/_lib/{runtime.ts,desktop-bridge.ts}`及tests、settings组件 `{ProviderConfigDialog.tsx,SettingsClient.tsx}`和`_lib/connection-diagnostics.ts` |
| SSE作者 | `packages/contract-client/src/{sse.ts,client.ts}`及tests；`packages/mock-server/src/server.ts`；domain `src/{interview-report.ts,interview-report-facts.ts,index.ts}`、`package.json`；API `{src/ai-m4.ts,src/interview-report-facts.ts,package.json}`；Web interview `_lib/interview-mock.ts`、相关tests、T21a E2E；API13轻联动 `resumes/assemble/_lib/assembly-ai.ts` |
| 首发资料作者/主持指定 | 根README/SECURITY/CHANGELOG，Web `app/{page.tsx,privacy/page.tsx,docs/page.tsx}`；`docs/desktop/**`、`.github/workflows/windows-desktop.yml`、许可证清单与候选报告 |
| 独立复审/QA | 独立树的审阅、有限负例、真实包/安装/升级证据；发现生产缺陷后交回生产owner，不自行修复或裁决 |

每名作者一个分支/树，不能共写；主仓运营快照与PASS/REVIEWED/merge仅主持维护。纯文档主持提交无需为追齐而rebase/reset桌面树。SSE领域提取有新的运行依赖，集成后由桌面作者串行重建锁/闭集，不改冻结Schema或fixtures。

## 验收和首发结论

D0仅资源可行性与计划。D1-D3逐批自测后，D4由独立复审者针对当前候选检查代码/缺资源/入口绕过/IPC/Key泄漏/取消迟到/重启升级，运行真实 packaged/installed Electron；作者计数与历史Web PASS不能替代独立接受。必要全仓无缓存检查、原完整browser和normal production重建均在精确候选与真正main执行，旧断言/性能/timeout/retry不降低。

R01–R14逐项记录候选SHA、环境、原生退出码、证据和PASS/FAIL/NOT RUN。T21a保留原负断言，修复后去掉expected-failure并真实转绿；ARCH-SSE-01加强首帧/requestId/终态，API-13专用client复用reportingFetch且保留捕获Key隔离。稳定全平台Web的原浏览器/Docker/读屏门槛不删除；本轮只可基于实证声称Windows预览候选。

最终本地交付未签名 `JDLens-2.0.0-alpha.0-x64-Setup.exe`、实际程序、SHA256SUMS、资源hash/依赖与许可证清单、中文安装/迁移/升级/卸载/故障说明、独立复审与主线接受报告。无签名不承诺无SmartScreen提示，不要求关闭Defender。干净VM、真实付费Provider、人工打印/读屏与发布下载链路缺环境时明确NOT RUN；先完成其余可执行项，再集中请用户确定发布名称/范围/渠道/签名和最终外部动作。

## D0 运行收据

受测生产源为起点 `b415a1dc8966cd9d3855f76db461769c6fcb2ae8`，Node `25.6.1`、pnpm `10.5.2`，Windows 11；生产文件/manifest/锁零修改，contracts tree保持。以下仅作者短程可行性证据，不能称桌面PASS。

| 命令/检查 | 原生码/实际结果 |
|---|---|
| `pnpm install --frozen-lockfile` | 0，50.5s，未升级依赖；原件 `temp/desktop-d0/install.log` |
| `pnpm --filter @jdlens/api run build` | 0，tsc编译；`api-build.log` |
| 清除API/mock/E2E变量后 `pnpm --filter @jdlens/web run build` | 0，Next 16.3.8正式webpack构建；`web-build.log` |
| `pnpm --filter @jdlens/api deploy --legacy --prod temp/desktop-d0/portable/apps/api` | 0；Windows acorn/jiti `.bin`警告保留在`api-deploy.log`，模块实跑另验 |
| 首次 `node temp/desktop-d0/prepare.mjs` + `probe.mjs` | prepare 0，解引用闭集38,142文件/745,287,534bytes/0link；probe 1，Next因`@swc/helpers`相邻依赖缺失退出；`first-failure-*.log/json`保留 |
| 调整为将standalone原仓junction映射到独立资源内部的有限重试 | 首次映射检查拒绝pnpm deploy的`@jdlens/api`自引用原仓链接；显式映射为本资源API根后prepare 0，8,707条文件/178,302,203bytes/236links，所有realpath留在闭集内 |
| 最终 `node temp/desktop-d0/probe.mjs` | 0，7组检查；中间一次脚本误假设动态移走字体应404，实际Next为500，改为必须非2xx后完整重跑；不改变任何产品断言 |

真正执行目录为 `C:/Users/KAIR/AppData/Local/Temp/JDLens-D0-0052f2e6-d620-4942-bdd8-a5659583e0d5`，离开所有源码树。Next自有进程Ready后 `/app/resumes`、真实static chunk、三份PDF资源均200；内部两个`/api/v2/*`路径和`/health/ready`均404。临时直接HTTP server把请求交给真实Fastify `app.routing`，Fastify自身`server.listening=false`；两个health200、合成PDF解析200且提取`Synthetic resume text`、API13 `{}`入口400且2.1.0 header。Prompt正常读取后移走`system.md`触发原`VALIDATION_SCHEMA`；字体移走返回非成功500；全新进程移走PDF.js worker触发`PARSE_FILE_CORRUPT`，恢复资源。对Fastify/Ajv/PDF.js/canvas真实解析路径核到本资源根；测试fetch守卫记录外部fetch 0（不是系统网络抓包证明）。finally关闭本次API/Next，61217/59857随后实际无监听。receipt的nextExit=null表示Next经脚本持有子进程的kill默认信号路径结束，脚本已等待exit事件，不能记作Next自然退出码0；退出后无监听核验另行完成。

原件 `temp/desktop-d0/{stage-receipt.json,probe-receipt.json,probe.log,next.log,first-failure-next.log}`。stage receipt SHA256 `89a64cad02b2b3534f1d199dc58d3030d0a1c8206336517889b963785ce633ab`，最终probe receipt `92f74509f3784b2a93a3ebd0295c4cb8c3031c793dac5a05b92e81a96daf185c`，最终probe log `464bad27c1c41158897d5c804b9f0ccd7abd61869c9bf33fdafaa4257bbd5732`（以原件Get-FileHash核对；日志只是辅助，receipt为主要机器记录）。

明确未解决/未运行：236内部绝对junction仅证明当前资源根闭合，移动/NSIS路径可移植布局仍是D2必过；PDF真实解析有`standardFontDataUrl`未配置警告，D2必须补路径；本短程不含中文/多页/真实DOCX、缺schema启动、Electron内置Node、会话鉴权、IPC/Key保护、真实UI、安装/升级、全仓/原browser或独立QA，全部NOT RUN。D0没有安装Electron新依赖、不产生EXE、不宣称LOCAL TRIAL READY；按有限边界停止，后续依已列计划实现。
