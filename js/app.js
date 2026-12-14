(function () {
  'use strict';

  const HISTORY_KEY = 'navidad_qr_history_v1';

  const RARITY_CONFIG = {
    basico: {
      label: 'Básico',
      badge: '★ BÁSICO',
      icon: '🎁',
      cardIcon: '🎁',
      minTaps: 1,
      maxTaps: 3,
      colors: ['#f43f5e', '#10b981', '#fde047', '#ffffff'],
    },
    cool: {
      label: 'Cool',
      badge: '★★ COOL',
      icon: '✨',
      cardIcon: '💎',
      minTaps: 3,
      maxTaps: 5,
      colors: ['#22d3ee', '#3b82f6', '#a855f7', '#e0f2fe'],
    },
    legendario: {
      label: 'Súper Legendario',
      badge: '✦ SÚPER LEGENDARIO ✦',
      icon: '🌟',
      cardIcon: '👑',
      minTaps: 5,
      maxTaps: 8,
      colors: ['#fde047', '#f472b6', '#38bdf8', '#34d399', '#ffffff'],
    },
  };

  // ==================== PARTICLE & SNOW FX ENGINE ====================
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  let fxWidth = 0;
  let fxHeight = 0;
  const snowParticles = [];
  const burstParticles = [];
  const shockwaves = [];

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxWidth = window.innerWidth;
    fxHeight = window.innerHeight;
    fxCanvas.width = Math.floor(fxWidth * dpr);
    fxCanvas.height = Math.floor(fxHeight * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initSnow() {
    snowParticles.length = 0;
    const count = Math.min(45, Math.max(20, Math.floor(window.innerWidth / 28)));
    for (let i = 0; i < count; i++) {
      snowParticles.push({
        x: Math.random() * fxWidth,
        y: Math.random() * fxHeight,
        r: 1.2 + Math.random() * 2.4,
        vy: 0.35 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: 0.2 + Math.random() * 0.45,
      });
    }
  }

  function spawnTapSparks(x, y, colors, count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2.4 + Math.random() * 5.8;
      burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 2.5 + Math.random() * 4.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.024 + Math.random() * 0.018,
        gravity: 0.14,
        star: Math.random() > 0.4,
      });
    }
    shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius: 115,
      alpha: 0.75,
      color: colors[0],
    });
  }

  function spawnRevealConfetti(cx, cy, colors) {
    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 11;
      burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.008 + Math.random() * 0.008,
        gravity: 0.18,
        star: Math.random() > 0.55,
      });
    }
    shockwaves.push({
      x: cx,
      y: cy,
      radius: 20,
      maxRadius: Math.max(fxWidth, fxHeight) * 0.55,
      alpha: 0.9,
      color: '#fde047',
    });
  }

  function drawStarShape(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
    }
    ctx.stroke();
  }

  function tickFx() {
    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    // Ambient snow
    for (let i = 0; i < snowParticles.length; i++) {
      const s = snowParticles[i];
      s.y += s.vy;
      s.x += s.vx + Math.sin(s.y * 0.015) * 0.2;
      if (s.y > fxHeight + 8) {
        s.y = -8;
        s.x = Math.random() * fxWidth;
      }
      if (s.x > fxWidth + 8) s.x = -8;
      if (s.x < -8) s.x = fxWidth + 8;

      fxCtx.globalAlpha = s.alpha;
      fxCtx.fillStyle = '#e2e8f0';
      fxCtx.beginPath();
      fxCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      fxCtx.fill();
    }

    // Shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const w = shockwaves[i];
      w.radius += (w.maxRadius - w.radius) * 0.14 + 2;
      w.alpha -= 0.032;
      if (w.alpha <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = w.alpha;
      fxCtx.strokeStyle = w.color;
      fxCtx.lineWidth = 3;
      fxCtx.beginPath();
      fxCtx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      fxCtx.stroke();
    }

    // Burst sparks & confetti
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.vx *= 0.98;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0 || p.y > fxHeight + 40) {
        burstParticles.splice(i, 1);
        continue;
      }

      fxCtx.globalAlpha = p.alpha;
      fxCtx.fillStyle = p.color;
      fxCtx.strokeStyle = p.color;
      fxCtx.lineWidth = 2;
      if (p.star) {
        drawStarShape(fxCtx, p.x, p.y, p.size);
      } else {
        fxCtx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.7);
      }
    }

    fxCtx.globalAlpha = 1;
    requestAnimationFrame(tickFx);
  }

  resizeFx();
  initSnow();
  window.addEventListener('resize', () => {
    resizeFx();
    initSnow();
  });
  requestAnimationFrame(tickFx);

  // ==================== ROUTING & HELPERS ====================
  function detectDefaultBaseUrl() {
    const loc = window.location;
    if (loc.protocol === 'file:') {
      return '';
    }
    let path = loc.pathname || '/';
    // Strip index.html if present
    path = path.replace(/\/index\.html$/i, '/');
    if (!path.endsWith('/')) {
      const lastSlash = path.lastIndexOf('/');
      path = lastSlash >= 0 ? path.slice(0, lastSlash + 1) : '/';
    }
    return loc.origin + path;
  }

  function extractGiftToken() {
    const params = new URLSearchParams(window.location.search);
    const qToken = params.get('g') || params.get('regalo') || params.get('t');
    if (qToken) return qToken.trim();

    if (window.location.hash) {
      const rawHash = window.location.hash.replace(/^#\/?/, '');
      if (rawHash.startsWith('g=')) {
        return decodeURIComponent(rawHash.slice(2)).trim();
      }
      if (rawHash && window.GiftCrypto.decodeGiftToken(rawHash)) {
        return rawHash.trim();
      }
    }

    // Fallback: clean subpath (e.g. /TOKEN when served via SPA fallback)
    const cleanPath = (window.location.pathname || '').replace(/\/+$/, '');
    const lastSeg = cleanPath.slice(cleanPath.lastIndexOf('/') + 1);
    if (lastSeg && lastSeg !== 'index.html' && window.GiftCrypto.decodeGiftToken(lastSeg)) {
      return lastSeg;
    }

    return null;
  }

  function buildGiftUrl(token) {
    if (window.location.protocol === 'file:') {
      return window.location.href.split('?')[0].split('#')[0] + '?g=' + encodeURIComponent(token);
    }
    return detectDefaultBaseUrl() + '?g=' + encodeURIComponent(token);
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // ==================== CREATOR VIEW LOGIC ====================
  function initCreatorView() {
    const creatorView = document.getElementById('creator-view');
    creatorView.classList.remove('hidden');

    const form = document.getElementById('gift-form');
    const nameInput = document.getElementById('recipient-name');
    const rarityButtons = Array.from(document.querySelectorAll('.rarity-option'));
    const formError = document.getElementById('form-error');

    const styleTabs = Array.from(document.querySelectorAll('.style-tab'));
    const previewEmpty = document.getElementById('preview-empty');
    const previewReady = document.getElementById('preview-ready');
    const stickerCanvas = document.getElementById('sticker-canvas');
    const controlBadge = document.getElementById('control-badge');
    const summaryStrip = document.getElementById('summary-strip');
    const generatedUrlInput = document.getElementById('generated-url');
    const copyUrlBtn = document.getElementById('copy-url-btn');
    const downloadBtn = document.getElementById('download-btn');
    const testOpenBtn = document.getElementById('test-open-btn');

    const historySection = document.getElementById('history-section');
    const historyList = document.getElementById('history-list');
    const printSheetBtn = document.getElementById('print-sheet-btn');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const printSheet = document.getElementById('print-sheet');

    let selectedRarity = 'basico';
    let selectedStyle = 'sticker';
    let currentGift = null; // { name, rarity, token, url, controlCode }

    function showError(msg) {
      formError.textContent = msg;
      formError.classList.remove('hidden');
    }

    function clearError() {
      formError.classList.add('hidden');
      formError.textContent = '';
    }

    rarityButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRarity = btn.dataset.rarity;
        rarityButtons.forEach((b) => {
          const isSel = b === btn;
          b.classList.toggle('selected', isSel);
          b.setAttribute('aria-checked', String(isSel));
        });
      });
    });

    styleTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        selectedStyle = tab.dataset.style;
        styleTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        if (currentGift) {
          renderCurrentSticker();
        }
      });
    });

    function renderCurrentSticker() {
      if (!currentGift) return;
      const url = buildGiftUrl(currentGift.token);
      currentGift.url = url;

      window.GiftSticker.renderSticker(stickerCanvas, url, currentGift.controlCode, selectedStyle);

      previewEmpty.classList.add('hidden');
      previewReady.classList.remove('hidden');

      controlBadge.textContent = '#' + currentGift.controlCode;
      controlBadge.classList.remove('hidden');

      const cfg = RARITY_CONFIG[currentGift.rarity];
      summaryStrip.innerHTML =
        'Para: <strong>' +
        escapeHtml(currentGift.name) +
        '</strong> · Rareza: <strong>' +
        cfg.icon +
        ' ' +
        cfg.label +
        '</strong> (' +
        cfg.minTaps +
        '-' +
        cfg.maxTaps +
        ' toques)';

      generatedUrlInput.value = url;
    }

    function generateGift(playChime) {
      clearError();
      const name = nameInput.value.trim();
      if (!name) {
        showError('Por favor escribe el nombre de la persona que recibirá el regalo.');
        nameInput.focus();
        return;
      }

      try {
        const token = window.GiftCrypto.encodeGiftToken(name, selectedRarity);
        const controlCode = window.GiftCrypto.getControlCode(token);
        const url = buildGiftUrl(token);

        currentGift = {
          name,
          rarity: selectedRarity,
          token,
          controlCode,
          url,
          createdAt: Date.now(),
        };

        renderCurrentSticker();
        saveToHistory(currentGift);
        if (playChime) {
          window.GiftSound.playGenerate();
        }
      } catch (err) {
        showError(err.message || 'No se pudo generar el código.');
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      generateGift(true);
    });

    copyUrlBtn.addEventListener('click', async () => {
      if (!currentGift) return;
      try {
        await navigator.clipboard.writeText(currentGift.url);
        const orig = copyUrlBtn.textContent;
        copyUrlBtn.textContent = '✓ ¡Copiado!';
        setTimeout(() => (copyUrlBtn.textContent = orig), 1600);
      } catch (_e) {
        generatedUrlInput.select();
        document.execCommand('copy');
      }
    });

    downloadBtn.addEventListener('click', () => {
      if (!currentGift) return;
      const safeName = currentGift.name
        .toLowerCase()
        .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
        .replace(/^-|-$/g, '') || 'regalo';
      const prefix = selectedStyle === 'plain' ? 'qr' : 'sticker-navidad';
      const link = document.createElement('a');
      link.download = `${prefix}-${safeName}-${currentGift.controlCode}.png`;
      link.href = stickerCanvas.toDataURL('image/png');
      link.click();
    });

    testOpenBtn.addEventListener('click', () => {
      if (!currentGift) return;
      // Navigate to current page with ?g=TOKEN so it always works locally & on GitHub Pages
      const testUrl = window.location.href.split('?')[0].split('#')[0] + '?g=' + encodeURIComponent(currentGift.token);
      window.open(testUrl, '_blank', 'noopener');
    });

    // ---- History Management ----
    function loadHistory() {
      try {
        const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        return Array.isArray(list) ? list : [];
      } catch (_e) {
        return [];
      }
    }

    function writeHistory(list) {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
      } catch (_e) {}
    }

    function saveToHistory(gift) {
      const list = loadHistory();
      list.unshift({
        name: gift.name,
        rarity: gift.rarity,
        token: gift.token,
        controlCode: gift.controlCode,
        createdAt: gift.createdAt,
      });
      writeHistory(list);
      renderHistory();
    }

    function renderHistory() {
      const list = loadHistory();
      if (!list.length) {
        historySection.classList.add('hidden');
        historyList.innerHTML = '';
        return;
      }

      historySection.classList.remove('hidden');
      historyList.innerHTML = '';

      list.forEach((item, index) => {
        const cfg = RARITY_CONFIG[item.rarity] || RARITY_CONFIG.basico;
        const row = document.createElement('div');
        row.className = 'history-item';

        const info = document.createElement('div');
        info.className = 'history-info';
        info.innerHTML =
          `<span class="history-code">#${escapeHtml(item.controlCode)}</span>` +
          `<strong>${escapeHtml(item.name)}</strong>` +
          `<span class="rarity-tag tag-${item.rarity}">${cfg.icon} ${cfg.label}</span>`;

        const btns = document.createElement('div');
        btns.className = 'history-btns';

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'btn btn-secondary btn-sm';
        loadBtn.textContent = 'Ver QR';
        loadBtn.addEventListener('click', () => {
          currentGift = {
            ...item,
            url: buildGiftUrl(item.token),
          };
          renderCurrentSticker();
          previewReady.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn btn-secondary btn-sm';
        openBtn.textContent = 'Probar';
        openBtn.addEventListener('click', () => {
          const testUrl = window.location.href.split('?')[0].split('#')[0] + '?g=' + encodeURIComponent(item.token);
          window.open(testUrl, '_blank', 'noopener');
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-ghost btn-sm';
        delBtn.textContent = '✕';
        delBtn.title = 'Eliminar de la lista';
        delBtn.addEventListener('click', () => {
          const next = loadHistory();
          next.splice(index, 1);
          writeHistory(next);
          renderHistory();
        });

        btns.append(loadBtn, openBtn, delBtn);
        row.append(info, btns);
        historyList.appendChild(row);
      });
    }

    clearHistoryBtn.addEventListener('click', () => {
      writeHistory([]);
      renderHistory();
    });

    printSheetBtn.addEventListener('click', () => {
      const list = loadHistory();
      if (!list.length) return;
      printSheet.innerHTML = '';

      const offscreen = document.createElement('canvas');
      list.forEach((item) => {
        const url = buildGiftUrl(item.token);
        window.GiftSticker.renderSticker(offscreen, url, item.controlCode, selectedStyle);
        const box = document.createElement('div');
        box.className = 'print-sticker-item';
        const img = document.createElement('img');
        img.src = offscreen.toDataURL('image/png');
        img.alt = 'Sticker QR #' + item.controlCode;
        box.appendChild(img);
        printSheet.appendChild(box);
      });

      setTimeout(() => window.print(), 120);
    });

    renderHistory();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== OPENER VIEW LOGIC ====================
  function initOpenerView(token) {
    const openerView = document.getElementById('opener-view');
    openerView.classList.remove('hidden');

    const muteBtn = document.getElementById('mute-btn');
    const openerBadge = document.getElementById('opener-badge');
    const invalidCard = document.getElementById('invalid-token-card');
    const chestStage = document.getElementById('chest-stage');
    const chestBtn = document.getElementById('gift-chest-btn');
    const chestVariants = Array.from(chestBtn.querySelectorAll('.chest-variant'));
    const chestAura = document.getElementById('chest-aura');
    const chestRays = document.getElementById('chest-rays');
    const tapHintRing = document.getElementById('tap-hint-ring');
    const tapDots = document.getElementById('tap-dots');
    const tapStatus = document.getElementById('tap-status');
    const tapInstruction = document.getElementById('tap-instruction');

    const revealStage = document.getElementById('reveal-stage');
    const tcgCard = document.getElementById('tcg-card');
    const cardRarityPill = document.getElementById('card-rarity-pill');
    const cardArtworkIcon = document.getElementById('card-artwork-icon');
    const cardRecipientName = document.getElementById('card-recipient-name');
    const cardTapSummary = document.getElementById('card-tap-summary');
    const revealActions = document.getElementById('reveal-actions');
    const replayBtn = document.getElementById('replay-btn');
    const flashOverlay = document.getElementById('flash-overlay');

    function syncMuteIcon() {
      muteBtn.textContent = window.GiftSound.isMuted() ? '🔇' : '🔊';
    }
    syncMuteIcon();
    muteBtn.addEventListener('click', () => {
      window.GiftSound.toggleMute();
      syncMuteIcon();
    });

    const gift = window.GiftCrypto.decodeGiftToken(token);
    if (!gift) {
      invalidCard.classList.remove('hidden');
      openerBadge.textContent = '❌ Código inválido';
      return;
    }

    const cfg = RARITY_CONFIG[gift.rarity] || RARITY_CONFIG.basico;
    const activeSvg =
      chestVariants.find((el) => el.dataset.variant === gift.rarity) || chestVariants[0];
    chestVariants.forEach((el) => el.classList.toggle('hidden', el !== activeSvg));

    const chestLid = activeSvg.querySelector('[data-lid]');
    const seamGlow = activeSvg.querySelector('[data-seam]');
    const chestCracks = activeSvg.querySelector('[data-cracks]');

    let requiredTaps = 1;
    let currentTaps = 0;
    let isOpening = false;

    function resetChestState() {
      requiredTaps = randomInt(cfg.minTaps, cfg.maxTaps);
      currentTaps = 0;
      isOpening = false;

      chestStage.classList.remove(
        'hidden',
        'chest-basico',
        'chest-cool',
        'chest-legendario',
        'tease-cool',
        'tease-legendario'
      );
      chestStage.classList.add('chest-' + gift.rarity);
      revealStage.classList.add('hidden');
      revealActions.classList.add('hidden');
      chestBtn.classList.remove('is-hit', 'is-bursting');
      tapHintRing.classList.remove('is-hidden');
      flashOverlay.classList.remove('is-active');

      chestLid.style.transform = '';
      seamGlow.setAttribute('opacity', '0');
      chestCracks.setAttribute('opacity', '0');
      chestAura.style.opacity = '0.35';
      chestAura.style.transform = 'scale(1)';
      chestRays.style.opacity = '0';

      tapDots.innerHTML = '';
      openerBadge.textContent = '🎁 Regalo Misterioso';
      tapInstruction.textContent = 'Toca el cofre varias veces para descubrir para quién es';
      tapStatus.textContent = 'Toca para empezar';
    }

    function getStatusMessage(progress) {
      if (progress < 0.35) return '¡Sigue tocando!';
      if (progress < 0.7) return '¡Algo brilla dentro del regalo!';
      return '¡Ya casi se abre!';
    }

    function handleChestTap(clientX, clientY) {
      if (isOpening) return;

      currentTaps += 1;
      tapHintRing.classList.add('is-hidden');

      const progress = Math.min(1, currentTaps / requiredTaps);

      // Visual tap pip
      const pip = document.createElement('span');
      pip.className = 'tap-pip';
      if (progress >= 0.5 && gift.rarity === 'cool') pip.classList.add('pip-cool');
      if (progress >= 0.5 && gift.rarity === 'legendario') pip.classList.add('pip-legendario');
      tapDots.appendChild(pip);

      // Sound effect
      window.GiftSound.playTap(currentTaps, requiredTaps, gift.rarity);

      // Subtle mobile haptic
      if (navigator.vibrate) {
        navigator.vibrate(currentTaps >= requiredTaps ? [35, 25, 70] : 22);
      }

      // Sparks at tap position (or chest center if triggered via keyboard)
      let fxX = clientX;
      let fxY = clientY;
      if (!fxX && !fxY) {
        const rect = chestBtn.getBoundingClientRect();
        fxX = rect.left + rect.width / 2;
        fxY = rect.top + rect.height / 2;
      }
      const sparkColors = progress >= 0.55 ? cfg.colors : ['#fde047', '#ffffff', '#f43f5e'];
      spawnTapSparks(fxX, fxY, sparkColors, 12 + Math.floor(progress * 10));

      // Retrigger chest bounce & screen shake
      chestBtn.classList.remove('is-hit');
      openerView.classList.remove('screen-shake');
      void chestBtn.offsetWidth;
      chestBtn.classList.add('is-hit');
      openerView.classList.add('screen-shake');

      // Progressive lid lift, cracks, seam light & rarity tease
      const liftY = -(progress * 12);
      const tilt = (currentTaps % 2 === 0 ? 1 : -1) * (2 + progress * 4);
      chestLid.style.transform = `translateY(${liftY}px) rotate(${tilt}deg)`;
      seamGlow.setAttribute('opacity', String(Math.min(1, progress * 1.1)));
      chestCracks.setAttribute('opacity', String(progress >= 0.34 ? progress : 0));
      chestAura.style.opacity = String(0.35 + progress * 0.55);
      chestAura.style.transform = `scale(${1 + progress * 0.28})`;
      chestRays.style.opacity = String(progress >= 0.45 ? (progress - 0.35) * 1.4 : 0);

      if (progress >= 0.5) {
        if (gift.rarity === 'cool') chestStage.classList.add('tease-cool');
        if (gift.rarity === 'legendario') chestStage.classList.add('tease-legendario');
      }

      if (currentTaps >= requiredTaps) {
        triggerReveal();
      } else {
        tapStatus.textContent = getStatusMessage(progress);
      }
    }

    function triggerReveal() {
      isOpening = true;
      tapStatus.textContent = '¡Abriendo...!';
      chestLid.style.transform = 'translateY(-30px) rotate(-12deg)';
      chestBtn.classList.add('is-bursting');

      setTimeout(() => {
        // Screen flash & sound fanfare
        flashOverlay.classList.remove('is-active');
        void flashOverlay.offsetWidth;
        flashOverlay.classList.add('is-active');

        window.GiftSound.playReveal(gift.rarity);

        const rect = chestBtn.getBoundingClientRect();
        spawnRevealConfetti(
          rect.left + rect.width / 2 || window.innerWidth / 2,
          rect.top + rect.height / 2 || window.innerHeight / 2,
          cfg.colors
        );

        // Populate Pokemon-TCG-style reveal card
        tcgCard.className = 'tcg-card rarity-' + gift.rarity;
        cardRarityPill.textContent = cfg.badge;
        cardArtworkIcon.textContent = cfg.cardIcon || cfg.icon;
        cardRecipientName.textContent = gift.name;

        // Scale down font gracefully for very long names
        if (gift.name.length > 18) {
          cardRecipientName.style.fontSize = 'clamp(1.35rem, 6vw, 1.95rem)';
        } else if (gift.name.length > 12) {
          cardRecipientName.style.fontSize = 'clamp(1.55rem, 7vw, 2.2rem)';
        } else {
          cardRecipientName.style.fontSize = '';
        }

        cardTapSummary.textContent =
          requiredTaps === 1 ? 'Abierto en 1 toque' : `Abierto en ${requiredTaps} toques`;

        openerBadge.textContent = cfg.badge;
        chestStage.classList.add('hidden');
        revealStage.classList.remove('hidden');

        // Delay enabling post-reveal buttons so rapid tapping doesn't mis-click
        setTimeout(() => {
          revealActions.classList.remove('hidden');
        }, 680);
      }, 280);
    }

    // Use pointerdown for instant zero-delay response on touch & mouse
    chestBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      handleChestTap(e.clientX, e.clientY);
    });

    chestBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleChestTap(0, 0);
      }
    });

    replayBtn.addEventListener('click', () => {
      resetChestState();
    });

    // Interactive 3D holographic tilt on the reveal card
    tcgCard.addEventListener('pointermove', (e) => {
      const rect = tcgCard.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * 18;
      const ry = (px - 0.5) * 20;
      tcgCard.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      tcgCard.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      tcgCard.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      tcgCard.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });

    tcgCard.addEventListener('pointerleave', () => {
      tcgCard.style.setProperty('--rx', '0deg');
      tcgCard.style.setProperty('--ry', '0deg');
      tcgCard.style.setProperty('--mx', '50%');
      tcgCard.style.setProperty('--my', '50%');
    });

    resetChestState();
  }

  // ==================== BOOTSTRAP ====================
  const activeToken = extractGiftToken();
  if (activeToken) {
    initOpenerView(activeToken);
  } else {
    initCreatorView();
  }
})();
