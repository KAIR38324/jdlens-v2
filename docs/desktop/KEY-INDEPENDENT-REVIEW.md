# Task5 桌面 Key 适配独立复审

日期：2026-10-16（Asia/Shanghai）。复审者：`desktop_independent_qa`；独占树 `C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2`，分支 `codex/windows-desktop-review`。

**建议主持接受本轮 Task5 适配层候选。** 本次规格审、完整源码 diff、独立负例、CAS mutation 和最终无缓存根门禁未留下 A/B 类生产发现。此为复审建议，最终 PASS/REVIEWED、main 合并与桌面阶段接受仅由主持决定；不是安装包、完整桌面或发布接受。

## 精确身份与写入边界

- 生产候选：`73776d975fdb658f85f023f241dc3b7afc18d6cd`；完整审阅 `6fe4000f1397c4db3fd99fd2d4bf1f9299f8228a..73776d9` 的全部 13 文件。只含 local-data 私有秘密记录/保护端口、Web bridge/runtime/设置诊断及作者测试，没有新增共享 DTO、契约、API、锁文件或业务数据真值。
- 主持准备审阅树：`d7644532234869aee7415b0fdef177fe5d22fc96`。相对生产候选额外仅有主持状态文档，不改变受测生产源。
- 独立测试提交：`86215d42d8913bcda80e6f83920cfb7dcfce6ece`，三个新增测试文件、19 项；测具 setup 修正：`647e9ddaf4ab189ebc69df6960b42126399015df`。
- 最终完整受测 SHA：`647e9ddaf4ab189ebc69df6960b42126399015df`。开始/结束 HEAD 相同、tracked tree clean，`git diff --check` 原生 0。冻结 contracts tree 仍为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。
- 本复审者没有修生产或作者测试，没有写 main/INTEGRATION-STATE，没有 merge/push/tag/Release/部署/付费调用，也没有读取旧 JDLENS。仅使用合成 Key/资料、隔离 fake IndexedDB 与 fetch 捕获；没有占用固定 3100/4010 服务。

## 独立证据

19 项独立案例使用真实 `SecretsGateway`/Dexie 事务，不用设置页作者的内存 secrets 桩证明持久化。IndexedDB 实现为测试用 fake-indexeddb；请求由 fetch 捕获，未在本轮调用真实外部 Provider 或桌面 IPC。

| 组 | 实际覆盖 | 结果 |
| --- | --- | --- |
| 数据层 10 项 | 密文/保护标记/掩码落库；metadata 不加解密；重新打开同库；迁移期间并发新增、删除使全快照 CAS 拒绝且无覆盖/复活；第二条写入 quota 失败后首条回滚；并发读取只迁移一次且 IPC 不在事务内；无效 protect 结果不写入/不降级默认；未知保护版/坏密文不进入 raw 通道，仍可替换删除；Web 明文兼容且拒绝发送桌面密文 | 全部普通通过 |
| Runtime 7 项 | 真实 bridge adapter 注入真实 gateway；旧 localStorage/env API 覆盖在 desktop 中均无效；Key 只在同源请求 Authorization；present-but-invalid bridge 不回退明文；坏密文/未知保护版在 fetch 前失败；完全无 bridge 保留 Web 模式 | 全部普通通过 |
| 设置页 2 项 | 真实 gateway 保护失败零写、静态诊断、原位重试成功；未知保护版在可见列表/连接测试显示恢复信息、0 HTTP，编辑替换及确认删除可用 | 全部普通通过 |
| 既有 API13 4 项 | 捕获 A 后全局切 B 仍只用 A；等待 Key 时配置变化拒绝；选中无 Key 不回退别的 Key；等待 Key 时取消后 0 请求 | 原文件/原断言保持，全部普通通过 |

有限 mutation 只操作独立测试目录中的临时生产源码副本，未修改真实生产文件：精确移除迁移事务的整表快照比较，沿用同一组独立断言，得到 **8 绿、并发新增/删除两项红、原生 1**。原实现 10/10 绿。测试副本在正常门禁前移出测试发现目录，原件封存于 ignored `temp/windows-desktop-review/key/mutant-no-cas-{source,test}.ts`；红日志 `mutation-no-cas.log`。未增 timeout/retry、skip 或降低断言。

## 门禁与首跑失败记录

环境：Windows 11、Node `v25.6.1`、pnpm `10.5.2`。冻结安装原生 0，462 包复用、0 下载，锁文件零变化。contracts 生成/消费者和所有门禁串行，没有同树生成并发。

| 命令/范围 | 原生结果 |
| --- | --- |
| `pnpm --filter @jdlens/contracts run check` | 0；27/27，原 107 Schema/118 fixtures/327 hashes 与正式 2.0 baseline 保持 |
| local-data lint / typecheck / test / build | 全 0；完整测试 233/233 |
| Web lint / typecheck / test / normal build | 全 0；完整测试 681/681、普通构建 20 路由 |
| 最终 `TURBO_FORCE=true; pnpm run check`（647e9dd） | **原生 0，821.260 秒；五阶段成功 9/16/17/9/8，五阶段 cache 均为 0**；Web 681、local-data 233、domain 295，结束仍同 SHA/clean |

两个受影响包原本没有独立 `test:contract` 脚本；没有伪造脚本通过。共享 contracts check 与根实际 test:contract 阶段已真实执行。正式构建前使用 PowerShell `Remove-Item Env:` 真正移除 E2E/mock API 覆盖变量。

失败记录原样保留：

1. 独立 Web 测具首跑错误地使用 Node 25 不完整的宿主 global localStorage，7 项测具失败；仅改自有测具使用确定的 Web storage 后 13 项（含 API13 原 4 项）原生 0。原日志 `independent-web-harness-red.log`。
2. 首次根 check 在 86215d4 原生 1：唯一失败为新增 runtime 第一项在 5000ms 默认案例预算内同时承担模块转换/懒编译初始化，Web 为 680 绿 1 超时，后两根阶段未执行。按主持明确批准，仅把 runtime、validator 与数据库初始化移入 setup hook；真实请求仍运行正式校验，动作与全部原断言留在案例内，**5000ms 默认、原有 timeout/retry/性能预算均未改变**。647e9dd 上重新完整无缓存执行后原生 0；首跑 `root-check-no-cache.log`、`gate-receipt.json` 未覆盖。

原件根：本复审树 ignored `temp/windows-desktop-review/key/`；最终收据 `root-retry-receipt.json`，全目录文件 SHA/大小清单 `evidence-sha256.json`。最终根日志 SHA256：`9f65018687a0b6c4a928af5e76c7e19221666d0aeda78f4707cd3b8c95ae4dd0`；CAS mutation 红日志 SHA256：`f95a7a98928bd7a961e6a5a000e3f6b1691e336c88f53dc438c61da3a286fcf1`。

## 与主持另行 Electron 验证的界线

本轮 Task5 自有测试没有真实 DPAPI、IPC sender/frame 或 gateway 测试。主持已在独立的精确运行源码候选 `710d142f7bd18f0f1778fca1b3e3115e08fa30a8` 另做实际 Electron 十组有限验证，记录于 main 的 `5f68884` 与 `temp/windows-desktop-host-review/electron-independent-{receipt.json,log}`；本复审者只读核过该收据，不重跑或冒领其证据。

该收据覆盖 missing/throw/invalid preload 均 0 工作台导航且 0 本 app utility、实际 safeStorage/同 profile 重启解密、renderer 隔离、Host/Origin/session 拒绝与合法控制、内部 Next API 404、非 owner/错误 origin IPC 拒绝、新窗口确认边界及退出 gateway 清理。原生对话框 choice 与 shell 外开是测试 stub，未实际操作系统对话框或打开外部浏览器。**主持已据此关闭运行源码范围的 R08/R09 有限返修，仍不等于原样正式 EXE/安装组合通过。**

完整无 bridge 在 Web 中必须兼容明文路径；因此桌面必须在进入工作台前证明 preload 缺失/无效时启动失败。上述主持源码运行证据已验证该要求；最终 packaged/installed 原样程序仍要重放，不能用 Web 回退作为桌面降级策略。

## 后续安装组合门槛

仍需精确最终制品的 native IndexedDB/profile 合成 Key 磁盘/日志/备份扫描、实际 IPC+本保护适配层组合、原样 fuses EXE、覆盖升级/重定位/卸载重装、最终安装流程和真实 Provider/环境适用项。fake IndexedDB 当前行检查不代表底层磁盘旧明文痕迹已被取证擦除。完整浏览器回归及桌面安装验收由主持后续编排，本轮没有将旧网页 PASS 或十组运行源码证据移作最终包接受。

最终状态：**Task5 适配层建议接受，未发现待返修的 A/B 生产项；STOP，等待主持审报告并指派下一精确候选。**
