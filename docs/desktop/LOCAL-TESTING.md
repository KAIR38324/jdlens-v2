# 本机独立测试版

用户选择：复制一次正式版资料，之后正式版与测试版各自保存。小修复先在本机验证，可累计多项修复后统一推送、打包和发布。

## 用户操作

1. 正常退出正在使用的 JDLens。
2. 双击桌面“JDLens 本地测试版”。窗口标题含“本地测试版”及源码短编号。
3. 使用原资料的独立副本进行验证。例如资产库→导入文件→选择 PDF→开始解析→校对→确认创建母版。
4. 测试版新建、修改或删除的数据只影响测试目录。需要保留的测试成果，可先用应用的数据中心导出备份，再在正式版明确选择合并；两边不会自动同步。
5. 返回正式版时，正常关闭测试版，再点原桌面“JDLens”。

两版沿用相同本机 origin/端口，因此轮流打开。入口遇到端口已占用会提示关闭另一版，不会终止进程或清理资料。

2026-10-29 当前测试快照为 **9bb57692**，已修复普通DOCX中WPS元数据、照片与超链接共存导致的安全误报。用户指定DOCX已用实际快照API03在本机解析通过，约0.4秒、原文字完整保留；未再次调用AI。请从资产库→导入文件重新选择DOCX，创建新导入任务。原测试资料、本机DNS适配和新编辑工作台均沿用；正式安装和线上版本未更新。详[DOCX验收](../prd-v2/DOCX-METADATA-IMPORT-REVIEW.md)。

编辑工作台仍可按顺序验证：拖中间分隔线调整比例→在右侧滚动并拖选复制正文→打开“模板”试穿后取消→打开“样式”调整后明确应用并撤销。顶栏显示母版/派生身份，资产库顶部可直接筛选母版。详[工作台验收](../prd-v2/EDITOR-WORKBENCH-LAYOUT-INTEGRATION-REVIEW.md)。

2026-10-23 已完成本机启动验收：桌面入口可打开可见的总览窗口，独立资料目录和正式资料未变均已核对。使用测试快照内解析器验证用户指定 PDF，成功提取 1 页、1517 文本块；仍需用户在界面校对多栏顺序。该解析验证未调用 AI 或创建母版。

## 本机维护入口

这是 Git 外的开发辅助工具，不是新分发渠道或额外的正式安装。工具根目录为当前用户 `~/.jdlens-local-test/`，配置和收据只在本机。

- `start.ps1`：桌面快捷方式的目标；仅启动已准备的快照，不构建、不上传、不重置数据。
- `prepare-snapshot.mjs`：从已验证的干净源码和已构建 runtime 准备新快照、切换 `current.json`。只读正式资料，不创建安装包。
- `seed-profile.mjs`：**仅首次运行**。正式程序关闭时，复制到全新的独立目录；源→副本→源完整文件内容哈希一致后才写成功标记。已存在测试目录时直接拒绝，不能拿它刷新或覆盖测试资料。
- `profile-base/JDLens/`：持久测试资料，后续代码更新继续使用，禁止当缓存删除。
- `profile-seed.json`：首次复制结果，无业务正文。
- `current.json` / `runtime-status.json`：当前快照及真实启动后的版本、资料目录、窗口标题、工作台就绪状态。
- `snapshots/`：本机代码及 runtime 快照；每个快照独立，入口只指向其中一份。

测试 bootstrap 由相同 `runDesktop` 编译，单独固定 `JDLENS_UPDATE_CONFIG={enabled:false}`。正式入口、配置、安装目录、已发布包和更新源均不修改。测试版不接受正式在线更新；维护者准备下一份快照即可，无需 GitHub 或 OSS 操作。

Windows PowerShell 5.1 启动脚本含中文时必须保存为 **UTF-8 with BOM**；无 BOM 会被按系统 ANSI 读取而无法启动。外层 PowerShell 后台运行，Electron 必须以 Normal 窗口启动；本地 entry 显式显示窗口。验收同时检查 `ready=true` 和 `visible=true`，不能只凭端口或后台进程判定用户可用。更改脚本后用本机5.1执行 `check-start-syntax.ps1` 验证。

## 本机 DeepSeek 的 DNS 适配

本机系统的 UDP DNS 将 DeepSeek 返回为受限地址，而同一公共 DNS 的 TCP 查询可返回正常公网地址。Git 外 `deepseek-tcp-dns.mjs` 因此只对精确的 `api.deepseek.com` 使用 TCP DNS，最多缓存 30 秒且尊重更短 TTL；其他主机继续使用原系统解析。它通过原 Provider 的 `lookupAll` 接口接入，所有返回地址仍经过生产安全检查，TLS 域名和证书校验、连接地址固定及重定向限制保持。不会修改系统 DNS、hosts、Clash 或 SDP 服务。

`prepare-network-overlay.mjs` 从当前快照的桌面 code 创建新副本，只改变 gateway 的 Provider 构造配置，并写 `network-overlay-candidate.json`；不会自行启用。维护者须核对复审绑定、实际 code/runtime 字节及资料路径，再备份当前 `current.json`、切换到候选。更新源码快照后，需要重新准备并核对该适配；不能只把测试入口切回缺少适配的原快照。回退入口配置也不会恢复或覆盖 `profile-base/JDLens`。

测试版的 DeepSeek 配置通过实际 SecretsGateway 与桌面加密保护器保存，不放入脚本、命令行或环境变量。后续使用同一测试入口即可，用户不需要配置 DNS 或重新填写 Key。真实连接成功只代表连接探针通过；PDF AI 导入还必须通过实际解析、结构化和校对模型检查。当前验收结果以 `INTEGRATION-STATE.md` 为准。

## 后续更新测试代码

维护者完成修复及适用检查、提交到本地干净源码后：

1. 正常关闭测试版。
2. 构建受影响包。完整 runtime 依赖 domain/API/Web 的生产输出，不能拿旧 dist 直接暂存。
3. 在仓库执行 `pnpm desktop:build`；使用 `apps/desktop/scripts/stage-runtime.mjs --built` 收集已构建输出，或不带 `--built` 让原暂存脚本构建依赖。
4. 用本机 Node 执行 `~/.jdlens-local-test/prepare-snapshot.mjs`。它核对 stage 中解析器与当前编译产物，再创建快照和入口配置；不会重新运行首次资料复制。
5. 启动测试入口，核 `runtime-status.json` 的源码编号、独立 profile、ready=true、updates=false，并做本次定向验证。

路径和 Node 版本以本机配置及 INTEGRATION-STATE 为准。没有节点运行时或仓库依赖的其他电脑应使用正式安装包；不要把这个机器本地入口当作可外发产品包。
