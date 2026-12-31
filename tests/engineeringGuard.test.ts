import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLOUD_SYNC_STORAGE_KEY } from '../src/core/cloudSyncConfig';
import { scrubLocalSecretsFromRawJson } from '../src/core/repository';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const SRC_UI_DIR = path.join(SRC_DIR, 'ui');
const AGENTS_MD_PATH = path.join(ROOT, 'AGENTS.md');
const SKILL_DIR = path.join(ROOT, '.agents', 'skills', 'questvault-delivery');
const SKILL_MD_PATH = path.join(SKILL_DIR, 'SKILL.md');
const SKILL_REFS_DIR = path.join(SKILL_DIR, 'references');
const CI_WORKFLOW_PATH = path.join(ROOT, '.github', 'workflows', 'deploy-pages.yml');

/**
 * Antigravity truncates single rule files at 24,000 bytes (see agy-customizations/docs/rules.md).
 * Keep a 4,000-byte safety cushion so AGENTS.md is never silently truncated.
 */
const AGENTS_MD_MAX_BYTES = 20_000;
const SKILL_MD_MAX_BYTES = 10_000;

/**
 * Device-local security hashes that live on PlayerState but MUST NOT be synced or merged
 * across devices in `stateMerge.ts` (preserved exclusively by `mergePreservedLocalSecurity`).
 */
const LOCAL_ONLY_PLAYER_STATE_SECRET_KEYS = new Set(['parentPinHash', 'parentRecoveryHash']);

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

function extractPlayerStateKeys(typesSrc: string): string[] {
  const match = typesSrc.match(/export interface PlayerState \{([\s\S]*?)\n\}/);
  if (!match) {
    throw new Error('Could not locate `export interface PlayerState` in src/core/types.ts');
  }
  const keys: string[] = [];
  for (const m of match[1].matchAll(/^\s{2}([a-zA-Z0-9_]+)\??:/gm)) {
    keys.push(m[1]);
  }
  return keys;
}

describe('Engineering & Governance Mechanical Guards (Zero-Drift Iron Rules)', () => {
  it('keeps AGENTS.md strictly <= 20,000 UTF-8 bytes (4 KB safety margin below Antigravity 24 KB truncation cap) with core anchors', () => {
    const content = fs.readFileSync(AGENTS_MD_PATH, 'utf8');
    const byteLen = Buffer.byteLength(content, 'utf8');
    expect(byteLen, `AGENTS.md is ${byteLen} bytes (max ${AGENTS_MD_MAX_BYTES})`).toBeLessThanOrEqual(
      AGENTS_MD_MAX_BYTES,
    );
    expect(content).toContain('proactive-thinking-partner');
    expect(content).toContain('questvault-delivery');
    expect(content).toContain('ADR-0009');
    expect(content).toContain('npm run verify:gate');
    expect(content).toContain('npm run verify:dist');
  });

  it('validates repo-tracked .agents/skills/questvault-delivery/ frontmatter, size cap, and 100% reference link parity (zero broken or orphan refs)', () => {
    expect(fs.existsSync(SKILL_MD_PATH), 'Missing .agents/skills/questvault-delivery/SKILL.md').toBe(true);
    const skillMd = fs.readFileSync(SKILL_MD_PATH, 'utf8');
    const byteLen = Buffer.byteLength(skillMd, 'utf8');
    expect(byteLen, `SKILL.md is ${byteLen} bytes (max ${SKILL_MD_MAX_BYTES})`).toBeLessThanOrEqual(
      SKILL_MD_MAX_BYTES,
    );

    // Valid YAML frontmatter with required name + description
    const fmMatch = skillMd.match(/^---\n([\s\S]*?)\n---/);
    expect(fmMatch, 'SKILL.md must begin with valid YAML frontmatter').not.toBeNull();
    expect(fmMatch![1]).toMatch(/^name:\s*questvault-delivery\s*$/m);
    expect(fmMatch![1]).toMatch(/^description:\s*\S+/m);

    // Every relative reference link resolves to an existing non-empty file
    const linkedRefs = new Set<string>();
    for (const m of skillMd.matchAll(/\]\((\.?\/?references\/[a-zA-Z0-9._-]+\.md)\)/g)) {
      const rel = m[1].replace(/^\.\//, '');
      linkedRefs.add(path.basename(rel));
      const full = path.join(SKILL_DIR, rel);
      expect(fs.existsSync(full), `Broken skill reference link: ${rel}`).toBe(true);
      expect(fs.statSync(full).size, `Empty skill reference file: ${rel}`).toBeGreaterThan(200);
    }
    expect(linkedRefs.size).toBeGreaterThanOrEqual(5);

    // Zero orphan files inside references/
    const actualRefs = fs
      .readdirSync(SKILL_REFS_DIR)
      .filter((f) => f.endsWith('.md'))
      .sort();
    expect(actualRefs).toEqual(Array.from(linkedRefs).sort());
  });

  it('enforces zero <form> or type="submit" across src/, zero bare speechSynthesis in src/ui/, and zero raw useReducedMotion() calls across src/', () => {
    const allSrcFiles = walkSourceFiles(SRC_DIR);
    expect(allSrcFiles.length).toBeGreaterThan(80);

    const formRe = new RegExp('<' + 'form\\b|type\\s*=\\s*(?:["\']|\\{\\s*["\'])sub' + 'mit["\']', 'g');
    const bareSpeechRe = /window\.speechSynthesis|\bspeechSynthesis\b/g;
    const rawReducedMotionRe = /\buseReducedMotion\b/g;

    const violations: string[] = [];
    for (const full of allSrcFiles) {
      const rel = path.relative(ROOT, full);
      const src = fs.readFileSync(full, 'utf8');

      for (const m of src.matchAll(formRe)) {
        violations.push(`${rel}: forbidden form/submit syntax (${m[0]})`);
      }
      for (const m of src.matchAll(rawReducedMotionRe)) {
        violations.push(`${rel}: raw useReducedMotion() forbidden — use useReducedMotionConfig() (${m[0]})`);
      }
      if (full.startsWith(SRC_UI_DIR + path.sep)) {
        for (const m of src.matchAll(bareSpeechRe)) {
          violations.push(`${rel}: bare speechSynthesis forbidden in src/ui/ — route via audioService (${m[0]})`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('guarantees 100% PlayerState field coverage across repository.ts and stateMerge.ts, plus all-path secret scrubbing and cloudSync key isolation', () => {
    const typesSrc = fs.readFileSync(path.join(SRC_DIR, 'core', 'types.ts'), 'utf8');
    const repoSrc = fs.readFileSync(path.join(SRC_DIR, 'core', 'repository.ts'), 'utf8');
    const mergeSrc = fs.readFileSync(path.join(SRC_DIR, 'core', 'stateMerge.ts'), 'utf8');
    const errorBoundarySrc = fs.readFileSync(
      path.join(SRC_UI_DIR, 'components', 'AppErrorBoundary.tsx'),
      'utf8',
    );

    const playerKeys = extractPlayerStateKeys(typesSrc);
    expect(playerKeys.length).toBeGreaterThanOrEqual(110);

    // 1. Every PlayerState key must be handled in repository.ts
    const missingInRepo = playerKeys.filter((k) => !new RegExp(`\\b${k}\\b`).test(repoSrc));
    expect(missingInRepo, 'PlayerState key missing from src/core/repository.ts').toEqual([]);

    // 2. Every non-secret PlayerState key must be handled in stateMerge.ts
    const missingInMerge = playerKeys.filter(
      (k) => !LOCAL_ONLY_PLAYER_STATE_SECRET_KEYS.has(k) && !new RegExp(`\\b${k}\\b`).test(mergeSrc),
    );
    expect(missingInMerge, 'PlayerState key missing from src/core/stateMerge.ts').toEqual([]);

    // 3. Local-only secrets MUST NOT be merged in stateMerge.ts
    for (const secretKey of LOCAL_ONLY_PLAYER_STATE_SECRET_KEYS) {
      expect(playerKeys).toContain(secretKey);
      expect(new RegExp(`\\b${secretKey}\\b`).test(mergeSrc)).toBe(false);
    }

    // 4. ADR-0009 Cloud Sync storage key stays strictly outside PlayerState
    expect(CLOUD_SYNC_STORAGE_KEY).toBe('questvault.cloudSync.v1');
    expect(playerKeys.some((k) => /cloudSync/i.test(k))).toBe(false);

    // 5. AppErrorBoundary delegates emergency export scrubbing & cloud sync baseline reset
    expect(errorBoundarySrc).toContain('scrubLocalSecretsFromRawJson');
    expect(errorBoundarySrc).toContain('resetCloudSyncBaselineAfterRecovery');

    // 6. Runtime verification of scrubLocalSecretsFromRawJson on BOTH valid and corrupt/truncated JSON
    const sampleSecrets = {
      pin: 'sha256:secret-pin-hash-abc',
      rec: 'sha256:secret-recovery-hash-xyz',
      hook: 'https://script.google.com/macros/s/SECRET_DEPLOY_ID/exec',
      tok: 'super-secret-24char-token',
    };
    const validRaw = JSON.stringify({
      version: 1,
      displayName: 'Aria',
      parentPinHash: sampleSecrets.pin,
      parentRecoveryHash: sampleSecrets.rec,
      weeklyReportEmailConfig: {
        recipients: ['mom@example.com'],
        webhookUrl: sampleSecrets.hook,
        webhookSecret: sampleSecrets.tok,
      },
    });
    const scrubbedValid = scrubLocalSecretsFromRawJson(validRaw);
    for (const val of Object.values(sampleSecrets)) {
      expect(scrubbedValid).not.toContain(val);
    }
    expect(scrubbedValid).toContain('mom@example.com');

    const corruptRaw = `{"version":1,"parentPinHash":"${sampleSecrets.pin}","parentRecoveryHash":"${sampleSecrets.rec}","webhookUrl":"${sampleSecrets.hook}","webhookSecret":"${sampleSecrets.tok}","broken":`;
    const scrubbedCorrupt = scrubLocalSecretsFromRawJson(corruptRaw);
    for (const val of Object.values(sampleSecrets)) {
      expect(scrubbedCorrupt).not.toContain(val);
    }
  });

  it('keeps GitHub Actions CI (.github/workflows/deploy-pages.yml) unified on verify:gate, verify:dist, and smoke.py with zero duplicated asset lists', () => {
    const ciYml = fs.readFileSync(CI_WORKFLOW_PATH, 'utf8');
    expect(ciYml).toContain('npm run verify:gate');
    expect(ciYml).toContain('npm run build');
    expect(ciYml).toContain('npm run verify:dist');
    expect(ciYml).toContain('python3 e2e/smoke.py --dist dist');
    expect(ciYml).not.toContain('expectedStorybookIds');
  });
});
