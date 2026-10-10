# CCR-13 / Task3：原文组装与安全表达纯领域任务

状态：ASSIGNED / Task3开始。Task1/2已独立验收、合main并通过真实主线完整零缓存门禁。唯一树C:/Users/KAIR/.codex/worktrees/resume-assembly-domain/JDLENS-V2，分支codex/resume-assembly-domain，精确起点2569296a764a6ed1cb2041a72aa1ae2242e4dcc9；fresh作者由root派工，本地提交由本文件和root任务明确授权。不得借旧Task1/2树实施。

由/root在分配时提供最新main精确HEAD、唯一managed工作树、独占codex分支和作者身份。作者不是独占整个仓库；其他人各有自己的树，不得回滚或覆盖他人的改动。main、历史树、主持状态与手册只读。可本地Conventional Commit，不自审、merge、push、启动服务或浏览器。

## 输入与写权

必读本树AGENTS、完整原PRD、相关Frontend TRD、M0冻结报告/决策日志、RESUME-ASSEMBLY-PRD/CCR13及Task1/2精确交付与独立复审。不得读旧JDLENS。共享字段以已批准Schema生成的显式2.1入口为准，不手写CustomResume/选择/映射/提案等语义副本。

允许写：packages/domain/src/resume-assembly.ts、src/index.ts、该功能自有src/__tests__/resume-assembly.test.ts及自有docs/prd-v2/CCR13-DOMAIN-DELIVERY.md。必要纯函数复用默认从现有match.ts公开导入；确需改现有工具先向root给有限理由，不扩大旧JD流程。禁止contracts、client、local-data、apps、锁、根配置、旧测试断言、历史报告和主持文件。

## 完整任务

1. 先写有限核心测试，实际记录新模块缺失/行为缺失的失败，再实现。至少覆盖混合建筑/互联网母版，只选一工作/项目/技能、保留基本姓名/联系方式、summary可移除、每个支持类别及自定义section归属、源对象不变与输出独立clone。
2. 纯筛选按category/sectionId/itemId稳定定位，保持母版已有顺序。未知/重复选择、所选定位歧义、空选择明确拒绝。不同类别或不同自定义section内重用itemId不得被误判为旧库全局ID违反；同一稳定定位存在多个条目须拒绝。不能新增旧母版全局UUID唯一约束。
3. 产物只含选中条目，所有主动选中的隐藏条目/段落在成品中可见；整理presentation隐藏与顺序元数据，保留模板/纸张，源母版content/presentation零写。生成路径同时固定sourceFieldPath（创建时母版）、snapshotFieldPath（过滤后的不可变请求原文）、targetFieldPath（成品）。证明母版/work/3成为请求/work/0时引用与证据正确；自定义路径按正式契约实际语义解析，不直接借用旧API的路径猜测。
4. API表达只允许选中条目的可改文本字段及受控summary；不能改title/subtitle组织/学校/职位、日期、数字、资格等事实字段。逐提案核目标/稳定定位/映射、originalText、EvidenceRef身份/path/quote/range与本次request原文一致。方向标签不是新事实；未选条目、过期snapshot、歧义定位、重复冲突目标、原型污染路径都应拒绝。
5. 采用正式生成的ResumeAssemblyProposal（计划中的AssemblyProposal为简称），不造伪jdRequirement或伪旧ChangeProposal。实际2.1类型名/字段以generated/current为准；可用生成类型Pick/Extract定义纯函数参数，不复制共享DTO。可复用listAddressableTexts、numbersPreserved等真正适用的纯工具；不得为方便验证偷偷扩大旧JD输入。domain不导入apps/api、React、HTTP、IndexedDB、日志、Key或请求级Provider运行代码。
6. 所有提案先完整验证再应用到独立clone；任一提案失败不能返回部分应用成功。E1/E2才可表达，E3仅待补充问题，E4/编造业绩/招聘保证/无证据不得进入成品。有限正例涵盖同经历技术与销售两种表达，有限阴性涵盖数字、日期、组织、岗位、资格与未选内容变化；不以模型声明normalizedOnly或自称验证通过绕过防线。
7. 提供后续runner/gateway需要的纯结果/构造帮助，字段结构由生成类型Pick/参数类型推导，不创建第二持久化任务DTO。实体内容与来源原文快照独立clone，事实组装不要求方向/AI/网络，方向标签本身不改变原文。具体公开函数名由你选择并在报告列清，避免UI另复制同套业务规则。
8. 定向红→绿后从根分别跑pnpm --filter @jdlens/domain run lint、typecheck、test、build；不得修改旧测试断言、skip/xfail或削减覆盖。按本任务有限范围自审，并记录真实失败、最终结果、禁区零diff、剩余依赖。
9. 纯领域实现与自有测试为一独立提交，交付报告另提交；精确HEAD与clean停写候选交root。作者的测试结果只是证据，独立规格→质量复审与root裁决后才能合入/启动Task4。

本任务不实现持久化、备份、任务事务或页面。这些按后续任务有独立所有权；发现契约缺口向root登记，不自行改已批准定义。
