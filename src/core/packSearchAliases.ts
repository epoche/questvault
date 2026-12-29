import type { PackId } from './types';

/**
 * Taiwan Traditional Chinese search aliases for all 48 Classic Mystery Packs.
 * Enables cross-wing Chinese search in MarketView & VaultView so typing
 * 「恐龍」「甜點」「貓咪」「海洋」「太空」「珍奶」「文具」「獨角獸」
 * surfaces both Classic and Storybook Edition packs seamlessly.
 */
export const CLASSIC_PACK_ZH_ALIASES: Readonly<Record<string, string>> = {
  critter: '小寵物 可愛動物 兔子 狐狸 貓頭鷹 經典動物',
  sweet: '甜點 糖果 珍奶 珍珠奶茶 抹茶 麻糬 點心 蛋糕',
  space: '太空 宇宙 星球 火箭 太空人 銀河 柯基 彗星',
  ocean: '海洋 海底 魚 珊瑚 珍珠 鯨魚 水族館',
  dino: '恐龍 暴龍 三角龍 劍龍 侏羅紀 化石',
  magic: '魔法 巫師 魔杖 精靈 奇幻 魔藥 星星',
  boba: '波霸 珍珠奶茶 咖啡廳 飲品 飲料 手搖飲 下午茶',
  bakery: '烘焙 麵包店 可頌 蛋糕 甜甜圈 吐司 點心',
  sushi: '壽司 便當 日本料理 握壽司 玉子燒 飯糰 日式',
  botanical: '植物園 花草 多肉 盆栽 溫室 花朵 自然',
  arctic: '北極 企鵝 北極熊 冰雪 冬天 寒冷 極地',
  butterfly: '蝴蝶 草原 花園 昆蟲 翅膀 春天',
  safari: '草原 野生動物 獅子 長頸鹿 大象 獵豹 動物園',
  festival: '慶典 燈籠 廟會 煙火 夜市 節慶 傳統',
  mythology: '神話 傳說 龍 鳳凰 希臘 奇幻神獸',
  music: '音樂 藝術 樂器 鋼琴 小提琴 畫畫 創作',
  arcade: '街機 電玩 復古遊戲 像素 遊戲機',
  crystal: '水晶 寶石 礦石 鑽石 閃亮 魔法石',
  halloween: '萬聖節 南瓜 幽靈 鬼怪 糖果 派對 節日',
  lunar: '農曆新年 春節 過年 紅包 舞龍 舞獅 節日',
  winter: '冬天 聖誕節 耶誕 雪人 薑餅 冬季 節日',
  midautumn: '中秋節 月餅 玉兔 柚子 賞月 月亮 節日',
  easter: '復活節 春天 彩蛋 兔兔 花朵 節日',
  catcafe: '貓咪 貓咖啡廳 喵星人 小貓 咖啡店 可愛動物',
  capybara: '水豚 水獺 溫泉 療癒 小動物 動物',
  forest: '森林 好朋友 松鼠 刺蝟 小鹿 樹林 動物',
  mochi: '麻糬 軟軟 捏捏樂 糯米 甜點 療癒',
  cloudsquishy: '雲朵 軟軟 天空 棉花糖 彩虹 療癒',
  fairytale: '童話 城堡 公主 王子 故事 夢幻',
  fairyland: '星光 仙境 精靈 夢幻 魔法 星星',
  valentine: '情人節 愛心 馬卡龍 巧克力 玫瑰 節日',
  dragonboat: '端午節 龍舟 粽子 香包 老虎 立蛋 台灣節日',
  thanksgiving: '感恩節 火雞 楓葉 南瓜派 秋天 節日',
  deepsea: '深海 海洋 水母 燈籠魚 鸚鵡螺 鯨魚 潛水',
  puppypark: '狗狗 公園 柯基 柴犬 貴賓 黃金獵犬 哈士奇 小寵物',
  dessertsquishy: '甜點 布丁 蛋糕 捏捏樂 軟軟 下午茶',
  fairycottage: '精靈小屋 蘑菇 茶壺 童話 森林 夢幻',
  starunicorn: '星光 獨角獸 彩虹 魔法 夢幻 傳說',
  nightmarket: '台灣夜市 小吃 珍奶 雞排 臭豆腐 糖葫蘆 夜市',
  stationery: '文具 夢幻文具 筆記本 貼紙 鋼筆 膠帶 鉛筆',
  unicorns: '星座 獨角獸 十二星座 夢幻 星星 傳說',
  mermaids: '人魚 美人魚 珊瑚礁 海洋 貝殼 珍珠',
  patisserie: '法式甜點 蛋糕店 馬卡龍 泡芙 草莓塔 下午茶',
  fairies: '四季 精靈 春夏秋冬 仙子 花精靈 自然',
  geometry: '幾何 圖形 數學 三角形 立方體 空間 精靈',
  sciencelab: '科學實驗室 化學 燒杯 顯微鏡 物理 自然',
  robosquad: '機器人 科技 齒輪 機械 小隊 程式',
  origami: '摺紙 折紙 紙鶴 手作 創意 動物',
};

export function getClassicPackZhAlias(packId: PackId | string): string {
  return CLASSIC_PACK_ZH_ALIASES[packId] ?? '';
}
