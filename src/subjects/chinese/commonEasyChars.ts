/**
 * Wave 3 — Taiwan Elementary G1–G3 High-Frequency Non-Polyphone Characters (~380 chars)
 *
 * Used by `RubySentence` when `zhuyinMode === 'hard-only'` (G5–G6 Progressive Zhuyin Weaning:
 * 全注音 → 僅難字 → 無注音).
 *
 * CRITICAL PEDAGOGICAL RULE:
 *   Common MOE polyphones (長/行/重/樂/發/數/覺/還/為/著/得/地/和/看/乾/倒/差/當/相/傳/轉/處/
 *   間/空/落/難/率/量/角/應/藏/調/背/露/盛/切/分/稱/省/更/便/曾/幾/似/興/散/強/折/朝/降/解/
 *   校/教/種/累/參/度/沒/好/要/少/中/正/只/都/說/傍/艘/結/暈/場) are INTENTIONALLY EXCLUDED
 *   so they ALWAYS keep their Taiwan MOE 2021 Zhuyin annotation in `hard-only` mode!
 */
const COMMON_EASY_G1_G3_LIST =
  '一二三四五六七八九十百千萬億' +
  '人大小口日月山川水火木土金石田力女男兒爸媽哥姊弟妹爺奶' +
  '我你他她它們自已己家室房門窗桌椅床燈書本筆紙字句詞文畫歌' +
  '是在有不這那什麼哪誰怎樣很太最真也又再才就已經並與跟對向從由' +
  '來去走跑跳坐站睡醒吃喝玩笑哭愛想知明白學讀寫聽問答話語音聲' +
  '上下左右前後裡外內高低遠近快慢新舊冷熱早晚古今東西南北方' +
  '紅黃藍綠白黑灰粉紫青亮暗光影色' +
  '年歲月日天時鐘點刻秒春秋冬夏節氣晴陰風雨雪雲霧雷電星' +
  '花草樹葉果瓜米飯菜茶奶糖餅蛋肉魚鳥雞鴨牛羊馬狗貓豬兔蟲蝶蜂' +
  '手足頭臉眼耳鼻牙舌心身腳指皮毛骨' +
  '車船飛機橋路街巷站港島海河溪湖池山林園村城國市縣區' +
  '衣褲鞋帽袋包傘杯碗盤筷刀叉盒瓶球琴鼓旗鐘' +
  '開關進退起停買賣借送收找拿放推拉抱背搬寫畫唱跳游飛' +
  '美醜善惡對錯真假輕快慢安靜乾淨整齊聰明勇敢快樂幸福平安' +
  '同友師生班課校院店館場廳公園農工醫警消防' +
  '個位名件條張支隻顆粒片塊雙群組批套層段篇頁' +
  '因所但而如若雖則且或非無每各某全半多共總另其此彼';

// Explicit MOE polyphone safety exclusion set (always show Zhuyin even in hard-only mode)
const POLYPHONE_ALWAYS_SHOW = new Set(
  Array.from(
    '長行重樂發數覺還為著得地和看乾倒差當相傳轉處間空落難率量角應藏調背露盛切分稱省更便曾幾似興散強折朝降解校教種累參度沒好要少中正只都說傍艘結暈場從答假惡喝與',
  ),
);

export const COMMON_EASY_G1_G3_CHARS: ReadonlySet<string> = new Set(
  Array.from(COMMON_EASY_G1_G3_LIST).filter((ch) => !POLYPHONE_ALWAYS_SHOW.has(ch)),
);

export function shouldShowZhuyinForChar(
  ch: string,
  mode: 'full' | 'hard-only' | 'off',
): boolean {
  if (mode === 'off') return false;
  if (mode === 'full') return true;
  return !COMMON_EASY_G1_G3_CHARS.has(ch);
}
