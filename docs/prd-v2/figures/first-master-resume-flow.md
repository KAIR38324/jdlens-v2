# 首次使用到第一份母版

展示用户通过文件导入或引导式填写建立简历母版的两条汇合路径。

```mermaid
flowchart TD
    landing["Landing"] --> enterApp["进入工作台"]
    enterApp --> onboarding{"已有简历文件？"}
    onboarding -->|"是"| uploadFile["上传 PDF 或 DOCX"]
    uploadFile --> extractResume["解析为结构化草稿"]
    extractResume --> reviewImport["逐字段校对"]
    onboarding -->|"否"| guidedWizard["引导式填写"]
    guidedWizard --> aiAssist["可选 AI 表达辅助"]
    aiAssist --> reviewResume["完成度检查"]
    reviewImport --> reviewResume
    reviewResume --> chooseTemplate["选择模板场景"]
    chooseTemplate --> masterReady["母版创建完成"]
```
