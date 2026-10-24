# Import Review UX Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 导入后直接在单列母版表单完善内容，按需查看原文及待补充内容。

**Architecture:** 仅更改ReviewScreen的呈现层；现有draft、fragment decisions与CAS流程保持，原文折叠且可通过出处按钮定位。用户已明确设计方向，由root独立实现并有限复审。

**Tech Stack:** React、Next16现有客户端组件、Tailwind、Vitest、Playwright合成数据。

### Task 1：交互回归与界面

Files: apps/web/app/app/resumes/import/_components/ReviewScreen.tsx；新apps/web/app/__tests__/import-review-layout.test.tsx；现apps/web/app/__tests__/import.test.tsx。先断言原文默认收起/AI已填母版可编辑、原文展开可读且定位正确、补充内容决策和只读保持，观察红；最小改为单列/折叠原文/人类可读出处/集中补充；旧测试只调整呈现选择器不减少原断言。执行 pnpm --filter @jdlens/web exec vitest run app/__tests__/import-review-layout.test.tsx app/__tests__/import.test.tsx。

### Task 2：实际浏览器与门禁

调整apps/web/e2e/m2-import.spec.ts中的旧双列断言并增加宽/窄视口单列检查、展开原文/字段定位、唯一建档与取消不写入。使用项目已有mock production构建或独立headless普通生产服务与合成路由，不使用当前用户profile。独立检查不溢出、默认无原文占列，保留原文及出处。运行精确候选pnpm run check、一次有限独立复核；有真实问题再定向返修。

### Task 3：本地交付

主持核源码/合同边界和复审后本地merge、主线根check及关键交互；按已审helper更新同一本地测试入口并核来源、原profile/正式profile边界。只正常关闭owned测试进程；若无法正常退出先保留窗口，不强制杀用户编辑。记录验收，不CU、不付费AI、不推送/安装/OSS/发布。
