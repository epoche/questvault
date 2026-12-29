import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  claimPackCompletionReward,
  craftShinyCollectible,
  createInitialPlayerState,
  getPackCompletionReward,
  openMysteryPack,
  openMysteryPackMulti,
  placeCritterInRoomSlot,
} from '../src/core/economy';
import {
  COLLECTIBLES,
  getCollectibleById,
  getCollectiblesByPack,
  getPackById,
  MYSTERY_PACKS,
  PACK_CATEGORIES,
} from '../src/core/packs';
import {
  STORYBOOK_COLLECTIBLES,
  STORYBOOK_ENVELOPE_THEMES,
  STORYBOOK_PACK_COST,
  STORYBOOK_PACK_IDS,
  STORYBOOK_PACKS,
} from '../src/core/packsStorybook';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { CRITTER_ROOM_THEMES, ROOM_DECOR_ITEMS } from '../src/core/roomCatalog';
import {
  EXTRA_CLASSIC_PACK_TEXTURES,
  getPackCoverUrl,
  getPackFoilTier,
  VALID_PACK_TEXTURE_CATEGORIES,
} from '../src/ui/artwork/packFoilDetails';
import { QV_STORYBOOK_SCENE_FILES } from '../src/ui/designTokens';

const CJK_CHAR_RE = /[\u4E00-\u9FFF]/;
const FORBIDDEN_SIMPLIFIED_OR_MAINLAND_RE = /[这说为国湾龙鸟猫鱼饼馆]|单词|摸底|清仓|覆盖率|视频/;

interface WebpHeaderInfo {
  chunk: 'VP8 ' | 'VP8L' | 'VP8X';
  width: number;
  height: number;
  hasAlpha: boolean;
}

/** Pure-Node RIFF/WebP header parser (zero external deps) for dimensions + alpha flag verification. */
function parseWebpHeader(buf: Buffer, label: string): WebpHeaderInfo {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`Invalid RIFF/WEBP header in ${label}`);
  }
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    const flags = buf.readUInt8(20);
    const hasAlpha = (flags & 0x10) !== 0;
    const width = 1 + (buf.readUInt8(24) | (buf.readUInt8(25) << 8) | (buf.readUInt8(26) << 16));
    const height = 1 + (buf.readUInt8(27) | (buf.readUInt8(28) << 8) | (buf.readUInt8(29) << 16));
    return { chunk, width, height, hasAlpha };
  }
  if (chunk === 'VP8L') {
    if (buf.readUInt8(20) !== 0x2f) {
      throw new Error(`Invalid VP8L signature byte in ${label}`);
    }
    const bits =
      buf.readUInt8(21) |
      (buf.readUInt8(22) << 8) |
      (buf.readUInt8(23) << 16) |
      (buf.readUInt8(24) << 24);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    const hasAlpha = ((bits >> 28) & 1) === 1;
    return { chunk, width, height, hasAlpha };
  }
  if (chunk === 'VP8 ') {
    if (buf.readUInt8(23) !== 0x9d || buf.readUInt8(24) !== 0x01 || buf.readUInt8(25) !== 0x2a) {
      throw new Error(`Invalid VP8 keyframe start code in ${label}`);
    }
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { chunk, width, height, hasAlpha: false };
  }
  throw new Error(`Unsupported WebP chunk "${chunk}" in ${label}`);
}

/** Extract a JS string-literal array (`const <name> = [ ... ];`) from deploy-pages.yml. */
function extractCiStringArray(ymlText: string, varName: string): string[] {
  const match = ymlText.match(new RegExp(`const\\s+${varName}\\s*=\\s*\\[([\\s\\S]*?)\\];`));
  if (!match) {
    throw new Error(`Missing CI array "const ${varName} = [...]" in .github/workflows/deploy-pages.yml`);
  }
  const items: string[] = [];
  for (const m of match[1].matchAll(/"([^"]+)"/g)) {
    items.push(m[1]);
  }
  return items;
}

describe('Storybook Editions (Wave 1 + Wave 2 + Wave 3) — Catalog, MOE Zhuyin, WebP Budgets & Economy', () => {
  it('ships 10 deluxe Storybook packs (35 Tokens) with 80 unique collectibles & full rarity curves', () => {
    expect(STORYBOOK_PACK_COST).toBe(35);
    expect(STORYBOOK_PACKS).toHaveLength(10);
    expect(STORYBOOK_COLLECTIBLES).toHaveLength(80);
    expect(PACK_CATEGORIES.some((c) => c.id === 'storybook')).toBe(true);

    for (const packId of STORYBOOK_PACK_IDS) {
      const pack = getPackById(packId);
      expect(pack).toBeDefined();
      expect(pack?.category).toBe('storybook');
      expect(pack?.cost).toBe(35);
      expect(pack?.coverArtPath).toBe(`./art/packs/${packId}.webp`);
      expect(getPackCoverUrl(packId, 'storybook')).toBe(`./art/packs/${packId}.webp`);
      expect(getPackFoilTier(packId)).toBe('deluxe');
      expect(getPackCompletionReward(packId)).toEqual({ tokens: 50, starDust: 25 });
      expect(STORYBOOK_ENVELOPE_THEMES[packId]).toBeDefined();

      const items = getCollectiblesByPack(packId);
      expect(items).toHaveLength(8);
      const counts = items.reduce<Record<string, number>>((acc, item) => {
        acc[item.rarity] = (acc[item.rarity] ?? 0) + 1;
        return acc;
      }, {});
      expect(counts).toEqual({
        common: 2,
        uncommon: 2,
        rare: 1,
        epic: 1,
        legendary: 1,
        chroma: 1,
      });
    }

    // Ensure classic 48 packs remain intact alongside the 10 Storybook packs
    expect(MYSTERY_PACKS.filter((p) => p.category !== 'storybook')).toHaveLength(48);
    expect(COLLECTIBLES.filter((c) => c.artStyle !== 'storybook')).toHaveLength(390);
  });

  it('enforces exact 1:1 Taiwan MOE Zhuyin alignment and zero Simplified/Mainland text on all 80 cards', () => {
    const cardNumbers = new Set<string>();
    const zhNames = new Set<string>();

    for (const item of STORYBOOK_COLLECTIBLES) {
      expect(item.artStyle).toBe('storybook');
      expect(item.cardArtPath).toBe(`./art/cards/${item.id}.webp`);
      expect(item.figurineArtPath).toBe(`./art/figurines/${item.id}.webp`);
      expect(item.lore).toBeDefined();
      const lore = item.lore!;

      expect(cardNumbers.has(lore.cardNumber)).toBe(false);
      cardNumbers.add(lore.cardNumber);
      expect(zhNames.has(lore.zhName)).toBe(false);
      zhNames.add(lore.zhName);

      // Exact 1:1 CJK count vs Zhuyin syllables for both title and lore blurb
      const titleCjkCount = Array.from(lore.zhName).filter((ch) => CJK_CHAR_RE.test(ch)).length;
      const titleSyls = lore.zhNameZhuyin.trim().split(/\s+/);
      expect(titleSyls, `${item.id} zhNameZhuyin mismatch`).toHaveLength(titleCjkCount);

      const loreCjkCount = Array.from(lore.zh).filter((ch) => CJK_CHAR_RE.test(ch)).length;
      const loreSyls = lore.zhZhuyin.trim().split(/\s+/);
      expect(loreSyls, `${item.id} zhZhuyin mismatch`).toHaveLength(loreCjkCount);

      // Non-empty kid-friendly English lore
      expect(lore.en.trim().length).toBeGreaterThanOrEqual(40);
      expect(lore.zh.trim().length).toBeGreaterThanOrEqual(20);

      // Zero Simplified Chinese or Mainland idioms
      const allZh = `${lore.zhName} ${lore.elementLabel} ${lore.originTag} ${lore.zh} ${item.tagline}`;
      expect(allZh).not.toMatch(FORBIDDEN_SIMPLIFIED_OR_MAINLAND_RE);
    }

    // Verify Taiwan MOE readings & neutral-tone (輕聲) Zhuyin accuracy across Wave 1 + Wave 2 + Wave 3
    expect(getCollectibleById('twnm-aiyu-bunny')?.lore?.zhZhuyin).toContain('ㄓㄨㄥˇ ˙ㄗ');
    expect(getCollectibleById('twnm-lantern-fox')?.lore?.zhNameZhuyin).toContain('ㄏㄨˊ ˙ㄌㄧ');
    expect(getCollectibleById('twnm-jiufen-dragon')?.lore?.zhZhuyin).toContain('ㄉㄥ ˙ㄌㄨㄥ');
    expect(getCollectibleById('twwl-blue-magpie')?.lore?.zhZhuyin).toContain('ㄨㄟˇ ˙ㄅㄚ');
    expect(getCollectibleById('twwl-black-bear')?.lore?.zhNameZhuyin).toContain('ㄩㄝˋ ˙ㄌㄧㄤ');
    expect(getCollectibleById('wswt-macaron-frenchie')?.lore?.zhNameZhuyin).toContain('ㄈㄚˇ ㄍㄨㄛˊ');
    expect(getCollectibleById('wswt-matcha-shiba')?.lore?.zhNameZhuyin).toContain('ㄇㄛˇ ㄔㄚˊ ㄊㄨㄢˊ ˙ㄗ');
    expect(getCollectibleById('jpsn-okinawa-turtle')?.lore?.zhNameZhuyin).toContain('ㄅㄛ ˙ㄌㄧ');
    expect(getCollectibleById('stmy-moon-mouse')?.lore?.zhNameZhuyin).toContain('ㄩㄝˋ ˙ㄌㄧㄤ');
    expect(getCollectibleById('wswt-churro-alpaca')?.lore?.zhZhuyin).toContain('ㄉㄧㄢˇ ˙ㄒㄧㄣ');
    expect(getCollectibleById('twlm-sunmoon-bunny')?.lore?.zhZhuyin).toContain('ㄏㄨˊ ㄅㄛˊ');
    expect(getCollectibleById('stmy-pearl-seal')?.lore?.zhZhuyin).toContain('ㄈㄣ ㄇㄧˋ');
    expect(getCollectibleById('jpsn-bamboo-redpanda')?.lore?.zh).toContain('摩挲');
    expect(getCollectibleById('uspk-yellowstone-otter')?.lore?.zhZhuyin).toContain('ㄐㄧㄢˋ ㄒㄧㄝ ㄑㄩㄢˊ');
    expect(getCollectibleById('twfs-pinball-squirrel')?.lore?.zhNameZhuyin).toContain('ㄉㄢˋ ㄓㄨ');
    expect(getCollectibleById('twfs-pomelo-shiba')?.lore?.zhNameZhuyin).toContain('ㄧㄡˋ ˙ㄗ');
    expect(getCollectibleById('ocrl-bubble-seahorse')?.lore?.zhZhuyin).toContain('ㄅㄚˋ ˙ㄅㄚ');
    expect(getCollectibleById('ftms-musicbox-pegasus')?.lore?.zhNameZhuyin).toContain('ㄧㄣ ㄩㄝˋ ㄏㄜˊ');
    expect(getCollectibleById('uspk-smoky-bunny')?.lore?.zhZhuyin).toContain('ㄊㄨㄥˊ ㄕˊ ㄕㄢˇ ㄕㄨㄛˋ');
    expect(getCollectibleById('uspk-denali-caribou')?.lore?.zhZhuyin).toContain('ㄒㄩㄣˊ ㄌㄨˋ');
    expect(getCollectibleById('twfs-springroll-bunny')?.lore?.zhZhuyin).toContain('ㄍㄠ ㄌㄧˊ ㄘㄞˋ');
  });

  it('verifies all 205 WebP assets on disk: exact dimensions, mandatory alpha transparency, file-size budgets & zero orphan files', () => {
    const publicArtDir = path.resolve(process.cwd(), 'public/art');

    // Guard against stray files or subdirectories directly under public/art/
    const artEntries = fs.readdirSync(publicArtDir).sort();
    expect(artEntries).toEqual(['cards', 'decor', 'figurines', 'packs', 'rooms', 'scenes']);

    // 1. 8 Room dioramas: strictly 1600x900, < 250 kB, zero orphans
    const expectedRoomFiles = CRITTER_ROOM_THEMES.map((r) => `${r.id}.webp`).sort();
    const actualRoomFiles = fs.readdirSync(path.join(publicArtDir, 'rooms')).sort();
    expect(actualRoomFiles).toEqual(expectedRoomFiles);
    for (const file of expectedRoomFiles) {
      const full = path.join(publicArtDir, 'rooms', file);
      const buf = fs.readFileSync(full);
      expect(buf.length, `${file} too small`).toBeGreaterThan(10 * 1024);
      expect(buf.length, `${file} exceeds 250 kB`).toBeLessThan(250 * 1024);
      const hdr = parseWebpHeader(buf, `rooms/${file}`);
      expect([hdr.width, hdr.height], `rooms/${file} must be 1600x900`).toEqual([1600, 900]);
    }

    // 1b. 3 Flagship watercolor scene backdrops: strictly 1200x675, < 200 kB, zero orphans
    const expectedSceneFiles = [...QV_STORYBOOK_SCENE_FILES].sort();
    const actualSceneFiles = fs.readdirSync(path.join(publicArtDir, 'scenes')).sort();
    expect(actualSceneFiles).toEqual(expectedSceneFiles);
    for (const file of expectedSceneFiles) {
      const full = path.join(publicArtDir, 'scenes', file);
      const buf = fs.readFileSync(full);
      expect(buf.length, `scenes/${file} too small`).toBeGreaterThan(10 * 1024);
      expect(buf.length, `scenes/${file} exceeds 200 kB`).toBeLessThan(200 * 1024);
      const hdr = parseWebpHeader(buf, `scenes/${file}`);
      expect([hdr.width, hdr.height], `scenes/${file} must be 1200x675`).toEqual([1200, 675]);
    }

    // 2. 16 Transparent watercolor room decors: mandatory alpha flag, longest edge 240px, < 50 kB, zero orphans
    const expectedDecorFiles = ROOM_DECOR_ITEMS.map((d) => `${d.id}.webp`).sort();
    const actualDecorFiles = fs.readdirSync(path.join(publicArtDir, 'decor')).sort();
    expect(actualDecorFiles).toEqual(expectedDecorFiles);
    for (const file of expectedDecorFiles) {
      const full = path.join(publicArtDir, 'decor', file);
      const buf = fs.readFileSync(full);
      expect(buf.length, `${file} too small`).toBeGreaterThan(1024);
      expect(buf.length, `${file} exceeds 50 kB`).toBeLessThan(50 * 1024);
      const hdr = parseWebpHeader(buf, `decor/${file}`);
      expect(hdr.hasAlpha, `decor/${file} MUST carry WebP alpha transparency`).toBe(true);
      expect(Math.max(hdr.width, hdr.height), `decor/${file} longest edge must be 240px`).toBe(240);
    }

    // 3. 22 Pack foil covers: 12 classic (8 base + 4 seasonal/savory, 360x480) + 10 Storybook (480x720), < 50 kB, zero orphans
    const allClassicPackTextures = [...VALID_PACK_TEXTURE_CATEGORIES, ...EXTRA_CLASSIC_PACK_TEXTURES];
    const expectedPackFiles = [
      ...allClassicPackTextures.map((c) => `${c}.webp`),
      ...STORYBOOK_PACK_IDS.map((id) => `${id}.webp`),
    ].sort();
    const actualPackFiles = fs.readdirSync(path.join(publicArtDir, 'packs')).sort();
    expect(actualPackFiles).toEqual(expectedPackFiles);

    for (const cat of allClassicPackTextures) {
      const full = path.join(publicArtDir, 'packs', `${cat}.webp`);
      const buf = fs.readFileSync(full);
      expect(buf.length, `packs/${cat}.webp exceeds 50 kB`).toBeLessThan(50 * 1024);
      const hdr = parseWebpHeader(buf, `packs/${cat}.webp`);
      expect([hdr.width, hdr.height], `packs/${cat}.webp must be 360x480`).toEqual([360, 480]);
    }
    expect(getPackCoverUrl('halloween', 'holidays')).toBe('./art/packs/holidays-spooky.webp');
    expect(getPackCoverUrl('lunar', 'holidays')).toBe('./art/packs/holidays-lunar.webp');
    expect(getPackCoverUrl('easter', 'holidays')).toBe('./art/packs/holidays-spring.webp');
    expect(getPackCoverUrl('sushi', 'food')).toBe('./art/packs/food-savory.webp');
    expect(getPackCoverUrl('winter', 'holidays')).toBe('./art/packs/holidays.webp');
    for (const packId of STORYBOOK_PACK_IDS) {
      const full = path.join(publicArtDir, 'packs', `${packId}.webp`);
      const buf = fs.readFileSync(full);
      expect(buf.length, `packs/${packId}.webp too small`).toBeGreaterThan(1024);
      expect(buf.length, `packs/${packId}.webp exceeds 50 kB`).toBeLessThan(50 * 1024);
      const hdr = parseWebpHeader(buf, `packs/${packId}.webp`);
      expect([hdr.width, hdr.height], `packs/${packId}.webp must be 480x720`).toEqual([480, 720]);
    }

    // 4. 80 Full-art cards (540x720, < 75 kB) & 80 Transparent figurines (288x288, alpha=true, < 35 kB), zero orphans
    const expectedStorybookFiles = STORYBOOK_COLLECTIBLES.map((item) => `${item.id}.webp`).sort();
    const actualCardFiles = fs.readdirSync(path.join(publicArtDir, 'cards')).sort();
    const actualFigFiles = fs.readdirSync(path.join(publicArtDir, 'figurines')).sort();
    expect(actualCardFiles).toEqual(expectedStorybookFiles);
    expect(actualFigFiles).toEqual(expectedStorybookFiles);

    for (const item of STORYBOOK_COLLECTIBLES) {
      const cardPath = path.join(publicArtDir, 'cards', `${item.id}.webp`);
      const cardBuf = fs.readFileSync(cardPath);
      expect(cardBuf.length, `cards/${item.id}.webp too small`).toBeGreaterThan(5 * 1024);
      expect(cardBuf.length, `cards/${item.id}.webp exceeds 75 kB`).toBeLessThan(75 * 1024);
      const cardHdr = parseWebpHeader(cardBuf, `cards/${item.id}.webp`);
      expect([cardHdr.width, cardHdr.height], `cards/${item.id}.webp must be 540x720`).toEqual([540, 720]);

      const figPath = path.join(publicArtDir, 'figurines', `${item.id}.webp`);
      const figBuf = fs.readFileSync(figPath);
      expect(figBuf.length, `figurines/${item.id}.webp too small`).toBeGreaterThan(1024);
      expect(figBuf.length, `figurines/${item.id}.webp exceeds 35 kB`).toBeLessThan(35 * 1024);
      const figHdr = parseWebpHeader(figBuf, `figurines/${item.id}.webp`);
      expect(figHdr.hasAlpha, `figurines/${item.id}.webp MUST carry WebP alpha transparency`).toBe(true);
      expect([figHdr.width, figHdr.height], `figurines/${item.id}.webp must be 288x288`).toEqual([288, 288]);
    }
  });

  it('keeps .github/workflows/deploy-pages.yml 209-WebP asset lists 100% synced with live catalogs (anti-drift)', () => {
    const ciPath = path.resolve(process.cwd(), '.github/workflows/deploy-pages.yml');
    const yml = fs.readFileSync(ciPath, 'utf8');

    const ciRooms = extractCiStringArray(yml, 'expectedRooms');
    const ciScenes = extractCiStringArray(yml, 'expectedScenes');
    const ciDecors = extractCiStringArray(yml, 'expectedDecors');
    const ciPacks = extractCiStringArray(yml, 'expectedPackCats');
    const ciStorybookIds = extractCiStringArray(yml, 'expectedStorybookIds');

    // Enforce zero duplicates in every CI array
    expect(new Set(ciRooms).size).toBe(ciRooms.length);
    expect(new Set(ciScenes).size).toBe(ciScenes.length);
    expect(new Set(ciDecors).size).toBe(ciDecors.length);
    expect(new Set(ciPacks).size).toBe(ciPacks.length);
    expect(new Set(ciStorybookIds).size).toBe(ciStorybookIds.length);

    // Exact 1:1 parity against live TypeScript single sources of truth
    expect([...ciRooms].sort()).toEqual(CRITTER_ROOM_THEMES.map((r) => `${r.id}.webp`).sort());
    expect([...ciScenes].sort()).toEqual([...QV_STORYBOOK_SCENE_FILES].sort());
    expect([...ciDecors].sort()).toEqual(ROOM_DECOR_ITEMS.map((d) => `${d.id}.webp`).sort());
    expect([...ciPacks].sort()).toEqual(
      [...VALID_PACK_TEXTURE_CATEGORIES, ...EXTRA_CLASSIC_PACK_TEXTURES, ...STORYBOOK_PACK_IDS].sort(),
    );
    expect([...ciStorybookIds].sort()).toEqual(STORYBOOK_COLLECTIBLES.map((c) => c.id).sort());
  });

  it('supports opening, 5-pack bursts, set completion bonuses, shiny crafting, room housing & JSON backup roundtrip', () => {
    let state = { ...createInitialPlayerState('Taiwan Explorer'), tokens: 500 };

    // Single pull costs 35 Tokens
    const single = openMysteryPack(state, 'tw-nightmarket', () => 0.1);
    expect(single.ok).toBe(true);
    if (!single.ok) return;
    expect(single.state.tokens).toBe(465);
    expect(single.collectible.packId).toBe('tw-nightmarket');
    expect(single.collectible.artStyle).toBe('storybook');
    state = single.state;

    // 5-pack multi-open costs 175 Tokens
    const multi = openMysteryPackMulti(state, 'tw-wildlife', 5, () => 0.45);
    expect(multi.ok).toBe(true);
    if (!multi.ok) return;
    expect(multi.state.tokens).toBe(290);
    expect(multi.pulls).toHaveLength(5);
    expect(multi.pulls.every((p) => p.collectible.packId === 'tw-wildlife')).toBe(true);
    state = multi.state;

    // Complete tw-nightmarket, craft Shiny, house in Critter Room, and claim deluxe 50 Tokens + 25 Star Dust bonus
    const nmItems = getCollectiblesByPack('tw-nightmarket');
    const fullVault = { ...state.vault };
    for (const item of nmItems) {
      fullVault[item.id] = 3;
    }
    state = {
      ...state,
      vault: fullVault,
      equippedCollectibleId: 'twnm-boba-bear',
    };

    const shinyRes = craftShinyCollectible(state, 'twnm-boba-bear');
    expect(shinyRes.ok).toBe(true);
    if (shinyRes.ok) state = shinyRes.state;
    expect(state.shinyVault?.['twnm-boba-bear']).toBe(true);

    state = placeCritterInRoomSlot(state, 0, 'twnm-boba-bear');
    expect(state.critterRoom?.slots[0]).toBe('twnm-boba-bear');

    const bonusRes = claimPackCompletionReward(state, 'tw-nightmarket');
    expect(bonusRes.ok).toBe(true);
    if (bonusRes.ok) {
      expect(bonusRes.tokensAwarded).toBe(50);
      expect(bonusRes.starDustAwarded).toBe(25);
      state = bonusRes.state;
    }

    // Wave 2 single pull (world-sweets) & 5-pack burst (starlight-myths)
    state = { ...state, tokens: 300 };
    const w2Single = openMysteryPack(state, 'world-sweets', () => 0.15);
    expect(w2Single.ok).toBe(true);
    if (!w2Single.ok) return;
    expect(w2Single.state.tokens).toBe(265);
    expect(w2Single.collectible.packId).toBe('world-sweets');
    expect(w2Single.collectible.artStyle).toBe('storybook');
    state = w2Single.state;

    const w2Multi = openMysteryPackMulti(state, 'starlight-myths', 5, () => 0.55);
    expect(w2Multi.ok).toBe(true);
    if (!w2Multi.ok) return;
    expect(w2Multi.state.tokens).toBe(90);
    expect(w2Multi.pulls).toHaveLength(5);
    expect(w2Multi.pulls.every((p) => p.collectible.packId === 'starlight-myths')).toBe(true);
    state = w2Multi.state;

    // House a Wave 2 figurine & complete tw-landmarks
    const lmItems = getCollectiblesByPack('tw-landmarks');
    const updatedVault: Record<string, number> = {
      ...state.vault,
      'stmy-eclipse-pegasus': 3,
      'jpsn-sakura-fox': 1,
    };
    for (const item of lmItems) {
      updatedVault[item.id] = 1;
    }
    state = { ...state, vault: updatedVault };
    const pegasusShiny = craftShinyCollectible(state, 'stmy-eclipse-pegasus');
    expect(pegasusShiny.ok).toBe(true);
    if (pegasusShiny.ok) state = pegasusShiny.state;
    state = placeCritterInRoomSlot(state, 1, 'stmy-eclipse-pegasus');
    const lmBonus = claimPackCompletionReward(state, 'tw-landmarks');
    expect(lmBonus.ok).toBe(true);
    if (lmBonus.ok) {
      expect(lmBonus.tokensAwarded).toBe(50);
      expect(lmBonus.starDustAwarded).toBe(25);
      state = lmBonus.state;
    }

    // Wave 3 single pull (us-parks) & 5-pack burst (ocean-coral)
    state = { ...state, tokens: 300 };
    const w3Single = openMysteryPack(state, 'us-parks', () => 0.2);
    expect(w3Single.ok).toBe(true);
    if (!w3Single.ok) return;
    expect(w3Single.state.tokens).toBe(265);
    expect(w3Single.collectible.packId).toBe('us-parks');
    expect(w3Single.collectible.artStyle).toBe('storybook');
    state = w3Single.state;

    const w3Multi = openMysteryPackMulti(state, 'ocean-coral', 5, () => 0.65);
    expect(w3Multi.ok).toBe(true);
    if (!w3Multi.ok) return;
    expect(w3Multi.state.tokens).toBe(90);
    expect(w3Multi.pulls).toHaveLength(5);
    expect(w3Multi.pulls.every((p) => p.collectible.packId === 'ocean-coral')).toBe(true);
    state = w3Multi.state;

    // House a Wave 3 figurine & complete fairytale-music
    const fmItems = getCollectiblesByPack('fairytale-music');
    const w3Vault: Record<string, number> = {
      ...state.vault,
      'ocrl-whale-shark': 3,
      'twfs-pomelo-shiba': 1,
    };
    for (const item of fmItems) {
      w3Vault[item.id] = 1;
    }
    state = { ...state, vault: w3Vault };
    const whaleShiny = craftShinyCollectible(state, 'ocrl-whale-shark');
    expect(whaleShiny.ok).toBe(true);
    if (whaleShiny.ok) state = whaleShiny.state;
    state = placeCritterInRoomSlot(state, 2, 'ocrl-whale-shark');
    const fmBonus = claimPackCompletionReward(state, 'fairytale-music');
    expect(fmBonus.ok).toBe(true);
    if (fmBonus.ok) {
      expect(fmBonus.tokensAwarded).toBe(50);
      expect(fmBonus.starDustAwarded).toBe(25);
      state = fmBonus.state;
    }

    // Export & re-import JSON backup preserving Wave 1 + Wave 2 + Wave 3 Storybook avatars, shiny, vault, room, and claimed bonuses
    const json = exportPlayerStateJson(state);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.equippedCollectibleId).toBe('twnm-boba-bear');
    expect(restored.state.shinyVault?.['twnm-boba-bear']).toBe(true);
    expect(restored.state.shinyVault?.['stmy-eclipse-pegasus']).toBe(true);
    expect(restored.state.shinyVault?.['ocrl-whale-shark']).toBe(true);
    expect(restored.state.critterRoom?.slots[1]).toBe('stmy-eclipse-pegasus');
    expect(restored.state.critterRoom?.slots[2]).toBe('ocrl-whale-shark');
    expect(restored.state.claimedPackCompletionIds).toContain('tw-nightmarket');
    expect(restored.state.claimedPackCompletionIds).toContain('tw-landmarks');
    expect(restored.state.claimedPackCompletionIds).toContain('fairytale-music');
    expect(getCollectibleById('twnm-boba-bear')?.lore?.zhName).toBe('珍珠奶茶小熊');
    expect(getCollectibleById('stmy-eclipse-pegasus')?.lore?.zhName).toBe('日月雙子星天馬');
    expect(getCollectibleById('ocrl-whale-shark')?.lore?.zhName).toBe('星海彩虹鯨鯊王');
  });
});
