# DOCX 普通元数据误拦截：有限复审

2026-10-26，主持/root。**候选 PASS / REVIEWED**；整体本地完成状态见文末。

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

候选已接受，接下来本地合并、main完整门禁、实际runtime验证并沿用同profile正常重启。未推送/发布/打包/OSS，普通入口仍08897086；完成后由主持补实际收据。用户原先的过程文件清理尚无删除，待本批修复完成接续。
