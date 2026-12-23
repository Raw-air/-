/* 碧苑 — navigation: a walkable graph of the whole site (all storeys, stairs, yard), made from the static colliders of BY.phys. (owner: npc)
   BY.nav.ready
   BY.nav.path(from, to[, opt])        -> [{x,y,z}...] | null   synchronous (0.1-4 ms). The array also has .len (metres) .cum [metres at each point] .doors [{door, s}]
        from/to: {x,y,z} (feet), a mark, an npc or BY.player ; opt {maxCost, maxNodes, keys: door => true if the walker can open a locked door, exact: false = end on the grid}
   BY.nav.ask(from, to, opt, cb)       -> {cancel()}   the same search, queued and spread over frames; cb(path|null). Crowds use this one
   BY.nav.nearest(x,y,z[, opt])        -> {x,y,z,n} | null      opt {max: 1.8 m, clr: least clearance, any: also isolated places, see: straight view to the point}
   BY.nav.random(x,y,z,r[, sameFloor]) -> {x,y,z} | null        a comfortable place to stand, reachable
   BY.nav.dist(a, b)                   -> metres on foot (Infinity = no way) ; BY.nav.est(a, b) -> fast lower estimate (no search)
   BY.nav.node(x,y,z[, opt])           -> node number or -1 ; .at(x,y,z) node of this very cell or -1 ; .clear(x,y,z) clearance in metres (0 = at a wall, -1 = not walkable)
   BY.nav.block(key, {x,y,z,r[,cost]}|null)   mark a place as expensive (barricade, wet floor...)
   BY.nav.doorways()                   cuts the openings of the room doors (door_<no>) into wall colliders that are closed there ; runs by itself at the start, before the graph is made
   BY.nav.debug(on)                    coloured graph around the camera and the current paths
   BY.nav.export() -> ArrayBuffer      for the packer: store it as data/nav.bin and set BY.gfx.meta.nav = 'data/nav.bin' (then it is loaded at the start; it is checked against the colliders, and built anew when it does not fit ; ?nav=build ignores it) ; BY.nav.import(buf) -> bool ; BY.nav.build() -> promise

   How it works: columns of 0.30 m; a node is a place where a person (radius .21, height 1.66) can stand. Blocked cell centres are retried 10 cm to the side, so that narrow
   doors never close up. Links go to the 8 neighbours (steps up to .34 m, ramps). Clearance = distance to the next obstacle or edge; walking close to walls costs more, therefore paths
   stay in the middle. A* with eight landmarks (exact distances from far corners) as heuristic: it only looks at places near the final way, also over several storeys. */
(function () {
  'use strict';
  const BY = window.BY, P = BY.phys, G = BY.game;
  const C = .3, R = .21, H = 1.66, STEP = .34, DIAG = C * Math.SQRT2, NLAND = 8;
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1];
  const N = BY.nav = { ready: false, C, R, n: 0, stats: {}, budget: 1.1 };
  let x0 = 0, z0 = 0, nx = 0, nz = 0, n = 0;                                    // grid origin and size, number of nodes
  let first = null, col = null, X, Y, Z, L, clr, W, comp, door, tight, extra;   // per column: first node ; per node: column, position, 8 links, clearance, cost weight, component, door number, extra cost
  let doors = [], land = [], csize = [], main = 0, S1 = null, S2 = null, hash = 0;

  /* ================================================================ build */
  const now = () => performance.now();
  const grow = (a, m) => { const b = new a.constructor(m); b.set(a); return b; };
  const segRect = (a, b, r0, r1, r2, r3) => { /* does the segment touch the rectangle? */ let t0 = 0, t1 = 1; const dx = b[0] - a[0], dz = b[1] - a[1]; for (const [p, q] of [[-dx, a[0] - r0], [dx, r2 - a[0]], [-dz, a[1] - r1], [dz, r3 - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return false; } else { const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return true; };
  const inLoop = (l, x, z) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const inPoly = (c, x, z) => { if (!inLoop(c.loops[0], x, z)) return false; for (let i = 1; i < c.loops.length; i++) if (inLoop(c.loops[i], x, z)) return false; return true; };
  const edge2 = (c, x, z) => { let bd = 1e18; for (const l of c.loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], ex = b[0] - a[0], ez = b[1] - a[1], t = BY.sat(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)), px = x - a[0] - ex * t, pz = z - a[1] - ez * t, d = px * px + pz * pz; if (d < bd) bd = d; } return bd; };
  /* k: 0 box, 1 cylinder, 2 ramp, 3 polygon crossing this bucket, 4 polygon covering the whole bucket */
  const rec = c => c.k === 'poly' ? { k: 3, lo: c.lo, hi: c.hi, c } : { k: c.k === 'cyl' ? 1 : c.k === 'ramp' ? 2 : 0, lo: c.lo, hi: c.hi, x: c.x, z: c.z, cos: c.cos, sin: c.sin, hx: c.hx, hz: c.hz, r: c.r, yA: c.yA, yB: c.yB, c };
  const rampH = (q, lz) => q.yA + (q.yB - q.yA) * BY.sat((lz + q.hz) / (2 * q.hz));
  /* height of the surface of q under (x,z), or -1e9 */
  const top = (q, x, z) => {
    if (q.k === 4) return q.hi; const m = R * .6; if (q.k === 3) return inPoly(q.c, x, z) || edge2(q.c, x, z) < m * m ? q.hi : -1e9;
    const dx = x - q.x, dz = z - q.z; if (q.k === 1) { const r = q.r + m; return dx * dx + dz * dz <= r * r ? q.hi : -1e9; }
    const lx = dx * q.cos - dz * q.sin, lz = dx * q.sin + dz * q.cos; if (lx > q.hx + m || lx < -q.hx - m || lz > q.hz + m || lz < -q.hz - m) return -1e9; return q.k === 2 ? rampH(q, lz) : q.hi;
  };
  /* is a person standing at (x,y,z) blocked by one of the colliders in l? */
  const hitQ = (q, x, z, a, b, r) => {
    if (q.hi <= a || q.lo >= b) return false; if (q.k === 4) return true; if (q.k === 3) return inPoly(q.c, x, z) || edge2(q.c, x, z) < r * r;
    const dx = x - q.x, dz = z - q.z; if (q.k === 1) { const s = r + q.r; return dx * dx + dz * dz < s * s; }
    const lx = dx * q.cos - dz * q.sin, lz = dx * q.sin + dz * q.cos, qz = lz < -q.hz ? -q.hz : lz > q.hz ? q.hz : lz; if (q.k === 2) { const h = rampH(q, qz); if (h <= a || h - .22 >= b) return false; }
    const ex = lx < -q.hx ? lx + q.hx : lx > q.hx ? lx - q.hx : 0, ez = lz - qz; return ex * ex + ez * ez < r * r;
  };
  const blocked = (l, x, z, y, r) => { const a = y + STEP, b = y + H; for (let i = 0; i < l.length; i++) if (hitQ(l[i], x, z, a, b, r)) return true; return false; };
  const ground = (l, x, z, yFrom) => { let best = -1e9; for (let i = 0; i < l.length; i++) { const q = l[i]; if (q.lo > yFrom) continue; const h = top(q, x, z); if (h <= yFrom && h > best) best = h; } return best; };
  const checksum = () => { let h = 2166136261; const f = v => { h = Math.imul(h ^ Math.round(v * 100), 16777619); }; for (const c of P.all) { f(c.lo); f(c.hi); f(c.bb[0]); f(c.bb[1]); f(c.bb[2]); f(c.bb[3]); } f(P.all.length); return h >>> 0; };

  /* Rooms that can be entered: the corridor walls of the level are one closed collider behind the leaves of these doors, too. Nothing happens where the level has the opening already */
  N.doorways = function () {
    const rt = BY.rt; let k = 0; if (!rt || !rt.doors || !P.all.length) return 0; const l = P.all.slice(); for (const D of rt.doors.values()) {
      const e = D.e; if (!/^door_\d/.test(D.id || '') || !e) continue; const lz = Math.abs(Math.cos(e.ry || 0)) < .1, lx = Math.abs(Math.sin(e.ry || 0)) < .1, w = (D.w || .84) / 2 + .03, top = e.y + (D.h || 2.06); if (!lz && !lx) continue;
      for (let i = l.length - 1; i >= 0; i--) {
        const c = l[i]; if (c.k && c.k !== 'box' || c.see) continue; const s = Math.abs(Math.sin(c.ry || 0)), q = Math.abs(Math.cos(c.ry || 0)); if (s * q > .01) continue; const ex = c.hx * q + c.hz * s, ez = c.hx * s + c.hz * q, thick = lz ? ex : ez, half = lz ? ez : ex, d = lz ? D.z : D.x, m = lz ? c.z : c.x;
        if (thick > .22 || half < .6 || Math.abs(e.y + 1 - c.y) > c.hy || Math.abs(lz ? D.x - c.x : D.z - c.z) > thick + .12 || Math.abs(d - m) > half) continue;
        const cut = (a, b, y0, y1) => { if (b - a > .02 && y1 - y0 > .02) l.push(Object.assign({}, c, { ry: 0, hx: lz ? ex : (b - a) / 2, hz: lz ? (b - a) / 2 : ez, x: lz ? c.x : (a + b) / 2, z: lz ? (a + b) / 2 : c.z, y: (y0 + y1) / 2, hy: (y1 - y0) / 2 })); }, y0 = c.y - c.hy, y1 = c.y + c.hy;
        l.splice(i, 1); cut(m - half, d - w, y0, y1); cut(d + w, m + half, y0, y1); cut(Math.max(m - half, d - w), Math.min(m + half, d + w), Math.max(y0, top), y1); k++;
      }
    } if (k) P.load(l); return N.stats.doorways = k;
  };

  function* build() {
    const t0 = now(), all = P.all, LIM = [-46, -36, 50, 76], M = R + .16, BC = 6; hash = checksum();
    let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (const c of all) { ax = Math.min(ax, c.bb[0]); az = Math.min(az, c.bb[1]); bx = Math.max(bx, c.bb[2]); bz = Math.max(bz, c.bb[3]); }
    if (!all.length) { ax = az = -1; bx = bz = 1; } ax = Math.max(ax, LIM[0]); az = Math.max(az, LIM[1]); bx = Math.min(bx, LIM[2]); bz = Math.min(bz, LIM[3]);
    x0 = Math.floor(ax / C) * C; z0 = Math.floor(az / C) * C; nx = Math.ceil((bx - x0) / C) + 1; nz = Math.ceil((bz - z0) / C) + 1;
    /* buckets of 6 x 6 columns with the colliders that matter there */
    const bn = Math.ceil(nx / BC), bm = Math.ceil(nz / BC), S = BC * C, lists = new Array(bn * bm);
    for (const c of all) {
      const i0 = Math.max(0, Math.floor((c.bb[0] - M - x0) / S)), i1 = Math.min(bn - 1, Math.floor((c.bb[2] + M - x0) / S)), k0 = Math.max(0, Math.floor((c.bb[1] - M - z0) / S)), k1 = Math.min(bm - 1, Math.floor((c.bb[3] + M - z0) / S)), q = rec(c);
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        let e = q; if (q.k === 3) { const rx = x0 + i * S - M, rz = z0 + k * S - M, sx = rx + S + 2 * M, sz = rz + S + 2 * M; let cut = false; for (const l of c.loops) { for (let p = 0, o = l.length - 1; p < l.length && !cut; o = p++) cut = segRect(l[o], l[p], rx, rz, sx, sz); if (cut) break; } if (!cut) { if (!inPoly(c, (rx + sx) / 2, (rz + sz) / 2)) continue; e = { k: 4, lo: c.lo, hi: c.hi, c }; } }
        const b = k * bn + i; (lists[b] || (lists[b] = [])).push(e);
      }
    }
    yield 'buckets';
    /* 1. standing places */
    let cap = 100000; X = new Float32Array(cap); Y = new Float32Array(cap); Z = new Float32Array(cap); col = new Int32Array(cap); tight = new Uint8Array(cap); first = new Int32Array(nx * nz + 1); n = 0;
    const hs = [], JX = [.1, -.1, 0, 0, .1, .1, -.1, -.1], JZ = [0, 0, .1, -.1, .1, -.1, .1, -.1];
    for (let k = 0; k < nz; k++) {
      if ((k & 3) === 3) yield 'columns';
      for (let i = 0; i < nx; i++) {
        const cc = k * nx + i; first[cc] = n; const l = lists[((k / BC) | 0) * bn + ((i / BC) | 0)]; if (!l) continue; const x = x0 + (i + .5) * C, z = z0 + (k + .5) * C;
        hs.length = 0; for (let q = 0; q < l.length; q++) { const h = top(l[q], x, z); if (h > -2.5 && h < 13.4) { let p = hs.length; hs.push(h); while (p > 0 && hs[p - 1] > h) { hs[p] = hs[p - 1]; p--; } hs[p] = h; } }
        for (let q = 0; q < hs.length; q++) {
          const h = hs[q]; if (q + 1 < hs.length && hs[q + 1] - h <= STEP + .005) continue;           // a person would stand on the next higher surface
          let px = x, pz = z, py = h, ok = !blocked(l, x, z, h, R), t = 1;
          if (ok) t = blocked(l, x, z, h, R + .15) ? 1 : 0; else for (let j = 0; j < 8 && !ok; j++) { const g = ground(l, x + JX[j], z + JZ[j], h + STEP); if (Math.abs(g - h) > .2 || blocked(l, x + JX[j], z + JZ[j], g, R)) continue; ok = true; px = x + JX[j]; pz = z + JZ[j]; py = g; }
          if (!ok) continue; if (n >= cap) { cap *= 2; X = grow(X, cap); Y = grow(Y, cap); Z = grow(Z, cap); col = grow(col, cap); tight = grow(tight, cap); } X[n] = px; Y[n] = py; Z[n] = pz; col[n] = cc; tight[n] = t; n++;
        }
      }
    }
    first[nx * nz] = n; X = X.slice(0, n); Y = Y.slice(0, n); Z = Z.slice(0, n); col = col.slice(0, n); tight = tight.slice(0, n); yield 'nodes';
    /* 2. links to the neighbours, checked half way when something is near */
    L = new Int32Array(n * 8).fill(-1); const free = (a, b) => { if (!tight[a] && !tight[b]) return true; const y = Math.max(Y[a], Y[b]) - .01, dx = X[b] - X[a], dz = Z[b] - Z[a], m = dx * dx + dz * dz > .13 ? 2 : 1; for (let q = 1; q <= m; q++) { const x = X[a] + dx * q / (m + 1), z = Z[a] + dz * q / (m + 1), bi = Math.floor((x - x0) / S), bk = Math.floor((z - z0) / S), l = lists[bk * bn + bi]; if (l && blocked(l, x, z, y, R - .015)) return false; } return true; };
    for (let a = 0; a < n; a++) { if ((a & 4095) === 4095) yield 'links'; const cc = col[a], i = cc % nx, k = (cc / nx) | 0; for (let d = 0; d < 4; d++) { const ni = i + DX[d], nk = k + DZ[d]; if (ni < 0 || ni >= nx || nk >= nz) continue; const c2 = nk * nx + ni; let b = -1, bd = STEP + .02; for (let q = first[c2]; q < first[c2 + 1]; q++) { const dy = Math.abs(Y[q] - Y[a]); if (dy < bd) { bd = dy; b = q; } } if (b < 0 || !free(a, b)) continue; const o = b * 8 + d + 4; if (L[o] >= 0 && Math.abs(Y[L[o]] - Y[b]) < bd) continue; L[a * 8 + d] = b; L[o] = a; } }
    yield 'links';
    yield* finish(); N.stats.build = Math.round(now() - t0);
  }
  /* everything that follows from the links (also after import) */
  function* finish() {
    N.n = n; extra = new Float32Array(n); S1 = new Search(n); S2 = new Search(n);
    /* 3. connected parts; the biggest one is the world, small ones (table tops) are dropped */
    comp = new Int16Array(n).fill(-1); csize = []; const st = new Int32Array(n); for (let s = 0; s < n; s++) { if (comp[s] >= 0) continue; const id = csize.length; if (id > 32000) break; let h = 0, t = 0; st[t++] = s; comp[s] = id; while (h < t) { const a = st[h++]; for (let d = 0; d < 8; d++) { const b = L[a * 8 + d]; if (b >= 0 && comp[b] < 0) { comp[b] = id; st[t++] = b; } } } csize.push(t); }
    main = 0; for (let i = 1; i < csize.length; i++) if (csize[i] > csize[main]) main = i; yield 'parts';
    /* 4. clearance: distance to the next missing neighbour */
    const q = [[]]; clr = new Float32Array(n); const di = new Uint8Array(n).fill(255); for (let a = 0; a < n; a++) for (let d = 0; d < 8; d++) if (L[a * 8 + d] < 0) { di[a] = 0; q[0].push(a); break; }
    for (let v = 0; v < 16; v++) { const l = q[v] || []; for (let i = 0; i < l.length; i++) { const a = l[i]; if (di[a] !== v) continue; for (let d = 0; d < 8; d++) { const b = L[a * 8 + d], e = v + (d & 1 ? 3 : 2); if (b >= 0 && e < di[b] && e < 17) { di[b] = e; (q[e] || (q[e] = [])).push(b); } } } }
    W = new Float32Array(n); for (let a = 0; a < n; a++) { const c = clr[a] = Math.min(di[a], 17) * C / 2; W[a] = 1 + (c < .1 ? 1.5 : c < .4 ? .55 : c < .7 ? .16 : c < 1 ? .05 : 0); } yield 'clearance';
    mapDoors(); yield 'doors';
    /* 5. landmarks */
    land = []; if (csize[main] > 50) { const best = new Float32Array(n).fill(1e9); let s = 0; while (comp[s] !== main) s++; let d = S1.flood(s); for (let k = 0; k < NLAND; k++) { let m = -1, bd = -1; for (let a = 0; a < n; a++) if (comp[a] === main) { const v = k ? best[a] : d[a]; if (v < 1e8 && v > bd) { bd = v; m = a; } } if (m < 0) break; d = S1.flood(m); land.push(d); for (let a = 0; a < n; a++) if (d[a] < best[a]) best[a] = d[a]; yield 'landmarks'; } }
    N.stats.nodes = n; N.stats.main = csize[main]; N.stats.parts = csize.filter(v => v > 20).length;
  }
  /* nodes in the opening of every hinged or sliding door */
  function mapDoors() {
    door = new Int16Array(n); doors = []; if (!BY.rt) return;
    for (const D of BY.rt.doors.values()) { const e = D.e, c = Math.cos(e.ry), s = -Math.sin(e.ry), w = D.w; doors.push(D); const id = doors.length; D.nav = id; each(e.x + c * w / 2, e.z + s * w / 2, w / 2 + .5, a => { if (Math.abs(Y[a] - e.y) > .5) return; const dx = X[a] - e.x, dz = Z[a] - e.z, u = dx * c + dz * s, v = Math.abs(-dx * s + dz * c); if (u > -.1 && u < w + .1 && v < .3) door[a] = id; }); }
  }
  /* all nodes in a circle */
  const each = (x, z, r, fn) => { const i0 = Math.max(0, Math.floor((x - r - x0) / C)), i1 = Math.min(nx - 1, Math.floor((x + r - x0) / C)), k0 = Math.max(0, Math.floor((z - r - z0) / C)), k1 = Math.min(nz - 1, Math.floor((z + r - z0) / C)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const c = k * nx + i; for (let a = first[c]; a < first[c + 1]; a++) fn(a); } };
  N.each = each; N.pos = (a, o) => { o = o || {}; o.x = X[a]; o.y = Y[a]; o.z = Z[a]; o.n = a; return o; };

  /* run a generator in slices of some milliseconds */
  const slices = async (gen, ms) => { for (;;) { const t = now(); let r; do r = gen.next(); while (!r.done && now() - t < ms); if (r.done) return r.value; await new Promise(k => setTimeout(k, 0)); } };
  N.build = async function (ms) { N.ready = false; Q.length = 0; cur = null; await slices(build(), ms || 28); N.ready = true; BY.emit('nav_ready'); return N.stats; };

  /* ================================================================ search */
  const est = (a, b) => { let h = 0; for (let i = 0; i < land.length; i++) { const d = land[i], v = Math.abs(d[a] - d[b]); if (v > h) h = v; } return h; };
  class Search {
    constructor(m) { this.g = new Float32Array(m); this.p = new Int32Array(m); this.s = new Int32Array(m); this.gen = 0; this.hk = new Float32Array(4096); this.hn = new Int32Array(4096); this.hl = 0; this.use = []; }
    push(k, v) { if (this.hl >= this.hk.length) { this.hk = grow(this.hk, this.hl * 2); this.hn = grow(this.hn, this.hl * 2); } const K = this.hk, V = this.hn; let i = this.hl++; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
    pop() { const K = this.hk, V = this.hn, r = V[0], m = --this.hl; if (m > 0) { const k = K[m], v = V[m]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; }
    /* distances from s to everything (landmarks) */
    flood(s) { const g = new Float32Array(n).fill(1e9), o = 2 * ++this.gen, S = this.s; this.hl = 0; g[s] = 0; this.push(0, s); while (this.hl) { const a = this.pop(); if (S[a] === o + 1) continue; S[a] = o + 1; const ga = g[a]; for (let d = 0; d < 8; d++) { const b = L[a * 8 + d]; if (b < 0) continue; const v = ga + (d & 1 ? DIAG : C) * (W[a] + W[b]) * .5 + Math.abs(Y[a] - Y[b]) * .9; if (v < g[b]) { g[b] = v; this.push(v, b); } } } return g; }
    h(a) { let h = 0; const u = this.use; for (let i = 0; i < u.length; i++) { const v = Math.abs(u[i][a] - this.ht[i]); if (v > h) h = v; } if (!u.length) { const dx = X[a] - X[this.b], dz = Z[a] - Z[this.b]; h = Math.sqrt(dx * dx + dz * dz); } return h; }
    start(a, b, o) {
      this.a = a; this.b = b; this.o = o || {}; this.gen++; this.hl = 0; this.count = 0; this.max = this.o.maxNodes || 60000; this.lim = this.o.maxCost || 1e8;
      /* the three landmarks that say most about this pair */ const q = land.map((d, i) => [Math.abs(d[a] - d[b]), i]).sort((p, r) => r[0] - p[0]).slice(0, 3); this.use = q.map(e => land[e[1]]); this.ht = this.use.map(d => d[b]);
      this.g[a] = 0; this.p[a] = -1; this.s[a] = this.gen * 2; this.push(this.h(a), a);
    }
    /* up to m expansions -> 0 go on, 1 found, -1 no way */
    run(m) {
      const g = this.g, p = this.p, S = this.s, o = this.gen * 2, goal = this.b, keys = this.o.keys;
      while (this.hl) {
        if (m-- <= 0) return 0; const a = this.pop(); if (a === goal) return 1; if (S[a] === o + 1) continue; S[a] = o + 1; if (++this.count > this.max) return -1; const ga = g[a], wa = W[a], da = door[a];
        for (let d = 0; d < 8; d++) {
          const b = L[a * 8 + d]; if (b < 0 || S[b] === o + 1) continue; let v = ga + (d & 1 ? DIAG : C) * (wa + W[b]) * .5 + Math.abs(Y[a] - Y[b]) * .9 + extra[b]; const q = door[b];
          if (q && q !== da) { const D = doors[q - 1]; if (!D.isOpen) { if (D.locked && !(keys && keys(D))) continue; v += 1.2; } }
          if (S[b] === o && v >= g[b] - 1e-5) continue; if (v > this.lim) continue; S[b] = o; g[b] = v; p[b] = a; this.push(v + this.h(b), b);
        }
      } return -1;
    }
  }
  /* cost of walking straight from node a to node b, or 1e9 when something is in the way */
  const line = (a, b) => {
    const ax = X[a], az = Z[a], dx = X[b] - ax, dz = Z[b] - az, len = Math.sqrt(dx * dx + dz * dz), m = Math.max(1, Math.ceil(len / (C * .45))), st = len / m; let c = a, s = 0, i = col[a] % nx, k = (col[a] / nx) | 0;
    for (let q = 1; q <= m; q++) { const ni = Math.floor((ax + dx * q / m - x0) / C), nk = Math.floor((az + dz * q / m - z0) / C), ei = ni - i, ek = nk - k; if (ei || ek) { if (q === m && (Math.abs(ei) > 1 || Math.abs(ek) > 1)) return 1e9; const d = ei > 0 ? (ek > 0 ? 1 : ek < 0 ? 7 : 0) : ei < 0 ? (ek > 0 ? 3 : ek < 0 ? 5 : 4) : ek > 0 ? 2 : 6, t = L[c * 8 + d]; if (t < 0) return 1e9; if (door[t] !== door[c] && door[t] && !doors[door[t] - 1].isOpen) s += 1.2; s += Math.abs(Y[t] - Y[c]) * .9 + extra[t]; c = t; i = ni; k = nk; } s += st * W[c]; }
    return c === b || (col[c] === col[b] && Math.abs(Y[c] - Y[b]) < .3) ? s : 1e9;
  };
  /* heights along a straight piece: adds points where stairs begin or end, so that y can be interpolated between the points of a path */
  const prof = []; const kinks = function (a, b, pts) {
    const ax = X[a], az = Z[a], dx = X[b] - ax, dz = Z[b] - az, m = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / (C * .45))); let c = a, i = col[a] % nx, k = (col[a] / nx) | 0; prof.length = 0; prof.push(Y[a]);
    for (let q = 1; q <= m; q++) { const ni = Math.floor((ax + dx * q / m - x0) / C), nk = Math.floor((az + dz * q / m - z0) / C), ei = ni - i, ek = nk - k; if (ei || ek) { const t = L[c * 8 + (ei > 0 ? (ek > 0 ? 1 : ek < 0 ? 7 : 0) : ei < 0 ? (ek > 0 ? 3 : ek < 0 ? 5 : 4) : ek > 0 ? 2 : 6)]; if (t < 0) return; c = t; i = ni; k = nk; } prof.push(Y[c]); }
    const split = (p, q) => { let bd = .13, at = -1; for (let j = p + 1; j < q; j++) { const d = Math.abs(prof[j] - prof[p] - (prof[q] - prof[p]) * (j - p) / (q - p)); if (d > bd) { bd = d; at = j; } } if (at < 0) return; split(p, at); pts.push({ x: ax + dx * at / m, y: prof[at], z: az + dz * at / m }); split(at, q); }; split(0, m);
  };
  const make = function (S, from, to, o) {
    const l = []; for (let a = S.b; a >= 0; a = S.p[a]) { l.push(a); if (a === S.a) break; } l.reverse(); const g = S.g, keep = [0]; let i = 0;
    while (i < l.length - 1) { let j = i + 1, bad = 0; for (let q = i + 2; q < l.length; q++) { const c = line(l[i], l[q]); if (c <= (g[l[q]] - g[l[i]]) * 1.02 + .06) { j = q; bad = 0; } else if (++bad > 6) break; } keep.push(j); i = j; }
    const pts = []; for (let q = 0; q < keep.length; q++) { if (q) kinks(l[keep[q - 1]], l[keep[q]], pts); const a = l[keep[q]]; pts.push({ x: X[a], y: Y[a], z: Z[a] }); } const f = pts[0], e = pts[pts.length - 1];
    /* begin at the walker, end exactly at the goal when it is close to the grid */
    if (Math.hypot(f.x - from.x, f.z - from.z) > .05) { if (pts.length > 1 && Math.hypot(f.x - from.x, f.z - from.z) < .5) pts[0] = { x: from.x, y: f.y, z: from.z }; else pts.unshift({ x: from.x, y: from.y, z: from.z }); }
    if (o.exact !== false && Math.hypot(e.x - to.x, e.z - to.z) < .8 && Math.abs(e.y - to.y) < 1) { if (pts.length > 1 && Math.hypot(e.x - to.x, e.z - to.z) < .25) { e.x = to.x; e.z = to.z; } else pts.push({ x: to.x, y: e.y, z: to.z }); }
    return measure(pts);
  };
  const measure = pts => {
    pts.cum = [0]; pts.doors = []; let s = 0, last = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), m = Math.ceil(d / .15); if (doors.length) for (let q = 0; q < m; q++) { const t = q / m, c = N.at(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t), v = c < 0 ? 0 : door[c]; if (v && v !== last) pts.doors.push({ door: doors[v - 1], s: s + d * t }); if (c >= 0) last = v; } s += d; pts.cum.push(s); } pts.len = s; return pts;
  };
  const P3 = q => q && q.body ? q.body : typeof q === 'string' ? BY.rt.mark(q) : q;
  N.path = function (from, to, o) { o = o || {}; from = P3(from); to = P3(to); if (!N.ready || !from || !to) return null; const a = N.node(from.x, from.y, from.z), b = N.node(to.x, to.y, to.z, SEE); if (a < 0 || b < 0 || comp[a] !== comp[b]) return null; S1.start(a, b, o); return S1.run(1e9) === 1 ? make(S1, from, to, o) : null; };
  const SEE = { see: true };

  /* queue */
  const Q = []; let cur = null;
  N.ask = function (from, to, o, cb) { from = P3(from); to = P3(to); const q = { from: from && { x: from.x, y: from.y, z: from.z }, to: to && { x: to.x, y: to.y, z: to.z }, o: o || {}, cb, dead: false, cancel() { q.dead = true; } }; if (o && o.first) Q.unshift(q); else Q.push(q); return q; };
  N.queue = () => Q.length + (cur ? 1 : 0);
  N.tick = function (ms) {
    if (!N.ready) return; const t0 = now(); let done = 0;
    while (cur || Q.length) {
      if (!cur) { const q = Q.shift(); if (q.dead) continue; const a = q.from ? N.node(q.from.x, q.from.y, q.from.z) : -1, b = q.to ? N.node(q.to.x, q.to.y, q.to.z, SEE) : -1; if (a < 0 || b < 0 || comp[a] !== comp[b]) { answer(q, null); continue; } S2.start(a, b, q.o); cur = q; }
      if (cur.dead) { cur = null; continue; } const r = S2.run(150); if (r) { const q = cur; cur = null; answer(q, r > 0 ? make(S2, q.from, q.to, q.o) : null); done++; } if (now() - t0 > ms) break;
    } return done;
  };
  const answer = (q, p) => { try { q.cb(p); } catch (e) { G.report('nav.ask', e); } };

  /* ================================================================ places */
  N.at = (x, y, z) => { const i = Math.floor((x - x0) / C), k = Math.floor((z - z0) / C); if (i < 0 || k < 0 || i >= nx || k >= nz) return -1; const c = k * nx + i; let b = -1, bd = .6; for (let a = first[c]; a < first[c + 1]; a++) { const d = Math.abs(Y[a] - y); if (d < bd) { bd = d; b = a; } } return b; };
  N.clear = (x, y, z) => { const a = N.at(x, y, z); return a < 0 ? -1 : clr[a]; };
  const cand = []; N.node = function (x, y, z, o) {
    if (!first) return -1; const max = o && o.max || 1.8, mc = o && o.clr || 0, any = o && o.any, see = o && o.see, rings = Math.ceil(max / C) + 1, ci = Math.floor((x - x0) / C), ck = Math.floor((z - z0) / C); let best = -1, bd = 1e9; cand.length = 0;
    for (let r = 0; r <= rings; r++) {
      if (bd < (r - 1) * C && (!see || cand.length > 5)) break;
      for (let k = ck - r; k <= ck + r; k++) { if (k < 0 || k >= nz) continue; const edge = k === ck - r || k === ck + r; for (let i = ci - r; i <= ci + r; i += edge ? 1 : Math.max(1, 2 * r)) { if (i < 0 || i >= nx) continue; const c = k * nx + i; for (let a = first[c]; a < first[c + 1]; a++) { if (comp[a] !== main && !(any && csize[comp[a]] > 20)) continue; const dy = y - Y[a]; if (dy < -.7 || dy > 2.4 || clr[a] < mc) continue; const dx = X[a] - x, dz = Z[a] - z, d = Math.sqrt(dx * dx + dz * dz); if (d > max) continue; const v = d + (dy > 0 ? dy * .35 : -dy * 1.2) + (door[a] ? .25 : 0); if (see) cand.push(v, a); if (v < bd) { bd = v; best = a; } } } }
    }
    if (see && best >= 0 && cand.length > 2) { /* prefer a node without a wall between it and the point */ const l = []; for (let i = 0; i < cand.length; i += 2) l.push([cand[i], cand[i + 1]]); l.sort((p, q) => p[0] - q[0]); for (let i = 0; i < l.length && i < 7; i++) { const a = l[i][1], h = Math.max(Y[a] + .9, Math.min(y + .5, Y[a] + 1.4)), dx = X[a] - x, dz = Z[a] - z, d = Math.sqrt(dx * dx + dz * dz); if (d < .1 || !P.ray(x, h, z, dx, 0, dz, d, NODYN)) return a; } }
    return best;
  };
  const NODYN = { noDyn: true };
  N.nearest = (x, y, z, o) => { if (typeof x === 'object') { o = y; const p = P3(x); if (!p) return null; x = p.x; y = p.y; z = p.z; } const a = N.node(x, y, z, o); return a < 0 ? null : N.pos(a); };
  N.random = function (x, y, z, r, same) { if (!N.ready) return null; for (let t = 0; t < 40; t++) { const q = Math.sqrt(Math.random()) * r, w = Math.random() * 6.2832, i = Math.floor((x + Math.cos(w) * q - x0) / C), k = Math.floor((z + Math.sin(w) * q - z0) / C); if (i < 0 || k < 0 || i >= nx || k >= nz) continue; const c = k * nx + i, m = first[c + 1] - first[c]; if (!m) continue; const a = first[c] + Math.floor(Math.random() * m); if (comp[a] !== main || door[a] || clr[a] < (t < 25 ? .4 : .1) || (same !== false && Math.abs(Y[a] - y) > 1.2)) continue; return N.pos(a); } return null; };
  N.est = (a, b) => { a = P3(a); b = P3(b); const p = N.node(a.x, a.y, a.z), q = N.node(b.x, b.y, b.z); if (p < 0 || q < 0 || comp[p] !== comp[q]) return Infinity; return Math.max(Math.hypot(a.x - b.x, a.z - b.z), est(p, q) / 1.12); };
  N.estNode = est; const memo = new Map();
  N.dist = function (a, b) { a = P3(a); b = P3(b); if (!N.ready || !a || !b) return Infinity; const p = N.node(a.x, a.y, a.z), q = N.node(b.x, b.y, b.z); if (p < 0 || q < 0 || comp[p] !== comp[q]) return Infinity; if (p === q) return Math.hypot(a.x - b.x, a.z - b.z); const k = p * 4194304 + q; let v = memo.get(k); if (v !== undefined) return v; S1.start(p, q, {}); v = Infinity; if (S1.run(1e9) === 1) { v = 0; for (let c = q; c !== p; c = S1.p[c]) { const e = S1.p[c]; v += Math.hypot(X[c] - X[e], Y[c] - Y[e], Z[c] - Z[e]); } v *= .96; } if (memo.size > 600) memo.clear(); memo.set(k, v); return v; };
  N.doorOf = a => a >= 0 && door[a] ? doors[door[a] - 1] : null;

  /* ---- expensive places: things that stand in the way for a while ---- */
  const blocks = new Map(); const unblock = k => { const b = blocks.get(k); if (!b) return; for (let i = 0; i < b.l.length; i++) extra[b.l[i]] = Math.max(0, extra[b.l[i]] - b.c); blocks.delete(k); };
  N.block = function (k, o) { unblock(k); memo.clear(); if (!o || !N.ready) return; const c = o.cost || 5, l = []; each(o.x, o.z, (o.r || .4) + R, a => { if (Math.abs(Y[a] - o.y) < 1.2 && Math.hypot(X[a] - o.x, Z[a] - o.z) < (o.r || .4) + R) { extra[a] += c; l.push(a); } }); blocks.set(k, { l, c }); };
  /* parked vehicles, moved furniture, doors standing open: found by themselves once a second */
  const scan = function () {
    const live = new Set(); for (const c of P.dyn) {
      if (!c.solid || c.tag === 'npc' || c.tag === 'player' || !(c.hi - c.lo > .25)) continue; if (c.tag === 'door' && !(c.ref && c.ref.k > .9)) continue; live.add(c);
      const m = c._nav || (c._nav = { x: 1e9, z: 0, ry: 0, on: 0 }), moved = Math.abs(m.x - c.x) + Math.abs(m.z - c.z) + Math.abs(m.ry - c.ry) > .06; if (moved) { m.x = c.x; m.z = c.z; m.ry = c.ry; if (m.on) { unblock(c); m.on = 0; } continue; } if (m.on) continue; m.on = 1;
      const q = rec(c), l = [], own = c.ref && c.tag === 'door' ? c.ref.nav : 0; each((c.bb[0] + c.bb[2]) / 2, (c.bb[1] + c.bb[3]) / 2, Math.hypot(c.bb[2] - c.bb[0], c.bb[3] - c.bb[1]) / 2 + R, a => { if ((!own || door[a] !== own) && hitQ(q, X[a], Z[a], Y[a] + STEP, Y[a] + H, R + .03)) { extra[a] += 5; l.push(a); } }); if (l.length) { blocks.set(c, { l, c: 5 }); memo.clear(); }
    }
    for (const k of blocks.keys()) if (typeof k === 'object' && !live.has(k)) { if (k._nav) k._nav.on = 0; unblock(k); } if (++scans % 5 === 0) memo.clear();       // locks may have changed
  }; let scans = 0;

  /* ================================================================ store and restore */
  /* file: 'BYNV', u32 version, u32 json length, json {hash,x0,z0,nx,nz,n}, zero padding to 16, u8 nodes per column, i16 y (5 mm), i8 dx, i8 dz (5 mm), u8 link mask, u8 tight */
  N.export = function () {
    if (!n) return null; const js = new TextEncoder().encode(JSON.stringify({ hash, x0, z0, nx, nz, n })), h = Math.ceil((12 + js.length) / 16) * 16, m = nx * nz, a1 = h + m + (m & 1), a2 = a1 + n * 2, buf = new ArrayBuffer(a2 + n * 4), dv = new DataView(buf), u = new Uint8Array(buf);
    u.set([66, 89, 78, 86]); dv.setUint32(4, 1, true); dv.setUint32(8, js.length, true); u.set(js, 12); for (let c = 0; c < m; c++) u[h + c] = first[c + 1] - first[c]; const yy = new Int16Array(buf, a1, n), jx = new Int8Array(buf, a2, n), jz = new Int8Array(buf, a2 + n, n), mk = new Uint8Array(buf, a2 + 2 * n, n), tg = new Uint8Array(buf, a2 + 3 * n, n);
    for (let a = 0; a < n; a++) { yy[a] = Math.round(Y[a] * 200); jx[a] = Math.round((X[a] - x0 - (col[a] % nx + .5) * C) * 200); jz[a] = Math.round((Z[a] - z0 - (((col[a] / nx) | 0) + .5) * C) * 200); let b = 0; for (let d = 0; d < 8; d++) if (L[a * 8 + d] >= 0) b |= 1 << d; mk[a] = b; tg[a] = tight[a]; } return buf;
  };
  function* load(buf) {
    const dv = new DataView(buf), u = new Uint8Array(buf); if (buf.byteLength < 16 || u[0] !== 66 || u[3] !== 86) return false; const jl = dv.getUint32(8, true), o = JSON.parse(new TextDecoder().decode(u.subarray(12, 12 + jl))); if (P.all.length && o.hash !== checksum()) { console.warn('nav.bin does not belong to this world: building it again'); return false; }
    hash = o.hash; x0 = o.x0; z0 = o.z0; nx = o.nx; nz = o.nz; n = o.n; const h = Math.ceil((12 + jl) / 16) * 16, m = nx * nz, a1 = h + m + (m & 1), a2 = a1 + n * 2, yy = new Int16Array(buf, a1, n), jx = new Int8Array(buf, a2, n), jz = new Int8Array(buf, a2 + n, n), mk = new Uint8Array(buf, a2 + 2 * n, n);
    first = new Int32Array(m + 1); col = new Int32Array(n); X = new Float32Array(n); Y = new Float32Array(n); Z = new Float32Array(n); L = new Int32Array(n * 8).fill(-1); tight = new Uint8Array(buf.slice(a2 + 3 * n, a2 + 4 * n)); let a = 0; for (let c = 0; c < m; c++) { first[c] = a; for (let q = u[h + c]; q > 0; q--, a++) { col[a] = c; X[a] = x0 + (c % nx + .5) * C + jx[a] / 200; Z[a] = z0 + (((c / nx) | 0) + .5) * C + jz[a] / 200; Y[a] = yy[a] / 200; } } first[m] = a; yield 'nodes';
    for (a = 0; a < n; a++) for (let d = 0; d < 8; d++) if (mk[a] & 1 << d) { const c = col[a] + DX[d] + DZ[d] * nx; let b = -1, bd = STEP + .04; for (let q = first[c]; q < first[c + 1]; q++) { const dy = Math.abs(Y[q] - Y[a]); if (dy < bd) { bd = dy; b = q; } } L[a * 8 + d] = b; } yield 'links'; yield* finish(); return true;
  }
  N.import = async function (buf) { N.ready = false; const t = now(), ok = await slices(load(buf), 28); if (ok) { N.ready = true; N.stats.build = Math.round(now() - t); N.stats.stored = true; BY.emit('nav_ready'); } return ok; };

  /* ================================================================ debug view */
  let dbg = null; N.debug = function (on) {
    if (on === undefined) on = !dbg; if (dbg) { BY.gfx.scene.remove(dbg.o); dbg.o.geometry.dispose(); dbg = null; } if (!on) return; const T = window.THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(360000), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(360000), 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: .75 })); o.frustumCulled = false; o.renderOrder = 50; BY.gfx.scene.add(o); dbg = { o, t: 0, r: typeof on === 'number' ? on : 11 }; drawDbg();
  };
  const drawDbg = function () {
    const p = dbg.o.geometry.attributes.position.array, c = dbg.o.geometry.attributes.color.array, cam = BY.cam.pos; let m = 0; const v = (x, y, z, r, g, b) => { if (m * 3 + 3 > p.length) return; p[m * 3] = x; p[m * 3 + 1] = y; p[m * 3 + 2] = z; c[m * 3] = r; c[m * 3 + 1] = g; c[m * 3 + 2] = b; m++; };
    each(cam.x, cam.z, dbg.r, a => { if (Math.abs(Y[a] + 1.5 - cam.y) > 4.2 || (comp[a] !== main && csize[comp[a]] < 20)) return; const k = BY.sat(clr[a] / 1.2), r = comp[a] !== main ? .6 : door[a] ? 0 : 1 - k, g = door[a] ? .5 : k, b = comp[a] !== main ? .6 : door[a] ? 1 : extra[a] ? 1 : .1; for (let d = 0; d < 4; d++) { const e = L[a * 8 + d]; if (e >= 0) { v(X[a], Y[a] + .05, Z[a], r, g, b); v(X[e], Y[e] + .05, Z[e], r, g, b); } } });
    if (BY.npc) for (const q of BY.npc.all) { const w = q.path; if (w && w.pts) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; v(a.x, a.y + .3, a.z, 1, 1, 0); v(b.x, b.y + .3, b.z, 1, .5, 0); } }
    const g = dbg.o.geometry; g.setDrawRange(0, m); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  };

  /* ================================================================ system */
  let ts = 0;
  G.system('nav', 38, {
    always: true,
    async init() {
      try { N.doorways(); } catch (e) { G.report('nav.doorways', e); }
      /* a stored graph (packed game) or a fresh one */
      let buf = null; if (BY.q.get('nav') !== 'build' && BY.gfx && !BY.gfx.preview && BY.assets && BY.assets.bin) { try { const m = BY.gfx.meta; if (m && m.nav) buf = m.nav.byteLength ? m.nav : await BY.assets.bin(m.nav); } catch (e) { buf = null; } }
      if (buf) { try { if (await N.import(buf)) return; } catch (e) { console.warn('nav: stored graph unusable, building'); } } await N.build();
    },
    reset() { if (!N.ready) return; Q.length = 0; cur = null; for (const k of [...blocks.keys()]) unblock(k); for (const c of P.dyn) if (c._nav) { c._nav.on = 0; c._nav.x = 1e9; } memo.clear(); },
    update(dt, dr) { if (!N.ready) return; if (G.state === 'pause') return; N.tick(N.budget); ts -= dr; if (ts <= 0) { ts = .9; scan(); } if (dbg && (dbg.t -= dr) <= 0) { dbg.t = .4; drawDbg(); } }
  });
})();
