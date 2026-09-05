# Frontend M3 首轮集成复审报告（PASS / FEATURE-COMPLETE / REVIEWED）

- 候选：`codex/frontend-m3@a82080d`（起点 `702797c`，5 个 Conventional Commits，80 文件 +6399/-41）
- 复审人：临时集成主持人（Kimi K3 主持会话），2026-09-04
- 方法：主持人亲自做表面核对（分支/提交/禁区/依赖/工作树），四路独立子代理并行深审（门禁复跑、F09 行为、F05 行为、报告对账与纪律），复审工作树 `JDLENS-V2-review-m3` 全程只读、探针用后已清理
- 裁决依据：`INTEGRATION-STATE.md` §8.1 缺陷分级与 §8.2 审核预算

## 1. 总结论

**PASS / FEATURE-COMPLETE / REVIEWED。** 零 A 类缺陷；4 项 B 类与 7 项 C 类全部登记入 §8.3 M5 Hardening Backlog，按治理规则不阻塞合并。

交付报告声明的可核验项全部命中（唯一数字偏差：web 单测实测 250、报告称 249，系报告写于最后加测试之前，方向为多而非少）。

## 2. 表面核对（主持人亲验）

- HEAD、5 个提交清单与交付汇报逐字一致；全部 Conventional Commits。
- 禁区零改动：`packages/contracts`、`apps/api`、全部根 manifest/锁文件、`AGENTS.md`、主持人域文件，diff 全无输出；`contract-client/src/generated` 无手改。
- 零新增依赖：全部 `package.json` 与 `pnpm-lock.yaml` diff 为空（PDF 为自写 1.7 装配器 + 本地字体子集静态资产）。
- 无密钥/PAT/.env 入库；产品代码无 debugger/console.log 残留。

## 3. 门禁独立复跑（复审工作树实测）

| 门禁 | 声明 | 实测 | 结论 |
|---|---|---|---|
| contracts check（对 2.0.0 基线） | PASS | PASS（107 schemas / 118 fixtures） | PASS |
| 单测 domain/local-data/contract-client/mock-server/ui | 154/127/28/58/43 | 逐项一致 | PASS |
| 单测 web | 249 | 250 | PASS（声明偏保守） |
| lint / typecheck | 全过 | 8/8、14/14 | PASS |
| web production build | PASS | PASS，0 警告 | PASS |
| `TURBO_FORCE=true pnpm run check` | 五段计数、0 cached | lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached | PASS |
| Playwright E2E | 75/75 | **74/75**（唯一失败见 §5-B2，根因定位到测试可移植性，产物本身经两路独立验证无缺陷） | B 类 |
| `git diff --check` | 干净 | 干净 | PASS |

## 4. F09 匹配工作区深审（PASS）

- **状态机**：采用冻结契约 MatchTask 阶段机（report→rewrite→review→completed + failed/cancelled），转移表封闭终态、`unknown` 任何转移抛错、枚举外垃圾值抛 TypeError；6 目标对抗探针全抛。
- **SSE**：取消→持久化 cancelled→刷新后诚实恢复且绝不自动续跑；partial 只落草稿、绝不自动入审核队列（E2E 断言转入前队列为 0）；流静默结束按 STREAM_INCOMPLETE 失败处理。
- **原子落库**：`commitMatchVariant` 走 `createEntityAndCommitTask` 单 Dexie 事务（CAS+契约校验+实体插入+任务 committed），重复 id 零写入。
- **CAS**：全部任务行写入走 `saveTaskStateCAS`，冲突抛错、UI 诚实 toast、零写入零自动 merge（沿用 M2 范式）。
- **BYO Key**：仅 `auth:true` 的 AI 路由注入；缺 Key 时按钮禁用 + 诚实态 + 自动启动被 gate，E2E 断言零 AI 请求。
- **事实防线**（7 条独立对抗探针全部确认在提交路径真实生效）：改数字提案被跳过且原文不动、证据 quote 找不到→blocked、normalizedOnly 伪标拦截、accepted-edited 亲笔改数字被 `numbersPreserved` 拦截、range 越界不可解析。
- **审核流转**：E3 accepted/accepted-edited 抛错、accepted-edited 缺 editedText 抛错、未知 proposalId 抛错。
- **E2E m3-match 5/5 本地跑绿**，断言实质（fixture 分数、Bearer 注入、immutableFieldPaths、队列计数），非空断言。
- `business.ts` 7 行改动为可选尾参追加，既有调用方默认行为不变，local-data 127/127。

## 5. F05 版式检查与 PDF 导出深审（PASS，附 B 类）

- **PDF 真实性（两路独立复现）**：`pdf-export.test.ts` 12/12（内容流 hex 解码、xref 逐条校验、两页无裁切）；独立探针实生成 PDF：`%PDF-1.7`、MediaBox A4 `[0 0 595.28 841.89]` / Letter `[0 0 612 792]` 精确、`CIDFontType2+Identity-H+FontFile2` 内嵌、ToUnicode 文本提取含完整中文与数字保留、输出字节级确定。
- **字体**：OFL 1.1 全文入库、两字重各 7693 字形、`.ttf.z` 解压长度与 magic 校验合法；范围外字符由 `PdfUnsupportedCharsError` 诚实预检拦截；`build-pdf-fonts.py` 纯离线资产脚本，运行时零引用。
- **导出门禁**：统计口径在 domain 层（`layout.ts` `summarizeLayoutIssues`），UI 只消费——阻断级禁用导出按钮 + 显示去向，警告级逐条列原因 + 显式"已知晓，继续导出"；无 UI 层散写判断。
- **文件名**：默认「姓名-目标岗位-公司-日期」+ 可编辑 + 非法字符清洗；headless 怪癖处理为断言应用侧 download 属性，未放水。
- **性能**：测量方法可信（页面内 MutationObserver、20 次迭代、标准 P95），perf.json 数字与报告精确一致；DOM 预览 P95 31.3ms ≤100ms、PDF 生成 P95 109ms ≤250ms。
- **视觉证据**：47 文件（45 PNG + 2 JSON）与报告分解吻合；抽查 8 张全部为真实互异非占位图，pdftoppm 渲染页尺寸比符合 A4/Letter，灰度如实标注 simulated。

## 6. 缺陷登记

### B 类（登记 §8.3，不阻塞合并）

- **M3-FE-B1（F09，诚实性透出）**：提交路径被第二道防线跳过的已采纳提案（skippedIds）不向用户报告，完成 toast 无条件称"定向简历已生成"。domain 注释自承"必须如实展示"。不产脏数据，但违反自身诚实约定。证据：`match.ts:437→505`、`match-run.ts:538-566`、`MatchWorkspaceClient.tsx:281-284`。
- **M3-FE-B2（F05，测试可移植性）**：`m3-export.spec.ts:158-163,199-203` 的 pdftotext 交叉验证未传 `-enc UTF-8` 且把"pdftotext 存在"当"poppler 存在"；Xpdf 4.00 等老实现宿主上主流程用例必红（本复审机实测 74/75 即此因）。PDF 产物本身经 ToUnicode 提取与 `pdftotext -enc UTF-8` 两路验证无缺陷。修复方向：加 `-enc UTF-8` 并对无 CJK 解码能力的实现如实跳过。
- **M3-FE-B3（F05，证据名实不符）**：冻结 fixture `en-resume.json`/`mixed-resume.json` 正文实为中文（diff 仅 name/language 元数据 2 行），故视觉矩阵全部 en/mixed 截图显示中文内容，AC05"中英文"视觉证据维度名不副实且报告未披露。根源在冻结契约 fixture，需随 DR 处理或如实降级说明。
- **M3-FE-B4（性能预算无门禁）**：预算 100/250ms 仅靠 perf.json 记录，E2E 硬断言为宽松上限（1000/5000ms）；PDF warm P95 仅 4 个样本。预算达成是测量记录而非 CI 强制。

### C 类（ hygiene，一并登记）

C1 `filename.ts` 正则含字面 NUL 控制字节（语义正确，但文件被判 data、部分工具拒读，改 `\x00-\x1f` 转义）；C2 `writer.ts:115` 子集标签 `JDLens+` 非 6 大写字母惯例（pdffonts 报 sub no，功能无碍）；C3 match 列表/工作区不 purge 不过滤过期任务行；C4 `runMatchRewrite` lib 层允许无 report 直进 rewrite（UI 已挡，lib 无守卫）；C5 match CAS 冲突 toast 透出原始消息且无刷新引导、`taskFromRow` 无 payload schema 校验；C6 MANIFEST.json 无逐文件条目（仅 notes）；C7 视觉矩阵缺真英文语料（与 B3 同根，随契约演进解决）。

### 8 条风险说明与 DR-M3-01 处置

8 条实现解释/风险逐条与代码核对全部属实，未发现把 A 类缺陷包装成风险说明的情况。DR-M3-01（API-06 字段缺口）契约事实成立但措辞需修正：**JD 实体 schema 已有全部五字段**（`JD.schema.json:21-98`，M2 手工录入可填），真实缺口是"API-06 分析产出不提取这五个字段"；与 §8.3 既有 Frontend M2 DR 候选为同一事项，去重合并为一条契约演进 CCR 候选，不阻塞 M3。

## 7. 既有测试改动审（安全）

- `m1-flow.spec.ts`：删 window.print 桩系 M3 真实 PDF 导出替代的必然适配，新断言更实（对话框可见、文件名正则、取消路径）。
- `data-backup.test.tsx`：仅 3 处 findByText 超时 1s→10s，断言语义零变化。
- `smoke.test.ts`：match 页移出占位清单并新增正向断言，属加严。
- Playwright 配置零改动（trace 仍 retain-on-failure），交付方"沙箱关 trace"为运行期处理，未篡改基建。

## 8. 裁决与后续

- 裁决：**PASS / FEATURE-COMPLETE / REVIEWED**，等待用户授权本地合并。
- 合并后必做：真实 main 重跑冻结契约 + 强制无缓存根门禁 + 全量 Playwright（本机预期 74/75，唯一失败即 B2 已定位的 pdftotext 可移植性项——合并后以修复 B2 或记录豁免收口）。
- M3-FE-B1～B4 与 C1～C7 登记 §8.3；DR-M3-01 并入既有 API-06 字段缺口 DR 候选。
- 远端 PAT 在合并完成后提醒用户 Revoke。
