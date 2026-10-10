# 自由组装全流程验收追溯

状态：PREPARED / AS-01–20全部NOT RUN。本表由root维护，来源为已获批RESUME-ASSEMBLY-PRD的20项场景；纯函数、包门禁、Mock或作者摘要不能直接填浏览器PASS。Task9独立测试作者在自己的交付报告补实际test名称/HEAD/日志；root核原件后更新本表并裁决，测试作者对本表只读。完整新功能尚未交付。

所有新测试只归入计划的三份resume-assembly*.spec，原业务断言/skip/xfail/超时与性能预算只读。每项记录实际测试HEAD、入口/数据/断言、证据路径和结果，明确区分真实浏览器、注入事务故障、Mock/拦截响应、实际Fastify HTTP+合成Provider。真实付费厂商仍NOT RUN。

| 场景 | 真实流程与必要断言 | 计划证据文件 | 实际结果 |
|---|---|---|---|
| AS-01 | 断网/无JD/无Key选工作项目技能；真实UI生成保存，网络计数0、IDB正文逐字等于所选事实 | resume-assembly.spec.ts | NOT RUN |
| AS-02 | 命名并跨建筑/互联网选卡；只含选中完整卡片，姓名/事实不变，主动选隐藏内容可见 | resume-assembly.spec.ts | NOT RUN |
| AS-03 | 同母版生成两份不同ID；编辑第二份/更新母版后第一份与原文快照保全 | resume-assembly.spec.ts | NOT RUN |
| AS-04 | 选完整方向但不用AI；网络0/正文不改，独立版本保存方向元数据 | resume-assembly.spec.ts | NOT RUN |
| AS-05 | 请求建议后勾选完全不变；证据/理由可看，主动采用才变化，忽略仍可生成 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-06 | 同经历生成技术/销售版本，允许表达重点变化但组织/岗位/日期/数字单位关系/事实和母版不变 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-07 | 明确点按方向生成后完整校验并自动保存；可跳过预览和逐条审核，重开真实资产 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-08 | 注入明确虚构/错误证据/未选或越界目标，实际runner拒绝；资产/索引无新增，不显示成功 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-09 | 取消/网络失败/截断结果保留名称选择，可主动重试/原文生成，零部分成品 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-10 | 连点/重复回调/提交重试/刷新只创建一次稳定ID；新任务同名可创建另一份 | resume-assembly-data.spec.ts | NOT RUN |
| AS-11 | 实际提交路径注入配额/事务步骤失败；无已保存/半套资产索引终态，草稿保留并能重试 | resume-assembly-data.spec.ts | NOT RUN |
| AS-12 | 未完成组装刷新/后退/离开保护；恢复原task/snapshot，输入和结果不串用 | resume-assembly.spec.ts | NOT RUN |
| AS-13 | 请求及提交尚未完成时改方向/卡片/母版或取消，迟到合法结果不提交/覆盖当前状态 | resume-assembly-ai.spec.ts | NOT RUN |
| AS-14 | 来源更新明确选继续快照/重载，保存间删除或新更新拒绝；归档/删除依赖无静默级联 | resume-assembly-data.spec.ts | NOT RUN |
| AS-15 | 两真实标签编辑同一CustomResume，旧CAS冲突提醒生效，后一笔不静默覆盖 | resume-assembly-data.spec.ts | NOT RUN |
| AS-16 | 实际旧V1库及原2.0备份升级；旧实体ID/正文/关系保全，未知包版本明确拒绝 | resume-assembly-data.spec.ts | NOT RUN |
| AS-17 | 2.1导出/检查/合并/替换，完整新旧实体/方向/来源/投递快照；损坏或故障回滚，无Key/taskStates | resume-assembly-data.spec.ts | NOT RUN |
| AS-18 | 新资产十五模板/A4-Letter/多页中英/PDF可提取，预览页数一致；原DOM/PDF/投递性能预算保持 | resume-assembly.spec.ts及既有直接回归 | NOT RUN |
| AS-19 | 三既有视口/键盘/axe/reduced-motion，命名卡片可选方向与保存错误恢复可操作，无横溢/跳动 | resume-assembly.spec.ts | NOT RUN |
| AS-20 | 原JD提案审核/T19/T28/备份离线与求职主链原断言直接回归，主线完整旧181+新增 | 既有spec与root最终全套 | NOT RUN |

root最终还须精确组合/独立规格质量裁决、本地合main、真实main串行contracts→完整TURBO_FORCE五阶段全0cached、正确build:e2e→完整既有与新增浏览器（原T21a预期失败单列、0unexpected/skip/flaky）、清E2E变量后正常production build和clean身份。不得用本表的准备稿或部分绿替代试用通过；最终证据由RESUME-ASSEMBLY-INTEGRATION-REVIEW/TRIAL-ACCEPTANCE报告引用。
