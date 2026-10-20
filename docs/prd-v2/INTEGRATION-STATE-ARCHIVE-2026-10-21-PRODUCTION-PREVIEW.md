# JDLens V2 集成状态（当前运营快照）

更新：2026-10-21。当前阶段：**4a03c0cb全仓/fresh/离线签名0，真实NSIS覆盖0；4705安装文件及208文件合成profile一致，实际已安装旧Key连接请求已抵达预期SECURITY_ENDPOINT_BLOCKED，旧版本错配已闭。新128MB包已完成香港私有目录上传，频道/公共读未上线。c031旧包不得发布。按最新goal持续推进直接发布**。本页为恢复入口。权威仍为 PRD > 获批决策 > 冻结共享契约 > TRD > 实现；历史归档不能覆盖当前事实。

## 1. 授权、结论与下一动作

**最新授权优先于下述历史边界：** 用户本轮明确目标“继续开发收尾，遇到一切问题都自行想办法解决，尽可能注意额度，开子agent指定尽可能不要用太浪费的模型，尽可能不要用computer use，一直开发到直接发布”。当前goal实际active、无token预算。继续既定Windows11 x64 / 2.0.0-alpha.0未签名预览与香港OSS分发，必要Git同步/正式制品及签名频道发布作为本轮完成范围；此前“最终发布再确认”等待由此新目标替代。源仓保持private，不购买证书/服务、不调用真实付费Provider、不使用个人资料。先完成可审候选、必要验收及真实支持入口再外部发布；发布成功与下载身份必须实核，NOT RUN不得改PASS。自动化优先，CU仅确有需要，独立复审保持有限范围，不重复旧审查。若使用新的子代理按任务难度选择节省额度模型。

本窗口 /root 继续担任持久主持、桌面与首发收尾负责人；自主计划、开发、独立复审、验收及本地 Conventional 提交/审后合并已授权。“先开发新功能吧，CU验收后置”继续有效；用户随后明确要求“github同步下”，已授权该批 main 及同步记录推送并完成。桌面完整 CU 矩阵仍后置；最新“继续”已覆盖下述受控合成实例的本地安装验证，不沿用前批禁止运行产物的历史执行冻结。后续用户因 token 成本要求精简验收，采用自动化优先、少量用户人工冒烟、CU 仅按需排障；这不取消资料/Key 保留、安装升级等实际验收条件。OSS 控制台及改用 Playwright 已明确授权，和桌面产品验收分开。用户明确授权 **“继续配置更新源吧，先测试上传和下载，正式发布前再向我确认”**，已覆盖本轮无用户数据的测试文件上传和限定测试目录的下载权限配置，替代此前仅私有空桶的范围。**后续新批次 push 和正式发布仍须向用户确认；未授权 tag/Release/草稿、正式制品上传/正式频道发布、公开仓库、开云账号或购买服务。** 没有创建 goal 工具目标。

远程更新及离线发布 CLI 已独立审合；真实打印分页竞态已修复并经独立变异复验。固定 main 源 **b14ec5681130d3cdef807f4905476dc9b7c297b4** 完整无缓存检查、246 Chromium、最终普通 build、默认 fresh package 均原生0；最终默认包的有限静态范围已独立核对并由主持 **PASS / REVIEWED**。这不是安装、线上更新或完整产品发布 PASS。完整结论、证据与边界见 [UPDATES-INTEGRATION-REVIEW.md](../desktop/UPDATES-INTEGRATION-REVIEW.md)。

上一批b14门禁、构建及复验进程已结束，原先 main HEAD/输出冻结周期解除。**不要重复已通过的旧源测试/打包或重开关闭的源码审查；新配置需要新的main门禁和包。** 此前收尾与同步记录只改文档；本轮额外仅改 `apps/desktop/update-config.json`，其他非文档 tracked 文件仍与受测 b14 逐字相同。GitHub 已接收交付及同步记录 aea04a2823bf2ed789f9062aa33bb0a29a3ce84e，普通 main-only/no-follow-tags 推送及 ls-remote 终核一致、当时0落后/0领先；收据 temp/windows-desktop-host-review/github-sync-receipt.json。用户后来再次要求“推送main”，实际再 push 返回 up to date，远端仍为 aea04a2。后续本地提交未自动推送。CU完整矩阵仍后置；香港测试源已实链验证，长期身份和新构建配置已完成，云端正式源仍未发布。

### 当前执行：正式源接入及候选包（进行中）

- 用户在获知“长期签名/备份、正式源配置、新包与真实升级验证、最后发布确认”三步后于2026-10-20明确 **“继续吧，有需要的DD我”**。本轮本地准备及受控升级验证获准，无需再问是否开工；CU完整矩阵继续精简，运行/安装前先核owned实例与合成profile，缺人工环境先完成独立工作再只问必要操作。正式制品/频道上传、push、tag/Release及购买仍不执行。
- 执行计划：[2026-10-20-production-update-source.md](../plans/2026-10-20-production-update-source.md)。新树 **C:/Users/KAIR/.codex/worktrees/windows-update-production/JDLENS-V2** / **codex/windows-update-production**，起点 **dbd4387a61da150b0c9b1f0f27e0344e09da2e82**，root独占功能写权；main仅主持记录。当前69树，旧68树及3历史dirty不动。新生产写域仅 `apps/desktop/update-config.json`，其余为限定文档与Git外秘密/ignored测具；保持版本alpha.0、contracts和业务源码。
- 长期Ed25519身份已由已审CLI生成：keyId `jdlens-production-20261020`，公开PEM SHA256 `89e48ed752ba75cee2a2e12eb204dbe8eee4bb87153e0beea4a4fb346dc3dd23`。私钥只在Git外 `C:/Users/KAIR/.jdlens-release/production-20261020/`；私钥/DPAPI备份ACL均仅当前Windows用户和SYSTEM、无继承，实际内存恢复逐字节相同，不打印私钥、不生成恢复明文。DPAPI CurrentUser只作本机保护，不是跨机灾难恢复。非秘密收据 `temp/windows-desktop-host-review/production-key-metadata-20261020.json`。
- 功能候选 **ea114e162d477007babc4ac8d6d203d50a119e50** / clean，只改配置到香港桶 `/updates/`、频道alpha和上述公钥。配置SHA256 `236c9be143b70ead767679cecb914cec2541b62c3018a97c1f0e3db0701e47dd`；实际parseConfig、main/bootstrap编译值、app-update.yml无feed覆写均核实。desktop lint/typecheck/build/test50/test:contract2均native0。首次test遗漏新树CLI所需dist构建而native1，原红保留；build后同50测试绿，未改源码/测试。两次原始门禁目录及逐log hash见 [正式源准备记录](../desktop/PRODUCTION-UPDATE-SOURCE.md)。
- 只读 `production_config_review` 已STOP：0 Critical/Important/Minor，实际编译配置AST逐字段一致，原OSS测试签名正控有效，生产根拒绝/改production keyId仍UPDATE_SIGNATURE、仅频道反例UPDATE_MANIFEST。主持全文核报告/脚本及20输入绑定、4输出hash零异，有限配置 **PASS / REVIEWED**，本地合并 **b082dd50e412a65e7932ba9b9b3d8b959d57d6fe**。收据 `temp/windows-desktop-host-review/production-config-review-accepted.json`；独立报告SHA256 `474186ddaa9f6f53a3a3cc19aa594e20f091f59e05fd0a07235032cfa07e25a7`。该review不代替安装、正式源或发布验收。
- 当前main配置enabled=true，固定根/alpha；本轮没有向云端 `/updates/` 上传对象或开放权限。精确冻结源 **c0315c136e5e79f94f7448c741dded8586545666** / clean：真实 `pnpm run check` native0 /545.841秒，五phase 10/18/19/11/9成功、缓存全0，Web709/desktop50/API168；默认fresh package native0 /321.651秒及实际static smoke0。没有重跑不受配置变更影响的旧246浏览器矩阵。
- 新包 **128232658 bytes / SHA256 8a35926a838fcd40367edb44d2a647d21af97387a693beb7ba27a1f185098060**；新ASAR681873 bytes /c39b31ecbf894632e3c5ac7df1096718a3e68011b18aec7f07da67fdf3b30e35，4705普通文件/0链接、6fuses、精确6项ASAR、实际嵌入固定长期公钥均核；完整合成Key UTF8/16LE和有限完整PEM扫描均0。Setup/程序实际NotSigned，不把Ed25519频道签名当Windows签名。逐hash封存副本 **C:/Users/KAIR/AppData/Local/Temp/JDLens-production-updates-c0315c13-sBHZQY/**，不声称密码学不可变。
- 同一冻结HEAD的生产CLI prepare0/sign0/实际协议verify0，长期keyId、alpha、sequence1，离线文件 **C:/Users/KAIR/.jdlens-release/prepared/alpha0-c0315c13-cb34df20291741c2abc2f6d005baddf1/**。有效期2026-10-20T16:28:26.933Z至2026-11-03T16:28:26.933Z；实际签名翻转拒绝UPDATE_SIGNATURE，同alpha.0客户端不触发升级UPDATE_VERSION，未来须更高alpha.N。本地新包/离线范围接受，不等于在线下载、安装或发布PASS。所有prepare/sign结束时仍c031/clean，**来源冻结周期已解除**，可以补运营记录。具体原件路径见准备报告；无网络/上传/EXE执行。
- c031新Setup已真实覆盖owned b264：NSIS native0，2026-10-20T16:38:27.6606137Z至16:44:44.9655627Z；32082FSW事件/0overflow、17进程、旧卸载器CAPTURED，4外部canary完整，内部正常移除。实际安装4705payload全hash一致，仅额外普通卸载器，6fuses/策略均核；closed synthetic profile **184文件/23165477 bytes逐字节一致**，完整合成Key明文0。原件 `temp/windows-desktop-host-review/production-controlled-upgrade/20261021-003822-4778d2af037f485a82573ddd0c062cd9/`；45绑定索引 `PRODUCTION-SOURCE-EVIDENCE.json`。这不是线上SDK下载/交接更新PASS。
- 已真实启动新EXE/端口归属：主PID52556（创建2026-10-20T16:47:30.5432300Z），31873 owner44632为其直系子。最初用Hidden启动仅确认进程，用户报告“没打开”；随后sky.launch_app同一安装EXE触发已有实例显示，返回窗口72012/“总览 — JDLens — JDLens · 2.0.0-alpha.0”。CU置前两次均failed to activate captured window，按指引停止；用户后来确认能看到工作台、原测试母版和“验收配置-ONLY-SYNTHETIC”保留、Key末4 b3e4匹配。startup/window-display-correction原件保留，不把初始进程启动误写为UI已验。

### 当前阻断：设置页连接测试版本错配（新发现，修复中）

- 用户真实测试返回 `VALIDATION_SCHEMA`、requestId `e1da02ca-8c86-4d41-97cd-ac30b9d3be03`。前端 `connection-test.ts` 发送 `settings-connection-test-v1`，实际后端 `Api01Service.validateRequest` 仅接受 `2.0.0-prompt.1`；其他AI功能已用后者。本次HTTP到达服务器前请求头会解析受保护Key，未见SECRET_*，但不冒充真实Provider成功；测试端点/模型仍为刻意不可用的合成输入。
- 不能将该错误简单视为测试Key无效或忽略后正式发布。**c031包及其离线签名保留作证据，暂停作为发布候选；不得上传其EXE或alpha清单。** 长期根/OSS已关闭测试及配置有限review不重开；不改冻结contracts或放松后端版本校验。
- 新树 **C:/Users/KAIR/.codex/worktrees/windows-connection-contract/JDLENS-V2** / **codex/windows-connection-contract**，基点 **e989a253ac65d9d116e497f78953785d8b99ed46**，root独占；70注册树，旧69树/3历史dirty不动。计划 [2026-10-21-connection-test-contract-fix.md](../plans/2026-10-21-connection-test-contract-fix.md)。按systematic-debugging/TDD先真实后端红再最小修复、独立复审、本地集成和新包；不凭mock契约接受掩盖业务版本拒绝。
- 用户已回复“已正常退出”；2026-10-20T17:26:08.7956654Z实际0 JDLens.exe/0 listener31873，安装前仍须即时重核。不擅自强杀或删profile。首次显示修正属测试启动方法，不改产品启动源码。
- 真实前端函数/生成client/实际Fastify+API-01版本校验的新增2回归：旧标记正控真实VALIDATION_SCHEMA红，未知标记反控绿；只将前端标记对齐2.0.0-prompt.1后，实际后端2项及设置/Key相关共28绿。旧隐私wire断言仅同步预期版本，原exact keys/无业务正文断言均保留。功能树仍未提交，不能视为交付。
- 默认并发全量先因旧隐私预期1红，更新唯一版本预期后另次708绿/3失败（新回归5秒、旧Key测试hook10秒、旧application视图等待）；保留原日志。未改断言/时限/重试，同源maxWorkers=2/minWorkers=1实际73文件/711全绿（127.029秒），普通生产Web build native0/115.445秒。当前lint/typecheck均native0。据此仅补必要测试并发设置及实际后端源码的Turbo缓存输入，再完成正常命令门禁和独立复审，不放松产品校验。原件在功能树ignored temp/connection-contract-review*及temp/connection-contract-bounded/。
- 本次恢复收据 `temp/windows-desktop-host-review/connection-contract-resume-20261021.json`：main b8f0c52a73d543b7c7b70ed3560e43b946dd2580 / clean，70树，仅新连接修复树3文件进行中及原3历史dirty；其他树不动、contracts a289不变。当前交付暂停仍以本段为准。
- 实际候选现为 **37ec8e4c8d51e2a2d824324358e60a85dbcf0db4 / clean**，前一fix提交c510a08，后为test配置，共5文件；正常命令lint0/typecheck0/test73文件711绿116.427秒，普通生产build0证据同生产/测试源码。Turbo dry实际390输入/58 API项且原dependsOn保持。`production_config_review`的新跟进一直pending_init、未执行；按用户节省模型额度要求中断撤销并明确STOP。改由显式gpt-6-luna/high、无全历史fork的 `connection_contract_review` 做同一有限复审及单常量撤回变异，独占该树临时变异权；root停止该树写入/测试，main只写运营记录。没有合并或新包。
- 发布收尾计划 [2026-10-21-preview-publication.md](../plans/2026-10-21-preview-publication.md)。独立文案树 **C:/Users/KAIR/.codex/worktrees/windows-preview-publication/JDLENS-V2** / **codex/windows-preview-publication**，基点50321319f01439323675953937625304907b811e，root独占；71注册树，现仅准备固定下载/更新体验及真实公开联系方式说明，可与连接修复复审并行，不触碰其树。不改业务/契约/锁/版本；最终组合通过后才打包/发布。
- 文案树现候选 **102fa3c4259f152effb5f5e17e1c8e3a8ecdc5cc / clean**，10文件（文档及唯一产品页docs/page.tsx），frozen install native0/lockChanged0；生产Web及依赖build0/84.363秒、lint0/typecheck0、原709测试workers2/min1全绿109.646秒，原预算/断言不变。门禁后仅校正文案两处“设置”为实际“帮助→检查更新”及UPDATES末段最新授权。`connection_contract_review`当前独占只读文案核对，root暂停该树写入；不重跑旧源码或大门禁。维护者GitHub API当前公开邮箱1972678321@qq.com、qq.com三MX已实际核；收据preview-contact-public-profile-20261021.json SHA256 baa8e5ff7cfd8ab67d36f2f0ca8693d5d4adb58a6e182d6e004676c7cc051b38。只采用已公开联系地址，不发测试邮件、不开新服务，不声称端到端投递已验。下载链接为待发布固定目标，不能声称已可下载。
- 连接修复独立实际2绿→单常量撤回1红1绿（VALIDATION_SCHEMA）→原字节恢复2绿，native0/1/0、clean STOP。v2报告SHA256 61a2dd0f3f134ead741f3dcb0fef66674b29da168bac8de4f057afbb7a0b5f50；主持全文读日志/转录及24输入输出hash零异，有限源码复审接受并本地merge **91e09d850183c046dba489558f0c0a74d57c78d4**，first-parent仅5文件。详见[有限集成复审](../desktop/CONNECTION-TEST-INTEGRATION-REVIEW.md)；root check/新包/安装发布不随此结论自动PASS。收据connection-contract-review-accepted.json；71树合并前实核connection-review-before-merge-git.json仅文案10文件进行中及原3历史dirty。
- 文案有限复审0 Critical/Important、1 Minor（发布前直链可能不可用）；主持全文核报告和26绑定零异，有限接受并本地merge **4ba2e07c6f2299cff064cf905b6f12efd489737d**，first-parent仅10文件。Minor不阻塞本地集成，作为发布硬顺序保留：在分发新app/docs或公告前两个精确URL必须实测200且字节/hash正确；当前仍待执行，不在已发布产品流里加入临时发布流程细节。独立报告SHA256 7b75a591ed8bb910702819b0be7b2b01045e23a24eef29b01d7860a3499b6add，主持收据publication-copy-review-accepted.json；两功能树均clean STOP。
- 精确固定来源 **4a03c0cb9c7ec2ebf5db3f79aec0ea45c07b46ab / clean**：真实无缓存check native0/628.100秒，五phase成功10/18/19/11/9、cache全0，Web711；默认fresh package native0/355.605秒、static smoke0；离线prepare/sign/verify0/0/0，签名变异拒绝、同版不升级。全过程同HEAD/clean，**来源冻结已解除**。新Setup128232085bytes /SHA256 bb722fdb4f58009a23fb86d1a50195c1d4c9610844b17c67b7d0c5795016bf88；4705普通文件/0links/6fuses、秘密标记有限扫描0、真实NotSigned。封存及离线目录和原件见[新来源准备记录](../desktop/PRODUCTION-UPDATE-SOURCE.md)。新包实际安装/分发仍待验，不把静态或协议范围记整体发布PASS。
- 新4a03Setup真实覆盖c031 native0，2026-10-20T18:33:25.2573507Z至18:36:39.800531Z；32089FSW/0overflow、18进程、旧卸载器CAPTURED，4外部canary/精确注册leaf均保留。原件connection-contract-controlled-upgrade/20261021-023322-cc660159ab654b9e893651ecf6c7c82b/，native session48779已结束，不重启。runner身份常量hash a104b91551b575324409dc131c367ef1573dceb17c48c1df8f22615b23c3d2cb、PS parse0，未改Setup。
- 主持安装后独立全量核：4705payload全部hash等于封存新源，0links/6fuses/策略正确，仅额外普通卸载器167208bytes；closed普通合成profile **208文件/24915725bytes逐字节相同、完整Key明文0**。installed-static.json在上述attempt，ctx已仅在比较成功后更新currentSource=4a03及Setup bb722fdb…；程序ACL保持原样，不删真实用户资料。实际已安装前端settings chunk30771bytes/SHA256 6a57b22d9a3e57331d10a658116e40215a982dfe217a45505f3dbfc82a471f77，真实请求内新版本/probe正控唯一、旧标记0，与封存chunk逐字同；compiled-settings-request.json不冒充UI或Key解密。
- 正常sky.launch_app启动后实际窗口852036/“总览 — JDLens — JDLens · 2.0.0-alpha.0”，仅启动/窗口inventory两个CU调用、未做全矩阵；进程36664及31873 owner5608为其直系utility child，真实安装EXE仍NotSigned，startup.json已存。一次人工问题已异步请求：原合成配置点测试连接，回传文字/错误码以核实际Key读取和请求；尚未回复，不据进程/掩码/静态chunk单独宣称Key解密接受。
- 上述人工问题已由root完成实际小范围CU替代，已告知用户无需重做：初次无截图的索引点击报coordinate input geometry is unavailable，刷新截图支持的观察后一次恢复成功；真实总览仍见原母版ID/名称及原合成配置。导航AI设置，原Key掩码末4 b3e4、https://127.0.0.1:9/v1及synthetic-model保留；仅点一次原配置“连接测试”，实际返回 **SECURITY_ENDPOINT_BLOCKED / requestId 4eea9c6f-a0cd-43af-af55-4a7a51b70fa3**，旧VALIDATION_SCHEMA和SECRET_*均未出现。真实Key读取/请求链已越过旧版本拒绝，回环端点按预期被挡；不声称真实Provider认证或付费调用成功。ui-settings-before-test.txt、ui-connection-test-result.txt、ui-connection-test-receipt.json保存于新attempt；未扩展完整CU矩阵。
- Playwright控制台实际终态已核：Setup与4配套文件全部5/上传成功5/上传中0/失败0，目标updates/releases/2.0.0-alpha.0/，Object ACL私有、外网域名，未上传local-upload-index.json。Setup标准元数据保存后重开核实application/octet-stream及public, max-age=31536000, immutable、source-head=4a03原样；原件oss-production-five-uploads-success.txt/oss-production-setup-metadata.txt。限定Policy已准备在正常编辑UI中，尚未保存；频道未上传。[候选交付记录](../desktop/RELEASE-CANDIDATE.md)已明确本地接受与NOT RUN，接续真实匿名下载及频道最后上线。
- 本次恢复实核main **cbb7e8f931f44ed44edcaa264d27194b495bfb71 / clean**，全部71树/仅原3历史dirty，contracts a289不变；收据release-resume-20261021-upload-done.json。当前包源仍4a03，之后只有运营文档。独立网络预检报告00f96fb8…全文核读并19绑定零异（host-preflight-bindings.json）；主持发现ignored测具的未绑定responseAllowed、Windows绝对路径归一化及header后idle回调问题并作本机修正，不改产品模块、不把预检当线上PASS。实际网络校验仍待源开放后执行。
- 已复用自建Playwright profile重开原jdlens-oss-readonly session，实际OSS控制台登录仍保留；仅只读恢复，未上传或改权限。新进程pid38084仅本次观测，不据旧pid操作，不导出Cookie。
- 本轮恢复收据 `temp/windows-desktop-host-review/production-source-recovery-20261020.json`：main dbd4387/clean、68树/3历史dirty和contracts a289均核实。10-21再恢复收据 `production-source-resume-20261021.json`：main **689077bfea36c6a72124e24e4c263aa07453e20b** / clean、69树、仅新增配置树dirty及原3历史dirty；配置树随后提交ea114e1/clean，旧树不变。以下10-19证据继续作为已关闭基线，不重复其源码复审；新配置需新构建、验证和产物身份，不能把旧disabled包移作新包PASS。

### 香港 OSS 测试源实链通过；正式源尚未启用

- 用户已有阿里云账号、没有已备案域名，后续已完成独立 Playwright 窗口登录；root 实际读取 OSS 概览/列表/既有桶基本信息，确认 OSS 已开通、现有1个北京标准 LRS 私有桶（48KB/1对象）、生效资源包0；没有读取该对象正文或改动既有资源。资源包0不等于没有地区固定免费档。既有桶创建于2026-03-04，不能据此断定 OSS 首次开通日期；一次随机不存在路径的匿名 GET 返回403/AccessDenied/EC0003-00000001，收据 aliyun-endpoint-probe.json，仅证明该私有资源匿名不可读，不冒充默认域名有效下载正控或 PublicEndpointForbidden 结论。
- 阿里云官方规则核实：中国内地新用户默认公网域名的数据 API 限制与香港不同。此前按专项批准创建 jdlens-updates-hk-20261019 香港标准LRS私有空桶；本轮新授权后，root 通过保留的独立 Playwright session 上传5个无用户数据测试对象（约2MiB），并验证同账号香港默认 HTTPS 域名实际可匿名下载；不再只根据政策推断。真实128MB包、全国网络与正式分发仍未验。
- Cua 浏览器只读 inventory 定位原 OSS 页，getTab 一次超时/重试报 Debugger unattached；未取得页面 DOM 或进行云修改。用户明确建议 Playwright 后，按已装 CLI 0.1.7 检查：原 Edge 无 CDP port/pipe；一次 attach --extension=msedge 报 Extension connection timeout。不反复重试、不安装扩展、不重启用户浏览器。
- 独立 Playwright session **jdlens-oss-readonly** 及独立普通 Temp profile 保留，未复制原 profile/Cookie；启动返回 Browser pid60172（恢复必须重核，不据旧PID操作）。唯一目录及 profile 指针在 ignored temp/windows-desktop-host-review/aliyun-playwright-context.json。新窗口已实际读到 OSS 页面，不再要求重复登录；页面 loading 时等待可见目标，优先局部 snapshot 或 DOM 文本，避免重复全页/截图。两个点击/复杂snapshot方法失败保留，不是云或产品失败。
- **当前权限**：Bucket ACL仍private（完成后重新核checked），账号BPA原本off且未修改；只将本桶BPA从on改off，以启用限定目录匿名读。保存的唯一Policy只Allow Principal *、oss:GetObject、资源 connectivity-test/20261019/*、条件SecureTransport=true；没有List/写/删除授权。创建时私有空桶+BPA on只是历史，收据 aliyun-hk-private-bucket-created.json 保留；不能拿它覆盖当前BPA off/已有测试对象状态。北京桶未改。
- **实际测试**：基础两文件95B/1MiB实际下载与原件逐字节/hash一致，Range206/1024B正确；匿名List、前缀外随机不存在路径、随机新名零字节PUT、HTTP读取均403。独立测试base为 https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/connectivity-test/20261019/updater/ ，频道oss-test、版本2.0.0-oss-test.1；本地临时Ed25519私钥仅内存、不导出或落盘。生产parseConfig/fetchEnvelope/authenticate、响应守门和UpdateCache.verify在独立Temp上实际通过；三GET200/TLS有效/无鉴权Cookie/应用代理/重定向/压缩，签名翻一字节UPDATE_SIGNATURE、同长制品翻一字节UPDATE_CACHE，恢复后再绿。合成Setup只有1MiB、明确NOT EXECUTABLE/非PE，不执行，不能冒充真实安装。最终3更新对象no-store、JSON/JSON/octet-stream；第一次因缺缓存头的实际失败保留，修UI元数据后同断言native0（2026-10-19T08:33:45.262Z）。完整范围及正式配置预案见 **[OSS-UPDATE-SOURCE.md](../desktop/OSS-UPDATE-SOURCE.md)**，22原件hash索引 **temp/windows-desktop-host-review/OSS-SOURCE-EVIDENCE.json**。当前电脑1MiB约9.8/11.9秒，不代表全国速度；目录外403不是现存对象拒读实证，Range不是应用续传验收。独立只读交叉核与主持只接受此有限源测试范围。
- 官方中国站当前香港价表由独立角色核实：[OSS价格](https://www.aliyun.com/price/detail/oss)：标准LRS前5GB容量免费、超出0.136元/GB/月；外网流出每月前5GB免费、超出至10TB为0.75元/GB；标准PUT/GET每月前500万/2000万免费、超出各0.01元/万次。地区固定免费档与新用户试用分开；既有已开通OSS账号不满足重新领取新用户试用的“未开通OSS”条件，过去已领取剩余未核。免费档不是账单硬上限，也不保证永久免费；使用/公开访问可能产生按量费用，不能承诺账单0。本轮只有获批小规模测试流量，未买域名/服务器/CDN/加速/套餐；没有正式制品或频道发布。
- 本次68树核验 **temp/windows-desktop-host-review/aliyun-update-source-recovery-git.json**：main 96d833c/clean、contracts a289、3历史 dirty 原样、其他树未动。本次仅运营文档变动，测具与公测试件在ignored/自有Temp；生产源/版本/默认配置不变、根门禁不重跑。不读取Cookie/云密钥，不自动登录/解决验证码；不重开已关闭源码复审。临时测试key不等于长期发布key，客户端仍enabled=false；正式/alpha源配置、真实包上传和频道发布须先准备具体交付，再向用户确认。

## 2. Git 与职责

- 固定主仓 C:/Users/KAIR/Desktop/JDLENS-V2，本次恢复main cbb7e8f931f44ed44edcaa264d27194b495bfb71 / clean；当前真实新包源4a03及连接修复/文案均已审合，旧c031仍禁止发布。文档提交HEAD从实际Git读取，不循环回写自引用SHA。当前71树/原3历史dirty见release-resume-20261021-upload-done.json；旧69/70树收据为历史。恢复仍须全文读AGENTS/本页、核main/branch-vv/全部worktree HEAD/status，再行动。
- 冻结 contracts tree 恒为 a289d77a3dae28e11ba0c3f4c4360fe66dbdf728；无 CCR 不得改。业务存储仍 Dexie/IndexedDB，后端无状态，不增第二真值或服务器业务库，不因桌面壳改成 SQLite。
- origin 私人仓库 https://github.com/KAIR38324/jdlens-v2.git；本次 fetch/ls-remote 已核 b415a1d 为 main 祖先、0落后/134领先；仅 refs/heads/main 普通快进、push.followTags=false，push native0，远端 ls-remote 与 7a0bb1427313bc59d16280f1397da48db210c17e 一致。独立路径级核134提交/189路径，contracts不变、proof16fb非祖先、无禁入路径；没有 tag/Release/部署/制品上传。新增 workflow 仅手动 workflow_dispatch，无 push 自动发布；本次未触发。同步记录的最终远端核验另存 ignored 收据。
- 当前注册71树；此前同步68树及后续69/70树核验收据均为历史基线，当前新连接修复树复审、发布文案树root独占、配置树clean STOP及3历史dirty如上，其他历史作者/复审STOP、写权交回root。不得擅自reset/stash/clean/delete历史树；不读/参考旧JDLENS。feature owner不写main/STATE、不自判PASS或merge。

| 树（均 C:/Users/KAIR/.codex/worktrees/ 下 JDLENS-V2） | branch / 最后核HEAD | owner / 当前状态 |
| --- | --- | --- |
| windows-preview-publication | codex/windows-preview-publication / 102fa3c4259f152effb5f5e17e1c8e3a8ecdc5cc | clean STOP；有限独立文案审查及26绑定核已接受，已合main4ba2e07；1Minor以真实链接发布顺序收口 |
| windows-connection-contract | codex/windows-connection-contract / 37ec8e4c8d51e2a2d824324358e60a85dbcf0db4 | clean STOP；有限独立变异及24绑定核验已接受，已合main91e09d8；组合4a03门禁、fresh及真实安装已验 |
| windows-update-production | codex/windows-update-production / ea114e162d477007babc4ac8d6d203d50a119e50 | clean STOP；有限配置已独立审合main；新c031包已验保留但因连接测试阻断暂停发布，旧树不复用 |
| windows-desktop-updates | codex/windows-desktop-updates / 3e3f3af8361f2225b7037696ee612919162d0c3e | clean STOP/写权交回root；生产944d4a7，后续仅两个无执行模式前置和docs；46源主持hash核0 |
| windows-update-release | codex/windows-update-release / 47a7fb983570acae2056e957175135ffe093c063 | clean STOP，独立复验及主持hash核已关闭，已审合main |
| windows-update-package-proof | codex/windows-update-package-proof / 16fb06fd9097c6ac7431eeeabfebf99fc963c520 | clean STOP；仅3文件test-only提交，真实fresh/CLI正负链已核；禁止合main、执行Setup/JDLens或安装，私钥在自有Git外Temp |
| windows-preview-print | codex/windows-preview-print / b3874d17052d55371b26e2b4e4c43aeb865f7344 | csp_independent_prepare clean STOP；仅分页器+新4unit/1browser，149原件主持核0异，不自判PASS；旧proof树只读 |
| windows-preview-print-review | codex/windows-preview-print-review / b3874d17052d55371b26e2b4e4c43aeb865f7344 | update_network_independent有限复验完成clean STOP；4unit/单谓词mutation/恢复/同1browser；40原件主持核0异；旧review树只读 |
| windows-desktop | codex/windows-desktop / b264061c07373b1e9b938913ec7ff501972745e6 | clean只读；封存中间安装包源，禁止再写 |
| windows-desktop-review | codex/windows-desktop-review / 3f4e00551c4743a744694b1421ca92570eadf838 | tracked clean STOP；controller与Task8独立审已完成，主持分别核234/138项0异 |
| windows-desktop-secrets | codex/windows-desktop-secrets / 6392e3ffbaacdeb6d2deec1b053f76d48c5719aa | clean STOP；Task7 47a7原49/noGit/坏.git复验已关闭，历史证据保留 |
| windows-desktop-csp | codex/windows-desktop-csp / 76b5c1eb1ddff88fae0613b461c16248a8f76730 | clean STOP，帮助页修正已合main |
| windows-release-sse | codex/windows-release-sse / a12f888db30dad95c759e4e99c642d1539c6b95c | clean STOP，已审合main |

三历史dirty保持原样：pre-uat-qa e6020c954af4df500448e18844ba67592f888c86 的两tracked（pre-uat-local-privacy.spec.ts/PRE-UAT-QA-1-Delivery-Report.md）；rs3-review detached341dac080d2168ba86b542904827719c5a9ae87c 的 untracked rs3-review-pdf-parity.test.ts；uat-a01-review detached56da57fab2a618825e009f084a2af614d44368c2 的两untracked uat-a01-host-probe.mts/uat-a01-jd-page-probe.mts。其余历史作者/复审树不擅自复用。

## 3. 此前主线与 disabled 默认包（历史基线）

源 b14ec5681130d3cdef807f4905476dc9b7c297b4，产品 2.0.0-alpha.0，Node24.19.0/pnpm10.5.2。完整门禁原件目录 temp/windows-desktop-host-review/final-main-updates-b14ec568-37689a708f494160920bfcc74600247e/：

| 阶段 | 真实结果 |
| --- | --- |
| frozen install / contracts:check | native0；5.832秒 / 86.229秒 |
| pnpm run check | native0 / 581.251秒；TURBO_FORCE=true，lint/type/test/contract/build 成功总数10/18/19/11/9，五phase缓存全0；Web709、desktop50、API168 |
| E2E build | native0 / 71.479秒 |
| Chromium 原245加新1 | native0 / 851.099秒；246 expected，0 unexpected/flaky/skip，246 trace，worker1/retry0 |
| 最后普通 Web build | native0 / 69.230秒 |

原245名称、位置、expectedStatus和逐项预算逐一核对未弱化；4个既有 generated evidence 逐 Buffer 保全后恢复。HOST-REVIEW.json 绑定14份原始日志/收据。门禁首尾同 b14/clean，最终3100/4010无遗留。父进程 NO_PROXY 加 loopbacks 的方法修正有真实代理400误识端口的原红探针，未改测试/配置/预算。

默认 pnpm run desktop:package 真实 native0 / 294.703秒（非 --built/--staged），实际 smoke0 后生成 fresh-default/sourceClean=true 来源收据；原件 temp/windows-desktop-host-review/final-package-b14ec568-1e92fec05f5f4b9395057fcc8df942f6/。唯一目录全 hash 复制封存 C:/Users/KAIR/AppData/Local/Temp/JDLens-final-updates-b14ec568-zM8Ma7/；不声称 readonly/ACL 或密码学不可变。

- Setup JDLens-2.0.0-alpha.0-x64-Setup.exe，128230813 bytes，SHA256 15157d2f3247c493ba2baeb11cf58c782b71c5c40fad40a2fc8335791477481a。
- ASAR 681571 bytes，SHA256 7b53f6a26284e473dbc77e4cb0e5c41ef39f6f9b84473b20fdf8006d71952dd7；精确6项（dist目录、4模块、package.json），4模块逐字等于实际dist。
- 主持全4705普通文件/0链接逐hash，runtime4627payload+3metadata=4630、115组件，resources根5项；实际6fuses符合原禁/启位；受控中文空格安装leaf最长225，不保证任意路径。
- 已知合成业务Key UTF8/UTF16LE匹配0；完整base64私钥PEM明确有限标签/编码模式匹配0，不声称任意编码检测。实际 Get-AuthenticodeSignature 两项均 NotSigned；builder signing日志不是签名成功。
- 原始源及编译 ASAR 配置均 enabled=false。当前包没有真实在线更新源。生成 Setup/JDLens.exe 未执行；DEP0190 shell参数警告原样保留。

独立实际默认包报告在 windows-preview-print-review 树 temp/default-artifact-b14-crosscheck-2026-10-19T05-37-08.817Z/REPORT.md，SHA256 274d8e293bea48fc5c24724f14c819eeefed1009a836b87f289defaf5a6c589c，native0/clean STOP。主持全文阅读报告/测具并核22索引原件、34实际原件读取绑定、11主持metadata绑定和4630 runtime索引零异，收据 default-artifact-independent-evidence-verified.json；总证据 FINAL-LOCAL-EVIDENCE.json，均在主仓 ignored temp/windows-desktop-host-review/。独立核签名 OS 收据而未重查签名/重扫秘密；Setup压缩payload未独立解包，所核为unpacked与Setup分别hash/producer绑定。只接受已说明的本地自动/静态范围。

## 4. 已关闭源码与证据边界

更新3e3f3af合13acad7、CLI47a7fb9合e9de61b、打印b3874d1合03864af，源均已独立接受；不得按历史作者候选文字重启。产品行为详见 [UPDATES.md](../desktop/UPDATES.md)：固定 HTTPS/频道/Ed25519 公钥，提示后确认下载；运行中不 quit/relaunch，普通关闭不安装；下次新进程在窗口/utility前恢复已有候选、全验后再次默认稍后询问安装。有效PID只表示OS交接，不能当安装完成。国内分发可接固定自有HTTPS源，实际国内网络未验。

已核：83协议断言/撤签名变异，Windows FS26/撤SHA512变异，真实SDK三进程冷恢复，非作者10组实际wire/取消重试及撤guard变异，controller8组/启动一次性门变异，实际Electron同步spawn正反控制，CLI原49及真实noGit/坏.git/GIT环境failclosed与sourceClean变异，Task8实际bundle闭集及来源失效/smoke协调控制。作者与非作者原始红均保留；成功apply替身、7byte不可执行网络fixture、明确stub协调器不冒充真实安装。

许可例外 lazy-val@1.0.5 仅上游 author/MIT metadata、无LICENSE；明确 package-metadata+supplemental-notice，单列标准MIT补充notice，不发明版权年/持有人。最终17组件/15实际bundled/18材料逐bytes/hash一致，例外不抹去。

实际 test-only proof16fb06f（仅3文件配置/版本）fresh0/496.507秒；128230821字节Setup SHA256 0e8b9b9e4ce24568732dd9aa660520b6bba2f578458ceb97717955ae511a3674。生产 CLI prepare0/sign0/authenticate正控；另一prepare后只翻转复制Setup一字节同长，sign1/UPDATE_RELEASE_SETUP，未产新envelope/上传清单。主持82原件+12静态核0，独立另核82与源。**禁止合 proof 分支或执行其Setup/JDLens**，它与最终默认包不是同一制品。没有生产私钥，测试私钥仅Git外自有目录，正文不读/输出。来源收据不是密码学attestation。

打印原红为真实print隐藏测量与字体/自动密度重测相交，非纯环境波动；b3874d1只有分页器+新增4unit/1browser，其他2037既有文件逐字不变。第4同步MQL反例在中间fix先真红；最终独立4绿→只撤布局守门2真红→精确恢复4绿及同1browser绿。主持核149作者/40独立及精确Git源。真实main最终246全绿另见上节。

既有Key73776适配/Dexie CAS、SSEa12/R10离线epoch6392、PDF8b5 compiled patch、external5446/preload09d、CSP889/8344、长路径物化、cache7f8/routec9及帮助76均已有限独立关闭并合main。业务备份版本13168b5读取root真实静态版本，原22备份测试与门禁绿；旧ZIP不改。更完整逐项源码/变异/安装证据见本页归档及桌面交接，不重复已完成复审。

## 5. 原样安装已验与 CU 后置安全状态

- b264不可变中间Setup `C:/Users/KAIR/AppData/Local/Temp/JDLens-candidate-b264061-fGUFoE/JDLens-2.0.0-alpha.0-x64-Setup.exe`，128133111bytes，SHA256 `a4a49f41cbed11e4f12f6fc0fc7e11e0abb17d67fa629ead6af0843859c78ad4`，Setup/EXE NotSigned。默认fresh package0/344.07秒，24附件+receipt共25hash核0；4627payload+3metadata=4630/115组件/0links，最长原安装目标225。不是最终含updater包。
- 真b264-over-9f NSIS已native0，四外部canary全hash保留、内部正常删除；32061FSW/0overflow、17process含精确leaf旧卸载器。真正安装全4630集合/hash/0links/6fuses/ASAR再验0；profile升级前后144文件/16914371bytes逐字同，完整合成Key UTF8/16LE明文0。
- 原样b264真实拒写program ACL下，旧向导/Provider保留，创建母版 `5b80684f-38f3-4c58-9f38-0f0143bfa3b7`，编辑头衔已保存revision2，CSP原红不再出现。ZIP实际3405bytes/SHA256 `cf3b37e5426499eb8c01991e050d0aab518c28c78db0403341c75fc0fd3b2671`，用户手动SaveAs；非作者12成员/11集合/全部checksum/schema/依赖/三篡改控制绿，主持完整合成Key解压扫描0。原样坏hash ZIP明确拒写确认；额外成员曾输错测具名，不算产品红/闭集通过。
- **CU按用户指令后置；此前物理 Esc 后未再调用。** 程序原SDDL已精确恢复，`temp/windows-desktop-host-review/installed-ui-context.json` 的programAclRestricted=false，activeAclBackup为installed-b264-original-acl.sddl。实际安装leaf：`C:/Users/KAIR/AppData/Local/Temp/JDLens-installed-a2a9786479f246db832e2b1042c06cfc/中文 安装/JDLens`。10-21新批开始实际已无JDLens进程/31873监听；不依旧PID行动，任何安装仍先即时重核。
- 活动profile为普通 `C:/Users/KAIR/AppData/Roaming/JDLens`，本轮开始前不存在、ownership标识合成；isolationRevision3，**不是junction，不能当link删除**。Codex宿主虚拟化realpath可映射LocalCache/Roaming，不能靠字符串不等误判/乱清理。旧自建junction target完整保留在ignored synthetic-profile；禁止读/替换真实用户目录。ctx.syntheticKey是仅测试标记，不打印/提交。
- 仍NOT RUN：合法2.0/2.1 ZIP实际恢复/往返、新独立自定义版本和母版不变、真正多页A4/Letter PDF、安装后Key真实重启解密/恢复、原样外链取消/键盘缩放、最终含updater安装升级及真NSIS。真实无Node干净VM/Windows新用户、真实付费Provider、云CI、公开下载链路/真实国内CDN也未验。保持源码/合成/实际安装分层，不移旧PASS。
- 历史A08曾旧siblings被清理原因未知，正确注册受控后未复现；A11原包cache291长路径卸载native2→仅66生成cache保全移出→同包native0直接因果已修。旧R02 LevelDB junction profile失败根因未知，新普通profile原样可用；不因此迁SQLite。不要重新开启已关闭源码审查，保留历史红。

## 6. 产品、媒体与档案

唯一事实母版、逐提案/CAS、不可变来源和无Key离线组装保持；共享契约2.0.0及备份2.0/2.1不因alpha版本改号。Provider仍联网按需请求，不宣称完全离线AI或全库加密。原M5/CCR13/主页/全QA本地试用已完成，不重新启动。旧245门禁仅作历史，新组合以本次b14/246证据为准。

视频及制作源码/说明仅本地ignored，不进GitHub或安装包；MP4从未入Git。55bcd29取消跟踪、用户已授权同步b415a1d的历史保持，不重写历史或重新加视频。

本次收尾前运营快照逐字归档：[INTEGRATION-STATE-ARCHIVE-2026-10-19-LOCAL-UPDATES.md](INTEGRATION-STATE-ARCHIVE-2026-10-19-LOCAL-UPDATES.md)，27366 bytes / SHA256 28bd0b430fa8969f485559f25fc7574886980ad6df158d67cccb69f9bf7b8408。其中“Task7阻断/Task8进行中/待最终门禁”是逐次历史，当前均以上文结论为准。此前76KB档案 [INTEGRATION-STATE-ARCHIVE-2026-10-19-REMOTE-UPDATE.md](INTEGRATION-STATE-ARCHIVE-2026-10-19-REMOTE-UPDATE.md)，76426 bytes / SHA256 91605529beaac9c3c261f0b740d70d8bd3dd074ed329cf4cb3fd61f9b8d4771e，继续保留。

必读 WINDOWS-DESKTOP-HANDOFF、首发准备、PRD/TRD/M0及 AI-PROJECT-HOST-HANDBOOK 仍有效。档案是历史证据，不授予 push/上线权限，也不能把后置 CU/NSIS/外部矩阵标为完成。
