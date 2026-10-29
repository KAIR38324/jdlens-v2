# JDLens Public Guide Site Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将既有离线图文教程建设为有公开网址的JDLens官网与帮助中心，先部署Vercel。

**Architecture:** 独立静态站位于 `sites/public-guide`，Node内置模块生成多页HTML、搜索索引和本地静态资源。部署目录只包含公开教程、已发布下载链接及虚构截图；不依赖应用API、账号系统、业务数据库或运行中的桌面资料。通过Vercel CLI直接部署站点目录，不连接或推送私有源码仓。

**Tech Stack:** Node.js、HTML/CSS/ES modules、JSON内容、Vercel静态部署、Playwright CLI。

2026-10-29范围更新：用户取消Vercel，改用已连接的Sites托管；唯一项目id appgprj_6ae30b20ca4c81919d6645424bd815ff已建立。用户又要求充实的投递追踪与进度统计预览。增加独立 `/demo/applications/` 页面和首页入口，虚构60条记录，对应现有表格/看板/日历/统计四视图，提供漏斗、12周趋势、渠道转化、阶段停留、下一步与详情时间线；筛选和状态修改只影响当前页面演示数据。比较关键统计与实际领域函数的合成结果，保持真实能力边界。其余资料隔离与不推私有仓要求不变。

## 已确认设计

用户已确认上一条建议的“官网＋帮助中心”，并明确“做呗，先vercel”，授权本次网站公开部署；不扩大为应用新版本发布、GitHub推送或OSS配置。

视觉沿用校样台：paper #fbfaf7、ink #191c1f、accent #bc3f24、hairline #e3e0d8；衬线大标题与易读中文正文、8px间距、克制圆角、轻量悬停和减少动效支持。真实应用图标与已核合成截图为品牌资产，无第三方远程字体或跟踪脚本。

入口包含首页、快速入门、完整教程目录、逐章操作、下载、版本说明和隐私。教程含搜索/直达步骤、截图放大、手机目录和前后章节。公开alpha.2与尚未发布的MD/新版编辑器明确区分，不让用户下载旧包后寻找未发布功能。沿用既有89个图文步骤，补新版工作台说明及已核截图，AI预设演示如实标注。

## 所有权

- root独占第86树 `C:/Users/KAIR/.codex/worktrees/public-guide-site/JDLENS-V2`，分支 `codex/public-guide-site`，base61e180a。
- 只写该树 `sites/public-guide/**` 和自己的交付报告；main仅计划与运营文档。
- 不改apps/Web/API、contracts、锁、产品版本、桌面入口或用户资料。其他85树原内容不动，原3历史dirty保留。
- 采用CLI部署独立站，不使用Sites自有Cloudflare托管，因为用户指定Vercel。Vercel账号登录需用户本人完成；不索取聊天中的密码或token、不购买套餐。

## Task 1: 内容与公开资源

1. 提取离线教程15章/89步骤到 `sites/public-guide/content/chapters.json`，字段保存操作、预期结果、说明和截图。
2. 复制且仅复制已核虚构截图、图标及虚构练习文件到 `public/`；生成 `brand-spec.md` 记录来源。
3. 增补公开版/开发预览边界、新工作台、安装/连接/备份说明，下载只指向既有已发布alpha.2精确资源。

## Task 2: 网站

1. 实现 `scripts/build.mjs`、`src/site.css`、`src/site.js`，生成首页与独立章节路由。
2. 实现搜索对话框、快捷键、空结果、截图放大、移动导航及404。
3. 配置 `package.json`、`vercel.json`、`.vercelignore`，只打包该站公开内容，输出dist不进Git。

## Task 3: 验证

1. `node --check` 检查脚本，`pnpm --dir sites/public-guide run build` 生成完整站。
2. 检查全部内部链接/锚点、图片和站点输出闭集；确认不含个人内容、Key、源码映射、本机路径或工作台API资源。
3. Playwright CLI检查桌面/平板/手机、搜索、目录、步骤直达、图片放大与Esc、下载链接、404及零页面异常。实际截图检查视觉。
4. 有限独立复审本批站点及公开打包边界。只跑本站适用检查；未改工作台源码，不重复旧完整门禁与付费AI。

## Task 4: 发布与交接

1. 本地提交已核站点候选；主持接受后本地合并，更新运营记录。
2. 用户登录Vercel后，CLI从独立站点目录部署，不绑定私有GitHub仓，不改已有项目。
3. 核真实公开HTTPS网址、关键章节及资源，交付网址、适用版本和维护入口。部署失败保留日志并修复；不将本地预览冒称已上线。
