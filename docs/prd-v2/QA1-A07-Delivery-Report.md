# QA1-A07：Web 离线文件导入候选交付

状态：CANDIDATE，等待集成负责人独立复审；作者不裁决 PASS / REVIEWED，不合并、不推送、不部署。

## 基线与所有权

- 工作树：`C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a07`。
- 分支：`codex/qa1-a07-offline-import`。
- 基线：`87186e9cff9a69f294317c66521f273456ad885b`，接手时 clean，离线冻结依赖已安装。
- 生产修复提交：`3d54540de3ff007f151cb5c3af95b16e80b6e1ef`。
- 自有浏览器定位修正提交：`c5e665edcd3f65cbf85b51fc3640643e86cb7b6a`；最终浏览器运行的源文件与该提交一致。
- 原始红测由集成负责人编写、复现和裁决；修复作者独立。此前 QA1-A04 工作树所有权已结束，本任务没有继续写该树。

已阅读 AGENTS、V2 PRD、Frontend TRD、冻结报告及主持交接材料。依据 PRD F14-AC03、跨切状态矩阵和 Frontend TRD §6.14：断网禁用服务端解析和 AI，不排队上传，保留本地编辑。

## 变更及责任边界

仅以下五个文件有 diff：

1. `apps/web/app/app/resumes/import/_components/ImportClient.tsx`：复用现有网络订阅/实时守卫，禁用离线及服务不可达时的初次解析、解析重试、AI 结构化及恢复重试；动作入口和阶段异步保存后、真正发请求前均检查联网状态。API03 完成后若已离线，保留原文进入人工归类；联网事件不启动导入请求。
2. `apps/web/app/app/resumes/import/_components/ReviewScreen.tsx`：AI 的网络禁用独立于人工校对禁用，人工字段编辑与本地建档保持可用。
3. `apps/web/app/__tests__/qa1-a07-import-offline.test.tsx`：10 个有限正反例。
4. `apps/web/e2e/qa1-a07-offline-import.spec.ts`：2 个显式恢复、请求计数及离线人工编辑场景。
5. 本报告。

直接关联恢复修正：恢复中的 `structuring` 阶段显式重试不执行非法同阶段转换；重新结构化请求前断网后转人工归类，保留已有 `reviewDraft` 与片段决策，避免原有回退路径以空稿覆盖本地修改。

选定 File 保留在当前页面内存；已解析文本、任务和校对稿沿现有持久化保存。未新增原文件持久化，刷新前尚未解析的文件仍遵循原有重新选择规则。没有新增上传队列、自动重试、网络监听器或契约语义。

未修改原红测 `full-qa-data-offline.spec.ts`、原 import/m2 测试及断言，未修改 API、shared packages、冻结 contracts、锁文件、主线主持文档或其他工作树。浏览器仅使用 fixture mock 和合成数据，无真实 Key 或供应商请求。

## 验证

| 命令 / 范围 | 结果 | Exit |
|---|---|---:|
| `pnpm --filter @jdlens/web exec vitest run app/__tests__/qa1-a07-import-offline.test.tsx app/__tests__/import.test.tsx` | 新增 10 + 原有 16 = 26/26 | 0 |
| `pnpm --filter @jdlens/web run lint` | 通过 | 0 |
| `pnpm --filter @jdlens/web run typecheck` | 通过 | 0 |
| `pnpm --filter @jdlens/web run test` | 40 files，499/499 | 0 |
| `pnpm run contracts:check` | 冻结契约、生成与 breaking gate 通过 | 0 |
| `pnpm run check`（修正自有 TS helper 后） | API 单测 97/99，仅基线 A06 的 API12 事实安全 2 红；根门禁未完成 | 1 |
| `pnpm run test:contract`（构建不重叠的补跑） | API 契约 52/54，仅同一基线 API12 事实安全 2 红；7 successful / 9 tasks，7 cached | 1 |
| `pnpm run build` | 8/8 tasks，7 cached；Web 实际 cache miss 编译与 19 页生成成功 | 0 |
| `pnpm --filter @jdlens/web run build:e2e`（根 build 后） | 独立 mock 构建成功 | 0 |
| `pnpm --filter @jdlens/web run test:e2e e2e/full-qa-data-offline.spec.ts e2e/qa1-a07-offline-import.spec.ts e2e/m2-import.spec.ts` | 原全项目离线 3 + 自有 2 + 既有导入 6 = 11/11，25.9s | 0 |

新增单测覆盖 offline/unreachable、文件引用保留、失败解析重试、保存期间断网前守卫、失败 AI 转人工、API03 结束断网、恢复 structuring/reviewing、显式重试成功、人工稿回退保存。恢复测试最初暴露同阶段重试被拒绝，修复后通过。

浏览器原 T29 文件解析断网断言保持原样通过；自有解析场景在联网前 API03 请求零次、联网后仍零次、点击后一次；AI 场景离线可保存人工姓名，联网后不自动请求、显式点击后仅增加一次。

执行期间失败分类完整记录：

- 首轮 root check 因自有 RTL helper 错用 `getByRole` 的 `exact` 类型选项 TS2769，改为合法字符串 name 后类型检查通过，未削弱断言。
- 首次浏览器 9/11：自有文件定位同时命中 group 和 input，改为 `input[type=file]`；第二次 10/11：自有姓名 label 的 exact 定位包含必填标记导致超时，沿既有 m2 使用 `/姓名/`；第三次 11/11。生产代码在三轮之间没有改动。
- 初次补充 root `test:contract` 与 E2E 构建重叠，依赖图隐式触发 Web build，被 Next build lock 拒绝；另一次补 typecheck 与该依赖构建重叠导致 `.next/types` 暂时缺失 TS6053。已在构建不重叠时补跑契约门禁，确认仅 A06 两红；等补跑退出后最终独立 Web typecheck exit0，最终 lint exit0。这两次环境碰撞不能视作产品成功或新产品缺陷。
- 生产根 build 有 Turbo Windows standalone `picocolors` link-name warning，exit0；既有 jsdom navigation/localstorage 和 Next standalone 启动 warning 未导致场景失败。

基线无关阻塞：`apps/api/src/full-qa-architecture-report-facts.contract.test.ts` 中 invented strength JSON 返回 200 而预期 502、SSE completed 而预期 failed。这是已登记 QA1-A06 范围，未在本树修改或绕过；普通根命令含缓存，不声明无缓存全仓成功。

浏览器时段由集成负责人明确授权；最终运行结束后 `Get-NetTCPConnection` 确认 3100/4010 Listen count = 0，并已向主持人释放端口。最终候选 HEAD 和 clean 状态由提交后的 Git 输出交付；本报告不替代独立复审与主线最终无缓存门禁。
