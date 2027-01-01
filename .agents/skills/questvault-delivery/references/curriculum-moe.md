# Curriculum, Taiwan MOE Orthography & Pedagogical Quality Guardrails

Load this reference when adding or editing content in `src/subjects/**`, `src/core/exam/**`, `src/core/externalCourseTemplates.ts`, `src/core/analytics.ts`, or `tests/contentQualityGuard.test.ts`.

---

## 1. Traditional Chinese & Taiwan MOE Standards

- **Zero Simplified Chinese & Zero Mainland Terminology**: Strictly Taiwan Traditional Chinese (natural, kid-friendly wording). Ban mainland terms (`單詞`, `摸底`, `清倉`, `點擊`, `生詞`, `錯題本`, `覆蓋率`); use Taiwan terms (`單字／詞彙`, `快速小測`, `考完全部`, `點選`, `生字語詞`, `錯題訂正本`, `已考過／完成進度`, `搜尋`, `預設`, `重設`, `篩選`, `圖鑑`).
- **Exact 1:1 MOE Zhuyin Alignment**:
  - Every CJK character count MUST equal its space-delimited Zhuyin syllable count across Chinese vocab, readings, Explore units, and Storybook lore.
  - Keep `tests/contentQualityGuard.test.ts` updated whenever encountering tricky MOE polyphones (e.g., `下載 ㄒㄧㄚˋ ㄗㄞˇ`, `塑膠 ㄙㄨˋ ㄐㄧㄠ` per 2021 MOE 簡編本, `說服 ㄕㄨㄛ ㄈㄨˊ`, `傍晚 ㄅㄤ ㄨㄢˇ`, `壓軸 ㄧㄚ ㄓㄡˊ`, `紅檜 ㄏㄨㄥˊ ㄍㄨㄟˋ`, `分泌 ㄈㄣ ㄇㄧˋ`, `法國 ㄈㄚˇ ㄍㄨㄛˊ`, `東亞 ㄉㄨㄥ ㄧㄚˋ`, `馬偕 ㄇㄚˇ ㄐㄧㄝ`).
  - Render mixed CJK + digits with atomic inline spans (`RubyWord` / `RubySentence`) so post-digit Zhuyin never shifts; verify in `happy-dom` tests.
  - Default Zhuyin toggle (`showZhuyin`) is ON (`true`, tailored for US-raised learners); one-tap toggle turns it off.
- **Taiwan 108 Curriculum Pairing**: Normalize **`臺 → 台`** in all keyword matchers and search filters (`externalCourseTemplates.ts`, search helpers) so textbook titles never miss matches, and enforce `ONESTUDY_MAX_TIER_GAP = 1` so G5/G6 external lessons never silently downgrade to G2/G3 QuestVault units.

---

## 2. English ELA & Spelling Bee Standards

- **Original Kid-Friendly Content & Anti-Spoiler**:
  - 100% original definitions and example sentences; mask target words cleanly with `___` (zero target-word leakage), and never allow `a ___` / `an ___` to eliminate 100% of distractors in a word set.
  - Dynamic English question stems must pick `a` vs `an` accurately; figurative language `highlightPhrase` must be an exact substring of `passage` without leaking the answer before submission.
  - Keep `SPELLING_ORIGIN_GUIDES` `exampleWords` synced with the active catalog, and ensure every search placeholder example hits at least 1 live item.
- **Authoritative Fields & Whitelists (No Fragile Regex)**:
  - Read authoritative structured fields (e.g., `WordItem.partOfSpeech` for same-POS distractors in `critterPopQuiz.ts` and `buildVocabularyRoundQuestions`) instead of regex-guessing from definitions.
  - Maintain explicit overrides (`EXPLICIT_STRESS_INDEX`) for multi-syllable English stress exceptions.
  - When retiring or replacing catalog words, move retired keys to `LEGACY_*` fallback maps (e.g., `LEGACY_SPELLING_ZH_MEANINGS`) so active maps stay strictly 1:1 with the live catalog while keeping 100% old-save compatibility.
- **Spelling Exam Prep (`spellingExamEngine.ts`, `SpellingPronouncerView.tsx`)**:
  - Preserve 4-state mastery invariants (`self-known` never counts toward mastery trophies), support up to 500-word school lists, exam-aware SRS prioritization, multi-voice pronouncer, and plan-independent anti-farming stamps (`spellingExamDailyBonusDateKey`, `spellingExamMilestoneClaimedDates`).

---

## 3. Math Precision, Visual Anti-Spoiler, Psychometric Fairness & Dynamic Counters

- **Anti-Spoiler Visual Diagrams**: Across Math, Clock & Measurement, Science, and Social SVG diagrams, NEVER render answer numbers, hidden part labels, or solution callouts when `revealed === false` (exhaustively verified in `tests/designSystemGuard.test.ts` and `tests/contentQualityGuard.test.ts`).
- **Psychometric Fairness (Haladyna Guidelines)**: Across every major MCQ bank (English/Chinese readings, chapter stories, figurative, Science/Social Explore, and Weekly Held-Out Exams), BOTH `strictLongest <= 45%` and `strictShortest <= 45%` MUST hold, and placement engines must satisfy 0/256 monotonicity violations (`placementScoring.ts`).
- **Exact Arithmetic (Zero IEEE-754 Noise)**: Use exact integer scaling / rational arithmetic (never floating-point expressions like `(h + m / 60) * 30`) and fuzz-test every dynamic generator across 200+ seeds to verify unique, non-equivalent MCQ distractors.
- **Dynamic Catalog Denominators & Whitelisted Counters**:
  - Never hardcode catalog totals in analytics or UI copy (e.g., never write stale `"450 詞"`).
  - Always compute denominators dynamically from live catalogs and count numerators via deduplicated built-in ID whitelists identically in `src/core/analytics.ts` and `src/ui/views/ParentView.tsx` so `0 <= completed <= total` holds unconditionally even with custom/legacy backups.
- **Anti-Dead-Feature Rule**: Whenever adding a new content field to a curriculum record (e.g., `starterFlashcards` alongside `pairedQuestHint`), verify no upstream conditional short-circuits it and add a `happy-dom` UI test proving it renders visibly.
- **Weekly Gatekeeper Exam**: Preserve the 486-item held-out bank (100% Pool A/B coverage across 243 static units), anti-repeat FNV-1a fingerprints, once-weekly reward cap, max 2 retakes/day, and anti-spoiler dual-track A4 printing.
