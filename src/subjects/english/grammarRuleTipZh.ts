import type { GrammarRepairQuestion } from './rootsGrammarTypes';

/**
 * Wave 2B — Complete Taiwan Traditional Chinese grammar bridge tips (`ruleTipZh`)
 * for all 115 legacy built-in English Grammar Repair questions.
 *
 * Isolated in leaf chunk `subject-english-wave2b` (type-only import) so the main
 * index bundle pays zero extra bytes while every Grammar Repair question displays
 * Taiwan junior-high–aligned grammar terminology alongside the English tip.
 */
export const GRAMMAR_RULE_TIP_ZH: Readonly<Record<string, string>> = {
  // ── Tier 1: Homophones, Subject-Verb, Irregular Past ────────────────────────
  'en-gq-1': '所有格 their 表示「他們的」，後面要接名詞（如 their paintings）。',
  'en-gq-2': "縮寫 they're 等於 they are，可代換成「他們正在……」檢查句意。",
  'en-gq-3': '副詞 there 表示「那裡（地點）」，字裡藏著 here 方便記憶。',
  'en-gq-4': '副詞 too 表示「太……／也」，比 to 多一個 o 代表程度過多。',
  'en-gq-5': '數詞 two 是數字 2，字首 tw 與 twin、twelve 相同。',
  'en-gq-6': '主詞動詞一致：忽略 of 介系詞片語，真正單數主詞 basket 須配單數動詞 sits。',
  'en-gq-7': '主詞動詞一致：and 連接兩個主詞為複數，現在簡單式動詞不加 -s（attend）。',
  'en-gq-8': '主詞動詞一致：each／every 永遠視為單數主詞，動詞須加 -s（gets）。',
  'en-gq-9': '主詞動詞一致：複數主詞 lanterns 搭配複數 be 動詞 are。',
  'en-gq-10': '主詞動詞一致：第三人稱單數主詞 otter 搭配現在式動詞加 -s（keeps）。',
  'en-gq-11': '不規則過去式：go 的過去式是 went，不可寫成 goed。',
  'en-gq-12': '不規則過去式：bring 的過去式是 brought，與 thought 押韻。',
  'en-gq-13': '不規則過去式：catch 的過去式是 caught，不可加 -ed 寫成 catched。',
  'en-gq-14': '不規則過去式：teach 的過去式是 taught，與 caught 拼法同組。',
  'en-gq-15': '不規則過去式：fly 單純過去式用 flew；flown 是過去分詞，須搭配 has/have/had。',

  // ── Tier 2: Homophones 2, Comparatives, Pronouns ────────────────────────────
  'en-gq-16': "所有格 its（它的）絕不加撇號；it's 僅表示 it is 或 it has。",
  'en-gq-17': "縮寫 it's 等於 it is；將 it is 代回句子若通順就選 it's。",
  'en-gq-18': "縮寫 you're 等於 you are；your 才是所有格「你的」。",
  'en-gq-19': "疑問所有格 whose 問「誰的」；who's 則是 who is 或 who has 的縮寫。",
  'en-gq-20': '同音異字：動詞 hear（聽見）字裡藏有 ear（耳朵）；here 則是地點「這裡」。',
  'en-gq-21': '不規則比較級：兩者比較用 better（good 的比較級），不可寫 gooder 或 more better。',
  'en-gq-22': '不規則最高級：三者以上用 the worst；兩者比較才用 worse。',
  'en-gq-23': '多音節形容詞比較級：如 colorful 前面加 more，不可在字尾加 -er。',
  'en-gq-24': '單音節形容詞最高級：直接加 -est（tallest），不可再重複加 most。',
  'en-gq-25': '副詞比較級：-ly 結尾的副詞用 more + 副詞比較動作（more carefully）。',
  'en-gq-26': '主格代名詞：去掉另一人測試「I built it」，當主詞必須用主格 I，不可用 me。',
  'en-gq-27': '受格代名詞：介系詞 for 後面須接受格（for me），因此選 Maya and me。',
  'en-gq-28': '受格代名詞：及物動詞後面要接受格 us；主格 we 只用在主詞位置。',
  'en-gq-29': '反身代名詞：標準英文為 themselves，英文中沒有 theirselves 這個字。',
  'en-gq-30': '受格代名詞：介系詞 to 後面必須用受格 her，不可用主格 she。',

  // ── Tier 3: Dialogue Punctuation, Irregular Verbs 2, Conjunctions ───────────
  'en-gq-31': '直接引語標點：引號前先加逗號，引號內第一個字大寫。',
  'en-gq-32': '美式引語標點：逗號須放在右引號「裡面」，再接引語標記（announced...）。',
  'en-gq-33': '疑問直接引語：問號留在引號內，後面不再多加逗號。',
  'en-gq-34': '感嘆直接引語：驚嘆號放在右引號內，且不必補加逗號。',
  'en-gq-35': '中斷式引語：插在句中的引語標記（said Ms. Brooks,）首字小寫並以逗號結尾。',
  'en-gq-36': '不規則過去式：draw 的過去式是 drew；drawn 須搭配完成式助動詞 has/have/had。',
  'en-gq-37': '不規則過去式：choose（現在式雙 o）變成 chose（過去式單 o）。',
  'en-gq-38': '不規則過去式：swim 的過去式是 swam；過去分詞 swum 須配合完成式。',
  'en-gq-39': '現在／過去完成式：助動詞 has/have/had 後面接過去分詞 written，不可接過去式 wrote。',
  'en-gq-40': '完成式過去分詞：單獨過去式用 ate，搭配 has/have/had 須改用過去分詞 eaten。',
  'en-gq-41': '對等連接詞：連接兩個完整轉折子句，在 but 前加逗號。',
  'en-gq-42': '對等連接詞：連接前後因果兩個完整子句，使用「逗號 + so」。',
  'en-gq-43': '對等連接詞：and 連接兩個各自有主詞的完整句子時，and 前須加逗號。',
  'en-gq-44': '從屬連接詞：because 引導原因副詞子句，說明發生的理由。',
  'en-gq-45': '讓步從屬連接詞：Although（雖然）放句首表轉折，子句結束要加逗號（英文不可再配 but）。',

  // ── Tier 4: Word Traps, Apostrophes, Relatives & Clauses ────────────────────
  'en-gq-46': '易混字辨析：affect 多作及物動詞（影響）；effect 多作名詞（效果、影響）。',
  'en-gq-47': '易混字辨析：except 是介系詞「除了……之外（排除）」；accept 是動詞「接受」。',
  'en-gq-48': '易混字辨析：lose 是動詞「遺失／輸掉」；loose（雙 o）是形容詞「鬆寬的」。',
  'en-gq-49': '易混字辨析：than 用於比較級「比……」；then 表示時間「那時／然後」。',
  'en-gq-50': '可數與不可數比較：fewer 修飾可數複數名詞（hikers）；less 修飾不可數名詞（water）。',
  'en-gq-51': "單數名詞所有格：單數擁有者字尾加 's（dog's water bowl）。",
  'en-gq-52': "複數名詞所有格：字尾已有 -s 的複數名詞（girls），只需在 s 後加撇號（girls'）。",
  'en-gq-53': "不規則複數所有格：不以 -s 結尾的複數名詞（children）要加 's（children's）。",
  'en-gq-54': "否定縮寫撇號：didn't 的撇號標示省略掉 not 中的字母 o。",
  'en-gq-55': "縮寫 it's 可代表 it is 或 it has（本句為現在完成式 it has been）。",
  'en-gq-56': '關係代名詞：先行詞是「人」且作子句主詞時，使用 who（不用 which）。',
  'en-gq-57': "所有格關係代名詞：whose 表示「某人／某物的」，不可誤寫成縮寫 who's。",
  'en-gq-58': '非限定關係子句：逗號後補充說明「事物」的額外資訊，須用 which（不可用 that）。',
  'en-gq-59': '未來進行式：will be + V-ing 表示未來某時刻「正在進行」的動作。',
  'en-gq-60': '完整句結構：Because 引導的是從屬子句，後方必須接上完整主要子句，才不會變成殘缺句。',

  // ── Phase 11 (G2 & G5) ──────────────────────────────────────────────────────
  'en-gq-p11-1': '不定冠詞：單數可數名詞片語若以母音發音開頭（orange octopus），前面須使用 an。',
  'en-gq-p11-2': '不定冠詞看「發音」不看字母：unicorn 讀作 /j/ 子音開頭，故用 a。',
  'en-gq-p11-3': 'be 動詞一致：複數主詞（three apples）搭配 are。',
  'en-gq-p11-4': 'be 動詞一致：單數主詞（my tiny pet turtle）搭配 is。',
  'en-gq-p11-5': '不定冠詞：umbrella 以短母音 /ʌ/ 開頭，故使用 an。',
  'en-gq-p11-6': '過去式 be 動詞：複數主詞（two playful red foxes）搭配 were。',
  'en-gq-p11-7': '過去式 be 動詞：單數主詞（the birthday cake）搭配 was。',
  'en-gq-p11-8': '名詞複數變化：字尾 -f／-fe 常見去 f 改 ves（leaf → leaves）。',
  'en-gq-p11-9': '不規則名詞複數：mouse 的複數是 mice，不可直接加 -s。',
  'en-gq-p11-10': '名詞複數變化：子音 + y 結尾的名詞須去 y 加 ies（berry → berries）。',
  'en-gq-p11-11': '對等連接詞：逗號 + yet（等同 but）連接兩個出人意料的轉折子句。',
  'en-gq-p11-12': '從屬連接詞：Although 帶出讓步條件，與主句形成對比（後面不加 but）。',
  'en-gq-p11-13': '相關連接詞成對記憶：neither 永遠搭配 nor（既不……也不……）。',
  'en-gq-p11-14': '相關連接詞成對記憶：not only ... but also ...（不僅……而且……）。',
  'en-gq-p11-15': '條件從屬連接詞：unless 意思等於 if ... not（除非……否則）。',
  'en-gq-p11-16': '過去完成式（had + p.p.）：表示在「另一個過去時間之前」就已完成的動作。',
  'en-gq-p11-17': '集合名詞一致：將樂團（orchestra）視為單一整體時，配單數助動詞 has。',
  'en-gq-p11-18': '不定代名詞：Each of + 複數名詞，真正主詞仍是單數 Each，配單數動詞 is。',
  'en-gq-p11-19': '就近原則：neither ... nor 連接兩個主詞時，動詞隨「較靠近動詞」的主詞變化（players → were）。',
  'en-gq-p11-20': '未來完成式（will have + p.p.）：表示在未來截止時間前就會完成的目標。',

  // ── Grade 6 Core & Expansion ────────────────────────────────────────────────
  'en-gq-g6-1': '受格代名詞：去掉另一人測試 invited me，及物動詞受詞必須用 me。',
  'en-gq-g6-2': '主格代名詞：去掉另一人測試 I sketched，主詞位置必須用 I。',
  'en-gq-g6-3': '強調反身代名詞：緊接名詞後的 herself 用來加強語氣「親自」。',
  'en-gq-g6-4': '受格關係代名詞：介系詞（to／for）後方指人須用受格 whom。',
  'en-gq-g6-5': '人稱代名詞一致：單數第三人稱 Every hiker 須配 his or her，不可任意切換人稱。',
  'en-gq-g6-6': '主詞動詞一致：劃掉介系詞片語 of...，單數主詞 crate 配單數動詞 is。',
  'en-gq-g6-7': '就近原則：neither ... nor 以較靠近動詞的複數主詞 players 為準，故選 were。',
  'en-gq-g6-8': '避免垂懸修飾語：句首分詞片語的動作執行者（Ava）必須緊接在逗號後面。',
  'en-gq-g6-9': '不定代名詞一致：Each of the... 主詞為單數 Each，現在式動詞須加 -s（includes）。',
  'en-gq-g6-10': '主動語態：讓動作執行者當主詞直接接動詞（engineered），句子更精練有力。',
  'en-gq-g6-11': '分號與轉折副詞：連接兩完整句時，however 前用分號（;）、後用逗號（,）。',
  'en-gq-g6-12': '冒號用法：完整獨立子句後方引入清單列舉，使用冒號（:）。',
  'en-gq-g6-13': '非限定同位語：補充說明人物身分的同位語前後都要加逗號隔開。',
  'en-gq-g6-14': '分號用法：可直接連接兩個語意密切的完整子句，避免逗號誤接（comma splice）。',
  'en-gq-g6-15': '成對破折號（— ... —）：在句中突顯戲劇性的補充說明資訊。',
  'en-gq-g6-16': '時態與對等結構一致：並列過去動作須統一為過去式（checked, tightened, and launched）。',
  'en-gq-g6-17': '平行結構（Parallelism）：清單內三項詞性一致，全部維持動名詞 V-ing 形式。',
  'en-gq-g6-18': '與現在事實相反的假設語氣（If 子句）：正式英文中無論主詞為何，be 動詞皆用 were。',
  'en-gq-g6-19': '過去完成式（had + p.p.）：在過去某事件（chimed）發生之前已完成，用 had finished。',
  'en-gq-g6-20': '相關連接詞成對：Not only ... 必搭配 ... but also。',
  'en-gq-g6e-1': '主動語態：把動作執行者（The sixth-grade science club）放主詞位置，直截了當。',
  'en-gq-g6e-2': '被動語態公式：be 動詞 + 過去分詞（was discovered），用於強調承受動作的對象。',
  'en-gq-g6e-3': '被動改主動：將 by 後方的執行者（Maya）移至主詞位置，直接接過去式動詞 performed。',
  'en-gq-g6e-4': '現在簡單式被動：複數主詞 hundreds of native saplings 搭配 are + p.p.（are planted）。',
  'en-gq-g6e-5': '未來式被動語態公式：will + be + 過去分詞（will be charged）。',
  'en-gq-g6e-6': '避免垂懸分詞：句首 V-ing 動作的真正執行者（Marcus）須緊接逗號出現。',
  'en-gq-g6e-7': '過去分詞作形容詞：主詞（海綿蛋糕）是被「鋪上」水果，表被動須用過去分詞 Topped。',
  'en-gq-g6e-8': '避免垂懸修飾語：真正騎車上坡的是人（our tired trail crew），不可把水壺或單車當主詞。',
  'en-gq-g6e-9': '現在分詞作形容詞：蝴蝶正主動停歇在花瓣上，表主動進行用 V-ing（resting）。',
  'en-gq-g6e-10': '避免垂懸分詞：只有有生命的人（our trail crew）會感到疲憊，須緊接在逗號後。',
  'en-gq-g6e-11': "所有格關係代名詞：whose melody 表「這位作曲家的旋律」，切勿混淆縮寫 who's（who is）。",
  'en-gq-g6e-12': '主格關係代名詞：指人且在關係子句中當主詞（who rescued），用 who。',
  'en-gq-g6e-13': '非限定關係子句：逗號後修飾事物補充資訊，須用 which，不可使用 that。',
  'en-gq-g6e-14': '受格關係代名詞：代換測試 interviewed him（受格）→ 指人受詞用 whom。',
  'en-gq-g6e-15': '限定關係子句：無逗號且用於特定指明事物時，使用 that 最精準簡潔。',
};

/**
 * Returns the Taiwan Traditional Chinese grammar bridge note for any Grammar Repair question.
 * Prefers an inline `question.ruleTipZh` on newer sets and falls back to `GRAMMAR_RULE_TIP_ZH`.
 */
export function getGrammarRuleTipZh(question: Pick<GrammarRepairQuestion, 'id' | 'ruleTipZh'>): string | undefined {
  return question.ruleTipZh ?? GRAMMAR_RULE_TIP_ZH[question.id];
}
