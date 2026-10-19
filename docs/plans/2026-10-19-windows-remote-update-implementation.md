# Windows Remote Update Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> 执行者适用同一要求；本次只提交计划。root 全文批准后才可实施，不自行开代码阶段。

**Goal:** 在 Windows 桌面提供用户确认下载、下次全新启动确认安装的固定 HTTPS 签名更新，失败保留当前工作台和资料。

**Architecture:** main-only 原生 Help 菜单管理检查、下载进度/取消。自有 Ed25519 bounded envelope 和 immutable SnapshotProvider 为精确 electron-updater 6.8.10 提供唯一候选；启动时以离线缓存公开流程恢复 SDK，再在无工作台/utility 时确认并交接 per-user NSIS。默认配置 disabled，发布 owner 的工具仅准备本地不可变上传目录。

**Tech Stack:** Electron 44.8.0 / electron-builder 26.15.3 / electron-updater 6.8.10 / Node crypto Ed25519 / TypeScript / esbuild 0.28.2 / pnpm 10.5.2 / node:test+tsx。

---

## 执行契约与检查点

唯一工作树 `C:/Users/KAIR/.codex/worktrees/windows-desktop-updates/JDLENS-V2`，分支 `codex/windows-desktop-updates`，起点 `4101aee1ab3de44e336f7b8376af24a74d9882ba`。作者独占 desktop 更新源码及计划明确列出的脚本/docs；根 lock 获本次串行唯一写权后才能改。其他模型并不独占整个代码库，不回滚/恢复别人的修改。

先读配套 [design](2026-10-19-windows-remote-update-design.md) 全文，特别是精确 SDK 依据、默认禁用、startup 固定快照、同步 doInstall 与异步 spawn/quit 顺序。实施遵守 @test-driven-development、@systematic-debugging、@verification-before-completion；每个任务把下列测试细分为单一动作，先红/最小实现/绿，再 Conventional commit。禁止把本计划示例版本当正式 bump。

禁止修改冻结 contracts、API/Web/local-data/domain/client、CSP/preload/bridge/fuses、原 desktop b264、普通 profile、生产 key 和 main/STATE；不启动正式 EXE/安装器/31873，不推送/发布/建云资源。主线集成、实际安装、同用户 profile/Key 和最终原样 UI 全由 root 独占。未获安装 harness 明确授权时只交脚本/材料，不自行执行。

每次 gate 保留命令、cwd、Node/pnpm 版本、起止UTC、native code、source HEAD、全输入/输出 size/hash；失败即停依赖步骤，保留 raw，不改测试预算/断言、不用局部绿冒称接受。所有运行原件在 ignored `temp/desktop-update-author/`，不 commit tgz/key/Setup/profile/build输出。下列新增路径均以本树根为基准。

## Task 1: 精确依赖、SDK 扩展面和 bundle 可行性守卫

**Files:** Modify `apps/desktop/package.json`, `pnpm-lock.yaml`; Create `apps/desktop/scripts/verify-updater-dependencies.mjs`; Test `apps/desktop/src/__tests__/updates-sdk.test.ts`。只在审批后改这些文件。

1. 写红测试：要求 installed package version6.8.10、builder-util-runtime9.7.0；真实声明支持 protected getUpdateInfoAndProvider/doInstall、public check/download/quitAndInstall/netSession/verifyUpdateCodeSignature；无私有状态赋值。断言默认/显式策略及 channel 后 downgrade=false。
2. 运行 `pnpm --filter @jdlens/desktop exec tsx --test src/__tests__/updates-sdk.test.ts`，预期缺依赖红，保存原生非零。
3. 只加精确 SDK 依赖。用 `pnpm install --lockfile-only` 更新唯一根锁，比较 importer/snapshot：旧版本、其他 importer/patch/override零漂移；新传递包有 registry integrity。再 `pnpm install --frozen-lockfile`；失败不漂移安装选项或升级别包。
4. 检查官方精确分发所有可达 require、JS/d.ts/许可证，验证 bundle graph；在 ignored 独立目录用 esbuild 生成审查用 metafile，不改变正式ASAR。主入口只 external Electron 和 Node builtins；禁止运行期裸 require SDK/第三方或 node_modules 动态加载。构建 probe 不启动 updater/服务。
5. 真实 TypeScript 小 subclass 只实现上述两个 typed protected 扩展点；不写 SDK private/internal。`getUpdateInfoAndProvider` 直接返回自己 captured SnapshotProvider，不能调用 super 触发 staging Lazy。测试 check→download 原策略仍起效。
6. 现files白名单不能阻止builder独立收集production依赖。锁版source已核 `files` 的 `!node_modules/**/*` 负规则经getNodeModuleFileMatcher和moduleFullFilePath进入每依赖filter；按此最小规则保持运行依赖并内联。以实际包原ASAR精确集合证实，不能只信source推论；若需改依赖分类或大量替换SDK，先STOP root裁决，不泛放node_modules/afterPack删除。
7. 绿测试，提交 `chore(desktop): pin reviewed update runtime`。交D0：SDK真实缓存接口、无私有hack、bundle/静态资源、LocalAppData真实无窗Electron读取方案；仅一次owned spawn fixture对比child.pid同步可用/失败undefined与EACCES/ENOENT/UNKNOWN/晚error顺序。若同步返回足以可靠判定OS创建成功，优先它而不改before-quit；否则保留Task5有界gate，不继续扩大调查。该检查点不启动生产profile、窗口或utility；若安全OS cache根需要新native依赖/无可行typed扩展，STOP报告。

## Task 2: 有界签名 envelope、构建配置与版本策略

**Files:** Create `apps/desktop/update-config.json`, `apps/desktop/src/updates/config.ts`, `apps/desktop/src/updates/manifest.ts`, `apps/desktop/scripts/update-config.mjs`; Modify `apps/desktop/scripts/build.mjs`; Test `apps/desktop/src/__tests__/updates-manifest.test.ts`, `updates-config.test.ts`。

1. 红测试 G1/G4：ephemeral Ed25519 正控制；未知/缺key、bad signature、payload改字节、paired假feed+包、超限/非法UTF8/base64/重复字段/多余字段、错app/platform/arch/channel、非canonical semver、版本同/旧、低sequence、同sequence换hash、future/expired、非法basename与size均拒；disabled任何调用0网络。
2. 跑两个单文件测试确认真实失败，保存 raw。manifest字段/32KiB envelope/8KiB payload/512MiB包/时间限额与 design 完全一致；不引入 AJV 动态编译或共享 DTO。
3. 写最小纯函数与固定失败码。验证顺序必须是原bytes验签后才信任manifest字段；从已验值派生唯一artifact URL。sequence水位绑定原始signed manifest bytes的SHA256 digest及version/artifact hash；同序号仅digest完全相同幂等，改时间/任一字段即拒，不能仅比较version/artifact hash；损坏状态不清水位。不信任payload key/URL/flags。
4. `update-config.json` 默认 `{"enabled":false}`。build.mjs 只读取 tracked 固定文件并严格验证，然后 esbuild define 内联；无 env/CLI URL override。生成本地 app-update.yml 仅固定cacheDirName/可选publisherName；不得从远端拿配置。生成文件仍 ignored。
5. 绿并增加 remove-signature/relax-channel 的有限变异，预期原断言红。提交 `feat(desktop): authenticate bounded update manifests`。

## Task 3: 固定 HTTPS、SDK 专用 session 和 immutable Provider

**Files:** Create `apps/desktop/src/updates/transport.ts`, `provider.ts`; Test `apps/desktop/src/__tests__/updates-network.test.ts`, `updates-provider.test.ts`; Extend `updates-sdk.test.ts`。

1. 红测试 G2/G3：临时 CA 的 port0 HTTPS 固定路径200正控制；30x同域/外域/HTTP、坏证书、query/encoding/traversal、巨大/慢/压缩响应、非200拒；请求抓包断言没有 .updaterId/staging/cookie/auth/业务SESSION_HEADER/Key。测试依赖注入CA只在测具，生产默认TLS不能关闭。
2. 写受控 envelope流式请求与 SDK公开netSession guard；所有SDK网络调用前安装guard，metadata30秒总限、下载30分钟/30秒idle、size上限。每跳检查完整规范origin/path，默认零重定向；startup/offline阶段全部拒。工作台session/SSRF/CSP不变。
3. SnapshotProvider只有一份deep-frozen已验快照；getLatestVersion/resolveFiles绑定同一身份，单exe、size/sha512，拒packages/web/admin/staging指令。通过SDK custom构造器保留runtimeOptions，不自行伪造executor。protected getUpdateInfoAndProvider 返回该Provider，不触发staging Lazy；publiccheck/version逻辑不变。
4. 使用真实 SDK checkForUpdates 正控制及跨channel/降级负例；抓实际请求头/文件系统，要求0 `.updaterId`、0稳定ID发送。SDK二次读取remote YAML=0。requestHeaders只固定非敏感集合，无login/auth回调。
5. 绿及移除每跳guard/身份绑定后红；提交 `feat(desktop): constrain signed update transport`。

## Task 4: 普通 canonical 更新缓存、原子提交与真实冷启动恢复

**Files:** Create `apps/desktop/src/updates/cache.ts`; Test `apps/desktop/src/__tests__/updates-cache.test.ts`, `updates-restart.test.ts`; Extend `updates-sdk.test.ts`。

1. 红测试 G2/G4/G5：唯一Temp普通cache正控制、真实SDK生成update-info.json；篡改payload/签名/hash、任意fileName/../绝对/UNC/盘符/ADS/大小写变种、links/junction/额外exe、metadata缺失/串版/admin=true、父目录reparse、缓存水位损坏、取消/磁盘错/半成品均0执行0清理外部canary。
2. 写固定cache根验证：从Electron真实app.getPath('home')限定普通canonical `AppData/Local` 子目录，与SDK实际LOCALAPPDATA根比对；不支持的目录重定向/继承env改变目标即disable，不能猜路径或为此加native依赖。真实虚拟化canonical映射严格实测。受控YAML name固定，父目录及每文件lstat/realpath闭集，状态有限JSON，文件大小/hash全验。只删已验证本轮temp；不调用未知目录递归清理。
3. 下载完成独立全hash后原子提交完整pending envelope/identity；generation取消/late不能提交。保存最高sequence，允许同一pending身份重复恢复，不允许同序号换包；不用普通布尔verified标记取代验签。
4. 冷启动真实两进程（测试AppAdapter/临时目录，不用生产profile）先由SDK下载形成cache并exit；新进程先验缓存，再public checkForUpdates + downloadUpdate注册cached path。网络哨兵为0；缺缓存/发生fallback只报错进入旧工作台，不访问网络。确认新进程SDK生成的installerPath来自安全cache，不赋private字段、不伪造事件。
5. 测已下载同进程仅exists快路径，应用全hash仍拒替换；试图篡改update-info filename即拒，外部canary hash不变。绿及移去应用basename/hash防线红。提交 `feat(desktop): validate isolated update cache recovery`。

## Task 5: 无提权 NSIS 与启动交接状态机

**Files:** Create `apps/desktop/src/updates/nsis-updater.ts`, `controller.ts`; Modify `apps/desktop/src/desktop.ts`; Test `apps/desktop/src/__tests__/updates-startup.test.ts`, `updates-install.test.ts`。

1. 红测试 G6/G7覆盖完整状态表：

```text
disabled -> workbench
single-instance-lost -> exit (0cache read/0dialog)
startup snapshot absent/invalid -> workbench
valid snapshot -> offline SDK cache recovery -> native install/later
later/error -> startup eligibility CLOSED -> workbench
confirm -> same snapshot final signature/fullhash -> one install intent
spawn failure -> consume SDK queued quit -> workbench
spawn confirmed + SDK quit consumed -> final quit (0window/0utility)
workbench download complete -> pending for NEXT process only (0quit/relaunch)
```

2. 从同步 protected `doInstall(options): boolean` 写最小固定NSIS spawn适配：只接受本次verified installerPath、无package/admin=false；固定 `--updated,/S`、autoRun=false，无force-run、外来/D/env/shell。不调用默认EACCES/UNKNOWN elevate或ENOENT openPath；不替换SDK下载/缓存/版本/互斥。
3. 按D0证据选择最小实现：若同步child.pid能可靠区分OS创建成功和失败，doInstall在undefined/throw时false，SDK不排队quit，正常工作台；仍监听spawn/error且只记录交接。否则使用owned spawn/error Promise和既有before-quit的一次性gate：SDK true后先consume排队quit，spawn确认才最终放行；失败先吞排队quit再工作台。同步throw/false无排队quit。测试所有事件顺序、取消/双击/late/错误，0重入/0elevate/0shell；SDKboolean/有效pid均不能记安装完成。不能及时判定时留安全错误状态，不启动并行工作台+安装器。
4. `startupCandidate` 在锁+ready后、任何check/BrowserWindow/工作台session/utility前封闭读取，在线更新晚到不能提升资格；安装确认前重新验同一文件全hash/身份。所有controller generation关闭后late回调不写/弹/退出。
5. 若publisherName存在，fresh/cache apply都调用SDK真实verifyUpdateCodeSignature，非null/抛错即拒；不得用缓存fastpath省略。Win11支持/PowerShell验证工具不可用必须拒而非视作null成功；补失败闭环验证，如SDK旧兼容fallback仍无法判定则禁用该publisher模式并报告。当前unsigned只称Ed25519+hash认证，不能写系统签名成功。
6. 真实无窗Electron验证before-quit/spawn时序，故障使用自有不存在/无执行权限文件及自有进程，禁止跑正式NSIS。成功spawn只能记交接，spawn后晚安装失败仍需root后续真实安装/重启证据。绿、移去startup/queued-quit防线变异红；提交 `feat(desktop): confirm updates before workbench startup`。

## Task 6: 原生 Help 菜单与不中断的下载体验

**Files:** Create `apps/desktop/src/updates/menu.ts`; Modify `apps/desktop/src/desktop.ts`; Test `apps/desktop/src/__tests__/updates-menu.test.ts`, extend `updates-startup.test.ts`。

1. 红测试：Help→检查→当前版本/可用版本；默认取消确认下载、已认证版本/大小提示；下载菜单进度/取消；完成只提示“资料保存后正常关闭，再重新打开以安装”；disabled明确说明0network。检查/下载连点合并，cancel后late成功无pending无提示，普通quit无install。
2. 最小原生Menu/dialog实现，无BrowserWindow进度页/Web bridge。下载中菜单label按有界节流更新，取消可用；原有应用关闭/平台基础菜单角色保留。菜单只发枚举意图，不接路径/URL/key/任意args。
3. 可选启动低频一次check只有完整配置启用才执行，在startup资格已关闭/工作台可用后，不下载、不安装、不中断启动；每24小时最多一次，时间错/状态坏不发网，手动检查仍可明确提示错误。此检查不改变本次startupCandidate。
4. Electron开发harness含真实业务bundle合成草稿/运行任务控制：下载完成0quit/0relaunch/0install；保存revision与任务状态不因更新而变。这里只验新增路径，不冒称普通关窗全流程已解决。绿提交 `feat(desktop): expose confirmed updates in native help menu`。

## Task 7: 离线 owner 发布 CLI

**Files:** Create `apps/desktop/scripts/update-release.mjs`; Test `apps/desktop/src/__tests__/updates-release.test.ts`; Share纯协议仅通过已构建模块，必要 Modify `apps/desktop/scripts/build.mjs` 添加不随ASAR的测试/CLI模块输出。

1. 红测试：ephemeral key生成于Temp/Git外；拒Git内/已存在key/路径链接/覆写version、sourceHEAD不符/dirty、无package receipt、SetupHash不符、root版本不符、错keyId/公钥、输出覆盖与私钥日志泄露。先假制品验证CLI严格输入，再绑定真正fresh包receipt；不对假制品作发布结论。
2. 实现显式 `keygen --out <outside-git-new-key>`；`prepare --receipt <fixed-package-receipt> --out <new-publish-root>`；`sign --prepared <prepared-receipt> --private-key <outside-git-key> --key-id <configured-id> --sequence N --published-at UTC --expires-at UTC`。不支持cloud/upload/任意版本覆盖，不自动扫描/选取旧Setup，不输出私钥或把秘密放argv内容。需要两个测试版本时只用隔离harness输入并明确test-only，不碰tracked product version。
3. 从实际root版本、sourceHEAD/lock/Setup size SHA256 SHA512/ASAR/runtime/fuses证据生成不可变版本目录及签名envelope。写临时文件rename、拒已存在版本；输出用于人工审核的本地上传清单，无云SDK/凭据。调用相同验证器回读签名成品。CLI只消费package.mjs真实成功后生成的固定schema provenance，逐项重新核实，不接受报告手拼或旧包。
4. cli拒未验证provenance/不同编译公钥；key rotation只用过渡应用，不允许manifest新根。绿及篡改包/序号/receipt反例红；提交 `feat(desktop): prepare signed offline update releases`。

## Task 8: 打包闭集、资源许可和中文运维文档

**Files:** Modify `apps/desktop/scripts/build.mjs`, `package.mjs`, `smoke-packaged.mjs`, `apps/desktop/electron-builder.yml`; Create `apps/desktop/scripts/updater-notices.mjs`, `docs/desktop/UPDATES.md`; Modify `docs/desktop/PRIVACY.md`, `UPGRADE-RECOVERY.md`, `THIRD-PARTY-NOTICES.md`, `RELEASE-CHECKLIST.md`。

1. 红静态测试：main的metafile所有可达npm组件版本/许可证闭集；SDK/传递依赖缺license即失败。当前legalComments:none不能代替MIT/BSD许可；生成独立更新组件清单/notices并显式extraResources，不塞入Web runtime manifest假装原资源。
2. 生成本地app-update.yml/updater-components.json/updater-notices.txt。静态smoke对新增资源精确集合/内容/hash，原ASAR仍仅 `/dist`、四个生产JS及package.json；不能泛放node_modules、任意脚本、privatekey、发布配置env、测试CA或harness。builder files加 `!node_modules/**/*` 并用实际ASAR证明有效，否则STOP负责人裁决。保留全部6fuses、无elevate.exe、forceCodeSigning/verifyUpdateCodeSignature不变、publish:null/--publish never。
3. 更新package环境过滤器禁止把signing私钥路径/秘密读进制品；配置仅trackedbuild-time公钥。完整payload扫描不得含ephemeral/生产private key、业务数据、AI Key、session ID、测试CA或更新enabled测试配置；真实公钥/真实base尚缺保持disabled。

   package.mjs仅在本轮默认fresh链、真实smoke及fuses成功后原子写release/update-provenance.json，固定schema jdlens-desktop-provenance/v1，含sourceHead/clean、rootVersion、lock/config SHA256、Setup精确name/bytes/SHA256/SHA512、ASAR/runtime清单SHA256、fuses及smoke native0；开始即使旧成功receipt失效，任一步非0不留成功receipt。补smoke失败0新receipt/旧receipt不能复用的真实反例，禁用delivery报告拼receipt。
4. 文档说明手动首次安装、确认下载/下次启动确认、普通退出0安装、取消/缓存坏/断网/旧版本仍能用、无自动业务上传、服务商可能IP/时间日志、unsigned与Authenticode区别、手动修复与不删资料；只列实现已验证事实。
5. 写国内部署步骤：先不可变EXE逐hash，再原子频道envelope，缓存/零redirect；云账号、域名、TLS证书/签名、付费、上传/push/发布等待用户批准。绿提交 `docs(desktop): document signed update distribution and recovery`（生产打包守卫可单独 `build(desktop)` 提交，避免混责任）。

## Task 9: 作者完整 gates、隔离真 NSIS 测具与 clean 候选

**Files:** Create `apps/desktop/scripts/smoke-updates.mjs`, `apps/desktop/scripts/smoke-update-nsis.ps1`; Create `docs/desktop/UPDATES-DELIVERY.md`；仅测试/收据，不改正式版本或安全配置。

1. 逐组跑G1–G8，先保留各红控制再绿；真实SDK缓存双进程、wire TLS/headers、实际Electron事件及8组反例不可全换mock。测具只自建普通Temp目录/ephemeral key/TLS CA/port0，不碰31873/3100/4010/正式profile。逐owned PID/创建时间记录，清理只自己的进程；不终止未知PID。
2. 生成两版本NSIS harness方案和受控脚本先交root审：隔离临时构建副本、唯一test appId/注册/安装leaf/profile/partition、版本test-only高低、同真实生产更新代码/fuses/per-user无提权、固定包SHA和canary。不加生产profile/CLI开关，不改正式alpha.0，不重写NSIS原件；root审核注册隔离后才授权安装执行。真实业务/Key用同用户合成资料，root决定隔离方式并独占正式profile/31873；作者不读取用户正文或Key。
3. root授权后依序：旧test版真实安装/写合成资料和保护Key→签名测试feed/fullNSIS下载→普通关闭0install→新进程离线恢复/稍后控制→再开确认→实际NSIS native→新版全payload/hash/fuses/ASAR/版本→业务关系/备份/保护Key重启保留。坏缓存/旧版/跨channel/取消/拒写程序目录/中文空格/max路径同组；外部canary前后hash不变。测试key/CA不进入正式包；不把测试appId的结果冒称正式profile已验。
4. 在稳定候选串行运行：

```powershell
pnpm install --frozen-lockfile
pnpm --filter @jdlens/desktop run lint
pnpm --filter @jdlens/desktop run typecheck
pnpm --filter @jdlens/desktop run test
pnpm --filter @jdlens/desktop run test:contract
pnpm --filter @jdlens/desktop run build
git diff --check
```

每步native非0即停后续依赖动作。契约门禁仍由root在候选/集成时正式核，不能据无业务改动跳过最终main全check。

5. root授权固定HEAD fresh打包时，`pnpm run desktop:package` **不带 --built/--staged**，默认domain/API/normalWeb/stage/NSIS/static链全部0。封存Setup+metadata不可变Temp副本，SHA/sourceHEAD/锁/公钥配置receipt；全资源集合/hash、ASAR精确闭集、updater依赖许可、fuses、实际compiled ESM正负、原中文空格路径最长225预算/0>=256逐核。不能复用b264包证明新增更新代码。
6. 作者报告按组列PASS/FAIL/NOT RUN的事实而非集成结论；列每次method错误/产品红/测试版本与正式版本区别、native退出码、原件SHA与未验真实云/签名身份。报告提交 `docs(desktop): record remote update candidate evidence`，最后HEAD/status/contracts/treeDiff收据、clean STOP。
7. **root独立阶段（作者不执行）**：固定候选分树全文代码复审；G1–G8与SDK真实缓存/网络/不提权变异；本地合并后真正main无缓存 `pnpm run check`、原完整browser/最终normalbuild；固定正式默认fresh包/原样UI/同用户业务和Key升级保留；最后才给用户具体可审制品与外部发布批准清单。不把作者clean或SDK交接事件当PASS/RELEASED。

## 停止条件和交接

本次计划提交后立即STOP，不安装SDK或改生产。批准后按Task1起步，任何SDK扩展/缓存根/ASAR闭集/spawn-quit顺序未满足时先交具体红证据和最小选项，不擅自换SDK、放宽签名/TLS/路径/超时或扩大业务改造。执行方式由root继续当前独占树安排，无需用户逐技术选择。
