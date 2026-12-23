/* 碧苑 GTA — core namespace and small maths helpers. Classic script, no modules. */
(function (g) {
  'use strict';
  const BY = g.BY = g.BY || {};
  BY.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  BY.sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
  BY.lerp = (a, b, t) => a + (b - a) * t;
  BY.smooth = (a, b, x) => { const t = BY.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  BY.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  BY.deg = d => d * Math.PI / 180;
  BY.wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  /* seeded random: const r = BY.rng(7); r() -> 0..1, r.range(a,b), r.int(n), r.pick(arr) */
  BY.rng = function (seed) {
    let s = (seed | 0) || 1;
    const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.range = (a, b) => a + (b - a) * f(); f.int = n => Math.floor(f() * n); f.pick = a => a[Math.floor(f() * a.length)]; f.sign = () => f() < .5 ? -1 : 1;
    f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.2831853 * f());
    return f;
  };
  /* tileable value noise / fbm: period p (integer lattice cells) */
  const H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  BY.noise2 = function (x, y, p, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const m = a => p ? ((a % p) + p) % p : a; const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
    return BY.lerp(BY.lerp(H(x0, y0, seed | 0), H(x1, y0, seed | 0), u), BY.lerp(H(x0, y1, seed | 0), H(x1, y1, seed | 0), u), v);
  };
  BY.fbm2 = function (x, y, p, oct, seed, gain) { let a = .5, s = 0, n = 0; gain = gain || .5; for (let i = 0; i < (oct || 5); i++) { s += a * BY.noise2(x, y, p, (seed | 0) + i * 17); n += a; a *= gain; x *= 2; y *= 2; if (p) p *= 2; } return s / n; };
  /* colour: '#rrggbb' | [r,g,b] 0..1 sRGB -> [r,g,b] sRGB 0..1 ; BY.lin -> linear */
  BY.rgb = c => Array.isArray(c) ? c : typeof c === 'number' ? [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255] : [parseInt(c.substr(1, 2), 16) / 255, parseInt(c.substr(3, 2), 16) / 255, parseInt(c.substr(5, 2), 16) / 255];
  BY.s2l = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  BY.l2s = c => c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055;
  BY.lin = c => BY.rgb(c).map(BY.s2l);
  /* tiny event bus: BY.on('money', fn), BY.emit('money', 50) */
  const ev = {}; BY.on = (n, f) => { (ev[n] = ev[n] || []).push(f); return () => { const i = ev[n].indexOf(f); if (i >= 0) ev[n].splice(i, 1); }; };
  BY.emit = (n, ...a) => { const l = ev[n]; if (l) for (const f of l.slice()) { try { f(...a); } catch (e) { console.error('event ' + n, e); } } };
  /* URL parameters */
  BY.q = new URLSearchParams(g.location ? g.location.search : '');
  BY.save = async (path, data) => { const r = await fetch('/save/' + path, { method: 'POST', body: data }); if (!r.ok) throw new Error('save failed ' + path); };
})(window);
