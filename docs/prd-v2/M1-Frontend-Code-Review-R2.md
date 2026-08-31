---
phase: M1-frontend-integration-rework-r2
reviewed: 2026-08-31T06:58:41Z
depth: deep
files_reviewed: 17
files_reviewed_list:
  - apps/web/app/__tests__/assist-boundary.test.ts
  - apps/web/app/__tests__/wizard.test.tsx
  - apps/web/app/app/data/_components/BackupPanel.tsx
  - apps/web/app/app/data/_lib/backup-worker-client.ts
  - apps/web/app/app/data/_lib/backup.worker.ts
  - apps/web/app/app/resumes/new/_components/AiAssistPanel.tsx
  - apps/web/app/app/resumes/new/_components/WizardClient.tsx
  - apps/web/app/app/resumes/new/_lib/assist.ts
  - apps/web/e2e/m1-flow.spec.ts
  - apps/web/e2e/visual-a11y.spec.ts
  - packages/local-data/src/__tests__/backup-archive.test.ts
  - packages/local-data/src/__tests__/backup-rollback.test.ts
  - packages/local-data/src/backup-archive.ts
  - packages/local-data/src/backup.ts
  - packages/local-data/src/gateways/business.ts
  - packages/local-data/src/index.ts
  - packages/local-data/src/types.ts
findings:
  critical: 4
  warning: 3
  info: 2
  total: 9
status: issues_found
---

# Frontend M1 Integration Rework R2: Code Review Report

**Reviewed:** 2026-08-31T06:58:41Z  
**Depth:** deep  
**Candidate:** `codex/frontend-m1@fc4ea192ca2fa725907f17c1ea6a086a6863a043`  
**Diff base:** `0990b4f`  
**Files Reviewed:** 17  
**Status:** issues_found

## Summary

The explicit per-run `taskId` ownership fix (B-03), Dexie restore transaction boundary (B-05), and ignored ordinary screenshot output (Q-01) are implemented correctly in the reviewed call chains. The focused suites also pass: web 22/22 and local-data 13/13.

The candidate is not mergeable yet. B-04's pre-inflate ZIP budgets can be bypassed because the alleged central-directory pass actually trusts local headers; a 2 MiB entry was accepted under a 1 KiB budget. B-02 still exposes adoption for a contract-valid E1/E2 candidate whose sole `EvidenceRef` carries neither a usable quote nor a non-empty range. B-01 still silently loses draft changes between tabs. The backup UI can additionally display inspection A while replace-restoring file B when two selections overlap.

| Review item | Verdict | Evidence |
| --- | --- | --- |
| B-01 immediate/lifecycle draft persistence | **PARTIAL / BLOCKED** | The debounce is gone and normal reload tests pass, but task-state writes remain unconditional full-snapshot puts with no cross-tab CAS or conflict path (CR-04). |
| B-02 E1/E2/E3/unknown adoption boundary | **PARTIAL / BLOCKED** | E3/unknown are blocked, but a legal null/zero evidence object satisfies `evidenceRefs.length > 0` (CR-02). |
| B-03 task ownership | **PASS** | `runFieldAssist` returns its own task ID and the panel commits only that ID. |
| B-04 ZIP budgets and Worker path | **BLOCKED** | Header-understatement bypass (CR-01), pre-budget whole-file allocation (WR-01), and schema-invalid fallback behavior (WR-02). |
| B-05 atomic rollback | **PASS** | Entities, search documents, task states, meta marker and success broadcast are under the intended commit/abort boundary. |
| Q-01 screenshot cleanliness | **PASS** | Ordinary output resolves under ignored `apps/web/test-results/visual`; tracked evidence needs explicit `RECORD_EVIDENCE=1`. |

## Critical Issues

### CR-01: ZIP budgets trust attacker-controlled local headers instead of the central directory

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup-archive.ts:67-81,100-141`  
**Issue:** `readCentralDirectory()` uses fflate's streaming `Unzip`. That API discovers local file headers; it does not walk the end-of-central-directory records. The code then budgets `file.size`/`file.originalSize` from those local headers, but `unzipSync()` subsequently reads sizes from the real central directory. A ZIP can therefore understate its local uncompressed size, pass every preflight budget, and still cause the full central-directory size to be allocated and inflated.

**Reproduction:** Create a ZIP whose central directory declares a 2,097,152-byte `manifest.json`, then change only local-header bytes 22..25 (uncompressed size) to `1`. The review probe observed:

```json
{"entries":[{"name":"manifest.json","compressed":2061,"original":1}],"inflated":2097152,"archive":2185}
```

With `maxEntryBytes=1024` and `maxTotalUncompressedBytes=1024`, `readBackupArchive()` returned the 2 MiB output rather than throwing. The same construction works at larger sizes and defeats the intended zip-bomb boundary before manifest validation.

**Fix:** Parse EOCD/ZIP64 central-directory records for the authoritative entry count, compressed size, uncompressed size, compression method and local offset. Reject any local/central mismatch. Inflate through an entry filter or streaming decoder that enforces the same declared and observed byte counters, rather than calling unconstrained `unzipSync()` after a different parser pass. Add mutations for understated local compressed size, understated local uncompressed size, hidden local entries, data descriptors and ZIP64.

### CR-02: Contract-valid empty evidence makes E1/E2 candidates adoptable

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/assist.ts:80-102`  
**Issue:** `candidateAdoptability()` treats any non-empty `evidenceRefs` array as evidence. The frozen `EvidenceRef` contract permits `quote: null`, an empty quote, `range: null`, and a zero-length range because it only requires the property to exist. `AssistCandidate` also drops `range` and `itemId` from its view type, so the frontend cannot distinguish a useful reference from an empty shell. A legal API-02 response such as the following exposes both **采用** and **编辑后采用**:

```json
{
  "evidenceLevel": "E2",
  "evidenceRefs": [{
    "entityType": "resume",
    "entityId": "22222222-2222-4222-8222-222222222222",
    "itemId": null,
    "fieldPath": "/basics/summary",
    "quote": null,
    "range": null
  }]
}
```

This reopens the exact B-02 fact-write boundary even though the new E3/unknown tests stay green.

**Fix:** Preserve the full generated `EvidenceRef` type. Before adoption, require at least one reference that resolves to this request's factual context and has either a non-empty quote contained in that source or a code-point range with `end > start` whose slice is non-empty. Treat null, empty, zero-length, wrong entity/item/path and out-of-range references as absent. Add unit and intercepted-SSE tests for all of those legal-but-unusable shapes.

### CR-03: Overlapping file selections can inspect A but replace-restore B

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_components/BackupPanel.tsx:113-135,147-163,236-245`  
**Issue:** Each `onFileChosen()` invocation independently updates `fileBytes`/`fileName` before awaiting Worker inspection, then later updates the single `inspection` state. The input remains enabled while inspection is running. If large valid file A starts first and small valid file B completes first, state can end as `fileBytes=B`, `fileName=B`, but `inspection=A` when A's slower result arrives last. The UI then presents A's manifest/count/conflict report while `doRestore()` re-inspects and restores B. In replace mode this can delete the current database and install a different backup than the inspection report the user approved.

**Fix:** Give every selection a monotonically increasing generation/token and ignore stale completions. Prefer one immutable state object `{ selectionId, name, bytes, digest, inspection }`; only enable confirmation when all fields share the current ID/digest. Disable or explicitly cancel selection during inspection/restore, and re-check the approved digest immediately before restore. Add a component test with delayed A and fast B plus a replace confirmation assertion.

### CR-04: Wizard drafts still use cross-tab last-write-wins snapshots

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_components/WizardClient.tsx:121-178`  
**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/gateways/business.ts:360-366`  
**Issue:** The new queue serializes writes only inside one component instance. `saveTaskState()` remains an unconditional Dexie `put`, and wizard draft saves replace the entire payload. There is no revision/CAS, Web Lock, ownership token, or task-state broadcast. Two tabs resuming the same `taskId` can therefore edit independent fields and silently overwrite each other's full snapshot; whichever async write commits last wins. This is a data-loss case explicitly left in B-01's original acceptance requirement (multi-tab semantics), and none of the new tests opens two pages on the same draft.

**Reproduction:** Save draft D, resume D in tabs A and B, change `masterResumeName` in A, then change `content.basics.fullName` from B's stale snapshot. Reopening D retains B's name field snapshot and discards A's newer master-resume name without a conflict warning.

**Fix:** Add a task-state revision/expected-updatedAt CAS transaction or an exclusive per-draft Web Lock plus stale-snapshot check. On conflict, retain both snapshots and require an explicit resolution; do not silently overwrite. Broadcast task-state revisions so the other tab becomes read-only or reloads. Add a real two-page Playwright case and a gateway CAS test.

## Warnings

### WR-01: Compressed-size budget is applied only after the entire file is allocated

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_components/BackupPanel.tsx:35-45,113-124`  
**Issue:** `file.arrayBuffer()`/`FileReader.readAsArrayBuffer()` loads an arbitrarily large selected file into main-thread memory before `maxCompressedBytes` is checked in the Worker. The subsequent `postMessage` also clones the buffer because it is not transferred. A multi-gigabyte input can crash or severely pressure the tab without ever reaching the advertised 64 MiB compressed-size refusal.

**Fix:** Reject `file.size > DEFAULT_BACKUP_BUDGETS.maxCompressedBytes` before reading. Transfer the inspection buffer (or stream bounded chunks) and retain a separately owned bounded copy only if restore needs it.

### WR-02: Schema-invalid manifests continue into typed dereferences and repeat on the main thread

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup.ts:183-227,270-285`  
**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_lib/backup-worker-client.ts:73-87`  
**Issue:** Parsed JSON is cast directly to `BackupPackage`. Even when frozen-schema validation fails, code continues through `manifest.counts`, `manifest.entities` and `verifyBackupPackage()` (which spreads fields such as `exclusions`). Inputs such as JSON `null` or `{}` throw instead of returning a structured invalid inspection. The Worker client catches that error and immediately runs the same parser again on the UI thread, so an invalid package can cause duplicate work and downgrade to the generic “读取文件失败” path.

**Fix:** Keep parsed data as `unknown`; if `BackupPackage` validation fails, return its bounded issues immediately and never run conflict planning. Fall back only for Worker construction/transport failure, not for a deterministic application-level inspection rejection.

### WR-03: Task persistence failures can escape the documented AI error boundary

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/assist.ts:159-190,203-260`  
**Issue:** The initial created/queued/running `persistTask()` calls happen before the `try`. A quota or IndexedDB error therefore rejects `runFieldAssist()` despite its contract saying errors never escape. A failure while persisting `reviewable` is worse: `finish()` has already transitioned the in-memory task to `reviewable`; the catch then tries to transition that state to `failed`, which may itself be illegal and mask the original storage error. The panel invokes `run()` with `void`, so the user can be left without a stable error state.

**Fix:** Put the complete lifecycle, including initial persistence and terminal persistence, behind one error boundary. Separate provider failure from local-state persistence failure, preserve the last legal state, and always return/render an explicit non-retryable local-storage error. Add injected save failures at created, running, reviewable and commit stages.

## Info

### IN-01: The “full restoreBackupZip” rollback test bypasses the public wrapper

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/__tests__/backup-rollback.test.ts:196-224`  
**Issue:** The test title claims a full `restoreBackupZip` failure, but it calls `inspectBackupZip()` and then `gateway.restoreEntities()` directly. The gateway rollback is genuinely tested, but the public restore delegate, conflict decision handoff and error propagation are not covered by that case.

**Fix:** Add a gateway double whose `restoreEntities` rejects after inspection, invoke `restoreBackupZip()`, and assert the rejection plus unchanged observable state.

### IN-02: Worker heartbeat fixture generation is nondeterministic

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/e2e/m1-flow.spec.ts:469-480`  
**Issue:** `Math.random()` controls the generated archive's compressed size and inspection cost. That makes a timing-sensitive heartbeat test vary between runs and weakens the claim that repeated gates are deterministic.

**Fix:** Use a seeded PRNG or deterministic varied corpus and assert the resulting archive's compressed/uncompressed sizes and ratio before uploading it.

---

## Verification Performed

- Candidate branch/HEAD matched `codex/frontend-m1@fc4ea192ca2fa725907f17c1ea6a086a6863a043`; candidate worktree was clean before and after review.
- Changed scope matched the supplied 17 source/test files plus the delivery report; no candidate source was modified.
- `pnpm --filter @jdlens/web exec vitest run app/__tests__/assist-boundary.test.ts app/__tests__/wizard.test.tsx`: **22/22 passed**.
- `pnpm --filter @jdlens/local-data exec vitest run src/__tests__/backup-archive.test.ts src/__tests__/backup-rollback.test.ts`: **13/13 passed**.
- Independently mutated ZIP local-header metadata and observed the CR-01 budget bypass; this is not covered by the passing archive tests.
- Verified `.gitignore` matches `apps/web/test-results/visual/**`; Q-01 ordinary screenshots do not touch tracked evidence.

_Reviewed: 2026-08-31T06:58:41Z_  
_Reviewer: Codex (gsd-code-reviewer)_  
_Depth: deep_
