---
status: accepted
---

# Optional Family Private Cloud Sync via User-Owned Google Apps Script & Drive

We extend ADR-0003's local-only, zero-login architecture with an **optional, user-owned Family Private Cloud Sync** powered by a single personal Google Apps Script Web App deployed in the parent's own Google account, storing `PlayerState` snapshots in a private Google Drive folder (`QuestVault Family Sync/questvault-family-sync.json` + automatic N-1 backup `questvault-family-sync.prev.json`).

## Context

Families typically let their child play QuestVault on one fixed computer or iPad while parents want to check daily progress, review OneStudy+ lessons, or edit weekly schedules from their own phone or another computer without manually copying QV1 sync codes every day.

## Decision

- **Offline-First remains primary**: `localStorage` (`questvault.player.v1`) stays the immediate authoritative runtime store so gameplay has zero network latency and works 100% offline.
- **Strictly isolated local credentials & domain lock**: Sync endpoint URL (strictly locked to `https://script.google.com/macros/s/.../exec` or Workspace `/a/macros/<domain>/s/.../exec`), optional Sheet URL (locked to `https://docs.google.com/spreadsheets/d/...`), 32-char random `secret` (masked by default in Settings UI with an explicit reveal toggle), device role (`child-primary` vs `parent-remote`), `lastSyncedRev`, and PN-Counter deltas live in a separate device-local key (`questvault.cloudSync.v1`), never inside `PlayerState` or portable backups/crash rescues.
- **Conflict-safe bidirectional protocol**: Unmodified devices perform clean Fast-Forward pulls (eliminating token refund inflation from `Math.max`); true concurrent offline edits resolve strictly via optimistic concurrency (`LockService` + mandatory `baseRev` check with zero `force` bypass + `mutationId` idempotency) and `mergePlayerStates` with exact PN-Counter token/starDust deltas and `trustIncomingVaultAndRoom`.
- **Unified automation**: The same user-owned Apps Script optionally updates a private daily Google Sheet (`QuestVault 每日學習紀錄`), runs a server-side nightly email digest (`setupDailyEmailTrigger` / `sendNightlyDailyDigest`), and stays backward-compatible with `WeeklyReportModal` direct email sends.
- **Zero-server QR pairing**: Secondary devices pair via a `#qv-pair=...` URL hash fragment (never transmitted to static hosts and rejecting non-`script.google.com` URLs), immediately stripped from browser history on load and confirmed via an accessible modal.

## Considered Options

- **Firebase Firestore / Supabase + Auth**: Real-time sync and cloud media storage, but introduces third-party cloud project upkeep, child-device login sessions, and bundle SDK overhead.
- **GitHub Private Repo API**: Fast with Git history, but requires renewing fine-grained PATs yearly and lacks built-in nightly email digest & Google Sheets logging.
- **One-way daily email only**: Solves passive visibility, but does not let parents view the full interactive 6-tab Parent View or push schedule/course updates back to the child's device.

## Consequences

- Zero hosting costs (`$0`), zero new npm dependencies, and 100% data ownership in the family's private Google Drive.
- Large IndexedDB media blobs (OneStudy+ voice memos and Chinese handwriting canvases) remain device-local for now; text/score/timestamp metadata syncs across all devices with clear UI notices when audio/images live on the original device.
