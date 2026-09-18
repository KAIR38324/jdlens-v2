# RS2 Resume Studio Editor — Delivery Report

## Status

**RS2 R1 CANDIDATE / WAITING FOR TARGETED REVIEW.** This report records implementation and verification evidence only; it does not claim integration `PASS`, merge approval, or a release decision.

- Branch: `codex/resume-studio-rs2`
- RS2 R1 baseline: `868035b5bf02e9928b10878ee2aa3c7480e79973`
- R1 code/test commit: `9532332808507bdde52b728a15ffc4481bd0bc10`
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

## Change boundary

Relative to the R1 baseline `868035b`, source changes are contained in `apps/web/**`, with this delivery report under `docs/prd-v2/`. No API, frozen contract, shared domain rule, local-data persistence schema, extension, root manifest, or lockfile was changed.
