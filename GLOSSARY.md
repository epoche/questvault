# QuestVault Domain Glossary (GLOSSARY.md)

QuestVault is an offline-first, zero-login multi-subject learning PWA spanning **Grade 2 through Grade 6** (`DifficultyTier = 1 | 2 | 3 | 4 | 5`, bridging US Grade 4 learners smoothly to Taiwan Junior High Grade 7), built around a unified Token & Star Dust economy, **60 Mystery Packs / 486 Collectibles** (48 Classic SVG packs + 12 Storybook Watercolor Editions), Hardcover Vault, **Critter Room 5.0**, **5-Arcade Hall**, **Weekly Gatekeeper Exams**, **OneStudy+ Return-to-Taiwan Hub**, and optional **Family Private Cloud Sync (ADR-0009)**.

---

## Platform, Grade Calibration & Bilingual Modes

**Subject**:
A top-level learning track (`english`, `math`, `chinese`) with independent Grade calibration (`subjectTiers`), baseline anti-farming floor (`subjectBaselineTiers`), Quest Sets, specialized labs, and shared progression.
_Avoid_: Course, app

**Difficulty Tier / Grade Level**:
Underlying `DifficultyTier = 1 | 2 | 3 | 4 | 5` presented as **Grade 2 (小二)** through **Grade 6 (小六)** without save-format migration risk.

**Child UI Language (`childUiLanguage`)**:
Toggleable child-facing UI mode: default **English-first bilingual (`'en-bilingual'`)** tailored for US-raised learners, or one-tap **Full Taiwan Traditional Chinese immersion (`'zh-TW'`)**. Parent Corner and reports are always Taiwan Traditional Chinese.

**Quest Set**:
A subject-tagged playable unit powering a Run (Word Set, Dynamic Math Unit, Reading Quest, or Lab Set).
_Avoid_: Deck, pack (reserve "Pack" for Mystery Packs)

---

## Curriculum Arenas & Labs

**English ELA (G2–G6)**:
112 Word Sets (560 words; Stages 0–2 complete the quest, Stage 3 zero-fear 3-step Sentence Studio is optional bonus), **22 Readings (incl. G5–G6 200–400w Paired Passages with cross-text comparison & Two-Part Evidence)**, **34 Grammar & Paragraph/Revision Lab Sets** (100% Taiwan Traditional Chinese `ruleTipZh` bridges), 5 Chapter Novel Series, **30 Root Families (150 unique words incl. 10 Greek/Latin academic roots)**, and **20 Figurative & Word Analogy Labs**.

**Spelling Bee Arena & Exam Prep**:
Dedicated Scripps-style studio covering **95 built-in sets / 475 words** (`One Bee` 160 / `Two Bee` 215 incl. 9 Homophone Twin pairs / `Three Bee` 100 + 10 Etymology Origin Guides + Taiwan TC meanings & `zh-TW` TTS + stressed syllables) PLUS **up to 500-word school list import**, **Exam Countdown & Exam-Aware SRS (`spellingExamEngine.ts`, calibrating tile-only standard practice at `<= 65%` until blind typing or oral stage verifies)**, **Multi-Voice Pronouncer & Mock Bee Stage (`SpellingPronouncerView`)**, 4-state mastery (`verified`, `need-review`, `self-known`, `unseen`), Full-Level Sweep & Quick Check (`SpellingDiagnosticView`), Study List Quick Triage, and 90s Spell-Off.

**Math Visual Engine (G2–G6)**:
63 dynamic visual units (**252/252 100% dynamically hydrated skills & word problems**, including Grade 6 negative numbers, LCM/GCF & 2×2 logic) with textbook stacked fractions (`MathText` / `SvgFraction`), 63-unit Taiwan 108 bilingual math terminology (`mathZhTerms.ts`), **42-unit G4–G6 Taiwan Monthly-Exam Chinese Word Problem Bridge (`mathZhWordProblems.ts` + bilingual Bar Model toggle)**, anti-spoiler 3-stage Math Coach, iPad Math Scratchpad Canvas, 13 Clock & Measurement units, **independent Multiplication (`axb`) & Division (`div:axb`) 12×12 Fact Fluency heatmaps**, and **10 Bar-Model word problem units** (incl. Singapore Math Before-After Transfer Invariant & TIMSS non-routine reasoning).

**Traditional Chinese & Practical Workshop (小二～小六)**:
124 Word Sets (620 words, Taiwan MOE orthography & toggleable 1:1 Zhuyin on by default), **22 read-along Readings** (incl. G5–G6 350–500 character multi-paragraph classical, non-continuous timetable, and data/history long texts with **3-step progressive Zhuyin weaning `全注音 → 僅難字 → 無注音`**), 10 Chapter Series, 28 Radical Families (140 unique characters), 24 Sentence Pattern & Illness/Transformation sets, 20 Look-Alike sets, 35 Measure & Idiom sets, Heritage Learner Zhuyin Phonetics Lab (平捲舌／前後鼻音／二三聲), Apple Pencil Mi-zi-ge Handwriting Practice (`handwritingMemoStore.ts`), plus **Taiwan Practical Workshop** (16 Typo/Punctuation sets, 18 Chinese Rhetoric sets covering all 14 devices, **14 Short Essay prompts incl. 4 G5–G6 4-step practical writing genres with live automated checks**).

**Explore Lab (自然與社會探索館)**:
Taiwan 108-curriculum **Science (30 units / 200 questions, 100% G4–G6 experimental variables & data-graph inquiry coverage)** and **Taiwan Social Studies & History/Geography (29 units / 174 questions)** with anti-spoiler encyclopedia SVGs (including `experiment-graph` fair-test/trend/comparison charts), **Interactive Taiwan Map & History Timeline**, and **6 Hands-on Science Mini-Labs**, feeding into `wordMastery`, Mistake Clinic, and Parent Radar.

**Logic & Spatial Lab (邏輯與空間實驗室)**:
8 dynamic visual reasoning and 3D spatial modules (`rotation-mirror`, `iso-cubes`, `cube-nets`, `paper-folding`, `balance-scale`, `pattern-matrix`, `logic-grid`, `robot-coding`) supporting deep-linking from Weekly Focus Auto-Pilot and Mistake Clinic routing.

---

## Progression, Persistence & Family Sync

**Player & Local Save (`questvault.player.v1`)**:
The child's authoritative offline-first `PlayerState` in `localStorage` (`117` fields synchronized across `repository.ts` and `stateMerge.ts`), backed by automatic pre-restore rollback snapshots, corrupt-storage protection, v1/v2 JSON backup export/import, compact offline `QV1` / QR sync codes, and local IndexedDB media stores (`voiceMemoStore.ts`, `handwritingMemoStore.ts`).
_Avoid_: User, account

**Family Private Cloud Sync (ADR-0009)**:
Optional, zero-cost, user-owned bidirectional sync via a single personal Google Apps Script Web App (`script.google.com` locked) storing snapshots in private Google Drive (`questvault-family-sync.json` + N-1 `prev.json`), with optional Google Sheet log (`docs.google.com` locked) and nightly email digest. Sync credentials & 32-char secret live strictly in device-local `questvault.cloudSync.v1` (never inside `PlayerState`), paired via `#qv-pair=` hash QR (stripped immediately on load) and merged with `LockService` + mandatory `baseRev` (no `force` bypass) + `mutationId` idempotency + PN-Counter token/starDust deltas.

**Token & Star Dust (代幣與星塵)**:
Unified cross-subject reward currencies protected by synchronous re-entry locks, daily caps, grade-scaled anti-farming, and `realDoneTodayCount > 0` Daily Mission Chest gating. Star Dust melts duplicates, awards full-pack & Lv.5 Soulmate bonuses, and unlocks unowned Collectibles via Star Dust Wishes.

**Placement Quest & Mastery Queue**:
Adaptive per-subject calibration (`PlacementShell`) and anti-brute-force re-queue engine (`useMasteryQueue`) that teaches missed items with zero Tokens until answered cleanly, feeding `1 → 3 → 7 → 21`-day SRS, **Full-Module Mistake Clinic (`🩺`, routing Rhetoric, Typo, Look-Alike, Measure/Idiom, Radicals, Sentence Patterns, EN Roots/Grammar/Figurative/Analogies, Bar Models, Logic & Spatial, and Mul/Div Facts)**, and **Grade-Locked Arcade Hall (`[tier-1, tier]` + `<= 70`-char Math Arcade filter)**.

**Weekly Gatekeeper Exam (每週黃金把關考卷)**:
Auto-assembled non-repeating weekly exam drawing from a **540-item held-out bank** (100% Pool A/B coverage across 270 static units, including all 22 Chinese reading sets and **100% 1:1 MOE 2021 Zhuyin across all CJK exam prompts** via lazy `exam-bank-zhuyin`) + **36 DOK 2–3 Multi-Format questions** (`numeric-input` with decimal/fraction equivalence, `multi-select`, `ordering`, `inline-typo`) keeping **pure 4-choice MCQ `<= 65%`**, plus OneStudy+ blind-spot defenses (AI Prompt/JSON import & parent oral grading), untimed Pre-Exam Review Paper, timed 20-question Official Exam (80% pass / 95% crown, once-weekly reward cap, max 2 retakes/day), and anti-spoiler dual-track A4 printing.

---

## Gameplay, Collection & Parent Corner

**Arcade Hall (5 Games)**:
Endless Blitz, Boba Café, Star Sea Fishing (14-species aquarium), Critter Boss Battle, and Critter Tower Defense — sharing a daily Arcade Token pool (`150`, Blitz sub-cap `120`), in-session deduplication, and full `wordMastery` / `runHistory` integration.

**Two-Wing Boutique Market & Hardcover Vault**:
- **Market**: Defaults to `🎨 繪本典藏館` (**12 Storybook Editions**, 35 Tokens, 96 full-art 3:4 watercolor flip-lore cards + 96 transparent figurines) with one-tap switch to `✨ 經典盲盒館` (**48 Classic Packs**, 390 SVG collectibles, Taiwan TC search aliases), Soft Pity (10/15) + independent Legendary+ Pity (35), `×5` burst opens, and anti-accidental `ConfirmOpenPackModal`.
- **Vault**: Paginated binder (`24/page`), collapsible Fusion Workshop (3→1 Shiny, 5→1 Fusion, Star Dust Wish), multi-select 6-rarity filters, 6-slot Favorites shelf, 3D flip inspection modal, and room residency badges.

**Critter Room 5.0 (我的盲盒小屋)**:
8 2.5D watercolor diorama WebPs (`1600×900`) + **28 transparent watercolor decor WebPs** (12 starter + 4 Adventure exclusives + 12 Boutique Furniture Workshop items) + 96 transparent Storybook figurines & 390 Classic acrylic standees (`ambientMood` day/night fusion), strict 1-room residency per species, 3 layout presets/room, Daily Buddy Quest, offline Polaroid PNG export (`RoomPostcardExporter.ts`), Web Audio cozy sound box (`ambientSound.ts`), night lights, party dance, and Lv.1→Lv.5 Friendship care (including Storybook cross-lingual lore pop-quizzes).

**6-Tab Parent Corner & Return-to-Taiwan Hub (`src/ui/views/parent/`)**:
PIN / adult-math-gated dashboard (**總覽 / OneStudy+ / 每週排課 / 每週考卷 / 學習紀錄 / 設定**) featuring **Today Digest Card**, 2-year flexible trend ledger (`dailyLedger.ts`), **47 Achievements**, solo re-verification queue (`soloCheck.ts`), **OneStudy+ 115 official Taiwan 115-year textbooks** (南一／康軒／翰林 G2–G6, 60s voice memos, +3-day delayed reviews, Return-to-Taiwan realistic buffer blueprint, and zero-pollution `priorCompleted` batch marking), Mon–Fri Smart Schedule + Sat–Sun Weekend Buffer, Family Cloud Sync panel, and A4 PDF / 3-layer hardened Apps Script Weekly Report.
