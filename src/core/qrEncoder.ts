/**
 * Zero-dependency ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level L, Versions 1..25).
 * Produces an exact boolean matrix and a consolidated single-path SVG string for fast offline rendering.
 */

export const MAX_QR_BYTE_CAPACITY = 1273; // Version 25 Level-L byte capacity (1276 data codewords - 3 header bytes)

interface QrVersionSpec {
  version: number;
  totalCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  align: readonly number[];
}

// ISO/IEC 18004 Table 9 (EC Level L) + Annex E alignment center coordinates for Versions 1..25
const QR_LEVEL_L_SPECS: readonly QrVersionSpec[] = [
  { version: 1, totalCodewords: 26, ecPerBlock: 7, g1Blocks: 1, g1Data: 19, g2Blocks: 0, g2Data: 0, align: [] },
  { version: 2, totalCodewords: 44, ecPerBlock: 10, g1Blocks: 1, g1Data: 34, g2Blocks: 0, g2Data: 0, align: [6, 18] },
  { version: 3, totalCodewords: 70, ecPerBlock: 15, g1Blocks: 1, g1Data: 55, g2Blocks: 0, g2Data: 0, align: [6, 22] },
  { version: 4, totalCodewords: 100, ecPerBlock: 20, g1Blocks: 1, g1Data: 80, g2Blocks: 0, g2Data: 0, align: [6, 26] },
  { version: 5, totalCodewords: 134, ecPerBlock: 26, g1Blocks: 1, g1Data: 108, g2Blocks: 0, g2Data: 0, align: [6, 30] },
  { version: 6, totalCodewords: 172, ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 0, g2Data: 0, align: [6, 34] },
  { version: 7, totalCodewords: 196, ecPerBlock: 20, g1Blocks: 2, g1Data: 78, g2Blocks: 0, g2Data: 0, align: [6, 22, 38] },
  { version: 8, totalCodewords: 242, ecPerBlock: 24, g1Blocks: 2, g1Data: 97, g2Blocks: 0, g2Data: 0, align: [6, 24, 42] },
  { version: 9, totalCodewords: 292, ecPerBlock: 30, g1Blocks: 2, g1Data: 116, g2Blocks: 0, g2Data: 0, align: [6, 26, 46] },
  { version: 10, totalCodewords: 346, ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 2, g2Data: 69, align: [6, 28, 50] },
  { version: 11, totalCodewords: 404, ecPerBlock: 20, g1Blocks: 4, g1Data: 81, g2Blocks: 0, g2Data: 0, align: [6, 30, 54] },
  { version: 12, totalCodewords: 466, ecPerBlock: 24, g1Blocks: 2, g1Data: 92, g2Blocks: 2, g2Data: 93, align: [6, 32, 58] },
  { version: 13, totalCodewords: 532, ecPerBlock: 26, g1Blocks: 4, g1Data: 107, g2Blocks: 0, g2Data: 0, align: [6, 34, 62] },
  { version: 14, totalCodewords: 581, ecPerBlock: 30, g1Blocks: 3, g1Data: 115, g2Blocks: 1, g2Data: 116, align: [6, 26, 46, 66] },
  { version: 15, totalCodewords: 655, ecPerBlock: 22, g1Blocks: 5, g1Data: 87, g2Blocks: 1, g2Data: 88, align: [6, 26, 48, 70] },
  { version: 16, totalCodewords: 733, ecPerBlock: 24, g1Blocks: 5, g1Data: 98, g2Blocks: 1, g2Data: 99, align: [6, 26, 50, 74] },
  { version: 17, totalCodewords: 815, ecPerBlock: 28, g1Blocks: 1, g1Data: 107, g2Blocks: 5, g2Data: 108, align: [6, 30, 54, 78] },
  { version: 18, totalCodewords: 901, ecPerBlock: 30, g1Blocks: 5, g1Data: 120, g2Blocks: 1, g2Data: 121, align: [6, 30, 56, 82] },
  { version: 19, totalCodewords: 991, ecPerBlock: 28, g1Blocks: 3, g1Data: 113, g2Blocks: 4, g2Data: 114, align: [6, 30, 58, 86] },
  { version: 20, totalCodewords: 1085, ecPerBlock: 28, g1Blocks: 3, g1Data: 107, g2Blocks: 5, g2Data: 108, align: [6, 34, 62, 90] },
  { version: 21, totalCodewords: 1156, ecPerBlock: 28, g1Blocks: 4, g1Data: 116, g2Blocks: 4, g2Data: 117, align: [6, 28, 50, 72, 94] },
  { version: 22, totalCodewords: 1258, ecPerBlock: 28, g1Blocks: 2, g1Data: 111, g2Blocks: 7, g2Data: 112, align: [6, 26, 50, 74, 98] },
  { version: 23, totalCodewords: 1364, ecPerBlock: 30, g1Blocks: 4, g1Data: 121, g2Blocks: 5, g2Data: 122, align: [6, 30, 54, 78, 102] },
  { version: 24, totalCodewords: 1474, ecPerBlock: 30, g1Blocks: 6, g1Data: 117, g2Blocks: 4, g2Data: 118, align: [6, 28, 54, 80, 106] },
  { version: 25, totalCodewords: 1588, ecPerBlock: 26, g1Blocks: 8, g1Data: 106, g2Blocks: 4, g2Data: 107, align: [6, 32, 58, 84, 110] },
];

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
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
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

export function computeReedSolomonRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j += 1) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

function computeFormatBitsLevelL(mask: number): number {
  // EC Level L indicator = 0b01
  const data = (0b01 << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let bit = 17; bit >= 12; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= 0x1f25 << (bit - 12);
    }
  }
  return (version << 12) | rem;
}

function pickVersionForBytes(byteLen: number): QrVersionSpec | null {
  for (const spec of QR_LEVEL_L_SPECS) {
    const dataCodewords = spec.g1Blocks * spec.g1Data + spec.g2Blocks * spec.g2Data;
    const countBits = spec.version <= 9 ? 8 : 16;
    const headerBits = 4 + countBits;
    const maxBytes = Math.floor((dataCodewords * 8 - headerBits) / 8);
    if (byteLen <= maxBytes) return spec;
  }
  return null;
}

function encodeDataCodewords(bytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const totalData = spec.g1Blocks * spec.g1Data + spec.g2Blocks * spec.g2Data;
  const bits: number[] = [];
  const pushBits = (value: number, width: number) => {
    for (let i = width - 1; i >= 0; i -= 1) {
      bits.push((value >> i) & 1);
    }
  };

  // Byte mode indicator = 0100
  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i += 1) {
    pushBits(bytes[i], 8);
  }

  const capacityBits = totalData * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < terminatorLen; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = new Uint8Array(totalData);
  const usedBytes = bits.length / 8;
  for (let i = 0; i < usedBytes; i += 1) {
    let val = 0;
    for (let b = 0; b < 8; b += 1) {
      val = (val << 1) | bits[i * 8 + b];
    }
    codewords[i] = val;
  }

  const pads = [0xec, 0x11];
  for (let i = usedBytes; i < totalData; i += 1) {
    codewords[i] = pads[(i - usedBytes) % 2];
  }

  return codewords;
}

function interleaveCodewords(data: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i += 1) {
    const slice = data.subarray(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(slice);
    ecBlocks.push(computeReedSolomonRemainder(slice, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i += 1) {
    const slice = data.subarray(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(slice);
    ecBlocks.push(computeReedSolomonRemainder(slice, spec.ecPerBlock));
  }

  const result = new Uint8Array(spec.totalCodewords);
  let pos = 0;
  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let col = 0; col < maxDataLen; col += 1) {
    for (const block of dataBlocks) {
      if (col < block.length) {
        result[pos++] = block[col];
      }
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col += 1) {
    for (const block of ecBlocks) {
      result[pos++] = block[col];
    }
  }
  return result;
}

function applyMaskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function drawFormatInfo(grid: Uint8Array, size: number, mask: number): void {
  const bits = computeFormatBitsLevelL(mask);
  const set = (r: number, c: number, bitIndex: number) => {
    grid[r * size + c] = (bits >> bitIndex) & 1;
  };
  // Around top-left finder
  for (let i = 0; i <= 5; i += 1) set(8, i, 14 - i);
  set(8, 7, 8);
  set(8, 8, 7);
  set(7, 8, 6);
  for (let i = 9; i < 15; i += 1) set(14 - i, 8, 14 - i);

  // Split across top-right & bottom-left finders
  for (let i = 0; i < 8; i += 1) set(8, size - 1 - i, i);
  for (let i = 8; i < 15; i += 1) set(size - 15 + i, 8, i);
}

function scorePenalty(grid: Uint8Array, size: number): number {
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in rows & cols
  for (let r = 0; r < size; r += 1) {
    let runVal = grid[r * size];
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      const v = grid[r * size + c];
      if (v === runVal) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runVal = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let runVal = grid[c];
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      const v = grid[r * size + c];
      if (v === runVal) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runVal = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = grid[r * size + c];
      if (
        v === grid[r * size + c + 1] &&
        v === grid[(r + 1) * size + c] &&
        v === grid[(r + 1) * size + c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 3: Finder-like 1:1:3:1:1 patterns with 4 light modules on either side (+40 each)
  const matchesRule3Row = (r: number, c: number): boolean => {
    const base = r * size + c;
    const isP1 =
      grid[base] === 1 &&
      grid[base + 1] === 0 &&
      grid[base + 2] === 1 &&
      grid[base + 3] === 1 &&
      grid[base + 4] === 1 &&
      grid[base + 5] === 0 &&
      grid[base + 6] === 1 &&
      grid[base + 7] === 0 &&
      grid[base + 8] === 0 &&
      grid[base + 9] === 0 &&
      grid[base + 10] === 0;
    if (isP1) return true;
    return (
      grid[base] === 0 &&
      grid[base + 1] === 0 &&
      grid[base + 2] === 0 &&
      grid[base + 3] === 0 &&
      grid[base + 4] === 1 &&
      grid[base + 5] === 0 &&
      grid[base + 6] === 1 &&
      grid[base + 7] === 1 &&
      grid[base + 8] === 1 &&
      grid[base + 9] === 0 &&
      grid[base + 10] === 1
    );
  };
  const matchesRule3Col = (r: number, c: number): boolean => {
    const isP1 =
      grid[r * size + c] === 1 &&
      grid[(r + 1) * size + c] === 0 &&
      grid[(r + 2) * size + c] === 1 &&
      grid[(r + 3) * size + c] === 1 &&
      grid[(r + 4) * size + c] === 1 &&
      grid[(r + 5) * size + c] === 0 &&
      grid[(r + 6) * size + c] === 1 &&
      grid[(r + 7) * size + c] === 0 &&
      grid[(r + 8) * size + c] === 0 &&
      grid[(r + 9) * size + c] === 0 &&
      grid[(r + 10) * size + c] === 0;
    if (isP1) return true;
    return (
      grid[r * size + c] === 0 &&
      grid[(r + 1) * size + c] === 0 &&
      grid[(r + 2) * size + c] === 0 &&
      grid[(r + 3) * size + c] === 0 &&
      grid[(r + 4) * size + c] === 1 &&
      grid[(r + 5) * size + c] === 0 &&
      grid[(r + 6) * size + c] === 1 &&
      grid[(r + 7) * size + c] === 1 &&
      grid[(r + 8) * size + c] === 1 &&
      grid[(r + 9) * size + c] === 0 &&
      grid[(r + 10) * size + c] === 1
    );
  };
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      if (matchesRule3Row(r, c)) penalty += 40;
    }
  }
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r <= size - 11; r += 1) {
      if (matchesRule3Col(r, c)) penalty += 40;
    }
  }

  // Rule 4: Dark/light ratio balance
  let darkCount = 0;
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i]) darkCount += 1;
  }
  const pct = (darkCount * 100) / grid.length;
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return penalty;
}

export interface QrMatrixResult {
  version: number;
  size: number;
  modules: Uint8Array;
}

/**
 * Encodes a UTF-8 string into an ISO/IEC 18004 Level-L QR matrix (Versions 1..25).
 * Returns `null` when empty or exceeding Version 25 capacity (`MAX_QR_BYTE_CAPACITY` = 1,273 bytes).
 */
export function encodeQrMatrix(text: string): QrMatrixResult | null {
  if (!text) return null;
  const bytes = new TextEncoder().encode(text);
  const spec = pickVersionForBytes(bytes.length);
  if (!spec) return null;

  const size = spec.version * 4 + 17;
  const isFunc = new Uint8Array(size * size);
  const baseGrid = new Uint8Array(size * size);

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    isFunc[r * size + c] = 1;
    baseGrid[r * size + c] = dark ? 1 : 0;
  };

  // 1. Finder patterns + 1-module separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        const inSep = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        setFunc(r, c, !inSep && (inBorder || inCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 2. Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // 3. Alignment patterns (skip corners overlapping finders)
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      const overlapsTopLeft = ar <= 8 && ac <= 8;
      const overlapsTopRight = ar <= 8 && ac >= size - 9;
      const overlapsBottomLeft = ar >= size - 9 && ac <= 8;
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(ar + dr, ac + dc, dist === 0 || dist === 2);
        }
      }
    }
  }

  // 4. Reserve format information areas + fixed dark module
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      isFunc[8 * size + i] = 1;
      isFunc[i * size + 8] = 1;
    }
  }
  for (let i = size - 8; i < size; i += 1) {
    isFunc[8 * size + i] = 1;
    isFunc[i * size + 8] = 1;
  }
  setFunc(spec.version * 4 + 9, 8, true);

  // 5. Version information blocks (Versions 7+)
  if (spec.version >= 7) {
    const vBits = computeVersionBits(spec.version);
    for (let i = 0; i < 18; i += 1) {
      const bit = Boolean((vBits >> i) & 1);
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // 6. Place interleaved data + EC codewords in upward/downward zigzag
  const dataCodewords = encodeDataCodewords(bytes, spec);
  const fullCodewords = interleaveCodewords(dataCodewords, spec);
  let bitCursor = 0;
  const totalBits = fullCodewords.length * 8;
  let goingUp = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step += 1) {
      const r = goingUp ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx += 1) {
        const c = rightCol - dx;
        const idx = r * size + c;
        if (isFunc[idx]) continue;
        let bit = 0;
        if (bitCursor < totalBits) {
          bit = (fullCodewords[bitCursor >> 3] >> (7 - (bitCursor & 7))) & 1;
          bitCursor += 1;
        }
        baseGrid[idx] = bit;
      }
    }
    goingUp = !goingUp;
  }

  // 7. Evaluate masks 0..7 and choose lowest penalty
  let bestGrid: Uint8Array | null = null;
  let bestPenalty = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = new Uint8Array(baseGrid);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const idx = r * size + c;
        if (!isFunc[idx] && applyMaskCondition(mask, r, c)) {
          candidate[idx] ^= 1;
        }
      }
    }
    drawFormatInfo(candidate, size, mask);
    const p = scorePenalty(candidate, size);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestGrid = candidate;
    }
  }

  return {
    version: spec.version,
    size,
    modules: bestGrid ?? baseGrid,
  };
}

/**
 * Converts a QR matrix into a single merged SVG `<path d="...">` string (with 4-module quiet zone).
 * Merges horizontally contiguous dark runs into single sub-paths to keep DOM weight tiny.
 */
export function buildQrSvgPath(
  qr: QrMatrixResult,
  quietZone = 4,
): { viewBoxSize: number; pathData: string } {
  const { size, modules } = qr;
  const viewBoxSize = size + quietZone * 2;
  const parts: string[] = [];

  for (let r = 0; r < size; r += 1) {
    let c = 0;
    while (c < size) {
      if (!modules[r * size + c]) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < size && modules[r * size + c]) {
        c += 1;
      }
      const runLen = c - start;
      parts.push(`M${start + quietZone} ${r + quietZone}h${runLen}v1h-${runLen}z`);
    }
  }

  return {
    viewBoxSize,
    pathData: parts.join(''),
  };
}
