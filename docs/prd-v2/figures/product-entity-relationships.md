# 产品实体关系

展示简历、JD、投递、面试准备之间的产品级语义关系。

```mermaid
flowchart TD
    resume["Resume<br/>简历母版"]
    jd["JD<br/>岗位描述"]
    assetContext["求职资产关联上下文<br/>Resume + JD"]
    variant["ResumeVariant<br/>定向简历"]
    application["Application<br/>投递"]
    event["ApplicationEvent<br/>进度事件"]
    prep["面试准备上下文<br/>JD + Resume + 可选 Application"]
    question["Question<br/>题目"]
    intro["SelfIntroDraft<br/>自我介绍草稿"]
    session["MockInterviewSession<br/>模拟面试"]

    resume --> assetContext
    jd --> assetContext
    assetContext -->|"派生"| variant
    assetContext -->|"创建投递"| application
    application -->|"记录"| event
    assetContext -->|"岗位与事实来源"| prep
    application -.->|"可选关联"| prep
    prep --> question
    prep --> intro
    prep --> session
```
