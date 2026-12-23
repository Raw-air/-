/* 碧苑 — radar and maps. (owner: hud; contract in docs/GAME.md)
   The map is drawn from the real thing: the colliders of BY.phys (walls, furniture, railings, stairs, trees), the doors of BY.rt and the room list of BY.PLAN. One picture per storey, made once.
   BY.map.waypoint({x,y,z}|null)     the player's own mark: way line on the radar, pointer in the world, disappears on arrival. Saved. event 'waypoint' (wp|null)      .way   the current one
   BY.map.draw(ctx, {x,y,w,h, cx,cz, scale (px per metre), rot, floor, pal:'dark'|'paper', ppm, icons, labels, blips, guards, s})      used by the radar, the pause map and the phone ; keeps in o.hits what can be pointed at
   BY.map.toWorld(o, px, py) -> [x,z]      .hit(o, px, py) -> {label, x,y,z, blip|icon} | null      .floor  the player's storey 1..4      .label(x,y,z)  readable place name
   BY.map.route  the way that is shown now ([{x,y,z}...] | null) and .routeLen in metres      .free(ppm)  forget the large pictures again */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, PL = BY.PLAN, U = BY.uikit, H = BY.hud, Pl = BY.player, clamp = BY.clamp, sat = BY.sat, damp = BY.damp;
  const M = BY.map = { way: null, floor: 1, route: null, routeLen: 0, ms: 0 };
  const FY = M.FY = [0, 0, PL.y2, PL.y3, 9.35], B = M.bounds = { x0: -22, x1: 24, z0: -15, z1: 52 };

  /* ================================================================ 1. one picture per storey */
  const PAL = {
    dark: { out: '#262f37', asphalt: '#2b343c', grass: '#2b4236', concrete: '#36424b', vinyl: '#50606c', tile: '#4c6b7d', wood: '#655846', rubber: '#3b6a57', metal: '#5a6a75', wet: '#4c6b7d', room: '#36444f', open: '#50606c', mine: '#7a6420', court: '#66747d', line: '#c8505a', wall: '#e3edf3', glass: '#8cc4e2', furn: '#7f919d', rail: '#a9bcc8', stair: '#8ea5b3', step: '#4a5b67', tree: '#3f7350', door: '#e2ad5b', roof: '#46525c', below: .3 },
    paper: { out: '#dfe5dd', asphalt: '#cdd4d3', grass: '#c3dbb8', concrete: '#dce1de', vinyl: '#fffdf6', tile: '#dcedf6', wood: '#f0e2c8', rubber: '#d3e6d8', metal: '#d8dfe3', wet: '#dcedf6', room: '#e6ebec', open: '#fff8e2', mine: '#ffe27a', court: '#eef0ec', line: '#c8505a', wall: '#1c2833', glass: '#69acd0', furn: '#a7b6bf', rail: '#73848f', stair: '#bdd0db', step: '#597080', tree: '#8fbf8a', door: '#c0702a', roof: '#d6dbdd', below: .22 }
  };
  const inLoop = (l, x, z) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  /* outline of a collider seen from above */
  const shape = (g, c, grow) => { g.beginPath(); const e = grow || 0; if (c.k === 'cyl') { g.arc(c.x, c.z, c.r + e, 0, 6.2832); return; } if (c.k === 'poly') { for (const l of c.loops) { l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } return; } const a = c.hx + e, b = c.hz + e, k = c.cos, s = c.sin; for (const [u, v] of [[-a, -b], [a, -b], [a, b], [-a, b]]) g.lineTo(c.x + u * k + v * s, c.z - u * s + v * k); g.closePath(); };
  /* stairs: a ramp climbs along its local z from yA (-hz) to yB (+hz) */
  const steps = (g, c, C, lw) => {
    g.fillStyle = C.stair; shape(g, c); g.fill(); g.strokeStyle = C.step; g.lineWidth = lw; const n = Math.max(2, Math.round(2 * c.hz / .29)), k = c.cos, s = c.sin; g.beginPath(); for (let i = 1; i < n; i++) { const v = -c.hz + 2 * c.hz * i / n; g.moveTo(c.x - c.hx * k + v * s, c.z + c.hx * s + v * k); g.lineTo(c.x + c.hx * k + v * s, c.z - c.hx * s + v * k); } g.stroke();
    /* arrow uphill */ const d = c.yB > c.yA ? 1 : -1, L = Math.min(c.hz * .7, 1.1), q = (u, v) => [c.x + u * k + v * s, c.z - u * s + v * k]; g.strokeStyle = C.wall; g.lineWidth = lw * 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...q(0, -L * d)); g.lineTo(...q(0, L * d)); g.moveTo(...q(-.28, (L - .34) * d)); g.lineTo(...q(0, L * d)); g.lineTo(...q(.28, (L - .34) * d)); g.stroke();
  };
  const roomRect = r => r.side ? (r.side < 0 ? [-PL.xExt, -PL.xCor] : [PL.xCor, PL.xExt]) : [r.x0, r.x1];
  const build = (f, ppm, pal) => {
    const C = PAL[pal], w = B.x1 - B.x0, h = B.z1 - B.z0, cv = document.createElement('canvas'); cv.width = Math.round(w * ppm); cv.height = Math.round(h * ppm); const g = cv.getContext('2d'); g.setTransform(ppm, 0, 0, ppm, -B.x0 * ppm, -B.z0 * ppm);
    const y0 = FY[f], all = BY.phys.all, inside = c => c.bb[2] > B.x0 && c.bb[0] < B.x1 && c.bb[3] > B.z0 && c.bb[1] < B.z1, area = c => (c.bb[2] - c.bb[0]) * (c.bb[3] - c.bb[1]), fl = [], lo = [], hi = [], st = [], thin = 1 / ppm;
    for (const c of all) {
      if (!inside(c)) continue; if (c.k === 'ramp') { if (Math.abs(c.yB - c.yA) > .5 ? c.lo < y0 + 2.7 && c.hi > y0 + .12 || Math.abs(c.hi - y0) < .2 : c.hi > y0 - .3 && c.hi < y0 + .5) st.push(c); continue; }
      if (c.hi > y0 - .45 && c.hi < y0 + .28 && area(c) > .3) fl.push(c); else if (c.lo < y0 + 1.3 && c.hi > y0 + 1.3) hi.push(c); else if (c.lo < y0 + .95 && c.hi > y0 + .28) lo.push(c);
    }
    if (f === 1) { g.fillStyle = C.out; g.fillRect(B.x0, B.z0, w, h); }
    fl.sort((a, b) => (a.hi - b.hi) || area(b) - area(a)); for (const c of fl) { g.fillStyle = f === 4 && c.surf !== 'wood' && c.surf !== 'vinyl' ? C.roof : C[c.surf] || C.concrete; shape(g, c); g.fill('evenodd'); }
    /* closed rooms, own room, rooms that can be entered */
    if (f < 4) for (const r of PL.rooms) { if (r.floor !== f) continue; const [x0, x1] = roomRect(r), op = BY.OPEN_ROOMS && BY.OPEN_ROOMS[r.no]; g.fillStyle = r.no === 217 ? C.mine : op ? C.open : C.room; g.fillRect(x0, r.z0, x1 - x0, r.z1 - r.z0); }
    if (f === 1) { /* the court in the atrium */ const x = 3.55, z0 = 6.2, z1 = 19.4; g.fillStyle = C.court; g.fillRect(-4.2, 3.4, 8.4, 17.2); g.strokeStyle = C.line; g.lineWidth = .09; g.strokeRect(-x, z0, 2 * x, z1 - z0); g.beginPath(); g.moveTo(-x, (z0 + z1) / 2); g.lineTo(x, (z0 + z1) / 2); g.moveTo(1.5, (z0 + z1) / 2); g.arc(0, (z0 + z1) / 2, 1.5, 0, 6.2832); g.stroke(); }
    for (const c of st) if (Math.abs(c.yB - c.yA) > .5) steps(g, c, C, Math.max(.035, thin)); else { g.fillStyle = C[c.surf] || C.concrete; shape(g, c); g.fill(); }
    for (const c of lo) { const t = c.k === 'box' ? Math.min(c.hx, c.hz) : c.k === 'cyl' ? c.r : 1, rail = c.hi > y0 + .8 && t < .09; if (c.k === 'cyl' && c.r < .06) continue; g.fillStyle = c.surf === 'grass' ? C.grass : c.surf === 'glass' ? C.glass : rail ? C.rail : C.furn; shape(g, c, rail ? Math.max(0, .035 - t) : 0); g.fill('evenodd'); }
    /* the closed rooms have no walls between them in the collision world: draw those from the plan */
    if (f < 4) { g.strokeStyle = C.wall; g.lineWidth = Math.max(.11, thin); g.beginPath(); for (const r of PL.rooms) { if (r.floor !== f) continue; const [x0, x1] = roomRect(r); if (r.side) { g.moveTo(x0, r.z0); g.lineTo(x1, r.z0); } else { g.moveTo(x0, r.z0); g.lineTo(x0, r.z1); g.moveTo(x1, r.z0); g.lineTo(x1, r.z1); } } g.stroke(); }
    for (const c of hi) { const t = c.k === 'box' ? Math.min(c.hx, c.hz) : c.k === 'cyl' ? c.r : 1; if (c.k === 'cyl' && c.r < .05) continue; if (c.k === 'cyl' && (c.tag === 'tree' || (c.surf === 'wood' && Math.abs(c.x) > 12.4))) { g.fillStyle = C.tree; g.beginPath(); g.arc(c.x, c.z, 1.05, 0, 6.2832); g.fill(); } g.fillStyle = c.surf === 'glass' || c.see ? C.glass : c.surf === 'grass' ? C.grass : C.wall; shape(g, c, Math.max(0, .055 - t)); g.fill('evenodd'); }
    g.lineCap = 'butt'; g.lineWidth = Math.max(.12, 1.4 * thin); g.strokeStyle = C.door; g.beginPath(); for (const d of BY.rt.doors.values()) { const e = d.e; if (Math.abs(e.y - y0) > .9 || e.map === false || (e.w || .9) < .55 || (e.h || 2) < 1.5) continue; g.moveTo(e.x, e.z); g.lineTo(e.x + (e.w || .9) * Math.cos(e.ry || 0), e.z - (e.w || .9) * Math.sin(e.ry || 0)); } g.stroke();
    return cv;
  };
  const cache = new Map(), PPM = 18; const layer = (f, ppm, pal) => { const k = f + pal + ppm; let c = cache.get(k); if (!c) { c = build(f, ppm, pal); cache.set(k, c); } return c; };
  M.free = ppm => { for (const [k, c] of cache) if (k.endsWith(String(ppm)) && ppm !== PPM) { c.width = c.height = 1; cache.delete(k); } }; M.rebuild = () => { cache.clear(); icons = null; labels = null; fit(); };
  /* picture limits from what is really there */
  const fit = () => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of BY.phys.all) { if (q.hi < -.5 || (q.bb[2] - q.bb[0]) > 60 || (q.bb[3] - q.bb[1]) > 80) continue; a = Math.min(a, q.bb[0]); b = Math.max(b, q.bb[2]); c = Math.min(c, q.bb[1]); d = Math.max(d, q.bb[3]); } if (b > a) { B.x0 = clamp(Math.floor(a) - 2, -36, -16); B.x1 = clamp(Math.ceil(b) + 2, 16, 40); B.z0 = clamp(Math.floor(c) - 2, -32, -10); B.z1 = clamp(Math.ceil(d) + 2, 40, 74); } };

  /* ================================================================ 2. symbols of the house and names of places */
  const TI = M.types = { vending: ['vending', '販賣機'], water: ['water', '飲水機'], washer: ['washer', '洗衣機'], dryer: ['dryer', '烘衣機'], hairdryer: ['dryhair', '吹風機'], counter: ['info', '櫃台'], board: ['board', '公告欄'], card: ['key', '刷卡機'], clothesline: ['shirt', '曬衣架'], tv: ['play', '電視'], shower: ['shower', '淋浴間'], trash: ['trash', '回收桶'] };
  let icons = null, labels = null;
  const getIcons = () => { if (icons) return icons; icons = []; for (const u of BY.rt.uses) { const t = TI[u.type]; if (!t) continue; const f = BY.rt.floorOf(u.y - .9), r = u.type === 'shower' ? 30 : u.type === 'trash' ? 7 : 3.4, n = icons.find(q => q.t === u.type && q.f === f && Math.hypot(q.x - u.x, q.z - u.z) < r); if (n) { n.n++; n.sx += u.x; n.sz += u.z; n.x = n.sx / n.n; n.z = n.sz / n.n; continue; } icons.push({ t: u.type, ic: t[0], label: t[1], x: u.x, y: u.y - .9, z: u.z, sx: u.x, sz: u.z, f, n: 1 }); } return icons; };
  const getLabels = () => {
    if (labels) return labels; labels = []; for (const z of BY.rt.zones) {
      if (!z.label || z.map === false) continue; const w = z.x1 - z.x0, d = z.z1 - z.z0; if (w * d < 5) continue;
      for (let f = 1; f < 5; f++) { const y = FY[f] + 1; if (y < z.y0 || y > z.y1) continue; let x = (z.x0 + z.x1) / 2, q = (z.z0 + z.z1) / 2; if (z.poly) { x = z.poly.reduce((s, p) => s + p[0], 0) / z.poly.length; q = z.poly.reduce((s, p) => s + p[1], 0) / z.poly.length; } if (/^\d{3}/.test(z.label) || labels.some(l => l.f === f && l.t === z.label)) continue; labels.push({ t: z.label, x, z: q, f, a: w * d, v: d > w * 2.2 }); }
    } labels.sort((a, b) => b.a - a.a); return labels;
  };
  M.label = (x, y, z) => { const q = BY.rt.zoneAt(x, y + .4, z); if (q && q.label) return q.label; if (BY.law && BY.law.placeName) { try { const t = BY.law.placeName(x, y, z); if (t) return t; } catch (e) { /* not ready */ } } return U.floorName(BY.rt.floorOf(y)) || '碧苑'; };
  const WING = [[0, 0], [PL.wing.len, 0], [PL.wing.len, PL.wing.width], [0, PL.wing.width]].map(q => PL.wingXZ(q[0], q[1])); const outside = M.outside = (x, z) => !(Math.abs(x) < 12.3 && z > -7.8 && z < 32.5) && !inLoop(WING, x, z);

  /* ================================================================ 3. blips */
  const spr = new Map(), LIGHT = { '#f8c91a': 1, '#ffffff': 1, '#66d072': 1, '#ff9d42': 1, '#ff9ecb': 1, '#ffd23f': 1 };
  /* ready-made picture of a blip; s = diameter in pixels */
  const sprite = M.sprite = (ic, col, s, kind) => {
    const k = ic + col + s + (kind || ''); let c = spr.get(k); if (c) return c; if (spr.size > 260) spr.clear(); c = document.createElement('canvas'); const n = Math.ceil(s * 1.34); c.width = c.height = n; const g = c.getContext('2d'), m = n / 2, r = s / 2; g.lineWidth = Math.max(1.4, s * .1); spr.set(k, c);
    if (!ic) { g.beginPath(); g.arc(m, m, r * .72, 0, 6.2832); g.fillStyle = '#0d1319'; g.fill(); g.beginPath(); g.arc(m, m, r * .72 - g.lineWidth * .75, 0, 6.2832); g.fillStyle = col; g.fill(); return c; }
    if (kind === 'ghost') { U.draw(g, ic, m, m, s * .82, col); return c; }
    if (U.person(ic)) { g.beginPath(); g.arc(m, m, r + g.lineWidth * .4, 0, 6.2832); g.fillStyle = '#0d1319'; g.fill(); g.beginPath(); g.arc(m, m, r - g.lineWidth * .2, 0, 6.2832); g.fillStyle = col; g.fill(); g.save(); g.beginPath(); g.arc(m, m, r - g.lineWidth, 0, 6.2832); g.clip(); g.drawImage(U.face(ic), 14, 8, 100, 100, m - r, m - r, s, s); g.restore(); return c; }
    g.beginPath(); g.arc(m, m, r, 0, 6.2832); g.fillStyle = col; g.fill(); g.strokeStyle = '#0d1319'; g.stroke(); const ink = LIGHT[String(col).toLowerCase()] ? '#10171e' : '#fff'; if (U.icons[ic]) U.draw(g, ic, m, m, s * .64, ink); else { const t = [...String(ic)].slice(0, 2).join(''); g.fillStyle = ink; g.font = `700 ${Math.round(s * (t.length > 1 && t.charCodeAt(0) < 256 ? .5 : t.length > 1 ? .42 : .62))}px ${U.font.ui}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, m, m + s * .04); } return c;
  };
  const put = (g, c, x, y) => g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
  const tri = (g, x, y, up, s, col) => { g.beginPath(); g.moveTo(x, y + (up ? -s : s)); g.lineTo(x + s, y + (up ? s * .7 : -s * .7)); g.lineTo(x - s, y + (up ? s * .7 : -s * .7)); g.closePath(); g.fillStyle = col; g.strokeStyle = '#0d1319'; g.lineWidth = Math.max(1.5, s * .45); g.stroke(); g.fill(); };

  /* ================================================================ 4. drawing */
  const pt = { x: 0, y: 0, z: 0 }; const view = o => { const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), k = o.scale; o.a = c * k; o.b = -s * k; o.c = s * k; o.d = c * k; o.px = o.x + o.w * (o.ax === undefined ? .5 : o.ax); o.py = o.y + o.h * (o.ay === undefined ? .5 : o.ay); };
  M.toWorld = (o, sx, sy) => { const x = sx - o.px, y = sy - o.py, k2 = o.scale * o.scale; return [o.cx + (o.a * x + o.b * y) / k2, o.cz + (o.c * x + o.d * y) / k2]; };
  const SX = M.sx = (o, x, z) => o.px + (x - o.cx) * o.a + (z - o.cz) * o.c, SY = M.sy = (o, x, z) => o.py + (x - o.cx) * o.b + (z - o.cz) * o.d;
  /* 0 = not on the map, 1 = dot, 2 = dot and field of view */
  const guardShown = (g, f) => { const L = BY.law; if (!g || g.out === false || g.state === 'office' || g.state === 'home' || !isFinite(g.x)) return 0; const d = Math.hypot(g.x - Pl.body.x, g.z - Pl.body.z), same = BY.rt.floorOf(g.y) === f; if (L.stars > 0) return same || d < 25 ? 2 : 1; if (g.active || g.aware > .05 || L.mode === 'warn') return 2; if (same && d < 24 && (G.night > .4 || Pl.crouched || (BY.missions && BY.missions.active))) return 2; return same && d < 14 ? 1 : 0; };
  M.draw = function (g, o) {
    view(o); const f = o.floor, pal = o.pal || 'dark', s = o.s || 1, ppm = o.ppm || PPM, P = PAL[pal], L = BY.law; o.hits = o.wantHits ? [] : null; g.save(); g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip(); g.fillStyle = pal === 'dark' ? '#1d262e' : '#cfd8d2'; g.fillRect(o.x, o.y, o.w, o.h);
    g.save(); g.transform(o.a, o.b, o.c, o.d, o.px, o.py); g.translate(-o.cx, -o.cz); g.imageSmoothingQuality = 'medium'; const W = B.x1 - B.x0, D = B.z1 - B.z0; if (f > 1) { g.globalAlpha = P.below; g.drawImage(layer(1, PPM, pal), B.x0, B.z0, W, D); g.globalAlpha = 1; } if (o.from && o.from !== f && o.fk < 1) { g.drawImage(layer(o.from, ppm, pal), B.x0, B.z0, W, D); g.globalAlpha = o.fk; } g.drawImage(layer(f, ppm, pal), B.x0, B.z0, W, D); g.globalAlpha = 1;
    if (o.guards !== false && L && L.area && L.stars > 0 && Math.abs((L.area.y === undefined ? FY[f] : L.area.y) - FY[f]) < 2.6) { g.beginPath(); g.arc(L.area.x, L.area.z, L.area.r || 8, 0, 6.2832); g.fillStyle = 'rgba(255,60,50,.16)'; g.fill(); g.strokeStyle = 'rgba(255,80,70,.75)'; g.lineWidth = 2 * s / o.scale; g.stroke(); }
    /* the way: parts on other storeys are faint */
    const r = M.route; if (r && r.length > 1 && o.route !== false) { g.lineJoin = g.lineCap = 'round'; for (let same = 0; same < 2; same++) for (let pass = 0; pass < 2; pass++) { let on = false; g.beginPath(); for (let i = Math.max(0, M.routeAt - 1); i < r.length - 1; i++) { const a = i === M.routeAt - 1 ? Pl.body : r[i], b = r[i + 1], sm = BY.rt.floorOf((a.y + b.y) / 2 + .3) === f ? 1 : 0; if (sm !== same) { on = false; continue; } if (!on) { g.moveTo(a.x, a.z); on = true; } g.lineTo(b.x, b.z); } g.globalAlpha = same ? 1 : .3; g.strokeStyle = pass ? M.routeCol : 'rgba(10,15,20,.75)'; g.lineWidth = (pass ? 4.2 : 7) * s / o.scale; g.stroke(); } g.globalAlpha = 1; }
    if (o.guards !== false && L && L.guards) for (const q of L.guards) { if (guardShown(q, f) < 2 || BY.rt.floorOf(q.y) !== f) continue; const c = q.cone || { a: .6, r: 9 }, hot = q.active || q.sees, a = q.yaw - Math.PI / 2, col = hot ? '255,64,54' : q.aware > .25 ? '255,205,40' : '120,190,255', gr = g.createRadialGradient(q.x, q.z, 0, q.x, q.z, c.r); g.beginPath(); g.moveTo(q.x, q.z); g.arc(q.x, q.z, c.r, a - c.a, a + c.a); g.closePath(); gr.addColorStop(0, `rgba(${col},.62)`); gr.addColorStop(1, `rgba(${col},.08)`); g.fillStyle = gr; g.fill(); }
    g.restore();

    /* names and room numbers (big maps) */
    if (o.labels) {
      const used = []; const put2 = (t, x, z, px, font, col, halo, must) => { const X = SX(o, x, z), Y = SY(o, x, z); if (X < o.x - 60 || X > o.x + o.w + 60 || Y < o.y || Y > o.y + o.h) return; px = Math.round(px * s); g.font = font.replace('$', px); const w = g.measureText(t).width / 2 + 3 * s, h = px * .62; if (!must) for (const q of used) if (Math.abs(q[0] - X) < q[2] + w && Math.abs(q[1] - Y) < q[3] + h) return; used.push([X, Y, w, h]); g.lineJoin = 'round'; g.lineWidth = 4.5 * s; g.strokeStyle = halo; g.strokeText(t, X, Y); g.fillStyle = col; g.fillText(t, X, Y); }; g.textAlign = 'center'; g.textBaseline = 'middle'; const dk = pal === 'dark';
      for (const l of getLabels()) if (l.f === f && l.a * o.scale > 90) put2(l.t, l.x, l.z, clamp(15 + o.scale * .42, 17, 27), `400 $px ${U.font.hand}`, dk ? '#f6f1e0' : '#12384f', dk ? 'rgba(15,22,29,.85)' : 'rgba(255,255,255,.92)');
      if (f < 4 && o.scale > 7) for (const q of PL.rooms) if (q.floor === f) { const [x0, x1] = roomRect(q), me = q.no === 217; put2(me ? '217 我的寢室' : q.name || String(q.no), (x0 + x1) / 2, (q.z0 + q.z1) / 2, me ? 15 : 14, `700 $px ${U.font.num}`, dk ? (me ? '#ffe27a' : '#b7c6d0') : me ? '#7a4d00' : '#5b6d79', dk ? 'rgba(20,28,36,.6)' : 'rgba(255,255,255,.7)', me); }
    }
    if (o.icons) { const far = o.icons === 'far', z = far ? 13 : Math.min(24, 13 + o.scale * .55); for (const q of getIcons()) if (q.f === f) { if (far && !/vending|water|washer/.test(q.t)) continue; const X = SX(o, q.x, q.z), Y = SY(o, q.x, q.z); if (X < o.x - 9 || X > o.x + o.w + 9 || Y < o.y - 9 || Y > o.y + o.h + 9) continue; put(g, far ? sprite(q.ic, 'rgba(235,243,248,.72)', Math.round(z * s), 'ghost') : sprite(q.ic, pal === 'dark' ? '#7fa9c4' : '#3e7ea3', Math.round(z * s)), X, Y); if (o.hits) o.hits.push({ X, Y, r: z * s * .6, label: q.label + (q.n > 1 ? '（' + q.n + (q.t === 'shower' ? ' 間' : ' 台') + '）' : ''), x: q.x, y: q.y, z: q.z }); } }

    /* vehicles standing around, people of the law, blips */
    const V = BY.vehicles && BY.vehicles.list; if (V && o.vehicles !== false) for (const v of (V.values ? V.values() : V)) { if (!v || v === BY.vehicles.current || v.gone || v.removed || BY.rt.floorOf(v.y) !== f) continue; const X = SX(o, v.x, v.z), Y = SY(o, v.x, v.z); if (X < o.x || X > o.x + o.w || Y < o.y || Y > o.y + o.h) continue; put(g, sprite(v.kind === 'van' ? 'van' : v.kind === 'escooter' ? 'scooter' : 'bike', pal === 'dark' ? '#d5e2ea' : '#385061', Math.round((v.kind === 'bike' ? 13 : 19) * s), 'ghost'), X, Y); }
    const m = (o.pad || 13) * s, x0 = o.x + m, x1 = o.x + o.w - m, y0 = o.y + m, y1 = o.y + o.h - m; const spot = (q, ic, col, size, clampIt, label, ref) => { let X = SX(o, q.x, q.z), Y = SY(o, q.x, q.z); const out = X < x0 || X > x1 || Y < y0 || Y > y1; if (out) { if (!clampIt) return; const cx = o.px, cy = o.py, dx = X - cx, dy = Y - cy, k = Math.min(dx > 0 ? (x1 - cx) / dx : dx < 0 ? (x0 - cx) / dx : 9, dy > 0 ? (y1 - cy) / dy : dy < 0 ? (y0 - cy) / dy : 9); X = cx + dx * k; Y = cy + dy * k; } put(g, sprite(ic, col, Math.round(size * s * (out ? .86 : 1))), X, Y); const fb = BY.rt.floorOf(q.y + .3); if (fb !== f) tri(g, X + size * s * .52, Y + (fb > f ? -1 : 1) * size * s * .42, fb > f, 4.4 * s, col); if (o.hits && label) o.hits.push({ X, Y, r: size * s * .65, label, x: q.x, y: q.y, z: q.z, blip: ref }); };
    if (o.guards !== false && L && L.guards) for (const q of L.guards) { const v = guardShown(q, f); if (v) spot(q, '', q.active ? '#ff4038' : '#5aa9f0', 15, L.stars > 0 && v > 1, q.name); }
    if (o.blips !== false) for (const b of H.blips.values()) { if (!U.at(b, pt)) { H.blips.delete(b.id); continue; } if (b.near && Math.hypot(pt.x - Pl.body.x, pt.z - Pl.body.z) > b.near) continue; const ic = b.icon === undefined || b.icon === null ? (b.route || b.big ? 'flag' : '') : String(b.icon); spot(pt, ic.length > 2 && !U.icons[ic] && !U.person(ic) ? 'flag' : ic, b.col, ic ? (b.big ? 27 : 23) : b.big ? 21 : 16, !b.near && !o.noClamp, b.label || (b.follow && b.follow.name) || '目標', b); }
    if (M.way && o.blips !== false) spot(M.way, 'pin', '#bb92ff', 24, !o.noClamp, '你的標記', M.way);

    /* you */
    if (o.me !== false && (BY.rt.floorOf(Pl.body.y) === f || o.meAlways)) { const X = SX(o, Pl.body.x, Pl.body.z), Y = SY(o, Pl.body.x, Pl.body.z), z = (o.meSize || 21) * s; g.save(); g.translate(X, Y); g.rotate(Pl.yaw - (o.rot || 0)); g.beginPath(); g.moveTo(0, -z * .62); g.lineTo(z * .46, z * .5); g.lineTo(0, z * .26); g.lineTo(-z * .46, z * .5); g.closePath(); g.lineJoin = 'round'; g.lineWidth = z * .26; g.strokeStyle = '#0d1319'; g.stroke(); g.fillStyle = pal === 'dark' ? '#fff' : '#e3262f'; g.fill(); g.restore(); if (o.hits) o.hits.push({ X, Y, r: z * .6, label: '你在這裡', x: Pl.body.x, y: Pl.body.y, z: Pl.body.z, me: true }); }
    g.restore();
  };
  M.hit = (o, x, y) => { let b = null, d = 1e9; for (const h of o.hits || []) { const q = Math.hypot(h.X - x, h.Y - y); if (q < h.r + 4 * (o.s || 1) && q - (h.blip ? 9 : 0) < d) { d = q - (h.blip ? 9 : 0); b = h; } } return b; };

  /* ================================================================ 5. the way to the goal */
  M.routeAt = 0; M.routeCol = '#f8c91a'; let rq = null, rt = 0, goal = null, gx = 0, gy = 0, gz = 0; const setRoute = p => { M.route = p && p.length > 1 ? p : null; M.routeAt = 1; M.routeLen = p && p.len || 0; }, ALL = { keys: () => true, first: true };
  const target = () => { let b = null; for (const q of H.blips.values()) if (q.route && (!b || q.born > b.born)) b = q; return b || M.way; };
  const routeTick = dr => {
    const t = target(); rt -= dr; if (!t || !BY.nav || !BY.nav.ready || !U.at(t, pt)) { if (M.route) setRoute(null); goal = null; return; } M.routeCol = t === M.way ? '#bb92ff' : t.col || '#f8c91a'; const b = Pl.body, r = M.route;
    if (r) { /* go on along the line; far off it: ask again */ let bi = M.routeAt, bd = 1e9; for (let i = Math.max(1, M.routeAt - 1); i < Math.min(r.length, M.routeAt + 9); i++) { const p = r[i - 1], q = r[i], ex = q.x - p.x, ez = q.z - p.z, k = sat(((b.x - p.x) * ex + (b.z - p.z) * ez) / (ex * ex + ez * ez || 1)), d = Math.hypot(p.x + ex * k - b.x, p.z + ez * k - b.z) + Math.abs((p.y + q.y) / 2 - b.y) * .8; if (d < bd - .02) { bd = d; bi = i; } } M.routeAt = bi; if (bd > 3.2 && rt > .5) rt = .5; }
    const moved = Math.hypot(gx - pt.x, gz - pt.z) + Math.abs(gy - pt.y) > 1.6; if (goal !== t.id || (moved && rt < 2.4) || rt <= 0) { if (rq && goal === t.id) return; if (rq && rq.cancel) rq.cancel(); rq = null; if (goal !== t.id) setRoute(null); const id = goal = t.id; gx = pt.x; gy = pt.y; gz = pt.z; rt = 4; const from = { x: b.x, y: b.y, z: b.z }, to = { x: gx, y: gy, z: gz }, done = p => { rq = null; if (goal === id) setRoute(p); }; if (BY.nav.ask) rq = BY.nav.ask(from, to, ALL, done); else done(BY.nav.path(from, to)); }
  };
  M.waypoint = p => { M.way = p ? { id: '_way', x: p.x, y: p.y === undefined ? FY[M.floor] : p.y, z: p.z, col: '#bb92ff' } : null; rt = 0; goal = null; H.marker('_way', M.way ? { x: M.way.x, y: M.way.y, z: M.way.z, r: .7, color: '#bb92ff', point: true } : null); BY.emit('waypoint', M.way); };

  /* ================================================================ 6. radar */
  const o = { x: 0, y: 0, w: 0, h: 0, cx: 0, cz: 0, scale: 8, rot: 0, floor: 1, from: 0, fk: 1, ay: .64, s: 1, icons: 'far', pal: 'dark' }; let cv = null, g = null, zoom = 26, fText = '', flash = '', still = 0, lx = 0, lz = 0, ly = 0, tick = 0;
  const radar = dr => {
    const E = U.E; if (!cv) { cv = U.radar; if (!cv) return; g = cv.getContext('2d', { alpha: false }); } const b = Pl.body, on = G.settings.minimap !== false; if (on !== E.rOn) { E.rOn = on; E.radar.style.display = on ? '' : 'none'; }
    const f = BY.rt.floorOf(b.y); if (f !== M.floor) { o.from = M.floor; o.fk = 0; M.floor = f; } o.fk = Math.min(1, o.fk + dr * 5); const L = BY.law, n = L ? L.stars || 0 : 0, fl = !n ? '' : L.seen || !(L.search > 0) ? 'on' : 'slow'; if (fl !== flash) { flash = fl; E.flash.className = 'rflash ' + fl; }
    const out = f === 1 && outside(b.x, b.z), t = out ? '戶外' : f === 4 ? (b.y > 9.5 && inLoop(WING, b.x, b.z) ? '4F' : '屋頂') : f + 'F'; if (t !== fText) { fText = t; E.floor.textContent = t; } if (!on) return;
    /* metres from bottom to top: farther at speed */
    const v = BY.vehicles && BY.vehicles.current, sp = v ? Math.abs(v.speed || 0) : Pl.speed, want = v ? 34 + Math.min(26, sp * 3) : Pl.sprinting ? 31 : out ? 30 : 25, q = U.s * Math.min(2, window.devicePixelRatio || 1), w = Math.round(336 * q), h = Math.round(216 * q); zoom = damp(zoom, want, 1.6, dr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    /* nothing moves: 15 pictures a second are enough */
    const mv = Math.abs(b.x - lx) + Math.abs(b.z - lz) + Math.abs(BY.wrapPi(Pl.yaw - ly)) > .0015; still = mv ? 0 : still + dr; lx = b.x; lz = b.z; ly = Pl.yaw; if (still > .3 && (tick++ & 3)) return;
    const turn = G.settings.radarRotate !== false; o.w = w; o.h = h; o.s = w / 336; o.cx = b.x; o.cz = b.z; o.scale = h / zoom; o.rot = turn ? Pl.yaw : 0; o.ay = turn ? .64 : .5; o.floor = f; M.draw(g, o);
    /* north */ const a = -o.rot, cx = o.px, cy = o.py, m = 12 * o.s, dx = Math.sin(a), dy = -Math.cos(a), k = Math.min(dx > 0 ? (w - m - cx) / dx : dx < 0 ? (m - cx) / dx : 1e9, dy > 0 ? (h - m - cy) / dy : dy < 0 ? (m - cy) / dy : 1e9), X = cx + dx * k, Y = cy + dy * k; g.font = `700 ${Math.round(14 * o.s)}px ${U.font.ui}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4 * o.s; g.lineJoin = 'round'; g.strokeStyle = '#0d1319'; g.strokeText('北', X, Y); g.fillStyle = '#f4f0e4'; g.fillText('北', X, Y);
  };
  G.system('map', 96, {
    init() { fit(); }, reset() { M.way = null; setRoute(null); goal = null; o.from = 0; o.fk = 1; }, save: () => ({ way: M.way && { x: M.way.x, y: M.way.y, z: M.way.z } }), load(s) { if (s && s.way) M.waypoint(s.way); },
    update(dt, dr) { if (!U.root || !U.root()) return; const t0 = performance.now(); if (G.state === 'play') { routeTick(dr); radar(dr); if (M.way) { const b = Pl.body, w = M.way; if (Math.hypot(b.x - w.x, b.z - w.z) < 1.9 && Math.abs(b.y - w.y) < 2.2) { M.waypoint(null); U.snd('marker'); H.toast('到了'); } } } M.ms += (performance.now() - t0 - M.ms) * .05; }
  });
  /* the first pictures are made while the loading screen is still up */
  BY.on('ready', () => { fit(); let f = 1; const next = () => { if (f > 4) return; try { layer(f++, PPM, 'dark'); } catch (e) { G.report('map', e); } setTimeout(next, 60); }; next(); }); BY.on('start', () => { rt = 0; zoom = 26; still = 0; });
})();
