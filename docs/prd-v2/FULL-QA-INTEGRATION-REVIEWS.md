# 本轮专项修复独立集成复审

主持人维护，2026-10-08。测试作者、生产作者、集成裁决分离。下表的候选PASS仅代表明确范围，不是全项目试用PASS。

| 缺陷 | 精确候选 / 本地合并 | 独立范围与负例 | 主持人执行结果 | 主线结果 |
|---|---|---|---|---|
| QA1-A04 / T19 | `1a8df5106bc364d640056cc3a722425848c14b15` / `f0f0fdd3341526e7742e4cb06c4dc513d07e66e6` | 4文件，仅Web/自有报告；原Luna红测/契约/API/共享/锁零改。null FK deleted历史、neverlinked、非deleted旧快照、同assetId匹配、最新capturedAt、有效实体优先、缺引用无快照、DB刷新/?id恢复 | 强制root check五阶段9/16/16/9/8成功全部0cached/exit0；根生产构建后build:e2e exit0；原T19+新history+m4-applications10/10，exit0 | 合并后直接回归待执行，不提前CLOSED |
| QA1-A05 / T28 | `ceb55afc80c63f22cf6aea1878822aded8e07cbd` / `62d2dce75fe58f7091b3ba7dee633b39335dc2ff` | 6文件，仅Web/自有报告；原T28/契约/API/共享/锁零改。精确词UI+动作守卫、重复提交锁、关闭卸载词清空、清空失败重试、secrets不调用。旧单测2行与原M1流程3行仅操作适配，所有旧数据/事务断言保留 | 强制root check五阶段9/16/16/9/8成功全部0cached/exit0；根生产构建后build:e2e exit0；原T28和M1第7备份清空替换恢复2/2，exit0 | 合并后直接回归待执行，不提前CLOSED |

独立命令为各候选专属工作树中 `TURBO_FORCE=true pnpm run check`，随后 `pnpm --filter @jdlens/web run build:e2e` 与对应原spec。代理清理且端口串行。两候选构建Turbo缓存写入有Windows深路径symlink warning，任务全部exit0；没有skip、放松timeout或断言。first-parent diff逐一核对责任边界且主工作区合并时clean。

主线关闭证据：Web源码合并点 `f0f0fdd`，后续至运行点 `31c3f4c` 仅测试/报告新增无生产变化；主线重新build:e2e exit0，`test:e2e -- e2e/pre-uat-workflow-applications-history.spec.ts e2e/qa1-a04-application-history.spec.ts e2e/pre-uat-api-data-clear.spec.ts e2e/m1-flow.spec.ts --grep 'T19|T28|QA1-A04|导出备份'` **4/4，exit0**。原T19真实删除与刷新历史、原T28清空确认词/十业务集合/Key、M1备份恢复及新JD/变体历史分支全部通过；两项升为 **PASS / REVIEWED / MERGED / CLOSED**。表中原“待执行”反映合并瞬间，以上新记录取代该状态；全项目门槛未通过。

本轮主线另有QA1-A06真实API叙述事实红、A07离线解析红、A08扩展运行/过期清理红，不能把两候选门禁绿冒充最新主线门禁通过。最终契约、零缓存全仓、完整Chromium、真实Fastify、跨浏览器和仍未跑环境须写最终中文验收报告。
