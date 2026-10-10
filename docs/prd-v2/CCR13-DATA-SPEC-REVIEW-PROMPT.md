# CCR-13 / Task4：本地数据规格复核

状态 PREPARED / NOT STARTED。Task4精确clean候选交付后由root指定fresh独占树/分支/组合权限。你独立于生产作者，其他人在各自树工作，不回滚他们编辑；只写自有CCR13-DATA-SPEC-REVIEW.md与ignored有限测试/证据。生产、旧断言、锁、契约、main/主持文件只读；不修生产、自裁PASS、合main/push或启动服务/browser。报告本地提交由root明确派工授权。

必读AGENTS/主持规则/状态、批准组装PRD/CCR、Task4完整派工、Task1–3最终独立结论及当前作者报告；不重新审查已关闭筛选/客户端/冻结机制，也不把后续UI未实施列为Task4缺陷。

一次有限源审：真实不可变V1→新Dexie版本保留全部旧实体与关系；customResumes集合和严格generated AssemblyTask的taskStates kind；按实体版本与包版本分别分派，旧实体不统一改写版本，新Application互斥引用合法。原子提交在事务内检查任务身份/CAS、来源存在及已确认版本，资产/搜索/任务终态同步；稳定ID重复提交不覆盖用户已编辑的资产，不复活终态。输入变更/取消能中断正在保存的事务，监听释放。

备份必须先校验真实2.0原包的闭集/hash/count/checksum/图，后内存补空custom集合；2.1可含旧2.0实体，新增内容/方向/来源/投递快照保全，任务/Key/原始厂商临时响应不入备份。检查/合并/替换失败零写，未知版本封闭拒绝。依赖图/删除影响/归档恢复/撤销/搜索重建/清空纳入新集合；删除已使用自定义版保留独立customResumeSnapshot，旧T19枚举/历史行为不变，不静默级联母版依赖。

有限实证：一个真实有数据V1库升级、一份原2.0备份恢复、一份混合旧实体的新2.1关系往返、同task重复完成和后续编辑保持、来源变更决策及删除依赖快照。坏checksum/未知包/缺文件各有限阴性，不完整重复作者全矩阵。高风险故障/取消事务与restore rollback由质量另验证。实际运行local-data及受影响domain lint/typecheck/test/build；原断言合法变更只能依据root已明确批准的精确补强，不自行弱化。

报告精确HEAD、路径/行号/输入输出、A/B、实际命令及作者证据区别、禁区/冻结字节检查和NOT RUN。符合即独立commit clean停写；问题交root有限返原作者，复核仅登记项/直接回归。纯数据测试不代替AS01–20实际用户流程。
