# Desktop extension and offline onboarding implementation plan

**Goal:** 用户主动采集职位后安全交给 Windows 桌面版，并得到无需域名的完整离线图文入门指南。

**Architecture:** 保留原 Web handoff，新增固定 loopback 上独立、最小能力的配对/收件通道。桌面受保护页面发起短时一次性配对码；扩展自生成专用凭据，桌面只持久化凭据哈希及扩展 origin。凭据只能投递冻结 CapturePayload，不能读取业务数据、调用 AI 或取得桌面 session。收件正文仅在本机内存保留十分钟；沿用现有第二次确认、去重及 BusinessGateway。离线静态 HTML/CSS/真实截图随 Web public 资源携带，亦可独立打开。

**Tech Stack:** Existing Electron / Node HTTP / Next.js / WXT MV3 / frozen generated validators; no cloud service or new platform dependency.

## Authorization and ownership

2026-10-21 用户要求“浏览器拓展启动开发”，并新增逐步入门指南，已选择离线图文、视频后补。此前自主计划、实现、本地提交、独立复审和本地合并授权继续适用；新一轮 push/发布仍须确认。root 独占 codex/desktop-extension-onboarding，路径 C:/Users/KAIR/.codex/worktrees/desktop-extension-onboarding/JDLENS-V2，起点 c7ea665。主仓仅写运营记录；原72树保留。无个人资料/真实Key/付费调用。

## Design choices

1. 推荐并采用：用户配对的窄 loopback 通道。无域名、无云端，保留两次确认和独立 session 防线。
2. Native Messaging：需安装注册及固定扩展标识，安装维护负担较大，暂不采用。
3. 文件导入：可作手工兜底，但无法提供直接交接体验，暂不作为主流程。

不得放行普通浏览器访问工作台；不得把正文、配对码或凭据写入URL/日志/备份；不得改 packages/contracts、API契约或形成第二业务数据库。未启动桌面时明确提示；配对可撤销。桌面重启清除未确认正文，不自动建档。尚无商店上架承诺，本地 Chrome/Edge 加载包及详细安装说明为本批交付。

## Task 1: Desktop receiver and direct negative tests

Create apps/desktop/src/extension-inbox.ts and src/__tests__/extension-inbox.test.ts. Modify gateway.ts/gateway-service.ts/desktop.ts only to wire isolated handler and a fixed profile config leaf. Add contract-client workspace dependency if required; regenerate only corresponding lock importer.

Implementation clarification: packages/contract-client/package.json adds a validation-only export; its generated producer hash updates mechanically. This avoids importing its unrelated HTTP client under desktop exactOptionalPropertyTypes. Frozen source contracts and DTOs remain unchanged.

Tests first: wrong Host/Origin, missing credential, replay, altered same captureId, expired/cancelled handoff, payload unknown fields, content-type/body bound, rate/capacity limits and revoked credential. Real HTTP tests must show extension credentials cannot reach /api or protected pages. Persist only bounded origin/hash config; malformed config fails closed. Run desktop lint/typecheck/test/test:contract/build.

## Task 2: Extension desktop destination

Modify extension options/popup/background and protocol/config code. Add desktop-client and bounded ten-minute outbox lifecycle tests. Existing permissions remain activeTab/scripting/storage/alarms, fixed loopback permission is requested only by explicit action. Desktop sends cannot register Web content scripts, open protected workbench in browser, or use general session credential. Network failure retains bounded local pending payload until retry/cancel/TTL. Preserve existing HTTPS Web flow. Build/audit both Chrome and Edge; test rejection/cold-start cleanup.

## Task 3: Desktop user interface and existing acceptance flow

Create a desktop connection panel under app/help and a small inbox notice under app layout. Add a transport adapter to the existing HandoffClient for a local authenticated receive/finalize session; reuse existing JD builder/dedup/gateway. URL contains only random handoffId plus a transport discriminator. No automatic navigation during unsaved work. Read installed Next.js 16 page/layout/public resource docs before modifying routing. Test cancellation/TTL/replay and existing Web acceptance compatibility.

## Task 4: Offline illustrated onboarding

Create apps/web/public/guide/index.html, style.css and local screenshot assets, plus guide link from Help. Cover download/install/first launch, master creation/import, non-AI custom resume, editing/PDF, optional provider setup, extension install/pair/capture/confirm, match/rewrite, applications, interview, backup/restore/migration, update/uninstall and troubleshooting. Every step specifies click/entry, expected result and recovery. Screenshots use synthetic sample data only; clearly distinguish offline functions from AI/network requirements. No external fonts/scripts/tracking, no domain, printable layout and standalone zip artifact kept ignored.

## Task 5: Review and integration

Run package gates and pnpm run check; record native exit codes. Bounded real browser extension/renderer integration with synthetic job page and negative transport mutation required; no full CU rerun. Dedicated independent reviewer must read final diff and directly verify security boundaries and guide claims; author tests alone are not PASS. Only root accepts/merges after review, reruns affected integration gates and updates INTEGRATION-STATE. Deliver local candidate and review evidence, then ask about push/publication. Existing product version and live OSS channel are unchanged in this development batch.
