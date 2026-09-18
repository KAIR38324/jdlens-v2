# RS2 Resume Studio Editor — Delivery Report

## Status

**RS2 UX R2 CANDIDATE / WAITING FOR TARGETED REVIEW AND USER VISUAL ACCEPTANCE.** This report records implementation and verification evidence only; it does not claim integration approval, merge approval, or a release decision.

- Branch: `codex/resume-studio-rs2`
- RS2 R1 baseline: `868035b5bf02e9928b10878ee2aa3c7480e79973`
- R1 code/test commit: `9532332808507bdde52b728a15ffc4481bd0bc10`
- RS2 UX R2 baseline: `179231ca32737d0cda09a4a24b557c3abdff62b2`
- R2 code/test commit: `1f3dc8f`
- Contract boundary: unchanged (`2.0.0` remains frozen)

## Delivered behaviour

- A desktop three-column Resume Studio workbench: structure/proof desk, editable content cards, and the shared RS1 real-paper preview.
- A sticky editor toolbar with editable resume name, save state, retry, command-stack undo/redo, template/paper controls, responsive panel controls, and PDF export.
- A persistent, UI-only collapsible outline; click-to-locate behaviour; layout issue routing; section show/hide with undo; section, built-in entry, and custom-entry reordering through drag, keyboard, and menus using the same domain commands.
- Collapsible cards remain UI-only and are distinct from undoable hidden sections. Add/delete actions retain command-stack undo semantics.
- Real save/CAS/conflict/retry behaviour remains owned by the pre-existing `EditorClient`; the new workbench receives those live actions rather than a mock state layer.
- Tablet drawer and edit/preview switching, plus a mobile quick-preview mode without page-level horizontal overflow.
- Preview failure boundary, actual/fit/manual zoom, page navigation, density controls, and preview issue status. The RS2 workbench opts into zoom-independent measurement so visual scale cannot alter its real pagination; other existing previews retain their established measurement baseline.

## R1 targeted rework

- **A01 drawer mask:** the tablet/mobile drawer now owns a full-viewport layer. When closed, that layer is `visibility: hidden` and `opacity: 0`; its single scrim therefore is not rendered outside an off-canvas sidebar. The outline itself retains its slide transition while opened.
- **A02 custom entry drag:** card and drag-handle sources now use the same custom-entry MIME payload carrying stable `itemId`. Drops resolve that ID only within the current custom section and reject missing, foreign, and stale IDs. Bounds guards reject invalid section/custom indexes; nested custom drag events do not bubble into section sorting.

## Verification evidence

| Gate | Result |
| --- | --- |
| `pnpm --filter @jdlens/web run typecheck` | Pass |
| `pnpm --filter @jdlens/web run lint` | Pass |
| `pnpm --filter @jdlens/web run test` | Pass — 38 files, 422 tests |
| `pnpm --filter @jdlens/contracts run check` | Pass — frozen-contract lint, schema validation, and breaking-change check |
| `TURBO_FORCE=true pnpm run check` | Pass — final repository gate, 0 cached tasks |
| `pnpm --filter @jdlens/web run build:e2e` | Pass |
| Playwright: `rs1-paper rs2-editor visual-a11y` | Pass — 25 tests |
| `git diff --check` | Pass |

R1's direct Chromium evidence measures the exact negative cases from the review: at both 1024×900 and 390×844, close → 350 ms leaves the drawer layer `visibility: hidden` / `opacity: 0`; edit/preview switching and reopen/close leave it in that state, while opening creates exactly one scrim and its close control remains keyboard-focusable. The custom-entry test creates 甲、乙、丙 and verifies card drag, handle drag, and keyboard Alt+Home each yield 丙、甲、乙; invalid payloads leave the list unchanged, nested drops leave the section order unchanged, and undo/redo plus reload retain the final order. Existing built-in-entry and section sorting are exercised in the same spec.

## Screenshot evidence

- `apps/web/test-results/rs2-editor-*/rs2-desktop-workbench.png`
- `apps/web/test-results/rs2-editor-*/rs2-tablet-preview.png`
- `apps/web/test-results/rs2-editor-*/rs2-mobile-preview.png`

The Playwright result artifacts are local verification evidence and are not delivery source files.

## R2 UX rework

- Section drag begins only from the explicit outline handle. The source enters a lifted state while a title-bearing ghost card follows the drag position.
- The target renders a labelled indigo before/after insertion slot. Drag-over changes no draft data. A successful drop uses the existing `createReorderCommand`, gives the moved section a 220 ms settle treatment, and announces `已调整栏目顺序（本地草稿）` without conflating it with the existing save-state indicator.
- Same-place, outside, Escape, and invalid-source drops clear the transient state without changing order, undo history, or save state. The drop handler also blocks the browser default action for invalid payloads.
- Handle keyboard movement and existing action-menu movement use the same command path and local-draft feedback. The polite live region is updated only on a completed move or cancellation, never on drag-over.
- In reduced-motion mode, the confirmation has no animation and the lift has no transform; the insertion marker and confirmation wording remain available.

## R2 verification evidence

| Gate | Result |
| --- | --- |
| `pnpm --filter @jdlens/web run lint` / `typecheck` / `test` / `build` | Completed successfully — web unit suite: 38 files, 422 tests |
| `pnpm run contracts:check` | Completed successfully — frozen 2.0.0 lint, validation, and breaking-change checks |
| `TURBO_FORCE=true pnpm run check` | Completed successfully — final repository gate, zero cached tasks |
| `pnpm --filter @jdlens/web run build:e2e` | Completed successfully |
| Chromium: `rs1-paper.spec.ts rs2-editor.spec.ts visual-a11y.spec.ts` | Completed successfully — 27 tests |
| `git diff --check` | Completed successfully |

The R2 direct Chromium scenario creates a project entry, drags **项目经历** before **工作经历** at 1440×900, asserts the ghost, the before-slot geometry, the 220 ms settle class, explicit local-draft feedback, `保存中` then `已保存`, preview order, reload durability, keyboard/menu equivalence, undo/redo, and Escape/invalid-drop invariants. At 1024×900 it also verifies that drawer sorting preserves the R1 close-without-mask behavior. At 390×844 it verifies keyboard/menu alternatives, no horizontal overflow, a visible insertion marker, and no transform/animation in reduced-motion mode.

Port 3100 was already serving the read-only review worktree, so R2 ran its own production E2E build at loopback port 3102 and did not alter the review process. The fixture mock remained the existing loopback source.

### R2 screenshots

- `apps/web/test-results/rs2-editor-RS2-简历编辑工作台-lef-e4628-n-and-durable-section-order-chromium/outline-drag-start.png`
- `apps/web/test-results/rs2-editor-RS2-简历编辑工作台-lef-e4628-n-and-durable-section-order-chromium/outline-drag-target.png`
- `apps/web/test-results/rs2-editor-RS2-简历编辑工作台-lef-e4628-n-and-durable-section-order-chromium/outline-drop-feedback.png`
- `apps/web/test-results/rs2-editor-RS2-简历编辑工作台-lef-e4628-n-and-durable-section-order-chromium/outline-saved.png`

These local test artifacts are not committed.

## Change boundary

Relative to the R1 baseline `868035b`, source changes are contained in `apps/web/**`, with this delivery report under `docs/prd-v2/`. No API, frozen contract, shared domain rule, local-data persistence schema, extension, root manifest, or lockfile was changed.

For R2 specifically, relative to `179231c`, source changes are the outline component, web styling, and RS2 browser coverage only; this report is the sole documentation change.
