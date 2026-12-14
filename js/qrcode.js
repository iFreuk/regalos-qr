/**
 * Pure-JS ISO/IEC 18004 QR Code Generator (Versions 1-20, Byte Mode, EC Level M).
 * Zero external dependencies, works offline and on GitHub Pages.
 */
(function (global) {
  'use strict';

  // Alignment pattern center coordinates per version (1-20)
  const ALIGNMENT_POSITIONS = [
    [], // unused
    [], // v1
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
  ];

  // EC Level M table for versions 1-20: [dataCodewords, ecPerBlock, g1Count, g1Data, g2Count, g2Data]
  const EC_M_TABLE = [
    null,
    [16, 10, 1, 16, 0, 0],     // v1
    [28, 16, 1, 28, 0, 0],     // v2
    [44, 26, 1, 44, 0, 0],     // v3
    [64, 18, 2, 32, 0, 0],     // v4
    [86, 24, 2, 43, 0, 0],     // v5
    [108, 16, 4, 27, 0, 0],    // v6
    [124, 18, 4, 31, 0, 0],    // v7
    [154, 22, 2, 38, 2, 39],   // v8
    [182, 22, 3, 36, 2, 37],   // v9
    [216, 26, 4, 43, 1, 44],   // v10
    [254, 30, 1, 50, 4, 51],   // v11
    [290, 22, 6, 36, 2, 37],   // v12
    [334, 22, 8, 37, 1, 38],   // v13
    [365, 24, 4, 40, 5, 41],   // v14
    [415, 24, 5, 41, 5, 42],   // v15
    [453, 28, 7, 45, 3, 46],   // v16
    [507, 28, 10, 46, 1, 47],  // v17
    [563, 26, 9, 43, 4, 44],   // v18
    [627, 26, 3, 44, 11, 45],  // v19
    [669, 26, 3, 41, 13, 42],  // v20
  ];

  // GF(256) log/exp tables with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) {
        x ^= 0x11d;
      }
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      const next = new Uint8Array(poly.length + 1);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.subarray(data.length);
  }

  function chooseVersion(byteLength) {
    for (let v = 1; v <= 20; v++) {
      const dataCapBits = EC_M_TABLE[v][0] * 8;
      const countBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + byteLength * 8;
      if (neededBits <= dataCapBits) {
        return v;
      }
    }
    throw new Error('URL demasiado larga para código QR (máx. ~665 bytes).');
  }

  function encodeDataBytes(utf8Bytes, version) {
    const totalDataCodewords = EC_M_TABLE[version][0];
    const totalBits = totalDataCodewords * 8;
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode indicator: Byte mode = 0100
    pushBits(0b0100, 4);
    // Character count indicator
    pushBits(utf8Bytes.length, version <= 9 ? 8 : 16);
    // Data bytes
    for (let i = 0; i < utf8Bytes.length; i++) {
      pushBits(utf8Bytes[i], 8);
    }
    // Terminator (up to 4 zeros)
    const remaining = totalBits - bits.length;
    pushBits(0, Math.min(4, remaining));
    // Pad to byte boundary
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }
    // Pad codewords 0xEC, 0x11
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (bits.length < totalBits) {
      pushBits(padBytes[padIdx % 2], 8);
      padIdx++;
    }

    const codewords = new Uint8Array(totalDataCodewords);
    for (let i = 0; i < totalDataCodewords; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) {
        b = (b << 1) | bits[i * 8 + j];
      }
      codewords[i] = b;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, version) {
    const [, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = EC_M_TABLE[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const slice = dataCodewords.subarray(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEC(slice, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i++) {
      const slice = dataCodewords.subarray(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEC(slice, ecPerBlock));
    }

    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) {
          result.push(dataBlocks[b][i]);
        }
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result.push(ecBlocks[b][i]);
      }
    }
    return new Uint8Array(result);
  }

  function createMatrix(version) {
    const size = 17 + version * 4;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }

    function drawFinder(top, left) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inInner));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      setFunc(6, i, dark);
      setFunc(i, 6, dark);
    }

    // Alignment patterns
    const pos = ALIGNMENT_POSITIONS[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const rCenter = pos[i];
        const cCenter = pos[j];
        // Skip overlaps with finder patterns
        const nearTopLeft = rCenter <= 8 && cCenter <= 8;
        const nearTopRight = rCenter <= 8 && cCenter >= size - 9;
        const nearBottomLeft = rCenter >= size - 9 && cCenter <= 8;
        if (nearTopLeft || nearTopRight || nearBottomLeft) continue;

        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark =
              Math.abs(dr) === 2 ||
              Math.abs(dc) === 2 ||
              (dr === 0 && dc === 0);
            setFunc(rCenter + dr, cCenter + dc, dark);
          }
        }
      }
    }

    // Dark module
    setFunc(4 * version + 9, 8, true);

    // Reserve format info cells (set dummy 0, marked as function)
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = size - 8; i < size; i++) {
      setFunc(8, i, false);
    }
    for (let i = size - 7; i < size; i++) {
      setFunc(i, 8, false);
    }

    // Version info for v >= 7
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) {
        rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      }
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, modules, isFunc };
  }

  function placeData(matrix, allCodewords) {
    const { size, modules, isFunc } = matrix;
    let bitIdx = 0;
    const totalBits = allCodewords.length * 8;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // skip vertical timing column
      const upward = ((size - 1 - right) & 2) === 0;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let lr = 0; lr < 2; lr++) {
          const c = right - lr;
          if (isFunc[r][c]) continue;
          let dark = false;
          if (bitIdx < totalBits) {
            const byte = allCodewords[bitIdx >>> 3];
            dark = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          modules[r][c] = dark ? 1 : 0;
        }
      }
    }
  }

  function applyMask(modules, isFunc, maskId) {
    const size = modules.length;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFunc[r][c]) continue;
        let invert = false;
        switch (maskId) {
          case 0: invert = (r + c) % 2 === 0; break;
          case 1: invert = r % 2 === 0; break;
          case 2: invert = c % 3 === 0; break;
          case 3: invert = (r + c) % 3 === 0; break;
          case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
          case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        if (invert) {
          modules[r][c] ^= 1;
        }
      }
    }
  }

  function drawFormatInfo(modules, maskId) {
    const size = modules.length;
    // EC Level M = 00
    const data = (0b00 << 3) | maskId;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;

    // Copy 1 (top-left: bit 0 at (0,8) up to bit 14 at (8,0))
    for (let i = 0; i <= 5; i++) {
      modules[i][8] = (bits >>> i) & 1;
    }
    modules[7][8] = (bits >>> 6) & 1;
    modules[8][8] = (bits >>> 7) & 1;
    modules[8][7] = (bits >>> 8) & 1;
    for (let i = 9; i < 15; i++) {
      modules[8][14 - i] = (bits >>> i) & 1;
    }

    // Copy 2 (top-right bits 0..7, bottom-left bits 8..14)
    for (let i = 0; i < 8; i++) {
      modules[8][size - 1 - i] = (bits >>> i) & 1;
    }
    for (let i = 8; i < 15; i++) {
      modules[size - 15 + i][8] = (bits >>> i) & 1;
    }
    modules[size - 8][8] = 1; // dark module
  }

  function penaltyScore(modules) {
    const size = modules.length;
    let score = 0;

    // N1: 5+ consecutive modules in row or col
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }

    // N2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // N3: 1:1:3:1:1 pattern with 4 light modules on either side
    function checkLine(getVal) {
      let lineScore = 0;
      for (let i = 0; i <= size - 11; i++) {
        const p = [];
        for (let k = 0; k < 11; k++) p.push(getVal(i + k));
        const patA =
          p[0] === 0 && p[1] === 0 && p[2] === 0 && p[3] === 0 &&
          p[4] === 1 && p[5] === 0 && p[6] === 1 && p[7] === 1 && p[8] === 1 && p[9] === 0 && p[10] === 1;
        const patB =
          p[0] === 1 && p[1] === 0 && p[2] === 1 && p[3] === 1 && p[4] === 1 && p[5] === 0 && p[6] === 1 &&
          p[7] === 0 && p[8] === 0 && p[9] === 0 && p[10] === 0;
        if (patA || patB) lineScore += 40;
      }
      return lineScore;
    }

    for (let r = 0; r < size; r++) {
      score += checkLine((c) => modules[r][c]);
    }
    for (let c = 0; c < size; c++) {
      score += checkLine((r) => modules[r][c]);
    }

    // N4: dark module ratio
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) darkCount++;
      }
    }
    const percent = (darkCount * 100) / (size * size);
    const prev5 = Math.floor(Math.abs(percent - 50) / 5);
    score += prev5 * 10;

    return score;
  }

  /**
   * Generates a QR Code matrix for a text string.
   * @param {string} text
   * @returns {{ size: number, version: number, modules: Uint8Array[] }}
   */
  function generateQR(text) {
    const utf8Bytes = new TextEncoder().encode(String(text));
    const version = chooseVersion(utf8Bytes.length);
    const dataCodewords = encodeDataBytes(utf8Bytes, version);
    const allCodewords = interleaveBlocks(dataCodewords, version);
    const matrix = createMatrix(version);
    placeData(matrix, allCodewords);

    let bestMask = 0;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      applyMask(matrix.modules, matrix.isFunc, mask);
      drawFormatInfo(matrix.modules, mask);
      const s = penaltyScore(matrix.modules);
      if (s < bestScore) {
        bestScore = s;
        bestMask = mask;
      }
      applyMask(matrix.modules, matrix.isFunc, mask); // unapply
    }

    applyMask(matrix.modules, matrix.isFunc, bestMask);
    drawFormatInfo(matrix.modules, bestMask);

    return {
      size: matrix.size,
      version,
      modules: matrix.modules,
    };
  }

  /**
   * Draws a QR matrix onto a 2D canvas context inside the given square bounds.
   */
  function drawQRToCanvas(ctx, qr, x, y, drawSize, darkColor, lightColor) {
    const count = qr.size;
    const cell = drawSize / count;
    if (lightColor) {
      ctx.fillStyle = lightColor;
      ctx.fillRect(x, y, drawSize, drawSize);
    }
    ctx.fillStyle = darkColor || '#0f172a';
    for (let r = 0; r < count; r++) {
      const y0 = Math.floor(y + r * cell);
      const y1 = Math.floor(y + (r + 1) * cell);
      const h = Math.max(1, y1 - y0);
      for (let c = 0; c < count; c++) {
        if (qr.modules[r][c]) {
          const x0 = Math.floor(x + c * cell);
          const x1 = Math.floor(x + (c + 1) * cell);
          const w = Math.max(1, x1 - x0);
          ctx.fillRect(x0, y0, w, h);
        }
      }
    }
  }

  global.QRCodeGen = {
    generateQR,
    drawQRToCanvas,
  };
})(window);
