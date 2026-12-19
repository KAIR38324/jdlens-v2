# Changelog

本仓库的版本流与标签规则见 [docs/VERSIONING.md](docs/VERSIONING.md)：产品版本使用 `2.0.0-alpha.N`（开发期），冻结共享契约独立使用 `2.0.0`。产品在 M5 完成并通过发布验收前不声明稳定版 `2.0.0`。

格式约定：记录已接受的网页基线，并把已发布的有限 Windows 预览范围单列。产品版本不等于共享契约版本。

## [2.0.0] - 待发布

- 简历编辑器新增实时纸面与模板试穿，模板库增至 22 款。改进手机和平板的编辑与分页预览，修复部分长简历的 Letter 导出误报。
- 使用自动排版密度时，编辑器和独立预览会等分页稳定后再允许确认导出，避免确认的页数与 PDF 不一致。
- 扩展 PDF、DOCX 和 Markdown 导入兼容性，改进导入后的字段校对和原文查看。
- 总览新增投递提醒。投递详情可区分历史投递快照和当前定向稿，并可在详情和简历间往返。
- 改进岗位分析审核、证据来源展示和本地备份恢复预检。
- 首次使用时可从总览直接导入文件。折叠校对原文时，母版表单使用全部可用宽度。
- 继续模拟面试时同步会话绑定的简历，回答草稿按会话和题目保存在本机。保存失败可以重试。AI 候选题可分批入库。
- 更新生产依赖。Windows 正式版使用独立的 stable 更新频道。旧 alpha 用户需在正式包发布后手动覆盖安装一次。

## [2.0.0-alpha.2] - 2026-10-22

- 浏览器扩展新增 Windows 桌面目标：帮助页一次配对、主动采集预览、桌面二次确认保存 JD；保留 Web 目标和现有去重流程。
- 新增限量短时收件/失败发件箱、幂等重试、撤回、撤销配对和过期清理。专用投递凭据不能访问工作台、API 或管理接口，正文不由本机服务器持久化。
- 新增16节、12张合成界面截图的离线入门指南，可从帮助页打开并返回，也可单独分发 Chrome/Edge 扩展与指南 ZIP；视频以后补。
- 独立复审、整仓门禁、真实 Chromium 与隔离Electron关键流程已完成；Windows未签名预览安装包及配套ZIP已在香港OSS发布，安装包完整SHA256/SHA512、配套文件字节身份及签名频道sequence3已核。完整原生CU、新版实际覆盖安装、干净机器及其他未验范围保持NOT RUN，详[alpha.2发布记录](docs/desktop/RELEASE-ALPHA2.md)及[功能复审](docs/prd-v2/DESKTOP-EXTENSION-ONBOARDING-REVIEW.md)。

## [2.0.0-alpha.1] - 2026-10-21

- 修复侧栏切页时整个内容区短暂变淡造成的闪烁，保留正常加载提示和预览布局。真实浏览器回归覆盖正常/减少动效、全部侧栏入口、重复导航及回退/前进。
- 统一桌面、界面版本及新下载链接，发布 Windows 11 x64 未签名预览包。香港 OSS 的新版完整文件 SHA256/SHA512、签名频道 sequence2 及接受/拒绝反例已核。
- main 源码保持私有；已发布 alpha.0 制品保留。精确来源、验收范围与未做项见[alpha.1 发布记录](docs/desktop/RELEASE-ALPHA1.md)。

## [2.0.0-alpha.0] - 2026-10-21

### Windows 11 x64 预览版

- Electron 桌面程序与按用户安装的 NSIS 包，内置 Web、无状态 API 和所需运行时；固定数据目录/origin、启动失败提示及退出清理。已完成真实覆盖安装与合成资料/Key保留，有限接受见[交付记录](docs/desktop/RELEASE-CANDIDATE.md)。
- 桌面 Provider Key 经 safeStorage / Windows DPAPI 保护；秘密库迁移、失败恢复、Web 兼容和桌面同源 API 适配。业务库未做全库加密，普通 Web 秘密库仍为明文。
- 中文安装上手、Web ZIP 迁移、升级恢复、隐私、许可及有限首发清单；校正旧 M5 候选表述和稳定版页脚。最小 Windows 工作流只验证/打包，不发布或上传制品，实际云端执行仍未运行。
- 确认式更新：固定香港 HTTPS 源与 Ed25519 长期公钥认证；用户确认下载、下次打开再次确认安装，保留手动覆盖方式。Windows 程序仍为未签名，不把频道签名当作 Windows 发布者签名。
- 修复设置页连接测试的 promptVersion 与真实 API-01 错配，增加真实前后端接受/拒绝回归；保留原隐私断言及后端严格版本校验。
- 下载、校验和与维护者公开联系邮箱写入使用说明；源仓保持私有。新制品已公开分发，线上全文件 SHA256/SHA512、签名频道与拒绝反例已核；首次长连接中断保留为失败，验收补齐不等于产品续传。旧 c031 包不分发。

### 已接受的网页基线与 CCR-13

- 新建自定义简历：命名、选事实母版、按完整经历卡片/项目/技能勾选，原文生成并自动保存；无需 JD、方向、AI Key 或外网。
- 方向建议与整份方向表达可选，填写方向本身零请求；系统验证后保存独立版本，不回写母版，保留原 JD 逐提案审核。
- 新版资产库、独立编辑、十五模板与 A4/Letter PDF、投递关联及历史快照、2.0/2.1 业务备份兼容、CAS/事务/取消迟到隔离完成主线本地试用验收。
- 2.1 API-13 与生成 Schema 独立于原冻结 2.0；旧 12 API 与 fixtures 保留。历史验证不替代本次桌面/新环境验收，仍未声明全平台稳定版。

### M0 — 契约冻结与项目基座

- 冻结共享契约 `2.0.0`：12 个 API、107 个 Schema、118 个 fixture（`packages/contracts/`）。
- 建立 monorepo 基座：`apps/web`（Next.js 16）、`apps/api`（Fastify）、`packages/{contracts,contract-client,domain,local-data,mock-server,ui}`。
- 冻结后勘误：API-09/11/12 EvidenceRef fixture 来源绑定（非破坏性，见 `docs/prd-v2/M4-Contract-Decision-CCR12-Evidence.md`）。

### M1 — 无状态后端与工作台基础

- `apps/api`：无状态 Fastify API，BYO Key 请求时透传、不落盘；限流、超时、健康检查与 CORS 配置。
- `apps/web`：工作台骨架、简历母版向导（F02）与本地持久化（IndexedDB / Dexie）落地。

### M2 — 简历资产库、编辑器与模板

- F04 简历资产库、F05 简历编辑器 / 实时预览 / PDF 导出、F06 简历模板体系。
- 后端安全加固与 M2 交付复审通过。

### M3 — JD 匹配与定向改写

- F09 JD 匹配报告与基于母版证据的定向改写（逐条采纳 / 编辑 / 拒绝 / 恢复）。
- 前端远端 + 本地开发通道打通。

### M4 — AI 设置、运行诊断与后端加固

- F12 AI 设置与运行诊断（BYO Key 配置、连通性测试）。
- 后端 AI 网关加固与 M4 评估证据。

### M5 — 浏览器扩展、部署与开源治理

- F08 浏览器扩展（WXT Manifest V3，Chrome/Edge）：Boss 直聘 / 猎聘 / 拉勾 / LinkedIn 四站适配 + 通用选择兜底；一次性 handoff（128-bit nonce、10 分钟 TTL、单次消费）与双确认写入。
- 部署材料：Docker Compose（web + api + nginx 同源反代）、环境变量与健康检查文档。
- 开源治理：LICENSE（MIT）、CONTRIBUTING、CODE_OF_CONDUCT、SECURITY、CHANGELOG、Issue/PR 模板。
- 文档：部署（docs/deployment.md）、扩展（docs/extension.md）、离线能力矩阵（docs/offline-matrix.md）、浏览器矩阵（docs/browser-matrix.md）。
- 状态说明：旧 M5 交付已进入后续网页主线本地试用基线。Docker、新环境、完整实机浏览器/读屏与真实 Provider 等发布门槛仍按各报告实际状态验收，不能据此宣称均已通过。
