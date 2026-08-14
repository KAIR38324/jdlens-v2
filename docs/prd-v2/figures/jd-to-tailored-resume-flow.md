# JD 到定向简历 PDF

展示从 JD 获取、事实证据分析、逐条审核到输出定向简历 PDF 的闭环。

```mermaid
flowchart TD
    captureJD["粘贴、链接或扩展获取 JD"] --> confirmJD["用户确认原文与岗位信息"]
    confirmJD --> analyzeJD["结构化分析 JD"]
    analyzeJD --> selectMaster["选择简历母版"]
    selectMaster --> gapReport["匹配度与缺口报告"]
    gapReport --> generateChanges["基于事实证据生成改写建议"]
    generateChanges --> reviewChanges{"逐条审核"}
    reviewChanges -->|"采纳或编辑"| createVariant["生成定向简历版本"]
    reviewChanges -->|"拒绝"| keepOriginal["保留原文"]
    keepOriginal --> reviewChanges
    createVariant --> layoutCheck["分页与内容检查"]
    layoutCheck --> exportPDF["导出 PDF"]
```
