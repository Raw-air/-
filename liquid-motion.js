// 蘋果質感模式的互動動畫層：全站事件委派 + 單一 rAF 彈簧，沒東西在動就完全停止。
// 只寫 scale / translate / opacity (合成器屬性)，不重排版面、不另開 WebGL。
// 彈簧公式與數值移植自 Liquid Glass UI (MIT, Copyright (c) 2026 Bilal Abdullah Gürşen)。
(function () {
  const body = document.body;
  const root = document.documentElement;
  const reduceMq = matchMedia('(prefers-reduced-motion: reduce)');
  const active = () => body.classList.contains('apple-glass-mode') && !body.classList.contains('power-save-mode');
  const still = () => reduceMq.matches || !!window.sfReduceMotion?.();

  // ── 彈簧 (解析解，掉幀也不會爆衝) ──
  const SPRING = {
    press: [16, 0.6], hoverX: [17, 0.42], hoverY: [12, 0.34],
    pull: [26, 1], back: [12.6, 0.58], light: [26, 0.8], fade: [15, 1],
  };
  function step(s, dt) {
    const [w, z] = s.k, d = s.x - s.to;
    if (z > 0.9995) {
      const b = s.v + w * d, e = Math.exp(-w * dt);
      s.x = s.to + (d + b * dt) * e; s.v = (s.v - w * b * dt) * e;
    } else {
      const wd = w * Math.sqrt(1 - z * z), b = (s.v + z * w * d) / wd;
      const e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), n = Math.sin(wd * dt);
      const x = (d * c + b * n) * e;
      s.x = s.to + x; s.v = e * wd * (b * c - d * n) - z * w * x;
    }
    const k = Math.max(1, Math.abs(s.to));
    if (Math.abs(s.x - s.to) < 5e-4 * k && Math.abs(s.v) < 5e-3 * k) { s.x = s.to; s.v = 0; return false; }
    return true;
  }
  const spring = (x, k) => ({ x, v: 0, to: x, k });
  const rubber = (o, limit) => Math.sign(o) * limit * (1 - 1 / (Math.abs(o) * 0.55 / limit + 1));

  // 把彈簧烘成 CSS linear()，給進場與彈出這種「發射後不管」的動畫用 (交給合成器跑)
  function bake(w, z, seconds) {
    const s = { x: 0, v: 0, to: 1, k: [w, z] }, pts = [0];
    for (let i = 1; i <= 30; i++) { step(s, seconds / 30); pts.push(+s.x.toFixed(3)); }
    pts[pts.length - 1] = 1;
    return `linear(${pts.join(',')})`;
  }
  const linearOK = window.CSS?.supports?.('transition-timing-function', 'linear(0, 1)');
  const EASE_RISE = linearOK ? bake(16, 0.72, 0.62) : 'cubic-bezier(.22,1.2,.36,1)';
  const EASE_POP = linearOK ? bake(17, 0.42, 0.7) : 'cubic-bezier(.3,1.6,.4,1)';

  // ── 可互動元素 ──
  const PRESSABLE = [
    'button', '[role="button"]', '[onclick]', 'a[href]',
    '.sq-card', '.sqd-card', '.student-row', '.empty-bed-action', '.dev-card-header',
    '.action-btn', '.modal-btn', '.nav-arrow', '.date-pill', '.stepper-btn',
    '.cal-cell.has-data', '.yc-chip', '.summary-stat-link', '.rc-stat', '.sm-stat', '.big-stat',
    '.repair-record-card', '.summary-detail-row', '.rt-row', '.qm-item', '.lg-select-item',
  ].join(',');
  // 這些自己有一套動畫 (WebGL 導覽鏡片、液態按鈕、開關、資料夾輪播、長按選取盤)，不重複疊
  const OWNED_SEL = ['.nav-item', '#qm-toggle', '[data-glass-host]', '.lg-select-trigger', '.switch', '.sf-folder', '[data-lg-skip]', '#boot-screen'].join(',');

  function targetOf(node) {
    if (!(node instanceof Element)) return null;
    const el = node.closest(PRESSABLE);
    if (!el || el === body || el === root) return null;
    if (el.closest(OWNED_SEL)) return null;
    if (el.classList.contains('modal-overlay') || el.classList.contains('empty-bed')) return null;
    if (el.matches(':disabled, [aria-disabled="true"]')) return null;
    const r = el.getBoundingClientRect();
    // 整片遮罩或整頁容器掛 onclick 的不算按鈕
    if (r.width > innerWidth * 0.96 && r.height > innerHeight * 0.5) return null;
    return el;
  }

  // ── 元素狀態與單一迴圈 ──
  const live = new Map();
  let raf = 0, last = 0;

  function stateOf(el) {
    let s = live.get(el);
    if (!s) {
      const w = el.offsetWidth, h = el.offsetHeight;
      s = {
        el, w, h, hover: false, down: false,
        sx: spring(1, SPRING.press), gx: spring(0, SPRING.hoverX), gy: spring(0, SPRING.hoverY),
        px: spring(0, SPRING.pull), py: spring(0, SPRING.pull),
      };
      live.set(el, s);
    }
    return s;
  }

  function aim(s) {
    // Liquid Glass 的按壓是「鼓起來」而不是縮下去；大元件用固定像素上限，才不會整列暴衝
    const big = Math.max(s.w, s.h, 1);
    s.sx.to = s.down ? 1 + Math.min(0.08, 6 / big) : s.hover ? 1 + Math.min(0.04, 3 / big) : 1;
    s.gx.to = s.gy.to = s.hover && !s.down ? 1 : 0;
    wake();
  }

  function paint(s) {
    const grow = Math.min(s.h * 0.08, 4);
    const x = s.sx.x * (1 + (grow * s.gx.x) / Math.max(s.w, 1));
    const y = s.sx.x * (1 + (grow * s.gy.x) / Math.max(s.h, 1));
    // 拖拉時沿拖的方向拉長、垂直方向收窄，像水滴
    const kx = Math.min(0.12, Math.abs(s.px.x) / Math.max(s.w, 60) * 0.5);
    const ky = Math.min(0.12, Math.abs(s.py.x) / Math.max(s.h, 60) * 0.5);
    s.el.style.scale = `${(x * (1 + kx) / Math.sqrt(1 + ky)).toFixed(4)} ${(y * (1 + ky) / Math.sqrt(1 + kx)).toFixed(4)}`;
    s.el.style.translate = s.px.x || s.py.x ? `${s.px.x.toFixed(2)}px ${s.py.x.toFixed(2)}px` : '';
  }

  function release(s) {
    s.el.style.scale = ''; s.el.style.translate = '';
    live.delete(s.el);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    let moving = false;
    for (const s of live.values()) {
      if (!s.el.isConnected) { live.delete(s.el); continue; }
      let m = false;
      for (const k of ['sx', 'gx', 'gy', 'px', 'py']) m = step(s[k], dt) || m;
      if (m) { paint(s); moving = true; }
      else if (!s.down && !s.hover) release(s);
      else paint(s);
    }
    moving = stepGlow(dt) || moving;
    if (moving) wake(true);
  }
  function wake(running) {
    if (raf) return;
    if (!running) last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // ── 按壓光：全站只有一個浮層，對齊到按下的元件上 ──
  let glow = null, glowDot = null;
  const gA = spring(0, SPRING.light), gS = spring(0.4, SPRING.light);
  function light(el, x, y) {
    if (!glow) {
      glow = document.createElement('div'); glow.className = 'lgm-glow'; glow.setAttribute('aria-hidden', 'true');
      glowDot = document.createElement('i'); glow.appendChild(glowDot); body.appendChild(glow);
    }
    const r = el.getBoundingClientRect();
    const radius = Math.max(36, Math.min(180, Math.max(r.width, r.height) * 0.9));
    glow.style.cssText = `display:block;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    glowDot.style.cssText = `width:${radius * 2}px;height:${radius * 2}px;left:${x - r.left - radius}px;top:${y - r.top - radius}px`;
    gA.x = 0; gA.v = 0; gA.to = 1; gA.k = SPRING.light; gS.x = 0.4; gS.v = 0; gS.to = 1;
    wake();
  }
  function dim() { if (gA.to) { gA.to = 0; gA.k = SPRING.fade; wake(); } }
  function stepGlow(dt) {
    if (!glow || glow.style.display === 'none') return false;
    const a = step(gA, dt), b = step(gS, dt);
    glowDot.style.opacity = Math.max(0, Math.min(1, gA.x)).toFixed(3);
    glowDot.style.scale = gS.x.toFixed(3);
    if (!a && gA.to === 0) glow.style.display = 'none';
    return a || b;
  }

  // ── 指標事件 ──
  let held = null;
  function onDown(e) {
    if (!active() || e.button !== 0 || held) return;
    const el = targetOf(e.target);
    if (!el) return;
    if (still()) return;
    const s = stateOf(el);
    s.down = true;
    held = { s, id: e.pointerId, x: e.clientX, y: e.clientY, pull: Math.max(s.w, s.h) <= 220 };
    light(el, e.clientX, e.clientY);
    aim(s);
  }
  function onMove(e) {
    if (!held || e.pointerId !== held.id || !held.pull) return;
    const { s } = held, limit = 4 + 0.08 * Math.min(Math.max(s.w, s.h), 72);
    s.px.k = s.py.k = SPRING.pull;
    s.px.to = rubber(e.clientX - held.x, limit);
    s.py.to = rubber(e.clientY - held.y, limit);
    wake();
  }
  function onUp(e) {
    if (!held || (e && e.pointerId !== held.id)) return;
    const { s } = held; held = null;
    s.down = false;
    s.px.k = s.py.k = SPRING.back; s.px.to = s.py.to = 0;
    // 快點一下也要看得到回彈
    if (e?.type === 'pointerup' && s.sx.x < 1.01) s.sx.v += 0.35;
    dim(); aim(s);
    if (e?.type === 'pointerup' && s.el.classList.contains('student-row')) {
      requestAnimationFrame(() => pop(s.el.querySelector('.status-badge'), 0.7));
    }
  }
  function onOver(e) {
    if (!active() || e.pointerType !== 'mouse' || still()) return;
    const el = targetOf(e.target);
    if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
    const s = stateOf(el); s.hover = true; aim(s);
  }
  function onOut(e) {
    if (e.pointerType !== 'mouse') return;
    for (const s of live.values()) {
      if (!s.hover) continue;
      if (e.relatedTarget instanceof Node && s.el.contains(e.relatedTarget)) continue;
      s.hover = false; aim(s);
    }
  }
  addEventListener('pointerdown', onDown, { passive: true, capture: true });
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp, { passive: true, capture: true });
  addEventListener('pointercancel', onUp, { passive: true, capture: true });
  addEventListener('pointerover', onOver, { passive: true });
  addEventListener('pointerout', onOut, { passive: true });
  addEventListener('scroll', dim, { passive: true, capture: true });

  // ── 彈一下 (狀態 / 數字改變) ──
  function pop(el, from = 0.82) {
    if (!el || !active() || still() || !el.animate) return;
    el.animate([{ scale: from }, { scale: 1 }], { duration: 700, easing: EASE_POP });
  }

  // ── 進場：一塊一塊浮上來。只動畫面內前 18 個，其他直接顯示 ──
  const BLOCKS = [
    '.page-title', '.section-label', '.sq-card', '.empty-bed-action', '.settings-card', '.big-stat', '.sm-stat',
    '.sqd-card', '.student-row', '.room-divider', '.repair-record-card', '.summary-detail-row', '.dev-card',
    '.form-group', '.rc-stat', '.cal-nav', '.calendar-grid', '.yc-chip', '.yc-slip', '.rt-row', '.qm-item',
  ].join(',');
  function rise(container) {
    if (!container || !active() || still() || !container.animate) return;
    if (root.classList.contains('vt-active')) return;
    let n = 0;
    for (const el of container.querySelectorAll(BLOCKS)) {
      if (n >= 18) break;
      if (el.closest('#page-student-files')) continue;
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom < 0 || r.top > innerHeight) continue;
      el.animate(
        [{ opacity: 0, translate: '0 22px', scale: 0.95 }, { opacity: 1, translate: '0 0', scale: 1 }],
        { duration: 620, delay: n * 28, easing: EASE_RISE, fill: 'backwards' },
      );
      n++;
    }
  }

  addEventListener('app:navigate', () => requestAnimationFrame(() => rise(document.querySelector('.page.active'))));

  // 動態產生的清單、月曆、彈窗內容、展開的區塊
  const LISTS = ['calendar-grid', 'hist-detail', 'summary-detail-content', 'squad-detail', 'student-list', 'leave-records', 'repair-list', 'feedback-list'];
  const NUMBERS = '.rc-stat b, .sm-stat b, .big-stat-value, .date-pill';
  const seen = new WeakMap();
  const mo = new MutationObserver((records) => {
    if (!active()) return;
    const pops = new Set(), rises = new Set();
    for (const r of records) {
      const el = r.target instanceof Element ? r.target : r.target.parentElement;
      if (!el) continue;
      if (r.type === 'childList' || r.type === 'characterData') {
        const num = el.closest(NUMBERS);
        if (num) { pops.add(num); continue; }
        if (r.type === 'childList' && r.addedNodes.length > 1
          && LISTS.some((k) => el.id.includes(k) || el.classList.contains(k))) rises.add(el);
      }
    }
    for (const el of pops) {
      if (el.closest('.page.active') && seen.get(el) !== el.textContent) pop(el);
      seen.set(el, el.textContent);
    }
    for (const el of rises) {
      // 背景同步重畫不重播進場，只有 1.5 秒以上沒畫過才算「新打開」
      const t = performance.now();
      if (t - (seen.get(el)?.t || 0) > 1500) rise(el);
      seen.set(el, { t });
    }
  });
  const watch = () => document.querySelectorAll('.page').forEach((p) => mo.observe(p, { childList: true, subtree: true, characterData: true }));

  function clear() {
    held = null;
    for (const s of [...live.values()]) release(s);
    if (glow) glow.style.display = 'none';
  }
  new MutationObserver(() => { if (!active()) clear(); }).observe(body, { attributes: true, attributeFilter: ['class'] });
  watch();

  window.lgMotion = { pop, rise, busy: () => !!raf, count: () => live.size };
})();
