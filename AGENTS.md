# QuestVault — 憲法級工程鐵律與導航地圖（AGENTS.md）

> **溝通與雙語分流**：與使用者互動、提問、報告與家長檢視室一律使用**繁體中文（台灣用語）**；孩子端預設為英文為主雙語（`childUiLanguage: 'en-bilingual'`），並支援頂欄一鍵切換全台灣繁中沉浸（`'zh-TW'`）。中文文案須自然口語、兒童友善，嚴禁簡體字、中國大陸慣用語（禁用「單詞」「摸底」「清倉」「點擊」「生詞」「錯題本」「覆蓋率」，改用「單字／詞彙」「快速小測」「考完全部」「點選」「生字語詞」「錯題訂正本」「已考過／完成進度」；統一用「搜尋」「預設」「重設」「篩選」「圖鑑」）。
>
> **主動思考與先提案鐵律（最高優先）**：凡涉及新功能、架構調整、多模組連動、重構，或有潛在盲區／延伸價值時，**思考範圍必須包括但不限於使用者明確提到的事項**——應主動盤點盲區、經濟／安全風險與高價值延伸，**必要時勇於簡化或突破既有框架**；動手改程式前，依全域 Skill **`proactive-thinking-partner`** 先提案並以 `ask_question` 對齊。僅純查詢、已核准 `/plan` 的執行步驟，或單純明確的小改字／單因小修補可直接動手。
>
> **標準交付與四層 QA**：所有程式、課綱、視覺與 CI 改動，一律依專案版控 Skill **`.agents/skills/questvault-delivery/SKILL.md`**（含 5 份按需載入 `references/`）完整執行四層 QA 與上線驗證。

---

## 1. 產品定位與單一真相地圖（SSOT）

- **專案**：QuestVault（正式站 `https://epoche.github.io/questvault/`），React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Motion + Lucide + Vitest + Playwright。
- **目標對象**：在美國長大的小學四年級女生（英文為主、中文聽說流利、認字閱讀直銜小六／台灣國一），偏好 Blooket 快節奏四色大按鈕、低字數高視覺回饋、開盲盒集卡與佈置小屋。
- **零登入離線優先**：Runtime 主存檔為 `localStorage['questvault.player.v1']`（配 v1/v2 JSON 備份、QV1 同步短碼、IndexedDB 語音／手寫媒體），並透過 **ADR-0009** 提供選用式**家長自架 Google Apps Script 家庭私有雲端同步**（獨立裝置金鑰 `questvault.cloudSync.v1`）。

| 真相領域 | 唯一真相來源（切勿在文件重複抄寫目錄細節） |
| :--- | :--- |
| 題庫／盲盒／成就／擺飾總數 | [`tests/catalogInvariants.test.ts`](tests/catalogInvariants.test.ts)（現行 G2–G6、60 包 486 隻、47 成就、28 擺飾） |
| 視覺系統、三軌風格與 255 WebP 規格 | [`DESIGN.md`](DESIGN.md) ＋ [`src/ui/designTokens.ts`](src/ui/designTokens.ts) |
| 領域術語與模組定義 | [`GLOSSARY.md`](GLOSSARY.md) |
| 重大架構決策（PWA / 語音 / WebP / 雲端同步） | [`docs/adr/`](docs/adr/)（`0001`–`0009`） |
| 玩家資料結構（116 鍵） | [`src/core/types.ts`](src/core/types.ts)（`PlayerState`） |
| 四層 QA、分域守則與白盒稽核清單 | [`.agents/skills/questvault-delivery/SKILL.md`](.agents/skills/questvault-delivery/SKILL.md) ＋ `references/*.md` |

---

## 2. 不可妥協憲法紅線（6 大支柱）

> **機械優先原則**：凡能由確定性程式／測試把關的規則皆已納入 `tests/engineeringGuard.test.ts`、`tests/designSystemGuard.test.ts`、`tests/storybookPacks.test.ts`、`tests/contentQualityGuard.test.ts` 與 `scripts/verify_dist.mjs`。下列為所有改動必守的憲法摘要，深度細則請依修改路徑按需查閱 `questvault-delivery/references/`。

1. **單一來源與反 Slop 復用**
   - 統計分母必從 live catalog 動態計算、分子經內建 ID 白名單去重（恆滿足 `0 <= completed <= total`）；優先讀取權威結構欄位（如 `partOfSpeech`）取代脆弱 Regex；退役舊詞／舊題獨立收進 `LEGACY_*` 回退表維持現行字典 1:1；新增資料欄位必驗 UI 消費出口（反 Dead Feature）。
   - 共用設施一律復用：`useSafeTimers`、`useMasteryQueue`、`useDialogA11y`、`PlacementShell`、`playerActions`、`SessionRouter`、盲盒美術註冊表 `PACK_RENDERER_BY_PACK_ID` `Map`。
2. **沙盒、離線、本機密鑰隔離與 ADR-0009 雲端同步安全**（詳見 `references/security-and-state.md`）
   - 全站 `src/` **零 `<form>`、零 `type="submit"`**（含註解）；`src/ui/` **零裸呼叫 `speechSynthesis`**（統一走 `audioService`）——由 `tests/engineeringGuard.test.ts` 永久守門。
   - **本機密鑰全路徑清零**：`parentPinHash`、`parentRecoveryHash`、`weeklyReportEmailConfig.webhookUrl`、`webhookSecret` 在所有匯出路徑（`repository.ts` 與 `AppErrorBoundary.tsx` 的 `scrubLocalSecretsFromRawJson`，含損毀 JSON fallback）一律剔除，還原時由 `mergePreservedLocalSecurity` 保留本機密鑰。
   - **家庭私有雲端同步（ADR-0009）**：同步設定與 32 碼 secret 嚴格隔離於獨立鍵 `questvault.cloudSync.v1`（絕不進入 `PlayerState` 或備份）；端點強制鎖死 `script.google.com`、試算表鎖死 `docs.google.com`；GAS 採 `LockService` + 強制 `baseRev` 樂觀鎖（**零 `force` 繞過**）+ `mutationId` 冪等 + 最小 OAuth scope；UI 密鑰預設遮罩、`#qv-pair=` hash 載入後立即剝離；還原／重設後必呼叫 `resetCloudSyncBaselineAfterRecovery`。
   - **三層強化週報 Apps Script**：鎖死 `ALLOWED_TO`（無交集一律明確拒絕）、核對 `SECRET_TOKEN`、主旨去 `\r\n` 並強制 `[QuestVault 週報] ` 前綴與每日上限 5 封，且於 Vitest 沙盒實跑 `doPost`。
   - 除家長主動設定之自建 Apps Script（雲端同步／週報寄信）外，零執行期外部網路依賴；`localStorage`、Web Audio、Web Speech、Clipboard 皆須 `try/catch` 防護。
3. **狀態持久化、Write-Read 閉環與經濟防刷**（詳見 `references/security-and-state.md`）
   - **`PlayerState` 雙點同步**：新增欄位一律選填，且必同時更新 `src/core/repository.ts`（白名單清洗深拷貝）與 `src/core/stateMerge.ts`（衝突合併＋PN-Counter 代幣差量）——由 `tests/engineeringGuard.test.ts` 對全 116+ 鍵永久守門。
   - **Write-Read 閉環**：凡新增持久化欄位或 IndexedDB 媒體（`voiceMemoStore`、`handwritingMemoStore` 等），同次交付必完成對應 UI 讀取／播放／匯出與測試。
   - **防刷與零數據汙染**：作答／領獎／開盒／互動必加同步重入鎖（`answeringRef` / `completedRef` / `careLockRef`）；每日／每週限領日期戳採單調合併；快照可選布林開關必顯式 `Boolean(...)` 落盤；`priorCompleted`／`skipped` 不寫偽造 `completedAt`、不汙染趨勢與週報、不覆寫真實完成，且當日寶箱必驗 `realDoneTodayCount > 0`。
4. **SVG、動畫、iPad Safari 與實機幾何**（詳見 `references/ui-svg-ipad-e2e.md`）
   - `src/ui/artwork/` 零靜態 `id`（含禁止字面 `data-testid`，改用語意 `data-*`）、零純黑／冷灰描邊（改用暖可可 `#4A3426` / `#5C4033`）、水平／垂直 `<line>` 漸層必設 `gradientUnits="userSpaceOnUse"`、SVG `<g>` 禁止混寫 `transform` 與 CSS 動畫 class——皆由 `tests/designSystemGuard.test.ts` 永久守門；接地陰影須置於動畫 `<g>` 外層。
   - Motion 減動態一律用 `Boolean(useReducedMotionConfig())`（禁裸用 `useReducedMotion()`，由 `tests/engineeringGuard.test.ts` 守門）；繁中字體 `--qv-font-display` 禁將日文字型排在 `PingFang TC` 之前；`src/index.css` 禁對裸 `input, textarea, select` 寫 `font-size: 16px !important`；美術路徑一律相對 `./art/...` 且裝飾圖層加 `pointer-events-none`。
   - 嚴守 React 純函式更新（`setState` updater 內零副作用）、常駐彈窗以物件參考鍵值化防殘影、彈窗必掛 `useDialogA11y`＋live drafts＋iPad 捲動容納（`max-h-[58vh] overflow-y-auto`）、測驗切頁受 `isProtectedQuizSession` 保護；iOS Web Audio 須處理 `'suspended'` + `'interrupted'` + `sessionToken`；實機 4 視口幾何須保留跨 OS 字體緩衝（桌機 `>= 16px`／手機 `>= 6px`）並以重度壓力存檔驗收。
5. **繪本美術管線與分包／PWA 預算紅線**（詳見 `DESIGN.md` 與 `references/art-webp-pipeline.md`）
   - 生圖必鎖 Style-Reference（`ImagePaths`）、單批上限 5–6 張、2-up 公仔動態找最小垂直前景縫切割、去背同步清封閉內孔並經深靛（`#1E1B4B`）＋暖木雙底色聯絡表目視品管。
   - Vite 正式建置必守：所有 JS chunk **`< 500 kB`**、**`shared-core < 80 kB`**、**`index < 380 kB`**（0 循環分包，不把 `analytics.ts` 或重型題庫拉入共用核心）；`public/art/` ↔ `dist/art/` ↔ `dist/sw.js` 100% 一致且全部符合六階 WebP 預算——由 `tests/storybookPacks.test.ts` ＋ `scripts/verify_dist.mjs` 雙向遞移守門。
6. **語文、數學精度與教學正確性**（詳見 `references/curriculum-moe.md`）
   - 台灣教育部標準正字與 1:1 精確注音（零簡體／大陸用語、配對正規化 `臺→台`）；英文原創兒童友善、例句嚴格 `___` 防破題、正確 `a/an`；視覺數學／自然／社會在 `revealed === false` 嚴格防破題，並避免 IEEE-754 浮點雜訊——由 `tests/contentQualityGuard.test.ts` 永久守門。

---

## 3. 標準交付四層 QA 總覽

> 完整步驟、按需參考檔路由與 `headSha` 部署追蹤命令見 [`.agents/skills/questvault-delivery/SKILL.md`](.agents/skills/questvault-delivery/SKILL.md)。

- **Step 0 — 主動思考與先提案對齊**：動手前盤點盲區與架構取捨，以 `ask_question` 對齊。
- **Layer 1 — 自動化規則、Fuzz 與 UI 回歸**：補齊單元／Fuzz／`happy-dom` 測試，執行 **`npm run verify:gate`**（`tsc --noEmit` + 全量 Vitest 含所有靜態與結構守門）。
- **Layer 2 — 獨立白盒稽核（強制歸零）**：派出獨立 `research` 子代理依 `references/whitebox-audit.md` 稽核所有異動檔案，任何客觀缺陷皆修補並補測後 Pass-2 複核，直至明確回傳 **`0 Objective Bugs — PASS`**。
- **Layer 3 — 建置、遞移預算、4 視口 E2E 與目視截圖**：執行 **`npm run build && npm run verify:dist && python3 e2e/smoke.py --dist dist`**；凡涉及 UI／視覺／美術改動，必於 Playwright 擷取實機（含重度壓力存檔）與雙底色聯絡表並以 `view_file` 目視確認。
- **Step 4 — Rebase、推送與線上驗收**：推送前先 `git fetch origin`（若遠端領先必 `rebase` 並重跑全套關卡）；依精確 `headSha` 追蹤 `.github/workflows/deploy-pages.yml` 的 `build` 與 `deploy` 雙 Job 綠燈，並以 `curl -sI` 確認正式站與新資源回傳 `HTTP/2 200`。

---

## 4. Skill 協作路由表

| 任務類型 | 必啟用 Skill | 視情境搭配之專業 Skill |
| :--- | :--- | :--- |
| 所有新功能、架構調整、重構提案 | `proactive-thinking-partner` | 複雜規劃配 `/plan`；深度壓力測試配 `grilling` / `grill-with-docs` |
| 所有 QuestVault 程式／課綱／美術交付 | `questvault-delivery`（repo `.agents/skills/`） | 依修改檔案自動載入其 `references/*.md` |
| 難纏 Bug、競態、效能退化 | `diagnosing-bugs` → `questvault-delivery` | 需測試驅動修復時配 `tdd` |
| iPad / 手機觸控、鍵盤、捲動、PWA 手感 | `mobile-native` + `questvault-delivery` | 微互動與細節打磨配 `emil-design-eng` |
| 盲盒撕包、翻卡、狀態轉場、編排動效 | `animate` / `choreograph` / `gestures` | 落地後必走 `questvault-delivery` 減動態守門 |
| 整體視覺升級、設計系統調整 | `impeccable` + `DESIGN.md` | 必過 `tests/designSystemGuard.test.ts` |
| 領域名詞、架構決策（ADR / GLOSSARY） | `domain-modeling` | 同步維護 `docs/adr/` 與 `GLOSSARY.md` |
| PR / 分支深度 Code Review | `code-review` | 對應 Layer 2 獨立白盒稽核標準 |

---

## 5. 常用指令與核心模組索引

```bash
npm ci                 # 乾淨安裝相依套件
npm run verify:gate    # Layer 1：tsc --noEmit + 全量 Vitest（含全部靜態/同步/內容守門）
npm run build          # 正式建置 dist/（自動雜湊注入 PWA dist/sw.js 離線清單）
npm run verify:dist    # Layer 3：JS 分包紅線 + public↔dist 255 WebP 遞移預算 + SW 預快取驗證
npm run verify:all     # 一次跑完 verify:gate + build + verify:dist
python3 e2e/smoke.py --dist dist                              # 四視口幾何、壓力存檔與 WebP 實載 E2E
python3 scripts/optimize_art.py --src <in> --dst <out.webp>   # 壓縮 1600×900 繪本 WebP 資產
```

- **自動化守門套件**：`tests/engineeringGuard.test.ts`（位元組上限／Skill 完整性／沙盒／語音／減動態／`PlayerState` 116 鍵雙點同步／密鑰／CI 同步）、`tests/designSystemGuard.test.ts`（設計系統與 SVG 守門）、`tests/storybookPacks.test.ts`（255 WebP 二進位／Alpha／零孤兒）、`tests/contentQualityGuard.test.ts`（MOE 正字注音／防破題／數學 Fuzz）、`tests/catalogInvariants.test.ts`（全站目錄單一真相）。
- **核心引擎**：`src/core/repository.ts` & `stateMerge.ts`（持久化與 PN-Counter 雙向合併）、`src/core/cloudSync*.ts` & `dailyProgressDigest.ts`（ADR-0009 家庭私有雲端同步與每日日報）、`src/core/playerActions.ts` & `src/ui/SessionRouter.tsx`（跨科結算與任務路由）、`src/core/exam/`（每週把關考卷）、`src/core/externalCourses*.ts` / `dailyLedger.ts` / `weeklySchedule.ts` / `weeklyReport*.ts`（OneStudy+ 114 冊、返台藍圖與週報）、`src/core/voiceMemoStore.ts` & `handwritingMemoStore.ts`（IndexedDB 語音與手寫）、`src/subjects/english/spellingExamEngine.ts`（Spelling 500 詞備賽與倒數 SRS）。
- **建置與部署**：`vite.config.ts`（葉子分包與 PWA 雙快取注入）、`scripts/verify_dist.mjs`（本地／CI 共用發行驗收）、`e2e/smoke.py`、`.github/workflows/deploy-pages.yml`。
