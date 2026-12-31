#!/usr/bin/env node
/**
 * QuestVault Single-Source Distribution & PWA Precache Verifier.
 *
 * Used identically by local `npm run verify:dist` and GitHub Actions CI
 * (`.github/workflows/deploy-pages.yml`) to eliminate hardcoded asset lists:
 *   1. Enforces JS bundle chunk caps (<500 kB all, <80 kB shared-core, <380 kB index).
 *   2. Enforces 100% file-for-file parity between `public/art/` (already verified
 *      against live TS catalogs by `tests/storybookPacks.test.ts`) and `dist/art/`,
 *      plus strict tiered WebP byte budgets.
 *   3. Enforces 100% exact path parity in `dist/sw.js` for all `dist/assets/*.{js,css}`
 *      and all `dist/art/**\/*.webp` with zero unreplaced template placeholders.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const DIST_JS_BUDGETS = {
  maxChunkKb: 500,
  sharedCoreKb: 80,
  indexEntryKb: 380,
};

export const DIST_WEBP_BUDGETS = {
  rooms: 250,
  scenes: 200,
  decor: 50,
  packs: 50,
  cards: 75,
  figurines: 35,
};

const EXPECTED_ART_SUBDIRS = Object.keys(DIST_WEBP_BUDGETS).sort();

const UNREPLACED_SW_PLACEHOLDERS = [
  '__QV_CACHE_NAME__',
  '__QV_ART_CACHE_NAME__',
  '/*__QV_PRECACHE_ASSETS__*/',
  '/*__QV_ART_ASSETS__*/',
];

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function listFilesSorted(dir, predicate) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(predicate).sort();
}

export function verifyDist(rootDir = process.cwd()) {
  const distDir = path.join(rootDir, 'dist');
  const publicArtDir = path.join(rootDir, 'public', 'art');
  const distArtDir = path.join(distDir, 'art');
  const assetsDir = path.join(distDir, 'assets');
  const swPath = path.join(distDir, 'sw.js');

  if (!fs.existsSync(distDir)) fail('dist/ directory not found. Run `npm run build` first.');
  if (!fs.existsSync(assetsDir)) fail('dist/assets/ directory not found.');
  if (!fs.existsSync(swPath)) fail('dist/sw.js not found.');
  if (!fs.existsSync(publicArtDir)) fail('public/art/ directory not found.');
  if (!fs.existsSync(distArtDir)) fail('dist/art/ directory not found.');

  // 1. JS & CSS assets + strict JS chunk budgets
  const jsFiles = listFilesSorted(assetsDir, (f) => f.endsWith('.js'));
  const cssFiles = listFilesSorted(assetsDir, (f) => f.endsWith('.css'));
  if (jsFiles.length === 0) fail('No JS chunks found in dist/assets/.');
  if (cssFiles.length === 0) fail('No CSS bundles found in dist/assets/.');

  let maxJsBytes = 0;
  let maxJsFile = '';
  for (const f of jsFiles) {
    const sz = fs.statSync(path.join(assetsDir, f)).size;
    if (sz > maxJsBytes) {
      maxJsBytes = sz;
      maxJsFile = f;
    }
    if (sz >= DIST_JS_BUDGETS.maxChunkKb * 1024) {
      fail(`Vite JS chunk exceeds ${DIST_JS_BUDGETS.maxChunkKb} kB: ${f} (${(sz / 1024).toFixed(2)} kB)`);
    }
    if (f.startsWith('shared-core-') && sz >= DIST_JS_BUDGETS.sharedCoreKb * 1024) {
      fail(`shared-core chunk regressed >= ${DIST_JS_BUDGETS.sharedCoreKb} kB: ${f} (${(sz / 1024).toFixed(2)} kB)`);
    }
    if (f.startsWith('index-') && sz >= DIST_JS_BUDGETS.indexEntryKb * 1024) {
      fail(`Home index entry chunk regressed >= ${DIST_JS_BUDGETS.indexEntryKb} kB: ${f} (${(sz / 1024).toFixed(2)} kB)`);
    }
  }

  // 2. Transitive public/art/ <-> dist/art/ exact parity + tiered WebP size budgets
  const publicSubdirs = fs.readdirSync(publicArtDir).sort();
  const distSubdirs = fs.readdirSync(distArtDir).sort();
  if (JSON.stringify(publicSubdirs) !== JSON.stringify(EXPECTED_ART_SUBDIRS)) {
    fail(`Unexpected subdirectories in public/art/: ${JSON.stringify(publicSubdirs)}`);
  }
  if (JSON.stringify(distSubdirs) !== JSON.stringify(EXPECTED_ART_SUBDIRS)) {
    fail(`Unexpected subdirectories in dist/art/: ${JSON.stringify(distSubdirs)}`);
  }

  const expectedArtRelPaths = [];
  const artSummaryParts = [];

  for (const cat of EXPECTED_ART_SUBDIRS) {
    const maxKb = DIST_WEBP_BUDGETS[cat];
    const pubCatDir = path.join(publicArtDir, cat);
    const distCatDir = path.join(distArtDir, cat);
    const pubFiles = listFilesSorted(pubCatDir, (f) => !f.startsWith('.'));
    const distFiles = listFilesSorted(distCatDir, (f) => !f.startsWith('.'));

    if (pubFiles.length === 0) {
      fail(`public/art/${cat}/ is empty.`);
    }
    if (JSON.stringify(distFiles) !== JSON.stringify(pubFiles)) {
      const missing = pubFiles.filter((f) => !distFiles.includes(f));
      const extra = distFiles.filter((f) => !pubFiles.includes(f));
      fail(`dist/art/${cat}/ diverged from public/art/${cat}/ (missing=${JSON.stringify(missing)}, extra=${JSON.stringify(extra)})`);
    }

    let maxCatBytes = 0;
    for (const f of distFiles) {
      if (!f.endsWith('.webp')) {
        fail(`Non-WebP file found in dist/art/${cat}/: ${f}`);
      }
      const full = path.join(distCatDir, f);
      const sz = fs.statSync(full).size;
      if (sz <= 0) fail(`Empty WebP file: dist/art/${cat}/${f}`);
      if (sz > maxCatBytes) maxCatBytes = sz;
      if (sz >= maxKb * 1024) {
        fail(`dist/art/${cat}/${f} exceeds ${maxKb} kB budget (${(sz / 1024).toFixed(1)} kB)`);
      }
      expectedArtRelPaths.push(`./art/${cat}/${f}`);
    }
    artSummaryParts.push(`${cat}:${distFiles.length}(max ${(maxCatBytes / 1024).toFixed(1)}kB<${maxKb}kB)`);
  }

  // 3. dist/sw.js PWA precache exact set equality + zero unreplaced placeholders
  const swText = fs.readFileSync(swPath, 'utf8');
  for (const token of UNREPLACED_SW_PLACEHOLDERS) {
    if (swText.includes(token)) {
      fail(`Unreplaced SW placeholder found in dist/sw.js: ${token}`);
    }
  }

  const swAssetSet = new Set(swText.match(/\.\/assets\/[^"'\s,]+\.(?:js|css)/g) || []);
  const expectedCodeAssets = [...jsFiles, ...cssFiles].sort().map((f) => `./assets/${f}`);
  if (swAssetSet.size !== expectedCodeAssets.length || expectedCodeAssets.some((p) => !swAssetSet.has(p))) {
    const missing = expectedCodeAssets.filter((p) => !swAssetSet.has(p));
    const extra = [...swAssetSet].filter((p) => !expectedCodeAssets.includes(p));
    fail(`dist/sw.js code precache mismatch (missing=${JSON.stringify(missing)}, extra=${JSON.stringify(extra)})`);
  }

  const swArtSet = new Set(swText.match(/\.\/art\/[^"'\s,]+\.webp/g) || []);
  expectedArtRelPaths.sort();
  if (swArtSet.size !== expectedArtRelPaths.length || expectedArtRelPaths.some((p) => !swArtSet.has(p))) {
    const missing = expectedArtRelPaths.filter((p) => !swArtSet.has(p));
    const extra = [...swArtSet].filter((p) => !expectedArtRelPaths.includes(p));
    fail(`dist/sw.js art precache mismatch (missing=${JSON.stringify(missing.slice(0, 10))}, extra=${JSON.stringify(extra.slice(0, 10))})`);
  }

  console.log(
    `PASS: ${jsFiles.length} JS chunks (max ${maxJsFile} ${(maxJsBytes / 1024).toFixed(1)} kB < ${DIST_JS_BUDGETS.maxChunkKb} kB); ` +
      `${expectedArtRelPaths.length} WebPs [${artSummaryParts.join(', ')}]; ` +
      `dist/sw.js precached ${swAssetSet.size} code + ${swArtSet.size} art assets 100% synced.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  verifyDist();
}
