import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingleFile = process.env.SINGLE_FILE === '1';

function collectRelativeFiles(baseDir: string, relPrefix: string, exts: readonly string[]): string[] {
  if (!fs.existsSync(baseDir)) return [];
  const results: string[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      const relPath = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (exts.some((ext) => entry.name.endsWith(ext))) {
        results.push(relPath);
      }
    }
  };
  walk(baseDir, relPrefix);
  return results.sort();
}

function questvaultPwaPrecachePlugin(): Plugin {
  return {
    name: 'questvault-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      const artDir = path.join(distDir, 'art');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;
      const assets = fs
        .readdirSync(assetsDir)
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .sort()
        .map((f) => `./assets/${f}`);
      const artAssets = collectRelativeFiles(artDir, './art', ['.webp', '.avif', '.png', '.svg']);
      const codeHasher = createHash('sha256');
      for (const a of assets) {
        codeHasher.update(a);
        codeHasher.update('\n');
      }
      const codeHash = codeHasher.digest('hex').slice(0, 10);
      const cacheName = `questvault-pwa-${codeHash}`;

      const artHasher = createHash('sha256');
      for (const rel of artAssets) {
        artHasher.update(rel);
        artHasher.update('\0');
        const absPath = path.join(distDir, rel.replace(/^\.\//, ''));
        if (fs.existsSync(absPath)) {
          artHasher.update(fs.readFileSync(absPath));
        }
        artHasher.update('\n');
      }
      const artHash = artHasher.digest('hex').slice(0, 10);
      const artCacheName = `questvault-art-${artHash}`;

      const rawSw = fs.readFileSync(swPath, 'utf-8');
      const patched = rawSw
        .replace(/__QV_CACHE_NAME__/g, cacheName)
        .replace(/__QV_ART_CACHE_NAME__/g, artCacheName)
        .replace('/*__QV_PRECACHE_ASSETS__*/ []', JSON.stringify(assets))
        .replace('/*__QV_ART_ASSETS__*/ []', JSON.stringify(artAssets));
      fs.writeFileSync(swPath, patched, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    ...(isSingleFile ? [viteSingleFile()] : [questvaultPwaPrecachePlugin()]),
  ],
  ...(!isSingleFile
    ? {
        build: {
          rollupOptions: {
            output: {
              manualChunks(id: string) {
                if (id.includes('node_modules')) {
                  if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
                    return 'vendor-react';
                  }
                  if (id.includes('/motion/') || id.includes('/framer-motion/') || id.includes('/lucide-react/')) {
                    return 'vendor-ui';
                  }
                  return 'vendor-misc';
                }
                if (
                  id.includes('/src/subjects/english/grammarSetsWave4') ||
                  id.includes('/src/subjects/english/readingQuestsWave4') ||
                  id.includes('/src/subjects/english/rootFamiliesWave4') ||
                  id.includes('/src/subjects/english/figurativeSetsWave4')
                ) {
                  return 'subject-english-wave4';
                }
                if (
                  id.includes('/src/subjects/english/grammarSetsWave2B') ||
                  id.includes('/src/subjects/english/grammarRuleTipZh')
                ) {
                  return 'subject-english-wave2b';
                }
                if (id.includes('/src/subjects/english/readingQuestsExpansion')) {
                  return 'subject-english-reading-exp';
                }
                if (
                  id.includes('/src/subjects/english/englishChapterStoriesGrade6') ||
                  id.includes('/src/subjects/english/grammarSetsGrade6Expansion') ||
                  id.includes('/src/subjects/english/figurativeSetsGrade6Expansion')
                ) {
                  return 'subject-english-g6-exp';
                }
                if (
                  id.includes('/src/subjects/english/wordSetsGrade6') ||
                  id.includes('/src/subjects/english/readingQuestsGrade6') ||
                  id.includes('/src/subjects/english/grammarSetsGrade6') ||
                  id.includes('/src/subjects/english/rootFamiliesGrade6') ||
                  id.includes('/src/subjects/english/figurativeSetsGrade6')
                ) {
                  return 'subject-english-grade6';
                }
                if (
                  id.includes('/src/subjects/english/wordSetsPhase11') ||
                  id.includes('/src/subjects/english/readingQuestsPhase11') ||
                  id.includes('/src/subjects/english/grammarSetsPhase11')
                ) {
                  return 'subject-english-phase11';
                }
                if (
                  id.includes('/src/subjects/english/figurativeSets') ||
                  id.includes('/src/subjects/english/figurativeTypes')
                ) {
                  return 'subject-english-phase8';
                }
                if (id.includes('/src/subjects/english/spellingZhMeanings')) {
                  return 'subject-english-spelling-zh';
                }
                if (id.includes('/src/subjects/english/spellingSetsPhase13B')) {
                  return 'subject-english-spelling-p13b';
                }
                if (
                  id.includes('/src/subjects/english/spellingSetsPhase13C') ||
                  id.includes('/src/subjects/english/spellingSetsHomophones')
                ) {
                  return 'subject-english-spelling-p13c';
                }
                if (id.includes('/src/subjects/english/spellingExamEngine')) {
                  return 'subject-english-spelling-prep';
                }
                if (
                  id.includes('/src/subjects/english/spellingTypes') ||
                  id.includes('/src/subjects/english/spellingOrigins') ||
                  id.includes('/src/subjects/english/spellingStateHelpers')
                ) {
                  return 'shared-core';
                }
                if (
                  id.includes('/src/subjects/english/spellingSets') ||
                  id.includes('/src/subjects/english/spellingDiagnosticEngine') ||
                  id.includes('/src/subjects/english/englishChapter')
                ) {
                  return 'subject-english-phase5';
                }
                if (
                  id.includes('/src/subjects/english/rootFamilies') ||
                  id.includes('/src/subjects/english/grammarSets') ||
                  id.includes('/src/subjects/english/rootEngine')
                ) {
                  return 'subject-english-phase4';
                }
                if (id.includes('/src/subjects/english/')) return 'subject-english';
                if (
                  id.includes('/src/subjects/chinese/commonEasyChars') ||
                  id.includes('/src/subjects/chinese/listeningMistakeHelpers')
                ) {
                  return 'shared-core';
                }
                if (id.includes('/src/subjects/chinese/shortEssayPromptsWave4')) {
                  return 'subject-chinese-wave4';
                }
                if (id.includes('/src/subjects/chinese/readingQuestsWave3')) {
                  return 'subject-chinese-wave3';
                }
                if (
                  id.includes('/src/subjects/chinese/wordSetsWave2B') ||
                  id.includes('/src/subjects/chinese/chineseRhetoricWave2B') ||
                  id.includes('/src/subjects/chinese/sentencePatternSetsWave2B') ||
                  id.includes('/src/subjects/chinese/heritagePhoneticsLab')
                ) {
                  return 'subject-chinese-wave2b';
                }
                if (id.includes('/src/subjects/chinese/readingQuestsExpansion')) {
                  return 'subject-chinese-reading-exp';
                }
                if (
                  id.includes('/src/subjects/chinese/chapterStoriesGrade6') ||
                  id.includes('/src/subjects/chinese/radicalFamiliesGrade6') ||
                  id.includes('/src/subjects/chinese/sentencePatternSetsGrade6') ||
                  id.includes('/src/subjects/chinese/measureIdiomGrade6Expansion')
                ) {
                  return 'subject-chinese-g6-exp';
                }
                if (
                  id.includes('/src/subjects/chinese/wordSetsGrade6') ||
                  id.includes('/src/subjects/chinese/readingQuestsGrade6') ||
                  id.includes('/src/subjects/chinese/lookAlikeSetsGrade6') ||
                  id.includes('/src/subjects/chinese/idiomContextSetsGrade6')
                ) {
                  return 'subject-chinese-grade6';
                }
                if (
                  id.includes('/src/subjects/chinese/wordSetsPhase11') ||
                  id.includes('/src/subjects/chinese/readingQuestsPhase11')
                ) {
                  return 'subject-chinese-phase11';
                }
                if (
                  id.includes('/src/subjects/chinese/typoPunctuationSets') ||
                  id.includes('/src/subjects/chinese/chineseRhetoricSets') ||
                  id.includes('/src/subjects/chinese/shortEssayPrompts') ||
                  id.includes('/src/subjects/chinese/twPracticalTypes')
                ) {
                  return 'subject-chinese-tw-practical';
                }
                if (
                  id.includes('/src/subjects/chinese/lookAlike')
                ) {
                  return 'subject-chinese-phase8';
                }
                if (
                  id.includes('/src/subjects/chinese/sentencePattern') ||
                  id.includes('/src/subjects/chinese/chapterStoriesSeason2')
                ) {
                  return 'subject-chinese-phase5';
                }
                if (id.includes('/src/subjects/chinese/chapterStories')) return 'subject-chinese-chapters';
                if (
                  id.includes('/src/subjects/chinese/measureSets') ||
                  id.includes('/src/subjects/chinese/idiomContextSets') ||
                  id.includes('/src/subjects/chinese/measureIdiomSets')
                ) {
                  return 'subject-chinese-phase4';
                }
                if (id.includes('/src/subjects/chinese/')) return 'subject-chinese';
                if (
                  id.includes('/src/subjects/math/factFluencyEngine') ||
                  id.includes('/src/subjects/math/clockMeasureUnitIds')
                ) {
                  return 'shared-core';
                }
                if (id.includes('/src/subjects/math/mathGeneratorWave4WordProblems')) {
                  return 'subject-math-wave4';
                }
                if (id.includes('/src/subjects/math/mathZhWordProblems')) {
                  return 'subject-math-wave3';
                }
                if (
                  id.includes('/src/subjects/math/questSetsExpansion2') ||
                  id.includes('/src/subjects/math/mathGeneratorExpansion2')
                ) {
                  return 'subject-math-expansion2';
                }
                if (
                  id.includes('/src/subjects/math/questSetsPhase11') ||
                  id.includes('/src/subjects/math/mathGeneratorPhase11')
                ) {
                  return 'subject-math-phase11';
                }
                if (
                  id.includes('/src/subjects/math/questSetsGrade6') ||
                  id.includes('/src/subjects/math/mathGeneratorGrade6')
                ) {
                  return 'subject-math-grade6';
                }
                if (
                  id.includes('/src/subjects/math/questSetsWave2') ||
                  id.includes('/src/subjects/math/mathGeneratorWave2')
                ) {
                  return 'subject-math-wave2';
                }
                if (id.includes('/src/subjects/math/')) return 'subject-math';
                if (id.includes('/src/subjects/logic/logicTypes')) {
                  return 'shared-core';
                }
                if (id.includes('/src/subjects/logic/')) return 'subject-logic';
                if (id.includes('/src/subjects/explore/scienceInquiryWave3')) {
                  return 'subject-explore-science-w3';
                }
                if (id.includes('/src/subjects/explore/scienceUnitsWave2')) {
                  return 'subject-explore-science-w2';
                }
                if (id.includes('/src/subjects/explore/socialUnitsWave2')) {
                  return 'subject-explore-social-w2';
                }
                if (id.includes('/src/subjects/explore/scienceUnitsExpansion')) {
                  return 'subject-explore-science-exp';
                }
                if (id.includes('/src/subjects/explore/socialUnitsExpansion')) {
                  return 'subject-explore-social-exp';
                }
                if (id.includes('/src/subjects/explore/scienceUnitsGrade6')) {
                  return 'subject-explore-science-g6';
                }
                if (id.includes('/src/subjects/explore/socialUnitsGrade6')) {
                  return 'subject-explore-social-g6';
                }
                if (id.includes('/src/subjects/explore/scienceUnits')) {
                  return 'subject-explore-science';
                }
                if (id.includes('/src/subjects/explore/socialUnits')) {
                  return 'subject-explore-social';
                }
                if (id.includes('/src/core/exam/heldOutBanks/examZhuyinMap')) {
                  return 'exam-bank-zhuyin';
                }
                if (
                  id.includes('/src/core/exam/heldOutBanks/exploreScienceExamBank') ||
                  id.includes('/src/core/exam/heldOutBanks/exploreSocialExamBank')
                ) {
                  return 'exam-bank-explore';
                }
                if (id.includes('/src/core/exam/heldOutBanks/englishExamBank')) {
                  return 'exam-bank-english';
                }
                if (id.includes('/src/core/exam/heldOutBanks/chineseExamBank')) {
                  return 'exam-bank-chinese';
                }
                if (
                  id.includes('/src/core/exam/examGenerator') ||
                  id.includes('/src/core/exam/examTransformers') ||
                  id.includes('/src/core/exam/examFormatUpgrades')
                ) {
                  return 'exam-engine';
                }
                if (
                  id.includes('/src/core/exam/examTypes') ||
                  id.includes('/src/core/exam/aiExamPrompt')
                ) {
                  return 'shared-core';
                }
                if (id.includes('/src/core/cloudSyncScript')) {
                  return 'cloud-sync-tools';
                }
                if (
                  id.includes('/src/core/placementScoring') ||
                  id.includes('/src/core/mastery') ||
                  id.includes('/src/core/date') ||
                  id.includes('/src/core/roomCatalog')
                ) {
                  return 'shared-core';
                }
                if (
                  id.includes('/src/core/packs.ts') ||
                  id.includes('/src/core/packsPhase2D') ||
                  id.includes('/src/core/packsPhase6') ||
                  id.includes('/src/core/packsPhase8') ||
                  id.includes('/src/core/packsStorybook')
                ) {
                  return 'catalog-packs';
                }
                if (
                  id.includes('/src/ui/artwork/MathVisual') ||
                  id.includes('/src/ui/artwork/SvgFraction')
                ) {
                  return 'artwork-math';
                }
                if (
                  id.includes('/src/ui/artwork/InteractiveTaiwanMapSvg') ||
                  id.includes('/src/ui/artwork/InteractiveScienceLabSvg')
                ) {
                  return 'artwork-explore-interactive';
                }
                if (
                  id.includes('/src/ui/artwork/BossArt') ||
                  id.includes('/src/ui/artwork/CritterRoomArt')
                ) {
                  return 'artwork-phase4';
                }
                if (id.includes('/src/ui/artwork/phase6Collectibles')) {
                  return 'artwork-phase6-collectibles';
                }
                if (id.includes('/src/ui/artwork/phase8Collectibles')) {
                  return 'artwork-phase8-collectibles';
                }
                if (id.includes('/src/ui/artwork/TowerDefenseSvg')) {
                  return 'artwork-phase6';
                }
                if (
                  id.includes('/src/ui/artwork/SpatialVisual') ||
                  id.includes('/src/ui/artwork/LogicVisual')
                ) {
                  return 'artwork-logic';
                }
                if (
                  id.includes('/src/ui/artwork/ExploreScienceSvg') ||
                  id.includes('/src/ui/artwork/ExploreSocialSvg')
                ) {
                  return 'artwork-explore';
                }
                if (
                  id.includes('/src/ui/artwork/SpellingStageSvg') ||
                  id.includes('/src/ui/artwork/SpellingDiagnosticSvg')
                ) {
                  return 'artwork-spelling';
                }
                if (id.includes('/src/ui/artwork/ClockMeasureSvg')) {
                  return 'artwork-clock-measure';
                }
                if (id.includes('/src/ui/artwork/ParentTrendSvg')) {
                  return 'artwork-parent';
                }
                if (id.includes('/src/ui/artwork/')) return 'artwork-svg';
                return undefined;
              },
            },
          },
        },
      }
    : {}),
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
