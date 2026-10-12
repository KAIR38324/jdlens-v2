# PDF-PERF-01 集成复审

2026-10-12，独立集成负责人 `/root`：**PASS / REVIEWED**，允许本地合并 `00c0e5b1753857207cb7cc250d56cf41797c46ba`（生产 `20444d82620b41a8eea6b462575131a6ad3f4423`）。作者 clean STOP；仅 preview-layout、自己八项新单测与报告三路径，合同 a289d77 保持，旧测试/250ms预算/配置/模板/字体/其余生产零修改。

root 完整核对 89 行生产 delta、121 行新单测及交付报告，未发现新增阻断。WeakMap 只保存已经完成的稳定证明；每次仍读取当前全部 geometry/text/visibility/current 身份，字体加载后原完整再校验保持。DOM、字体/face、模型、模板及密度变化失效；受控零等待不能冒充默认稳定窗口。首次或改变仍等待600ms，两个5s上限保持；不缓存旧PDF/bytes/布局，不删事实、不换分页。

真实原 UI 预算红→绿：同 b5f 基线 12 次导出 warm P95=973ms；精确204候选 12样本 `1205,103,106,110,119,104,89,102,102,91,85,108`，warm P95=119ms≤原250。原 DOM P95=12.1ms≤100；原两性能+七PDF同次9/9、53.874293s、原生0、无unexpected/skip/flaky，1worker/retry0/60000。实际改正文重新等待834ms并输出新文字，隐藏零下载负控另1/1，不拼接轮次。Web四gate均0，62files635；直接新8+旧6+旧14共28/28。作者未重复无关全仓，最终primary全仓与完整245由root在合并后的真正main执行。

root 51 原件共99919904字节逐 SHA/大小一致，清单 `temp/resume-assembly-main/task9/performance-independent-artifacts-v2.json`，manifest SHA `194ebd7987e90d8c2c0c0fe8e755237868193685e6ad617f0d448b9a3ce5f615`。原metadata总字节null的装置记录保留，V2只补正确总和，51原件未改变。root 另外在STOP后的精确00c正常构建、fresh合成Chromium独立执行两项实际负控，2/2原生0/13.5s：cold/warm实际PDF文字相等；warm后隐藏/真实越界均0新增下载或历史，模板和Letter变更确实导出当前页数/612×792与正文；字体请求真实held期间导航离开，释放后零下载、零资产/母版写。证据 `task9/root-performance-independent`。这两项没有修改生产或原性能断言。

PDF-PERF-01 关闭；停止有限源审。装饰符号候选独立验证中，最终main全仓/245/normal及视频/push尚未完成，本文不提前放行试用。
