# QuestVault Domain Glossary (GLOSSARY.md)

QuestVault is a zero-login, offline-capable multi-subject learning web application built around a shared Token, Mystery Pack (48 themed packs / 390 Collectibles), Vault, Critter Room, and 5-Arcade reward economy spanning **Grade 2 through Grade 5** (`DifficultyTier = 1 | 2 | 3 | 4`).

## Platform & Subjects

**Subject**:
A top-level learning track (`english`, `math`, `chinese`) with its own calibrated Grade level (`subjectTiers`), Quest Sets, specialized skill labs, and shared Token/Vault progression.
_Avoid_: Course, app

**Difficulty Tier / Grade Level**:
Underlying `DifficultyTier = 1 | 2 | 3 | 4` presented to players and parents as **Grade 2 (小二)**, **Grade 3 (小三)**, **Grade 4 (小四)**, and **Grade 5 (小五)** so each subject calibrates independently without save-format migration risk.

**Quest Set**:
A subject-tagged playable unit that powers a Run (Word Set in English/Chinese, Dynamic Math Unit in Math, or specialized lab set).
_Avoid_: Deck, pack (reserve "Pack" for Mystery Packs)

**Explore Lab (自然與社會探索館)**:
Taiwan 108-curriculum Science (16 units / 96 questions) and Taiwan Social Studies & History/Geography (16 units / 96 questions) arena with interactive anti-spoiler SVGs, feeding into `wordMastery`, Mistake Clinic, daily Chinese streaks, and Parent Weak-Spot Radar.

**Logic & Spatial Lab (邏輯與空間實驗室)**:
8 dynamic visual reasoning and 3D spatial modules (`rotation-mirror`, `iso-cubes`, `cube-nets`, `paper-fold`, `balance-algebra`, `pattern-matrix`, `grid-detective`, `code-blocks`) supporting direct `moduleId` deep-linking from Weekly Focus Auto-Pilot.

## Player, Progression & Sync

**Player**:
The child using QuestVault locally on a device, stored under `localStorage` key `questvault.player.v1` with optional v1/v2 JSON backup export/import, automatic pre-restore rollback snapshots, and compact `QV1` cross-device sync codes.
_Avoid_: User, account

**Token**:
Cross-subject currency earned from Quest Runs, Spelling Bee & Level Tests, Reading & Chapter Series, Labs, Daily Tri-Subject Chests, 7-Day Adventure Map milestones, 44 Achievements, Critter Room care, and 5 Arcades (all protected by daily anti-farm caps and synchronous re-entry locks), spent in the Pack Market.
_Avoid_: Coin, credit

**Star Dust (星塵)**:
Secondary crafting currency earned by melting duplicate Collectibles (scaled proportionally on 20-Token Mini Packs), claiming full-pack completion rewards, or reaching Lv.5 Soulmate Friendship (`+15 Star Dust`), spent on Star Dust Wishes to unlock any unowned Collectible directly.

**Placement Quest**:
Short adaptive warm-up Run per subject (English, Math, Chinese) unified on `PlacementShell` that calibrates the starting Grade level and awards a one-time starter Token bonus.

**Word Mastery & SRS**:
Per-item mastery record (`seen`, `correctFirstTry`, `missed`, `srsLevel`, `nextReviewAt`) following a `1 → 3 → 7 → 21`-day spaced repetition schedule powering SRS Review banners, Mistake Clinic (`🩺`), and 36% Arcade tricky-word injection.

**Spelling Bee Arena (450 Words)**:
Dedicated 90-set / 450-word Scripps-style spelling studio (`One Bee` / `Two Bee` / `Three Bee`, 10 etymology origin guides, Taiwan Traditional Chinese meanings + `zh-TW` TTS) featuring a 4-state mastery loop (`verified`, `need-review`, `self-known`, `unseen`), Full-Level Sweep & Quick Check (`SpellingDiagnosticView`), Study List Quick Triage, 90-second Spell-Off, and Weekly List Import.

## Gameplay, Arcades & Collection

**Mastery Queue**:
Anti-brute-force answer queue (`useMasteryQueue`) where a missed question pauses to teach the meaning, awards zero Tokens, and re-queues at the tail until answered cleanly.

**Arcade Hall (5 Games)**:
Five fast Blooket-style cross-subject games sharing a `150` Token daily Arcade pool (`Blitz` sub-cap `120`), in-session question deduplication, SRS tricky-word injection, Chinese `englishPeek` anti-spoiler toggle, and closed-loop `wordMastery` + `runHistory` recording:
1. **Endless Blitz** (60s combo sprint + 5× Fever 2× score)
2. **Boba Café** (2-min café shift, 20-question restock cap, `$`/VIP Token bonus)
3. **Star Sea Fishing** (1-tap Timing Reel Bar + permanent 14-species Star Sea Aquarium)
4. **Critter Boss Battle** (4 player hearts, Boss counter-attacks, Friendship/Rarity squad bonuses)
5. **Critter Tower Defense** (real `CollectibleArt` defenders on pads, 4-charge/wave cap, squad traits)

**Pack Market & Mystery Pack**:
The 48-pack themed shop with Pack Preview Modals, `Almost Complete` / `Price` sorting, Soft Pity & independent Legendary+ Pity tracking, `×5` Multi-Open burst reveals, and one-time Pack Completion rewards (`+Tokens` & `+Star Dust`).

**Vault & Critter Room**:
- **Vault**: Paginated 390-Collectible collection gallery with search, `Owned Only`, multi-select 6-rarity filters, 6-slot Favorites showcase, 3→1 Shiny Foil crafting, 5→1 Fusion (with 100%-owned safety warning), and Star Dust Wish studio.
- **Critter Room**: 8 free animated room themes with 16 decor stickers, strict global 1-room residency per Collectible species, persisted Cozy Night Lights, Party Dance, Theme Magic Toys, and Lv.1→Lv.5 Friendship care (Pet, 3 daily Treats, Pop-Quiz capped at 12 XP/day, Lv.5 Golden Crown aura, `+15 Star Dust`, exclusive cheer lines, and Boss/TD battle boosts).

**Parent Corner (家長檢視室)**:
PIN-locked / adult-math-gated modular parent dashboard (`ParentPinGate`, `ParentWeeklyPlanner`, `ParentSpellingRadar`, `ParentWeakSpotAndSecurityPanel`) featuring 7-day & 14-day trend charts, dynamic 5-hall progress, Weekly Focus Auto-Pilot, Weekly Goal & Real-World Reward Vouchers, Weak-Spot Radar, Custom Word/Spelling Importers, Printable Honor Certificates, and `DeviceVoiceSyncPanel`.
