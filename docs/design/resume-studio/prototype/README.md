# JDLens V2 简历工作台视觉原型（Design Gate 一次性原型）

本目录是 D1 视觉设计阶段的静态 HTML/CSS/JS 原型，用于生成可评审、可复现的设计证据。
**它不是产品代码**：不得引入生产依赖，不得加载任何远程资源，不得包含真实用户数据。

## 结构

```text
prototype/
  assets/
    tokens.css       设计 Token（屏幕 + 纸张 + 密度三档），模板只覆盖 --t-* 安全变量
    resume-data.js   匿名标准简历数据（7 套数据集，对齐冻结契约 ResumeContent）
    render-core.js   渲染核心：模板契约 ctx、固定纸张分页器（单栏/两栏）、?data 等参数
  templates/         15 套模板，每套 3 个文件：tXX-slug.html / .css / .js
  editor/            编辑器关键状态页面（e01–e16）
  tools/shoot.mjs    证据截图脚本（playwright，复用主检出 node_modules）
  ../../evidence/    截图产物（templates/ editor/ stress/）
```

## 模板契约

```js
window.JD_TPL = {
  id, name,            // 唯一 id 与中文名
  scene,               // ats | engineering | consulting | campus-academic
                       // | creative-product | international-bilingual
  columns,             // 1 或 2（契约枚举）
  languages,           // ['zh-CN','en-US','mixed'] 子集
  density,             // low | medium | high（推荐默认密度档）
  atsRisk,             // low | medium | high
  supportedPaper,      // ['A4','Letter']
  twoColumn,           // 可选：true 时 render 返回 { header, rail, main }
  render(ctx) {}       // 返回 HTML 字符串
};
```

- `ctx`: `data / L(标签) / lang / esc / dateRange / bullets / chips / details / contact / sections() / stdSection(key,title,itemsHtml)`
- 章节骨架（分页器依赖，勿改类名）：`ctx.stdSection` 产出
  `.r-section > .r-sec-head + .r-items > .r-item`；条目必须 `break-inside: avoid`。
- 单栏模板 `render` 返回完整 HTML；两栏模板设 `twoColumn: true`，返回
  `{ header: html, rail: html, main: html }`，页眉仅出现在首页，rail/main 各自跨页延续。

## URL 参数（全部数据集同一事实）

| 参数 | 值 | 用途 |
|---|---|---|
| `data` | standard / short / long / english / mixed / stress / empty | 标准一页 / 内容不足 / 两页长内容 / 全英文 / 中英混排 / 长名称长链接 / 空字段 |
| `density` | relaxed / standard / compact | 密度三档（模板安全 Token 范围内） |
| `paper` | a4 / letter | 纸张 |
| `gray` | 1 | 灰度打印模拟 |
| `embed` | 1 | 无衬底无阴影（供编辑器 iframe 预览） |
| `hide` | work,skills | 模拟隐藏栏目 |

## 复现证据截图

```bash
cd docs/design/resume-studio/prototype
node tools/shoot.mjs            # 全部
node tools/shoot.mjs t01        # 按名称过滤
```

截图写入 `../evidence/`。playwright 从主检出
`C:\Users\KAIR\Desktop\JDLENS-V2\node_modules`（只读复用，不在本工作树安装）。

## 自检基线

- `?data=standard`：单页 A4 恰好容纳（填充率约 90–99%），纸张完整显示；
- `?data=long`：自然分页为 2+ 页，无条目丢失、无栏目标题孤行；
- `?data=stress`：长公司名/长链接换行优雅，无溢出裁切；
- `?gray=1`：层级不依赖色相仍可辨认。
