/**
 * Wave 3 — Return-to-Taiwan Math-Zh Word Problem Bridge (G4–G6 · 42 Units)
 *
 * Isolated in lazy leaf chunk `subject-math-wave3` (zero impact on main `index` bundle).
 * Translates US English G4–G6 math stems into authentic Taiwan monthly-exam Traditional Chinese
 * wording (打七五折、加兩成、基準量與比較量、分數餘數、排水法、無蓋容器、往返平均速率、四象限等)
 * while preserving live dynamic numbers and maintaining strict anti-spoiler safety.
 */

export interface MathZhUnitExamBrief {
  /** Authentic Taiwan 108 monthly-exam keyword chips shown in 台灣月考中文題 mode */
  examKeywordsZh: readonly string[];
  /** Anti-spoiler Taiwan exam reading strategy tip (never reveals computed answer) */
  examTipZh: string;
  /** Taiwan exam question frame prefix if stem is purely symbolic */
  symbolicLeadZh: string;
}

export interface MathZhWordProblemBridge {
  zhPrompt: string;
  examKeywordsZh: readonly string[];
  examTipZh: string;
}

export const MATH_ZH_UNIT_EXAM_BRIEFS: Record<string, MathZhUnitExamBrief> = {
  // ── Grade 4 (Tier 3) ────────────────────────────────────────────────────────
  'math-t3-factors-primes': {
    examKeywordsZh: ['因數與倍數', '質數與合數', '整除判定'],
    examTipZh: '審題關鍵：先確認題目問的是「因數（比原數小或相等）」還是「倍數（比原數大或相等）」！',
    symbolicLeadZh: '【台灣月考審題】判斷下列因數、倍數或質數問題：',
  },
  'math-t3-fraction-ops': {
    examKeywordsZh: ['同分母分數加減', '帶分數與假分數', '化為最簡分數'],
    examTipZh: '審題關鍵：分母相同時只加減分子，答案若是假分數記得看題目是否要換成帶分數。',
    symbolicLeadZh: '【台灣月考審題】計算下列同分母分數問題：',
  },
  'math-t3-word-problems': {
    examKeywordsZh: ['兩步驟應用題', '先乘除後加減', '剩餘與總和'],
    examTipZh: '審題關鍵：先圈出「全部有幾個、每組幾個、還剩下多少」，分成兩步驟列算式。',
    symbolicLeadZh: '【台灣月考審題】依題意列出兩步驟算式求解：',
  },
  'math-t4-area-model': {
    examKeywordsZh: ['面積模型乘法', '分配律拆解', '多位數乘法'],
    examTipZh: '審題關鍵：把兩位數拆成「十位＋個位」，分別相乘再把各區塊加總。',
    symbolicLeadZh: '【台灣月考審題】運用面積模型拆解計算下列乘積：',
  },
  'math-t4-decimals': {
    examKeywordsZh: ['一位小數與十分位', '小數大小比較', '小數加減'],
    examTipZh: '審題關鍵：小數加減務必先對齊「小數點」，再從最右邊一位開始算！',
    symbolicLeadZh: '【台灣月考審題】計算下列一位小數問題：',
  },
  'math-t3-rounding-big': {
    examKeywordsZh: ['四捨五入法', '取概數到萬位／千位', '大數估算'],
    examTipZh: '審題關鍵：找準指定位數的「右邊那一位」判斷是否進位，後面各位全補 0。',
    symbolicLeadZh: '【台灣月考審題】依指定位數取概數：',
  },
  'math-t3-units': {
    examKeywordsZh: ['公里公尺換算', '公斤公克與公升毫升', '單位大轉小與小轉大'],
    examTipZh: '審題關鍵：先確認是「大單位換小單位（用乘）」還是「小單位換大單位（用除）」。',
    symbolicLeadZh: '【台灣月考審題】完成下列長度、重量或容量單位換算：',
  },
  'math-g4-large-numbers-tw': {
    examKeywordsZh: ['萬位與億位', '每四位一撇讀法', '大數加減'],
    examTipZh: '審題關鍵：台灣以「四位一節（個、萬、億）」分組，和英文三位一撇（thousand / million）不同喔！',
    symbolicLeadZh: '【台灣月考審題】辨識億、萬位值並完成大數計算：',
  },
  'math-g4-quadrilaterals': {
    examKeywordsZh: ['平行四邊形與梯形', '兩雙對邊平行', '菱形與長方形性質'],
    examTipZh: '審題關鍵：台灣 108 課綱定義「梯形＝只有一雙對邊平行」，先看清圖形邊長與平行記號！',
    symbolicLeadZh: '【台灣月考審題】依四邊形邊角特徵判斷圖形：',
  },
  'math-t1-symmetry': {
    examKeywordsZh: ['線對稱圖形', '對稱軸條數', '對稱點與對稱邊'],
    examTipZh: '審題關鍵：沿對稱軸對摺後左右必須完全重合，正多邊形有幾條邊就有幾條對稱軸。',
    symbolicLeadZh: '【台灣月考審題】判斷線對稱圖形與對稱軸數量：',
  },
  'math-t3-two-digit-mult': {
    examKeywordsZh: ['二位數乘以二位數', '直式進位', '估算檢驗'],
    examTipZh: '審題關鍵：先估大概範圍（例如 30×40），算完直式再核對個位數字是否合理。',
    symbolicLeadZh: '【台灣月考審題】計算下列二位數乘法應用題：',
  },
  'math-t3-frac-times-whole': {
    examKeywordsZh: ['分數的整數倍', '真分數與帶分數乘法', '單位量'],
    examTipZh: '審題關鍵：分數乘以整數時，分母保持不變，分子乘以整數（帶分數可先拆整數與分數部分）。',
    symbolicLeadZh: '【台灣月考審題】計算下列分數乘以整數問題：',
  },
  'math-t4-decimal-ops': {
    examKeywordsZh: ['二位小數加減', '百分位對齊', '生活金額找零'],
    examTipZh: '審題關鍵：整數後面記得補「.00」對齊百分位，借位減法要特別小心！',
    symbolicLeadZh: '【台灣月考審題】計算下列二位小數問題：',
  },
  'math-g4-rounding-triangles': {
    examKeywordsZh: ['無條件進入法', '無條件捨去法', '三角形內角和 180°', '折線圖'],
    examTipZh: '審題關鍵：載人租車／裝箱常用「無條件進入法」，買東西夠不夠常用「無條件捨去法」！',
    symbolicLeadZh: '【台灣月考審題】運用概數三法、三角形內角和或折線圖作答：',
  },

  // ── Grade 5 (Tier 4) ────────────────────────────────────────────────────────
  'math-t4-pro-word-probs': {
    examKeywordsZh: ['多步驟混合應用題', '平均數與總量', '比較量推理'],
    examTipZh: '審題關鍵：把題目每個已知條件先標上單位，一步步求出中間量再算最終答案。',
    symbolicLeadZh: '【台灣月考審題】分析多步驟條件並求出答案：',
  },
  'math-t4-angle-measure': {
    examKeywordsZh: ['量角器雙圈刻度', '平角 180° 與周角 360°', '未知角反推'],
    examTipZh: '審題關鍵：先看角的邊對準內圈 0° 還是外圈 0°，再判斷它是銳角（<90°）或鈍角（>90°）！',
    symbolicLeadZh: '【台灣月考審題】量測或推算未知角度：',
  },
  'math-t4-line-plots': {
    examKeywordsZh: ['分數點線圖', '最大值與最小值差', '總長統計'],
    examTipZh: '審題關鍵：每一個「×」代表一筆資料，先數清楚同數值有幾個點再加總或求全距。',
    symbolicLeadZh: '【台灣月考審題】判讀分數統計圖並回答問題：',
  },
  'math-g4-polygon-area': {
    examKeywordsZh: ['平行四邊形底×高', '三角形底×高÷2', '梯形（上底+下底）×高÷2'],
    examTipZh: '審題關鍵：「底」和「高」一定要互相垂直！不要把斜邊長度誤當成高喔。',
    symbolicLeadZh: '【台灣月考審題】計算平行四邊形、三角形或梯形面積：',
  },
  'math-g4-percent-pie': {
    examKeywordsZh: ['百分率與圓形圖', '打折（七五折＝75%）', '加兩成（＋20%）'],
    examTipZh: '審題關鍵：台灣考試「打七五折」是付原價的 75%（少 25%）；「打八折」是 80%；「一成」＝10%！',
    symbolicLeadZh: '【台灣月考審題】計算百分率、折扣或圓形圖比例：',
  },
  'math-t4-coord-grid': {
    examKeywordsZh: ['數對 (x, y)', '先橫（右）再直（上）', '坐標平移距離'],
    examTipZh: '審題關鍵：讀數對永遠「先看橫軸 x，再看縱軸 y」，別把順序寫反囉！',
    symbolicLeadZh: '【台灣月考審題】判讀方格坐標位置與移動距離：',
  },
  'math-g5-decimal-ops': {
    examKeywordsZh: ['小數乘以整數', '小數點位數移動', '購物總價計算'],
    examTipZh: '審題關鍵：先當作整數相乘，最後數清楚乘數共有幾位小數再點回小數點。',
    symbolicLeadZh: '【台灣月考審題】計算下列小數四則應用題：',
  },
  'math-g5-unlike-fractions': {
    examKeywordsZh: ['異分母分數加減', '通分找最小公倍數', '約分最簡分數'],
    examTipZh: '審題關鍵：先找兩個分母的最小公倍數通分，分子也記得同乘相同倍數，最後別忘約分！',
    symbolicLeadZh: '【台灣月考審題】先通分再計算下列異分母分數：',
  },
  'math-g5-volume-prisms': {
    examKeywordsZh: ['長方體體積＝長×寬×高', '複合形體切割填補', '容積與排水法'],
    examTipZh: '審題關鍵：不規則複合形體可用「橫切、直切或補滿再扣掉」，排水法看水面「上升的高度」！',
    symbolicLeadZh: '【台灣月考審題】計算立體體積或容器容積：',
  },
  'math-g5-order-of-ops': {
    examKeywordsZh: ['整數四則運算', '括號優先、先乘除後加減', '結合律與分配律'],
    examTipZh: '審題關鍵：由左而右掃描，先算小括號，再算乘除，最後算加減，善用分配律可大幅簡化！',
    symbolicLeadZh: '【台灣月考審題】依四則運算規則計算下列算式：',
  },
  'math-g5-coord-patterns': {
    examKeywordsZh: ['規律與數列', '輸入輸出關係式', '坐標直線規律'],
    examTipZh: '審題關鍵：先觀察相鄰兩項「每次加多少或乘幾倍」，用前兩組坐標驗證你的規律！',
    symbolicLeadZh: '【台灣月考審題】找出數對或數列規律並推算未知項：',
  },
  'math-g5-multi-step-ratios': {
    examKeywordsZh: ['單位量（單價／速率）', '歸一法', '多步驟比例推算'],
    examTipZh: '審題關鍵：先算出「1 份（或 1 小時／1 公斤）是多少」，再乘上目標數量最不容易出錯！',
    symbolicLeadZh: '【台灣月考審題】先求單位量再完成推算：',
  },
  'math-g5-frac-mult-mixed': {
    examKeywordsZh: ['分數×分數', '帶分數先換假分數', '被乘數×真分數會變小'],
    examTipZh: '審題關鍵：分子乘分子、分母乘分母，先交叉約分最輕鬆；乘以小於 1 的真分數，積會比原數小！',
    symbolicLeadZh: '【台灣月考審題】計算下列分數乘法或帶分數應用題：',
  },
  'math-g5-decimal-mult-units': {
    examKeywordsZh: ['小數×小數', '公頃／公畝／平方公里', '公噸與公斤換算'],
    examTipZh: '審題關鍵：1 公噸＝1000 公斤、1 公頃＝100 公畝＝10000 平方公尺，先記熟進率再移小數點！',
    symbolicLeadZh: '【台灣月考審題】計算小數乘法或生活中的大單位換算：',
  },

  // ── Grade 6 (Tier 5) ────────────────────────────────────────────────────────
  'math-g6-prime-factors': {
    examKeywordsZh: ['質因數分解', '短除法與樹狀圖', '標準分解式'],
    examTipZh: '審題關鍵：從最小質數 2、3、5、7 依序除起，直到商也是質數為止，確認全部因數都是質數！',
    symbolicLeadZh: '【台灣月考審題】完成質因數分解或次方計算：',
  },
  'math-g6-gcd-lcm': {
    examKeywordsZh: ['最大公因數（平分／剪最大正方形）', '最小公倍數（同時相遇／拼最小正方形）'],
    examTipZh: '審題關鍵：「分裝、切最大塊」找最大公因數；「下次同時出發、拼成最小正方形」找最小公倍數！',
    symbolicLeadZh: '【台灣月考審題】判斷公因數或公倍數情境並求解：',
  },
  'math-g6-fraction-divide': {
    examKeywordsZh: ['分數除法（乘以倒數）', '包含除與等分除', '除以真分數商會變大'],
    examTipZh: '審題關鍵：除號變乘號、除數變倒數；先確認誰是被除數（總量），誰是除數（每份量）！',
    symbolicLeadZh: '【台灣月考審題】計算下列分數除法應用題：',
  },
  'math-g6-decimal-divide': {
    examKeywordsZh: ['小數除法', '商取概數到小數第一位', '餘數小數點對齊原被除數'],
    examTipZh: '審題關鍵：小數除法求餘數時，餘數的小數點要對齊「原本還沒移動前」的被除數小數點！',
    symbolicLeadZh: '【台灣月考審題】計算小數除法並依要求取商或餘數：',
  },
  'math-g6-ratios-proportions': {
    examKeywordsZh: ['比與比值', '最簡單整數比', '按比例分配'],
    examTipZh: '審題關鍵：按比例分配時，先算出「總份數（前項＋後項）」，求出 1 份代表多少再各自乘回去！',
    symbolicLeadZh: '【台灣月考審題】運用比與比值或比例分配求解：',
  },
  'math-g6-circles-sectors': {
    examKeywordsZh: ['圓周長＝直徑×3.14', '圓面積＝半徑×半徑×3.14', '扇形圓心角比例'],
    examTipZh: '審題關鍵：先圈起來題目給的是「直徑」還是「半徑」！算扇形周長時別漏加兩條半徑喔。',
    symbolicLeadZh: '【台灣月考審題】以圓周率 π ≈ 3.14 計算圓或扇形問題：',
  },
  'math-g6-speed-distance-time': {
    examKeywordsZh: ['距離＝速率×時間', '時速／分速／秒速換算', '單位統一'],
    examTipZh: '審題關鍵：先統一時間與距離單位（例如分鐘換小時、公里換公尺），再套速率三公式！',
    symbolicLeadZh: '【台灣月考審題】計算速率、時間或距離應用題：',
  },
  'math-g6-prisms-cylinders': {
    examKeywordsZh: ['柱體體積＝底面積×高', '圓柱與三角柱', '比例尺與縮放圖'],
    examTipZh: '審題關鍵：先看底面是三角形、梯形還是圓形，算出底面積再乘柱高；比例尺要統一成公分換算！',
    symbolicLeadZh: '【台灣月考審題】計算角柱、圓柱體積或縮放比例尺問題：',
  },
  'math-g6-base-compare': {
    examKeywordsZh: ['基準量與比較量', '打七五折／加兩成', '母子和與母子差'],
    examTipZh: '審題關鍵：「比誰多／是的幾倍」後面那個對象就是基準量（當作 1）！打七五折＝原價×0.75、加兩成＝原價×1.2。',
    symbolicLeadZh: '【台灣月考審題】找出基準量（1）與比較量並求解：',
  },
  'math-g6-algebra-patterns': {
    examKeywordsZh: ['未知數列式（x）', '雞兔同籠／年齡差不變', '規律推理'],
    examTipZh: '審題關鍵：年齡問題抓住「兩人年齡差永遠不變」；未知數列式移項時記得加減互逆、乘除互逆！',
    symbolicLeadZh: '【台灣月考審題】列出等式或找出規律解出未知數：',
  },
  'math-g6-frac-remainder-sectors': {
    examKeywordsZh: ['分數除法餘數（剩幾杯 vs 剩幾公升）', '扇形周長＝弧長＋2×半徑', '複合圓面積'],
    examTipZh: '審題關鍵：小六大魔王！剩下的「量」＝「剩下幾份 × 每份容量」；算扇形周長千萬別忘記加上兩條半徑！',
    symbolicLeadZh: '【台灣月考審題】審題辨別分數餘數單位或扇形複合圖形：',
  },
  'math-g6-volume-surface-thick': {
    examKeywordsZh: ['有厚度容器（長寬各減 2×壁厚）', '無蓋容器（高只減 1×壁厚）', '柱體表面積'],
    examTipZh: '審題關鍵：無蓋容器內部高只減「1 個底厚」，有蓋才減「2 個厚」；排水法只看水面上升高度！',
    symbolicLeadZh: '【台灣月考審題】計算無蓋／有厚度容器容積或柱體表面積：',
  },
  'math-g6-speed-ratio-trees': {
    examKeywordsZh: ['追趕與相向問題', '往返平均速率（總距離÷總時間）', '成正比判定', '封閉植樹／和差問題'],
    examTipZh: '審題關鍵：平均速率絕對不能直接把兩個速率相加除以 2，必須用「來回總距離 ÷ 總時間」！',
    symbolicLeadZh: '【台灣月考審題】分析速率追趕、正比關係、植樹或和差問題：',
  },
  'math-g6-negatives-quadrants': {
    examKeywordsZh: ['負數與數線', '絕對值（到原點距離）', '四象限坐標（I～IV）'],
    examTipZh: '審題關鍵：數線上越往左邊數越小（-8 < -3）；絕對值代表距離恆 ≥ 0；四象限從右上逆時針數！',
    symbolicLeadZh: '【台灣月考審題】判斷負數大小、絕對值或四象限坐標：',
  },
};

interface PhraseRule {
  re: RegExp;
  replace: string | ((...args: string[]) => string);
}

/**
 * Deterministic phrase translator that preserves live dynamic numbers, fractions, units,
 * currency, percentages, and coordinates while turning US math stems into natural
 * Taiwan monthly-exam Traditional Chinese wording (strictly zero answer leakage).
 */
const PHRASE_RULES: readonly PhraseRule[] = [
  // Percent discount / markup Taiwan exam conventions
  { re: /\b25%\s*off\b/gi, replace: '打七五折（減價 25%）' },
  { re: /\b20%\s*off\b/gi, replace: '打八折（減價 20%）' },
  { re: /\b15%\s*off\b/gi, replace: '打八五折（減價 15%）' },
  { re: /\b30%\s*off\b/gi, replace: '打七折（減價 30%）' },
  { re: /\b10%\s*off\b/gi, replace: '打九折（減價 10%）' },
  { re: /\b(\d+)%\s*off\b/gi, replace: '減價 $1%' },
  { re: /\b20%\s*(?:more|markup|higher|increase)\b/gi, replace: '加兩成（增加 20%）' },
  { re: /\b10%\s*(?:more|markup|higher|increase)\b/gi, replace: '加一成（增加 10%）' },
  { re: /\b30%\s*(?:more|markup|higher|increase)\b/gi, replace: '加三成（增加 30%）' },
  { re: /\b(\d+)%\s*(?:more|higher|increase|markup)\b/gi, replace: '增加 $1%' },
  { re: /\b(\d+)%\s*(?:less|lower|decrease)\b/gi, replace: '減少 $1%' },
  // Open-top / thick container / water displacement (排水法 / 無蓋容器)
  { re: /\bopen-top\s+(?:rectangular\s+)?(?:box|tank|container)\b/gi, replace: '無蓋長方體容器' },
  { re: /\bclosed\s+(?:rectangular\s+)?(?:box|tank|container)\b/gi, replace: '有蓋長方體容器' },
  { re: /\bwall\s*thickness\b/gi, replace: '容器壁厚' },
  { re: /\bwalls?\s+(?:are\s+)?(\d+(?:\.\d+)?)\s*(cm|m)\s*thick\b/gi, replace: '壁厚 $1 $2' },
  { re: /\bwater\s+level\s+rises\b/gi, replace: '水面上升（排水法）' },
  { re: /\bsubmerged\b/gi, replace: '完全沉入水中' },
  // Fraction division remainder (分數除法餘數)
  { re: /\bhow\s+many\s+full\s+(cups?|bags?|bottles?|jars?|boxes?)\b/gi, replace: '最多可以裝滿幾份（杯／袋）' },
  { re: /\bhow\s+much\s+(?:[a-z]+\s+){0,3}(?:is|are|was|were)\s+left\s*over\b/gi, replace: '還剩下多少量（注意單位）' },
  { re: /\bremainder\b/gi, replace: '餘數' },
  // Sector / circle / geometry
  { re: /\bsector\s+perimeter\b/gi, replace: '扇形周長（弧長＋兩條半徑）' },
  { re: /\bperimeter\s+of\s+the\s+sector\b/gi, replace: '扇形周長（弧長＋兩條半徑）' },
  { re: /\bcentral\s+angle\b/gi, replace: '圓心角' },
  { re: /\bcircumference\b/gi, replace: '圓周長' },
  { re: /\bsurface\s+area\b/gi, replace: '表面積' },
  { re: /\bbase\s+area\b/gi, replace: '底面積' },
  { re: /\bvolume\b/gi, replace: '體積／容積' },
  { re: /\barea\b/gi, replace: '面積' },
  { re: /\bperimeter\b/gi, replace: '周長' },
  { re: /\bdiagonal\b/gi, replace: '對角線' },
  { re: /\bdiameter\b/gi, replace: '直徑' },
  { re: /\bradius\b/gi, replace: '半徑' },
  { re: /\bparallelogram\b/gi, replace: '平行四邊形' },
  { re: /\btrapezoid\b/gi, replace: '梯形' },
  { re: /\btriangular\s+prism\b/gi, replace: '三角柱' },
  { re: /\bcylinder\b/gi, replace: '圓柱' },
  { re: /\brectangular\s+prism\b/gi, replace: '長方體' },
  { re: /\btriangle\b/gi, replace: '三角形' },
  { re: /\brectangle\b/gi, replace: '長方形' },
  { re: /\bsquare\b/gi, replace: '正方形' },
  // Speed / catch-up / trees / ratio / negative numbers
  { re: /\baverage\s+speed\b/gi, replace: '平均速率（總距離÷總時間）' },
  { re: /\bcatch\s+up\b/gi, replace: '追上（追趕問題）' },
  { re: /\bdirectly\s+proportional\b/gi, replace: '成正比' },
  { re: /\bcircular\s+(?:track|pond|path|park)\b/gi, replace: '封閉圓形步道／池塘' },
  { re: /\babsolute\s+value\b/gi, replace: '絕對值' },
  { re: /\bquadrant\b/gi, replace: '象限' },
  { re: /\bcoordinate\s+plane\b/gi, replace: '坐標平面' },
  { re: /\bnumber\s+line\b/gi, replace: '數線' },
  { re: /\bprime\s+factorization\b/gi, replace: '質因數分解' },
  { re: /\bGCF\b/g, replace: '最大公因數' },
  { re: /\bLCM\b/g, replace: '最小公倍數' },
  { re: /\bround\s+up\b/gi, replace: '無條件進入法' },
  { re: /\bround\s+down\b/gi, replace: '無條件捨去法' },
  { re: /\bround\s+to\s+the\s+nearest\b/gi, replace: '四捨五入到' },
  { re: /\bsale\s+price\b/gi, replace: '特價（售價）' },
  { re: /\boriginal\s+price\b/gi, replace: '原價（基準量）' },
  { re: /\bbase\s+quantity\b/gi, replace: '基準量' },
  { re: /\bcomparison\s+quantity\b/gi, replace: '比較量' },
  // Common question stems & units
  { re: /\bWhat\s+is\s+the\s+value\s+of\b/gi, replace: '計算下列算式的值：' },
  { re: /\bWhat\s+is\s+the\b/gi, replace: '請問下列何者為' },
  { re: /\bWhat\s+is\b/gi, replace: '請問結果是多少：' },
  { re: /\bFind\s+the\b/gi, replace: '求' },
  { re: /\bCalculate\b/gi, replace: '計算' },
  { re: /\bSimplify\b/gi, replace: '化簡' },
  { re: /\bSolve\s+for\b/gi, replace: '解出未知數' },
  { re: /\bHow\s+many\b/gi, replace: '共有多少' },
  { re: /\bHow\s+much\b/gi, replace: '共有多少' },
  { re: /\bHow\s+long\b/gi, replace: '需要多久／多長' },
  { re: /\bHow\s+far\b/gi, replace: '距離多遠' },
  { re: /\baltogether\b/gi, replace: '合起來共' },
  { re: /\bin\s+all\b/gi, replace: '總共' },
  { re: /\bleft\s+over\b/gi, replace: '還剩下' },
  { re: /\bkilometers?\b/gi, replace: '公里' },
  { re: /\bmeters?\b/gi, replace: '公尺' },
  { re: /\bcentimeters?\b/gi, replace: '公分' },
  { re: /\bliters?\b/gi, replace: '公升' },
  { re: /\bmilliliters?\b/gi, replace: '毫升' },
  { re: /\bkilograms?\b/gi, replace: '公斤' },
  { re: /\bgrams?\b/gi, replace: '公克' },
  { re: /\bhectares?\b/gi, replace: '公頃' },
  { re: /\bmetric\s+tons?\b/gi, replace: '公噸' },
  { re: /\bhours?\b/gi, replace: '小時' },
  { re: /\bminutes?\b/gi, replace: '分鐘' },
  { re: /\bseconds?\b/gi, replace: '秒' },
  { re: /\bdegrees?\b/gi, replace: '度' },
];

export function hasMathZhWordProblemBridge(unitId: string): boolean {
  return Object.prototype.hasOwnProperty.call(MATH_ZH_UNIT_EXAM_BRIEFS, unitId);
}

/**
 * Builds a Taiwan monthly-exam Traditional Chinese reading bridge for any G4–G6 Math prompt.
 * Guarantees live numbers/fractions are preserved verbatim and NEVER leaks the answer.
 */
export function buildMathZhWordProblemBridge(
  unitId: string,
  promptText: string,
): MathZhWordProblemBridge {
  const brief = MATH_ZH_UNIT_EXAM_BRIEFS[unitId] ?? {
    examKeywordsZh: ['台灣月考審題', '列式推理'],
    examTipZh: '審題關鍵：先圈出已知數字、單位與最後要問的目標，再決定運算順序！',
    symbolicLeadZh: '【台灣月考審題】計算下列數學問題：',
  };

  let translated = promptText.trim();
  const hasCjkAlready = /[\u4E00-\u9FFF]/.test(translated);

  if (!hasCjkAlready) {
    for (const rule of PHRASE_RULES) {
      if (typeof rule.replace === 'string') {
        translated = translated.replace(rule.re, rule.replace);
      } else {
        translated = translated.replace(rule.re, rule.replace);
      }
    }
    // If prompt was mostly symbolic (e.g. "3/4 × 2/5 = ?") without English words matched, prepend clear TW lead
    if (!/[\u4E00-\u9FFF]/.test(translated)) {
      translated = `${brief.symbolicLeadZh} ${translated}`;
    } else {
      translated = `【台灣月考中文審題】${translated}`;
    }
  }

  return {
    zhPrompt: translated.replace(/\s{2,}/g, ' ').trim(),
    examKeywordsZh: brief.examKeywordsZh,
    examTipZh: brief.examTipZh,
  };
}
