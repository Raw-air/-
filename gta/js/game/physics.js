/* 碧苑 — collision world. Static colliders come from the builder (box / cyl / ramp / poly), moving ones are oriented boxes or cylinders.
   Characters are upright cylinders with a step height; thrown things are spheres. All units metres, y up.
   BY.phys.load(list)                          static colliders (world meta.colliders)
   h = BY.phys.addDyn({k:'box'|'cyl', x,y,z,hx,hy,hz,r,ry, tag, ref, solid:true})   change its fields freely, then call BY.phys.touch(h) ; removeDyn(h)
   BY.phys.move(body, dx, dz, dt)              body {x,y,z, r,h, step, vy, onGround, surf, ignore:handle|null}  -> body.hit = {nx,nz,c} | null (last wall touched)
   BY.phys.groundAt(x,z,yFrom,r[,ignore])      -> {y,surf,c,slope} highest walkable surface at or below yFrom (or null)
   BY.phys.ray(ox,oy,oz, dx,dy,dz, max[,opt])  -> {t,x,y,z,nx,ny,nz,surf,c} | null   opt {ignore, see:true (glass and 'see' colliders do not block), noDyn:true}
   BY.phys.los(ax,ay,az,bx,by,bz[,ignore])     free line of sight
   BY.phys.sphere(x,y,z,r[,ignore])            -> {nx,ny,nz,depth,c} | null deepest contact
   BY.phys.free(x,y,z,r,h)                     true when a standing cylinder fits */
(function () {
  'use strict';
  const BY = window.BY, CELL = 2, KEY = (i, k) => (i + 512) * 2048 + (k + 512);
  const P = BY.phys = { all: [], grid: new Map(), dyn: [], gdyn: new Map(), stamp: 1 };
  const bounds = c => {
    if (c.k === 'poly') { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const p of c.pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]); } return [a, d, b, e]; }
    if (c.k === 'cyl') return [c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r];
    const s = Math.abs(Math.sin(c.ry || 0)), k = Math.abs(Math.cos(c.ry || 0)), ex = c.hx * k + c.hz * s, ez = c.hx * s + c.hz * k; return [c.x - ex, c.z - ez, c.x + ex, c.z + ez];
  };
  const prep = c => { c.ry = c.ry || 0; c.cos = Math.cos(c.ry); c.sin = Math.sin(c.ry); if (c.k === 'poly') { c.lo = c.y0; c.hi = c.y1; c.loops = [c.pts].concat(c.holes || []); } else if (c.k === 'ramp') { c.lo = Math.min(c.yA, c.yB) - .22; c.hi = Math.max(c.yA, c.yB); } else { c.lo = c.y - c.hy; c.hi = c.y + c.hy; } c.bb = bounds(c); c.mark = 0; return c; };
  const insert = (g, c) => { const b = c.bb, l = []; for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let k = Math.floor(b[1] / CELL); k <= Math.floor(b[3] / CELL); k++) { const q = KEY(i, k); let a = g.get(q); if (!a) g.set(q, a = []); a.push(c); l.push(q); } c.cells = l; };
  const remove = (g, c) => { for (const q of c.cells || []) { const a = g.get(q), i = a ? a.indexOf(c) : -1; if (i >= 0) a.splice(i, 1); } c.cells = null; };
  P.load = function (list) { P.all = []; P.grid.clear(); for (const s of list) { const c = prep(Object.assign({}, s)); if (c.k !== 'poly' && c.k !== 'ramp' && !(c.hy > 0)) continue; P.all.push(c); insert(P.grid, c); } return P.all.length; };
  P.addDyn = function (o) { const c = prep(Object.assign({ k: 'box', hx: .1, hy: .1, hz: .1, r: .1, solid: true, isDyn: true }, o)); P.dyn.push(c); insert(P.gdyn, c); return c; };
  P.touch = function (c) { remove(P.gdyn, c); prep(c); insert(P.gdyn, c); };
  P.removeDyn = function (c) { remove(P.gdyn, c); const i = P.dyn.indexOf(c); if (i >= 0) P.dyn.splice(i, 1); };

  /* candidates in a circle/box region; reuses one array (do not keep it) */
  const cand = []; const collect = (x0, z0, x1, z1, noDyn) => { cand.length = 0; const m = ++P.stamp; for (let i = Math.floor(x0 / CELL), I = Math.floor(x1 / CELL); i <= I; i++) for (let k = Math.floor(z0 / CELL), K = Math.floor(z1 / CELL); k <= K; k++) { const q = KEY(i, k); let a = P.grid.get(q); if (a) for (const c of a) if (c.mark !== m) { c.mark = m; cand.push(c); } if (!noDyn && (a = P.gdyn.get(q))) for (const c of a) if (c.mark !== m && c.solid) { c.mark = m; cand.push(c); } } return cand; };
  P.query = (x0, z0, x1, z1) => collect(x0, z0, x1, z1).slice();
  const inLoop = (l, x, z) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const inPoly = (c, x, z) => { if (x < c.bb[0] || x > c.bb[2] || z < c.bb[1] || z > c.bb[3] || !inLoop(c.loops[0], x, z)) return false; for (let i = 1; i < c.loops.length; i++) if (inLoop(c.loops[i], x, z)) return false; return true; };
  const near = { x: 0, z: 0, d: 0 }; const nearEdge = (c, x, z) => { let bd = 1e18, bx = 0, bz = 0; for (const l of c.loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], ex = b[0] - a[0], ez = b[1] - a[1], t = BY.sat(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)), px = a[0] + ex * t, pz = a[1] + ez * t, d = (x - px) * (x - px) + (z - pz) * (z - pz); if (d < bd) { bd = d; bx = px; bz = pz; } } near.x = bx; near.z = bz; near.d = Math.sqrt(bd); return near; };
  const rampY = (c, lz) => c.yA + (c.yB - c.yA) * BY.sat((lz + c.hz) / (2 * c.hz));

  /* push a circle out of one collider in the horizontal plane. returns true and sets px,pz */
  const out = { x: 0, z: 0 }; const pushOut = (c, x, z, r, y0, y1) => {
    if (c.hi <= y0 || c.lo >= y1) return false;
    if (c.k === 'cyl') { const dx = x - c.x, dz = z - c.z, R = r + c.r, d2 = dx * dx + dz * dz; if (d2 >= R * R) return false; const d = Math.sqrt(d2); if (d < 1e-6) { out.x = R; out.z = 0; } else { const k = (R - d) / d; out.x = dx * k; out.z = dz * k; } return true; }
    if (c.k === 'poly') { const ins = inPoly(c, x, z), n = nearEdge(c, x, z); if (!ins && n.d >= r) return false; const dx = x - n.x, dz = z - n.z, d = n.d || 1e-6; if (ins) { const k = (n.d + r) / d; out.x = -dx * k; out.z = -dz * k; } else { const k = (r - n.d) / d; out.x = dx * k; out.z = dz * k; } return true; }
    const dx = x - c.x, dz = z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
    if (c.k === 'ramp') { const qz = BY.clamp(lz, -c.hz, c.hz), h = rampY(c, qz); if (h <= y0 || h - .22 >= y1) return false; }
    const qx = BY.clamp(lx, -c.hx, c.hx), qz = BY.clamp(lz, -c.hz, c.hz); let ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez; if (d2 >= r * r) return false;
    if (d2 > 1e-10) { const d = Math.sqrt(d2), k = (r - d) / d; ex *= k; ez *= k; } else { const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz); if (px < pz) { ex = (lx < 0 ? -1 : 1) * (px + r); ez = 0; } else { ez = (lz < 0 ? -1 : 1) * (pz + r); ex = 0; } }
    out.x = ex * c.cos + ez * c.sin; out.z = -ex * c.sin + ez * c.cos; return true;
  };

  const G = { y: 0, surf: null, c: null, slope: 0 };
  P.groundAt = function (x, z, yFrom, r, ignore) {
    let best = -1e9, bc = null, bs = 0; r = r || .05; const l = collect(x - r, z - r, x + r, z + r);
    for (const c of l) {
      if (c === ignore || c.lo > yFrom) continue; let h = c.hi, sl = 0;
      if (c.k === 'poly') { if (h > yFrom || h <= best || !(inPoly(c, x, z) || nearEdge(c, x, z).d < r * .6)) continue; }
      else if (c.k === 'cyl') { const dx = x - c.x, dz = z - c.z, R = c.r + r * .6; if (h > yFrom || h <= best || dx * dx + dz * dz > R * R) continue; }
      else { const dx = x - c.x, dz = z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos, m = r * .6; if (Math.abs(lx) > c.hx + m || Math.abs(lz) > c.hz + m) continue; if (c.k === 'ramp') { h = rampY(c, lz); sl = (c.yB - c.yA) / (2 * c.hz); } if (h > yFrom || h <= best) continue; }
      best = h; bc = c; bs = sl;
    }
    if (!bc) return null; G.y = best; G.surf = bc.surf || 'concrete'; G.c = bc; G.slope = bs; return G;
  };
  const headroom = (x, z, r, y, h, ignore) => { let lim = 1e9; for (const c of collect(x - r, z - r, x + r, z + r)) { if (c === ignore) continue; let lo = c.lo; if (c.k === 'ramp') { const dx = x - c.x, dz = z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos; if (Math.abs(lx) > c.hx || Math.abs(lz) > c.hz) continue; lo = rampY(c, lz) - .22; } else if (c.k === 'poly') { if (!inPoly(c, x, z)) continue; } else if (c.k === 'cyl') { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > c.r * c.r) continue; } else { const dx = x - c.x, dz = z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos; if (Math.abs(lx) > c.hx + r * .5 || Math.abs(lz) > c.hz + r * .5) continue; } if (lo > y + h * .5 && lo < lim) lim = lo; } return lim; };
  P.headroom = (x, z, y, r, h) => headroom(x, z, r || .25, y, h || 1.7);

  P.move = function (b, dx, dz, dt) {
    const r = b.r || .28, h = b.h || 1.75, step = b.step === undefined ? .32 : b.step; b.hit = null;
    const len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / (r * .6))); let x = b.x, z = b.z, y = b.y;
    for (let i = 0; i < n; i++) {
      x += dx / n; z += dz / n;
      for (let it = 0; it < 4; it++) {
        const l = collect(x - r, z - r, x + r, z + r); let any = false;
        for (const c of l) { if (c === b.ignore) continue; if (pushOut(c, x, z, r, y + (b.onGround === false ? .06 : step), y + h)) { x += out.x; z += out.z; any = true; const m = Math.hypot(out.x, out.z) || 1; b.hit = b._hit || (b._hit = {}); b.hit.nx = out.x / m; b.hit.nz = out.z / m; b.hit.c = c; } }
        if (!any) break;
      }
      if (b.onGround !== false && b.vy <= 0) { const g = P.groundAt(x, z, y + step + .01, r, b.ignore); if (g && g.y > y) y = g.y; else if (g && y - g.y < step) y = g.y; }
    }
    b.x = x; b.z = z;
    /* vertical */
    b.vy = b.vy || 0; b.vy -= 13.5 * dt; if (b.vy < -30) b.vy = -30; let ny = y + b.vy * dt; const g = P.groundAt(x, z, Math.max(y, ny) + (b.vy <= 0 ? step * .5 : 0) + .02, r, b.ignore);
    b.landed = 0; if (b.vy > 0) { const lim = headroom(x, z, r, y, h, b.ignore); if (ny + h > lim) { ny = Math.max(y, lim - h); b.vy = 0; } b.onGround = false; }
    else if (g && ny <= g.y + (b.onGround ? step * .5 : .001)) { if (!b.onGround) b.landed = -b.vy; ny = g.y; b.vy = 0; b.onGround = true; b.surf = g.surf; b.slope = g.slope; b.floor = g.c; }
    else b.onGround = false;
    b.y = ny; if (b.y < -20) { b.y = 2; b.vy = 0; b.fell = true; }
    return b;
  };
  P.free = function (x, y, z, r, h) { for (const c of collect(x - r, z - r, x + r, z + r)) if (pushOut(c, x, z, r, y + .32, y + h)) return false; return true; };

  /* ---- rays ---- */
  const HR = { t: 0, nx: 0, ny: 0, nz: 0 };
  const rayC = (c, ox, oy, oz, dx, dy, dz, max) => {
    if (c.k === 'poly') {
      let best = max, hit = false; if (Math.abs(dy) > 1e-7) for (const [Y, s] of [[c.hi, 1], [c.lo, -1]]) { if (dy * s >= 0) continue; const t = (Y - oy) / dy; if (t > 1e-4 && t < best && inPoly(c, ox + dx * t, oz + dz * t)) { best = t; HR.nx = 0; HR.ny = s; HR.nz = 0; hit = true; } }
      for (const l of c.loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const t = ((a[0] - ox) * ez - (a[1] - oz) * ex) / den, u = ((a[0] - ox) * dz - (a[1] - oz) * dx) / den; if (t > 1e-4 && t < best && u >= 0 && u <= 1) { const y = oy + dy * t; if (y >= c.lo && y <= c.hi) { best = t; const m = Math.hypot(ex, ez) || 1; let nx = ez / m, nz = -ex / m; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } HR.nx = nx; HR.ny = 0; HR.nz = nz; hit = true; } } }
      HR.t = best; return hit;
    }
    const X = ox - c.x, Z = oz - c.z;
    if (c.k === 'cyl') { const a = dx * dx + dz * dz, b = X * dx + Z * dz, q = X * X + Z * Z - c.r * c.r; let best = max, hit = false; if (a > 1e-9) { const D = b * b - a * q; if (D > 0) { const t = (-b - Math.sqrt(D)) / a; if (t > 1e-4 && t < best) { const y = oy + dy * t; if (y >= c.lo && y <= c.hi) { best = t; HR.nx = (X + dx * t) / c.r; HR.ny = 0; HR.nz = (Z + dz * t) / c.r; hit = true; } } } } if (Math.abs(dy) > 1e-7) { const Y = dy < 0 ? c.hi : c.lo, t = (Y - oy) / dy; if (t > 1e-4 && t < best) { const px = X + dx * t, pz = Z + dz * t; if (px * px + pz * pz < c.r * c.r) { best = t; HR.nx = 0; HR.ny = dy < 0 ? 1 : -1; HR.nz = 0; hit = true; } } } HR.t = best; return hit; }
    const lx = X * c.cos - Z * c.sin, lz = X * c.sin + Z * c.cos, vx = dx * c.cos - dz * c.sin, vz = dx * c.sin + dz * c.cos;
    if (c.k === 'ramp') { const s = (c.yB - c.yA) / (2 * c.hz), base = (c.yA + c.yB) / 2; let best = max, hit = false; for (const [off, sg] of [[0, 1], [-.22, -1]]) { const den = dy - s * vz; if (den * sg >= 0) continue; const t = (base + off + s * lz - oy) / den; if (t > 1e-4 && t < best && Math.abs(lx + vx * t) <= c.hx && Math.abs(lz + vz * t) <= c.hz) { best = t; const m = Math.hypot(1, s), nz = -s / m * sg; HR.ny = sg / m; HR.nx = nz * c.sin; HR.nz = nz * c.cos; hit = true; } } HR.t = best; return hit; }
    /* oriented box: slabs */
    let t0 = -1e9, t1 = max, ax = 0, sg = 0; const o = [lx, oy - (c.lo + c.hi) / 2, lz], v = [vx, dy, vz], hh = [c.hx, (c.hi - c.lo) / 2, c.hz];
    for (let i = 0; i < 3; i++) { if (Math.abs(v[i]) < 1e-9) { if (Math.abs(o[i]) > hh[i]) return false; continue; } let a = (-hh[i] - o[i]) / v[i], b = (hh[i] - o[i]) / v[i], s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; ax = i; sg = s; } if (b < t1) t1 = b; if (t0 > t1) return false; }
    if (t0 < 1e-4 || t0 >= max) return false; HR.t = t0; HR.nx = HR.ny = HR.nz = 0; if (ax === 1) HR.ny = sg; else if (ax === 0) { HR.nx = sg * c.cos; HR.nz = -sg * c.sin; } else { HR.nx = sg * c.sin; HR.nz = sg * c.cos; } return true;
  };
  const RES = {}; P.ray = function (ox, oy, oz, dx, dy, dz, max, opt) {
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const ig = opt && opt.ignore, see = opt && opt.see, m = ++P.stamp; let best = max === undefined ? 100 : max, bc = null, nx = 0, ny = 0, nz = 0;
    let i = Math.floor(ox / CELL), k = Math.floor(oz / CELL); const si = dx > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1, ti = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e18, tk = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e18; let tx = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (i + 1) * CELL : i * CELL) - ox) / dx : 1e18, tz = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (k + 1) * CELL : k * CELL) - oz) / dz : 1e18, t = 0;
    const test = a => { for (const c of a) { if (c.mark === m) continue; c.mark = m; if (c === ig || (c.isDyn && !c.solid) || (see && (c.see || c.surf === 'glass'))) continue; if (Array.isArray(ig) && ig.indexOf(c) >= 0) continue; if (rayC(c, ox, oy, oz, dx, dy, dz, best)) { best = HR.t; bc = c; nx = HR.nx; ny = HR.ny; nz = HR.nz; } } };
    for (let guard = 0; guard < 400 && t <= best; guard++) { const q = KEY(i, k), a = P.grid.get(q), b = opt && opt.noDyn ? null : P.gdyn.get(q); if (a) test(a); if (b) test(b); if (tx < tz) { t = tx; tx += ti; i += si; } else { t = tz; tz += tk; k += sk; } }
    if (!bc) return null; RES.t = best; RES.x = ox + dx * best; RES.y = oy + dy * best; RES.z = oz + dz * best; RES.nx = nx; RES.ny = ny; RES.nz = nz; RES.surf = bc.surf || 'concrete'; RES.c = bc; return RES;
  };
  P.los = function (ax, ay, az, bx, by, bz, ignore) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return d < .01 || !P.ray(ax, ay, az, dx, dy, dz, d - .02, { ignore, see: true }); };

  /* sphere against everything: deepest contact */
  const SR = {}; P.sphere = function (x, y, z, r, ignore) {
    let best = 0, bc = null, nx = 0, ny = 0, nz = 0; const set = (d, a, b, c, col) => { if (d > best) { best = d; nx = a; ny = b; nz = c; bc = col; } };
    for (const c of collect(x - r, z - r, x + r, z + r)) {
      if (c === ignore || c.lo > y + r || c.hi < y - r) continue;
      if (c.k === 'poly') { const ins = inPoly(c, x, z), n = nearEdge(c, x, z); if (ins) { const up = c.hi - y, dn = y - c.lo; if (up < dn) set(up + r, 0, 1, 0, c); else set(dn + r, 0, -1, 0, c); } else { const dy = y > c.hi ? y - c.hi : y < c.lo ? y - c.lo : 0, ex = x - n.x, ez = z - n.z, d = Math.hypot(ex, dy, ez); if (d < r && d > 1e-6) set(r - d, ex / d, dy / d, ez / d, c); } continue; }
      const X = x - c.x, Z = z - c.z;
      if (c.k === 'cyl') { const d = Math.hypot(X, Z), dy = y > c.hi ? y - c.hi : y < c.lo ? y - c.lo : 0, e = Math.max(0, d - c.r), m = Math.hypot(e, dy); if (m > r) continue; if (m > 1e-6) set(r - m, X / (d || 1) * e / m, dy / m, Z / (d || 1) * e / m, c); else set(r + Math.min(c.r - d, c.hi - y), c.r - d < c.hi - y ? X / (d || 1) : 0, c.r - d < c.hi - y ? 0 : 1, c.r - d < c.hi - y ? Z / (d || 1) : 0, c); continue; }
      const lx = X * c.cos - Z * c.sin, lz = X * c.sin + Z * c.cos;
      if (c.k === 'ramp') { if (Math.abs(lx) > c.hx + r * .5 || Math.abs(lz) > c.hz) continue; const s = (c.yB - c.yA) / (2 * c.hz), m = Math.hypot(1, s), d = (y - rampY(c, lz)) / m; if (d < r && d > -.3) { const q = -s / m; set(r - d, q * c.sin, 1 / m, q * c.cos, c); } continue; }
      const cy = (c.lo + c.hi) / 2, hy = (c.hi - c.lo) / 2, ly = y - cy, qx = BY.clamp(lx, -c.hx, c.hx), qy = BY.clamp(ly, -hy, hy), qz = BY.clamp(lz, -c.hz, c.hz), ex = lx - qx, ey = ly - qy, ez = lz - qz, d = Math.hypot(ex, ey, ez); if (d > r) continue;
      if (d > 1e-6) set(r - d, (ex * c.cos + ez * c.sin) / d, ey / d, (-ex * c.sin + ez * c.cos) / d, c); else { const px = c.hx - Math.abs(lx), py = hy - Math.abs(ly), pz = c.hz - Math.abs(lz); if (py <= px && py <= pz) set(py + r, 0, ly < 0 ? -1 : 1, 0, c); else if (px < pz) { const s = lx < 0 ? -1 : 1; set(px + r, s * c.cos, 0, -s * c.sin, c); } else { const s = lz < 0 ? -1 : 1; set(pz + r, s * c.sin, 0, s * c.cos, c); } }
    }
    if (!bc) return null; SR.nx = nx; SR.ny = ny; SR.nz = nz; SR.depth = best; SR.c = bc; return SR;
  };
})();
