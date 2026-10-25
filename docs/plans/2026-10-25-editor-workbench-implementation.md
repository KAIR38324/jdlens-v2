# 编辑工作台实施记录（前端候选）

Owner：本对话，独占 `codex/editor-workbench-layout`；工作树 `C:/Users/KAIR/.codex/worktrees/editor-workbench-layout/JDLENS-V2`。起点 `6ba658d1ff1fc12f1670d2b7085da3c4c5403b26`。不是集成裁决。

启动已核：main 干净，82 个已有树 HEAD/status 全量记录在 Git 外 `C:/Users/KAIR/AppData/Local/Temp/editor-workbench-layout-worktrees.json`；仅 pre-uat-qa、rs3-review、uat-a01-review 三处已知历史改动。契约 tree `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。冻结依赖离线安装成功，原编辑/资产/缩放定向 15 项通过。未读取旧 JDLENS 或用户正文/Key。

## 结构与手势

```text
资产身份、名称、保存、撤销/重做、模板、专注预览、样式、导出
结构导航 | 编辑（独立滚动） | 可键盘/指针调整的分隔线 | 纸张画布（独立双向滚动） | 样式栏（默认收起）
```

- 编辑/预览默认 42/58，结构栏保留折叠；可用宽度不足即明确编辑/预览切换。样式栏在宽屏占独立区域，空间不足作为有关闭入口的浮层；不挤压核心双栏。
- 只有分隔线调整比例。范围取实际可用宽度与最小编辑/预览宽度。Escape、pointercancel、失焦还原起拖比例，卸载清理捕获；键盘箭头/Home/End、重置与双击等价。
- 默认正文文本选取；空白或明确手形模式仅拖预览视口。普通 wheel 完全交给原生滚动；容器 overscroll containment。画布使用可滚到两端的正宽占位，不用居中负溢出。
- 所有工作区偏好存独立版本键且捕获存储异常。模板/样式候选仅组件内存；关闭或 Escape 取消。明确应用使用已有命令一次替换 presentation，可撤销，不复制正文。
- 来源关系由 `loadResumeAsset` 的真实 collection 身份读取母版，入口继续使用既有 Link 离开保护。不用 parentResumeId 猜类型。

## 控件到正式输出的映射

| 控件 | 正式字段 | 预览 / 分页 | PDF | 保存与撤销 |
|---|---|---|---|---|
| 模板、纸张 | presentation.templateId / paper | 既有模板与物理纸张 | 既有可见纸张向量导出 | 一次 presentation 命令 |
| 密度 | appearance.density：auto/relaxed/standard/compact | 同一 DENSITY_SPEC，不改算法 | 读取已分页纸张 | 同上 |
| 字体 | appearance.fontFamily：template / noto-sans-sc | 唯一本地可嵌入 Noto Sans SC 解压注册；模板默认保持原样 | 既有同源 Noto SC 两字重 | 同上 |
| 字号 | appearance.fontSize：12–16 pt，可恢复模板值 | 物理根字号；正文随模板比例 | 读取真实字体尺寸 | 同上 |
| 行距 | appearance.lineHeight：1.3–2，可恢复模板值 | 仅显式选用时覆盖纸张正文行高，测量/可见树同源 | 读取真实行位置 | 同上 |
| 模块间距 | appearance.sectionSpacing：0.6–1.6 em | 显式 section 间距，含双栏 | 同源几何 | 同上 |
| 页边距 | appearance.margin：10–24 mm | 测量宽/容量/可见纸张同值 | 真实纸页坐标 | 同上 |
| 主题色 | appearance.accentColor：本地深色白名单 | 标题及其装饰；保留正文对比 | 真实文字/线条颜色 | 同上 |
| 分栏、开合、缩放、手形 | 无业务字段 | 仅视口 | 不改变物理输出 | 无业务写入、无撤销项 |

目前仓库只有一套可嵌入字体家族（Noto Sans SC，regular/bold），不提供虚假的宋体/任意系统字体/远程字体选项。模板默认与显式本地字体的差异是屏幕字体来源；PDF 始终使用该本地家族。新增其他家族需要另行提供可再分发并与 PDF 匹配的本地字体资源，本批不宣称支持。

## 验证安排

先记录原生 wheel/祖先高度/scrollTop/window 坐标与 100% 左边界；保留基线构建身份和新测试失败。新增组件测试覆盖分栏零命令、模板取消零命令/应用一次/可逆、外观白名单；浏览器覆盖真实手势、文本选取、偏好、十五模板、窄屏和实际导出。产物仅放 ignored `temp/editor-workbench-layout/`，最后报告精确源码 HEAD、各退出码及 NOT RUN。
