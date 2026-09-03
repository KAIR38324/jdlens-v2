# Frontend M2 执行提示词（交付 Kimi K3）

你负责 JDLens V2 的 **Frontend M2** 功能交付。只在以下工作树和分支工作：

- 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2`
- 分支：`codex/frontend-m2`
- 起点：`7d181fb8ae58f301a303872ce0ed1b14f7dc61ff`

不要切换分支，不要操作 `main`，不要创建额外 worktree，不要 merge、push 或启动 Frontend M3。你不是集成负责人；你的最终结论只是候选，必须等待主持人独立复审。

## 1. 开始前必读

在上述工作树完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Frontend-V2.0.md`
4. `docs/prd-v2/M0-Contract-Freeze-Report.md`
5. `docs/prd-v2/M0-Contract-Decision-Log.md`
6. `docs/prd-v2/M1-Frontend-Delivery-Report.md`
7. `docs/prd-v2/M1-Frontend-Integration-Review-R5.md`

权威顺序是：PRD > 已批准决策日志 > 冻结共享契约 > TRD > 已验证实现。`packages/contracts/**` 的 contract version `2.0.0` 已冻结；不得自行修改或创建私有重复 DTO。若冻结契约确实不能表达 P0，停止受影响部分并提交 Decision Request，不得绕过。

JDLens V2 是绿地项目。严禁读取、参考、复制、包装、迁移或复用 `C:\Users\KAIR\Desktop\JDLENS` 旧项目中的任何代码、组件、路由、Prompt、Schema、错误处理、配置或视觉实现。

修改任何 Next.js 16 路由、handler、配置或构建行为前，先阅读当前工作树 `node_modules/next/dist/docs/` 中对应指南，并在交付报告列出所读文件。

## 2. 本阶段唯一范围

Frontend M2 只交付 PRD M2：**F03 文件导入校对、F06 六类模板完成、F07 JD 获取/解析/管理、F12 AI 设置与运行诊断**，并保持 Frontend M1 全部能力无回归。

### F03 PDF/DOCX 简历导入

- 完成选择/拖入、客户端扩展名/MIME/10MB 预检、隐私提示和可取消任务状态机。
- 通过生成的 contract client 接入 API-03；可选结构化接入 API-04 JSON/SSE，不手写重复请求/响应类型。
- 展示文本块、页码、解析警告、字段 EvidenceRef 和未归类片段；所有映射字段可编辑，未归类内容可移动或删除，不能静默丢失。
- AI-04 失败时保留 API-03 原文和手工校对路径；取消时不创建实体并释放浏览器中的原始 `File` 引用。
- 用户最终确认后，使用既有事务/CAS 边界只创建一份 master Resume；导入过程不得把 AI partial/candidate 直接写入事实实体。
- 对非法格式、超限、加密、损坏、扫描无文本、超时、取消和结构失败给出契约一致且可恢复的不同状态。

### F06 六类模板完成

- 保留 M1 已通过的两个模板，再完成商务咨询、校招/学术、产品创意、国际双语四类，使 ATS 极简、技术研发、商务咨询、校招/学术、产品创意、国际双语六类场景各至少一个合格模板。
- 模板只读取统一 ResumeContent；切换模板不修改正文、不丢字段，可预览、撤销。
- `TemplateDescriptor` 明确 scene、languages、columns、density、atsRisk、supportedPaper、rendererVersion 和设计说明。
- 质量矩阵覆盖中文单页/多页、英文、混合语言、长字段、空字段、A4/Letter、灰度、文本提取和 ATS 阅读顺序；不得把浏览器打印或截图伪称为已验证的真实 PDF 能力。

### F07 JD 获取、解析与管理

- 完成粘贴文本、公开 URL、手工创建/编辑三种 M2 输入；浏览器扩展属于 F08/M5，本阶段只保留诚实入口说明，不实现扩展。
- 粘贴/手工不依赖 AI 即可保存；URL 接入 API-05；结构化分析接入 API-06 JSON/SSE。
- 原文与分析分离；extracted/inferred/user、confidence、EvidenceRef 和 warnings 可见。用户编辑后的字段重新分析必须先显示差异，不能覆盖 `source=user`。
- 本地持久化、搜索、重复 URL/相似文本提示、合并/另存/取消、重试和关联依赖删除提示完整；不得引入服务端业务状态。
- 抓取失败要保留粘贴兜底，并按冻结错误码区分受限地址、登录墙、非 HTML、过大、超时等可操作结果。

### F12 AI 设置与运行诊断

- 支持 Kimi、DeepSeek、Qwen、GLM 和 Custom 五类配置的保存、测试、切换、删除与默认配置管理；模型 ID 可手输，预设只是可更新元数据。
- API-01 连接测试只能发送最小合成请求，绝不发送 Resume/JD/面试正文。
- API Key 只进入既有本地 secrets 边界和当前请求；不进入 URL、普通表单快照、日志、错误详情、备份、剪贴板、遥测或可回显状态。保存后只显示掩码与更新时间。
- 缺 Key、Key 无效、模型不存在、限流、余额、超时和结构不兼容按冻结错误语义展示不同诊断。
- 删除默认配置时必须选择替代或明确进入未配置状态；未配置 AI 时所有非 AI 功能继续可用。

## 3. 允许与禁止写域

允许按本阶段需要修改：

- `apps/web/**`
- `packages/domain/**`
- `packages/local-data/**`
- `packages/ui/**`
- `packages/mock-server/**`
- `packages/contract-client/**` 仅限消费冻结契约所必需的通用 client/validator 适配和测试；不得手改生成 DTO、Schema 语义或制造私有契约
- 对应 Frontend M2 交付报告、ADR、测试和显式证据
- `package.json` / `pnpm-lock.yaml` 仅在确有本阶段依赖时修改，并解释必要性

绝对禁止：

- `packages/contracts/**`、fixtures、baseline 或 contract version
- `apps/api/**` 和任何 Backend M4 工作树内容
- F08 浏览器扩展、F09 匹配/定向改写、F10 投递、F11 面试或 Frontend M3+
- 账号、云同步、服务端业务数据库、服务端 session、公共 Key、队列或遥测
- 把 AI partial/candidate、推断字段或无有效证据内容自动写成用户事实
- 趁机升级无关依赖、重构 M1 已关闭模块或处理 M5 backlog

## 4. 实现与验证要求

- 先检查现有 M1 架构、generated client、Mock Server、Dexie gateway、CAS、taskStates、备份排除和 UI 组件，沿现有边界扩展，不复制相同语义。
- 每个长任务具备 idle/running/partial/succeeded/failed/cancelled（按冻结模型映射）的可恢复状态；SSE 只在 completed 后形成最终候选，failed/取消不能伪装成功。
- 所有本地写入遵守 revision/CAS、事务、多标签页冲突和备份可携带性；Key 永不进入业务数据库或备份。
- 使用冻结成功、结构错误、可重试错误、部分后失败、取消 fixtures；关键行为必须有先失败后通过的单元/组件/契约/E2E 证据。
- E2E 至少覆盖：合法 PDF/DOCX 导入校对与建档、结构化失败保留原文、取消零实体；六类模板切换正文不变；JD 粘贴/URL/分析/失败兜底/重复处理；五 Provider 设置与最小连接测试、Key 零泄漏、删除默认配置。
- 视觉证据至少覆盖 390x844、1280x800、1440x900；检查无横向溢出、键盘焦点、Dialog 焦点、自动 axe。真实 PDF/灰度/文本提取和至少一种屏幕阅读器无法自动证明的部分必须明确标为人工证据或未验证，不得虚报。
- 普通测试不得覆盖已跟踪证据图片；只有显式记录命令才可更新证据，并在报告中说明。

完成前依次运行并记录精确结果：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/contract-client run lint
pnpm --filter @jdlens/contract-client run typecheck
pnpm --filter @jdlens/contract-client run test
pnpm --filter @jdlens/domain run lint
pnpm --filter @jdlens/domain run typecheck
pnpm --filter @jdlens/domain run test
pnpm --filter @jdlens/local-data run lint
pnpm --filter @jdlens/local-data run typecheck
pnpm --filter @jdlens/local-data run test
pnpm --filter @jdlens/ui run lint
pnpm --filter @jdlens/ui run typecheck
pnpm --filter @jdlens/ui run test
pnpm --filter @jdlens/web run lint
pnpm --filter @jdlens/web run typecheck
pnpm --filter @jdlens/web run test
pnpm --filter @jdlens/web run test:e2e
pnpm --filter @jdlens/web run build
$env:TURBO_FORCE='true'; pnpm run check; Remove-Item Env:TURBO_FORCE
git diff --check
git status --short
```

如果未修改某包，也要说明为何仍复跑或为何不适用。测试失败时先定位，不得删测试、放宽断言或用缓存结果代替。

## 5. 交付形式与停止点

- 使用 Conventional Commits，按功能/测试/报告拆成可审的原子提交。
- 更新或新建 `docs/prd-v2/M2-Frontend-Delivery-Report.md`，包含：精确 HEAD/提交列表、PRD AC 追溯、实际路由与状态、数据/Key/AI 候选边界、测试数字、浏览器/视觉/PDF/a11y 证据、零改动证明、已知风险和 Decision Request。
- 交付前证明相对起点 `7d181fb8ae58f301a303872ce0ed1b14f7dc61ff`：`packages/contracts/**`、`apps/api/**` 零改动，工作区干净。
- 最后只向用户返回：新 HEAD、提交列表、完成范围、测试和真实浏览器证据、禁区零改动、工作区清洁状态、未决风险/Decision Request。

到此停止。不要启动 Frontend M3，不要合并，不要 push，不要修改 `main`，等待项目主持人独立复审。
