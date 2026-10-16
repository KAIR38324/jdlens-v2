# Windows Desktop Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 交付无需开发环境的 Windows x64 安装版、资料/Key 安全和有限首发候选材料，完成独立复审与主线接受。

**Architecture:** Electron main 管理两个 utilityProcess：原 Next standalone 和唯一固定 origin 的 gateway。Gateway 内实例化真实 Fastify但不listen，直接路由API，从而没有内部API旁路；业务继续原Dexie库，Key通过可注入SecretProtector和窄safeStorage bridge保护。

**Tech Stack:** pnpm 10.5.2、Next 16.3.8、Fastify 5.12.5、TypeScript 5.9.3；拟精确锁定 Electron 44.8.0、electron-builder 26.15.3、esbuild 0.28.2，官方文档与生产漏洞审计后锁文件固化。Windows x64、per-user NSIS、现有Vitest/node:test/Playwright。

---

## 执行纪律和完成标记

先读同目录 `2026-10-16-windows-desktop-design.md`，本计划继承其中权威、权限、资源和责任边界。用户已授权开发和本地提交；不重复询问开工。作者每批停在干净候选，由独立树复审，主持人决定本地合并并维护main运营快照。正式QA作者不修复/裁决自己发现的生产缺陷。不push/tag/Release/公开/部署/付费。

每项高风险任务按“最小红测→确认真实失败→最小实现→同断言转绿→包级门禁→原子提交”执行；2–5分钟步骤是操作粒度，不是交付时间承诺。docs与manifest的低影响变更不写镜像实现测试。未知失败先记录，不跳过断言、扩大timeout/retry/性能预算或重开已关闭旧里程碑。测试合成数据和Key，独立profile，不读用户浏览器库。

当前阶段只有D0获作者执行授权；D1–D5在主持人接受本计划和D0候选后执行。本轮D0不修改生产文件，不将历史Web通过计作桌面通过。

## Task 1（D0）：冻结基线、资源与可移植启动验证

**Files:** Create ignored `temp/desktop-d0/{install.log,api-build.log,web-build.log,api-deploy.log,prepare.mjs,probe.mjs,stage-receipt.json,probe-receipt.json}`；Create 本设计/实施计划。只读 `apps/{api,web}`、`packages/contracts` 与安装版Next文档。

1. 核当前树branch/HEAD/status与contracts tree；确认主仓主持已核全部worktree，不改主仓或历史树。
2. 执行冻结安装 `pnpm install --frozen-lockfile`，记录原生码。清除 `NEXT_PUBLIC_JDLENS_API_BASE`、`NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` 后串行运行 `pnpm --filter @jdlens/api run build` 与 `pnpm --filter @jdlens/web run build`，预期原生0；不跑E2E专用构建。
3. `pnpm --filter @jdlens/api deploy --legacy --prod <absolute-temp-stage>/apps/api`；预期0。记录Windows .bin警告；正式产物不需要CLI .bin，警告不等于模块不可运行。复制模块与运行资源采用allowlist；不把deploy默认复制的src/tests/evals自动当发布清单。
4. 生成系统临时目录 `JDLens-D0-<uuid>`，复制Next standalone+public/static、API生产JS依赖图+Prompt+两版schema/catalog+生产node_modules，解引用所有symlink并检查realpath留在闭集内；程序从该目录运行，不从源码旁运行以免意外回退开发node_modules。
5. 对实际自有Next子进程核就绪与退出，GET `/app/resumes`、`/_next/static/`真实chunk、三份PDF资源；内部`/api/v2/*`与`/health/ready`不能命中Fastify。API不listen，经真实Node HTTP server直接`app.routing`，执行health、multipart PDF/DOCX解析、2.1 API13 schema入口及Prompt解析。使用合成文件/Key；不发真实Provider请求。
6. 有限缺资源负例：移走一个Prompt/schema/font或worker后应对应失败；恢复后重试可用。证明本地文件解析无网络依赖，PDF.js支持文件缺失不被成功空文本掩盖。D0发现未配CMap/font/wasm路径则记录为D2适配点，不无限扩验。
7. `finally`关闭本次创建的服务和子进程；检查本次端口无监听。只管理持有句柄的自有进程，不按进程名或任意端口kill。
8. 在两份计划附精确命令/退出码/资源/未运行项，运行 `git diff --check`；Conventional提交仅两文件，STOP为D0候选。预期commit不含生产/锁/制品。

## Task 2（D1）：桌面工程、正式构建与主进程

**Files:** Create `apps/desktop/{package.json,tsconfig.json,eslint.config.mjs,electron-builder.yml}`；Create `apps/desktop/src/{main.ts,paths.ts,environment.ts,lifecycle.ts,errors.ts}`、`apps/desktop/scripts/build.mjs`；Tests `apps/desktop/src/__tests__/{paths,environment,lifecycle}.test.ts`；Modify 根`package.json`、`pnpm-lock.yaml`、`.gitignore`、必要`turbo.json`。

1. 编写profile/origin、最小环境、生命周期deadline/单实例重入红测；断言未知/继承Key、NODE_OPTIONS、代理、mock变量不进子进程环境。
2. 精确安装上述版本，仅在桌面owner串行修改锁。保留根所有overrides和esbuild构建许可，明确加入Electron必要安装脚本许可；不升级无关workspace。
3. root scripts新增 `desktop:build`、`desktop:package`、`desktop:smoke`；desktop实现lint/typecheck/test/test:contract/build，全部加入根门禁可达任务。桌面build只编译源码，package才构建production服务资源，避免`check`隐式发版/下载/发布。
4. 产物main/preload按Electron适配格式编译，`electron`外置；锁appId/productName/profile/partition/origin；启动时获取单实例锁并显示可见启动状态，服务就绪后进入`/app`。
5. 非法配置/资源缺失/端口冲突映射有限静态码，错误页有重试/退出/资料仍在的说明。禁止无界重启。
6. 运行包级五门禁：`pnpm --filter @jdlens/desktop run {lint,typecheck,test,test:contract,build}`逐条原生0；实际Electron启动/二次点击/退出用隔离profile。Commit `feat(desktop): add managed Windows application lifecycle`。

## Task 3（D1/R06–08）：唯一API入口和utility生命周期

**Files:** Create `apps/desktop/src/{gateway.ts,gateway-service.ts,web-service.ts,session-security.ts,window-security.ts}`；Tests `apps/desktop/src/__tests__/{gateway,lifecycle-security,window-security}.test.ts`；Create `apps/desktop/scripts/smoke-lifecycle.mjs`。API复用现有`buildApp`、`beginShutdown`、`abortInFlight`，不改共享HTTP契约。

1. 红测：无会话、伪造Host/Origin、重复Host、跨源、错误会话、端口被占时均拒绝且API/Next零调用；真实授权请求进入正确handler，SSE取消可传播。
2. Gateway校验先于任何body解析/代理：

```ts
if (!validUniqueHost(req.rawHeaders, "127.0.0.1:31873") ||
    !validOrigin(req.headers.origin, "http://127.0.0.1:31873") ||
    !constantTimeSessionMatch(req.headers["x-jdlens-desktop-session"], sessionToken)) {
  res.writeHead(403, { "cache-control": "no-store" }).end(); return;
}
if (isApiOrHealthPath(req.url)) api.routing(req, res);
else proxyToOwnedNext(req, res);
```

3. Fastify仅ready、不listen。Next使用原standalone入口，internalHost固定loopback；internal端口不可仅以fetch成功认就绪。由自有进程绑定后发送父子握手，验证该进程身份/端口，竞争或异常启动失败关闭该批。`/api/*`/`health/*`在内部Next直连负例保持404。
4. 会话随机32bytes只经父子IPC，main专属session只为精确gateway origin注入；其他网络域拒绝/不注入，session token不进Cookie/env/argv/URL/log/Provider。
5. window navigation/open/new-window/webview/permission/download边界按设计实现；contextIsolation/sandbox开、nodeIntegration关、webSecurity开。用户明确HTTPS帮助链接经main有限校验打开系统浏览器，禁任意renderer openExternal。
6. utility崩溃、启动timeout、主窗关闭、app quit统一关闭自有服务；宽限后仅kill本app持有子进程。测试error/exit竞态、关窗/重试/父进程消失，检查端口与孤儿进程。Commit `feat(desktop): guard local API and manage bundled services`。

## Task 4（D2/R05/R10）：生产资源闭集与PDF解析

**Files:** Create `apps/desktop/scripts/{stage-runtime.mjs,verify-resources.mjs,write-notices.mjs}`、`apps/desktop/src/resources.ts`；Create tests `apps/desktop/src/__tests__/resources.test.ts`；Modify `apps/api/src/file-parser.ts`、`apps/api/src/file-parser.test.ts`和必要`file-parser-security.test.ts`；API修改独立commit。

1. 红测缺Next static/Noto font/Prompt/schema/pdfjs worker时prepare或对应真实操作明确失败；资源realpath越界、.env/Key/视频/src/test/eval/seed在包内时打包校验失败。
2. stage依设计allowlist复制；API生产JS从入口递归收集，保留相对布局；生产依赖模块从pnpm deploy取得，剔除`.bin`和非运行资源。D0发现Windows standalone junction指向原仓，盲目解引用破坏`@swc/helpers`解析；正式stage须以canonical包上下文物化pnpm相邻依赖，做循环/同版本祖先去重，或使用经安装验证的其他无symlink方案。不能仅重写绝对junction到staging；最终安装位置变更、用户无需symlink权限是验收条件。完整资源清单输出SHA256/相对路径/bytes/realpath闭集；对可执行JS不包含开发路径/secret样本。
3. `file-parser.ts`通过`createRequire(import.meta.url).resolve('pdfjs-dist/package.json')`确定当前实际包根，给PDF.js传本地`cmaps`、`standard_fonts`、`wasm`路径及`cMapPacked:true`，保持`isEvalSupported:false`、禁主动外链/字体网络与原恶意文档防线。缺文件显示现有安全/解析错误，禁止fallback远程CDN。
4. 真实PDF/DOCX合成上传在断外网条件成功；标准字体/CJK/多页文本保真、worker缺失失败和恢复、恶意文件拒绝直接回归。API五门禁和相应parser测试原生0。
5. 运行脱离源码资源目录的production Web/API；内部服务无法导入源仓/tsx。Electron内置Node/Windows native canvas模块实际动态导入成功才算D2完成。Commit分别为 `fix(api): resolve bundled PDF parser assets locally` 和 `build(desktop): stage verified production runtime resources`。

## Task 5（D3/R09）：safeStorage bridge与秘密库适配（分树）

**Desktop Files:** Create `apps/desktop/src/{preload.ts,secret-ipc.ts}`；Test `apps/desktop/src/__tests__/secret-ipc.test.ts`。

**Key Owner Files:** Modify `packages/local-data/src/{types.ts,gateways/secrets.ts,db/secrets.ts,index.ts,__tests__/secrets.test.ts}`，Create必要`__tests__/secret-protection.test.ts`；Web Modify `apps/web/app/app/_lib/runtime.ts`、`settings/_components/{ProviderConfigDialog.tsx,SettingsClient.tsx}`、`settings/_lib/connection-diagnostics.ts`；Create `app/app/_lib/desktop-bridge.ts`及测试。

1. Desktop main验证owner WebContents＋主frame＋精确origin，建立`version:1,protect,unprotect`窄bridge与设计中的判别结果；4096 UTF8 Key/64KiB密文限长，所有异常静态码。红测非owner、子frame、伪origin、畸形参数、safeStorage不可用、错误密文。
2. Key owner注入SecretProtector，Web无bridge兼容旧路径；桌面任意畸形bridge/result闭合失败。secrets IDB密文与掩码；metadata更新不解密；原文迁移事务外protect、事务CAS全量写，失败不回退/删除。Key不上业务/日志/URL/备份。
3. runtime检测有效桌面bridge后强制same-origin，设置页处理本地保护失败；API13捕获Key与已有reportingFetch导出语义保留。
4. 负例使用唯一合成Key标记扫描profile文件、日志/诊断/备份/安装资源；密文不可用保留记录且可重输/删除，非AI任务可用；重启/覆盖升级解密成功。
5. Desktop/Key owner各自相关包五门禁，分别提交 `feat(desktop): protect secrets through restricted safeStorage IPC` 与 `feat(local-data): support desktop protected provider secrets`。各停候选，经独立review后主持集成；不共写runtime。

## Task 6（R11/P1）：SSE既定风险有限修复（独立树）

**Files:** `packages/contract-client/src/{sse.ts,client.ts}`及现tests；`packages/mock-server/src/server.ts`；Create `packages/domain/src/{interview-report.ts,interview-report-facts.ts}`，Modify `packages/domain/src/index.ts`、`packages/domain/package.json`；API Modify `{src/ai-m4.ts,src/interview-report-facts.ts,package.json}`；Web Modify `apps/web/app/app/interview/_lib/interview-mock.ts`、相关tests、`apps/web/e2e/pre-uat-workflow-interview.spec.ts`；API13 Modify `apps/web/app/app/resumes/assemble/_lib/assembly-ai.ts`及tests。

1. 先保存T21a与ARCH-SSE-01原红证据；保留原负断言/timeout/预算，不删不skip。
2. 提取API-12现有纯事实规则，不改变语义。domain现有rootDir导致真实构建路径为：

```json
"./interview-report": {
  "types": "./dist/packages/domain/src/interview-report.d.ts",
  "import": "./dist/packages/domain/src/interview-report.js"
}
```

API只import此compiled subpath并声明workspace运行依赖，不改domain tsconfig/rootDir/build；Web提交前用同一validator。未知事实strengths等红例失败闭合，合法fixture不回归。
3. SSE必须started首帧、合法递增sequence、能力与本请求/响应头requestId一致、唯一终态；错误/缺失终态拒绝并取消reader。Mock回放仅在运行时绑定本次requestId，不改冻结fixture。
4. T21a去掉expected-failure后原防线断言转普通成功。API13专用client仅注入runtime现有`reportingFetch`，保留固定捕获Key和重试隔离。
   主持同日批准的有限测试前置补充：`apps/web/e2e/m4-interview.spec.ts` 原成功控制使用随机turnId/partial请求却回放固定API12 fixture身份，接入同一事实校验后会成为非法控制。仅在本E2E route helper按真实input.partial和原quote逐字匹配的实际回答绑定turnId/evidence身份，保留原文案、分数、事实及全部业务断言；无法匹配则不伪造成功。Mock生产回放不因此扩展语义变换，仍只绑定本次requestId。`m1-flow`既有SSE拦截仅修实际requestId身份前置。
5. `pnpm --filter @jdlens/domain run build`先于API NodeNext/direct build；相关client/domain/mock/API/Web门禁与原sentinel/UI直接回归通过。SSE作者不改锁，由桌面owner串行更新并重验deploy内domain dist两文件和package.json。Commit `fix: reject mismatched streams and unsafe interview reports`；STOP候选。

## Task 7（D4/R01–04/R06）：安装包、真实UI与升级演练

**Files:** Create `apps/desktop/scripts/{package.mjs,verify-fuses.mjs,smoke-packaged.mjs,smoke-installed.mjs}`、`apps/desktop/e2e/{workbench.spec.ts,security.spec.ts,upgrade.spec.ts}`；Modify `apps/desktop/electron-builder.yml`；Create `docs/desktop/INSTALLATION-ACCEPTANCE.md`（桌面作者独占，与Task8文档作者分开）。

1. builder只含main/preload/静态启动页和extraResources白名单；NSIS `perMachine:false`、`oneClick:false`或明确的无管理员每用户安装流程、固定appId、卸载保留appdata、artifactName含同版/架构。无证书构建未签名试用包，不自动publish。
2. 发布可执行项在打包阶段关闭Electron fuses `runAsNode`、`enableNodeOptionsEnvironmentVariable`、`enableNodeCliInspectArguments`；按锁定builder实际schema和Electron fuses工具读取二进制验证。理由：main JS执行前已可能消费环境/inspect，子进程白名单不够。可支持时启ASAR完整性/只加载ASAR，实测不破坏资源与utility运行。正式包无调试端口/DevTools开放入口。
3. `pnpm run desktop:package`生成真正 `JDLens-2.0.0-alpha.0-x64-Setup.exe`和unpacked程序，hash及尺寸记录。从源码目录之外安装到带中文/空格路径，程序目录只读仍可用。
4. 实际Electron空profile首屏→母版→无Key原文自定义→自动保存→编辑→重启→A4/Letter多页中英PDF→ZIP导出/导入→投递历史/面试；PDF实际提取/页数/嵌字，保留原性能预算。十五模板原browser回归沿用。
5. 本地合成Provider覆盖AI成功、错误Key、超时、断线、取消迟到、事实越界；真实Fastify/当前domain防线，不冒称付费Provider。离线启动/原文/编辑/PDF/备份可用，文件解析确为内置本机，无外网依赖。
6. 同轮旧真实构建写合成资料→新构建覆盖安装→全业务和Key一致；二次启动、卸载重装保留、端口冲突、服务崩溃/超时、退出无残留、自有父进程故障负例。干净用户/VM环境不可用记NOT RUN，不以开发机替代。
7. 独立review使用独立树和实际最终包，真实Host/Origin/session/内部API绕过/IPC/外链/Key磁盘负例。缺陷交回生产owner，登记后只定向复审。Commit `build(desktop): produce verifiable Windows installer`，主持接受前不称LOCAL TRIAL READY。

## Task 8（D5/R13–14/P1）：首发资料、CI、许可与支持

**Files:** Modify `README.md`、`SECURITY.md`、`CHANGELOG.md`；Web `apps/web/app/{page.tsx,privacy/page.tsx,docs/page.tsx}`；Create `docs/desktop/{README.md,QUICKSTART.md,MIGRATION.md,UPGRADE-RECOVERY.md,PRIVACY.md,KNOWN-LIMITATIONS.md,RELEASE-CHECKLIST.md,THIRD-PARTY-NOTICES.md}`；Create `.github/workflows/windows-desktop.yml`。`RELEASE-CANDIDATE.md`由主持人最终定稿，避免与Task9共写。根版本暂保持alpha.0，正式更名待用户决定并全处同版。

1. 用真实产品现状替换旧M5候选/稳定2.0.0假声明，明确已验网页/本次桌面/未验证环境；首屏有开始/简历库/新建自定义路径，原文不要求Key。
2. 隐私区分业务本机IDB、桌面Key系统保护、Web秘密库现边界、主动在线AI所需内容/Key外发、API不持久化。去掉“Key从不落盘”等矛盾，不宣称全库加密/完全离线AI。
3. 核私有仓库安全渠道实际可用性；缺真实联系方式则列唯一必要用户决策，先完成其他资料。没有可用渠道不得宣称对外支持已就绪。
4. 打包依赖闭集许可证和机器可读components/SBOM，含Noto OFL、PDF.js标准字体、原生canvas、Electron/Chromium许可；清单对应实际制品，不只列直接deps。安全审计聚焦运行可达高危，锁定例外理由，不为消告警全仓升级。
5. Windows最小workflow冻结安装/契约/五门禁/normal build/桌面打包冒烟，Actions固定准确commit、最小`contents:read`、无自动发布/上传敏感制品；无runner运行则CI NOT RUN。文档给本地等价命令。
6. 中文快速上手、网页ZIP迁移、备份/恢复、数据位置、升级/卸载保留、故障码、未签名SmartScreen说明；不要求关闭Defender。明确人工更新、不承诺Mac/Linux/云同步/自更新。
7. 记录首次UI键盘/焦点/100/125/150%缩放/reduced-motion重点抽查、包尺寸与冷启动，原预算不变。Commit `docs: prepare Windows preview release candidate`。

## Task 9（D4–D5/R12）：独立接受、真正main门禁与交付

**Files:** 独立树新增有限review/test报告；主持在main维护 `docs/prd-v2/INTEGRATION-STATE.md` 与 `docs/desktop/RELEASE-CANDIDATE.md`；原始log/JSON/安装包/SHA均ignored本地保留。

1. 主持核每个候选精确HEAD、干净树、全部diff、写域、contracts tree、依赖锁和产物身份；作者自己不能记录PASS/REVIEWED。每个高风险点有独立真实负例/必要mutation。
2. 候选与最终组合后运行影响包五门禁；contracts生成/消费者串行，不在同树并发污染。冻结contracts检查原生0。
3. 真正main无缓存全仓：

```powershell
$env:TURBO_FORCE='true'
pnpm run check
$taskCode=$LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($taskCode -ne 0) { exit $taskCode }
```

记录所有phase原生码、零缓存事实和精确受测SHA。只在代码变化/失败/尚存风险时扩大测试，不无限重跑。
4. `pnpm --filter @jdlens/web run build:e2e`→原完整Chromium（1worker/retry0/原timeout）→清E2E/mock变量→normal production build。期望原245案例全部普通成功（T21a已真实修复），0unexpected/skip/flaky；不能用旧244+1预期失败谎称全绿。不降低断言/删旧预算。
5. 对最终main重新打真正安装包，确认打包resources manifest对应精确生产SHA；重放实际installed关键链、升级、API/Key/生命周期负例。包与报告SHA相符才给本机试用结论。
6. R01–R14逐项PASS/FAIL/NOT RUN，列最终本地Setup路径/产品版本/架构/签名/SHA256、独立review、main门禁、安装/升级/UI/PDF/AI证据。真实干净机、真实Provider、打印/读屏/平台矩阵、分发下载链路如未运行明确列出，保留原稳定Web门槛。
7. 交付用户可安装候选，解释现在能做什么和限制，集中请求最后推送/版本名称/发布范围/渠道/签名/必要人工验收决定。等待决定期间完成所有不依赖决定的工作；不创建Release草稿或先上传。

## STOP 和状态用语

D0当前STOP是两份计划Conventional提交与资源收据，非桌面交付。后续依次区分 `DESKTOP IMPLEMENTATION COMPLETE`、`DESKTOP LOCAL TRIAL READY`、`RELEASE CANDIDATE READY`、`RELEASED`，按设计/首发清单证据使用；最后一项仅在用户授权和实际发布下载验证成功后。所有未运行门槛保留NOT RUN，不为结束任务标PASS。

D0执行结果见设计末节：冻结install/API/Web build/deploy原生0；首次外置Next因Windowsjunction复制失去`@swc/helpers`依赖真实失败，有限重定位后7组资源/实际Fastify路由/PDF/负例原生0，所有资源realpath在独立临时根内。最终安装所需无symlink物化、PDF字体/CMap/wasm路径、真正Electron/安装/升级/安全和独立接受仍按D1–D5执行，本计划不将其标为完成。
