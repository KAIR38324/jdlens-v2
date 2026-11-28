# JDLens 官网与帮助中心

独立静态站，包含官网、快速入门、16 章图文教程、投递演示、搜索、下载、版本和隐私说明。构建只依赖 Node 内置模块。

```powershell
pnpm --dir sites/public-guide run build
pnpm --dir sites/public-guide run check
pnpm --dir sites/public-guide run dev
```

默认本地预览地址为 http://127.0.0.1:4178 。教程内容在 `content/chapters.json`，截图和虚构练习材料在 `public/`。品牌与图文来源见 `brand-spec.md` 和 `content/asset-provenance.json`。

在 `/demo/applications/` 可以用 60 条虚构记录体验投递表格、看板、日历和统计。基准日来自 `content/demo-seed.mjs`，四个视图共用筛选结果。状态编辑只改变当前页面内存，刷新后恢复。关闭 JavaScript 或演示数据加载失败时可查看构建时生成的统计。本站与桌面 API、业务库和 AI 服务相互独立。

用户取消Vercel后改用Sites托管。身份保存在 `.openai/hosting.json`，不得重新create_site；部署维护通过Sites技能的source helper从独立、仅含本站文件的Git外发布目录同步到专用源码仓，禁止将整个JDLENS-V2私有仓上传。公开安装包仍为alpha.2，开发预览功能须保持标记。

修改后运行 build 和 check，再验收受影响页面及手机布局。构建输出 `dist/` 和本地验收产物 `output/` 由 Git 忽略。部署来源只包含本站文件。发布后复核公开首页、投递演示、教程、静态资源及下载链接。凭据只经隐藏标准输入传给发布工具。
