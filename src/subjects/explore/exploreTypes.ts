import type { DifficultyTier } from '../../core/types';

export type ExploreDomain = 'science' | 'social';

export const EXPLORE_FIRST_CLEAR_TOKENS = 35;
export const EXPLORE_REPLAY_TOKENS = 15;
export const EXPLORE_DAILY_REPLAY_CAP = 60;

export const SCIENCE_EXPLORE_UNIT_IDS = [
  'sci-g2-senses-nature',
  'sci-g2-light-shadow',
  'sci-g2-air-bubbles',
  'sci-g2-seasons-weather',
  'sci-g3-plant-body',
  'sci-g3-air-water',
  'sci-g3-animal-moves',
  'sci-g3-magnet-lab',
  'sci-g4-circuits',
  'sci-g4-water-move',
  'sci-g4-moon-sky',
  'sci-g4-insects',
  'sci-g5-air-fire',
  'sci-g5-solar-stars',
  'sci-g5-heat-transfer',
  'sci-g5-force-plants',
  'sci-g6-weather-fronts',
  'sci-g6-earth-rocks',
  'sci-g6-electromagnet',
  'sci-g6-simple-machines',
  'sci-g6-ecosystems-earth',
  'sci-g3-solutions-acids',
  'sci-g4-sound-music',
  'sci-g4-light-optics',
  'sci-g6-food-microbes',
  'sci-g4-aquatic-life',
  'sci-g5-plant-world',
  'sci-g5-animal-world',
  'sci-g5-stars-seasons',
  'sci-g6-thermal-states',
] as const;

export const SOCIAL_EXPLORE_UNIT_IDS = [
  'soc-g2-family-home',
  'soc-g2-school-rules',
  'soc-g2-neighborhood',
  'soc-g2-eco-habits',
  'soc-g3-class-democracy',
  'soc-g3-smart-shopping',
  'soc-g3-place-names',
  'soc-g3-hometown-goods',
  'soc-g4-map-skills',
  'soc-g4-taiwan-landforms',
  'soc-g4-indigenous-culture',
  'soc-g4-old-streets-services',
  'soc-g5-taiwan-position',
  'soc-g5-age-of-sail',
  'soc-g5-qing-tea-sugar',
  'soc-g5-modern-democracy',
  'soc-g6-japanese-era',
  'soc-g6-postwar-economy',
  'soc-g6-world-cultures',
  'soc-g6-tech-media',
  'soc-g6-global-sdgs',
  'soc-g4-prehistoric-taiwan',
  'soc-g5-qing-beliefs-society',
  'soc-g6-constitution-crc',
  'soc-g4-taiwan-counties-parks',
  'soc-g5-industry-population-rail',
  'soc-g5-modern-history-turns',
  'soc-g6-civil-law-rights',
  'soc-g6-advanced-maps-econ',
] as const;

export const ALL_EXPLORE_UNIT_IDS = [
  ...SCIENCE_EXPLORE_UNIT_IDS,
  ...SOCIAL_EXPLORE_UNIT_IDS,
] as const;

export type ExploreUnitId = (typeof ALL_EXPLORE_UNIT_IDS)[number];

/** 11 original parameterizable Taiwan 108 Science visual models (zero external images). */
export type ExploreScienceVisualSpec =
  | {
      kind: 'circuit-board';
      mode: 'closed' | 'open' | 'series' | 'parallel' | 'conductor-metal' | 'insulator-wood';
      testItemLabel?: string;
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'magnet-poles';
      mode: 'attract' | 'repel-nn' | 'repel-ss' | 'ring-levitate' | 'iron-paperclip';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'moon-phase';
      phase: 'new' | 'first-quarter' | 'full' | 'last-quarter' | 'orbit-overview';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'water-physics';
      mode:
        | 'capillary'
        | 'siphon'
        | 'communicating'
        | 'water-cycle'
        | 'air-bubble'
        | 'air-compress'
        | 'season-weather';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'plant-anatomy';
      highlight: 'root' | 'stem' | 'leaf' | 'flower' | 'seed' | 'photosynthesis' | 'five-senses';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'insect-cycle';
      mode: 'complete' | 'incomplete' | 'insect-body' | 'animal-move';
      highlightStage?: 'egg' | 'larva' | 'pupa' | 'adult' | 'nymph';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'heat-fire';
      mode:
        | 'fire-triangle'
        | 'candle-jar'
        | 'rust-iron'
        | 'conduction'
        | 'convection'
        | 'radiation';
      missingSide?: 'fuel' | 'oxygen' | 'heat';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'solar-force';
      mode:
        | 'shadow-light'
        | 'sun-path'
        | 'solar-system'
        | 'spring-force'
        | 'friction'
        | 'lever-balance';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'acid-base';
      mode: 'litmus-test' | 'cabbage-indicator' | 'dissolve-saturation';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'sound-light';
      mode: 'string-pitch' | 'volume-amplitude' | 'light-reflect' | 'light-refract' | 'prism-spectrum';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'microbe-lab';
      mode: 'mold-conditions' | 'food-preserve' | 'good-microbes';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'weather-front';
      mode: 'pressure-hl' | 'fronts-map' | 'typhoon-spiral';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'earth-geology';
      mode: 'river-course' | 'rock-acid-test' | 'plate-quake';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'electromagnet-lab';
      mode: 'wire-compass' | 'coil-nail' | 'reverse-poles';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'simple-machine';
      mode: 'pulleys' | 'gears-inclined';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'wave2-science';
      mode:
        | 'aquatic-zones'
        | 'plant-dispersal'
        | 'vertebrate-tree'
        | 'earth-tilt-seasons'
        | 'thermal-expansion'
        | 'battery-series-parallel'
        | 'three-rock-types';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'experiment-graph';
      mode: 'fair-test' | 'line-trend' | 'compare-groups';
      xLabel?: string;
      yLabel?: string;
      caption?: string;
      answerLabel?: string;
    };

/** 4 original parameterizable Taiwan 108 Social Studies visual models (Phase 12B + Wave 1/2A Expansion). */
export type ExploreSocialVisualSpec =
  | {
      kind: 'taiwan-map';
      highlightRegion?: 'north' | 'central' | 'south' | 'east' | 'islands' | 'all';
      overlay?: 'landforms' | 'monsoon' | 'ports' | 'indigenous' | 'position' | 'specialties' | 'prehistoric';
      pinLabel?: string;
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'compass-map';
      mode: 'compass' | 'legend' | 'scale' | 'neighborhood' | 'old-street';
      targetDirection?: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'history-timeline';
      highlightEra: 'prehistoric' | 'sail' | 'qing' | 'japanese' | 'modern';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'civic-diagram';
      mode:
        | 'family'
        | 'school-rules'
        | 'eco-3r'
        | 'democracy-vote'
        | 'needs-wants'
        | 'disaster-kit'
        | 'five-powers'
        | 'crc-rights'
        | 'qing-beliefs'
        | 'japanese-modern'
        | 'world-continents'
        | 'world-culture'
        | 'media-literacy'
        | 'digital-safety'
        | 'ai-copyright'
        | 'counties-parks'
        | 'industry-population'
        | 'history-turns'
        | 'civil-law-18'
        | 'contour-econ';
      caption?: string;
      answerLabel?: string;
    };

export type ExploreVisualSpec = ExploreScienceVisualSpec | ExploreSocialVisualSpec;

export function isSocialExploreVisual(spec: ExploreVisualSpec): spec is ExploreSocialVisualSpec {
  return (
    spec.kind === 'taiwan-map' ||
    spec.kind === 'compass-map' ||
    spec.kind === 'history-timeline' ||
    spec.kind === 'civic-diagram'
  );
}

export interface ExploreEncyclopediaCard {
  title: string;
  titleZhuyin: string;
  englishTerm: string;
  keyPoint: string;
  keyPointZhuyin: string;
  visual: ExploreVisualSpec;
}

export interface ExploreQuestion {
  id: string;
  stage: 'sprint' | 'detective';
  conceptKey: string;
  prompt: string;
  promptZhuyin: string;
  englishTerm: string;
  visual?: ExploreVisualSpec;
  choices: [string, string, string, string];
  choiceZhuyin?: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  explanationZhuyin?: string;
}

export interface ExploreUnit {
  id: ExploreUnitId;
  domain: ExploreDomain;
  tier: DifficultyTier;
  title: string;
  titleZhuyin: string;
  englishTag: string;
  shortTag: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  cards: [ExploreEncyclopediaCard, ExploreEncyclopediaCard, ExploreEncyclopediaCard];
  questions: ExploreQuestion[];
}

export interface ExploreGradeMeta {
  tier: DifficultyTier;
  label: string;
  shortLabel: string;
  gradeTag: string;
  accentHex: string;
  bgHex: string;
}

export const EXPLORE_GRADE_META: Record<DifficultyTier, ExploreGradeMeta> = {
  1: {
    tier: 1,
    label: '小二（G2）生活觀察',
    shortLabel: '小二 G2',
    gradeTag: 'Grade 2',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
  },
  2: {
    tier: 2,
    label: '小三（G3）探索起步',
    shortLabel: '小三 G3',
    gradeTag: 'Grade 3',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
  },
  3: {
    tier: 3,
    label: '小四（G4）實驗解謎',
    shortLabel: '小四 G4',
    gradeTag: 'Grade 4',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
  },
  4: {
    tier: 4,
    label: '小五（G5）科學史地',
    shortLabel: '小五 G5',
    gradeTag: 'Grade 5',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
  },
  5: {
    tier: 5,
    label: '小六（G6）衝刺國一',
    shortLabel: '小六 G6',
    gradeTag: 'Grade 6',
    accentHex: '#E11D48',
    bgHex: '#FFF1F2',
  },
};

export interface ExploreUnitMetaLite {
  id: ExploreUnitId;
  domain: ExploreDomain;
  tier: DifficultyTier;
  title: string;
  englishTag: string;
}

/** Lightweight 49-unit catalog metadata (zero heavy question payloads) for focusPlanner & analytics. */
export const EXPLORE_UNIT_META_LIST: readonly ExploreUnitMetaLite[] = [
  { id: 'sci-g2-senses-nature', domain: 'science', tier: 1, title: '五官大冒險：觀察動植物', englishTag: 'Five Senses & Nature' },
  { id: 'sci-g2-light-shadow', domain: 'science', tier: 1, title: '光與影子的捉迷藏', englishTag: 'Light & Shadow' },
  { id: 'sci-g2-air-bubbles', domain: 'science', tier: 1, title: '空氣與泡泡魔術', englishTag: 'Air & Bubbles' },
  { id: 'sci-g2-seasons-weather', domain: 'science', tier: 1, title: '四季天氣小主播', englishTag: 'Seasons & Weather' },
  { id: 'sci-g3-plant-body', domain: 'science', tier: 2, title: '植物的身體祕密', englishTag: 'Roots, Stems & Leaves' },
  { id: 'sci-g3-air-water', domain: 'science', tier: 2, title: '空氣與水的魔法力', englishTag: 'Air Pressure & Wind' },
  { id: 'sci-g3-animal-moves', domain: 'science', tier: 2, title: '動物的運動與分類', englishTag: 'Animal Adaptations' },
  { id: 'sci-g3-magnet-lab', domain: 'science', tier: 2, title: '磁鐵南北極實驗室', englishTag: 'Magnetism & Poles' },
  { id: 'sci-g4-circuits', domain: 'science', tier: 3, title: '好玩的電路與串並聯', englishTag: 'Series & Parallel Circuits' },
  { id: 'sci-g4-water-move', domain: 'science', tier: 3, title: '水的移動：毛細、虹吸與連通管', englishTag: 'Capillary, Siphon & Communicating Vessels' },
  { id: 'sci-g4-moon-sky', domain: 'science', tier: 3, title: '月亮變臉與日夜天空', englishTag: 'Moon Phases & Lunar Cycle' },
  { id: 'sci-g4-insects', domain: 'science', tier: 3, title: '昆蟲大解密與變態歷程', englishTag: 'Insects & Metamorphosis' },
  { id: 'sci-g5-air-fire', domain: 'science', tier: 4, title: '空氣組成、燃燒與防鏽', englishTag: 'Oxygen, Fire Triangle & Rust' },
  { id: 'sci-g5-solar-stars', domain: 'science', tier: 4, title: '太陽軌跡、太陽系與星空', englishTag: 'Solar System & Orbits' },
  { id: 'sci-g5-heat-transfer', domain: 'science', tier: 4, title: '熱的傳導、對流與輻射', englishTag: 'Conduction, Convection & Radiation' },
  { id: 'sci-g5-force-plants', domain: 'science', tier: 4, title: '力與運動：彈力、摩擦力與浮力', englishTag: 'Forces, Friction & Buoyancy' },
  { id: 'sci-g6-weather-fronts', domain: 'science', tier: 5, title: '天氣變化、氣團與颱風', englishTag: 'Weather Fronts & Typhoons' },
  { id: 'sci-g6-earth-rocks', domain: 'science', tier: 5, title: '變動的大地：岩石、化石與地層', englishTag: 'Earth Landforms, 3 Rock Types & Fossils' },
  { id: 'sci-g6-electromagnet', domain: 'science', tier: 5, title: '奇妙的電磁鐵與磁場', englishTag: 'Electromagnets & Magnetic Fields' },
  { id: 'sci-g6-simple-machines', domain: 'science', tier: 5, title: '簡單機械：槓桿、滑輪與輪軸', englishTag: 'Simple Machines: Levers & Pulleys' },
  { id: 'sci-g6-ecosystems-earth', domain: 'science', tier: 5, title: '生態系、食物網與永續地球', englishTag: 'Ecosystems, Food Webs & Sustainability' },
  { id: 'sci-g3-solutions-acids', domain: 'science', tier: 4, title: '水溶液的酸鹼、導電性與中和', englishTag: 'Solutions, Acids, Bases & Conductivity' },
  { id: 'sci-g4-sound-music', domain: 'science', tier: 3, title: '聲音、振動與樂器魔法', englishTag: 'Sound, Vibration, Volume & Pitch' },
  { id: 'sci-g4-light-optics', domain: 'science', tier: 3, title: '光的反射、折射與彩虹色散', englishTag: 'Reflection, Refraction & Rainbow Prism' },
  { id: 'sci-g6-food-microbes', domain: 'science', tier: 5, title: '食品保存、黴菌與微生物', englishTag: 'Food Preservation, Mold & Microbes' },
  { id: 'sci-g4-aquatic-life', domain: 'science', tier: 3, title: '水生生物與水域環境', englishTag: 'Aquatic Plants, Animals & Habitats' },
  { id: 'sci-g5-plant-world', domain: 'science', tier: 4, title: '植物世界、光合作用與繁殖', englishTag: 'Photosynthesis, Dispersal & Plant Reproduction' },
  { id: 'sci-g5-animal-world', domain: 'science', tier: 4, title: '動物世界與五大脊椎動物', englishTag: 'Vertebrate Classes, Behavior & Reproduction' },
  { id: 'sci-g5-stars-seasons', domain: 'science', tier: 4, title: '四季星空、星座盤與四季成因', englishTag: 'Constellations & Earth Axial Tilt (23.5°)' },
  { id: 'sci-g6-thermal-states', domain: 'science', tier: 5, title: '熱脹冷縮、物質三態與能量轉換', englishTag: 'Thermal Expansion, Phase Changes & Energy' },
  { id: 'soc-g2-family-home', domain: 'social', tier: 1, title: '家庭角色與溫暖互動', englishTag: 'Family & Roles' },
  { id: 'soc-g2-school-rules', domain: 'social', tier: 1, title: '校園規則與合作禮儀', englishTag: 'School Community' },
  { id: 'soc-g2-neighborhood', domain: 'social', tier: 1, title: '社區好鄰居與安全', englishTag: 'Neighborhood Helpers' },
  { id: 'soc-g2-eco-habits', domain: 'social', tier: 1, title: '珍惜資源與環保小尖兵', englishTag: 'Reduce, Reuse & Recycle' },
  { id: 'soc-g3-class-democracy', domain: 'social', tier: 2, title: '班級自治與平等尊重', englishTag: 'Classroom Democracy' },
  { id: 'soc-g3-smart-shopping', domain: 'social', tier: 2, title: '聰明消費：需要與想要', englishTag: 'Needs vs. Wants' },
  { id: 'soc-g3-place-names', domain: 'social', tier: 2, title: '台灣有趣地名大解密', englishTag: 'Taiwan Place Names' },
  { id: 'soc-g3-hometown-goods', domain: 'social', tier: 2, title: '家鄉特產與傳統節慶', englishTag: 'Local Specialties & Festivals' },
  { id: 'soc-g4-map-skills', domain: 'social', tier: 3, title: '看懂地圖：方位、圖例與比例尺', englishTag: 'Map Compass & Scale' },
  { id: 'soc-g4-taiwan-landforms', domain: 'social', tier: 3, title: '台灣五大地形與氣候', englishTag: 'Taiwan Landforms & Climate' },
  { id: 'soc-g4-indigenous-culture', domain: 'social', tier: 3, title: '台灣原住民族與多元文化', englishTag: 'Indigenous Peoples of Taiwan' },
  { id: 'soc-g4-old-streets-services', domain: 'social', tier: 3, title: '老街古蹟、交通演變與公共服務', englishTag: 'Heritage, Transit & Public Services' },
  { id: 'soc-g5-taiwan-position', domain: 'social', tier: 4, title: '台灣地理位置、海洋與水資源', englishTag: 'Taiwan Geography & Ocean' },
  { id: 'soc-g5-age-of-sail', domain: 'social', tier: 4, title: '大航海時代：荷蘭、西班牙與鄭氏', englishTag: 'Age of Exploration in Taiwan' },
  { id: 'soc-g5-qing-tea-sugar', domain: 'social', tier: 4, title: '清帝國開發：北茶、南糖與開港', englishTag: 'Qing Era Tea, Sugar & Ports' },
  { id: 'soc-g5-modern-democracy', domain: 'social', tier: 4, title: '現代民主自治、公民參與與防災', englishTag: 'Civic Participation & Disaster Prep' },
  { id: 'soc-g6-japanese-era', domain: 'social', tier: 5, title: '日治時期台灣的現代化變遷', englishTag: 'Japanese Era Taiwan' },
  { id: 'soc-g6-postwar-economy', domain: 'social', tier: 5, title: '戰後台灣經濟奇蹟與科技轉型', englishTag: 'Postwar Economy & Tech' },
  { id: 'soc-g6-world-cultures', domain: 'social', tier: 5, title: '世界各大洲與多元文化交流', englishTag: 'World Cultures & Geography' },
  { id: 'soc-g6-tech-media', domain: 'social', tier: 5, title: '科技演進、媒體識讀與資訊安全', englishTag: 'Tech, Media Literacy & AI Safety' },
  { id: 'soc-g6-global-sdgs', domain: 'social', tier: 5, title: '全球議題、氣候變遷與國際公民', englishTag: 'Global Citizenship & SDGs' },
  { id: 'soc-g4-prehistoric-taiwan', domain: 'social', tier: 3, title: '台灣史前文化大發現', englishTag: 'Prehistoric Cultures of Taiwan' },
  { id: 'soc-g5-qing-beliefs-society', domain: 'social', tier: 4, title: '清代拓墾、水利與多元信仰', englishTag: 'Qing Era Canals, Communities & Beliefs' },
  { id: 'soc-g6-constitution-crc', domain: 'social', tier: 5, title: '憲法、五權分立與兒童權利公約', englishTag: 'Constitution, Five Powers & Children Rights' },
  { id: 'soc-g4-taiwan-counties-parks', domain: 'social', tier: 3, title: '台灣 22 縣市、六都與 9 座國家公園', englishTag: '22 Counties, 6 Special Cities & 9 National Parks' },
  { id: 'soc-g5-industry-population-rail', domain: 'social', tier: 4, title: '台灣三級產業、人口變遷與花東交通', englishTag: 'Industries, Aging Population & East Rail' },
  { id: 'soc-g5-modern-history-turns', domain: 'social', tier: 4, title: '台灣近代史關鍵轉折與全民健保', englishTag: 'Modern History Turning Points & NHI' },
  { id: 'soc-g6-civil-law-rights', domain: 'social', tier: 5, title: '現行生活法治：18 歲成年、五院與消保法', englishTag: 'Age 18 Adulthood, 5 Yuans, CRC & Consumer Law' },
  { id: 'soc-g6-advanced-maps-econ', domain: 'social', tier: 5, title: '經緯度、等高線與現代經濟理財', englishTag: 'Lat/Lon, Contours, Supply/Demand & E-Pay' },
];

export type TaiwanRegionId = 'north' | 'central' | 'south' | 'east' | 'islands';

export type ScienceMiniLabKind =
  | 'acid-base'
  | 'circuits'
  | 'moon-phases'
  | 'light-optics'
  | 'magnet-electromagnet'
  | 'lever-balance';

export const SCIENCE_MINI_LAB_TABS: readonly {
  id: ScienceMiniLabKind;
  emoji: string;
  label: string;
  english: string;
}[] = [
  { id: 'acid-base', emoji: '🧪', label: '酸鹼試紙', english: 'Acids & Bases' },
  { id: 'circuits', emoji: '💡', label: '串並聯電路', english: 'Circuits' },
  { id: 'moon-phases', emoji: '🌙', label: '月相公轉', english: 'Moon Phases' },
  { id: 'light-optics', emoji: '🔦', label: '光反射折射', english: 'Light Optics' },
  { id: 'magnet-electromagnet', emoji: '🧲', label: '磁極電磁鐵', english: 'Magnets' },
  { id: 'lever-balance', emoji: '⚖️', label: '槓桿平衡', english: 'Lever Balance' },
];

export function getScienceLabKindForUnit(unitId: string): ScienceMiniLabKind | null {
  switch (unitId) {
    case 'sci-g3-solutions-acids':
      return 'acid-base';
    case 'sci-g4-circuits':
      return 'circuits';
    case 'sci-g4-moon-sky':
      return 'moon-phases';
    case 'sci-g4-light-optics':
    case 'sci-g2-light-shadow':
      return 'light-optics';
    case 'sci-g3-magnet-lab':
    case 'sci-g6-electromagnet':
      return 'magnet-electromagnet';
    case 'sci-g6-simple-machines':
    case 'sci-g5-force-plants':
      return 'lever-balance';
    default:
      return null;
  }
}

export function getSocialInteractiveForUnit(
  unitId: string,
): { mode: 'map' | 'timeline'; initialRegion?: TaiwanRegionId } | null {
  switch (unitId) {
    case 'soc-g4-taiwan-landforms':
    case 'soc-g4-map-skills':
    case 'soc-g5-taiwan-position':
    case 'soc-g3-place-names':
    case 'soc-g3-hometown-goods':
      return { mode: 'map', initialRegion: 'central' };
    case 'soc-g4-indigenous-culture':
      return { mode: 'map', initialRegion: 'east' };
    case 'soc-g4-prehistoric-taiwan':
    case 'soc-g5-age-of-sail':
    case 'soc-g5-qing-tea-sugar':
    case 'soc-g5-qing-beliefs-society':
    case 'soc-g6-japanese-era':
    case 'soc-g5-modern-democracy':
    case 'soc-g6-postwar-economy':
      return { mode: 'timeline' };
    default:
      return null;
  }
}

