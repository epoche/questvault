# QuestVault — 專案背景、工程鐵律與標準開發工作流（AGENTS.md）

> **溝通與雙語分流原則**：與使用者互動、提問、報告與家長檢視室一律使用**繁體中文（台灣用語）**；孩子端預設為**英文為主雙語（`childUiLanguage: 'en-bilingual'`）**以貼合美國長大小四學習者，並提供頂欄一鍵切換**全台灣繁中沉浸模式（`'zh-TW'`）**。中文文案講求自然口語、兒童友善，嚴禁簡體字、中國大陸慣用語（例如：禁用「單詞」「摸底」「清倉」「點擊」「生詞」「錯題本」，改用「單字／詞彙」「快速小測」「考完全部」「點選」「生字語詞」「錯題訂正本」；使用「搜尋」「預設」「重設」「篩選」「圖鑑」）以及生硬英翻中腔調（例如 UI 避免用「覆蓋率」，改用「已考過／完成進度」）。
>
> **主動思考與先提案鐵律（最高優先）**：凡涉及新功能、架構調整、多模組連動、重構，或有潛在盲區／延伸價值時，**思考範圍必須包括但不限於使用者明確提到的事項**——應主動盤點盲區、邊界風險、體驗與經濟平衡及高價值延伸，**必要時可突破或修改現有軟體框架**；**在開始寫程式前**，一律先提出你的想法、建議、替代取捨與待確認問題（優先以 `ask_question` 選擇題對齊），確認後再動手實作。僅針對極明確的單純改字或單行 Bug 才直接修改。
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
- **主動思考、敢於突破框架、先提案再動手原則**：
  - 思考範圍**包括但不限於**使用者列出的需求；遇到新功能、多模組連動、架構重構或潛在盲區時，先主動分析完整影響、提出突破現有框架的更好做法、延伸建議與關鍵取捨，並用 `ask_question` 選擇題對齊後再動手；極單純明確的改字或單行 Bug 則可直接修復。

---

## 2. 目前專案現況（以 `tests/catalogInvariants.test.ts` 為單一真相）

### 年級主分類與共用核心系統
- **全站 5 年級分級架構（直通台灣國一）**：底層擴充為 `DifficultyTier = 1 | 2 | 3 | 4 | 5`（零存檔遷移風險），全站呈現為 **Grade 2（小二）／Grade 3（小三）／Grade 4（小四）／Grade 5（小五）／Grade 6（小六）**，支援三年後返台直銜國一。
- **統一 Token 經濟與盲盒集卡**：**58 包共 470 隻**原創盲盒（48 包 / 390 隻經典 SVG 盲盒 `src/core/packs.ts`、`packsPhase2D/6/8.ts` ＋ **10 包 / 80 隻繪本典藏系列** `src/core/packsStorybook.ts`、`packsStorybookWave2.ts`、`packsStorybookWave3.ts`：`台灣夜市點心繪本`、`寶島森林與文化繪本`、`台灣環島風景繪本`、`世界甜點童話繪本`、`日本四季物語繪本`、`星月天文神話繪本`、`美國國家公園繪本`、`深海珊瑚王國繪本`、`台灣節慶與童玩繪本`、`經典童話與音樂盒繪本`，每包 35 Tokens、一抽三享「3:4 全幅水彩閃卡＋雙語注音／國英語點讀翻面百科＋無白邊水彩頭像與小屋公仔」），搭配 **22 款水彩珍珠箔立體卡包（`public/art/packs/*.webp`，經典 12 款＋繪本 10 款，3 階尺寸／工藝）**、全入口防誤觸繪本確認彈窗（`ConfirmOpenPackModal`）、3 階段互動撕包儀式（`PackOpeningModal`）、6 階實體微傾閃卡框（`CollectibleCardFrame`，Common → Uncommon → Rare → Epic → Legendary → Chroma）與 14 種暖可可水彩風向量粒子特效（`SparkleParticles.tsx`）；具備 **Soft Pity 保底機制**（Epic+／Legendary+ 獨立保底計數器）、單開／5 連開、開盒前圖鑑預覽與集齊獎勵、重複卡 3→1 合成閃卡（Shiny）、5→1 進階融合、星塵許願（Star Dust）、每包皇冠徽章、**47 項成就**（`src/core/achievements.ts`）。
- **精品市集、硬殼圖鑑 Vault 與我的盲盒小屋 5.0**：
  - 全站採用純台灣繁體中文圓潤排版（`PingFang TC`／`Noto Sans TC`）、**雙館分流精品盲盒市集**（預設進入 `🎨 繪本典藏館` 10 大主題精品櫥窗，一鍵切換 `✨ 經典盲盒館` 48 包 8 大分類＋每頁 12 包分頁載入，支援跨雙館中英文即時角色／卡包搜尋與 **48 經典包台灣繁中搜尋別稱** `src/core/packSearchAliases.ts`、「隱藏已集齊 / 只看買得起」快速篩選）與精裝硬殼活頁本風格 Vault；Vault 支援 24 張分頁載入（Show More／Show All）、可折疊融合工坊、中英文即時搜尋、可疊加 **`只看已擁有 Owned`** 開關、iPad `1024px` 單排對齊之 6 色**可複選稀有度過濾**與 3 段排序（預設／稀有度高→低／數量多→少）、最愛 6 格展示架、獨立 3D 翻面鑑賞彈窗（`StorybookCardInspectModal`），以及已入住卡片的 `住在 {emoji} {小屋}` 標籤。
  - **8 間 2.5D 立體繪本袖珍小屋（`public/art/rooms/*.webp`，`1600×900` 每張 `< 250 kB`）**＋**28 件去背水彩繪本擺飾（`public/art/decor/*.webp`，每張 `< 50 kB`，含 12 件基礎＋4 件 7 天尋寶限定＋12 件精品傢俱工坊雙幣解鎖）**＋**80 隻繪本典藏去背水彩公仔（`public/art/figurines/*.webp`，每張 `< 35 kB`）**：採「WebP 2.5D 主場景＋`useId()` 隔離動態光影與燈具暖夜打光 SVG＋接地陰影外層錨定之去背水彩擺飾＋Y 軸景深排序公仔（經典 390 隻採模切壓克力立牌底座、繪本典藏 80 隻採零白邊全透水彩立體公仔，皆具 `ambientMood` 日／夜環境光融合）」四層混合渲染；每間房具獨立 8 個真實家具錨點（`ROOM_SLOTS_BY_THEME`）與專屬窗戶互動熱區；支援欣賞模式⇄佈置夥伴（`Arrange Spots`）、每房最多 3 組佈置快照（`roomShop.ts`）、每日小屋委託（`critterDailyQuest.ts`）、純離線拍立得 PNG 明信片（`RoomPostcardExporter.ts`）、純離線 Web Audio 暖音盒（`ambientSound.ts`）、原地無障礙彈窗選角器、**嚴格「每種角色」全站限住 1 間小屋**（跨房點選自動搬家並提示）、夜燈模式、4.5 秒派對開舞、主題魔法互動、摸摸頭／餵每日 3 份免費點心／**雙語隨堂小考＋繪本夥伴小百科跨語出題**（`critterPopQuiz.ts`，80 隻繪本夥伴自動出題跨語防破題小百科並提供中文選項 `zh-TW` 朗讀，英文單字依權威 `partOfSpeech` 配對同詞性誘答）升親密度 Lv.1→Lv.5（含 Lv.5 專屬獎勵與成就）。
- **每週黃金把關考卷、記憶循環、街機、安全防護與 6 分頁家長檢視室**：
  - **每週黃金把關考卷系統（`src/core/exam/`、`WeeklyExamView.tsx`、`PrintableExamModal.tsx`、`ExamAiImportModal.tsx`）**：依本週實學與常錯自動出全新不重複題目（含 **370 題考卷專用保留題庫** 100% 覆蓋 185 個靜態單元 Pool A/B、不限時考前常錯複習卷、預設 20 題／15 分鐘／80% 過關／95% 皇冠正式限時考卷、每週限領 1 次防通膨獎勵 `+40 代幣 +15 星塵 / 皇冠 +15 星塵`、每日重考上限 2 次、OneStudy+ 盲區三層防線含 AI Prompt/JSON 補題與家長口述評分、以及 A4 雙軌列印防洩題設計）。
  - SRS 遺忘曲線複習（`1 → 3 → 7 → 21` 天）、🩺 錯題急救診所、每日任務板（`TodayMissionBoard` ＋ 週一～週五智慧排課 `scheduleGenerator.ts` ＋ 週六日緩衝區與順延出處徽章 ＋ 年級縮放防刷代幣 ＋ Test-Out 跳級測驗）、7 天尋寶冒險地圖、每週自動排課重點（`focusPlanner.ts`）。
  - 5 款街機（Endless Blitz、Boba Café、Fishing、Boss Battle、Tower Defense）皆具深度玩法、每日代幣上限與防刷機制，並與邏輯／自然社會一同完整接入錯題、每日任務與冒險蓋章閉環。
  - 測驗進行中切換導覽具離開確認保護（`App.tsx` `isProtectedQuizSession`）；JSON／QV1 還原具差異預覽與二次確認；`localStorage` 寫入失敗顯示可關閉警示；Service Worker 具完整 JS/CSS 與 `/art/` WebP 離線資源預快取。
  - **家長檢視室 6 分頁架構（`src/ui/views/parent/`：總覽／OneStudy+／每週排課／每週考卷／學習紀錄／設定）**：
    - PIN 鎖（預設國中數學題門禁＋可自訂 4 位數 PIN 鎖與 3 錯冷卻）、家長陪練防盲點（`assisted` 標記＋待獨立複驗佇列 `soloCheck.ts`）、**2 年長週期彈性趨勢儀表板**（`dailyLedger.ts`，支援 14 天／1 月／2 月／1 季／半年／1 年／自訂起訖與 QuestVault／OneStudy+ 雙軌圖表）、動態五大學習館完成進度、動態 Spelling Bee **460 詞**分級測驗進度與前五大常錯字源分析。
    - **返台 3 年銜接中樞 & OneStudy+ 專頁（`ParentExternalCoursesPanel.tsx`、`externalCourses.ts`、`externalCourseTemplates.ts`）**：內建 115 學年度南一／康軒／翰林 3 出版社共 **114 冊小二～小六官方實名課綱**（小二含生活、小三～小六含國語／數學／自然／社會，康軒與翰林 16 冊社會皆具真實 108 課綱單元名，配對引擎正規化 `臺→台`）與通用範本（含小五小六速記卡，於打卡彈窗與家長端直覺可見）；支援 60 秒小老師語音講解（IndexedDB `voiceMemoStore.ts`）、3 層保底 +3 天延遲驗收（內建配對／自訂抽考卡／30 秒盲考語音）、返台目標日與現實緩衝藍圖（扣假期與返台前緩衝，動態估算每週建議堂數與超前／落後警示）、以及「**先前已上過（`priorCompleted`）**」單堂／含前全完成／整冊批次標記（計入完課進度並自動跳過未來排課，但零代幣、零抽考、零趨勢與週報汙染）。
    - **每週學習總覽報告（`WeeklyReportModal.tsx`、`weeklyReport.ts`）**：彙整本週完成度與延後／週末緩衝明細、下週課表、OneStudy+ 返台進度、弱點雷達與**第 5 節本週把關考卷紀錄**，支援 A4 列印 PDF、郵件 App（`mailto:`）、LINE 純文字複製與 **三層安全強化 Google Apps Script 背景直寄**（程式碼鎖死 `ALLOWED_TO` 收件白名單＋24 碼 `webhookSecret` 驗證＋每日上限 5 封／強制 `[QuestVault 週報] ` 主旨前綴＋Google 未驗證提醒 FAQ），另含每週生字／中文學校生字／Spelling List 匯入、語音速率調整與 QV1 跨裝置同步短碼。

### 學科與專館內容規模
- **English ELA（G2–G6）**：**112 組 / 560 詞**（Stage 0–2 完成即過關，Stage 3 造句為可略過加分項＋iPad 鍵盤避讓 `useKeyboardSafeArea`）、**20 篇閱讀**、**23 組文法修補**、**5 套章節小說**（含小六《The Lighthouse Cipher》）、**20 組字根**與**18 組修辭實驗室**（獨立 `subject-english-g6-exp` 分包）。
- **Spelling Bee 獨立專區（`SpellingHubView.tsx`、`SpellingStudyListView.tsx`、`SpellingDiagnosticView.tsx`）**：
  - **92 組 / 460 詞**（One Bee 160／Two Bee **200**［含 2 組易混同音字 Homophone Twins］／Three Bee 100 ＋ 10 大字源拼法祕笈），全 460 詞配備獨立葉子分包之台灣繁體中文意思（`spellingZhMeanings.ts`，退役舊字獨立置於 `LEGACY_SPELLING_ZH_MEANINGS` 回退表）、`zh-TW` 國語點讀、**精準重音音節標示（`splitSyllablesWithStress`＋169 詞多音節覆寫）** 與**中文反查搜尋**。
  - **4 態熟悉度閉環（`spellingDiagnosticEngine.ts`）**：`✅ 考過已會`／`🟠 不熟待複習`（複習不熟單字連對 2 次自動畢業）／`👀 自己勾會`（不計入過關金盃，防偷懶）／`⬜ 還沒碰過`；單字表支援一鍵標記、可折疊 5 態篩選抽屜、**⚡ 快速分類閃卡**、**複習不熟單字**與**抽考「我會了」的字**。
  - **分級測驗／考全部（`SpellingDiagnosticView.tsx`＋`SpellingDiagnosticSvg.tsx`）**：支援「🏁 考完全部（不重複）」⇄「🩺 快速小測」、5 段每回題數上限（10–30 題記憶偏好）、**3 種中英發音模式**（雙語輔助／純英文賽場／中文考拼）、字母方塊⇄鍵盤切換、每日 120 Token 上限防刷（`SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP`），以及整級考完達 85% 拿過關金盃（+60/+90/+120 Tokens）、達 95% 升金色皇冠（再加 +30 Tokens）。
  - 另含 5 詞考前預習（Cover & Peek）、Practice ⇄ Stage Bee 發音官 5 問賽場＋詞彙選擇輪、90 秒 Spell-Off 閃電賽與家長每週考單匯入。
- **Math 動態視覺引擎（G2–G6）**：**56 個動態視覺單元 / 224 唯一技能**（含 G3–G4 幾何／分數／圓形圖／大數與小六 10 單元、全站教科書直式疊分數 `MathText` / `SvgFraction`、獨立 `artwork-math` 分包，以及全 56 單元**台灣 108 課本雙語術語對照** `mathZhTerms.ts`）＋ **13 個時鐘與度量衡單元**（含小六指針夾角、公噸／公頃／公畝與排水法體積）＋ 乘除流暢度熱力圖 ＋ 線段圖應用題。
- **繁體中文（小二～小六）**：**112 組 / 560 詞**（台灣教育部標準正字與 1:1 精確注音，預設關閉、一鍵開關 `注音：開/關`、`zh-TW` 語音朗讀＋英文／白話雙橋接）、**20 篇逐句點讀暖黃高亮閱讀**（含小六文言／成語故事）、**10 套章節故事**、**28 組部首拆字（140 唯一字）**、**20 組句型重組**、**20 組形近字**（高混淆同偏旁／同音誘答）、**35 組量詞成語（量詞 14＋成語 21）**、聽音辨字（小六擴充獨立拆包 `subject-chinese-g6-exp`）。
- **台灣 108 課綱自然與社會探索館（`ExploreLabView.tsx`）**：**自然科學 25 單元（150 題）＋台灣社會與史地 24 單元（144 題）**（涵蓋水溶液酸鹼、動物繁殖、聲音樂器、防鏽防黴、台灣史前、清代水圳信仰、憲法與兒童權利公約及小六 10 單元），配全 `useId()` 隔離之原創互動科學與台灣地圖／歷史時間軸 SVG，並接入錯題急救診所與家長重點閉環。
- **邏輯與空間實驗室（`LogicLabView.tsx`）**：**8 個動態邏輯與 3D 空間視覺模組**。

---

## 3. 工程與品質鐵律（嚴格不可違背）

1. **單一來源與反 Slop 復用（Single Source of Truth）**
   - 所有改動一律在 React + TypeScript 專案內實作，並補齊對應 Vitest 測試；新增或更動目錄數量時，同步更新 [`tests/catalogInvariants.test.ts`](tests/catalogInvariants.test.ts)。
   - **禁止硬編碼題庫分母與未過濾 `.length`**：統計與進度分母一律從 live catalog 動態計算，分子一律經內建 ID 白名單去重計算，保證匯入舊檔或自訂題組時恆滿足 `0 <= completed <= total`；UI 標題與提示亦不得寫死舊題庫總數（如 `450 詞`）。
   - **優先讀取權威結構欄位，避免脆弱 Regex 猜測**：若資料模型已有權威欄位（如 `WordItem.partOfSpeech`），必直接讀取而非以定義文字 Regex 推猜；英文多音節重音、中文破音字等例外情境一律維護明確覆寫白名單（如 `EXPLICIT_STRESS_INDEX`）。
   - **新增資料欄位必驗 UI 消費出口（反 Dead Feature）**：凡為資料結構新增內容欄位（如 `starterFlashcards` 與 `pairedQuestHint` 共存），須確認不會被上層判斷式短路隱藏，並於實際 UI 元件呈現且以 `happy-dom` 測試鎖定可見性。
   - **退役題目／舊字移入 `LEGACY_*` 回退表**：替換或升級既有單字／題目時，將舊鍵抽離至獨立 `LEGACY_*` 回退字典，維持活躍字典與現行題庫嚴格 1:1（零多餘鍵）同時保有 100% 舊存檔向下相容。
   - **優先復用共用基礎設施**：計時器與卸載清理用 `useSafeTimers`、錯題重排佇列用 `useMasteryQueue`、彈窗無障礙用 `useDialogA11y`、分級測驗外殼用 `PlacementShell`、跨科結算用 `playerActions`、新增盲盒美術一律掛入 `CollectibleArt.tsx` 的 `PACK_RENDERER_BY_PACK_ID` `Map` 註冊表（不再堆疊 `??` 鏈）。
   - 維持 `vite.config.ts` 的 `base: './'`（GitHub Pages 子路徑相容）並透過 `public/art/` 獨立 WebP 美術資產＋`public/sw.js` PWA 離線快取交付（不再強制單檔 HTML 限制，詳見 ADR-0008）。
2. **嚴格沙盒、離線、本機密鑰隔離與 iPad Safari 互動相容**
   - 全站 `src/` **零 `<form>`**、**零 `type="submit"`**（即使註解中也不可寫出字面 `<form` 或 `type="submit"`，避免觸發靜態掃描）。
   - **iPad Safari 語音統一出口**：`src/ui/` 內**零裸呼叫 `window.speechSynthesis`／`speechSynthesis`**，一律經 `audioService` 統一播報與防卡死管理；切頁或卸載時務必透過 `useSafeTimers` 清理所有 `setTimeout`/`setInterval` 並停止朗讀。
   - **本機密鑰全路徑清零與外掛腳本安全**：所有本機機密（`parentPinHash`、`weeklyReportEmailConfig.webhookUrl`、`webhookSecret`）須在 **所有匯出路徑**（`repository.ts` 的 JSON／QV1 匯出 **以及** `AppErrorBoundary.tsx` 緊急匯出與損毀 JSON regex fallback）一律剔除，並於還原時經 `mergePreservedLocalSecurity` 保留本機密鑰、忽略外來不明密鑰。動態產生的 Google Apps Script 必鎖死 `ALLOWED_TO`（收件人不在白名單一律明確拒絕，不可靜默改寄）、核對 24 碼 `SECRET_TOKEN`、清除主旨 `\r\n` 並強制 `[QuestVault 週報] ` 前綴與每日上限 5 封，且於單元測試以沙盒實跑 `doPost` 驗證。
   - **彈窗無障礙、Live Drafts 與 iPad 捲動安全**：所有 Modal／Drawer 必掛載 `useDialogA11y`（Focus Trap、`Escape` 關閉、焦點還原）與 `role="dialog"` / `aria-modal="true"`；表單型 Modal 開啟時將已儲存值載入 draft 後，預覽與送出**一律以 live draft 為準（絕不 fallback 回已清空的 `saved*`）**；含長程式碼或折疊教學的 Modal 抽屜必加 `max-h-[58vh] overflow-y-auto` 防 iPad 橫向（`768px`）裁切；覆寫進度（JSON／QV1 還原）須先呈現差異預覽與二次確認；測驗進行中切換導覽須受 `isProtectedQuizSession` 保護；`localStorage`、Web Audio、Web Speech 與 Clipboard 皆須 `try/catch` 防護且寫入失敗須提示使用者。
   - **零執行期外部網路依賴**（除了家長主動設定之自建 Apps Script Webhook 寄信動作外，全站靜態 WebP 圖檔、題庫與邏輯皆同源託管並納入 PWA 離線快取）。
3. **SVG、動畫、字體、Hook 生命週期與效能鐵律**
   - **SVG `useId()` 隔離與靜態掃描**：`src/ui/artwork/` 內零硬編碼靜態 `id="..."`（所有 `<linearGradient>`、`<radialGradient>`、`<clipPath>` 等皆以 `React.useId()` 隔離並須通過雙實例併發測試）；因靜態規則 `! rg -n 'id="[^"$]+' src/ui/artwork/` 亦會命中字面 `data-testid="..."`，`src/ui/artwork/` 內測試掛點一律用語意 `data-*` 屬性（如 `data-decor-prop`、`data-pack-texture`、`data-particle-kind`、`data-variant`、`data-ambient-mood`）。
   - **SVG `transform`、零高度漸層、接地陰影與 DOM 精簡**：絕不可在同一 `<g>` 元素上同時寫 SVG `transform="translate(...)"` 與會改動 `transform` 的 CSS 動畫 class（會覆蓋位移導致元素瞬移至 `(0, 0)`）；一律拆成外層定位 `<g transform="...">`＋內層動畫 `<g className="...">`，且接地接觸陰影須錨定在動畫 `<g>` 外層；對純水平（`y1 === y2`）或純垂直（`x1 === x2`）SVG `<line>` 套用 `<linearGradient>` 時**必指定 `gradientUnits="userSpaceOnUse"`**（否則預設 `objectBoundingBox` 高度／寬度為 0 會導致線段在實機完全隱形，由 `tests/designSystemGuard.test.ts` 永久守門）；高頻重複之 SVG 裝飾元素須合併 `<path>`（如卡包壓紋線條）並以 `React.memo` 包覆（`PackEnvelopeArt`、`VectorParticleSvg`、`CelebrationBurstLayer`）。
   - **iOS Safari Web Audio 恢復與 Canvas 2D 離線合成鐵律**：長駐或循環 Web Audio（如 `ambientSound.ts`）須同時處理 `'suspended'` 與 iOS Safari 非標準 `'interrupted'` 狀態，非同步 `ctx.resume()` 恢復後須驗單調 `sessionToken` 補發首音（已停播必中止防鬼音），且每個短生命週期 `OscillatorNode` 皆掛 `onended` 斷開節點；純離線 Canvas 2D 合成（如 `RoomPostcardExporter.ts`）繪製非方形去背 WebP 必比照 SVG `xMidYMid meet` 以 `Math.min(boxW/natW, boxH/natH)` 等比縮放，序列化 DOM `<svg>` 必鎖定專屬語意容器（如 `[data-room-critter-art] svg`，防誤抓 Lucide 裝飾圖示）並以 `data:image/svg+xml;charset=utf-8,...` 避開跨源與 Blob 競態，動態使用者字串必截斷並傳入第 4 參數 `maxWidth` 防壓過右側徽章。
   - **動態無障礙與 `useReducedMotionConfig()`**：Motion 元件讀取減少動態偏好時一律使用 **`Boolean(useReducedMotionConfig())`**，嚴禁裸用 `useReducedMotion()`（其在單一 JS Realm 內全域快取 `matchMedia`，會讓測試的 `window.matchMedia` mock 失效造成假通過）；測試時須以 `<MotionConfig reducedMotion="always">` 包覆並同時驗證「立即完成揭曉」與「裝飾特效已關閉」。所有新增 CSS `@keyframes` 僅動畫 GPU 合成屬性（`transform` / `opacity`），全數納入 `src/index.css` 的 `@media (prefers-reduced-motion: reduce)`，且 `display: none` 須獨立限縮於純裝飾 class（絕不可誤傷角色或卡片）。
   - **台灣繁中字體純淨度**：全站繁中顯示字體（`--qv-font-display`）嚴禁將日文字型（如 `'Hiragino Maru Gothic ProN'`，於 iPadOS 僅有 Regular W4）排在 `'PingFang TC'` 之前，避免漢字混雜日系異體字與假粗體「勒索信感」；一律直通 `'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei'`。
   - **React 純函式更新、Hook 閉包與常駐彈窗零爆雷**：絕不在 `setState((prev) => ...)` updater callback 內觸發另一個 `setState`、ref 修改或 timer 副作用（防 `<React.StrictMode>` 雙重副作用）；會變動的 hook options 須 mirror 到 `ref`，絕不可放入 unmount cleanup 的 `useEffect` 依賴陣列；同 tick 連續呼叫的狀態 hook 採 `stateRef + pure transition` 防閉包漂移；常駐掛載於根節點的彈窗（如 `PackOpeningModal`）須以當前項目物件參考（`entry === activeEntry`）鍵值化內部揭曉狀態（並以 `resetKey={activeEntry}` 同步重設卡片翻面狀態），防止第二次開啟或連抽同卡時出現殘影；卡片外圍爆發粒子須採超橢圓外廓避開卡面，並置於 3D 翻卡層之後（`z-20`）避免被 perspective 遮擋。
4. **繪本美術統一與分級 WebP 資產管線（ADR-0008）**
   - **Style-Reference 鎖定、5–6 併發上限與動態找縫切割**：新增小屋場景、去背擺飾、全幅繪本卡、去背公仔或卡包紋理時，生圖必以既有繪本小屋（如 `public/art/rooms/strawberry-cafe.webp`）作為風格參考（`ImagePaths`），統一採用水彩筆觸＋暖可可深棕墨線（`#5C4033`／`#4A3426`）；單批次平行呼叫 `generate_image` 上限控制於 **5–6 張**防配額限流；2-up 橫幅公仔拼圖切圖時須以**垂直前景投影最小值自動偵測安全切縫**（不可寫死 `50%` 對半切，避免截斷鼻尖、翅膀或鬚尾）。
   - **2D 角色融入 2.5D 小屋與雙館市集 12 包門檻**：經典 390 隻角色透過 `CollectibleArt variant="figurine"` 採「微暖白模切貼紙邊框＋立體蜂蜜橡木底座（閃卡金色）＋`ambientMood` 日／夜環境光融合」；繪本典藏 80 隻角色則直接以專屬透明去背水彩公仔（`public/art/figurines/*.webp`）無縫站立並隨 `ambientMood` 融入日／夜環境光。雙館市集預設館 `🎨 繪本典藏館` 目前 10 包、`MARKET_PAGE_SIZE = 12`，未來擴充超過 12 包時將自動啟用分頁，屆時可補上主題次分類膠囊（如台灣文化／世界地理／自然海洋／童話奇幻）。
   - **去背內孔清理、雙底色品管與 `800×450` 空間不重疊測試**：透明去背 WebP 擺飾與公仔除了外圍 Flood-fill，須同步清理封閉枝幹／手把內部的低飽和亮白孔洞，且絕不可只在白底檢查，須以「深靛夜色（`#1E1B4B`）＋暖木色」雙底色 QA 聯絡表驗證無殘邊光暈；8 間小屋的擺飾座標與接地陰影皆須通過 `tests/phase6B.test.ts` 的 `800×450` 邊界裁切（`<= 450`）與兩兩不重疊自動測試。
   - **分包紅線、221 張 WebP 單一來源守門與 CI 同步**：Vite 正式建置所有 JS chunk 須嚴格 **`< 500 kB`**、**`shared-core < 80 kB`**、**`index < 380 kB`**（0 循環分包，不得將 `analytics.ts` 或重型題庫引擎拉入共用核心／首頁 entry）；221 張獨立 WebP（22 款卡包一律共用 `ALL_CLASSIC_PACK_TEXTURES` 單一來源）預算為 **8 間小屋 `public/art/rooms/*.webp`（`1600×900`、`< 250 kB`）**、**3 幅旗艦繪本場景 `public/art/scenes/*.webp`（`1200×675`、`< 200 kB`）**、**28 件擺飾 `public/art/decor/*.webp`（強制帶 Alpha、長邊 `240px`、`< 50 kB`）**、**22 款卡包 `public/art/packs/*.webp`（經典 8 主類＋4 季節鹹食 `360×480`／繪本 10 款 `480×720`、`< 50 kB`）**、**80 張全幅繪本卡 `public/art/cards/*.webp`（`540×720`、`< 75 kB`）**、**80 隻去背水彩公仔 `public/art/figurines/*.webp`（`288×288`、強制帶 Alpha、`< 35 kB`）**，由 `vite.config.ts` 自動遞迴雜湊注入 `dist/sw.js` 離線快取；`tests/storybookPacks.test.ts` 與 `tests/designSystemGuard.test.ts` 永久守門 WebP 檔頭／Alpha／零孤兒／CI 同步與暖可可輪廓線。
   - **聯絡表先覽、CSS `!important` 禁令與 `./art/` 子路徑安全**：大批量美術或教學 SVG 調整前，先產出全量聯絡表（透明去背資產必採深靛夜色＋暖木色雙底色）一次目視排查再動手；`src/index.css` 嚴禁對裸 `input, textarea, select` 寫全域 `font-size: 16px !important`（防誤傷 `text-xl`～`text-3xl` 大字答題框，一律限縮於 sub-16px utility class 並由 `tests/designSystemGuard.test.ts` 永久封鎖）；`src/` 內所有美術路徑一律使用相對路徑 `./art/...`（嚴禁前導斜線 `/art/...` 防 GitHub Pages 子路徑 404），疊加於互動元件上的水彩背景與漸層遮罩必加 `pointer-events-none`。
   - **實機幾何防重疊、跨 OS 字體安全緩衝與真實資料壓力 E2E 鐵律**：僅檢查 `scrollWidth <= innerWidth` 無法攔截 `min-w-0` flex 容器內部的按鈕重疊，`happy-dom` 無法計算真實 Flexbox 幾何位置，且 Linux CI Chromium 字體比 Mac/iPad/Windows 窄 8–15%；`e2e/smoke.py` 必須對 **`390×844`、`768×1024`、`1024×768`、`1280×800`** 四視口同時執行「**全 `<header>` 兩兩防碰撞＋桌面群組間 `>= 16px`（手機 `>= 6px`）跨 OS 字體緩衝**」、「**Home／Market／Vault／Parent 4 條重點工具列防碰撞**」、「**展開 `[role="menu"]` 下拉選單垂直清距與視口邊界檢查**」、「**手機 `390px` 關鍵卡片防擠壓換行驗證**」、「**真實重度玩家壓力資料輪（4 位數代幣＋可領成就紅點徽章＋長名字＋EN／中文雙模式）**」，以及「**數學計算紙／中文米字格 Canvas 真實畫筆拖曳與語音造句回放鈕驗證**」，並納入每次 CI 守門；Playwright 截圖腳本注入 `localStorage['questvault.player.v1']` 必含 `version: 1`（防觸發損毀存檔鎖），且拍 `full_page=True` 前必先 `window.scrollTo(0, 0)` 防 `sticky` 頂欄浮在畫面中央。
5. **經濟防刷、Write-Read 閉環、零數據汙染與向下相容**
   - 所有作答按鈕、過關領獎、盲盒開盒與街機結算均須維持同步重入鎖（`answeringRef` / `completedRef` / `careLockRef`），防止單 tick 連點刷代幣。
   - **Write-Read 閉環鐵律（反「只存不讀」半套功能）**：凡新增任何持久化資料欄位或 IndexedDB 媒體寫入（如 `voiceMemoId`、`corruptRawBackup`、`parentRecoveryHash`），必須在同一個交付週期內完成對應的 UI 讀取／播放／匯出出口並納入 Vitest 與 E2E 驗證，絕不可只寫入不提供消費介面。
   - **免考／先前已上過（`priorCompleted`／`skipped`）零數據汙染與寶箱防刷**：不寫偽造 `completedAt`（絕不汙染 `dailyLedger.ts`、近 8 週步調、週報本週堂數與歸檔紀錄）；當日任務寶箱（`canClaimChest`）必驗 **`realDoneTodayCount > 0`**，避免純由家長標記免考意外解鎖當日免費寶箱；批次標記絕不覆寫孩子真實完成（`completedAt`）與家長手動略過（`skipped`）的課。
   - **`PlayerState` 新欄位雙點同步與單調安全鐵律**：所有 `PlayerState` 新增欄位一律採選填（optional），並須**同時**在 `src/core/repository.ts`（`sanitizePlayerState`）與 `src/core/stateMerge.ts`（`mergePlayerStates`）完成同源白名單清洗與深拷貝隔離，確保 v1/v2 JSON 與雙向合併 100% 向下相容；任何每日／每週限領日期戳或次數（如 `dailyCritterQuestClaimDate`、`weeklyGoal.redeemedWeekKey`）必單調合併防舊機洗重領；快照保存可選布林開關（如 `roomCozyLights`）必以 `Boolean(...)` 顯式落盤，避免套用日光快照時無法關閉夜燈。
6. **語文、數學精度與教學正確性（含 `tests/contentQualityGuard.test.ts` 永久守門）**
   - 繁體中文嚴格遵守**台灣教育部標準正字與 1:1 精確注音**（零簡體字、零誤標破音字、零大陸用語）；凡進行台灣課綱關鍵字配對或搜尋比對時，必正規化 **`臺 → 台`** 以防漏配。
   - 英文題目、Spelling Bee 定義與例句須 100% 原創兒童友善、零題幹洩漏（例句嚴格以 `___` 遮罩目標字、動態英文題幹必正確區分 `a` / `an` 冠詞、修辭題 `highlightPhrase` 必為 `passage` 子字串且不在作答前洩漏正解、語源祕笈 `exampleWords` 須與現行詞庫同步）；搜尋框提示之範例關鍵字必實際命中至少一筆資料。
   - 視覺與動態數學題型（數學／時鐘度量衡／自然／社會）須嚴格執行防破題（`revealed === false` 時不洩漏答案標籤），並避免 IEEE-754 浮點雜訊（如改用精確整數係數運算而非 `(h + m / 60) * 30`）。

---

## 4. 標準交付與四層 QA 工作流（每次改動皆遵守）

> 執行細節與標準命令見自訂 Skill **`questvault-delivery`**。

### Step 0：主動思考、突破框架與先提案對齊
- 凡涉及新功能、架構調整、多模組連動、重構或潛在盲區時，思考範圍**包括但不限於**使用者提到的事項，必要時勇於提出突破或重構現有軟體框架的方案；**動手改程式前**先提出想法、建議、風險分析與待確認問題（優先以 `ask_question` 選擇題對齊，大改動可搭配 `/plan` 或 `/grill-me`，大型多階段任務使用 `/goal`）。僅極單純明確的小修字或單行 Bug 可直接處理。

### Layer 1：自動化規則、Fuzz 與 UI 回歸測試
- 補齊核心邏輯單元測試（含邊界值、v1/v2 JSON 往返、惡意竄改清洗、外掛腳本沙盒實跑與數學反算 Fuzz）與 `happy-dom` React Testing Library 回歸測試（`tests/ui/`）。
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
  - 狀態不變性、資料遷移／向下相容、本機密鑰全路徑清零（含 `AppErrorBoundary`）、經濟防刷（含 `realDoneTodayCount > 0` 寶箱保護）／保底可達性與重入鎖
  - 統計分母動態化與白名單去重一致性（`analytics.ts` vs `ParentView.tsx`）以及 `priorCompleted`／`skipped` 零數據汙染
  - 教學內容正確性（台灣教育部正字注音／108 課綱／數學公式／英文詞性字源）
  - SVG `useId()` 隔離、SVG `transform` 與 CSS 動畫分離、`useReducedMotionConfig()` 與無日文字型插隊、常駐彈窗零爆雷／Live Drafts 無殘影／iPad 捲動不裁切、800×450 擺飾邊界不重疊與 221 張 WebP 精確檔名一致、設計系統暖可可輪廓一致性、Hook 卸載清理依賴、React 純函式更新、零循環分包與首頁懶載入邊界
- **硬門檻**：若發現任何客觀缺陷，全數修補並追加回歸測試後進行 Pass-2 複核，直到達成 **`0 Objective Bugs — PASS`**。

### Layer 3 & Final Gate：建置分包、221 張 WebP 預算、多裝置實機與目視截圖
- 執行正式分包建置（確認所有 JS chunk `< 500 kB`、0 循環分包，以及 221 張 WebP 全數符合預算且寫入 `dist/sw.js` 離線快取：8 間小屋 `< 250 kB`、3 幅場景 `< 200 kB`、28 件擺飾 `< 50 kB`、22 款卡包 `< 50 kB`、80 張全幅卡 `< 75 kB`、80 隻公仔 `< 35 kB`）與四視口煙霧測試（涵蓋 iPad 橫向 `1024px`、iPad 直向 `768px`、Mobile `390px`、Desktop `1280px`，驗證嚴格單一 `<h1>`、零橫向溢位、全 `<header>` 兩兩幾何防碰撞、真實壓力存檔＋成就紅點＋EN/中文切換＋展開選單清距、0 `console.error` 與繪本 WebP 實載）：
  ```bash
  npm run build && python3 e2e/smoke.py --dist dist
  ```
- **雙底色去背與實機截圖目視檢查**：凡新增透明去背 WebP，必先以深靛夜色（`#1E1B4B`）＋暖木色雙底色 QA 聯絡表驗證無殘邊光暈；凡涉及 UI／視覺／SVG／美術資產改動，必於 Playwright 擷取真實畫面（涵蓋 iPad `1024px`、手機 `390px` 與桌機 `1280px`；若涉及頂欄／工具列／選單，必以**非零成就徽章＋多位數代幣的真實存檔**與**選單展開態**截圖）並以 `view_file` 目視確認無破版、無裁切、無重疊與視覺層次清晰。

### Step 4：推送部署與線上驗證
- 提交語意化 commit，推送前先 `git fetch origin`；若遠端 `main` 已有其他視窗的新提交，一律先 `git rebase origin/main`並於變基後的完整程式庫重跑全量測試＋建置＋Playwright 煙霧測試，確認綠燈才 `git push origin main`。
- 依精確 `headSha` 追蹤 `.github/workflows/deploy-pages.yml`（不盲信 `--limit 1`），確認 `build`（含 CI 內建之 `< 500 kB` JS、221 張 WebP 精確檔名與預算守門，以及 Python Playwright 四視口幾何＋壓力 E2E 關卡）與 `deploy` 雙 Job 全數綠燈。
- 以 `curl -sI https://epoche.github.io/questvault/ | head -n 5`（以及任何新增的 `/art/.../*.webp` 路徑）確認回應 **`HTTP/2 200`** 後，再以繁體中文向使用者回報完整成果與連結。

---

## 5. 常用指令與關鍵文件索引

```bash
npm ci               # 乾淨安裝相依套件
npx tsc --noEmit     # TypeScript 全量靜態型別檢查
npm test             # 執行 Vitest 全量測試（核心、Fuzz、UI 回歸）
npm run build        # 產出 GitHub Pages 正式版（dist/，自動注入 PWA 快取清單）
python3 scripts/optimize_art.py --src <in> --dst <out.webp>   # 壓縮 1600×900 繪本 WebP 資產
python3 e2e/smoke.py --dist dist                              # 四視口實機與 WebP 資產驗收
```

- `DESIGN.md` & `src/ui/designTokens.ts` & `tests/designSystemGuard.test.ts` — QuestVault Design System v2.0（三軌暖繪本水彩風格、語意色票、台灣繁中字型與 SVG 零黑線自動守門）
- `tests/catalogInvariants.test.ts` — 全站題庫／盲盒／成就總數單一真相（58 包 470 隻、G2–G6 全科目錄）
- `tests/contentQualityGuard.test.ts` — 永久內容與品質守門員（零簡體／大陸用語、1:1 教育部注音、防破題、a/an 與浮點精度 Fuzz、搜尋範例自檢、語源範例同步、臺/台配對等價與零舊總數回流）
- `tests/wave3Grade6Expansion.test.ts` & `tests/wave4Upgrades.test.ts` — 小六五大銜接模組、數學 56 單元雙語術語對照、Spelling Bee 92 組/460 詞重音與中文反查、繪本小百科隨堂考與 48 經典包中文別稱回歸測試
- `tests/phase6B.test.ts` & `tests/storybookPacks.test.ts` — 小屋 800×450 邊界裁切、兩兩擺飾不重疊、10 大繪本主題 1:1 教育部注音與全站 221 張實體 WebP 檔名／二進位／CI 同步驗證
- `tests/priorCompletedAndEmailSecurity.test.ts` & `tests/ui/priorCompletedAndEmailSecurityUi.test.tsx` — OneStudy+ 先前已上過零汙染／當日寶箱防刷、三層強化 Apps Script 沙盒實跑與緊急備份密鑰遮罩回歸測試
- `tests/grade6Wave1.test.ts` / `tests/grade6Wave2.test.ts` / `tests/grade6Wave3.test.ts` — 小六數學 8,000 題 Fuzz、小六自然社會、小六國語文言與小六英文全量驗證
- `tests/ui/uiRegressions.test.tsx` / `tests/ui/wave2UxAndAudio.test.tsx` / `tests/ui/wave3Ui.test.tsx` / `tests/ui/wave4Ui.test.tsx` / `tests/ui/storybookCards.test.tsx` — `happy-dom` UI、Audio、街機、整合、繪本翻卡、Reduced Motion 與 SVG 隔離回歸測試
- `src/core/playerActions.ts` & `src/ui/SessionRouter.tsx` — 純函式跨科結算器與 32 種任務懶載入路由
- `src/core/externalCourses.ts` / `src/core/externalCourseTemplates.ts` / `src/core/dailyLedger.ts` / `src/core/weeklySchedule.ts` / `src/core/weeklyReport.ts` — OneStudy+ 114 冊官方課綱、返台 3 年藍圖、2 年彈性趨勢、週排課與三層安全每週報告引擎
- `src/ui/hooks/useSafeTimers.ts` / `useMasteryQueue.ts` / `useDialogA11y.ts` — 共用生命週期計時器、錯題佇列與彈窗無障礙 Hooks
- `src/ui/components/PlacementShell.tsx` / `src/ui/components/WeeklyReportModal.tsx` / `src/ui/views/parent/` — 統一分級測驗外殼、A4 PDF／三層安全寄信報告彈窗與 6 分頁模組化家長檢視室
- `src/ui/components/CollectibleCardFrame.tsx` & `src/ui/artwork/SparkleParticles.tsx` — 6 階實體微傾閃卡框與 14 種暖可可水彩向量粒子／超橢圓爆發特效
- `src/ui/artwork/CollectibleArt.tsx` — 58 包 / 470 隻盲盒 O(1) `Map` 渲染註冊表（經典 390 隻模切立牌底座＋繪本典藏 80 隻透明去背水彩公仔，皆含 `ambientMood` 日夜融合）
- `public/art/{rooms,scenes,decor,packs,cards,figurines}/*.webp` & `src/ui/artwork/CritterRoomArt.tsx` — 8 間 2.5D 小屋、3 幅旗艦繪本場景、28 件去背擺飾、22 款水彩卡包紋理、80 張全幅繪本卡、80 隻去背公仔與混合動態光影引擎
- `e2e/smoke.py` — Playwright 多裝置與 WebP 資產煙霧腳本（已接入 CI 必過關卡）
- `vite.config.ts` — 葉子分包與 PWA JS/CSS/WebP 自動遞迴預快取設定（`base: './'`）
- `.github/workflows/deploy-pages.yml` — GitHub Pages 自動測試、`< 500 kB` JS / 221 張 WebP 精確檔名預算守門、Playwright E2E 與部署流程
- `DESIGN.md` / `GLOSSARY.md` / `docs/adr/` — 設計系統、領域詞彙與架構決策紀錄
