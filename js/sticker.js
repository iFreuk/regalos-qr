/**
 * High-DPI Canvas Renderer for Printable Christmas QR Gift Stickers.
 */
(function (global) {
  'use strict';

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawSnowflake(ctx, cx, cy, r, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.5, r * 0.14);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.25, -r * 0.78);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.25, -r * 0.78);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBow(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Left & right loops
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-24, -18, -36, 4, -16, 12);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(24, -18, 36, 4, 16, 12);
    ctx.closePath();
    ctx.fill();

    // Ribbons
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-16, 24);
    ctx.lineTo(-7, 20);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(16, 24);
    ctx.lineTo(7, 20);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    // Center knot
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders a sticker or plain QR onto the provided canvas element.
   * @param {HTMLCanvasElement} canvas
   * @param {string} url
   * @param {string} controlCode
   * @param {'sticker'|'plain'} style
   */
  function renderSticker(canvas, url, controlCode, style) {
    const qr = global.QRCodeGen.generateQR(url);
    const ctx = canvas.getContext('2d');

    if (style === 'plain') {
      const size = 640;
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      const pad = 56;
      global.QRCodeGen.drawQRToCanvas(ctx, qr, pad, pad, size - pad * 2, '#0f172a', '#ffffff');
      return;
    }

    // Festive Printable Sticker (720 x 900)
    const W = 720;
    const H = 900;
    canvas.width = W;
    canvas.height = H;

    // White outer margin
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Subtle dashed cut guide
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    roundRectPath(ctx, 14, 14, W - 28, H - 28, 40);
    ctx.stroke();
    ctx.restore();

    // Warm ivory card interior
    ctx.save();
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 32);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#be123c';
    ctx.stroke();
    ctx.restore();

    // Inner gold accent border
    ctx.save();
    roundRectPath(ctx, 40, 40, W - 80, H - 80, 24);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();
    ctx.restore();

    // Subtle snowflakes in corners
    drawSnowflake(ctx, 84, 86, 20, '#94a3b8', 0.35);
    drawSnowflake(ctx, W - 84, 86, 20, '#94a3b8', 0.35);
    drawSnowflake(ctx, 84, H - 86, 18, '#94a3b8', 0.3);
    drawSnowflake(ctx, W - 84, H - 86, 18, '#94a3b8', 0.3);

    // Top festive bow
    drawBow(ctx, W / 2, 74, 1.35);

    // Header title
    ctx.fillStyle = '#9f1239';
    ctx.font = '800 34px "Outfit", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REGALO MISTERIOSO', W / 2, 138);

    // Small decorative divider
    ctx.fillStyle = '#047857';
    ctx.font = '700 20px "Outfit", system-ui, -apple-system, sans-serif';
    ctx.fillText('★  ¿PARA QUIÉN SERÁ?  ★', W / 2, 178);

    // Pure white QR container with crisp border & generous quiet zone
    const qrBoxSize = 480;
    const qrBoxX = (W - qrBoxSize) / 2;
    const qrBoxY = 216;

    ctx.save();
    roundRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();
    ctx.restore();

    // QR quiet zone >= 36px inside white container
    const qrQuiet = 36;
    global.QRCodeGen.drawQRToCanvas(
      ctx,
      qr,
      qrBoxX + qrQuiet,
      qrBoxY + qrQuiet,
      qrBoxSize - qrQuiet * 2,
      '#0f172a',
      '#ffffff'
    );

    // Footer instructions
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 26px "Outfit", system-ui, -apple-system, sans-serif';
    ctx.fillText('Escanea el código QR', W / 2, 748);

    ctx.fillStyle = '#475569';
    ctx.font = '500 21px "Outfit", system-ui, -apple-system, sans-serif';
    ctx.fillText('y toca el cofre para abrir tu regalo', W / 2, 786);

    // Discreet mystery badge + control ID
    ctx.fillStyle = '#047857';
    ctx.font = '700 18px "Outfit", system-ui, -apple-system, sans-serif';
    ctx.fillText('¡Feliz Navidad!', W / 2, 834);

    if (controlCode) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('#' + controlCode, W - 58, H - 56);
    }
  }

  global.GiftSticker = {
    renderSticker,
  };
})(window);
