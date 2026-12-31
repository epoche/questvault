# Security, Cloud Sync, Persistence & Economy Guardrails

Load this reference when modifying `src/core/repository.ts`, `stateMerge.ts`, `cloudSync*.ts`, `weeklyReport*.ts`, `economy*.ts`, `externalCourses*.ts`, `AppErrorBoundary.tsx`, `types.ts` (`PlayerState`), or IndexedDB stores (`voiceMemoStore.ts`, `handwritingMemoStore.ts`).

---

## 1. Local Secret Scrubbing & Offline Resilience

- **All-Path Secret Scrubbing** (guarded by `tests/engineeringGuard.test.ts`):
  - Strip `parentPinHash`, `parentRecoveryHash`, `weeklyReportEmailConfig.webhookUrl`, and `webhookSecret` from **EVERY** export path: `repository.ts` JSON/QV1 exports **AND** `AppErrorBoundary.tsx` emergency raw backup export (`scrubLocalSecretsFromRawJson`, including corrupt/truncated JSON regex fallback).
  - Always preserve local device secrets across restore, rollback, and merge via `mergePreservedLocalSecurity`; ignore foreign secrets in imported payloads.
- **Offline Storage Safety**:
  - Wrap every `localStorage`, IndexedDB, Web Audio, Web Speech, and Clipboard call in `try/catch`; surface a dismissible error banner when `localStorage` persistence fails.
  - Protect corrupt `localStorage` JSON from silent overwrite; prefer rollback auto-recovery and call `resetCloudSyncBaselineAfterRecovery(...)` after rollback/restore/safe-reset so stale cloud sync revisions never clobber recovered local state.
  - Protect destructive overwrites (JSON / QV1 restore) with a diff preview + second confirmation.

---

## 2. Family Private Cloud Sync Security (ADR-0009)

- **Strict Credential Isolation**: Store cloud sync endpoint URL, optional Sheet URL, 32-char random `secret`, device role (`child-primary` vs `parent-remote`), `lastSyncedRev`, and PN-Counter deltas strictly in device-local `questvault.cloudSync.v1` (`CLOUD_SYNC_STORAGE_KEY` in `src/core/cloudSyncConfig.ts`) — **NEVER** inside `PlayerState`, portable backups, or crash rescues.
- **Endpoint & Sheet Domain Locks**:
  - Sync endpoint URL MUST be strictly locked to `https://script.google.com/macros/s/.../exec` (or Workspace `https://script.google.com/a/macros/<domain>/s/.../exec`).
  - Optional Sheet link MUST be locked to `https://docs.google.com/spreadsheets/d/...`.
  - Reject arbitrary external HTTPS origins in both Settings UI and `#qv-pair=` QR pairing decoder.
- **Conflict-Safe GAS Protocol & Minimal Scopes**:
  - Enforce `LockService` + mandatory `baseRev` optimistic concurrency (**NEVER** allow a `force` overwrite bypass!) + `mutationId` idempotency (on idempotent retry after conflict-merge timeout, restore committed remote `stateJson`).
  - Store N-1 automatic backup (`questvault-family-sync.prev.json`) in Drive.
  - Omit `SpreadsheetApp` and `MailApp` code from generated Apps Script when those add-on toggles are off (minimal Google OAuth scopes).
  - Mask the 32-char `secret` input by default in `ParentCloudSyncPanel` with an explicit reveal toggle.
  - Strip `#qv-pair=...` URL hash fragments immediately from browser history on load and confirm pairing through an accessible modal (`CloudSyncPairModal`).
  - Use Fast-Forward pulls for unmodified devices and PN-Counter token/starDust deltas + `trustIncomingVaultAndRoom` on concurrent offline conflicts (prevents token refund inflation and deleted favorite/preset resurrection).

---

## 3. Hardened Weekly Report Apps Script (`weeklyReport.ts`)

- Normalize `ALLOWED_TO` once in `buildHardenedAppsScriptTemplate`.
- Strictly **reject** non-empty `data.recipients` with zero allowlist intersection (never silently misdeliver).
- Verify 24-char `SECRET_TOKEN`, strip `\r`/`\n` in `subject`, enforce exact `'[QuestVault 週報] '` prefix and `MAX_PER_DAY = 5`, and execute generated `doPost` in a Vitest sandbox harness.

---

## 4. `PlayerState` Dual-Point Sync & Write-Read Loop

- **Mandatory Dual-Point Sync** (enforced across all 116+ keys by `tests/engineeringGuard.test.ts`):
  - Every new field on `PlayerState` MUST be optional (`?`).
  - Whitelist-sanitize AND deep-clone every new field in **BOTH** `src/core/repository.ts` (`sanitizePlayerState`) **AND** `src/core/stateMerge.ts` (`mergePlayerStates`), keeping 100% compatibility with v1/v2 JSON backups and QV1 sync codes.
  - Merge any once-per-day / once-per-week claim dates or cooldown maps monotonically (newest date / union) so older devices cannot farm double rewards.
  - Explicitly serialize optional boolean toggles inside saved presets/snapshots via `Boolean(...)` (e.g., daylight preset `cozyLights: false`).
  - Never mutate arrays/state in place (always clone before `.sort()`).
- **Write-Read Loop Completeness (Anti-Half-Baked Feature)**:
  - Whenever persisting a new field or IndexedDB media asset (`voiceMemoStore.ts`, `handwritingMemoStore.ts`, `corruptRawBackup`, `parentRecoveryHash`), deliver its UI read/playback/export surface and tests in the same change — never persist write-only data.

---

## 5. Economy Anti-Farming & Zero-Pollution Exempt Marks

- Guard all answer buttons, reward claims, pack reveals, and critter care actions with synchronous ref locks (`answeringRef` / `completedRef` / `careLockRef`).
- Preserve daily/weekly caps (`arcadeDailyTokens`, `spellingDiagnosticDailyTokens`, `spellingExamDailyBonusDateKey`, `spellingExamMilestoneClaimedDates`, `belowGradeDailyTokens`, `mathReplayDailyTokens`, `externalDailyTokens`, `weeklyExamHistory` once-weekly reward cap).
- **Zero-Pollution `priorCompleted` / `skipped` OneStudy+ Lessons**:
  - Never write fake `completedAt` timestamps (zero pollution in `dailyLedger.ts`, 8-week recent pace, weekly report `watchedThisWeek`, or daily digest).
  - Require **`realDoneTodayCount > 0`** before unlocking Daily Mission Chest (`canClaimChest`) so exempt-only days cannot farm free chests.
  - Batch marking must never overwrite genuine child check-ins (`completedAt`) or explicitly `skipped` lessons.
- Verify Soft Pity (10/15 Epic+) & independent Legendary+ Pity (35) reachability and economy invariants whenever touching `economyPacks.ts`.
