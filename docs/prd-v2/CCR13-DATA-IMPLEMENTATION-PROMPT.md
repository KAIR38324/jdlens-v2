# CCR-13 / Task4：本地事务、恢复与数据兼容

状态：PREPARED / NOT STARTED。Task1–3完成独立验收后才由/root提供精确main起点、唯一managed工作树/独占codex分支和作者身份。本文件不授权现在实施。

## 边界

必读本树AGENTS、完整PRD/Frontend TRD/冻结报告/批准决策、RESUME-ASSEMBLY-PRD/CCR13、Task1–3精确交付与独立报告。共享字段来自批准的2.1生成入口；不读旧JDLENS。作者不是独占全仓，其他人各有树，不得回滚/覆盖他人。main/主持文件/历史树只读；不自审、merge、push、服务/browser。

允许：packages/local-data的db/types/validation/migrations/gateway/backup/backup-archive/index及自有新测试；packages/domain的types/dependencies/search/backup及本任务必须的application创建/引用帮助；自有CCR13-DATA-DELIVERY.md。禁止contracts/client/apps/UI/锁/根配置、旧测试的削弱/删除/skip、历史报告或运营记录。现有精确断言若因获批新增集合/格式合法改变确需增强，先列原文件/行、真实失败和替换的更强断言给root，不自行改动。

## 完整任务

1. 先有限红→绿：真实V1库（所有旧集合/索引/关系及ID）、原2.0包夹具，新自定义资产、task草稿、事务防重与故障；不得用只创建一个空V2库来冒充迁移证据。
2. 保留不可变旧V1 schema/index定义；新增Dexie版本与customResumes集合，不重写旧实体ID/版本/正文。旧数据库已打开/升级失败有明确可恢复错误。使用现taskStates新kind=assemblyTask及严格generated payload，不建第二task表/私有持久DTO。
3. 把CustomResume与必要Application新可选字段纳入collection/type/schema分发，显式支持已批版本，未知实体/包版本拒绝。包版本与实体版本分开；升级旧Application以使用新引用时元数据版本处理须明确，不能把新字段塞进仍按2.0严格验证的实体。保留真正旧合法实体不批改版本。
4. taskId/resultId首次任务稳定，草稿允许未填完整；source母版/full本地捕获快照与selected原文snapshot独立clone；选择/方向变化推进inputRevision及请求失效，恢复时不混用两个revision。取消/失效/已过期request不能提交；AI截断或未验证结果不能成为完整资产。
5. 原子提交helper复用既有gateway架构，在同一Dexie事务校验task状态/请求身份/CAS、来源仍存在及更新处理、完整结果，创建稳定ID资产、搜索索引、task completed/commit。来源检查不能放在事务外后凭旧读写入。提交可接收非持久化AbortSignal：输入变更/取消发生于保存事务尚未完成时须使该事务回滚，不仅将下一笔任务revision更新排队等待旧保存完成；事务结束释放监听。任何步骤throw全部回滚，保留可重试草稿/已验证结果；不要求新增Activity审计，更不能伪装旧assetType。
6. 对来源更新提供明确继续原快照或重载重选的调用决策，事务内绑定用户已确认的当前source revision；更新/删除race要拒绝，不偷用最新母版或默默混合。默认来源选择排除归档，归档与保存期间来源变化有明确处理。
7. 注入并行同task提交、重复完成/刷新重试/连点只得一份；不同任务同名可得两份。已成功后再编辑的内容不能被迟到提交重写，任务终态不能倒退。注入中途失败/QuotaExceeded/无source/陈旧task与重试，证明资产/索引/终态无半套，保存失败不丢草稿。
8. 备份按包版本选择Schema、集合/文件闭集、count/hash/checksum/依赖检查。旧2.0原始字节/闭集/签名先验证，通过后才在内存补customResumes=[]；不得先normalize再重新计算旧checksum把损坏包变合法。新版2.1包含新集合且允许真正旧2.0实体。旧客户端明确拒未知格式；任务/Key/vendor临时响应不进业务备份。
9. 新包导出→检查→合并/替换/故障恢复保全全部内容、方向、来源和投递关系。未知/损坏/多文件/缺文件/不一致count/hash/checksum/schema/图零写；失败回滚原库不变。选择分发是批准版本白名单，不接受任意2.x。
10. 新集合加入依赖图/删除影响/搜索与重建/归档/恢复/撤销/清空。母版删除需显式展示自定义依赖并按原策略处理，不静默级联。新Application live引用互斥；删除已用自定义版本时保留正式customResumeSnapshot，原T19/旧linkedAssetSnapshots枚举保持。新资产删后无孤立搜索，clear不能漏集合或复活迟到写。
11. 不扩自定义版作为面试/旧Match输入，不把parentResumeId当新版本身份；不改变已审Task3筛选/事实规则。消费者仅调用纯domain，UI后续只走gateway、不直接Dexie。若正式契约确有缺口，给root具体复现与有限方案，不改已冻结目录或偷偷造字段。
12. 定向测试后从根分别跑local-data与所有受影响domain的lint/typecheck/test/build；必要依赖安装只本树冻结offline，不升级锁。报告实际红/失败/最终结果、旧库/备份独立证据、事务故障与幂等、语义版本和文件闭集、允许/禁区diff，别把纯mock测试当浏览器已验收。
13. 数据/领域适配实现及自有测试独立Conventional Commit，报告另提交；clean精确候选停写。独立规格→质量→root高风险阴性/门禁后才可合入，Task5不能提前开始。测试作者发现的生产问题由生产所有者修，作者不能裁决自己的交付。
