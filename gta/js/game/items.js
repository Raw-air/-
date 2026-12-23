/* 碧苑 — items: definitions, drawn icons, simple 3-D models, carrying, using. (owner: uses; contract in docs/GAME.md)
   BY.items.def(name, {label, kind, price, max, icon, use(name,def), model, desc, eff, empty, give})     icon: url | function(g, 128) ; use: return false = not possible now ; give(n): the thing goes somewhere else (weapons)
   BY.items.add(name, n[, {quiet, from}]) -> number really taken (stack limit)     .remove(name, n) -> bool     .count(name)     .has(name)     .room(name)
   BY.items.list([kind]) -> [{name, label, kind, count, icon (data url), price, desc, usable, def}]      only what the player carries, sorted
   BY.items.use(name) -> bool     .busy (an item is being eaten/drunk right now)
   BY.items.get(name) -> def (icon = png data url, drawn on first use)     .icon(name[, size]) -> canvas     .mesh(name) -> THREE.Object3D (real size, standing on y = 0, front +z)
   BY.items.all('drink') -> names     .LOST = names of the 20 things for the lost-property desk     .random(kind[, rnd]) -> name
   event 'item' (name, count, diff)      'item_full' (name)      'item_used' (name)
   kinds: drink food tool laundry trash parcel key lost weapon.   Counts live in BY.player.inv (saved with the player). */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, T = window.THREE, D = {}, I = BY.items = { D, busy: false };
  const inv = () => BY.player ? (BY.player.inv || (BY.player.inv = {})) : (I._inv || (I._inv = {}));

  /* ================= painting ================= */
  const HEI = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif', KAI = '"DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif', LAT = 'Arial,"Helvetica Neue",sans-serif';
  const mix = (a, b, k) => { const p = BY.rgb(a), q = BY.rgb(b); return '#' + [0, 1, 2].map(i => Math.round((p[i] + (q[i] - p[i]) * k) * 255).toString(16).padStart(2, '0')).join(''); }, dark = (c, k) => mix(c, '#000000', k), light = (c, k) => mix(c, '#ffffff', k);
  const grad = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(st.length < 2 ? 0 : i / (st.length - 1), c)); return q; };
  const rr = (g, x, y, w, h, r, f, s, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1; g.stroke(); } };
  const ell = (g, x, y, a, b, f, s, lw, rot) => { g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, 6.2832); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1; g.stroke(); } };
  const poly = (g, p, f, s, lw) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1; g.lineJoin = 'round'; g.stroke(); } };
  const line = (g, p, c, w, cap) => { g.beginPath(); p.forEach((q, i) => i ? (q.length > 2 ? g.quadraticCurveTo(q[0], q[1], q[2], q[3]) : g.lineTo(q[0], q[1])) : g.moveTo(q[0], q[1])); g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap || 'round'; g.lineJoin = 'round'; g.stroke(); };
  /* text centred at x,y, never wider than max */
  const txt = (g, s, x, y, px, col, o) => { o = o || {}; g.save(); g.font = (o.w || 900) + ' ' + px + 'px ' + (o.f || HEI); const w = g.measureText(s).width, k = o.max && w > o.max ? o.max / w : 1; g.translate(x, y); if (o.rot) g.rotate(o.rot); g.transform(k, 0, o.skew || 0, o.sy || 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.st) { g.strokeStyle = o.st; g.lineWidth = o.lw || px * .16; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  I.paint = { mix, dark, light, grad, rr, ell, poly, line, txt, HEI, KAI, LAT };

  /* small pictures on the labels: (g, x, y, size, colour) */
  const DECO = {
    leaf(g, x, y, s, c) { for (const [a, q] of [[-.5, 1], [.45, .8]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, s * .55); g.bezierCurveTo(-s * .5 * q, 0, -s * .1, -s * .5 * q, 0, -s * .7 * q); g.bezierCurveTo(s * .1, -s * .5 * q, s * .5 * q, 0, 0, s * .55); g.fillStyle = q === 1 ? c : dark(c, .18); g.fill(); line(g, [[0, s * .5], [0, -s * .5 * q]], light(c, .45), s * .045); g.restore(); } },
    fruit(g, x, y, s, c) { ell(g, x - s * .28, y + s * .12, s * .4, s * .4, dark(c, .1)); ell(g, x + s * .2, y, s * .48, s * .48, c); ell(g, x + s * .06, y - s * .18, s * .13, s * .09, 'rgba(255,255,255,.6)', null, 0, -.6); line(g, [[x + s * .2, y - s * .45], [x + s * .24, y - s * .62, x + s * .36, y - s * .7]], '#6a4a26', s * .06); g.save(); g.translate(x + s * .3, y - s * .58); g.rotate(.5); ell(g, s * .16, 0, s * .2, s * .08, '#4c9a3a'); g.restore(); },
    grain(g, x, y, s, c) { for (const a of [-.35, 0, .35]) { g.save(); g.translate(x, y + s * .6); g.rotate(a); line(g, [[0, 0], [0, -s * 1.15]], c, s * .045); for (let i = 0; i < 5; i++) for (const m of [-1, 1]) { g.save(); g.translate(m * s * .075, -s * (.55 + i * .13)); g.rotate(m * .5); ell(g, 0, 0, s * .045, s * .1, c); g.restore(); } g.restore(); } },
    wave(g, x, y, s, c) { for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - s * 1.2, y + i * s * .22); g.bezierCurveTo(x - s * .5, y - s * .35 + i * s * .22, x + s * .4, y + s * .4 + i * s * .22, x + s * 1.2, y - s * .1 + i * s * .22); g.strokeStyle = c; g.globalAlpha = 1 - i * .3; g.lineWidth = s * .13; g.stroke(); } g.globalAlpha = 1; },
    globe(g, x, y, s) { g.save(); g.beginPath(); g.arc(x, y, s * .62, 0, 6.2832); g.clip(); g.fillStyle = '#f4f4f4'; g.fillRect(x - s, y - s, 2 * s, 2 * s); g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y - s); g.lineTo(x + s, y - s * .22); g.bezierCurveTo(x + s * .3, y - s * .45, x - s * .2, y + s * .12, x - s, y - s * .02); g.fillStyle = '#d2202e'; g.fill(); g.beginPath(); g.moveTo(x - s, y + s); g.lineTo(x + s, y + s); g.lineTo(x + s, y + s * .1); g.bezierCurveTo(x + s * .3, y - s * .1, x - s * .2, y + s * .45, x - s, y + s * .3); g.fillStyle = '#1f56b4'; g.fill(); g.restore(); },
    sun(g, x, y, s, c) { g.save(); g.translate(x, y); g.fillStyle = c; g.beginPath(); for (let i = 0; i < 24; i++) { const r = i & 1 ? s * .36 : s * .66, a = i / 24 * 6.2832; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); ell(g, 0, 0, s * .32, s * .32, light(c, .45)); g.restore(); },
    dolphin(g, x, y, s, c) { g.save(); g.translate(x, y); g.fillStyle = c; g.beginPath(); g.moveTo(-s * .85, s * .12); g.bezierCurveTo(-s * .5, -s * .5, s * .15, -s * .62, s * .55, -s * .05); g.lineTo(s * .86, s * .08); g.lineTo(s * .52, s * .12); g.bezierCurveTo(s * .2, -s * .1, -s * .3, -s * .05, -s * .62, s * .3); g.lineTo(-s * .95, s * .42); g.closePath(); g.fill(); poly(g, [[-s * .12, -s * .4], [s * .02, -s * .75], [s * .22, -s * .36]], c); g.restore(); },
    bubbles(g, x, y, s, c) { const q = [[-.5, .3, .12], [-.1, -.2, .17], [.35, .2, .1], [.1, .5, .08], [.55, -.35, .12], [-.45, -.45, .08], [-.8, -.1, .07], [.8, .1, .07]]; for (const p of q) ell(g, x + p[0] * s, y + p[1] * s, p[2] * s, p[2] * s, null, c, s * .05); },
    bean(g, x, y, s, c) { for (const [a, b, r] of [[-.35, .1, -.5], [.3, -.12, .6], [.05, .45, .1]]) { g.save(); g.translate(x + a * s, y + b * s); g.rotate(r); ell(g, 0, 0, s * .3, s * .2, c); line(g, [[-s * .26, 0], [0, s * .12, s * .26, 0]], light(c, .4), s * .04); g.restore(); } },
    cup(g, x, y, s, c) { ell(g, x, y + s * .42, s * .72, s * .13, 'rgba(255,255,255,.85)'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - s * .5, y - s * .15); g.bezierCurveTo(x - s * .46, y + s * .5, x + s * .46, y + s * .5, x + s * .5, y - s * .15); g.fill(); ell(g, x, y - s * .15, s * .5, s * .15, '#fff'); ell(g, x, y - s * .14, s * .43, s * .11, c); g.beginPath(); g.arc(x + s * .56, y + s * .05, s * .16, -1.2, 1.6); g.strokeStyle = '#fff'; g.lineWidth = s * .08; g.stroke(); },
    bowl(g, x, y, s, c) { g.fillStyle = '#f6efe2'; g.beginPath(); g.moveTo(x - s * .75, y); g.bezierCurveTo(x - s * .6, y + s * .75, x + s * .6, y + s * .75, x + s * .75, y); g.fill(); ell(g, x, y, s * .75, s * .24, '#e8dcc4'); ell(g, x, y + s * .02, s * .65, s * .18, c); for (let i = 0; i < 7; i++) ell(g, x + Math.cos(i * 2.4) * s * .4, y + Math.sin(i * 2.4) * s * .09, s * .08, s * .055, i & 1 ? '#8a2f1e' : '#f1e2b0'); },
    bolt(g, x, y, s, c) { poly(g, [[x + s * .15, y - s * .75], [x - s * .4, y + s * .1], [x - s * .02, y + s * .1], [x - s * .18, y + s * .75], [x + s * .45, y - s * .18], [x + s * .05, y - s * .18]], c, 'rgba(0,0,0,.35)', s * .05); },
    ribbon(g, x, y, s, c) { poly(g, [[x - s, y + s * .1], [x - s * .75, y - s * .16], [x + s * .75, y - s * .16], [x + s, y + s * .1], [x + s * .7, y + s * .1], [x + s * .7, y + s * .26], [x - s * .7, y + s * .26], [x - s * .7, y + s * .1]], c); },
    seal(g, x, y, s, c) { ell(g, x, y, s * .6, s * .6, null, c, s * .09); ell(g, x, y, s * .48, s * .48, null, c, s * .03); txt(g, '茶', x, y + s * .03, s * .7, c, { f: KAI, w: 'bold' }); },
    bear(g, x, y, s, c) { for (const m of [-1, 1]) ell(g, x + m * s * .4, y - s * .4, s * .2, s * .2, c); ell(g, x, y, s * .56, s * .52, c); ell(g, x, y + s * .18, s * .22, s * .16, light(c, .6)); for (const m of [-1, 1]) ell(g, x + m * s * .2, y - s * .08, s * .06, s * .06, '#222'); ell(g, x, y + s * .12, s * .07, s * .05, '#222'); },
    noodles(g, x, y, s, c) { for (let i = 0; i < 6; i++) { g.beginPath(); for (let k = 0; k <= 20; k++) { const u = k / 20 * 2 - 1; g.lineTo(x + u * s, y + Math.sin(u * 9 + i) * s * .1 + (i - 2.5) * s * .13); } g.strokeStyle = i & 1 ? c : light(c, .3); g.lineWidth = s * .09; g.stroke(); } }
  };

  /* outlines from bottom (0) to top (1), radius relative to the largest */
  const PROF = {
    pet: [[0, .84], [.012, .95], [.045, 1], [.29, 1], [.325, .945], [.36, 1], [.63, 1], [.70, .98], [.76, .88], [.82, .69], [.862, .47], [.885, .41], [.903, .41], [.906, .47], [.985, .47], [1, .43]],
    can: [[0, .70], [.018, .84], [.06, 1], [.90, 1], [.945, .90], [.962, .85], [.967, .89], [1, .89]],
    tub: [[0, .95], [.015, 1], [.95, 1], [.955, 1.03], [.995, 1.03], [1, .98]],
    bowl: [[0, .70], [.02, .74], [.88, .97], [.885, 1.04], [.93, 1.05], [.96, 1.0], [1, .985]]
  };
  /* real sizes in metres: [radius or half width, height, half depth] */
  const SIZE = { pet: [.0325, .212], can: [.0331, .116], short: [.0285, .092], slim: [.0268, .132], tub: [.034, .112], bowl: [.066, .098], brik: [.0315, .118, .0205] }, SHAPE = f => f === 'short' || f === 'slim' ? 'can' : f;

  /* front view of a container into the rectangle 0,0,w,h (top at 0). spec s: {f, body, l:[c1,c2], cap, t, tc, dir, d, dc, sub, band} */
  function face(g, w, h, s) {
    const f = SHAPE(s.f), cx = w / 2; let a = 0, b = 1;
    if (f === 'pet') {
      const clear = s.band; g.fillStyle = grad(g, 0, 0, 0, h, [light(s.body, .12), s.body, dark(s.body, .08)]); g.fillRect(0, 0, w, h); a = clear ? .31 : .2; b = clear ? .64 : .955;
      if (clear) { g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 4; i++) g.fillRect(0, h * (.70 + i * .065), w, h * .012); g.fillStyle = 'rgba(40,80,110,.13)'; for (let i = 0; i < 4; i++) g.fillRect(0, h * (.713 + i * .065), w, h * .012); }
      g.fillStyle = s.cap; g.fillRect(0, 0, w, h * .094); g.fillStyle = 'rgba(0,0,0,.16)'; for (let x = w * .26; x < w * .75; x += w * .035) g.fillRect(x, h * .012, w * .011, h * .072); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * .092, w, h * .006);
    } else if (f === 'can') { g.fillStyle = grad(g, 0, 0, w, 0, ['#9da2a7', '#eceff1', '#a9aeb3', '#e3e6e8', '#8d9297']); g.fillRect(0, 0, w, h); a = .055; b = .955; }
    else if (f === 'bowl') { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); a = .115; b = 1; }
    else if (f === 'tub') { g.fillStyle = light(s.l[0], .25); g.fillRect(0, 0, w, h); a = .05; b = .985; }
    /* label */
    const y0 = h * a, H = h * (b - a), ym = y0 + H / 2; g.save(); g.beginPath(); g.rect(0, y0, w, H); g.clip(); g.fillStyle = s.l[1] ? grad(g, 0, y0, 0, y0 + H, [[0, s.l[0]], [.52, s.l[0]], [.74, s.l[1]], [1, dark(s.l[1], .06)]]) : s.l[0]; g.fillRect(0, y0, w, H);
    if (s.wh) { g.save(); g.translate(cx, ym); g.rotate(-.5); g.fillStyle = s.wh; g.fillRect(-w, -h * .07, w * 2, h * .06); g.fillStyle = light(s.wh, .5); g.fillRect(-w, -h * .002, w * 2, h * .018); g.restore(); }
    const D0 = Math.min(w, H), lines = (s.t || '').split('|'), tc = s.tc || '#fff', st = s.st, font = s.k ? KAI : HEI;
    if (s.dir === 'v') { const l = lines[0], n = l.length, box = H * (s.sub ? .6 : .66), px = Math.min(w * .5, box / n * 1.02), top = y0 + H * .09; if (s.plate) rr(g, cx - px * .72, top - H * .02, px * 1.44, box + H * .04, px * .18, s.plate); if (s.d) DECO[s.d](g, cx, y0 + H * .85, D0 * .3, s.dc); [...l].forEach((c, i) => txt(g, c, cx, top + box / n * (i + .5), px, tc, { f: font, w: s.k ? 'bold' : 900, st, lw: px * .2 })); if (s.sub) txt(g, s.sub, cx, y0 + H * .72, w * .15, s.sc || tc, { max: w * .82, w: 700 }); }
    else { const n = lines.length, px = Math.min(w * .42, H * .5 / n), ty = s.d ? y0 + H * (.13 + .12 * n) : ym - (s.sub ? H * .06 : 0); if (s.d) DECO[s.d](g, cx, y0 + H * (s.dy || .7), D0 * .34, s.dc); if (s.plate) rr(g, w * .08, ty - px * n * .56, w * .84, px * n * 1.12, px * .2, s.plate); lines.forEach((l, i) => txt(g, l, cx, ty + (i - (n - 1) / 2) * px * 1.02, px, tc, { max: w * .8, f: s.la ? LAT : font, w: s.k ? 'bold' : 900, st, lw: px * .2, skew: s.sk || 0 })); if (s.sub) txt(g, s.sub, cx, ty + px * (n * .5 + .42), Math.min(w * .15, H * .09), s.sc || tc, { max: w * .8, w: 700 }); }
    g.restore(); if (f === 'tub' || f === 'bowl') { g.fillStyle = f === 'bowl' ? '#f7f7f5' : light(s.l[0], .5); g.fillRect(0, 0, w, h * (f === 'bowl' ? .115 : .05)); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h * (f === 'bowl' ? .108 : .046), w, h * .012); }
  }
  /* carton: front view */
  const brik = (g, w, h, s) => { const q = Object.assign({}, s, { f: 'x' }); g.fillStyle = s.l[0]; g.fillRect(0, 0, w, h); face(g, w, h, q); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, w, h * .012); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h * .945, w, h * .055); };

  /* icon of a container: the same picture clipped by the outline, plus cylinder shading */
  function container(g, S, s) {
    const f = SHAPE(s.f), z = SIZE[s.f], k = S * (s.f === 'pet' ? .93 : s.f === 'bowl' ? .72 : .84) / Math.max(z[1], s.f === 'brik' ? .125 : z[1]), kk = s.f === 'pet' ? k : Math.min(k, S * (s.f === 'bowl' ? .84 : .74) / (s.f === 'bowl' ? z[0] * 2.1 : z[1])), w = z[0] * 2 * kk * (s.f === 'pet' ? 1.12 : 1), h = z[1] * kk; g.save(); g.translate(S / 2, S / 2); g.rotate(s.f === 'bowl' ? 0 : .13);
    const X = -w / 2, Y = -h / 2; ell(g, w * .06, h / 2 - 1, w * .56, S * .035, 'rgba(0,0,0,.28)');
    if (s.f === 'brik') { const d = w * .3, p = d * .42; poly(g, [[X + w, Y], [X + w + d, Y - p], [X + w + d, Y + h - p], [X + w, Y + h]], dark(s.l[1] || s.l[0], .28)); poly(g, [[X, Y], [X + d, Y - p], [X + w + d, Y - p], [X + w, Y]], light(s.l[0], .5)); ell(g, X + w * .72, Y - p * .5, w * .06, p * .16, '#b9c0c4'); line(g, [[X + w * .72, Y - p * .5], [X + w * .8, Y - S * .12], [X + w * 1.06, Y - S * .16]], '#f3f3f3', S * .028); line(g, [[X + w * .72, Y - p * .5], [X + w * .8, Y - S * .12], [X + w * 1.06, Y - S * .16]], 'rgba(214,60,60,.5)', S * .008); g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); brik(g, w, h, s); g.fillStyle = grad(g, 0, 0, w, h, ['rgba(255,255,255,.22)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.14)']); g.fillRect(0, 0, w, h); g.restore(); rr(g, X, Y, w, h, 1.5, null, 'rgba(20,20,24,.55)', S * .012); g.restore(); return; }
    const p = PROF[f], path = () => { g.beginPath(); p.forEach((q, i) => { const x = q[1] * w / 2, y = Y + h * (1 - q[0]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); for (let i = p.length - 1; i >= 0; i--) g.lineTo(-p[i][1] * w / 2, Y + h * (1 - p[i][0])); g.closePath(); };
    g.save(); path(); g.clip(); g.translate(X, Y); face(g, w, h, s); g.globalCompositeOperation = 'source-atop'; g.fillStyle = grad(g, 0, 0, w, 0, [[0, 'rgba(0,0,10,.42)'], [.14, 'rgba(0,0,10,.1)'], [.24, 'rgba(255,255,255,.42)'], [.34, 'rgba(255,255,255,.06)'], [.7, 'rgba(0,0,10,.04)'], [.9, 'rgba(0,0,10,.3)'], [1, 'rgba(0,0,10,.48)']]); g.fillRect(-w * .1, 0, w * 1.2, h); g.restore();
    path(); g.strokeStyle = 'rgba(18,20,26,.6)'; g.lineWidth = S * .013; g.lineJoin = 'round'; g.stroke(); if (f === 'can') { ell(g, 0, Y + h * .018, w * .43, h * .024, '#cfd4d8', 'rgba(20,20,26,.5)', S * .008); ell(g, w * .04, Y + h * .016, w * .13, h * .011, '#8d9398'); } g.restore();
  }

  const steam = (g, S) => { for (const x of [.36, .5, .64]) line(g, [[S * x, S * .27], [S * (x - .06), S * .2, S * x, S * .15], [S * (x + .06), S * .1, S * x, S * .03]], 'rgba(255,255,255,.8)', S * .026); line(g, [[S * .7, S * .27], [S * .9, S * .02]], '#c79a5a', S * .03); line(g, [[S * .75, S * .28], [S * .96, S * .07]], '#b98a4a', S * .03); };

  /* ================= definitions ================= */
  const url = (name, size) => I.icon(name, size).toDataURL('image/png');
  I.def = function (name, o) {
    const d = D[name] = Object.assign({ name, label: name, kind: 'tool', price: 0, max: 5, desc: '' }, D[name], o); if (o.icon !== undefined || !d._draw) { d._draw = o.icon || d._draw || null; }
    let u = null; Object.defineProperty(d, 'icon', { configurable: true, enumerable: true, get() { if (typeof d._draw === 'string') return d._draw; if (!u) { try { u = url(name, 128); } catch (e) { u = ''; } } return u; }, set(v) { d._draw = v; u = null; } }); return d;
  };
  I.get = n => D[n] || null;
  const cache = new Map(); I.icon = function (name, S) {
    S = S || 128; const k = name + S; let c = cache.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = D[name]; g.lineJoin = 'round';
    if (d && d.spec) { container(g, S, d.spec); if (/_hot$/.test(name)) steam(g, S); } else if (d && typeof d._draw === 'function') { g.save(); g.scale(S / 128, S / 128); d._draw(g, 128); g.restore(); } else { rr(g, S * .16, S * .16, S * .68, S * .68, S * .1, '#8a94a4', 'rgba(0,0,0,.4)', S * .015); txt(g, (d ? d.label : name).slice(0, 2), S / 2, S / 2, S * .26, '#fff', { max: S * .6 }); }
    cache.set(k, c); return c;
  };

  /* effects: hp, energy, extra. (energy, buffs and comments are looked after by BY.uses) */
  const EFF = {
    water: { hp: 5, en: .05, sip: 2 }, tea: { hp: 7, en: .12 }, milktea: { hp: 9, en: .16 }, coffee: { hp: 5, en: .38, buff: 'caf', sec: 150 }, soda: { hp: 7, en: .18, burp: true }, sport: { hp: 9, en: .16, sta: 1 }, juice: { hp: 11, en: .12 }, energy: { hp: 6, en: .5, buff: 'caf', sec: 240 }, milk: { hp: 12, en: .14 }, porridge: { hp: 26, en: .24, eat: 'slurp' },
    snack: { hp: 12, en: .1, eat: 'crunch' }, bread: { hp: 22, en: .2, eat: 'chew' }, hot: { hp: 48, en: .42, eat: 'slurp' }
  };
  /* name|label|form|body|label1,label2|cap|text|colour|dir|deco:colour|sub|effect|flags(k=kai font, b=band label with clear bottle, l=latin, w#=diagonal band, p#=plate, o#=outline, s=skew) */
  const TABLE = `
ph9|PH9.0 鹼性離子水|pet|#a5d2e0|#143f86,#2468bc|#1d8fa0|PH¦9.0|#ffffff|h|wave:#6db7ea|鹼性離子水|water|b
h2o|H2O 純水|pet|#dde6f2|#f6f6fb,#e6dfee|#d8465a|H₂O|#d23c54|h|wave:#7fb4de|純水|water|b
veg|綜合蔬果汁|pet|#df4c2a|#e5522c,#b93a1e|#f0efe9|蔬果汁|#ffffff|h|fruit:#f3b62e|綜合 100%|juice|o#8e2412
cha_green|茶裏王 日式綠茶|pet|#b9c54a|#eef0de,#8ebb3c|#58a63a|茶裏王|#1f2a18|v|leaf:#4f9e36|日式綠茶|tea|k
maicui|麥萃 麥茶|pet|#d0a75a|#eef3fa,#dfa04a|#6fa9da|麥萃|#1f3a72|v|grain:#fff1cc|無咖啡因|tea|k
cha_black|茶裏王 英式紅茶|pet|#b2342a|#f4ede2,#c62e28|#c8302a|茶裏王|#7a1814|v|leaf:#ffd9b8|英式紅茶|tea|k
mai_milk_b|麥香奶茶（大瓶）|pet|#b88a58|#e2c08a,#477f8c|#efe5cf|麥香|#4a2a12|v|grain:#f3dfa8|奶茶|milktea|k
mai_black_b|麥香紅茶（大瓶）|pet|#87281a|#e7cf9a,#b83522|#c03024|麥香|#4a1c10|v|grain:#f4d58c|紅茶|tea|k
pepsi|百事可樂|pet|#1c1414|#153f98,#0d2a68|#1a3f98|百事|#ffffff|h|globe:#fff|可樂|soda|
cha_oolong|茶裏王 台灣烏龍|pet|#dcae3c|#f3eedb,#e2b434|#e8ba22|茶裏王|#5a4208|v|leaf:#8a9a2a|台灣烏龍|tea|k
pocari|寶礦力水得|pet|#e2eaf0|#1c56a8,#123f86|#f3f5f7|寶礦力|#ffffff|h|wave:#ffffff|水得|sport|b
herb|青草茶|pet|#a3a572|#eef0da,#8db25e|#d2d2b2|青草茶|#1d2a16|v|leaf:#2f7a34||tea|k
mai_milk|麥香奶茶|brik||#f2bb30,#e2801e||麥香|#3a2208|h|ribbon:#b24a22|奶茶|milktea|kp#f7e7a8
mai_black|麥香紅茶|brik||#c7291f,#f1c234||麥香|#3a1408|h|ribbon:#8e1a14|紅茶|tea|kp#f7e7a8
mai_green|麥香綠茶|brik||#7dbb3c,#d9e06a||麥香|#1f3a10|h|ribbon:#3f7a26|綠茶|tea|kp#f3f0b8
kaihsi|開喜烏龍茶|brik||#e6ae2e,#dba022||開喜烏龍|#5a2208|v||烏龍茶|tea|k
apple|蘋果汁|brik||#4f9f3b,#2f7d30||蘋果汁|#ffffff|h|fruit:#d3202c|果汁飲料|juice|o#9c1420
honeybean|蜜豆奶|brik||#f0923a,#e8742a||蜜豆奶|#ffffff|h|bean:#fbe2a6|雞蛋口味|milk|o#a8480e
coffee_sq|咖啡廣場|brik||#f2b632,#6a3a1c||咖啡廣場|#4a2410|h|bean:#d99a50|奶香特調|coffee|
salt_sarsi|海鹽沙士|can||#b3202a,#5a1218||海鹽|#ffffff|h|wave:#8fd0ea|沙士|soda|wefd9a0
mansi|曼仕德咖啡|slim||#1d1d20,#2c2c31||曼仕德|#f0f0ee|h|bean:#8a6a48|MASTER|coffee|
vita_grape|微舒打 葡萄|can||#f3f4ee,#e6ecd8||微舒打|#1c1c1c|h|fruit:#b0567e|葡萄|soda|k
twist|Twist Water 環保水|pet|#e2ecee|#5bb46e,#3c9a58|#46a562|twist|#ffffff|h|leaf:#d8f0c8|water|water|bl
ice_peach|冰鎮水蜜桃|pet|#f2b7a6|#f6c3b4,#ee8f8a|#eceeee|冰鎮|#ffffff|h|fruit:#f08a86|水蜜桃|juice|o#2f7ac0
ice_lychee|冰鎮荔枝|pet|#e27abf|#e888c8,#c24aa0|#f2eef2|冰鎮|#ffffff|h|fruit:#f6d9ea|荔枝|juice|o#4a4ab0
herb_can|百草茶|can||#e6efdc,#4f8a4e||百草茶|#c02a30|v|leaf:#2f7a34||tea|k
fourseason|四季春茶|pet|#cbd04a|#f1efb4,#5b9c3c|#e4d234|四季春|#1f2a16|v|leaf:#e8f0a0|青茶|tea|k
oi_ocha|お～いお茶|pet|#5fbe3a|#66c43e,#3f9e2a|#eceee8|お茶|#1a2a10|v|leaf:#d8f0a0|綠茶|tea|k
honey_oolong|蜜香烏龍茶|pet|#b98f52|#d6b574,#8a5f2c|#e8e2d2|蜜香烏龍|#5a2410|v|sun:#c0392b||tea|kp#f0dcae
ice_black|冰釀紅茶|pet|#a5201e|#b5241f,#7a1412|#a81c24||#f3d58a|h|seal:#f0cf7e|冰釀紅茶|tea|
ice_green|冰鎮綠茶|pet|#a8d890|#c2e6a8,#6fb858|#eef2ea|冰鎮|#ffffff|h|leaf:#3f8e36|綠茶|tea|o#2f7ac0
tiger|老虎牙子 Light|pet|#2378c2|#2b83cf,#155a9c|#ee6a26|老虎牙子|#ffffff|v|bolt:#ffd23c|Light|energy|
wien|韋恩咖啡|short||#1d211c,#3c5a24||韋恩|#f0f0e8|h|bean:#a8b84a|咖啡|coffee|
lipton_milk|立頓原味奶茶|brik||#f7cf2e,#f2e2c0||立頓|#c81c24|h|cup:#c98a52|原味奶茶|milktea|
ice_milk|冰鎮奶茶|brik||#f5b6c4,#e8809c||冰鎮|#ffffff|h|cup:#d8a070|奶茶|milktea|o#2f7ac0
crush_noodle|捏碎麵|tub||#f2a8c4,#26222a||捏碎麵|#ffffff|h|noodles:#f3c66a|香辣|snack|o#c0246a
energy|能量飲 Energy|slim||#d9dcdf,#e8642a||Energy|#1d1d20|h|bolt:#ffd23c|能量補給|energy|l
cola_snack|可樂果|tub||#f0913c,#d8641e||可樂果|#ffffff|h|noodles:#f8d890|古早味|snack|o#5a2408
coke|可口可樂|can||#cf1622,#a80f18||可口|#ffffff|h|wave:#ffffff|可樂|soda|ks
sarsi_salt|加鹽沙士|can||#4a1216,#7a1a1e||加鹽沙士|#f6e7c0|v|bubbles:#f0c070||soda|
brown|伯朗咖啡|short||#e3bb74,#b9843c||伯朗|#4a2410|h|bear:#7a4a22|咖啡|coffee|
eight|八寶粥|can||#e08c26,#c86a18||八寶粥|#fff4d0|h|bowl:#a0482a|開罐即食|porridge|o#8a3208
original|原味乳飲|short||#dff0f4,#58b4d8||原味|#1f6eb0|h|wave:#ffffff|Original|milk|
pepsi_can|百事可樂（罐）|can||#1450b4,#0d2f78||百事|#ffffff|h|globe:#fff|可樂|soda|
jianlao|健酪 Fresh|can||#f7fafc,#2f8ed2||健酪|#1a62ac|h|wave:#59b0e6|Fresh|milk|
soda_red|紅白氣泡飲|slim||#b51c2e,#f3f3f1||氣泡飲|#ffffff|v|bubbles:#d88a94||soda|
choco_milk|巧克力牛奶|short||#3c3f2c,#26281c||巧克力|#e9d48a|h|cup:#6a4024|牛奶|milk|
soymilk|豆奶|can||#f9ddd2,#f0a27e||豆奶|#c23a2a|h|bean:#f3d08c|非基改黃豆|milk|
tianlin|天霖純水|pet|#dbe9f2|#2f80c4,#6ab84a|#e9f1f6|天霖|#ffffff|h|wave:#e0f4d0|純水|water|b
teaflower|黑松茶花|pet|#a8792e|#f3f5e8,#4f9a44|#e8e6dc|黑松茶花|#1f4a22|v|sun:#e8c64a||tea|k
fin|FIN 補給飲料|pet|#2f78c4|#2a72c4,#1a4f94|#1d4a98|FIN|#ffffff|h|dolphin:#dff0fa|補給飲料|sport|l
chaxunwei|茶尋味|pet|#9ea64c|#f3f4e2,#7da63c|#e8e8dc|茶尋味|#2a3a1c|v|leaf:#c8dc6a|新日式綠茶|tea|k
lipton_eng|立頓英式奶茶|pet|#c98a4a|#f6f1e2,#d85a22|#c58a4a|立頓|#c81c24|h|cup:#c98a52|英式奶茶|milktea|
sarsi|黑松沙士|pet|#3a0f10|#7c181d,#4a0f13|#d9dadb|黑松|#ffffff|h|sun:#f2c23a|沙士|soda|sw
lipton_green|立頓翠香奶綠|pet|#b9b46a|#f4f3dc,#4f9a38|#c5a24a|立頓|#c81c24|h|cup:#b8b86a|翠香奶綠|milktea|
sparkling|綠瓶氣泡水|pet|#2f8f84|#c8e6ea,#2f7fa0|#1f6e64|氣泡水|#1f5a70|h|bubbles:#ffffff|無糖|water|b
cc_lemon|C&C 檸檬氣泡|can||#f7f6ea,#f2c62a||C&C|#2f7a3a|h|fruit:#f6d230|檸檬|soda|l
calpis|可爾必思|slim||#eef4fa,#3f7fcc||可爾必思|#2452a8|v|bubbles:#ffffff|水語|milk|
wien_extra|韋恩咖啡 特濃|short||#17181b,#2c2a2c||韋恩|#eceae4|h|bean:#7a5a3a|特濃 EXTRA|coffee|
milk_peanut|牛奶花生|can||#f3f3ef,#27304e||牛奶|#27304e|h|bean:#e8d0a0|花生|porridge|
cc_apple|C&C 蘋果氣泡|can||#f7f6f2,#d2262e||C&C|#c81c24|h|fruit:#d3202c|蘋果|soda|l
lipton_choco|立頓巧克力奶茶|brik||#6a4028,#c79a62||立頓|#ffd640|h|cup:#5a3018|巧克力奶茶|milktea|
lipton_berry|立頓草莓奶茶|brik||#ee86a6,#f7e2dc||立頓|#c81c24|h|cup:#f0a8b8|草莓奶茶|milktea|
fin_b|FIN 補給飲料（鋁箔包）|brik||#2f86d2,#1b579e||FIN|#ffffff|h|dolphin:#e2f2fb|補給飲料|sport|l
applec|蘋果C|brik||#f4f4f2,#d8323a||蘋果C|#1f4aa0|h|fruit:#d3202c|果汁飲料|juice|
peachc|蜜桃C|brik||#f4f4f2,#ee9a9a||蜜桃C|#1f4aa0|h|fruit:#f0848a|果汁飲料|juice|
grapec|葡萄C|brik||#f4f4f2,#7a4a9c||葡萄C|#1f4aa0|h|fruit:#5a2f86|果汁飲料|juice|
barley|大麥紅茶|brik||#f0a02c,#c85a18||大麥|#5a1c08|h|grain:#ffe2a0|紅茶|tea|k
sport|運動飲料|pet|#e9eff2|#1f4f9e,#2f6cc2|#eef0f2|運動|#ffffff|h|bolt:#ffd23c|飲料|sport|b
ice_orange|冰鎮柳橙|pet|#f0a23c|#f6b85c,#e87f22|#f2f0ea|冰鎮|#ffffff|h|fruit:#f08c1e|柳橙|juice|o#2f7ac0
lychee|荔枝汁|can||#f7dfe6,#d8606e||荔枝汁|#b01c38|h|fruit:#e05a6a|果肉添加|juice|
ice_orange_b|冰鎮柳橙（鋁箔包）|brik||#f7b24a,#ee7f1e||冰鎮|#ffffff|h|fruit:#f08c1e|柳橙|juice|o#2f7ac0
coffee36|黑咖啡|short||#20222c,#2f3242||黑咖啡|#eceae4|h|bean:#8a6a48|無糖|coffee|
suxian|速纖飲|brik||#f5f7fa,#bcd8ee||速纖|#2a4aa0|h|bubbles:#e08ab8|膳食纖維|juice|
wild|能量飲（黑黃罐）|can||#1c1f1c,#e2c22a||野力|#f6d428|h|bolt:#58b04a|能量飲|energy|
coconut|椰子水|can||#8fc08a,#a49ac8||椰子水|#ffffff|h|fruit:#7aa84a|果肉添加|juice|o#2f6a3a
wintermelon|冬瓜茶|can||#c9dc58,#ec9a3c||冬瓜茶|#2f5a18|v|leaf:#3f8a34||tea|k
`;
  const flag = (f, s) => { let m; if (/k/.test(f)) s.k = 1; if (/b(?!#|[0-9a-f]{2})/.test(f.replace(/[opw]#?[0-9a-f]{6}/g, ''))) s.band = 1; const q = f.replace(/[opw]#?[0-9a-f]{6}/g, ''); if (/l/.test(q)) s.la = 1; if (/s/.test(q)) s.sk = -.22; if (/w/.test(q)) s.wh = '#f2e8d0'; if ((m = /o(#[0-9a-f]{6})/.exec(f))) s.st = m[1]; if ((m = /p(#[0-9a-f]{6})/.exec(f))) s.plate = m[1]; if ((m = /w#?([0-9a-f]{6})/.exec(f))) s.wh = '#' + m[1]; return s; };
  for (const r of TABLE.trim().split('\n')) {
    const [id, label, f, body, l, cap, t, tc, dir, dd, sub, eff, fl] = r.split('|'), dc = (dd || '').split(':'), s = flag(fl || '', { f, body: body || '#ffffff', l: l.split(','), cap: cap || '#ffffff', t: t.replace(/¦/g, '|'), tc, dir, d: dc[0] || null, dc: dc[1], sub });
    const E = EFF[eff], food = !!E.eat; I.def(id, { label, kind: food ? 'food' : 'drink', price: 20, max: 6, spec: s, eff: E, group: eff, empty: food ? (f === 'can' ? 'e_can' : 'e_bag') : f === 'pet' ? 'e_pet' : f === 'brik' ? 'e_brik' : 'e_can', desc: { water: '單純的水。水星球上最便宜的朋友。', tea: '涼涼的，解渴。', milktea: '甜甜的，心情會變好。', coffee: '提神：跑得久一點，睡意先放一邊。', soda: '冰冰的氣泡，喝完可能會打嗝。', sport: '補充水分和體力。', juice: '酸酸甜甜，補一點血。', energy: '精神大好，跑步不太會累。', milk: '溫和補血。', porridge: '墊肚子的甜點，補血不少。', snack: '喀滋喀滋，全走廊都聽得到。' }[eff] || '' });
  }
  /* one line each for the products of the machines (shown on the card of the close-up) */
  const SAY = {
    ph9: '鹼性的。喝了不會變強，但會覺得自己很養生。', h2o: '純到沒有朋友的純水。', veg: '一瓶當作今天吃過青菜了。', cha_green: '回甘，像學長的人生建議。', maicui: '沒有咖啡因，半夜喝也睡得著。', cha_black: '期中考前的老朋友。', mai_milk_b: '甜甜的，大瓶的，罪惡的。', mai_black_b: '麥香紅茶，國小合作社的味道，加大版。',
    pepsi: '搖過再開，請對準室友。', cha_oolong: '喝起來像在跟長輩泡茶。', pocari: '流汗、熬夜、失戀都適用。', herb: '阿嬤說可以退火。', mai_milk: '十塊錢的幸福，現在還買得到。', mai_black: '最純的，最對味。十塊錢。', mai_green: '麥香家族裡最安靜的那個。', kaihsi: '開喜就好。', apple: '吸到最後會發出很大的聲音。',
    honeybean: '早餐店冰箱的鎮店之寶。', coffee_sq: '說是咖啡，其實是糖。精神會好。', salt_sarsi: '喉嚨痛的時候，大家都說要加鹽。', mansi: '一罐下去，報告寫得完。', vita_grape: '葡萄口味的氣泡，牙齒會涼。', twist: '喝完可以扭扁它，很紓壓。', ice_peach: '水蜜桃是假的，涼是真的。', ice_lychee: '荔枝口味，夏天限定的心情。',
    herb_can: '苦過之後會回甘，跟大一一樣。', fourseason: '手搖飲店關門之後的替代品。', oi_ocha: '日文的茶，價錢也是日本的。', honey_oolong: '有蜜香，沒有蜜。', ice_black: '復古包裝，喝起來很有學問。', ice_green: '冰冰的綠茶，剛運動完最剛好。', tiger: '老虎也會想喝。跑步像有人在追。', wien: '一口喝完，眼睛張開。', lipton_milk: '奶茶界的安全牌。',
    ice_milk: '粉紅包裝，讓人放下戒心。', crush_noodle: '捏碎、撒粉、上下搖。整條走廊都知道。', energy: '包裝上寫能量，喝了真的有能量。', cola_snack: '一圈一圈，先套在手指上再吃。', coke: '打開的聲音，就是下課的聲音。', sarsi_salt: '已經幫你加好鹽了，真貼心。', brown: '那隻熊看起來比你還有精神。', eight: '附一支小湯匙。請溫柔待它。',
    original: '原味，沒有別的意思。', pepsi_can: '罐裝比較冰，不要問為什麼。', jianlao: '酸酸的，腸子會謝謝你。', soda_red: '顏色很喜慶，泡泡很多。', choco_milk: '苦日子裡的一點甜。', soymilk: '黃豆的，溫和。早上喝最好。', tianlin: '十塊錢的水，運動完最划算。', teaflower: '有茶也有花，很有氣質。', fin: '那隻海豚正在為你加油。',
    chaxunwei: '尋找茶的味道，找到算你的。', lipton_eng: '英國人沒喝過的英式奶茶。', sarsi: '沙士要冰，人生要慢。', lipton_green: '茉莉香，奶也香。', sparkling: '會冒泡的水。有錢人的感覺。', cc_lemon: '酸到眼睛會瞇起來。', calpis: '初戀的味道，廣告是這樣說的。', wien_extra: '特濃。喝完連作業都怕你。', milk_peanut: '花生煮到化開，宵夜首選。',
    cc_apple: '蘋果加氣泡，乾杯用。', lipton_choco: '把巧克力跟奶茶放在一起的天才。', lipton_berry: '粉紅色的，心情會變好。', fin_b: '軟的那一種，掉地上不會痛。', applec: '維他命 C，感冒那天會想到它。', peachc: '桃子的，插吸管要小心噴。', grapec: '舌頭會變紫色。', barley: '大麥紅茶，十塊錢的踏實。', sport: '打球中場休息，一口氣乾掉。',
    ice_orange: '柳橙味很足，柳橙很少。', lychee: '裡面真的有果肉。', ice_orange_b: '便當的好朋友。', coffee36: '黑、苦、有效。', suxian: '喝了會想去廁所。這是功能。', wild: '廣告很吵的那一罐。有效。', coconut: '底下那幾塊椰果最好吃。', wintermelon: '祖傳的甜。'
  }; for (const k in SAY) if (D[k]) D[k].desc = SAY[k];
  /* cup noodles: need hot water (dispenser), then three minutes */
  const BOWL = [['aq_noodle', '阿Q桶麵', '#f4f6f8,#4d9ad6', '阿Q', '#1f4a8c', '紅椒牛肉'], ['manhan', '滿漢桶麵', '#f1f1ee,#2c2c2e', '滿漢', '#1d1d1f', '蔥燒牛肉'], ['yidu', '好湯桶麵', '#f7e3ea,#8a8c90', '好湯', '#7a2440', '鮮蝦魚板'], ['weili', '炸醬桶麵', '#2f96d8,#f3f7fa', '炸醬', '#ffffff', '有湯有麵']];
  for (const [id, label, l, t, tc, sub] of BOWL) { I.def(id, { label, kind: 'food', price: 35, max: 4, spec: { f: 'bowl', body: '#fff', l: l.split(','), t, tc, dir: 'h', sub, sc: tc }, needsHot: true, desc: '要先到飲水機按紅色鍵加熱水，再等三分鐘。', use: () => { say('要先到飲水機加熱水，等三分鐘才能吃。'); return false; } }); I.def(id + '_hot', { label: label + '（泡好了）', kind: 'food', max: 2, spec: { f: 'bowl', body: '#fff', l: l.split(','), t, tc, dir: 'h', sub: '熱騰騰', sc: tc }, eff: EFF.hot, empty: 'e_bowl', desc: '熱騰騰，補血最多。走廊會飄出香味。' }); }

  /* ---- hand drawn things (128 x 128) ---- */
  const OUT = 'rgba(18,20,26,.62)', sh = (g, w) => ell(g, 64, 112, w || 40, 6, 'rgba(0,0,0,.26)');
  const bun = (top, extra) => (g) => { sh(g, 42); rr(g, 14, 34, 100, 66, 16, 'rgba(235,242,248,.92)', OUT, 1.6); ell(g, 64, 68, 40, 24, grad(g, 0, 40, 0, 96, [light(top, .3), top, dark(top, .3)]), dark(top, .5), 1.5); extra(g); g.fillStyle = 'rgba(255,255,255,.5)'; poly(g, [[22, 38], [44, 38], [30, 94], [20, 92]], 'rgba(255,255,255,.45)'); for (const x of [14, 108]) for (let y = 38; y < 98; y += 7) line(g, [[x, y], [x + 6, y + 3]], 'rgba(120,130,140,.7)', 1.2); };
  const food = (id, label, price, icon, eff, desc, o) => I.def(id, Object.assign({ label, kind: 'food', price, max: 5, icon, eff: EFF[eff], empty: 'e_bag', desc }, o));
  food('bread_luosong', '海鹽羅宋', 35, bun('#c9853a', g => { for (let i = -2; i < 3; i++) line(g, [[64 + i * 14 - 5, 54], [64 + i * 14 + 5, 82]], '#f3dcae', 4); for (let i = 0; i < 14; i++) ell(g, 34 + (i * 37 % 60), 54 + (i * 23 % 28), 1.5, 1.5, '#fff'); }), 'bread', '外酥內軟，奶油跟海鹽。販賣機的王牌。', { form: 'bread', tint: '#c9853a' });
  food('bread_scallion', '青蔥乳酪', 32, bun('#d99a48', g => { for (let i = 0; i < 26; i++) { const x = 32 + (i * 41 % 64), y = 52 + (i * 29 % 32); g.fillStyle = i % 3 ? '#4f9a3a' : '#8cc860'; g.fillRect(x, y, 5, 2.6); } line(g, [[36, 62], [64, 70, 94, 60]], '#f6e3a0', 4); }), 'bread', '台灣麵包的靈魂：蔥。', { form: 'bread', tint: '#d99a48' });
  food('bread_custard', '卡士達麵包', 28, bun('#e0a24c', g => { g.beginPath(); for (let a = 0; a < 15; a += .3) g.lineTo(64 + Math.cos(a) * a * 1.7, 67 + Math.sin(a) * a * 1.05); g.strokeStyle = '#fbe39a'; g.lineWidth = 4; g.stroke(); }), 'bread', '咬下去小心爆漿。', { form: 'bread', tint: '#e0a24c' });
  food('bread_redbean', '紅豆麵包', 25, bun('#b96a2c', g => { ell(g, 64, 62, 9, 5, '#4a1a14'); for (let i = 0; i < 9; i++) ell(g, 58 + (i * 17 % 13), 59 + (i * 7 % 7), 1.2, 1.2, '#f6e8c8'); }), 'bread', '阿嬤也喜歡的那一種。', { form: 'bread', tint: '#b96a2c' });
  food('bread_floss', '肉鬆麵包', 32, bun('#c98e44', g => { for (let i = 0; i < 60; i++) { const a = i * 2.4, r = (i % 9) / 9; line(g, [[64 + Math.cos(a) * 34 * r, 66 + Math.sin(a) * 18 * r], [64 + Math.cos(a) * 34 * r + 5, 64 + Math.sin(a) * 18 * r]], i % 2 ? '#8a4a1c' : '#d8924a', 2); } }), 'bread', '肉鬆會掉滿床，請站著吃。', { form: 'bread', tint: '#b87a3a' });
  const bagIcon = (c1, c2, t, sub, art) => g => { sh(g, 36); poly(g, [[28, 22], [100, 22], [96, 34], [102, 106], [26, 106], [32, 34]], grad(g, 0, 20, 0, 108, [light(c1, .15), c1, c2]), OUT, 2); for (const y of [22, 100]) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(28, y, 72, 5); for (let x = 30; x < 100; x += 4) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, y, 1.6, 5); } } art(g); txt(g, t, 64, 50, 22, '#fff', { max: 62, st: dark(c2, .45), lw: 5 }); if (sub) txt(g, sub, 64, 69, 10, '#fff', { max: 60 }); poly(g, [[36, 36], [48, 34], [42, 98], [34, 98]], 'rgba(255,255,255,.28)'); };
  food('sci_noodle', '科學麵', 10, bagIcon('#e8b32a', '#c8501e', '科學麵', '捏碎、撒粉、搖一搖', g => DECO.noodles(g, 64, 87, 26, '#f8e0a0')), 'snack', '捏碎、撒粉、搖一搖。童年的聲音。', { form: 'bag', tint: '#e0a02a', group: 'snack' });
  food('shrimp_chips', '蝦味條', 20, bagIcon('#e25a4a', '#b8281e', '蝦味條', '酥脆', g => { for (let i = 0; i < 6; i++) line(g, [[44 + i * 7, 96], [50 + i * 7, 78]], '#f8cf96', 5); }), 'snack', '一口接一口，停不下來。', { form: 'bag', tint: '#d84a3a', group: 'snack' });
  food('choco_bar', '巧克力棒', 15, g => { sh(g, 38); g.save(); g.translate(64, 66); g.rotate(-.4); rr(g, -44, -14, 88, 28, 4, grad(g, 0, -14, 0, 14, ['#8a4a26', '#5a2c14']), OUT, 2); rr(g, -44, -14, 56, 28, 4, grad(g, 0, -14, 0, 14, ['#d83a3a', '#9c1a22'])); txt(g, '巧克力', -17, 1, 15, '#ffe9a8', { max: 46 }); for (let x = 20; x < 42; x += 8) line(g, [[x, -11], [x, 11]], 'rgba(0,0,0,.3)', 1.5); g.restore(); }, 'snack', '甜，而且不會掉屑。', { group: 'snack' });
  food('tea_egg', '茶葉蛋', 10, g => { sh(g, 30); g.beginPath(); g.ellipse(64, 68, 30, 38, 0, 0, 6.2832); g.fillStyle = grad(g, 34, 30, 94, 106, ['#d9a870', '#a86e38', '#6e421c']); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); for (const p of [[[44, 50], [58, 58], [54, 74]], [[58, 58], [76, 54], [88, 66]], [[54, 74], [70, 84], [84, 80]], [[70, 84], [66, 100]], [[76, 54], [72, 38]]]) line(g, p, '#4a2a10', 1.6); ell(g, 52, 50, 7, 10, 'rgba(255,255,255,.35)'); }, 'bread', '全台共通語言。', { empty: null });

  /* empties and rubbish */
  const trash = (id, label, icon, desc) => I.def(id, { label, kind: 'trash', max: 12, price: 1, icon, desc: desc || '拿去回收桶，一個一塊錢。' });
  trash('e_can', '空鐵鋁罐', g => { sh(g, 28); g.save(); g.translate(64, 66); g.rotate(-.3); poly(g, [[-22, -36], [22, -34], [19, -14], [24, 2], [17, 20], [22, 38], [-20, 38], [-24, 18], [-16, 2], [-24, -16]], grad(g, -24, 0, 24, 0, ['#8c9197', '#e8ebee', '#a2a7ac', '#d6dadd', '#7c8187']), OUT, 2); line(g, [[-18, 2], [18, 4]], 'rgba(0,0,0,.25)', 2); line(g, [[-20, -14], [16, -12]], 'rgba(0,0,0,.2)', 2); ell(g, 0, -35, 22, 5, '#c8cdd2', OUT, 1.4); ell(g, 3, -35, 7, 2.4, '#2a2c30'); g.restore(); });
  trash('e_pet', '空寶特瓶', g => { sh(g, 26); g.save(); g.translate(64, 64); g.rotate(.25); g.beginPath(); PROF.pet.forEach((q, i) => { const x = q[1] * 20, y = 50 - q[0] * 100; i ? g.lineTo(x, y) : g.moveTo(x, y); }); for (let i = PROF.pet.length - 1; i >= 0; i--) g.lineTo(-PROF.pet[i][1] * 20, 50 - PROF.pet[i][0] * 100); g.closePath(); g.fillStyle = 'rgba(206,228,238,.75)'; g.fill(); g.strokeStyle = 'rgba(40,70,90,.7)'; g.lineWidth = 2; g.stroke(); line(g, [[-12, 34], [-12, -14]], 'rgba(255,255,255,.9)', 4); for (const y of [40, 28, 14]) line(g, [[-17, y], [17, y]], 'rgba(60,100,120,.35)', 1.6); rr(g, -9.5, -50, 19, 9, 2, '#3f9c58', OUT, 1.4); g.restore(); });
  trash('e_brik', '空鋁箔包', g => { sh(g, 28); poly(g, [[40, 36], [82, 32], [88, 100], [36, 104]], '#d8dade', OUT, 2); poly(g, [[82, 32], [98, 38], [100, 94], [88, 100]], '#a9adb4', OUT, 1.6); poly(g, [[43, 44], [80, 41], [82, 72], [41, 75]], '#e2802a'); line(g, [[50, 60], [74, 90]], 'rgba(0,0,0,.18)', 2); line(g, [[74, 34], [80, 14], [94, 10]], '#f3f3f3', 4); });
  trash('e_bowl', '空泡麵碗', g => { sh(g, 36); poly(g, [[26, 46], [102, 46], [90, 104], [38, 104]], grad(g, 26, 0, 102, 0, ['#d5d8da', '#fff', '#c9ccce']), OUT, 2); ell(g, 64, 46, 38, 10, '#e7e9ea', OUT, 2); ell(g, 64, 47, 32, 7, '#8a4a22'); poly(g, [[34, 62], [94, 62], [91, 80], [37, 80]], '#c62a2a'); line(g, [[74, 46], [98, 14]], '#c79a5a', 4); line(g, [[80, 48], [106, 20]], '#c79a5a', 4); }, '沖一沖再回收。');
  trash('e_bag', '空包裝袋', g => { sh(g, 34); poly(g, [[34, 50], [52, 40], [70, 48], [92, 38], [98, 64], [90, 98], [62, 92], [40, 102], [28, 78]], grad(g, 28, 38, 98, 102, ['#eab34a', '#c8641e']), OUT, 2); line(g, [[44, 52], [56, 74], [48, 92]], 'rgba(255,255,255,.5)', 2.4); line(g, [[72, 52], [66, 74], [80, 90]], 'rgba(0,0,0,.22)', 2.4); }, '一般垃圾。拿去丟，心情會比較好。');

  /* ---- things of the household ---- */
  const tool = (id, label, price, max, icon, desc, o) => I.def(id, Object.assign({ label, kind: 'tool', price, max, icon, desc }, o));
  tool('key217', '217 寢室鑰匙', 0, 1, g => { sh(g, 30); g.save(); g.translate(56, 60); g.rotate(-.7); ell(g, 0, -20, 19, 19, null, '#8a6a1c', 12); ell(g, 0, -20, 19, 19, null, '#e2b948', 8); rr(g, -5, -4, 10, 56, 2, '#e2b948', '#8a6a1c', 2); for (const y of [30, 42]) rr(g, 4, y, 13, 6, 1, '#e2b948', '#8a6a1c', 1.6); g.restore(); g.save(); g.translate(86, 78); g.rotate(.3); rr(g, -20, -14, 40, 28, 5, '#2f6fb4', OUT, 2); txt(g, '217', 0, 1, 18, '#fff', { f: LAT }); g.restore(); }, '你的房門鑰匙。掉了要賠一百。', { kind: 'key' });
  tool('card', '宿舍感應卡', 0, 1, g => { sh(g, 40); g.save(); g.translate(64, 64); g.rotate(-.14); rr(g, -46, -29, 92, 58, 7, grad(g, -46, -29, 46, 29, ['#f4f7fa', '#d5e2ec']), OUT, 2); g.fillStyle = '#2b6cb0'; g.fillRect(-46, -20, 92, 15); txt(g, '碧苑 住宿證', 0, -12, 11, '#fff', { max: 80 }); rr(g, -38, 1, 22, 22, 3, '#c9d3dc'); ell(g, -27, 8, 5, 5, '#8896a4'); g.beginPath(); g.arc(-27, 22, 9, 3.4, 6.0); g.fillStyle = '#8896a4'; g.fill(); for (let i = 0; i < 3; i++) rr(g, -10, 3 + i * 7, 38 - i * 8, 3.4, 1.5, '#9fb0bf'); for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(30, 12, i * 4, -.8, .8); g.strokeStyle = '#2b6cb0'; g.lineWidth = 2; g.stroke(); } g.restore(); }, '進大門：先按感應鈕，再刷卡。', { kind: 'key' });
  tool('towel', '毛巾', 60, 1, g => { sh(g, 40); for (let i = 2; i >= 0; i--) rr(g, 22 + i * 2, 50 + i * 15, 84 - i * 4, 18, 8, ['#f3f6f8', '#7fb6dc', '#5a9ccc'][i], OUT, 1.8); line(g, [[28, 59], [100, 59]], '#3f7fb4', 2); }, '洗完澡擦乾用，不然一路滴水。');
  tool('shampoo', '洗髮精', 89, 10, g => { sh(g, 24); rr(g, 42, 44, 44, 64, 9, grad(g, 42, 0, 86, 0, ['#2f8f7a', '#7fd6bc', '#2a7f6c']), OUT, 2); rr(g, 54, 34, 20, 11, 2, '#f0f2f2', OUT, 1.6); rr(g, 60, 20, 8, 15, 2, '#e6e9ea', OUT, 1.4); rr(g, 44, 14, 30, 9, 4, '#f6f8f8', OUT, 1.6); rr(g, 47, 58, 34, 30, 4, 'rgba(255,255,255,.88)'); txt(g, '清爽', 64, 68, 13, '#1f6f5c'); txt(g, '洗髮精', 64, 81, 9, '#1f6f5c'); }, '一瓶可以用十次。', { uses: true });
  tool('detergent', '洗衣精', 79, 8, g => { sh(g, 30); poly(g, [[36, 40], [70, 40], [92, 58], [92, 106], [36, 106]], grad(g, 36, 0, 92, 0, ['#2a62c0', '#5a96ec', '#2450a0']), OUT, 2); g.globalCompositeOperation = 'destination-out'; rr(g, 72, 62, 11, 26, 5, '#000'); g.globalCompositeOperation = 'source-over'; rr(g, 72, 62, 11, 26, 5, null, OUT, 1.6); rr(g, 42, 24, 22, 17, 3, '#f0c530', OUT, 2); rr(g, 40, 60, 28, 32, 3, '#fff'); txt(g, '洗衣', 54, 70, 11, '#2450a0'); txt(g, '精', 54, 83, 12, '#d83a3a'); }, '洗得比較香，別人會發現。', { uses: true });
  tool('basket', '洗衣籃', 99, 1, g => { sh(g, 42); poly(g, [[20, 46], [108, 46], [98, 106], [30, 106]], grad(g, 20, 0, 108, 0, ['#3d8fca', '#74bdea', '#3480b8']), OUT, 2); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) rr(g, 33 + i * 11 + r * .6, 58 + r * 15, 6.5, 10, 2, '#1f5f92'); rr(g, 16, 40, 96, 10, 4, '#5aaee2', OUT, 2); ell(g, 44, 38, 16, 9, '#e8e4da'); ell(g, 70, 36, 20, 11, '#8a9ab8'); ell(g, 90, 39, 13, 7, '#d88a8a'); }, '搬衣服用。', {});
  tool('tissue', '衛生紙', 12, 6, g => { sh(g, 34); rr(g, 24, 56, 80, 46, 6, grad(g, 0, 56, 0, 102, ['#8fc7e8', '#5a9fce']), OUT, 2); ell(g, 64, 60, 22, 6, '#2f6f9c'); poly(g, [[48, 60], [44, 34], [58, 42], [66, 24], [76, 40], [88, 32], [82, 60]], '#fbfcfd', OUT, 1.8); txt(g, '衛生紙', 64, 82, 15, '#fff'); }, '關鍵時刻的英雄。', { uses: true });
  tool('toothbrush', '盥洗組', 45, 1, g => { sh(g, 30); rr(g, 42, 48, 44, 58, 6, grad(g, 42, 0, 86, 0, ['#8fd0d8', '#e6fafc', '#7fc0ca']), OUT, 2); g.save(); g.translate(56, 40); g.rotate(-.2); rr(g, -4, -26, 8, 64, 3, '#e2564a', OUT, 1.4); rr(g, 2, -26, 8, 15, 2, '#fff', OUT, 1.2); g.restore(); g.save(); g.translate(76, 40); g.rotate(.25); rr(g, -7, -22, 14, 48, 4, '#f4f6f8', OUT, 1.6); g.fillStyle = '#3f9ad6'; g.fillRect(-7, -8, 14, 9); rr(g, -4, -28, 8, 7, 2, '#3f9ad6', OUT, 1.2); g.restore(); }, '牙刷、牙膏、漱口杯。早晚各一次。', { uses: true });
  tool('umbrella', '摺疊傘', 120, 1, g => { sh(g, 28); g.beginPath(); g.arc(64, 62, 42, Math.PI, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo(106 - i * 21 - 10.5, 52, 106 - (i + 1) * 21, 62); g.fillStyle = '#2f5fa8'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); for (const x of [43, 64, 85]) line(g, [[64, 20], [x, 60]], 'rgba(255,255,255,.4)', 1.6); line(g, [[64, 60], [64, 98], [64, 108, 76, 106]], '#5a4632', 4.5); }, '下雨時走外面不會變成落湯雞。');
  tool('bike_lamp', '腳踏車燈', 150, 1, g => { sh(g, 32); g.save(); g.translate(60, 62); g.rotate(-.2); rr(g, -34, -16, 48, 34, 9, grad(g, 0, -16, 0, 18, ['#4a4e54', '#1f2226']), OUT, 2); rr(g, 12, -20, 14, 42, 5, '#c9ced4', OUT, 2); poly(g, [[26, -18], [58, -34], [58, 36], [26, 20]], 'rgba(255,236,150,.55)'); ell(g, 25, 1, 5, 18, '#fff6cc'); rr(g, -18, 18, 14, 14, 3, '#2a2d31', OUT, 1.6); ell(g, -20, -4, 5, 5, '#e23c3c'); g.restore(); }, '晚上騎車看得見，也比較不會被擋下來。');
  tool('earplugs', '耳塞', 30, 1, g => { sh(g, 32); for (const [x, y, r] of [[48, 60, -.5], [82, 68, .4]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-11, 24); g.lineTo(-11, -6); g.bezierCurveTo(-11, -28, 11, -28, 11, -6); g.lineTo(11, 24); g.closePath(); g.fillStyle = grad(g, -11, 0, 11, 0, ['#e8742a', '#ffb060', '#d8641e']); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.restore(); } }, '對抗大熊的打呼聲，睡得更好。');
  tool('racket', '羽球拍（借用）', 0, 1, g => { g.save(); g.translate(64, 64); g.rotate(.6); ell(g, 0, -26, 20, 26, 'rgba(255,255,255,.35)', '#c8323a', 5); for (let i = -3; i <= 3; i++) { line(g, [[i * 5, -26 - Math.sqrt(1 - (i * 5 / 20) ** 2) * 24], [i * 5, -26 + Math.sqrt(1 - (i * 5 / 20) ** 2) * 24]], 'rgba(240,240,240,.95)', 1); line(g, [[-Math.sqrt(1 - (i * 6 / 26) ** 2) * 18, -26 + i * 6], [Math.sqrt(1 - (i * 6 / 26) ** 2) * 18, -26 + i * 6]], 'rgba(240,240,240,.95)', 1); } line(g, [[0, 0], [0, 30]], '#d8dade', 4); rr(g, -4.5, 28, 9, 28, 3, '#23262b', OUT, 1.4); g.restore(); }, '櫃台借的，用完要還。');
  tool('ticket', '號碼牌', 0, 1, g => { sh(g, 26); poly(g, [[38, 18], [90, 22], [86, 108], [80, 103], [73, 109], [66, 104], [59, 109], [52, 104], [45, 108], [36, 104]], '#fbfaf3', OUT, 2); txt(g, '碧苑櫃台', 63, 36, 11, '#444'); txt(g, String(I.ticketNo || 87), 63, 64, 34, '#c0282e', { f: LAT, max: 44 }); txt(g, '請耐心等候', 62, 90, 9, '#666'); }, '前面還有很多人。真的很多。');
  tool('parcel', '包裹', 0, 1, g => { sh(g, 42); poly(g, [[20, 48], [64, 60], [64, 110], [20, 94]], '#c08a4e', OUT, 2); poly(g, [[108, 48], [64, 60], [64, 110], [108, 94]], '#a87438', OUT, 2); poly(g, [[20, 48], [64, 34], [108, 48], [64, 60]], '#dcae74', OUT, 2); poly(g, [[38, 42], [46, 39], [90, 53], [82, 56]], '#f0e2b8'); poly(g, [[82, 56], [90, 53], [90, 68], [82, 70]], '#e4d3a2'); poly(g, [[26, 66], [48, 72], [48, 90], [26, 83]], '#f6f6f2'); for (let i = 0; i < 3; i++) line(g, [[29, 71 + i * 4.4], [44, 75 + i * 4.4]], '#8a8a86', 1.4); }, '櫃台領回來的包裹。', { kind: 'parcel', carry: 'parcel' });
  /* laundry: one load each */
  const pile = (cols, extra) => g => { sh(g, 42); const p = [[64, 88, 42, 18], [46, 74, 28, 15], [82, 72, 28, 16], [62, 58, 26, 14]]; p.forEach((q, i) => { ell(g, q[0], q[1], q[2], q[3], cols[i], OUT, 1.8); line(g, [[q[0] - q[2] * .5, q[1] - 2], [q[0], q[1] + q[3] * .5, q[0] + q[2] * .55, q[1] - 3]], 'rgba(0,0,0,.2)', 2); }); extra(g); };
  tool('laundry_dirty', '髒衣服', 0, 1, pile(['#8a7a62', '#6e7a86', '#94735c', '#7f8a6a'], g => { for (const [x, y] of [[40, 40], [66, 32], [90, 42]]) line(g, [[x, y + 12], [x - 6, y + 4, x, y - 2], [x + 6, y - 8, x, y - 14]], 'rgba(120,150,60,.85)', 3); }), '一整籃。再不洗它會自己走。', { kind: 'laundry', carry: 'basket' });
  tool('laundry_wet', '洗好的濕衣服', 0, 1, pile(['#7d94b4', '#5e7da6', '#b07a86', '#cfd6de'], g => { for (const [x, y] of [[30, 50], [98, 54], [64, 36], [48, 104], [86, 104]]) { g.beginPath(); g.moveTo(x, y - 8); g.bezierCurveTo(x + 7, y + 2, x + 4, y + 7, x, y + 7); g.bezierCurveTo(x - 4, y + 7, x - 7, y + 2, x, y - 8); g.fillStyle = '#4aa6e6'; g.fill(); } }), '要拿去烘，或是到曬衣場晾起來。', { kind: 'laundry', carry: 'basket' });
  tool('laundry_dry', '乾淨的衣服', 0, 1, g => { sh(g, 40); const c = ['#e8edf2', '#7fb2dc', '#e09aa2', '#f4e6b4']; for (let i = 0; i < 4; i++) rr(g, 24, 88 - i * 15, 80, 15, 5, c[i], OUT, 1.8); for (const [x, y, s] of [[34, 28, 8], [94, 24, 10], [66, 16, 7]]) poly(g, [[x, y - s], [x + s * .25, y - s * .25], [x + s, y], [x + s * .25, y + s * .25], [x, y + s], [x - s * .25, y + s * .25], [x - s, y], [x - s * .25, y - s * .25]], '#fff6b0', '#d8b430', 1); }, '有太陽的味道。拿回衣櫃收好。', { kind: 'laundry', carry: 'basket' });

  /* weapons bought in the shop go to the weapon wheel */
  const arm = (id, label, price, n, weapon, icon, desc) => I.def(id, { label, kind: 'weapon', price, max: 1, icon, desc, give(k) { const C = BY.combat; if (C && C.give && C.weapons) { const w = weapon.find(q => C.weapons[q]); if (w) { C.give(w, n * k); return true; } } return false; } });
  arm('g_watergun', '強力水槍', 299, 100, ['watergun', 'water_gun', 'water'], g => { sh(g, 42); g.save(); g.translate(62, 62); g.rotate(-.12); rr(g, -44, -14, 74, 20, 6, grad(g, 0, -14, 0, 6, ['#4fc06a', '#2a8a44']), OUT, 2); rr(g, 28, -10, 22, 9, 2, '#f08c2a', OUT, 2); rr(g, -30, -36, 40, 23, 9, 'rgba(120,196,240,.88)', OUT, 2); rr(g, -14, -42, 9, 8, 2, '#f08c2a', OUT, 1.4); poly(g, [[-36, 4], [-16, 4], [-22, 40], [-40, 38]], '#f08c2a', OUT, 2); line(g, [[-8, 6], [-6, 18, -18, 18]], '#23262b', 3.4); g.restore(); }, '水箱滿的。飲水機、洗手台都能補水。');
  arm('g_balloons', '水球（十顆）', 49, 10, ['waterballoon', 'water_balloon', 'balloon'], g => { sh(g, 40); for (const [x, y, c] of [[44, 58, '#e2504a'], [84, 56, '#3f9ae0'], [64, 78, '#f2c132']]) { ell(g, x, y, 21, 24, grad(g, x - 20, y - 20, x + 20, y + 24, [light(c, .4), c, dark(c, .2)]), OUT, 2); poly(g, [[x - 5, y + 29], [x + 5, y + 29], [x, y + 22]], c, OUT, 1.4); ell(g, x - 8, y - 9, 4, 7, 'rgba(255,255,255,.65)', null, 0, .5); } }, '一包十顆，已經裝好水。別問怎麼寄的。');
  arm('g_soap', '香皂（三塊）', 30, 3, ['soap'], g => { sh(g, 40); g.save(); g.translate(64, 70); g.rotate(-.12); rr(g, -40, -20, 80, 40, 16, grad(g, 0, -20, 0, 20, ['#ffe4f0', '#f2a8c8']), OUT, 2); txt(g, '香', 0, 0, 22, 'rgba(200,90,140,.8)', { f: KAI, w: 'bold' }); g.restore(); for (const [x, y, r] of [[36, 36, 9], [54, 26, 6], [88, 34, 10], [74, 20, 5]]) ell(g, x, y, r, r, 'rgba(210,236,250,.6)', 'rgba(90,140,180,.8)', 1.4); }, '洗手很香，丟地上很滑。');
  arm('g_clock', '超大聲鬧鐘', 99, 1, ['alarmclock', 'alarm_clock', 'alarm', 'clock'], g => { sh(g, 34); for (const m of [-1, 1]) { ell(g, 64 + m * 22, 34, 15, 12, '#e2b948', OUT, 2, m * .6); line(g, [[64 + m * 20, 98], [64 + m * 30, 110]], '#3a3d42', 6); } ell(g, 64, 70, 36, 36, '#d83a3a', OUT, 2.4); ell(g, 64, 70, 28, 28, '#fbfbf6', OUT, 1.6); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; line(g, [[64 + Math.cos(a) * 23, 70 + Math.sin(a) * 23], [64 + Math.cos(a) * 26, 70 + Math.sin(a) * 26]], '#222', 2); } line(g, [[64, 70], [64, 52]], '#222', 3.4); line(g, [[64, 70], [78, 76]], '#222', 3.4); ell(g, 64, 70, 3, 3, '#d83a3a'); rr(g, 60, 20, 8, 12, 2, '#3a3d42'); }, '放地上會響，把人引開。也可以真的拿來起床。');

  /* ---- lost property: twenty things ---- */
  const lost = (id, label, icon) => { I.def('lost_' + id, { label, kind: 'lost', max: 1, price: 15, icon, desc: '不知道是誰掉的。拿去櫃台失物招領。' }); I.LOST.push('lost_' + id); }; I.LOST = [];
  lost('glasses', '黑框眼鏡', g => { for (const x of [38, 90]) rr(g, x - 22, 50, 44, 32, 11, 'rgba(190,220,240,.45)', '#1d1f23', 6); line(g, [[60, 60], [64, 55, 68, 60]], '#1d1f23', 5); line(g, [[16, 58], [8, 50]], '#1d1f23', 5); line(g, [[112, 58], [120, 50]], '#1d1f23', 5); });
  lost('earphones', '耳機', g => { line(g, [[40, 40], [36, 84, 62, 88], [92, 92, 88, 40]], '#3a3d44', 4); line(g, [[62, 88], [64, 112]], '#3a3d44', 4); for (const x of [40, 88]) { ell(g, x, 34, 12, 13, '#f2f4f6', OUT, 2); ell(g, x, 34, 5, 6, '#3a3d44'); } });
  lost('bottle', '保溫瓶', g => { sh(g, 22); rr(g, 46, 36, 36, 74, 8, grad(g, 46, 0, 82, 0, ['#2f6a5c', '#6fb8a4', '#275a4e']), OUT, 2); rr(g, 49, 18, 30, 20, 5, '#d8dcde', OUT, 2); line(g, [[56, 48], [56, 98]], 'rgba(255,255,255,.4)', 4); });
  lost('keyring', '小熊鑰匙圈', g => { ell(g, 64, 28, 14, 14, null, '#a8adb2', 5); line(g, [[64, 42], [64, 54]], '#a8adb2', 4); DECO.bear(g, 64, 82, 44, '#b9834a'); });
  lost('usb', '隨身碟', g => { g.save(); g.translate(64, 64); g.rotate(-.5); rr(g, -34, -14, 48, 28, 5, '#d8413a', OUT, 2); rr(g, 14, -10, 22, 20, 2, '#d2d6da', OUT, 2); for (const y of [-5, 3]) g.fillRect(20, y, 6, 4); txt(g, '期末報告', -10, 1, 9.5, '#fff', { max: 40 }); g.restore(); });
  lost('cap', '棒球帽', g => { sh(g, 44); g.beginPath(); g.moveTo(24, 78); g.bezierCurveTo(24, 26, 96, 26, 96, 78); g.closePath(); g.fillStyle = '#274b8c'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); poly(g, [[60, 76], [98, 74], [122, 88], [66, 90]], '#1c3768', OUT, 2); txt(g, 'B', 54, 60, 24, '#f2c832', { f: LAT }); });
  lost('scarf', '圍巾', g => { sh(g, 36); rr(g, 26, 34, 76, 26, 13, '#b8323a', OUT, 2); rr(g, 60, 48, 22, 60, 5, '#c83e46', OUT, 2); for (let i = 0; i < 4; i++) { g.fillStyle = '#f0e0c0'; g.fillRect(61, 58 + i * 12, 20, 4); } for (let i = 0; i < 5; i++) line(g, [[62 + i * 4.5, 108], [61 + i * 4.5, 116]], '#c83e46', 2); });
  lost('glove', '左手手套', g => { sh(g, 28); g.fillStyle = '#4a8a5a'; for (const [x, y, h] of [[38, 30, 46], [51, 20, 56], [65, 20, 56], [79, 28, 48]]) rr(g, x, y, 13, h, 6, '#4a8a5a', OUT, 1.6); rr(g, 38, 58, 54, 40, 8, '#4a8a5a', OUT, 1.6); g.save(); g.translate(96, 66); g.rotate(.6); rr(g, -8, -8, 15, 34, 7, '#4a8a5a', OUT, 1.6); g.restore(); rr(g, 40, 92, 50, 16, 4, '#e8e4d8', OUT, 1.8); });
  lost('calc', '工程計算機', g => { sh(g, 28); rr(g, 38, 16, 52, 94, 7, '#3c4148', OUT, 2); rr(g, 43, 24, 42, 19, 2, '#b8cbb0'); txt(g, '87', 74, 34, 15, '#23301f', { f: LAT }); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) rr(g, 44 + c * 10.5, 50 + r * 11, 8, 7, 2, r > 3 && c > 2 ? '#e2802a' : '#d9dde0'); });
  lost('book', '微積分課本', g => { sh(g, 38); g.save(); g.translate(64, 66); g.rotate(-.1); rr(g, -34, -42, 68, 84, 3, '#1f5f8c', OUT, 2); rr(g, 30, -40, 7, 80, 1, '#f4f1e6', OUT, 1.2); txt(g, '微積分', 0, -18, 18, '#fff', { max: 58 }); txt(g, '∫', 0, 14, 34, '#ffd24a', { f: 'Georgia,serif' }); g.restore(); });
  lost('ball', '籃球', g => { sh(g, 34); ell(g, 64, 64, 42, 42, grad(g, 26, 22, 104, 108, ['#f2a04a', '#d8701e', '#9c4610']), OUT, 2.4); line(g, [[22, 64], [106, 64]], '#2a1a10', 3); line(g, [[64, 22], [64, 106]], '#2a1a10', 3); for (const m of [-1, 1]) line(g, [[64 + m * 30, 34], [64 + m * 8, 64, 64 + m * 30, 94]], '#2a1a10', 3); });
  lost('sock', '一隻襪子', g => { sh(g, 32); g.beginPath(); g.moveTo(46, 20); g.lineTo(74, 20); g.lineTo(74, 66); g.bezierCurveTo(74, 78, 104, 80, 104, 94); g.bezierCurveTo(104, 110, 46, 112, 46, 84); g.closePath(); g.fillStyle = '#eef0f2'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.fillStyle = '#2f6fb4'; g.fillRect(47, 26, 26, 5); g.fillRect(47, 36, 26, 5); });
  lost('slipper', '藍白拖（右腳）', g => { sh(g, 38); g.save(); g.translate(64, 66); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 24, 46, 0, 0, 6.2832); g.fillStyle = '#f2f4f6'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(-24, -6); g.bezierCurveTo(-14, -34, 14, -34, 24, -6); g.lineTo(22, 10); g.bezierCurveTo(12, -12, -12, -12, -22, 10); g.closePath(); g.fillStyle = '#2f7fd0'; g.fill(); g.stroke(); g.restore(); });
  lost('comb', '梳子', g => { g.save(); g.translate(64, 60); g.rotate(-.3); rr(g, -46, -14, 92, 14, 5, '#8a4a2a', OUT, 2); for (let i = 0; i < 16; i++) rr(g, -42 + i * 5.4, -1, 3, 26, 1, '#8a4a2a'); g.restore(); });
  lost('watch', '電子錶', g => { rr(g, 48, 8, 32, 112, 8, '#23262b', OUT, 2); rr(g, 38, 40, 52, 48, 10, '#3a3e45', OUT, 2); rr(g, 44, 48, 40, 30, 4, '#b9c8ac'); txt(g, '7:59', 64, 63, 17, '#1f2a1a', { f: LAT, max: 36 }); });
  lost('doll', '夾娃娃機的娃娃', g => { sh(g, 32); DECO.bear(g, 64, 48, 50, '#e8a8b8'); ell(g, 64, 92, 26, 20, '#e8a8b8', OUT, 1.6); ell(g, 64, 94, 15, 12, '#fbe6ea'); });
  lost('cable', '充電線', g => { g.beginPath(); for (let a = 0; a < 19; a += .25) g.lineTo(64 + Math.cos(a) * (18 + a * .9), 66 + Math.sin(a) * (15 + a * .8)); g.strokeStyle = '#f1f3f5'; g.lineWidth = 6; g.stroke(); g.strokeStyle = 'rgba(40,44,52,.35)'; g.lineWidth = 1.4; g.stroke(); rr(g, 88, 70, 26, 13, 3, '#e4e7ea', OUT, 1.8); rr(g, 112, 72, 10, 9, 1, '#a8adb2', OUT, 1.2); });
  lost('wallet', '空錢包', g => { sh(g, 38); rr(g, 24, 40, 80, 56, 7, '#6a4226', OUT, 2); rr(g, 70, 58, 38, 20, 6, '#543018', OUT, 2); ell(g, 82, 68, 4, 4, '#e2b948'); line(g, [[29, 46], [99, 46]], 'rgba(255,220,170,.5)', 1.6); });
  lost('umbrella', '透明雨傘', g => { g.beginPath(); g.arc(64, 60, 42, Math.PI, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo(106 - i * 21 - 10.5, 50, 106 - (i + 1) * 21, 60); g.fillStyle = 'rgba(214,234,244,.7)'; g.fill(); g.strokeStyle = 'rgba(50,80,100,.8)'; g.lineWidth = 2; g.stroke(); line(g, [[64, 18], [64, 100], [64, 110, 76, 108]], '#f2f4f6', 4.5); line(g, [[64, 18], [64, 100]], 'rgba(40,60,80,.35)', 1.2); });
  lost('lunchbox', '便當盒', g => { sh(g, 42); rr(g, 20, 56, 88, 44, 9, grad(g, 0, 56, 0, 100, ['#cfd4d8', '#8f959b']), OUT, 2); rr(g, 17, 46, 94, 14, 6, '#e2e6e9', OUT, 2); rr(g, 52, 42, 24, 8, 3, '#8f959b', OUT, 1.6); txt(g, '沒洗', 64, 80, 16, '#5a6066'); });

  /* ================= 3-D models ================= */
  const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }, mat = o => BY.gfx && BY.gfx.dynMaterial ? BY.gfx.dynMaterial(o) : new T.MeshStandardMaterial({ map: o.map || null, color: o.color === undefined ? 0xffffff : o.color }), geos = new Map(), mats = new Map();
  const wrap = s => { const c = document.createElement('canvas'), f = SHAPE(s.f), w = f === 'pet' ? 200 : f === 'bowl' ? 256 : 230, h = f === 'pet' ? 512 : f === 'bowl' ? 190 : 300; c.width = w * 2; c.height = h; const g = c.getContext('2d'); for (let i = 0; i < 2; i++) { g.save(); g.translate(i * w, 0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); face(g, w, h, s); g.restore(); } return c; };
  const lathe = (f, r, h) => { const p = PROF[SHAPE(f)], q = p.map(a => new T.Vector2(a[1] * r, a[0] * h)); q.unshift(new T.Vector2(0, 0)); q.push(new T.Vector2(0, h)); const g = new T.LatheGeometry(q, 20), u = g.attributes.uv, y = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 + .5, y.getY(i) / h); return g; };
  const boxUV = (w, h, d) => { const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2, a = u.getX(i), b = u.getY(i); if (f === 4 || f === 5) u.setXY(i, a * .6, b); else if (f < 2) u.setXY(i, .62 + a * .36, b); else u.setXY(i, .62 + a * .3, .96 + b * .03); } g.translate(0, h / 2, 0); return g; };
  I.mesh = function (name) {
    const d = D[name], o = new T.Group(); o.name = 'item:' + name; if (!d) return o; if (d.model) { try { const m = typeof d.model === 'function' ? d.model() : d.model; if (m) { o.add(m.isObject3D ? m : new T.Group()); return o; } } catch (e) { G.report('item model ' + name, e); } }
    const s = d.spec, gk = s ? s.f : d.form || 'x'; let g = geos.get(gk), m = mats.get(name);
    if (s) { const z = SIZE[s.f]; if (!g) geos.set(gk, g = s.f === 'brik' ? boxUV(z[0] * 2, z[1], z[2] * 2) : lathe(s.f, z[0], z[1])); if (!m) { let c; if (s.f === 'brik') { c = document.createElement('canvas'); c.width = 400; c.height = 400; const q = c.getContext('2d'); q.save(); q.beginPath(); q.rect(0, 0, 240, 400); q.clip(); brik(q, 240, 400, s); q.restore(); q.fillStyle = dark(s.l[1] || s.l[0], .12); q.fillRect(240, 0, 160, 400); q.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 12; i++) q.fillRect(262, 60 + i * 14, 80 + (i * 37 % 40), 5); q.fillStyle = light(s.l[0], .55); q.fillRect(240, 0, 160, 18); } else c = wrap(s); const t = tex(c); if (s.f !== 'brik') t.wrapS = T.RepeatWrapping; mats.set(name, m = mat({ map: t, rough: s.f === 'brik' ? .55 : s.f === 'bowl' || s.f === 'tub' ? .6 : .28, metal: 0, spec: .05 })); } o.add(new T.Mesh(g, m)); return o; }
    if (!m) mats.set(name, m = gk === 'bread' || gk === 'bag' ? mat({ color: BY.rgb(d.tint || '#c9853a').reduce((a, v) => a * 256 + Math.round(v * 255), 0), rough: .7 }) : mat({ map: tex(I.icon(name, 256)), cut: .4, two: true, rough: .8 }));
    if (gk === 'bread') { if (!g) { g = new T.SphereGeometry(.06, 16, 10); g.scale(1, .52, .72); g.translate(0, .031, 0); geos.set(gk, g); } } else if (gk === 'bag') { if (!g) { g = new T.SphereGeometry(.075, 14, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .075, k = Math.min(1, Math.sqrt(1 - y * y) * 1.6 + .05); p.setXYZ(i, Math.sign(p.getX(i)) * Math.pow(Math.abs(p.getX(i)) / .075, .6) * .062, y * .085 + .085, p.getZ(i) * .42 * k); } g.computeVertexNormals(); geos.set(gk, g); } } else if (!g) { g = new T.PlaneGeometry(.16, .16); g.translate(0, .075, 0); geos.set(gk, g); }
    o.add(new T.Mesh(g, m)); return o;
  };

  /* ================= carrying ================= */
  const say = (t, s) => { if (BY.hud && BY.hud.help) BY.hud.help(t, s || 3); }; I.say = say;
  I.count = n => inv()[n] || 0; I.has = n => I.count(n) > 0; I.room = n => { const d = D[n]; return Math.max(0, (d ? d.max : 99) - I.count(n)); };
  I.add = function (n, k, o) {
    k = k === undefined ? 1 : Math.floor(k); if (!(k > 0)) return 0; let d = D[n]; if (!d) d = I.def(n, { label: n, kind: 'tool', max: 99 }); if (d.give) { let ok = false; try { ok = d.give(k); } catch (e) { G.report('item give ' + n, e); } if (ok) { BY.emit('item', n, 0, k); return k; } }
    const a = I.count(n), b = Math.min(d.max, a + k); if (b === a) { if (!(o && o.quiet)) say('「' + d.label + '」已經拿不下了（最多 ' + d.max + ' 個）'); BY.emit('item_full', n); return 0; } inv()[n] = b; BY.emit('item', n, b, b - a); return b - a;
  };
  I.remove = function (n, k) { k = k === undefined ? 1 : k; const a = I.count(n); if (a < k) return false; const b = a - k, v = inv(); if (b > 0) v[n] = b; else delete v[n]; BY.emit('item', n, b, -k); return true; };
  const ORD = { key: 0, parcel: 1, laundry: 2, weapon: 3, food: 4, drink: 5, tool: 6, lost: 7, trash: 8 };
  I.usable = d => !!d && (typeof d.use === 'function' || !!d.eff);
  I.list = kind => { const v = inv(), l = []; for (const n in v) { const d = D[n]; if (!d || !(v[n] > 0) || (kind && d.kind !== kind)) continue; l.push({ name: n, label: d.label, kind: d.kind, count: v[n], max: d.max, get icon() { return d.icon; }, price: d.price, desc: d.desc, usable: I.usable(d), def: d }); } return l.sort((a, b) => (ORD[a.kind] || 6) - (ORD[b.kind] || 6) || (a.label < b.label ? -1 : 1)); };
  I.all = kind => Object.keys(D).filter(n => !kind || D[n].kind === kind); I.random = (kind, r) => { const l = I.all(kind).filter(n => !/_hot$/.test(n)); return l[Math.floor((r || Math.random)() * l.length)]; };

  /* ================= using ================= */
  const snd = (n, o) => BY.audio && BY.audio.play ? BY.audio.play(n, o || {}) : null, hold = n => { if (BY.uses && BY.uses.hold) BY.uses.hold(n); }, anim = n => { const C = BY.combat; if (C && C.play) C.play(n); };
  I.use = function (n) {
    const d = D[n]; if (!d || I.count(n) < 1) return false; if (G.state !== 'play' && G.state !== 'pause') return false;
    if (typeof d.use === 'function') { let r; try { r = d.use(n, d); } catch (e) { G.report('item use ' + n, e); return false; } if (r !== false) BY.emit('item_used', n); return r !== false; }
    if (!d.eff) { say('「' + d.label + '」現在用不到。'); return false; } if (I.busy) { say('一口一口來，別噎到。'); return false; } consume(n, d); return true;
  };
  /* eating and drinking: a small scene in the hands, about two seconds, walking is allowed */
  const consume = I.consume = function (n, d) {
    d = d || D[n]; if (I.busy || !d) return null; I.busy = true; const E = d.eff, drink = d.kind === 'drink', f = d.spec ? d.spec.f : d.form;
    return G.run(async S => {
      S.onEnd(() => { I.busy = false; hold(null); }); if (BY.ui && BY.ui.any()) { if (G.state === 'play') say('收起畫面就會' + (drink ? '喝' : '吃') + '「' + d.label + '」'); if (!await S.until(() => !BY.ui.any(), 40)) return; }
      const L = BY.player; if (I.count(n) < 1 || L.state === 'dead' || L.state === 'vehicle') return; hold(n); await S.wait(.28);
      snd(drink ? (f === 'pet' ? 'bottle_open' : f === 'brik' ? 'straw_pop' : 'can_open') : f === 'bowl' ? 'eat_slurp' : f === 'can' ? 'can_open' : 'wrapper', { vol: .8 }); if (E.buff === undefined && d.group === 'soda' && BY.gfx.particles) { const e = L.eyePos({}), v = L.lookDir({}); BY.gfx.particles.burst('water', [e.x + v.x * .35, e.y - .12, e.z + v.z * .35], [0, 1, 0], 4); } await S.wait(.42); if (I.count(n) < 1) return;
      I.remove(n, 1); const m = E.sip || 3; for (let i = 0; i < m; i++) { anim(drink ? 'drink' : 'eat'); snd(drink ? (i ? 'gulp' : 'drink') : E.eat === 'slurp' ? 'eat_slurp' : E.eat === 'crunch' ? 'eat_crunch' : 'chew', { vol: .75, rate: .95 + Math.random() * .1 }); BY.cam.kick(-1.4, 0); if (!i) feed(n, d, E); await S.wait(.52); }
      if (E.burp && Math.random() < .4) { snd('burp', { vol: .8 }); BY.emit('burp'); } G.stat(drink ? 'drinks' : 'meals', 1); BY.emit('item_used', n);
      if (d.empty) { snd(d.empty === 'e_can' ? 'can_crush' : d.empty === 'e_pet' ? 'bottle_drop' : 'bag', { vol: .4 }); if (!I.add(d.empty, 1, { quiet: true })) litter(d.empty); } await S.wait(.15);
    }, { name: 'consume' });
  };
  const feed = (n, d, E) => { if (E.hp) BY.player.heal(E.hp); if (BY.uses && BY.uses.feed) BY.uses.feed(E, n, d); else if (E.sta) BY.player.sta = 1; };
  /* no room for the empty can: it lands on the floor and can be picked up again */
  const litter = I.litter = n => { const b = BY.player.body, f = BY.player.fwd(), d = D[n]; if (!d || !BY.rt.pickup) return; const x = b.x + f[0] * .55, z = b.z + f[1] * .55, g = BY.phys.groundAt(x, z, b.y + .5, .05), y = g ? g.y : b.y; let o = null; try { o = I.mesh(n); } catch (e) { } BY.rt.pickup({ id: 'litter' + Math.floor(Math.random() * 1e9), item: n, x, y, z, label: d.label, obj: o, take: () => I.add(n, 1) > 0 }); BY.emit('litter', n); };
  /* ---- the same models in the hands: items3d.js describes how a hand holds a thing, mine are held like their nearest relative ---- */
  const grip3 = d => {
    const s = d.spec, up = (r, y, h) => ({ R: { c: [0, y, 0], d: [0, 1, 0], p: [-1, 0, -.1], r }, sdf: [['cyl', 0, 0, 0, 0, h, 0, r, r]], I: { at: [.140, -.150, -.370], rot: [7, 24, 0] } });
    if (s && s.f === 'bowl') return BY.items3d.hold('e_bowl'); if (s) { const z = SIZE[s.f]; return up(z[0], z[1] * (s.f === 'pet' ? .44 : .5), z[1]); } if (d.form === 'bag') return up(.034, .1, .17); if (d.form === 'bread') return up(.036, .032, .06);
    return { R: { c: [.055, 0, .02], f: [-.985, 0, -.17], p: [0, 1, 0], o: [10, -13, 100], thumb: [.043, .0016, .01], pinch: 1, open: .6 }, sdf: [['box', 0, .0004, 0, .06, .0008, .06, .0005]], I: { at: [.140, -.105, -.340], rot: [58, 8, -4] } };
  }, lying = n => { const o = I.mesh(n), d = D[n], m = o.children[0]; if (m && !d.model && !d.spec && d.form !== 'bread' && d.form !== 'bag') { m.rotation.x = -Math.PI / 2; m.position.z = .075; } return o; };
  G.system('items', 54, { init() { const H = BY.items3d; if (H && H.define && H.has && H.hold) for (const n in D) if (!H.has(n)) try { H.define(n, () => lying(n), grip3(D[n])); } catch (e) { G.report('items3d.define ' + n, e); } } });
})();
