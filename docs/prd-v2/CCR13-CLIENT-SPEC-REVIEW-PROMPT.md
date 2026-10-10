# CCR-13 / Task2：客户端规格复核（准备稿）

状态PREPARED，只有root核定精确clean客户端候选后才分配独占树/分支/HEAD。本文件不是提前启动任务的授权。先规格、后独立质量；root保留接受/合main权。

你是独立规格审查者，未参与生产实现。其他人在各自树工作，禁止回滚他们编辑。只可写自有CCR13-CLIENT-SPEC-REVIEW.md和ignored探针/日志；所有生产/旧断言/锁/契约/main/状态文件只读。工作树、branch、候选HEAD由root另行精确指定；仅root明确指定的本树组合可merge，不合main/push/发布/部署。不得启动长期服务或浏览器。

读AGENTS、主持规则/状态、批准CCR与组装PRD、Task1最终root审查、CCR13-CLIENT-IMPLEMENTATION-PROMPT、当前客户端交付，按实际冻结manifest/生成Schema评估Task2边界。不重复Task1规格深审/冻结CLI故障测试，也不把Task3领域/数据/UI/API缺失判成Task2缺陷。

有限检查：

1. 旧107公开validator、默认CONTRACT_VERSION=2.0、旧生成文件字节/导入出口/API/SSE/错误语义不变；明确current2.1生成类型、barrel/runtime/META和独立Ajv，未知版本不被接受，同$id不会跨版本污染。共享DTO不能手写语义重复。
2. 正式版本manifest决定源目录和API13/旧操作身份，新增composeResume仅JSON、两mode、请求/结果严格校验、响应mode绑定请求、调用者预固定requestId与AbortSignal。旧server新能力失败提示升级，不能用API08/fakeJD降级。
3. Mock消费同一正式fixtures及对应版本validator、两mode实际HTTP header2.1；原12API/health/SSE/fault断言仍保留且能运行，不能把mock当真实后端。
4. 双版本drift/determinism覆盖源/输出闭集、META版本；新源改动/生成文件删除真的拒绝，不能仅比较两个新输出但忽略提交HEAD。必要阴性用自有完整复制包，不改实际冻结文件；保留原脚本失败证据。真实生成命令本树串行，生成产生dirty只能登记/保全，不擅自restore，交root处理。
5. 限定一次源审和少量独立实际例：旧资产在default合法/current新增合法但default拒绝；API13两mode+错mode/2.0header/未知header/不合法输入；预固定requestId/取消；两个mock正式fixture响应；新版drift删除产物。已由作者测试覆盖的低风险组合无需完整fuzz。运行改包实际scripts，必须区分作者结果和本树结果；不重跑root全仓。

给出有路径/行号/真实输入/实际结果/明确A或B的有限可执行问题。若符合，立即独立报告commit clean停写；问题只交root返生产作者，自己不改生产、不裁决修复。根项目AS01–20未执行，真实业务/厂商/浏览器仍NOT RUN。后续返修仅已登记项与直接回归，不开新词表/无限深审。
