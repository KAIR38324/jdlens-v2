# DOCX 普通元数据误拦截：有限复审

2026-10-29，主持/root。**PASS / REVIEWED / MERGED / LOCAL TEST READY**；具体范围见文末。

用户指定DOCX在原普通快照08897086实际复现SECURITY_MALICIOUS_DOCUMENT。仅本机检查发现52016字节/26条目，WPS的customXml元数据被目录级规则一律拒绝，无宏、OLE嵌入程序或ActiveX。第二处确定缺陷是关系XML的整串正则：超链接的External属性会与另一条Internal图片的image类型错误组合。

## 实现与边界

基线361c82e；候选 `e89649c2b39c84c526868e85c52d3f1b6e8963b8` clean，3路径/153增2删，仅API parser及两个自有合成测具文件。root独占第85树 `C:/Users/KAIR/.codex/worktrees/docx-metadata-import/JDLENS-V2`。忽略原来就不读取的customXml元数据；所有ZIP路径、数量、加密、大小/压缩比检查仍先执行。宏、embeddings、ActiveX继续拒绝。关系由Saxes逐元素配对Type/TargetMode，实体编码先解码；普通超链接文字可保留，目标从不访问；真正远程图片/OLE/包/模板仍拒绝，消费的XML中DTD或坏结构分别按安全/损坏错误拒绝。

正文提取、Schema、公开错误码、契约、版本、前端、数据库、DNS/更新器、锁文件不变。contracts tree仍6ab133c8cdc3d18eb0d104d7c668d33140abcfbe。用户文档/原文/Key不入Git，不调用AI或创建母版。

## 实际证据与独立裁决

- 新增回归旧规则6红/2绿；修后8/8，连原PDF/Docx解析回归26/26。首绿有一条测具调用不存在的validator方法，纠正为真实API03SuccessResponse.assert后全绿；首typecheck有新树缺domain dist及测具可选hint类型，补依赖构建和运行时数组断言后通过。原断言/超时未放宽，原红保留。
- 候选完整 `pnpm run check` native0 / 331.487s，精确HEAD前后相同/clean。API205、Web733通过，缓存范围以原日志为准；原件在功能树 `temp/docx-import/`。
- 独立 `docx_metadata_review`：0 Critical/Important/Minor，实际8项/19次parse（4成功/13安全拒绝/1损坏/1取消）；独立canary先1次请求证活，再观察parser0请求。WPS元数据及照片+超链接两个核心正控在原361c82e解析器副本均真实红，候选同项2绿。包含实体编码、前缀、顺序、宏/OLE/ActiveX、DTD/坏XML、忽略元数据中的压缩比/重复/加密/2049条目与取消负控。原件与测具在OS-temp/jdlens-docx-metadata-review，报告SHA256 `f0f9813c4f5d2e9967e937b34af2025790dbc370d10dcfdee4674b7583b318e1`。主持全文核报告/测具及三源SHA，STOP不扩审。
- 用户实际DOCX：修后生产parser365ms、30块，1502个非空白字符与独立读取原XML文本的SHA逐字相符；实际编译API03 multipart路由经进程内HTTP注入返回200/428ms，仍30块/1502字符完整、冻结Schema通过。不是外部上传、真实网络HTTP或AI结构化完成。安全计数原件只在Git外 `.jdlens-local-test/docx-import/`，未输出正文。

有限结论：两处普通DOCX误拦截已修，已有防线及直接回归通过。不是对任意OOXML文件、所有Office/WPS版本、完整原生CU或真实模型质量的无限保证；不重开旧PDF/DNS/编辑器审查。

## 主线与普通本地入口

已本地合入 `119896fbe17014d9fcb99538ad0378ce281ed1b3`。主线精确来源 `9bb57692b1df727278adaf0e1630436eea79cb76` 完整 `pnpm run check` native0 / 133.195s，前后HEAD相同且clean；主线原件在 `temp/docx-main-review/main-check.log` 和 `.native.json`，原有等输入缓存范围依原日志披露，不冒充全量无缓存实跑。

前次stage中断只有日志头、无完成收据；2026-10-29先核无遗留进程后重做stage，native0，4911文件/148254561字节/0links。新快照11份desktop code与旧入口相同；5个API模块中仅parser发生已审变化，原guard/DNS身份和3份CSS/1份工作台chunk均核对通过。同一 `profile-base/JDLens` 未重新复制或覆盖，自动更新固定关闭。

新快照实际API03编译路由再读用户DOCX，经进程内multipart注入返回200，415ms，30块/1502非空白字符逐字哈希相同，Schema通过、AI0次/业务写入0。原件 `.jdlens-local-test/docx-import/final-runtime-api03.json`；此验收覆盖文件解析，没有再次外发个人简历进行AI结构化。

普通入口现为 **9bb57692**；已真实启动可见窗口，ready/visible=true、updates=false。首次PID38172后续已退出，收尾重新启动PID38736（后续操作先核身份），见 `temp/docx-main-review/local-startup-after-cleanup.json`。正式profile仍289文件/32522805字节、SHA256 `7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e`，清理前后未变。用户从本地测试版“导入文件”重新选择DOCX发起新任务即可。

本批未推送、发布、打安装包或操作OSS。原先的过程文件清理已接续完成，详[清理记录](../desktop/LOCAL-CLEANUP-2026-10-29.md)；源码、验收原件和资料保留，已闭复审不重开。
