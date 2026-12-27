# QuestVault — 專案背景、工程鐵律與標準開發工作流（AGENTS.md）

> **溝通語言**：與使用者互動、提問、報告與 UI 文案一律使用**繁體中文（台灣用語）**，講求自然口語、兒童友善，嚴禁簡體字、中國大陸慣用語（例如：禁用「單詞」「摸底」「清倉」，改用「單字／詞彙」「快速小測」「考完全部」；使用「搜尋」「預設」「重設」「點選」「篩選」「圖鑑」）以及生硬英翻中腔調（例如 UI 避免用「覆蓋率」，改用「已考過／完成進度」）。
>
> **工作流搭配**：所有功能開發、缺陷修復與內容擴充，均依本檔鐵律與自訂 Skill **`questvault-delivery`** 完整執行四層 QA 與上線驗證。

---

## 1. 產品定位、目標對象與互動原則

- **專案名稱**：QuestVault（正式網址：`https://epoche.github.io/questvault/`）
- **技術棧**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Motion + Lucide + Vitest + Playwright（`e2e/smoke.py`）
- **目標使用者**：在美國長大的小學四年級女生（英文為主、中文聽說流利但認字閱讀較弱，喜歡 Blooket 快節奏、低字數高視覺、開盲盒集卡與佈置小屋）。
- **核心設計原則**：
  - Blooket 風格四色大按鈕、低字數、高視覺與音效即時回饋
  - 零登入純前端架構（進度儲存於 `localStorage` 鍵 `questvault.player.v1`，支援 v1/v2 JSON 備份還原與 QV1 同步短碼）
  - 支援 PWA Service Worker 完整離線快取（含 `public/art/` 獨立高畫質 WebP 繪本美術資產，詳見 `docs/adr/0008-decoupled-webp-art-pipeline.md`）
- **先討論再動手原則**：
  - 需求有歧義、多種設計取捨、或有高價值延伸建議時，**先用選擇題（`ask_question`）與使用者對齊細節**，確認後再動手實作。

---

## 2. 目前專案現況（以 `tests/catalogInvariants.test.ts` 為單一真相）

### 年級主分類與共用核心系統
- **全站 4 年級分級架構**：底層保留 `DifficultyTier = 1 | 2 | 3 | 4`（零存檔遷移風險），全站呈現為 **Grade 2（小二）／Grade 3（小三）／Grade 4（小四）／Grade 5（小五）**。
- **統一 Token 經濟與盲盒集卡**：**48 包共 390 隻**原創 SVG 盲盒（`src/core/packs.ts`、`packsPhase2D/6/8.ts`），含 6 階稀有度（Common → Uncommon → Rare → Epic → Legendary → Chroma）、**Soft Pity 保底機制**（Epic+／Legendary+ 獨立保底計數器）、單開／5 連開、開盒前圖鑑預覽與集齊獎勵、重複卡 3→1 合成閃卡（Shiny）、5→1 進階融合、星塵許願（Star Dust）、每包皇冠徽章、**44 項成就**（`src/core/achievements.ts`）。
- **Vault 圖鑑與我的盲盒小屋 4.0**：
  - Vault 支援 24 張分頁載入（Show More／Show All）、可折疊融合工坊、即時搜尋、可疊加 **`只看已擁有 Owned`** 開關、6 色**可複選稀有度過濾**、3 段排序（預設／稀有度高→低／數量多→少）、最愛 6 格展示架，以及已入住卡片的 `住在 {emoji} {小屋}` 標籤。
  - **8 間 2.5D 立體繪本袖珍小屋（`public/art/rooms/*.webp`，`1600×900` 每張 `< 240 kB`）**＋16 件動態擺飾貼紙（含 4 件 7 天尋寶限定）：採「WebP 2.5D 主場景＋`useId()` 隔離動態光影與燈具暖夜打光 SVG＋Y 軸景深排序去背公仔（`CollectibleArt variant="figurine"`）」四層混合渲染；每間房具獨立 8 個真實家具錨點（`ROOM_SLOTS_BY_THEME`）與專屬窗戶互動熱區；支援欣賞模式⇄佈置夥伴（`Arrange Spots`）、原地無障礙彈窗選角器、**嚴格「每種角色」全站限住 1 間小屋**（跨房點選自動搬家並提示）、夜燈模式、4.5 秒派對開舞、主題魔法互動、摸摸頭／餵每日 3 份免費點心／雙語隨堂小考升親密度 Lv.1→Lv.5（含 Lv.5 專屬獎勵與成就）。
- **記憶循環、街機、安全防護與家長工具**：
  - SRS 遺忘曲線複習（`1 → 3 → 7 → 21` 天）、🩺 錯題急救診所、每日三科任務＋7 天尋寶冒險地圖、每週自動排課重點（`focusPlanner.ts`）。
  - 5 款街機（Endless Blitz、Boba Café、Fishing、Boss Battle、Tower Defense）皆具深度玩法、每日代幣上限與防刷機制，並與邏輯／自然社會一同完整接入錯題、每日任務與冒險蓋章閉環。
  - 測驗進行中切換導覽具離開確認保護（`App.tsx` `isProtectedQuizSession`）；JSON／QV1 還原具差異預覽與二次確認；`localStorage` 寫入失敗顯示可關閉警示；Service Worker 具完整 JS/CSS 與 `/art/` WebP 離線資源預快取。
  - 家長專區（模組化 `src/ui/views/parent/`：PIN 鎖與 3 錯冷卻、14 天趨勢圖、動態五大學習館完成進度、Spelling Bee 450 詞分級測驗進度與前五大常錯字源分析、每週生字／中文學校生字／Spelling List 匯入、語音速率調整與 QV1 跨裝置同步短碼）。

### 學科與專館內容規模
- **English ELA（G2–G5）**：**100 組 / 500 詞**（Stage 0–2 完成即過關，Stage 3 造句為可略過加分項＋iPad 鍵盤避讓 `useKeyboardSafeArea`）、**12 篇閱讀**、**16 組文法修補**、**4 套章節小說**、字根與修辭實驗室。
- **Spelling Bee 獨立專區（`SpellingHubView.tsx`、`SpellingStudyListView.tsx`、`SpellingDiagnosticView.tsx`）**：
  - **90 組 / 450 詞**（One Bee 160／Two Bee 190／Three Bee 100 ＋ 10 大字源拼法祕笈），全 450 詞配備獨立葉子分包之台灣繁體中文意思（`spellingZhMeanings.ts`）與 `zh-TW` 國語點讀。
  - **4 態熟悉度閉環（`spellingDiagnosticEngine.ts`）**：`✅ 考過已會`／`🟠 不熟待複習`（複習不熟單字連對 2 次自動畢業）／`👀 自己勾會`（不計入過關金盃，防偷懶）／`⬜ 還沒碰過`；單字表支援一鍵標記、可折疊 5 態篩選抽屜、**⚡ 快速分類閃卡**、**複習不熟單字**與**抽考「我會了」的字**。
  - **分級測驗／考全部（`SpellingDiagnosticView.tsx`＋`SpellingDiagnosticSvg.tsx`）**：支援「🏁 考完全部（不重複）」⇄「🩺 快速小測」、5 段每回題數上限（10–30 題記憶偏好）、**3 種中英發音模式**（雙語輔助／純英文賽場／中文考拼）、字母方塊⇄鍵盤切換、每日 120 Token 上限防刷（`SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP`），以及整級考完達 85% 拿過關金盃（+60/+90/+120 Tokens）、達 95% 升金色皇冠（再加 +30 Tokens）。
  - 另含 5 詞考前預習（Cover & Peek）、Practice ⇄ Stage Bee 發音官 5 問賽場＋詞彙選擇輪、90 秒 Spell-Off 閃電賽與家長每週考單匯入。
- **Math 動態視覺引擎（G2–G5）**：**40 個動態視覺單元**（含 G5 3D 長方體體積 `volume-prism`、分數、座標等）＋ **10 個時鐘與度量衡單元** ＋ 乘除流暢度熱力圖 ＋ 線段圖應用題。
- **繁體中文（小二～小五）**：**100 組 / 500 詞**（台灣教育部標準正字與 1:1 精確注音，預設關閉、一鍵開關 `注音：開/關`、`zh-TW` 語音朗讀＋英文／白話雙橋接）、**12 篇逐句點讀暖黃高亮閱讀**、**8 套章節故事**、部首拆字、形近字與量詞成語、聽音辨字。
- **台灣 108 課綱自然與社會探索館（`ExploreLabView.tsx`）**：**自然科學 16 單元（96 題）＋台灣社會與史地 16 單元（96 題）**，配全 `useId()` 隔離之原創互動科學與台灣地圖／歷史時間軸 SVG，並接入錯題急救診所與家長重點閉環。
- **邏輯與空間實驗室（`LogicLabView.tsx`）**：**8 個動態邏輯與 3D 空間視覺模組**。

---

## 3. 工程與品質鐵律（嚴格不可違背）

1. **單一來源與反 Slop 復用（Single Source of Truth）**
   - 所有改動一律在 React + TypeScript 專案內實作，並補齊對應 Vitest 測試；新增或更動目錄數量時，同步更新 [`tests/catalogInvariants.test.ts`](tests/catalogInvariants.test.ts)。
   - **禁止硬編碼題庫分母與未過濾 `.length`**：統計與進度分母一律從 live catalog 動態計算，分子一律經內建 ID 白名單去重計算，保證匯入舊檔或自訂題組時恆滿足 `0 <= completed <= total`。
   - **優先復用共用基礎設施**：計時器與卸載清理用 `useSafeTimers`、錯題重排佇列用 `useMasteryQueue`、彈窗無障礙用 `useDialogA11y`、分級測驗外殼用 `PlacementShell`、跨科結算用 `playerActions`、新增盲盒美術一律掛入 `CollectibleArt.tsx` 的 `PACK_RENDERER_BY_PACK_ID` `Map` 註冊表（不再堆疊 `??` 鏈）。
   - 維持 `vite.config.ts` 的 `base: './'`（GitHub Pages 子路徑相容）並透過 `public/art/` 獨立 WebP 美術資產＋`public/sw.js` PWA 離線快取交付（不再強制單檔 HTML 限制，詳見 ADR-0008）。
2. **嚴格沙盒、離線與 iPad Safari 語音／互動相容**
   - 全站 `src/` **零 `<form>`**、**零 `type="submit"`**（即使註解中也不可寫出字面 `<form` 或 `type="submit"`，避免觸發靜態掃描）。
   - **iPad Safari 語音統一出口**：`src/ui/` 內**零裸呼叫 `window.speechSynthesis`／`speechSynthesis`**，一律經 `audioService` 統一播報與防卡死管理；切頁或卸載時務必透過 `useSafeTimers` 清理所有 `setTimeout`/`setInterval` 並停止朗讀。
   - **彈窗無障礙與破壞性操作防護**：所有 Modal／Drawer 必掛載 `useDialogA11y`（Focus Trap、`Escape` 關閉、焦點還原）與 `role="dialog"` / `aria-modal="true"`；覆寫進度（JSON／QV1 還原）須先呈現差異預覽與二次確認；測驗進行中切換導覽須受 `isProtectedQuizSession` 保護；`localStorage`、Web Audio、Web Speech 與 Clipboard 皆須 `try/catch` 防護且寫入失敗須提示使用者。
   - **零執行期外部網路依賴**（所有靜態 WebP 圖檔、題庫與邏輯皆同源託管並納入 PWA 離線快取）。
3. **SVG、動畫、Hook 生命週期與效能鐵律**
   - **SVG `useId()` 隔離**：`src/ui/artwork/` 內零硬編碼靜態 `id="..."`（所有 `<linearGradient>`、`<radialGradient>`、`<clipPath>` 等皆以 `React.useId()` 隔離，並須通過雙實例併發測試）。
   - **SVG `transform` 與 CSS 動畫嚴格分離**：絕不可在同一 `<g>` 元素上同時寫 SVG `transform="translate(...)"` 與會改動 `transform` 的 CSS 動畫 class（會覆蓋位移導致元素瞬移至 `(0, 0)`）；一律拆成外層定位 `<g transform="...">`＋內層動畫 `<g className="...">`。
   - **動態無障礙**：所有新增 CSS `@keyframes` 僅動畫 GPU 合成屬性（`transform` / `opacity`），且全數納入 `src/index.css` 的 `@media (prefers-reduced-motion: reduce)`。
   - **React 純函式更新與 Hook 閉包安全**：絕不在 `setState((prev) => ...)` updater callback 內觸發另一個 `setState`、ref 修改或 timer 副作用（防 `<React.StrictMode>` 雙重副作用）；會變動的 hook options 須 mirror 到 `ref`，絕不可放入 unmount cleanup 的 `useEffect` 依賴陣列；會被同 tick 連續呼叫的狀態 hook 採 `stateRef + pure transition` 防閉包漂移。
   - **分包與美術資產預算**：所有 Vite 正式建置 JS chunk 必須 **嚴格 `< 500 kB`** 且 **0 循環分包**；獨立 2.5D 小屋 WebP 圖檔須壓縮於 **`< 250 kB`**（透過 `scripts/optimize_art.py` 產出），且不得將 `analytics.ts` 或重型題庫意外拉入首頁 entry chunk。
4. **經濟防刷、重入鎖與向下相容**
   - 所有作答按鈕、過關領獎、盲盒開盒與街機結算均須維持同步重入鎖（`answeringRef` / `completedRef` / `careLockRef`），防止單 tick 連點刷代幣。
   - 所有 `PlayerState` 新增欄位一律採選填（optional），並於 `src/core/repository.ts` 的 `sanitizePlayerState` 完成白名單清洗與 v1/v2 JSON 100% 向下相容。
5. **語文與教學正確性**
   - 繁體中文嚴格遵守**台灣教育部標準正字與 1:1 精確注音**（零簡體字、零誤標破音字、零大陸用語）。
   - 英文題目、Spelling Bee 定義與例句須 100% 原創兒童友善、零題幹洩漏（例句嚴格以 `___` 遮罩目標字）。
   - 視覺題型（數學／自然／社會）須嚴格執行防破題（`revealed === false` 時不洩漏答案標籤）。

---

## 4. 標準交付與四層 QA 工作流（每次改動皆遵守）

> 執行細節與標準命令見自訂 Skill **`questvault-delivery`**。

### Step 0：討論與設計對齊
- 有多選方案、邊界規則或 UX 取捨時，先用 `ask_question` 選擇題確認，大改動可搭配 `/plan` 或 `/grill-me`（大型多階段任務使用 `/goal`）。

### Layer 1：自動化規則、Fuzz 與 UI 回歸測試
- 補齊核心邏輯單元測試（含邊界值、v1/v2 JSON 往返、惡意竄改清洗與數學反算 Fuzz）與 `happy-dom` React Testing Library 回歸測試（`tests/ui/`）。
- 通過靜態檢查、型別檢查與全量 Vitest：
  ```bash
  npx tsc --noEmit \
    && ! rg -n '<form\b|type="submit"' src/ \
    && ! rg -n 'id="[^"$]+' src/ui/artwork/ \
    && ! rg -n 'window\.speechSynthesis|\bspeechSynthesis\b' src/ui/ \
    && npm test
  ```

### Layer 2：獨立白盒稽核（強制歸零門檻）
- 每次核心或 UI 改動完成後，派出獨立 **`research` 子代理**逐檔稽核：
  - 狀態不變性、資料遷移／向下相容、經濟防刷／保底可達性與重入鎖
  - 統計分母動態化與白名單去重一致性（`analytics.ts` vs `ParentView.tsx`）
  - 教學內容正確性（台灣教育部正字注音／108 課綱／數學公式／英文詞性字源）
  - SVG `useId()` 隔離、SVG `transform` 與 CSS 動畫分離、Hook 卸載清理依賴、React 純函式更新、零循環分包與首頁懶載入邊界
- **硬門檻**：若發現任何客觀缺陷，全數修補並追加回歸測試後進行 Pass-2 複核，直到達成 **`0 Objective Bugs — PASS`**。

### Layer 3 & Final Gate：建置分包、WebP 預算、多裝置實機與目視截圖
- 執行正式分包建置（確認所有 JS chunk `< 500 kB`、所有小屋 WebP `< 250 kB` 且 0 循環分包）與多裝置煙霧測試（涵蓋 iPad `1024px`、Mobile `390px`、Desktop `1280px`，驗證嚴格單一 `<h1>`、零橫向溢位、0 `console.error` 與 2.5D WebP 實載）：
  ```bash
  npm run build && python3 e2e/smoke.py --dist dist
  ```
- **iPad 實機截圖目視檢查**：凡涉及 UI／視覺／SVG／美術資產改動，必於 Playwright iPad (`1024px @2x`) 擷取真實畫面並以 `view_file` 目視確認無破版、無重疊、無重複圖示與視覺層次清晰。

### Step 4：推送部署與線上驗證
- 提交語意化 commit 並 `git push origin main`。
- 依精確 `headSha` 追蹤 `.github/workflows/deploy-pages.yml`（不盲信 `--limit 1`），確認 `build`（含 CI 內建之 `< 500 kB` JS / `< 250 kB` WebP 守門與 Python Playwright 多裝置 E2E 關卡）與 `deploy` 雙 Job 全數綠燈。
- 以 `curl -sI https://epoche.github.io/questvault/ | head -n 5` 確認回應 **`HTTP/2 200`** 後，再以繁體中文向使用者回報完整成果與連結。

---

## 5. 常用指令與關鍵文件索引

```bash
npm ci               # 乾淨安裝相依套件
npx tsc --noEmit     # TypeScript 全量靜態型別檢查
npm test             # 執行 Vitest 全量測試（核心、Fuzz、UI 回歸）
npm run build        # 產出 GitHub Pages 正式版（dist/，自動注入 PWA 快取清單）
python3 scripts/optimize_art.py --src <in> --dst <out.webp>   # 壓縮 1600×900 繪本 WebP 資產
python3 e2e/smoke.py --dist dist                              # 三裝置實機與 WebP 資產驗收
```

- `tests/catalogInvariants.test.ts` — 全站題庫／盲盒／成就總數單一真相
- `tests/ui/uiRegressions.test.tsx` / `tests/ui/wave2UxAndAudio.test.tsx` / `tests/ui/wave3Ui.test.tsx` / `tests/ui/wave4Ui.test.tsx` — `happy-dom` UI、Audio、街機、整合與 SVG 隔離回歸測試
- `src/core/playerActions.ts` & `src/ui/SessionRouter.tsx` — 純函式跨科結算器與 32 種任務懶載入路由
- `src/ui/hooks/useSafeTimers.ts` / `useMasteryQueue.ts` / `useDialogA11y.ts` — 共用生命週期計時器、錯題佇列與彈窗無障礙 Hooks
- `src/ui/components/PlacementShell.tsx` & `src/ui/views/parent/` — 統一分級測驗外殼與模組化家長檢視室子面板
- `src/ui/artwork/CollectibleArt.tsx` — 48 包 / 390 隻盲盒 O(1) `Map` 渲染註冊表（含 `variant="figurine"` 去背公仔模式）
- `public/art/rooms/*.webp` & `src/ui/artwork/CritterRoomArt.tsx` — 8 間 2.5D 立體繪本小屋 WebP 與混合動態光影引擎
- `e2e/smoke.py` — Playwright 多裝置與 WebP 資產煙霧腳本（已接入 CI 必過關卡）
- `vite.config.ts` — 葉子分包與 PWA JS/CSS/WebP 自動預快取設定（`base: './'`）
- `.github/workflows/deploy-pages.yml` — GitHub Pages 自動測試、`< 500 kB` JS / `< 250 kB` WebP 守門、Playwright E2E 與部署流程
- `DESIGN.md` / `GLOSSARY.md` / `docs/adr/` — 設計系統、領域詞彙與架構決策紀錄
