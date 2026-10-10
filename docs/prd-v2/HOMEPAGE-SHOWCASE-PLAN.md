# 首页入口与简历展示改进

用户于2026-10-10澄清：实际问题是首页入口和存在感弱、首页简历展示信息量少。本事项是新的有限前端改进；原全项目QA与UX专项保持COMPLETE。

## 分工与范围

- 起点main `5902e14f5826fc306ab02003505f60b1bc8db7c1`。
- `/root/ux_polish_author` 独占 `C:/Users/KAIR/.codex/worktrees/homepage-showcase/JDLENS-V2`、`codex/homepage-showcase`，负责新首页候选；旧ux-polish树只读。
- root独占 `C:/Users/KAIR/.codex/worktrees/homepage-review/JDLENS-V2`、`codex/review-homepage-showcase`，负责独立审查、真实浏览器与视觉裁决；固定3100/4010串行所有权。
- 允许：`apps/web/app/page.tsx`、首页专用样式/展示组件、`apps/web/app/_lib/sample-resume.ts`、`apps/web/app/app/layout.tsx`中首页入口、`scripts/start-local-trial.ps1`中两处打开URL与相关提示、自有HOMEPAGE-SHOWCASE-DELIVERY.md。
- 禁止：API、packages、contracts、锁与配置、模板/分页/渲染/PDF引擎、持久化/AI/业务逻辑、旧测试/预算/预期失败、main和主持文档、他人工作树。
- 追加直接文案回归收口：允许作者只修privacy/page.tsx三条原则中“AI直连/不做中间转发”一句，与该页既有临时透传矩阵和真实API一致；不改其他隐私页内容或范围。

## 可见交付

1. 启动脚本健康就绪后打开 `/`；工作台桌面和手机都有明确可找到的首页入口，六项业务主导航保留，未保存离开确认不被绕过。
2. 首屏并列清楚的产品价值、立即开始和完整真实渲染的简历样例。保持纸、墨、朱砂方向；避免空白样纸、裁切正文、微小不可读文字与装饰性动效。
3. 仅首页虚构样例增加职业摘要、两段工作、项目、教育和技能等完整信息；明确标注示例，不写入用户数据库，不暗示真实用户成绩。
4. 页面解释十五模板、母版/岗位定制、匹配/投递/面试闭环、本地保存与AI按请求临时处理、BYO Key、自托管和FAQ，信息具体且符合已实现事实。保留立即开始、查看开源部署、真实产品预览、四步闭环、隐私等可访问语义。
5. 无API、禁用JS时首页内容仍可读；返回用户ContinuePanel保持主动点击续作；无营销弹窗、虚构客户/成绩/招聘保证。

## 验证与停止

作者先读完整AGENTS/PRD/Frontend TRD/冻结报告和已批准设计规范；改Next布局/导航前读安装的Next16对应文档。安装冻结依赖；Web lint/typecheck/test/build和边界证明；原子提交、clean后停止，不自裁PASS、不merge/push、不占浏览器端口。

root审全部diff和事实/禁区，真实观察旧版与候选390/1280/1440三视口，原Landing axe/JS-off/键盘及工作台导航/未保存确认/编辑预览PDF直接回归。串行contracts check及强制根check；独立通过后本地合入，main重放受影响浏览器/强制门禁，清除E2E标志后正常生产构建。保持旧失败证据，不弱化断言。完成后停止本事项，不重启旧深审，不push/部署/发布。

状态：COMPLETE / 2026-10-10。本地合入69a03b0，root最终候选与main串行契约/完整0cache门禁均通过，主线同33浏览器全部普通PASS（72.596s，0unexpected/skip/flaky/errors）；三视口视觉及新增阴性通过，最后正常build exit0 / 19/19页，无4010测试API产物。作者/review/main clean，停止本事项；长期launcher改后运行NOT RUN，不声称已启动，不push/部署/发布。完整证据与边界见HOMEPAGE-SHOWCASE-INTEGRATION-REVIEW.md。
