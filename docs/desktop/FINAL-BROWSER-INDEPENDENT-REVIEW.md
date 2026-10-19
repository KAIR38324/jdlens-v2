# 最终组合浏览器独立复核记录

日期：2026-10-19（Asia/Shanghai）。执行者：`/root/final_browser_qa`，接替已停止的测试代理作者；本记录提交后停止，集成裁决由主持人作出。

## 受测身份与边界

- 工作树：`C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2`，分支 `codex/windows-desktop-review`。
- 全部实际命令受测提交：`4a6700fa01e72c7c20738b3b02018bf03f5f7032`。起止 HEAD 相同；冻结 contracts tree 均为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，锁文件 SHA256 起止一致。
- 本次修复相对 `d1e06498d2b093d9d479f2c74228b6deb0a81d3a` 只有两个测试文件、13 行新增/4 行删除。已全文审阅差异及原 T16/T17：代理向真实 Fastify 透传原 `x-request-id` 字符串；既有 node 测试新增发送 UUID、响应头与所有来源/交付帧身份相等断言。没有改写事件身份、Provider 结果或生产客户端。
- 原浏览器 spec、断言、超时、重试、skip 与配置均未修改；生产、冻结契约、锁文件零差异。已完成的 `d1e06498` 无缓存根检查不在本轮重复，也不记作本提交的新执行结果。

## 独立执行结果

每项均保存原始 stdout/stderr、原生退出码、命令参数、开始时间及耗时；下表为实际 native 命令结果。两次 Next 构建直接执行标准脚本，没有使用 Turbo，Turbo 缓存统计不适用。

| 命令 | 原生退出码 | 耗时（秒） | 结果 |
| --- | ---: | ---: | --- |
| `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-match-decisions.node.test.ts` | 0 | 9.199 | 2/2；真实 API07/08 JSON/SSE 身份、输入证据和真实 partial EOF 控制 |
| `pnpm --filter @jdlens/web run build:e2e` | 0 | 70.238 | 标准 E2E 专用构建完成 |
| `pnpm --filter @jdlens/web exec playwright test full-qa-match-decisions.spec.ts --project=chromium --workers=1 --retries=0 --reporter=json --trace=on` | 0 | 29.969 | 原 T16/T17 两项普通成功 |
| `pnpm --filter @jdlens/web exec playwright test --project=chromium --workers=1 --retries=0 --reporter=json --trace=on` | 0 | 908.641 | 原完整 245 项全部普通成功 |
| `pnpm --filter @jdlens/web run build` | 0 | 80.154 | 清除 E2E/mock 环境变量后普通构建完成，20 路由 |

两次浏览器 JSON 均实核 `workers=1`、`fullyParallel=false`、`retries=0`、原测试总预算 `60000ms`。完整套件为 245 expected、0 unexpected、0 skipped、0 flaky；每项只有一次 retry=0 的成功结果，没有 expected-failure。T21a 为普通成功，保留合法协议流抵达 sequence 3 后的语义拒绝断言；本轮没有修改该测试。

T16/T17 在定向与完整套件中分别成功：真实匹配报告区分已有来源与缺失能力，来源实体保持不变；真实改写 partial EOF 经刷新后显式转入审核，编辑/拒绝/恢复原文后仅生成一个事务版本。原始 20000ms 局部得分区等待等预算保持。

另以独立 ignored 脚本解压两份定向 trace，原生 0 验证三次真实浏览器 API07/08 请求：发送 UUID、HTTP200 响应头和每一帧 SSE UUID 完全一致，事件 ID 唯一、序列递增；两次 API07 最终 completed，API08 保留真实 partial EOF。原始 trace 与仅含身份元数据的提取收据均保留。

## 生成证据恢复与方法退出

完整浏览器原生 0 后，原套件生成了四个已跟踪证据文件：`apps/web/e2e/evidence/m4-frontend/perf.json`、`view-board.png`、`view-statistics.png`、`view-table.png`。原执行器的 clean-tree 保护因此退出 1，发生于普通构建之前；这不是浏览器 native 失败。

主持人明确授权后，在完整套件结束才逐 bytes/SHA256 保全四份新输出至本次 ignored `generated-evidence/`，随后以 `git show 4a6700fa:<path>` 的 Buffer 精确恢复四份基线 bytes，复核 hash 与 clean。没有 reset/checkout、文本转码、改断言或改生产。保全及恢复清单都进入证据索引。

首个 ignored 续跑脚本因 PowerShell 5 把 JSON 数组包成单个对象，在启动构建前保护退出 1。初版脚本、stderr、exit 原件保留为 `method-continuation-array-red.*`；仅修正 ignored JSON 赋值后单独续跑普通构建，最终 continuation native 0。两个方法退出及各实际命令退出码分别记录，没有改写为整条初始执行器退出 0。

两次浏览器启动前 3100/4010 均无监听，禁止复用未知服务；定向结束、完整结束后与最终状态均无监听。无需清理遗留监听；没有操作主持人的 31873、原样 EXE 或任何安装版 profile。最终受测源码工作树 clean。

## 原件与适用范围

独立 attempt：`temp/windows-desktop-review/final-browser-4a6700fa/`。关键原件为 `gates-receipt.json`、起止 snapshot、两份浏览器 JSON、原始 traces、`focused-trace-identities.json`、四份生成证据与恢复清单、初始/续跑方法退出原件、普通构建日志及环境/端口记录。

- `final-artifacts.json`：476 件原件的 bytes/SHA256 索引，SHA256 `33ccb07817968cf9d5bfd2d2051b0a30c001940ccedb3e2c142672054d403185`。
- `final-browser-receipt.json`：独立核验脚本验证 native、245 项结果、原预算、起止边界、恢复 hash 及端口/环境，再记录本报告提交身份与 hash；该收据与索引均保留本地，不入 Git。
- 既有 `combined-d1e06498` 中止原件、T16 原失败、独立身份诊断和作者 node 红/绿日志均保留；本轮没有覆盖旧 attempt。

这是稳定组合候选的浏览器与普通构建复核记录。真正 main 合并后验证、原样桌面安装/只读目录、保存与重启、升级资料保留、Key 保护、原生下载/PDF及首发裁决由主持人另行完成；本记录不替代这些验收。没有 merge、push、tag、发布、签名或调用付费 Provider。
