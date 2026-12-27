import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingleFile = process.env.SINGLE_FILE === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    ...(isSingleFile ? [viteSingleFile()] : []),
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
                if (id.includes('/src/subjects/english/spellingSetsPhase13C')) {
                  return 'subject-english-spelling-p13c';
                }
                if (
                  id.includes('/src/subjects/english/spellingSets') ||
                  id.includes('/src/subjects/english/spellingTypes') ||
                  id.includes('/src/subjects/english/spellingOrigins') ||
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
                  id.includes('/src/subjects/chinese/wordSetsPhase11') ||
                  id.includes('/src/subjects/chinese/readingQuestsPhase11')
                ) {
                  return 'subject-chinese-phase11';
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
                  id.includes('/src/subjects/math/questSetsPhase11') ||
                  id.includes('/src/subjects/math/mathGeneratorPhase11')
                ) {
                  return 'subject-math-phase11';
                }
                if (id.includes('/src/subjects/math/')) return 'subject-math';
                if (id.includes('/src/subjects/logic/')) return 'subject-logic';
                if (id.includes('/src/subjects/explore/scienceUnits')) {
                  return 'subject-explore-science';
                }
                if (id.includes('/src/subjects/explore/socialUnits')) {
                  return 'subject-explore-social';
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
