# 投递到面试准备

展示投递状态触发岗位准备空间，并将模拟面试结果回流题库的流程。

```mermaid
flowchart TD
    createApplication["从 JD 或手工新增投递"] --> linkAssets["关联 JD 与定向简历"]
    linkAssets --> updateStage["记录状态、事件与下一步"]
    updateStage --> interviewStage{"进入笔试或面试阶段？"}
    interviewStage -->|"否"| reminder["工作台提醒与跟进"]
    reminder --> updateStage
    interviewStage -->|"是"| prepSpace["创建岗位准备空间"]
    prepSpace --> questionSet["生成或整理题目"]
    questionSet --> introDraft["生成自我介绍"]
    introDraft --> mockInterview["文字模拟面试"]
    mockInterview --> report["评分、证据与改进报告"]
    report --> mastered["题目回流与掌握度更新"]
```
