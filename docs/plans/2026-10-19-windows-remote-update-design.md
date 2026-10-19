# Windows 远程更新设计候选

日期：2026-10-19。状态：**计划候选，等待集成负责人全文批准；未实现、未上线、未作功能接受**。

## 1. 已批准体验与责任边界

用户选择“先提示，由用户确认下载和安装”。采用国内可达的固定 HTTPS 静态存储/CDN，客户端拉取更新，不要求客户端连接 GitHub。下载完成仅提示“资料保存后，正常关闭应用，再重新打开以安装更新”。工作中的进程不为更新 quit/relaunch，不增加全局保存协调、业务任务取消或 Web bridge。

只有下一次用户自行启动的全新进程，在获得单实例锁、app ready 后，创建任何 BrowserWindow、session 工作台或 utility 前，才可从本次启动固定的本地候选快照询问“安装 / 稍后”。稍后、缓存错误或不能安全交接时正常进入当前工作台。普通关窗绝不安装。首次拥有该能力的版本仍需人工安装一次；当前 alpha.0 不会凭空获得更新能力。

本计划基于独占工作树 `C:/Users/KAIR/.codex/worktrees/windows-desktop-updates/JDLENS-V2`、`codex/windows-desktop-updates`、起点 `4101aee1ab3de44e336f7b8376af24a74d9882ba`；冻结 contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。原 desktop 树 b264 只读保留。作者不写 main/STATE，不安装正式 EXE，不占用普通 profile/31873，不自行 PASS/merge/push。只有集成负责人批准本计划后才实施。

依据 PRD、两份 TRD、M0 冻结报告、主持手册、现场 INTEGRATION-STATE、桌面交接/首发准备及现有桌面实现。新增协议只供桌面 main 和离线发布工具使用，不是共享业务 DTO，不修改 `packages/contracts`、API、IndexedDB/Dexie、CSP、preload、fuses、appId/profile/partition/origin、产品 `2.0.0-alpha.0` 或现有业务关闭/保存语义。

## 2. 方案取舍

| 方案 | 收益与成本 | 决定 |
| --- | --- | --- |
| 精确 SDK + 自有签名快照 Provider + 下次启动确认 | SDK 保留下载/hash/cache/版本判断/NSIS互斥；小型认证层补足 unsigned 发布来源；安装时没有活动工作台 | 采用 |
| SDK generic YAML + SHA512 | 接入少；攻击者同时替换元数据和包时，hash 本身不认证发布者 | 不满足此次来源认证要求 |
| 工作中下载后立即保存并重启 | 少一次手动重开；需所有编辑/任务的 flush/CAS/迟到协调 | 超出用户选定的最小生命周期面 |

这是应用自身的 Ed25519 协议，**不是** electron-builder v27 尚未发布的 signed-manifest/on-next-launch 能力。Windows Authenticode 是另一条信任链；当前包 unsigned，应用级签名不能消除 SmartScreen 或冒称 Windows 发布者已验证。不关闭 TLS、Defender、签名检查或系统保护。

## 3. 精确 SDK 依据与必要的窄适配

仅新增 desktop 运行依赖 `electron-updater: "6.8.10"`，根 lock 由本作者串行独占写入。它精确依赖 `builder-util-runtime: "9.7.0"`，与现锁 builder `26.15.3` 一致；不升级 Electron `44.8.0`、builder、esbuild、其他 workspace 或既有依赖版本。

已下载[官方 npm 6.8.10 原包](https://registry.npmjs.org/electron-updater/-/electron-updater-6.8.10.tgz)，141173 bytes；SHA512 与[官方元数据](https://registry.npmjs.org/electron-updater/6.8.10)一致：

```text
sha512-6ZSwTUoBNtI1f9Pp8y6zCigD8LKV18Rb1+1A7sZzvKvA17o2sqSqKmm0t6uvKeF+HZqA4vsmw4qq0JSS241USQ==
```

实际 JS 与 d.ts 原件/完整性收据留在 ignored `temp/desktop-remote-update-research/v6.8.10/`。依据精确分发而非移动网页：

| 精确文件 | 实际行为 | 设计约束 |
| --- | --- | --- |
| `AppUpdater.js` / `.d.ts` | `protected getUpdateInfoAndProvider(): Promise<UpdateInfoAndProvider>`；默认实现无条件读取/生成 `userData/.updaterId` 并给 Provider 注入 `x-user-staging-id` | 窄 subclass 覆写此 protected 方法，只返回自己的同一已认证 Provider，不调用 super；保留 public check/download 和 SDK 的版本/支持判断，不碰 private 字段 |
| `AppUpdater.js` | channel setter 会把 allowDowngrade 设 true；默认自动下载/退出安装均 true | 配置 channel 后重新设置 allowDowngrade=false；自动下载和退出安装均显式 false |
| `DownloadedUpdateHelper.js` | 新进程会从 update-info.json 重验 SHA512，但 fileName 约束不足；同进程快路径可只验存在 | 应用自己严格限定 basename、普通 canonical 闭集、size/hash、无链接和精确缓存布局；每次 apply 全量复核 |
| `BaseUpdater.js` | 新实例没有 installerPath；`quitAndInstall` 先同步 install，再 setImmediate app.quit | 通过 public checkForUpdates/downloadUpdate 的已下载缓存路径恢复；调用后不能继续创建工作台；不能把返回/事件当安装成功 |
| `NsisUpdater.js` / `.d.ts` | `protected doInstall(options: InstallOptions): boolean` 同步；默认 EACCES/UNKNOWN 尝试 elevate，ENOENT shell.openPath | 仅覆写此方法，固定 per-user NSIS 参数和经验证路径；删除这两种 fallback，不提供通用 spawn 接口 |
| `NsisUpdater.js` | 缺 publisherName 时返回 null；cached fast-path 不重跑 Authenticode | 不替换其真实 verifier；若将来配置 publisher，下载及每次缓存 apply 都必须额外调用 SDK 公开 verifyUpdateCodeSignature，并验证失败不可被缓存路径绕过 |
| `electronHttpExecutor.js` | 固定非持久 `electron-updater` session；手动处理 redirect 后可建立新请求 | 用公开 netSession 的专用请求拦截器管每一跳，禁止重定向及所有非白名单请求；startup recovery 全拒网络 |

允许的 SDK 适配只有上述两个有 typed protected 声明的方法及本项目自己的状态；禁止写 `downloadedUpdateHelper`、`clientPromise`、`httpExecutor`、`configOnDisk` 等 private/internal 字段，禁止伪造 update-downloaded 或恒 null verifier。若精确加锁后的类型/缓存/打包实验证明做不到，保全红并向负责人报告，不扩大成 SDK fork。

完整分发静态依赖审查：Windows NSIS 入口仍经 providerFactory 引入其他 provider/YAML/XML，不能因使用 custom 就声称它们不在图内。官方17份包原件均验证SRI；NSIS图152份JS，运行时非字面量require为0，外部仅Electron/Node builtins；`tiny-typed-emitter`仅类型、`argparse`仅YAML CLI，不应虚构运行依赖。SDK声明的八项依赖全部由lock固定，随实际esbuild metafile出具组件清单和完整适用许可证（含MIT、ISC及sax的BlueOak-1.0.0）。SDK签名校验使用系统PowerShell；默认elevate.exe在本方案不带也不调用。

builder26.15.3会独立收集production node_modules；在原files末追加明确 `!node_modules/**/*`，其getNodeModuleFileMatcher会把该负规则传到每依赖filter，以moduleFullFilePath匹配。此为锁版源码推论，必须在安装精确依赖后的真实fresh包证明原ASAR精确集合不增加；不靠afterPack删除、不把所有node_modules列白名单。main及SDK依赖由esbuild内联；只增加受控本地YAML和许可证/组件资源，不修改fuses。

## 4. 固定配置与签名协议

tracked `apps/desktop/update-config.json` 默认只有 `{"enabled":false}`。构建脚本读取该文件，严格校验后编译到 main；不从环境变量、CLI、renderer、下载内容或 app-update.yml 接受 feed URL/根公钥。启用必须同时有 `httpsBase`、固定 `channel`、明确 `trustedKeys`；缺任何一项 fail closed。没有真实域名时保持 disabled，启动和菜单均 0 网络；菜单说明“此版本未配置在线更新，请按发布说明手动更新”。生产私钥不自动生成。

启用配置只接受 HTTPS，无用户信息、端口覆盖、query、fragment；固定 base 下同 origin、固定前缀、零重定向。频道例为 alpha，仅允许该频道版本，stable 只接受无 prerelease；不能把 SDK allowPrerelease 当频道隔离。下载 URL 由配置和已验 version/basename 派生：

```text
<httpsBase>/channels/<channel>.json
<httpsBase>/releases/<version>/<artifactBasename>
```

单个频道对象是 envelope，无独立 signature 请求或 mutable pointer：

```json
{"format":"jdlens-update-envelope/v1","keyId":"release-key-id","manifest":"BASE64_OF_EXACT_UTF8_BYTES","signature":"BASE64_ED25519_SIGNATURE"}
```

manifest 是签名的原始 UTF-8 字节，字段严格闭集：

```json
{"format":"jdlens-update/v1","appId":"io.jdlens.desktop","platform":"win32","arch":"x64","channel":"alpha","version":"2.0.0-alpha.1","sequence":1,"publishedAt":"2026-10-19T00:00:00.000Z","expiresAt":"2026-11-18T00:00:00.000Z","artifact":{"name":"JDLens-2.0.0-alpha.1-x64-Setup.exe","bytes":128000000,"sha512":"BASE64_SHA512"}}
```

以上数字/hash 为协议示例，**不是实际发布版本或制品**。校验顺序固定：有界读取 envelope → 严格 base64/已内置 keyId → 对原始 bounded payload bytes 做 Ed25519 verify → 严格 UTF-8/JSON/字段及语义校验 → 形成深冻结快照。禁止先信任 payload 的 URL/key/schema 指令。密钥必须为 Ed25519 SPKI 公钥；ID 唯一；不接受 feed 新增根 key。

初始明确限额：envelope ≤ 32 KiB，manifest ≤ 8 KiB，Ed25519 signature 恰 64 bytes，SHA512 恰 64 bytes；keyId 为 `[A-Za-z0-9_-]{1,64}`；version 为无 build metadata 的严格 canonical SemVer，≤64 字符；sequence 为正安全整数；时间为严格 UTC ISO8601，时钟未来容差5分钟，有效期≤31天；artifact 为唯一完整 x64 NSIS、1 byte至512 MiB。artifact name 必须与本地 `JDLens-${version}-x64-Setup.exe` 完全相等，禁任何 slash/backslash/colon、编码路径、query、fragment、绝对路径、额外字段/文件/packages/admin 指令。owner 工具输出确定性 JSON；验签后要求已解析值按同一固定字段序列化与原 bytes 相等，拒绝重复字段及歧义编码，不借助代码生成/动态执行。

当前版本必须严格小于候选；频道精确相等。状态保存该频道已认证的最高 sequence、原始signed manifest bytes的SHA256 digest及version/artifact hash：低序号拒绝；同序号必须原始manifest digest完全相同且未过期才可重复检查/下载/恢复，不能仅比较version/artifact hash；更高序号但更旧或同产品版本仍拒绝。状态损坏时不安装或在线接收新候选，提示手动恢复更新缓存；不静默重置水位。取消下载不能下降水位。它防已见版本的回放，不声称阻挡控制同一 Windows 用户、可替换应用和状态的恶意软件；新安装仍需受信当前包和有效时钟。紧急回退发更高 sequence、更高版本的修复包，不常开 allowDowngrade；根 key 轮换先发含新公钥的过渡应用。

## 5. 网络与下载

Envelope 用 main 的受控 HTTPS 请求：TLS 默认校验、有界流、15秒连接/空闲、30秒总时限、仅200、拒绝压缩和全部30x，不带 cookies、auth、AI Key、业务 session header 或设备 ID。下载使用 SDK/full NSIS，明确：

```ts
updater.autoDownload = false;
updater.autoInstallOnAppQuit = false;
updater.autoRunAppAfterInstall = false;
updater.channel = configuredChannel;
updater.allowDowngrade = false;
updater.disableWebInstaller = true;
updater.disableDifferentialDownload = true;
```

自有 SnapshotProvider 的 UpdateInfo、resolveFiles 仅来自同一已验证快照；只返回一个与签名 artifact 相同的 exe/url/bytes/sha512，无 packages、stagingPercentage 或不受信 releaseNotes。不读取 latest.yml、不使用 checkForUpdatesAndNotify、不注册 login/auth 回调。

在任何 SDK 调用前配置其公开 `netSession`。专用 session 从不供工作台使用：请求前只允许当前 immutable artifact 的完整规范 URL；逐跳拒绝 HTTP/外域/重定向/额外路径/query，响应非200或超过签名 size 中止；请求头仅放固定非敏感允许集合，删除 cookie、authorization、proxy-authorization、x-user-staging-id、SESSION_HEADER 及任意继承头；不共享 renderer cookie/cache。总体30分钟、空闲30秒下载上限可取消。下载进度由 main 更新原生菜单的百分比/字节和“取消下载”；不生成 Web 进度窗/IPC。一次操作一个 generation/token，取消及 shutdown 立即失效；迟到事件不能标记完成、弹安装框、写新 pending 或退出。

主进程 SDK 依赖中存在其他 provider 的代码不等于允许它们联网；封闭 subclass/固定 Provider 与网络拦截器共同约束。独立反例必须看实际 wire 请求及 header，不只 spy 方法调用。

## 6. 独立缓存与启动恢复

受控打包资源 `resources/app-update.yml` 只含固定 `updaterCacheDirName: JDLens-update-cache` 和未来受维护者配置的 publisherName，无 feed URL/凭据。由本次 build/package 显式生成，默认 disabled 也可生成同一安全本地配置。额外资源纳入静态 smoke 的精确 bytes/hash 规则；不变成远端 manifest。

SDK 用自己的固定 cache/pending，应用状态/签名 envelope 放同一个更新专用根的独立子目录；不进入 `%APPDATA%/JDLens`、业务备份或安装目录。SDK 默认 base 来自 LOCALAPPDATA 环境；**使用前必须与可信的本用户规范根比对**，不让继承环境重定位到任意目录。最小路径规则先取Electron真实 `app.getPath('home')` 的普通canonical根，再限定其 `AppData/Local` 普通子目录，与SDK实际base逐canonical比对；不支持的Windows目录重定向禁用此次更新并正常进入工作台，不猜路径/添加native依赖。精确规则先用真实Electron无窗probe验证，宿主虚拟化映射也要实测；不使用不存在的app.getPath('cache')，不靠APPDATA环境隔离正式profile。

缓存根及全部父目录、pending、状态、EXE、update-info.json：lstat/realpath、普通目录/文件、无 reparse/symlink/junction、规范闭集/大小上限。对 Windows 宿主虚拟化允许经 OS 路径得出的确定 canonical 对应，不能泛放任意 realpath 差异。允许集合固定，拒绝额外 exe、web package、未知 metadata；不递归清理用户可改路径。缓存 JSON 必须严格等于固定 basename/hash/admin=false，不能仅依赖 SDK 的非 null 检查。

下载成功后应用再次验签/全 hash/size/canonical，原子写入完整 pending envelope 和身份标记。使用普通临时文件、同目录 rename，generation 有效才提交；部分下载/取消/磁盘失败不能得到可安装标记。清理仅限已经验证归属的本次临时文件；不删除 profile，不根据不受信路径 emptyDir。SDK 可能清理 pending，调用前必须验证其目录闭集；有异常直接退出此次更新，不让 SDK 清未知目录。

启动流程：

1. 设置既有 profile，成功拿单实例锁，await ready。第二实例不读/清理 pending，不弹安装框。
2. 在任何线上 check/download 前一次性读取已有完整 pending；验证全部签名/时效/频道/版本/sequence/文件及 SDK metadata。此值是本进程唯一 `startupCandidate`，后续不再从动态 pending 提升资格。
3. 用仅返回这份候选的离线 SnapshotProvider 创建 SDK。netSession 全拒网络；先 public checkForUpdates，确认同一身份，再 public downloadUpdate 走实际 cached fast-path。无 private 注入；若失败或 SDK 试图 fallback，0实际网络、0安装，进入工作台。
4. native dialog 默认/取消为“稍后”；确认前没有任何 BrowserWindow/utility。选择安装后对同一候选再次验签、全 hash、路径、metadata、版本；有 publisher 时对该固定文件再跑 SDK 真实 Authenticode 验证。没有证书只记录应用级签名成立，绝不写 Windows 签名已通过。
5. 进入单次 installing 终态，禁 check/download/cleanup 改写目标，调用 SDK quitAndInstall。稍后或失败关闭本次启动资格并进入工作台；本次后来下载的任何包只可供下一次启动。

同用户恶意程序可在最后验证后替换文件的系统威胁不由此功能完全解决；不夸大 hash 为本机防篡改隔离。所有正常应用自身并发写入必须互斥，独立测试验证确认前替换必拒。

## 7. 安装执行与失败边界

固定 per-user 完整 NSIS、`allowElevation:false`、`packElevateHelper:false`、`differentialPackage:false`、`deleteAppDataOnUninstall:false`，appId/profile/Key 保护身份不变。窄 protected doInstall 同步实现只接受经过本次 gate 的固定 installerPath、`isAdminRightsRequired=false`、无 package；参数固定 `--updated` 与 `/S`，不 `--force-run`，不接受 feed/旧缓存提供 /D/命令/环境。沿用 NSIS 当前用户安装注册识别；不能自创目标目录或“修复”卸载器。

SDK doInstall 返回 boolean、随后排队 app.quit，不能把该返回值视为安装成功。D0只做一次有限对比：在真实目标Electron/Node用owned fixture验证child.pid同步可用/创建失败undefined，及EACCES/ENOENT/UNKNOWN/晚error的事件顺序；若精确证据证明同步pid分支足以判断进程创建是否成功，则优先doInstall失败返回false、不改before-quit。pid即便有效也只表示OS交接，绝非NSIS完成。若同步方案不能满足失败恢复，则采用有界备选：doInstall建立本次spawn/error outcome Promise；启动阶段既有before-quit加一次性安装gate，消费SDK排队quit，spawn确认才放行；失败先消费排队quit再正常进入工作台。同步throw/false无排队quit。两方案均禁止晚到quit关掉工作台；D0未证实不先扩大实施。安装候选及状态机不可被外部回调修改。

确认 spawn 后只可称“已交给安装器”；native NSIS 退出码、安装清单/版本、下一次实际启动分别取证。spawn 后操作系统/杀毒/安装器晚失败可能发生在当前进程退出后，不能承诺自动回到同一进程；旧程序/资料须保留且可重新打开/手动安装。若窄 gate 无法通过真实 Electron 的顺序反例，停止报告，不扩大替代整个 SDK。禁止 EACCES/UNKNOWN 提权、ENOENT shell.openPath、shell:true、任意路径/参数或自动重启。

## 8. 离线发布工具与国内部署

owner CLI 仅本地 `keygen` / `prepare` / `sign`；Ed25519 使用 Node crypto，无云 SDK。keygen 必须显式给 Git 外新路径，0600/Windows ACL 尽力收紧且不打印私钥；生产 key 从不自动生成，测试仅临时 ephemeral key。拒绝 repo/worktree、profile、安装目录、现存目标和 symlink 作为私钥/输出位置；不把私钥、密码、云凭据传命令行或写日志。准备/签名时公钥必须与目标 build 配置 keyId 对应。

prepare 读取当前 root product version、精确源 HEAD/clean/锁哈希、固定 package receipt/Setup SHA256、Setup size/SHA512、fuses/ASAR/runtime 全清单证据，复制为不可变 versioned EXE；拒绝人工输入不同 version、复用 alpha.0 覆盖新字节、源身份不符、Not Run provenance 和已存在版本目录。签名把真实 bytes/hash 绑定到上述 manifest，一次输出完整 envelope 与本地发布清单；不生成未签名 generic YAML 供客户端读取。不在测试中 bump tracked 产品版本；两版本演练在隔离临时构建副本注入 harness 版本，不能成为正式发布包。

provenance必须由实际package.mjs在本轮默认fresh链、真实静态smoke及fuses成功后原子生成固定schema `jdlens-desktop-provenance/v1`，包含sourceHead/clean、rootVersion、lock/config SHA256、Setup精确name/bytes/SHA256/SHA512、ASAR/runtime清单SHA256、fuses及smoke native0；开始即使旧成功receipt失效，任一步失败不得产生成功receipt。CLI prepare只消费此机制生成且重新逐项核实的receipt，不能由报告手拼或用旧包替代。

部署流程须另获用户批准：先上传不可变 `releases/version/EXE` 并下载逐 hash 检查，再原子替换一个频道 envelope；EXE 长缓存 immutable，频道 no-cache/短缓存，零30x。支持 HTTPS 对象存储/CDN 的 Range 非必要，当前全下载。禁止覆盖已存在版本。更新失败不改变当前程序/profile；包回撤可以撤频道新指向，已见高 sequence 不倒退，修复用更高 sequence/版本。旧客户端始终只信任内置 keys；没有线上私钥或自动上传。

## 9. 有限验收与交付

| 组 | 正/负控制与必须观察 |
| --- | --- |
| G1 签名/解析 | 有效签名唯一通过；缺/坏/未知 key、字段改一字节、超限/重复字段/base64/时间异常均0下载0安装 |
| G2 包身份 | feed+伪包一起换也失败；截断/改字节/错size/hash/同进程缓存替换均0执行 |
| G3 网络/路径 | HTTPS同origin固定路径控制成功；HTTP/30x/外域/query/路径编码/非exe/packages/错误app/arch全部写前/请求前拒绝；wire无设备ID/Key/cookie/session |
| G4 发布顺序 | 旧签名/低sequence/同序号换包/同版重打/降级/跨channel拒绝；set channel后allowDowngrade仍false |
| G5 故障恢复 | 断网/超时/磁盘满/取消/退出/坏状态0安装，当前工作台可用；无 .updaterId、无业务目录/备份变更 |
| G6 并发执行 | 连点/双实例/late callback/重复确认最多一次；EACCES/UNKNOWN/ENOENT/同步throw/排队quit顺序0elevate0shell，安装交接阶段0window0utility |
| G7 活动工作台 | 无pending启动后下载完成只提示；编辑/保存/任务继续；普通关窗0安装；稍后正常入工作台，late完成不能取得本次startup资格；不声称解决旧普通关闭所有风险 |
| G8 真NSIS保留 | 两个真实隔离版本、ephemeral test key/HTTPS feed，经SDK缓存→新进程确认→fullNSIS；实际native/hash/新版本启动/同用户合成业务与保护Key保留，旧包/坏缓存/跨channel均不装 |

G7 替代旧草案的全局 renderer-flush 测试，不删除其“不能因更新丢活动资料”的责任。所有组需先有真实有效控制，再做防线移除变异/反例；不只对自有 mock 断言。缓存重启必须使用真实6.8.10，保证 0 fallback wire，不靠手填 installerPath。测试服务 port0，TLS 使用临时测试 CA/测试依赖注入；绝不在生产关证书检查或设置 NODE_TLS_REJECT_UNAUTHORIZED=0。正式 EXE/profile/31873、真NSIS的注册隔离与控制由 root 独占授权和执行。

作者必须交 desktop lint/typecheck/test/test:contract/build、精确默认 fresh package、frozen lock/无其他版本漂移、打包 ASAR闭集/fuses/全资源hash/许可/路径预算与原始红绿日志。独立 QA 只读审核与负例，不与作者共写；真正 main 无缓存完整 check、完整 browser、最终 normal build/原样安装另由负责人执行。作者完成候选 clean STOP；任何失败保全原件，不自裁 PASS/merge/push。

## 10. 可延后信息与明确 STOP

没有阻止本地 disabled 实现/临时 HTTPS 演练的用户信息缺口。正式启用/发布前才需真实 HTTPS base 与国内可达性、固定频道/产品版本、生产公钥及私钥保管人、可选 Authenticode 身份/预算、存储/CDN原子替换和缓存能力、支持渠道与用户最终上传/push/发布批准。不自动开云账号、付费、拿历史 Key、生成生产 key、上传或部署。

**本次交付停在两份计划的本地 Conventional commit，生产/manifest/lock 零修改；root 全文批准后才开始实施。**
