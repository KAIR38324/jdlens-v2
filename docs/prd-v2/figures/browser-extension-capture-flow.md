# 浏览器扩展抓取

展示多站适配、通用兜底和扩展/Web 双确认的数据交接流程。

```mermaid
flowchart TD
    jobPage["用户打开招聘岗位页"] --> clickExtension["主动点击 JDLens 扩展"]
    clickExtension --> adapter{"站点适配器可用？"}
    adapter -->|"是"| extractFields["提取职位、公司、正文和来源"]
    adapter -->|"否"| fallback["选择正文或通用阅读模式提取"]
    extractFields --> previewCapture["扩展内预览"]
    fallback --> previewCapture
    previewCapture --> confirmCapture{"用户确认发送？"}
    confirmCapture -->|"否"| cancelCapture["取消且不保存"]
    confirmCapture -->|"是"| handoff["发送到已配置的 JDLens 地址"]
    handoff --> webConfirm["Web 工作台再次确认"]
    webConfirm --> saveJD["写入本地 JD 库"]
```
