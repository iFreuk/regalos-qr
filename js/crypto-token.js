/**
 * Encrypted / obfuscated gift token encoder & decoder.
 * Uses pure-JS SHA-256 stream cipher + 2-byte random nonce + 2-byte integrity tag
 * so tokens work offline, on file://, http://, and GitHub Pages https:// without
 * leaking any hint about the recipient name or gift rarity in the URL.
 */
(function (global) {
  'use strict';

  const APP_SECRET = 'NavidadQR-PokemonTCG-SecretKey-2026!';
  const VERSION = 1;

  const RARITY_TO_CODE = {
    basico: 0,
    cool: 1,
    legendario: 2,
  };

  const CODE_TO_RARITY = ['basico', 'cool', 'legendario'];

  // Pure-JS SHA-256 returning a 32-byte Uint8Array
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256(bytes) {
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;

    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0;
      let b = h1;
      let c = h2;
      let d = h3;
      let e = h4;
      let f = h5;
      let g = h6;
      let h = h7;

      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false);
    outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false);
    outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false);
    outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false);
    outView.setUint32(28, h7, false);
    return out;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const SECRET_BYTES = encoder.encode(APP_SECRET);

  function randomBytes(length) {
    const buf = new Uint8Array(length);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(buf);
    } else {
      for (let i = 0; i < length; i++) {
        buf[i] = Math.floor(Math.random() * 256);
      }
    }
    return buf;
  }

  function concatBytes() {
    let total = 0;
    for (let i = 0; i < arguments.length; i++) {
      total += arguments[i].length;
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < arguments.length; i++) {
      out.set(arguments[i], offset);
      offset += arguments[i].length;
    }
    return out;
  }

  function deriveKeystream(nonce, length) {
    const stream = new Uint8Array(length);
    let offset = 0;
    let counter = 0;
    while (offset < length) {
      const blockInput = concatBytes(SECRET_BYTES, nonce, new Uint8Array([counter & 0xff]));
      const block = sha256(blockInput);
      const copyLen = Math.min(block.length, length - offset);
      stream.set(block.subarray(0, copyLen), offset);
      offset += copyLen;
      counter++;
    }
    return stream;
  }

  function computeTag(nonce, plaintext) {
    const digest = sha256(concatBytes(SECRET_BYTES, nonce, plaintext));
    return digest.subarray(0, 2);
  }

  function toBase64Url(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(str) {
    if (!/^[A-Za-z0-9\-_]+$/.test(str)) {
      throw new Error('Invalid token characters');
    }
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Encodes a recipient name and rarity into an encrypted URL-safe token.
   * @param {string} name
   * @param {'basico'|'cool'|'legendario'} rarity
   * @returns {string}
   */
  function encodeGiftToken(name, rarity) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      throw new Error('El nombre no puede estar vacío.');
    }
    const rarityCode = RARITY_TO_CODE[rarity];
    if (rarityCode === undefined) {
      throw new Error('Nivel de rareza inválido.');
    }

    const nameBytes = encoder.encode(cleanName);
    if (nameBytes.length > 80) {
      throw new Error('El nombre es demasiado largo (máx. 80 bytes).');
    }

    const nonce = randomBytes(2);
    const header = ((VERSION & 0x0f) << 4) | (rarityCode & 0x0f);
    const plaintext = concatBytes(new Uint8Array([header]), nameBytes);
    const tag = computeTag(nonce, plaintext);
    const body = concatBytes(plaintext, tag);
    const keystream = deriveKeystream(nonce, body.length);

    const ciphertext = new Uint8Array(body.length);
    for (let i = 0; i < body.length; i++) {
      ciphertext[i] = body[i] ^ keystream[i];
    }

    return toBase64Url(concatBytes(nonce, ciphertext));
  }

  /**
   * Decodes and verifies a gift token. Returns null if invalid or tampered.
   * @param {string} token
   * @returns {{ name: string, rarity: 'basico'|'cool'|'legendario' } | null}
   */
  function decodeGiftToken(token) {
    try {
      if (!token || typeof token !== 'string') return null;
      const raw = fromBase64Url(token.trim());
      if (raw.length < 6) return null; // 2 nonce + 1 header + >=1 name + 2 tag

      const nonce = raw.subarray(0, 2);
      const ciphertext = raw.subarray(2);
      const keystream = deriveKeystream(nonce, ciphertext.length);

      const body = new Uint8Array(ciphertext.length);
      for (let i = 0; i < ciphertext.length; i++) {
        body[i] = ciphertext[i] ^ keystream[i];
      }

      const plaintext = body.subarray(0, body.length - 2);
      const tag = body.subarray(body.length - 2);
      const expectedTag = computeTag(nonce, plaintext);

      if (tag[0] !== expectedTag[0] || tag[1] !== expectedTag[1]) {
        return null;
      }

      const header = plaintext[0];
      const version = (header >> 4) & 0x0f;
      const rarityCode = header & 0x0f;

      if (version !== VERSION || rarityCode >= CODE_TO_RARITY.length) {
        return null;
      }

      const name = decoder.decode(plaintext.subarray(1)).trim();
      if (!name) return null;

      return {
        name,
        rarity: CODE_TO_RARITY[rarityCode],
      };
    } catch (_err) {
      return null;
    }
  }

  /**
   * Generates a 4-character opaque control code from the token (does not reveal the name).
   * @param {string} token
   * @returns {string}
   */
  function getControlCode(token) {
    const hash = sha256(encoder.encode(String(token)));
    return (
      hash[0].toString(16).padStart(2, '0') +
      hash[1].toString(16).padStart(2, '0')
    ).toUpperCase();
  }

  global.GiftCrypto = {
    encodeGiftToken,
    decodeGiftToken,
    getControlCode,
  };
})(window);
