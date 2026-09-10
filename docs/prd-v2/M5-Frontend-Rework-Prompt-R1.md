# JDLens V2 Frontend M5 一次性定向返修提示词 R1（Kimi K3）

> 原工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5`
> 原分支：`codex/frontend-m5`
> 当前候选：`428008de3f51dc66b03cfbb892c3da0034edef9e`
> 主持人复审：`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Frontend-Integration-Review.md`

## 可直接发送给 Kimi K3 的完整指令

你现在只对 Frontend M5 首审登记的 `M5-FE-A01`～`M5-FE-A05` 做一次定向返修。继续使用原工作树和原分支；不要重新审查整个项目，不启动新功能阶段，不处理 Decision Request，不自行合并或 push。

### 1. 开始前核对与必读

```powershell
Set-Location C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5
git branch --show-current
git rev-parse HEAD
git status --short
```

预期分支 `codex/frontend-m5`，HEAD `428008de3f51dc66b03cfbb892c3da0034edef9e`，工作区干净。

完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Frontend-V2.0.md`
4. `docs/prd-v2/M5-Frontend-Execution-Prompt-Local.md`
5. `docs/prd-v2/M5-Frontend-Delivery-Report.md`
6. 主仓只读报告 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Frontend-Integration-Review.md`

不得读取旧仓库 `C:\Users\KAIR\Desktop\JDLENS`，不得修改主仓、其他工作树、`packages/contracts/**`、`apps/api/**`、主持人文档或冻结契约。

### 2. M5-FE-A01：建立真正单次消费、可确认的 handoff 生命周期

- 首次合法 deliver 必须在扩展 BG 的同一串行生命周期内原子预留给唯一 owner/challenge；其他页面或重放请求必须拒绝，不能再次取得 payload。
- create、resolve/reserve、finalize、discard、sweep 的状态读写必须统一串行/互斥或使用不会整表丢更新的独立键设计。墓碑优先于可疑 payload；已消费/取消/过期记录不得被竞态复活。
- Web 在保存/合并/取消前重新检查 TTL，并等待 handoffId、nonce、owner 匹配的终局 ack；没有成功 ack 时不得宣称“扩展已清除”或把操作显示为完整成功。
- 必须处理 ack 丢失的不确定性：终局应可安全幂等查询/重试，不能因猜测成功或失败而产生重复 JD、幽灵 JD 或正文丢失。
- 结果不变量：同一 handoff 最多产生一条 JD；deliver 后再过期、被取消、被另一消费者预留或终局拒绝时，不得产生 JD。
- 新增确定性测试：双页面同时 resolve/save；deliver 后过期再保存/取消；错误 nonce/owner；accept ack 成功、拒绝与丢失重试；受控延迟 StorageArea 下 finalize(A) 与 create(B)、discard/sweep 的交错；已消费墓碑 + 陈旧 payload 时 fail closed。

### 3. M5-FE-A02：让 10 分钟 TTL 真实清除正文

- BG 初始化与 `runtime.onStartup` 都幂等核对/重建 sweep alarm，并立即执行一次 `sweepExpired()`。
- resolve、reopen、finalize 发现过期记录时，也要在 A01 的同一串行生命周期中物理删除 payload、写 expired 墓碑后再返回。
- Web/扩展文案只能在真实清除或收到可信 ack 后声称已清除。
- 测试至少覆盖：alarm 缺失后启动自动重建；启动即扫除过期正文；请求过期 handoff 后 storage 中正文为零；多次初始化不创建失控 alarm；清理与 finalize 并发不复活记录。

### 4. M5-FE-A03：回填镜像字段不得覆盖业务数据

- `sourceUrlHash` 回填必须在单一 Dexie `rw` 事务中按 id 重读最新行，只更新最新行的镜像字段；不得用调用方陈旧整行 `put`。
- 若最新 `sourceUrl` 已变化，按最新值计算；业务字段、revision、updatedAt、搜索索引和广播语义不得被回填改写。
- 新增两个 BusinessGateway 的受控并发测试：旧 get/list 已取快照，另一 gateway CAS 更新成功，旧回填继续后，最终仍保留新版标题、正文、revision 与 updatedAt，仅 hash 正确。
- 同时保留遗留行惰性回填与重复 URL 查重的既有正向能力。

### 5. M5-FE-A04：网络状态配置不能切断订阅

- 不得在 `configureNetworkProbe` 中替换已有 monitor 身份。应在同一 monitor 上更新 probe，或让全局 listener 集合在配置切换后仍保持并收到通知。
- 覆盖真实 React 顺序：先渲染/订阅 NetworkIndicator、AiStatusBadge 或测试订阅者，再由 NetworkBootstrap 配置 probe；模拟 fetch reject/success 与 browser offline/online，文案、按钮和 hook 快照必须同步变化并可恢复。
- 保持 `navigator.onLine` 仅作信号、真实传输结果驱动三态、无后台自动重放的既有边界。

### 6. M5-FE-A05：补齐可复现的 Web Docker 产物

- 修改 Next.js 构建配置前，先读本工作树已安装文档：
  - `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/17-deploying.md`
  - `apps/web/node_modules/next/dist/docs/01-app/02-guides/self-hosting.md`
  - `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`
- 增加可复现的多阶段 `apps/web/Dockerfile` 或等价受验证工件；使用生产构建，非 root 运行，并兼容 Compose 的只读根文件系统/tmpfs 约束。
- `docker compose up --build` 在没有预置 `jdlens-web:latest` 的干净主机上必须能构建并启动 Web、API、Nginx；更新 README/部署文档，不能再引用没有生产者的默认镜像。
- 当前主机若仍没有 Docker，可以把 runtime smoke 如实保留为 RELEASE-READY pending，但必须增加静态 Compose/Dockerfile 测试：web 有 build producer、production 命令/端口正确、未注入 E2E mock 开关、非 root、健康/路由与反向代理约定一致。不得声称实际容器已运行。

### 7. 固定回归与禁区证明

保留并复跑：

- extension 55 项及 Chrome/Edge MV3 build/audit；
- web、domain、local-data、contract-client、mock-server、ui 全量测试；
- 真实 API smoke；
- 先 `build:e2e`，再清除全部大小写代理变量运行 Playwright 100 项；
- 冻结契约检查与 `TURBO_FORCE=true pnpm run check`，必须全部 `0 cached`；
- `git diff --check` 与最终工作区清洁。

相对 `428008d` 明确证明零改动：

```text
packages/contracts/**
apps/api/**
docs/prd-v2/INTEGRATION-STATE.md
docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md
```

`pnpm-lock.yaml` 原则上不需要新依赖；若确有变化，必须解释对应 manifest、用 `pnpm install --lockfile-only` 从 manifests 重生成并通过 frozen install，不能手工拼接。

### 8. B/C 与停止点

本轮不要把以下项目扩大成新阻塞：B01（API-02/API-03 已知离线仍发起）、B02（用户 Abort 误报 unreachable）、C01（扩展文档清除时点措辞）、C02（侧栏 M4 标签）。只有它们与 A 项同文件且修复显然低风险时才可顺手处理，并在报告中单列；不得因此改契约、后端或重写架构。

更新 `docs/prd-v2/M5-Frontend-Delivery-Report.md` 和 Hardening 报告，加入 A01～A05 的关闭证据。使用 1～3 个 Conventional Commits 提交代码、测试与证据，保持工作区干净。

完成后停止在新的干净候选：不得 merge、push、部署、发布、启动下一阶段、修改主仓状态或自行判定 PASS。

最终只回复：新 HEAD、提交清单、A01～A05 修复摘要及定向反例结果、各包测试计数、真实 API smoke、Playwright 计数、强制无缓存根门禁、Docker“静态已验证/运行时未执行”的诚实矩阵、禁区零改动和 `git status --short`。
