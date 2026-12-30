import { describe, expect, it } from 'vitest';
import {
  buildQrSvgPath,
  computeReedSolomonRemainder,
  encodeQrMatrix,
  MAX_QR_BYTE_CAPACITY,
} from '../src/core/qrEncoder';
import { createInitialPlayerState } from '../src/core/economy';
import { encodeSyncCode } from '../src/core/syncCode';

// Independent GF(256) verifier (primitive polynomial 0x11d) to assert Reed-Solomon syndromes == 0
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
})();

function evalPolyAtAlphaPow(codeword: Uint8Array, pow: number): number {
  const alpha = GF_EXP[pow];
  let acc = 0;
  for (let i = 0; i < codeword.length; i += 1) {
    acc = (acc === 0 ? 0 : GF_EXP[GF_LOG[acc] + GF_LOG[alpha]]) ^ codeword[i];
  }
  return acc;
}

describe('Wave E1: Zero-Dependency ISO/IEC 18004 QR Encoder (qrEncoder)', () => {
  it('computes mathematically valid Reed-Solomon codewords with zero syndromes', () => {
    const data = new Uint8Array([
      0x40, 0xd2, 0x75, 0x47, 0x76, 0x17, 0x32, 0x06, 0x27, 0x26, 0x96, 0xc6, 0xc6, 0x96, 0x70,
      0xec, 0x11, 0xec, 0x11,
    ]);
    const ecCount = 7;
    const rem = computeReedSolomonRemainder(data, ecCount);
    expect(rem.length).toBe(ecCount);

    const full = new Uint8Array(data.length + rem.length);
    full.set(data, 0);
    full.set(rem, data.length);
    for (let root = 0; root < ecCount; root += 1) {
      expect(evalPolyAtAlphaPow(full, root)).toBe(0);
    }
  });

  it('produces valid ISO/IEC 18004 finder, timing, dark module & quiet-zone SVG across versions 1..25', () => {
    const samples = [
      'HELLO',
      'https://epoche.github.io/questvault/',
      'QV1Z:deadbeef:' + 'A'.repeat(160), // version 7+ (includes 18-bit version info)
      'QV1Z:deadbeef:' + 'B'.repeat(420), // version 14+ (multi-group RS interleaving)
      'QV1Z:deadbeef:' + 'C'.repeat(1180), // version 25 near max capacity
    ];

    for (const payload of samples) {
      const qr = encodeQrMatrix(payload);
      expect(qr).not.toBeNull();
      if (!qr) continue;

      const { version, size, modules } = qr;
      expect(size).toBe(version * 4 + 17);
      expect(modules.length).toBe(size * size);

      // Top-left 7x7 finder corners & center
      expect(modules[0 * size + 0]).toBe(1);
      expect(modules[0 * size + 6]).toBe(1);
      expect(modules[6 * size + 0]).toBe(1);
      expect(modules[3 * size + 3]).toBe(1);
      expect(modules[1 * size + 1]).toBe(0);
      // Separator outside top-left finder
      expect(modules[7 * size + 0]).toBe(0);
      expect(modules[0 * size + 7]).toBe(0);

      // Top-right & bottom-left finder centers
      expect(modules[3 * size + (size - 4)]).toBe(1);
      expect(modules[(size - 4) * size + 3]).toBe(1);

      // Timing patterns alternate dark/light
      for (let i = 8; i < size - 8; i += 1) {
        expect(modules[6 * size + i]).toBe(i % 2 === 0 ? 1 : 0);
        expect(modules[i * size + 6]).toBe(i % 2 === 0 ? 1 : 0);
      }

      // Fixed dark module at (4*V + 9, 8)
      expect(modules[(version * 4 + 9) * size + 8]).toBe(1);

      // Consolidated single-path SVG output with 4-module quiet zone
      const svg = buildQrSvgPath(qr, 4);
      expect(svg.viewBoxSize).toBe(size + 8);
      expect(svg.pathData.startsWith('M')).toBe(true);
    }
  });

  it('encodes real QV1 sync codes and returns null gracefully when empty or exceeding Version 25 capacity', async () => {
    expect(encodeQrMatrix('')).toBeNull();
    expect(encodeQrMatrix('X'.repeat(MAX_QR_BYTE_CAPACITY + 10))).toBeNull();

    const state = createInitialPlayerState('Mina');
    const code = await encodeSyncCode(state);
    const qr = encodeQrMatrix(code);
    expect(qr).not.toBeNull();
    expect(qr!.version).toBeGreaterThanOrEqual(1);
    expect(qr!.version).toBeLessThanOrEqual(25);
  });
});
