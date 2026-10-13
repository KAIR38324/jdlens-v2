# 自由组装全流程验收追溯

状态：PASS / MAIN LOCAL TRIAL READY。root独立裁决，受测main `85d7e2a143d73ff5a3496448f1fc07cc1c3dabd8`；完整245＝244普通通过＋T21a一个既定预期失败，原生0/0unexpected/skip/flaky。原T21a不算普通产品通过。

实际新增64案例归入四份 resume-assembly-{facts,ai,backup,presentation}.spec.ts；原业务断言/skip/xfail/超时与性能预算保持。每项结果只覆盖下列实际自动化断言，实际Fastify＋合成Provider与Mock/故障注入分列，真实厂商和人工设备范围仍NOT RUN。

| 场景 | 真实流程与必要断言 | 实际执行证据文件 | root最终结果 |
|---|---|---|---|
| AS-01 | 断网/无JD/无Key选工作项目技能；真实UI生成保存，网络计数0、IDB正文逐字等于所选事实 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，2个关联普通通过案例；T21a另列 |
| AS-02 | 命名并跨建筑/互联网选卡；只含选中完整卡片，姓名/事实不变，主动选隐藏内容可见 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-03 | 同母版生成两份不同ID；编辑第二份/更新母版后第一份与原文快照保全 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，2个关联普通通过案例；T21a另列 |
| AS-04 | 选完整方向但不用AI；网络0/正文不改，独立版本保存方向元数据 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，2个关联普通通过案例；T21a另列 |
| AS-05 | 请求建议后勾选完全不变；证据/理由可看，主动采用才变化，忽略仍可生成 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-06 | 同经历生成技术/销售版本，允许表达重点变化但组织/岗位/日期/数字单位关系/事实和母版不变 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-07 | 明确点按方向生成后完整校验并自动保存；可跳过预览和逐条审核，重开真实资产 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-08 | 注入明确虚构/错误证据/未选或越界目标，实际runner拒绝；资产/索引无新增，不显示成功 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，4个关联普通通过案例；T21a另列 |
| AS-09 | 取消/网络失败/截断结果保留名称选择，可主动重试/原文生成，零部分成品 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，6个关联普通通过案例；T21a另列 |
| AS-10 | 连点/重复回调/提交重试/刷新只创建一次稳定ID；新任务同名可创建另一份 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，2个关联普通通过案例；T21a另列 |
| AS-11 | 实际提交路径注入配额/事务步骤失败；无已保存/半套资产索引终态，草稿保留并能重试 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-12 | 未完成组装刷新/后退/离开保护；恢复原task/snapshot，输入和结果不串用 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-13 | 请求及提交尚未完成时改方向/卡片/母版或取消，迟到合法结果不提交/覆盖当前状态 | `resume-assembly-ai.spec.ts` | PASS；同main原生0，4个关联普通通过案例；T21a另列 |
| AS-14 | 来源更新明确选继续快照/重载，保存间删除或新更新拒绝；归档/删除依赖无静默级联 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，4个关联普通通过案例；T21a另列 |
| AS-15 | 两真实标签编辑同一CustomResume，旧CAS冲突提醒生效，后一笔不静默覆盖 | `resume-assembly-facts.spec.ts` | PASS；同main原生0，1个关联普通通过案例；T21a另列 |
| AS-16 | 实际旧V1库及原2.0备份升级；旧实体ID/正文/关系保全，未知包版本明确拒绝 | `resume-assembly-backup.spec.ts` | PASS；同main原生0，3个关联普通通过案例；T21a另列 |
| AS-17 | 2.1导出/检查/合并/替换，完整新旧实体/方向/来源/投递快照；损坏或故障回滚，无Key/taskStates | `resume-assembly-backup.spec.ts` | PASS；同main原生0，4个关联普通通过案例；T21a另列 |
| AS-18 | 新资产十五模板/A4-Letter/多页中英/PDF可提取，预览页数一致；原DOM/PDF/投递性能预算保持 | `resume-assembly-presentation.spec.ts` | PASS；同main原生0，30个关联普通通过案例；T21a另列 |
| AS-19 | 三既有视口/键盘/axe/reduced-motion，命名卡片可选方向与保存错误恢复可操作，无横溢/跳动 | `resume-assembly-presentation.spec.ts` | PASS；同main原生0，3个关联普通通过案例；T21a另列 |
| AS-20 | 原JD提案审核/T19/T28/备份离线与求职主链原断言直接回归，主线完整旧181+新增 | 原完整旧套件；全部源文件/详名/行号见实际记录 | PASS；同main原生0，180个关联普通通过案例；T21a另列 |

root已完成精确组合/独立裁决/本地合main：契约→TURBO_FORCE五阶段全0cache→正确E2E完整245→真正移除标志后的normal20 routes，原生全部0/HEAD稳定clean。实际原件位于 `temp/resume-assembly-main/task9/main-final-after-performance`；最终执行摘要与边界见 `RESUME-ASSEMBLY-TRIAL-ACCEPTANCE.md`。
