# CCR-13 / Task2：客户端质量复核（准备稿）

状态PREPARED。root接受规格复核后才派工；你独立于实现作者与规格审查者，独占自己的树/分支，精确候选由root指定。其他人在代码库工作，不回滚他人编辑。仅自有CCR13-CLIENT-QUALITY-REVIEW.md与ignored有限探针可写；生产、契约、旧断言、锁、main/运营记录只读。无本树组合/merge/push/服务权限，除非root另明确指定操作。

先读AGENTS/主持规则/实时状态、批准CCR/组装PRD、Task2完整派工、最终作者报告与独立规格报告，再审实际客户端/Mock增量和相关上下文。只审本任务运行时与生成链质量，不重启Task1冻结深审，不重复规格已完成矩阵，不把尚未实施的领域动态事实验证/事务/UI作为Task2A。

一次有限源审重点：双Ajv隔离与版本分派封闭；新增包出口和生成闭集不破坏旧产物；运行时未知字段/模式/错误/版本不被删除或忽略；调用者requestId不能被extraHeaders静默覆盖；AbortSignal在token等待/fetch/body读取阶段不会返回伪成功；Key只必要AI header、错误不包含请求Key或正文；所有生成/漂移/确定性检查能检测新增和删除，副本探针不损伤真实冻结树。

只挑少量独立高风险实际反例证明同版registry/模式错配/取消/header覆盖与新版drift闭集；使用正式fixture和transport/mock，标签明确生产HTTP或注入fetch。不要无限扩展provider/network安全主题；没有真实外泄证据不杜撰A。必要运行受影响包门禁但不重复规格全矩阵/root全仓。两版契约全文件逐Git字节与root指定基线相等，旧生成文件未改，禁区/旧断言无变化。

报告精确HEAD、A/B输入与复现/行号、实跑命令及结果、作者结果区别、NOT RUN和停止点。独立Conventional commit clean后停写；不修生产或自行合main/PASS。登记A交root有限返修；闭合后停止，不扩大复审。
