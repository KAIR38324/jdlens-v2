# 导入校对：直接完善母版（2026-10-24）

**PASS / REVIEWED / LOCAL UI READY，限定本轮呈现调整。** 用户明确要求移除左侧碎片化解析字段、避免两长列长度不一致，直接填写母版；本轮按用户方向实现，不改变确认保存或解析/事实安全规则。

## 改动

- 校对主内容改为单列“完善母版”，AI识别结果仍直接填入可编辑的reviewDraft；确认后才创建母版。
- 原文默认收起，展开后按输入原序和连续页分组阅读、区域限高；去掉块编号、置信度、内部JSON字段路径，字段出处使用业务名称，仍可定位/高亮。完整文字及警告message保留，按React纯文本呈现。
- 待补充内容集中收纳：AI路径默认收起、人工路径默认展开，计数和未处理内容自动保留说明始终可见；归类、附加信息、排除决策仍走原回调。开合/定位仅变展示状态，不写业务数据。
- 不改ImportClient、领域提交、CAS、取消/冲突/只读、API、契约或后端。最终10文件仅1产品组件和9测试文件，其他改动为新交互测试及旧展示选择器适配。

## 来源与复核

最终候选c4bae991ed1834bcbeee20b16ff08747be361775，起点8a478d67883d6083e5c585e29f049040371e8593；本地merge f61650f1227cd7839f2dd3a14095e88713797251。主线门禁及本地快照来源903c08c4492da290c46f1a748cc03a7effe9512e，之后仅运营记录。

新交互3红→3绿；原导入20+新增3通过；旧离线规格适配后定向49/49，主线直接23/23。候选完整pnpm run check native0 /185.691s，主线完整check native0 /81.923s；API193 / Web721全绿。冻结contracts tree恒a289d77a3dae28e11ba0c3f4c4360fe66dbdf728，合后10文件SHA逐字相符。

有限独立首审及同项跟进均0 Critical / Important / Minor；实际组件23项及独立DOM3项通过。独立验证乱序页码/blockIndex仍按原序、全文/emoji/警告不丢失、HTML不执行、收起状态定位自动展开且不写数据、只读禁止业务动作、合法取消/确认回调各一次。主持已全文核报告及测具，核最终10文件SHA。报告OS-temp/jdlens-import-review-ux-review.md最终SHA256 b2fe351edaa3b01383028dc8c0e80df8e23e16c8335eab9d2ab7a7d5a286b229，原报告与独立测具失败经过保留。

## 真实浏览器

真实Chromium、现有production E2E mock构建、隔离合成资料：m2-import六项全通过（20s），包含AI草稿填充、原文展开、1280/390表单占父容器>95%且零横向溢出、确认唯一实体、取消零实体、错误区分/超限拒绝及刷新恢复。主持已查看1280截图，原件在Git外import-review-desktop.png/import-review-mobile.png；没有使用用户profile或付费Provider。

这六项浏览器证据来源8780eca，其产品组件及m2-import规格与最终候选逐字相同（产品SHA256 1716cbc987d635ae9851f49d52bab723569dee931d17d715ff9b88c3cc6d23ce）。追加六文件只有其他历史测试选择器；两份额外历史真实API E2E本轮只适配、保持NOT RUN。原生键盘/完整a11y矩阵不由DOM或鼠标证据冒充。

原红保留：新树首E2Ebuild缺domain dist，补原依赖后通过；首Playwright探针被shell代理误报端口占用，进程级NO_PROXY后六项通过、不改系统代理。首完整根check213.132s/native1、18项旧标题等待失败，其余703绿；适配四旧unit和两历史E2E选择器后最终根check通过，没有删业务断言。临时独立测具运行时/非法极简草稿错误仅修测具，不改产品。

## 本地交付

同一“JDLens 本地测试版”入口已更新并正常重启，PID54004（后续先核身份），标题含本地测试版903c08c4、ready/visible=true、updates=false；原独立profile不重seed，旧导入草稿继续使用。实际运行快照的导入JS chunk与主线普通生产编译产物逐字一致并含“完善母版”，12份desktop code与已审入口逐字相同，四API模块及原net-safety/TCP DNS helper身份不变；不含自动AI测试或诊断Provider。

正式profile289文件/32522805B、SHA256 7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e未变。81工作树仅原3历史dirty保留，第81树c4bae99 clean STOP。用户在本地测试版进入导入页、继续上次任务即可查看新布局；已有结构化草稿无需重新AI。无CU、真实AI、GitHub推送、安装、OSS或发布操作；完整原生桌面UI矩阵仍NOT RUN。
