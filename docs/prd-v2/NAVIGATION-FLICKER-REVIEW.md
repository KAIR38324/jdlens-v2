# 侧栏导航闪烁修复复审

用户要求定位并修复侧栏切页闪烁。本轮限定本地修复、复审和验收，推送及新安装包分发另待确认。

## 候选与根因

- 基线：33e986f53dc8a6f910a4c10dd8de7e05a09bca70。
- 候选：c879c93971cdf29be25ed30d0af276cc60ffec3e，分支codex/windows-navigation-flicker，仅两个文件。
- RouteSurface 原先在每次pathname变化时对整页执行opacity 0.82→1、140ms的动画。真实旧生产构建Chromium逐帧回归在/app/resumes测得0.82；共享sidebar/main/surface仍连接，未发生整页重载。正常动效失败、减少动效正控通过，命令native1。
- 修复仅移除整页淡入effect；保留共享子树及预览页jd-route-preview布局标记，不改变导航、存储能力检测、真实加载提示、业务数据、Key、后端、冻结契约、依赖或版本。

## 验证与独立复审

同一浏览器回归使用修复后的正常生产构建，native0、2/2通过，共40次导航：九个侧栏入口各冷/重复一次，加回退/前进，分别覆盖正常/减少动效。采样从点击前持续至导航完成后200ms，检查整页不变淡、不隐藏、共享节点保持连接。真实原红及绿色分别在功能树apps/web/temp/navigation-flicker/red.log、green.log；首次测具固定300ms及链接定位误红不作为产品失败证据。

独立只读审查navigation_flicker_review（gpt-6-luna/high）核两文件差异、计划、layout/NavLink/StorageGate与相关CSS，未发现Critical/Important/Minor问题；没有改代码或另启测试，结论为候选可进入主持集成裁决。主持另核实际diff与浏览器原红/绿色，不以代理结论代替主线验收。

候选仓库pnpm run check native0：lint/typecheck/test/test:contract/build五阶段10/18/19/11/9成功；缓存分别9/16/18/11/9。Web实际重建、lint/typecheck及73文件711测试通过，未改变重试或断言。原件功能树temp/navigation-flicker/check.log及check.native.json。主持据真实原红、绿色、门禁与有限独立复审接受此修复，已本地合入main 9290e57ece1416c282892a559462adbd7645ee8b；两个交付文件SHA256逐字等于候选，冻结contracts仍a289d77a3dae28e11ba0c3f4c4360fe66dbdf728。

合入后main的pnpm run check亦native0：五阶段10/18/19/11/9成功，缓存10/17/19/11/9；Web主线重建、其余复用相同输入缓存，不冒充全量无缓存复跑。主仓原件temp/windows-desktop-host-review/navigation-flicker-main-check.log、同前缀.native.json。主仓navigation-flicker-final-snapshot.json核72树，main与功能树clean，仅原3历史dirty不变；冻结契约、锁和版本不变。主持结论：此有限修复 **PASS / REVIEWED，本地交付关闭**。没有执行push。

未重做完整桌面CU、未覆盖当前安装程序、未上传或发布新包；已发布alpha.0保持原字节。用户当前安装版本不会因本地代码合入自动更新。
