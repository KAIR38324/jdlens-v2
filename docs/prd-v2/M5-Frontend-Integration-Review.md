# Frontend M5 首轮集成复审报告（CHANGES_REQUIRED）

- 候选：`codex/frontend-m5@428008de3f51dc66b03cfbb892c3da0034edef9e`
- 起点：`0bf67f95845b283b0fec8c74cbefdd9063976acc`
- 范围：16 个 Conventional Commits，135 个文件，`+10816/-276`
- 复审：GPT 项目主持人 / 集成总负责人，2026-09-11
- 隔离复审树：`C:\Users\KAIR\Desktop\JDLENS-V2-review-m5`

## 1. 裁决

**CHANGES_REQUIRED，暂不可合并或标记 FEATURE-COMPLETE。**

候选的常规门禁与交付计数基本属实，但独立阴性/并发复审确认 5 个 A 类阻塞：扩展交接并非真正单次消费、过期正文清理不可靠、JD 哈希回填可静默覆盖并发编辑、网络探针配置会切断已挂载组件的状态订阅、仓库缺少可构建的 Web Docker 产物。它们分别触及 F08/F14 核心验收、用户数据不丢失、隐私和 NFR-07 可部署性。

本轮为 Frontend M5 唯一一次完整深审。返修后只复查 A01～A05 及其直接回归，不重新打开开放式攻击、视觉、a11y 或性能审查；B/C 项不阻塞本里程碑。

## 2. Git 与责任边界

- 主仓复审前 `main@b82f739`，工作区干净；候选 HEAD 与交付声明一致，候选工作区干净且未 push。
- 相对起点，`packages/contracts/**`、`apps/api/**`、`INTEGRATION-STATE.md`、主持人手册均零改动。
- 候选修改了 `pnpm-lock.yaml` 与扩展/前端清单，变更与 WXT 新 workspace/依赖相符；未发现 `.env`、Key、完整 JD 正文或 nonce 进入日志、URL 或遥测。
- 所有探针只在隔离复审树执行，临时反例测试已删除；候选工作树未被评审方修改。

## 3. 独立门禁

| 检查 | 结果 |
|---|---|
| 冻结契约 | PASS：12 APIs / 107 schemas / 118 fixtures |
| extension | lint/typecheck/build PASS；55/55 tests；Chrome/Edge MV3 静态权限审计 PASS |
| domain / local-data / contract-client / mock-server / ui | 196 / 152 / 28 / 58 / 43 全部通过 |
| web | lint/typecheck/build PASS；378/378 tests |
| 真实 API smoke | PASS：真实 `apps/api` + 本地确定性上游，10 项检查 |
| Chromium E2E | 正确执行 `build:e2e` 后清除大小写代理变量，100/100 PASS（2.7m） |
| 强制无缓存根门禁 | `TURBO_FORCE=true pnpm run check` PASS；lint 9/9、typecheck 14/14、test 16/16、contract 9/9、build 8/8，全部 0 cached |
| 工作区与格式 | 候选 `git status --short`、`git diff --check` 均无输出 |

当前宿主没有 Docker CLI，因此没有伪造 Docker runtime smoke。A05 是静态确认的“构建工件缺失”，不是仅仅缺一次运行验证。

## 4. A 类阻塞

### M5-FE-A01：F08 交接没有原子预留与终局确认，单次消费可被绕过

- `resolveHandoffRequest` 只读、不预留；同一个 handoff 的两个 Web 页面在任何 accept 前都能取得 payload。
- 两页均先以不同 UUID 创建 JD，再 fire-and-forget `handoff-accept`；第二次 finalize 即使失败，Web 也收不到结果并继续显示成功。
- deliver 只在到达时检查一次 TTL。收到合法 deliver 后等待过期或在扩展侧取消，再点击保存，Web 仍会建 JD；扩展则拒绝终局。
- handoff/tombstone 使用整表 `get -> set` 且无串行生命周期，受控交错可让已消费 payload 复活；resolve 又优先信任 payload 而非墓碑。

独立反例已确认：同一记录连续两次 resolve 均返回 `deliver`，而第二次应为 `unavailable`。这直接违反 F08-AC05、单次消费和不可重放边界。

### M5-FE-A02：10 分钟 TTL 清理不可靠，过期正文可能长期残留

- sweep alarm 只在 `runtime.onInstalled` 建立，`onStartup` 不核对/重建 alarm，也不立即 sweep。
- `resolveHandoffRequest` 看到过期记录只返回 `expired`，不删除完整 payload、不写过期墓碑。
- alarm 丢失后重启并请求过期 handoff，扩展存储仍保留完整 JD 正文，而 Web 文案却声称已清除。

这是隐私与短 TTL 承诺的直接失效，属于 A 类。

### M5-FE-A03：JD `sourceUrlHash` 惰性回填会静默覆盖另一标签的新版编辑

`BusinessGateway.get/list` 读出旧行后，在事务/CAS 外用陈旧整行执行 `put({...record, sourceUrlHash})`。另一标签在此间完成 revision+1 的正规 CAS 更新后，旧读操作会把新版标题、正文和 revision 整行覆盖回旧值，且不 bump revision、不广播。

主持人用两个 gateway 和受控时序独立复现：并发更新先返回 `ok`，随后旧回填恢复为“旧标题/旧正文/旧 revision”。这属于用户数据静默覆盖 A 类。

### M5-FE-A04：F14 网络 monitor 被替换，已挂载组件收不到状态变化

`subscribeNetworkStatus` 把监听器挂到当前 monitor，随后 `NetworkBootstrap` 的 effect 调用 `configureNetworkProbe` 直接替换 singleton，未迁移监听器或通知。真实 React 顺序下，`useSyncExternalStore` 已先订阅旧对象；后续 fetch、online/offline 更新新对象。

独立反例结果为：查询状态已经是 `unreachable`，已存在订阅收到的事件仍是空数组。用户看到的网络提示和按钮状态可永久滞后，F14-AC03 核心三态体验实质失败。

### M5-FE-A05：缺少 Docker Web 构建产物，默认 Compose 在干净主机无法启动

- 仓库仅有 `apps/api/Dockerfile`，不存在 `apps/web/Dockerfile` 或等价的 Web 镜像构建脚本。
- `docker-compose.yml` 的 web 只有默认 `image: jdlens-web:latest`，没有 `build`；仓库没有该默认镜像的生产者。
- README 要求执行 `docker compose up --build`，但该命令在干净主机只能尝试拉取不存在的 Web 镜像。

这违反 PRD NFR-07“Compose 可启动 Web 与 API”和 TRD 前端交付物“Docker Web 产物”，属于实现缺失 A 类。Docker 真机 smoke 仍可在本机无 Docker的情况下保留为 RELEASE-READY 门槛，但可复现构建工件必须先交付。

## 5. B/C 登记（不阻塞本轮）

- **M5-FE-B01**：已知离线时，API-02 字段辅助与 API-03 文件解析仍可能发请求；失败可见且不造成数据损坏。
- **M5-FE-B02**：用户主动 Abort 会被 `reportingFetch` 误报为 `unreachable`。
- **M5-FE-C01**：扩展文档把“成功保存/取消后清除”误写成“读取后立即销毁”。
- **M5-FE-C02**：工作台常驻版本标签仍显示 M4。

这些项目进入发布 hardening/文档卫生，不得借返修扩大为新的合并阻塞。

## 6. 返修验收边界

Kimi K3 仅在原工作树关闭 A01～A05，并提交新干净候选。必须新增并执行：双 Web 消费者、deliver 后过期/取消、受控 storage 交错、alarm 丢失/启动 sweep、过期正文物理清除、双 gateway 回填并发、subscriber-before-configure 组件级网络测试，以及 Web Docker 构建/Compose 静态验证。

返修后主持人只做定向复审、固定回归、禁区与工作区清洁核对。通过前禁止 merge、push、部署、发布、修改冻结契约/后端、启动新功能阶段或处理 DR 候选。
