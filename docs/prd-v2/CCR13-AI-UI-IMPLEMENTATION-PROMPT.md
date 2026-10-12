# CCR-13 / Task8：可选AI接线与恢复

状态：ASSIGNED / IN PROGRESS。Task1–7已独立验收、本地合main并通过真正主线门禁；root现在授权执行本Task8，不授权Task9生产或其他模块。

## 精确派工

- 唯一工作树：C:/Users/KAIR/.codex/worktrees/resume-assembly-ai-ui/JDLENS-V2。
- 独占分支：codex/resume-assembly-ai-ui；精确干净起点b289b303ea41f2e8376380b80cca04d1461e683c。
- managed创建256184fe-3b1c-4e23-920b-db8b271633d9已completed/附加，root现场核HEAD/branch/status及contracts a289保持；当前51树。
- 作者由root派fresh /root/resume_assembly_ai_ui_author。只你写本树授权生产/新增自有测试/交付报告，其他人独占其树，不回滚其编辑；不写main。
- 读取本主仓的当前完整派工文件C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/CCR13-AI-UI-IMPLEMENTATION-PROMPT.md；你的checkout同名旧PREPARED文本以本正式派工和root消息为准，不为更新提示词私自改分支。
- 上游最终CCR13-DIRECTION-API-INTEGRATION-REVIEW.md、EXPRESSION-COMPAT及MAIN-TOAST集成报告都已在起点；实际受测main c073afab contracts107.442s/check567.875s五phase0cache/关键3HTTP+5Toast+真实浏览器直接回归通过，EC/G01/共享admission CLOSED，不重启前置深审。
- 允许且只允许本树offline frozen依赖安装、授权范围生产/新自有测试/报告Conventional原子提交。禁止旧断言/契约/上游包/锁/根配置漂移；遇上游缺口先报root。3100/4010服务/browser仍由root主持，默认先真实组件/runner有限测试。

既有业务接口startAssemblyRequest、validateAssemblyTask、commitAssemblyTask和domain prepare/apply为正式接线边界，禁止手写任务/DTO替代。事实按钮必须显式回到method=facts，AI失败或取消后仍零HTTP可主动按原文保存；保存失败的已验证direction-ai结果重试沿用相同request/result身份，不能偷换为重跑AI。每次run固定provider/model/config身份，Key仅请求时秘密入口/header，等待密钥期间配置/输入变化也不得让旧请求借用另一Key或落库。

## 责任边界

读本树AGENTS、完整PRD/Frontend TRD/冻结报告/批准决策、RESUME-ASSEMBLY-PRD/CCR13、Task2–7正式接口和精确交付/审查。新DTO只来自正式生成入口。路由行为如需变更先读安装Next16相应指南。你不是独占全仓，不回滚他人，不读旧JDLENS。

只写resumes/assemble的组件、runner、建议/可选方向区和自有单测、CCR13-AI-UI-DELIVERY.md；必要现有client秘密读取仅调用既有入口。contracts/client/domain/local-data/API/库与其他UI/锁/根配置/旧测试/主持文件只读。上游缺口报root，不在UI偷偷弱化事实/提交校验。不自审/merge/push/部署或启动长期服务；浏览器端口由root串行授权。

## 完整任务

1. 真实组件/runner有限测试红→绿。填方向不发请求；折叠/跳过方向与AI后Task6原文生成仍零请求且自动保存。展开区域解释建议与表达的区别，两个按钮分别明确“获取内容建议”和“按方向生成并保存”；不把方向变成必选步骤。
2. 建议请求使用完整本次母版snapshot的合法source身份，返回category/sectionId/itemId/证据/理由。结果不得自动修改checkbox，用户忽略/关闭后原选择不变；显式用户“采用选择建议”才改选，说明采用效果，未知定位/非法引用失败且不改选择。
3. rewrite请求只含已选原文snapshot与固定allowedTargets、source/resultId/inputRevision/requestId。先固化本次requestIdentity再发请求，JSON完整且mode对应；调用正式domain全量事实/映射验证后组装整份Custom，按同一稳定resultId原子保存，不强制预览或逐项采用。旧JD提案审核保持。
4. 每次新AI run创建AbortController/预固定请求ID；切选择/方向/母版、取消、离开和下一run同步使旧结果失效并abort，包括仍在进行的保存事务。旧run不能更新当前UI、显示已保存或写入资产。不能仅禁用输入回避AS13，也不能仅把revision变更排队等待旧事务落库。
5. API未配置/服务离线/失败/429/timeout/断开/截断/事实拒绝时保留名称/勾选/方向，持续错误区清楚，提供重试和主动按原文生成；不自动降级成功。成功以正式gateway实际事务完成为准，失败无半套资产/索引/任务终态。
6. 保存失败的已验证draft可重试，重新AI是另一明确操作。连点/重复回调/已保存刷新不重复创建，已编辑成功版本不被迟到响应重写。恢复运行中任务按已有显式恢复规则处理，不能自动复活旧Provider调用；草稿中的临时数据不加入备份或日志。
7. 继续使用旧快照/重新载入来源选择说明清楚，绑定当前确认revision；来源归档/删除触发明确处理。恢复UI只展示generated payload正式stage，不引入私有第二task表、任意capability枚举或持久化Key。
8. 请求Key继续秘密区读取、Authorization发送，正文不放URL/日志/Task报告/跨标签广播；不发送整个本地库。completed结果展示名称/事实或方向生成方式与查看/编辑/导出，结果预览可跳过。少量方向预设不是事实匹配硬标签。
9. 覆盖建议不改选/主动采用、两种mode误返回、严重虚构整份拒绝、工作source3过滤为snapshot0、取消和迟到response、保存中切输入、重试稳定ID、网络不完整以及母版零写。三视口/键盘/axe/减少动效语义同Task6，不追加强制等待/整体位移。
10. 从根执行Web lint/typecheck/test/正常build，完整保留旧JD测试断言。若另获root一次浏览器授权才有限自检，不把stub组件结果当完整浏览器/真实厂商通过。
11. 实现和自有测试独立Conventional commit，报告另提交，附真实红/失败/最终检查及允许/禁区diff。clean精确候选停写，独立规格→质量→root行为/视觉/门禁后合main。Task9独立测试作者与生产返修者分离，不由本作者自行判已验收。
