# 设置页连接测试真实后端错配修复

> root继续自主执行。使用 systematic-debugging、test-driven-development 先红后绿，合并前 requesting-code-review。用户最新goal要求“一直开发到直接发布”，按既定Windows预览/香港OSS范围完成必要验收后执行，不再等待旧批次发布确认；保持私有源仓、不购买服务/付费调用。

目标：修复真实桌面人工冒烟暴露的API-01请求版本错配，并用实际前端请求路径对实际后端拒绝/接受行为回归，避免只验证宽松mock。

已知：前端发送 `settings-connection-test-v1`，Api01Service仅接受 `2.0.0-prompt.1`；用户收到VALIDATION_SCHEMA及服务端requestId。受控升级的资料字节和界面保留已验，c031包暂停发布。根公钥/OSS测试不重开，冻结contracts tree a289不变。

1. root在新树 `windows-connection-contract` / `codex/windows-connection-contract` 独占写，起点e989a253ac65d9d116e497f78953785d8b99ed46；main只写主持运营记录，旧树不动。
2. frozen install；调查实际请求构造、真实后端和现有同类功能。先新增有意义的前后端回归，确认旧值失败是版本拒绝而不是环境错误；测试可替代外部Provider，不能替代真实版本校验。
3. 最小修复前端版本标记；仅必要前端模块/测试，保持后端严格拒绝未知版本，契约/依赖/产品版本不变。不顺手扩展错误诊断或重构其他AI功能。全量默认并发已出现3处超时/异步等待失败，而原断言/时限的同源711测试在maxWorkers=2/minWorkers=1全绿：将该上限固化到Web测试配置，不增时限/retry；新增实际后端测试的Turbo输入应包含API源码及manifest，避免后端变化复用陈旧Web测试缓存。
4. 新回归先红后绿、相关设置测试、web lint/typecheck/test/test:contract/build；按实际测试归属运行必要backend门禁。独立只读复审并真实撤回修复变异证明回归有效，主持审后本地合并。
5. 真实main check、新默认fresh package、新来源的离线prepare/sign，精确HEAD冻结到sign完成；旧c031制品只作证据，不发布或覆盖其本地原件。
6. 正常退出owned测试实例后，新包受控覆盖、程序/资料保留和小范围真实人工复验。每次来源/制品独立绑定，不把mock、metadata或旧包PASS移到新包。
7. 按最新goal继续：补齐真实可用支持/漏洞私报入口及最新说明，完成独立检查；具体新包验收后执行必要Git同步、正式安装包上传、实际匿名下载逐字节/hash及来源认证，最后发布签名频道。源仓不改公开，不购买服务或调用付费Provider；公开分发页只包含明确可发布的说明、许可、校验和与安装包。所有外部结果实核后才记录RELEASED。
