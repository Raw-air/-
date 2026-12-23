/* 碧苑 — audio: the sample mathematics behind every sound, and the render farm. (owner: audio)
   Recipes live in the other audio_*.js files inside  BY.audio.lib(function (S) { S.def('name', {options}, (r, v) => samples) }) .
   Such a function must be self-contained (only S and built-ins): its source text is sent to a worker, which renders all sounds in the background while the game loads.
   Where workers are forbidden the same functions run on the main thread, a little at a time.

   S.def(name, o, fn)   o: raw (no trimming, no normalising: impulse responses, instruments) | eq (spectral balance, S.match) | n variations | loop (seamless, see below) | db level at 1 m (0 = loud speech… about -20 LUFS) | half (store at 22 kHz, 2 = 11 kHz) | st stereo | pre 0 first, 1 normal, 2 only when needed
                           ref, max distance | bus | lim simultaneous | pr random pitch (cents) | vr random level (dB) | pri priority 0..9
   fn(r, v) returns a Float32Array, or [left, right].   r = random generator: r() r.a(lo,hi) r.x(lo,hi) logarithmic, r.v(p) 1±p, r.g() gauss, r.s() ±1, r.p(list), r.i(n)
   Loops: while a loop renders, S.wrap is true: noise is periodic, filters are warmed up with the end of the buffer and everything that is mixed in runs round the end, so the loop has no seam at all. */
(function () {
  'use strict';
  const BY = window.BY, A = BY.audio;

  /* ================= 1. toolbox (runs in the worker) ================= */
  A.lib(function (S) {
    'use strict';
    const SR = S.SR = 44100, PI = Math.PI, TAU = PI * 2, { sin, cos, tan, exp, pow, sqrt, abs, min, max, floor, ceil, round, log, tanh } = Math;
    S.defs = {}; S.wrap = false; S.clamp = (x, a, b) => x < a ? a : x > b ? b : x; S.smooth = (a, b, x) => { const t = S.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    S.db = d => pow(10, d / 20); S.hz = m => 440 * pow(2, (m - 69) / 12);
    S.rng = seed => {
      let s = (seed | 0) || 1; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      f.a = (a, b) => a + (b - a) * f(); f.x = (a, b) => a * pow(b / a, f()); f.v = p => 1 + (f() * 2 - 1) * p; f.g = () => sqrt(-2 * log(1 - f() * .99999)) * cos(TAU * f()); f.s = () => f() < .5 ? -1 : 1; f.p = l => l[floor(f() * l.length)]; f.i = n => floor(f() * n); return f;
    };
    S.hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h | 0; };
    S.z = sec => new Float32Array(max(8, round(sec * SR)));
    /* run fn as if no loop was being rendered (for grains that are added to a loop afterwards) */
    S.solo = fn => { const w = S.wrap; S.wrap = false; try { return fn(); } finally { S.wrap = w; } };

    /* ---- mixing ---- */
    S.add = (out, x, at, g) => { const n = out.length, m = x.length; let j = round((at || 0) * SR); if (g === undefined) g = 1; if (S.wrap) { j = ((j % n) + n) % n; for (let i = 0; i < m; i++) { out[j] += x[i] * g; if (++j === n) j = 0; } } else { const k = min(m, n - j); for (let i = max(0, -j); i < k; i++) out[j + i] += x[i] * g; } return out; };
    S.gain = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
    S.mul = (x, y) => { for (let i = 0; i < x.length; i++) x[i] *= y[i]; return x; };
    S.sat = (x, g) => { const k = 1 / tanh(g); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * g) * k; return x; };
    S.peak = x => { let p = 0; for (let i = 0; i < x.length; i++) { const a = x[i] < 0 ? -x[i] : x[i]; if (a > p) p = a; } return p; };
    S.unit = (x, p) => { const k = S.peak(x); if (k > 1e-9) S.gain(x, (p || 1) / k); return x; };
    S.rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return sqrt(s / x.length); };
    S.level = (x, r) => { const k = S.rms(x); if (k > 1e-9) S.gain(x, r / k); return x; };
    /* multiply with a slow function of time (evaluated every 32 samples) */
    S.am = (x, fn) => { const n = x.length; let a = fn(0); for (let i = 0; i < n; i += 32) { const b = fn((i + 32) / SR), d = (b - a) / 32, m = min(32, n - i); for (let k = 0; k < m; k++) x[i + k] *= a + d * k; a = b; } return x; };
    /* break point envelope [[t, v], …] ; c > 1 = curved (exponential feeling) */
    S.env = (x, p, c) => S.am(x, t => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) { let k = (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); if (c) k = p[i][1] < p[i - 1][1] ? 1 - pow(1 - k, c) : pow(k, c); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k; } return p[p.length - 1][1]; });
    /* attack (linear, s) then exponential decay (t60, s) ; exact per sample */
    S.ad = (x, a, d) => { const n = x.length, na = max(1, a * SR), k = pow(10, -3 / (d * SR)); let e = 1; for (let i = 0; i < n; i++) { if (i < na) x[i] *= i / na; else { x[i] *= e; e *= k; } } return x; };
    S.fade = (x, i, o) => { const n = x.length, a = min(n, round(i * SR)), b = min(n, round(o * SR)); for (let k = 0; k < a; k++) x[k] *= .5 - .5 * cos(PI * k / a); for (let k = 0; k < b; k++) x[n - 1 - k] *= .5 - .5 * cos(PI * k / b); return x; };
    /* periodic smooth random curve, -1..1, about 'rate' new values per second over sec seconds */
    S.wob = (sec, rate, r) => { const k = max(2, round(sec * rate)), p = []; for (let i = 0; i < k; i++) p.push(r() * 2 - 1); return t => { const u = t / sec * k; let i = floor(u), f = u - i; f = f * f * (3 - 2 * f); i = ((i % k) + k) % k; return p[i] + (p[(i + 1) % k] - p[i]) * f; }; };

    /* ---- noise ---- */
    S.white = (n, r) => { const x = new Float32Array(n); let s = (r() * 4294967295) | 1; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; x[i] = s * 4.656612e-10; } return x; };
    const pre = n => S.wrap ? min(n, SR >> 1) : 0;
    S.pink = (n, r) => { const x = S.white(n, r); let a = 0, b = 0, c = 0; for (let i = n - pre(n); i < n; i++) { const w = x[i]; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; } for (let i = 0; i < n; i++) { const w = x[i]; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; x[i] = (a + b + c + w * .1848) * .22; } return x; };
    S.brown = (n, r) => { const x = S.white(n, r); let y = 0; for (let i = n - pre(n); i < n; i++) y = y * .998 + x[i] * .06; for (let i = 0; i < n; i++) x[i] = y = y * .998 + x[i] * .06; return x; };
    /* sparse random impulses: dens per second (number or function of t), amplitude = random^pw */
    S.dust = (n, dens, r, pw, uni) => { const x = new Float32Array(n), f = typeof dens === 'function' ? dens : null; let t = 0; for (;;) { const d = f ? max(.5, f(t / SR)) : dens; t += -log(1 - r()) / d * SR; if (t >= n) break; if (f && f(t / SR) <= 0) continue; x[floor(t)] += pow(r(), pw || 2) * (uni ? 1 : r.s()); } return x; };

    /* ---- filters (in place) ---- */
    const biq = (x, b0, b1, b2, a1, a2) => { const n = x.length; let u = 0, v = 0; for (let i = n - pre(n); i < n; i++) { const q = x[i], y = b0 * q + u; u = b1 * q - a1 * y + v; v = b2 * q - a2 * y; } for (let i = 0; i < n; i++) { const q = x[i] + 1e-18, y = b0 * q + u; u = b1 * q - a1 * y + v; v = b2 * q - a2 * y; x[i] = y; } return x; };
    S.bq = (x, type, f, q, g) => {
      f = min(f, SR * .47); const w = TAU * f / SR, c = cos(w), s = sin(w), al = s / (2 * (q || .7071)), A = pow(10, (g || 0) / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
      if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'no') { b0 = b2 = 1; b1 = -2 * c; } else if (type === 'ap') { b0 = 1 - al; b1 = -2 * c; b2 = 1 + al; }
      else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
      else { const h = type === 'hs' ? -1 : 1, k = 2 * sqrt(A) * al; b0 = A * (A + 1 - h * (A - 1) * c + k); b1 = h * 2 * A * (A - 1 - h * (A + 1) * c); b2 = A * (A + 1 - h * (A - 1) * c - k); a0 = A + 1 + h * (A - 1) * c + k; a1 = -h * 2 * (A - 1 + h * (A + 1) * c); a2 = A + 1 + h * (A - 1) * c - k; }
      return biq(x, b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0);
    };
    S.lp = (x, f, q, k) => { for (let i = 0; i < (k || 1); i++) S.bq(x, 'lp', f, q); return x; }; S.hp = (x, f, q, k) => { for (let i = 0; i < (k || 1); i++) S.bq(x, 'hp', f, q); return x; }; S.bp = (x, f, q, k) => { for (let i = 0; i < (k || 1); i++) S.bq(x, 'bp', f, q); return x; };
    S.pk = (x, f, q, g) => S.bq(x, 'pk', f, q, g); S.ls = (x, f, g) => S.bq(x, 'ls', f, .7, g); S.hs = (x, f, g) => S.bq(x, 'hs', f, .7, g);
    S.lp1 = (x, f) => { const n = x.length, k = 1 - exp(-TAU * f / SR); let y = 0; for (let i = n - pre(n); i < n; i++) y += (x[i] - y) * k; for (let i = 0; i < n; i++) x[i] = y += (x[i] - y) * k; return x; };
    S.hp1 = (x, f) => { const n = x.length, k = 1 - exp(-TAU * f / SR); let y = 0; for (let i = n - pre(n); i < n; i++) y += (x[i] - y) * k; for (let i = 0; i < n; i++) { y += (x[i] - y) * k; x[i] -= y; } return x; };
    /* sum of band passes [[f, q, g], …] : colours noise with the resonances of a body */
    S.bank = (x, l) => { const o = new Float32Array(x.length); for (const q of l) { const y = S.bp(x.slice(), q[0], q[1]); for (let i = 0; i < y.length; i++) o[i] += y[i] * q[2]; } return o; };
    /* moving state variable filter, f and q may be functions of t */
    S.sweep = (x, mode, f, q) => {
      const n = x.length, m = mode === 'lp' ? 0 : mode === 'bp' ? 1 : 2, ff = typeof f === 'function', qf = typeof q === 'function'; let a = 0, b = 0, k = 1, a1 = 0, a2 = 0, a3 = 0;
      const run = (i0, i1, st) => { for (let i = i0; i < i1; i++) { if (!(i & 15) || i === i0) { const t = i / SR, g = tan(PI * min(SR * .45, max(15, ff ? f(t) : f)) / SR); k = 1 / (qf ? q(t) : q); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = x[i] - b + 1e-18, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; if (st) x[i] = m === 0 ? v2 : m === 1 ? v1 * k : x[i] - k * v1 - v2; } };
      if (S.wrap) run(n - pre(n), n, false); run(0, n, true); return x;
    };
    S.comb = (x, sec, fb, lp) => { const n = x.length, d = max(1, round(sec * SR)), b = new Float32Array(d), k = lp ? 1 - exp(-TAU * lp / SR) : 1; let j = 0, y = 0; const run = (i0, st) => { for (let i = i0; i < n; i++) { y += (b[j] - y) * k; const v = x[i] + y * fb; b[j] = v; if (++j === d) j = 0; if (st) x[i] = v; } }; if (S.wrap) run(n - pre(n), false); run(0, true); return x; };
    /* phase smear: makes clicks and pulses softer and more "body like" without changing the spectrum */
    S.smear = (x, l) => { for (const d of l || [113, 337, 241]) { const b = new Float32Array(d), n = x.length; let j = 0; const run = (i0, st) => { for (let i = i0; i < n; i++) { const y = b[j], v = x[i] + .6 * y; b[j] = v; if (++j === d) j = 0; if (st) x[i] = y - .6 * v; } }; if (S.wrap) run(n - pre(n), false); run(0, true); } return x; };

    /* ---- modal synthesis: a struck object is a sum of damped sines. L = [[Hz, amplitude, t60], …], exc = how it is struck (S.tap) ---- */
    S.tap = (ms, rough, r) => { const n = max(2, round(ms * SR / 1000)), x = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { const w = sin(PI * (i + .5) / n); x[i] = w * w; s += x[i]; } for (let i = 0; i < n; i++) { x[i] /= s; if (rough) x[i] *= 1 + rough * (r() * 2 - 1) * 3; } return x; };
    const ONE = new Float32Array([1]);
    S.modes = (out, at, L, exc, g) => {
      const n = out.length; if (!exc) exc = ONE; const E = exc.length; at = round((at || 0) * SR); if (g === undefined) g = 1; if (!S.wrap && at >= n) return out;
      for (const m of L) { const f = m[0]; if (f > SR * .46 || f < 12) continue; const R = pow(10, -3 / (m[2] * SR)), w = TAU * f / SR, a1 = 2 * R * cos(w), a2 = -R * R, b0 = m[1] * g * sin(w), N = S.wrap ? min(n * 3, E + ceil(m[2] * SR * 1.2)) : min(n - at, E + ceil(m[2] * SR * 1.2)); let y1 = 0, y2 = 0, j = S.wrap ? ((at % n) + n) % n : at; for (let i = 0; i < N; i++) { const y = (i < E ? exc[i] * b0 : 0) + a1 * y1 + a2 * y2; y2 = y1; y1 = y; out[j] += y; if (++j === n) j = 0; } }
      return out;
    };
    /* plates and sheets: evenly spaced dense modes.  o:{f0, df, n, t (t60 of the lowest), ts slope of t60, a slope of amplitude, j jitter} */
    S.plate = (r, o) => { const l = []; for (let i = 0; i < o.n; i++) { const f = max(30, o.f0 + o.df * (i + (r() - .5) * (o.j === undefined ? .8 : o.j))), q = f / o.f0; l.push([f, pow(q, -(o.a === undefined ? .6 : o.a)) * r.a(.35, 1) * r.s(), max(.004, o.t * pow(q, -(o.ts === undefined ? .7 : o.ts)) * r.v(.25))]); } return l; };
    /* bars, tubes, bells: given ratios; each mode split in two for a slow beat */
    S.RAT = { bar: [1, 2.756, 5.404, 8.933, 13.34, 18.64], tube: [1, 2.71, 5.15, 8.25, 11.9], plate: [1, 1.58, 2.24, 2.92, 3.46, 4, 4.6, 5.2, 6.1], glass: [1, 1.82, 2.75, 3.9, 5.1, 6.7, 8.2], wood: [1, 1.9, 2.57, 3.6, 4.95, 6.3], bell: [.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.4], disc: [1, 1.73, 2.33, 3.91, 4.11, 6.3] };
    S.bar = (r, kind, f, t, o) => { o = o || {}; const l = [], a = o.a === undefined ? .5 : o.a, ts = o.ts === undefined ? .6 : o.ts, b = o.beat || 0; for (const q of Array.isArray(kind) ? kind : S.RAT[kind]) { const F = f * q * r.v(o.j === undefined ? .012 : o.j), g = pow(q, -a) * r.a(.6, 1), T = t * pow(q, -ts) * r.v(.15); if (b) { l.push([F * (1 + b), g * .55, T], [F * (1 - b), g * .5, T * .9]); } else l.push([F, g * r.s(), T]); } return l; };

    /* ---- small building blocks (all are ADDED to out at time 'at') ---- */
    /* soft low blow: a sine that falls from f0 to f1 */
    S.thump = (out, at, f0, f1, t60, g, k) => { const n = ceil(t60 * SR * 1.15), x = new Float32Array(n), d = pow(10, -3 / (t60 * SR)), kk = exp(-(k || 45) / SR); let p = 0, e = g, q = 1; const na = SR * .0025; for (let i = 0; i < n; i++) { p += TAU * (f1 + (f0 - f1) * q) / SR; q *= kk; x[i] = sin(p) * e * (i < na ? i / na : 1); e *= d; } return S.add(out, x, at); };
    /* filtered noise burst  o:{a attack s, d t60 s, f, q (band pass), hp, lp, k steepness, g} */
    S.burst = (out, at, o, r) => { const x = S.solo(() => { const y = S.white(ceil(((o.a || .0008) + o.d * 1.1) * SR), r); if (o.hp) S.hp(y, o.hp, .7, o.k); if (o.lp) S.lp(y, o.lp, .7, o.k); if (o.f) S.bp(y, o.f, o.q || 1, o.k); return S.ad(y, o.a || .0008, o.d); }); return S.add(out, x, at, o.g === undefined ? 1 : o.g); };
    /* Minnaert bubble: rings at f, rises a little while it reaches the surface */
    S.bubble = (out, at, f, g, rise) => { const rad = 3 / f, d = .13 / rad + .0072 * pow(rad, -1.5), n = ceil(min(.5, 7.5 / d) * SR), x = new Float32Array(n), s = d * (rise === undefined ? .12 : rise), k = exp(-d / SR); let p = 0, e = g; for (let i = 0; i < n; i++) { p += TAU * min(16000, f * (1 + s * i / SR)) / SR; x[i] = sin(p) * e * min(1, i / 20); e *= k; } return S.add(out, x, at); };
    /* cloud of bubbles between t0 and t1.  dens per s (number or fn of 0..1), f range, g */
    S.bubbles = (out, t0, t1, dens, lo, hi, g, r, rise) => { let t = t0; for (;;) { const d = typeof dens === 'function' ? max(.5, dens((t - t0) / (t1 - t0))) : dens; t += -log(1 - r()) / d; if (t >= t1) break; const f = r.x(lo, hi); S.bubble(out, t, f, g * pow(r(), 1.6) * pow(lo / f, .35), rise); } return out; };
    /* rustling, crinkling: many tiny noise grains  o:{dens, len, lo, hi, g, q, env fn(0..1)} */
    S.rustle = (out, t0, t1, o, r) => { let t = t0; const T = t1 - t0; for (;;) { const e = o.env ? o.env((t - t0) / T) : 1; t += -log(1 - r()) / max(2, o.dens * (.25 + .75 * e)); if (t >= t1) break; S.burst(out, t, { a: (o.len || .012) * r.a(.1, .5), d: (o.len || .012) * r.a(.6, 1.8), f: r.x(o.lo, o.hi), q: o.q || 1.2, g: (o.g || 1) * e * pow(r(), 1.5) }, r); } return out; };
    /* sticky squeak (rubber on vinyl, brakes, hinges): asymmetrical wave with a wandering pitch  o:{f fn(0..1)->Hz, len, g, rough, lp} */
    S.squeak = (out, at, o, r) => { const n = ceil(o.len * SR), x = new Float32Array(n), w = S.wob(o.len, o.wr || 40, r); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += o.f(u) * (1 + w(i / SR) * (o.rough || .03)) / SR; const q = p % 1; x[i] = (q < .82 ? q / .82 : (1 - q) / .18) * 2 - 1; } S.solo(() => { S.hp(x, 300); if (o.lp) S.lp(x, o.lp); if (o.res) for (const q of o.res) S.pk(x, q[0], q[1], q[2]); }); S.am(x, t => { const u = t / o.len; return (o.env ? o.env(u) : pow(sin(PI * min(1, max(0, u))), .7)) * (.8 + .2 * w(t * 1.7)); }); return S.add(out, x, at, o.g); };
    /* creak: irregular stick-slip pulses that excite a body (modes) */
    S.creak = (out, at, o, r) => { let t = 0; const w = S.wob(o.len, 7, r); while (t < o.len) { const u = t / o.len, f = (typeof o.f === 'function' ? o.f(u) : o.f) * (1 + .3 * w(t)); S.modes(out, at + t, o.modes, S.tap(o.ms || .4, 0, r), o.g * (o.env ? o.env(u) : sin(PI * u)) * r.a(.5, 1)); t += r.v(.18) / max(5, f); } return out; };

    /* ---- oscillators ---- */
    const F = f => typeof f === 'function' ? f : () => f;
    S.sine = (n, f, ph) => { const x = new Float32Array(n); if (typeof f === 'number') { const w = TAU * f / SR; for (let i = 0; i < n; i++) x[i] = sin(w * i + (ph || 0)); return x; } let p = ph || 0, q = TAU * f(0) / SR; for (let i = 0; i < n; i++) { if (!(i & 15)) q = TAU * f(i / SR) / SR; x[i] = sin(p); p += q; } return x; };
    const blep = (t, d) => { if (t < d) { t /= d; return t + t - t * t - 1; } if (t > 1 - d) { t = (t - 1) / d; return t * t + t + t + 1; } return 0; };
    S.saw = (n, f, ph) => { const x = new Float32Array(n), g = F(f); let p = ph === undefined ? .5 : ph, d = g(0) / SR; for (let i = 0; i < n; i++) { if (!(i & 15)) d = g(i / SR) / SR; x[i] = 2 * p - 1 - blep(p, d); p += d; if (p >= 1) p -= 1; } return x; };
    S.pulse = (n, f, pw, ph) => { const x = new Float32Array(n), g = F(f), h = F(pw === undefined ? .5 : pw); let p = ph || 0, d = g(0) / SR, w = h(0); for (let i = 0; i < n; i++) { if (!(i & 15)) { d = g(i / SR) / SR; w = h(i / SR); } let y = p < w ? 1 : -1; y += blep(p, d); let q = p - w; if (q < 0) q += 1; y -= blep(q, d); x[i] = y - (2 * w - 1); p += d; if (p >= 1) p -= 1; } return x; };
    /* FM pair: carrier f, modulator f*ratio, index fn(t) or number */
    S.fm = (n, f, ratio, idx, fb) => { const x = new Float32Array(n), g = F(f), h = F(idx); let p = 0, m = 0, d = g(0) / SR, k = h(0), y = 0; for (let i = 0; i < n; i++) { if (!(i & 15)) { d = g(i / SR) / SR; k = h(i / SR); } y = sin(TAU * m + (fb || 0) * y); x[i] = sin(TAU * p + k * y); p += d; m += d * ratio; if (p > 1) p -= 1; if (m > 1) m -= 1; } return x; };
    /* plucked string (Karplus-Strong with tuned all-pass)  o:{t60, br 0..1 brightness, pos pick position, damp Hz} */
    S.pluck = (n, f, o, r) => {
      const x = new Float32Array(n), br = o.br === undefined ? .5 : o.br, P = SR / f, b = .5 * (1 - br * .9), N = max(2, floor(P - b - .3)), fr = P - b - N, c = (1 - fr) / (1 + fr), g = pow(10, -3 / (o.t60 * f)), d = new Float32Array(N), e = S.solo(() => S.lp1(S.white(N, r), 800 + br * 9000)); let m = 0; for (let i = 0; i < N; i++) m += e[i]; m /= N; const pk = floor(N * (o.pos || .18)); for (let i = 0; i < N; i++) d[i] = (e[i] - m) - (o.pos === 0 ? 0 : .8 * (e[(i - pk + N) % N] - m));
      let j = 0, last = 0, ax = 0, ay = 0; for (let i = 0; i < n; i++) { const y = d[j]; x[i] = y; const s = (y * (1 - b) + last * b) * g; last = y; const q = c * s + ax - c * ay; ax = s; ay = q; d[j] = q; if (++j === N) j = 0; } return S.unit(x);
    };

    /* ---- space ---- */
    /* small feedback delay network: baked room for things that are far away.  returns [L, R] (or one channel with mono) */
    S.verb = (x, t60, o, r) => {
      o = o || {}; const n = x.length, z = o.size || 1, D = [1117, 1361, 1423, 1619, 1187, 1277, 1493, 1559].map(d => round(d * z)), B = D.map(d => new Float32Array(d)), J = new Int32Array(8), G = D.map(d => pow(10, -3 * d / SR / t60)), k = 1 - exp(-TAU * (o.lp || 6000) / SR), Y = new Float32Array(8), v = new Float32Array(8), L = new Float32Array(n), R = new Float32Array(n), dry = o.dry || 0, wet = o.wet === undefined ? 1 : o.wet;
      const run = (i0, st) => { for (let i = i0; i < n; i++) { const q = x[i] * .35 + 1e-18; for (let a = 0; a < 8; a++) { Y[a] += (B[a][J[a]] - Y[a]) * k; v[a] = Y[a] * G[a]; } for (let h = 1; h < 8; h <<= 1) for (let a = 0; a < 8; a += h * 2) for (let b = a; b < a + h; b++) { const p = v[b], s = v[b + h]; v[b] = p + s; v[b + h] = p - s; } for (let a = 0; a < 8; a++) { B[a][J[a]] = v[a] * .353553 + q; if (++J[a] === D[a]) J[a] = 0; } if (st) { L[i] = x[i] * dry + (Y[0] - Y[2] + Y[4] - Y[6]) * wet; R[i] = x[i] * dry + (Y[1] - Y[3] + Y[5] - Y[7]) * wet; } } };
      if (S.wrap) run(max(0, n - round(t60 * SR)), false); run(0, true); if (o.mono) { for (let i = 0; i < n; i++) L[i] = (L[i] + R[i]) * .6; return L; } return [L, R];
    };
    /* place a mono signal in stereo: a few early reflections */
    S.wide = (x, r, amt) => { const n = x.length, L = x.slice(), R = x.slice(); for (let i = 0; i < 6; i++) { const y = S.lp1(x.slice(), r.a(2500, 7000)), g = (amt || .3) * pow(.75, i) * r.s(); S.add(i & 1 ? L : R, y, r.a(.004, .035), g); } return [L, R]; };
    /* half the sample rate (windowed sinc) for dull sounds: saves memory */
    const HB = (() => { const h = [], M = 47; for (let i = 0; i < M; i++) { const t = i - (M - 1) / 2; h.push((t ? sin(PI * t * .46) / (PI * t) : .46) * (.42 - .5 * cos(TAU * i / (M - 1)) + .08 * cos(2 * TAU * i / (M - 1)))); } return h; })();
    S.half = x => { const n = x.length, m = floor(n / 2), y = new Float32Array(m), M = HB.length, c = (M - 1) / 2; for (let i = 0; i < m; i++) { let s = 0; for (let k = 0; k < M; k++) { let j = i * 2 + k - c; if (S.wrap) j = (j + n) % n; else if (j < 0 || j >= n) continue; s += x[j] * HB[k]; } y[i] = s; } return y; };

    /* ---- finishing ---- */
    /* loudness: K-weighted; loops: mean, one-shots: loudest 50 ms */
    S.loud = (ch, loop, hz) => { let best = 0, tot = 0, c = 0; const n = ch[0].length, W = floor(2205 / (hz || 1)), k = ch.map(q => { const y = q.slice(); const w = S.wrap; S.wrap = loop; S.bq(y, 'hs', 1500 * (hz || 1), .7, 4); S.bq(y, 'hp', 60 * (hz || 1), .5); S.wrap = w; return y; }); for (let i = 0; i < n; i += W >> 1) { let s = 0; for (const y of k) for (let j = i, e = min(n, i + W); j < e; j++) s += y[j] * y[j]; s /= W; if (s > best) best = s; if (i + W <= n || !c) { tot += s; c++; } } return sqrt(loop ? tot / max(1, c) : best); };
    /* spectral balance: bring the octave bands (63 125 250 500 1k 2k 4k 8k 14k) close to a target in dB, as known from recordings of the real thing. Changes only the colour, not the movement of the sound */
    const OCT = S.OCT = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 14000];
    S.bands = x => OCT.map(f => { const y = S.bp(x.slice(), f, 1.41); let s = 0; for (let i = 0; i < y.length; i++) s += y[i] * y[i]; return 10 * Math.log10(s / y.length + 1e-14); });
    S.match = (ch, T, amt) => { const x = ch[0]; for (let it = 0; it < 3; it++) { const m = S.bands(x), w = T.map(t => pow(10, t / 24)); let a = 0, b = 0; T.forEach((t, i) => { a += (t - m[i]) * w[i]; b += w[i]; }); a /= b; T.forEach((t, i) => { const g = S.clamp((t - m[i] - a) * (it ? .7 : .8) * (amt || 1), -15, 13); if (abs(g) < .5) return; for (const c of ch) { if (i === 0) S.ls(c, 88, g); else if (i === 8) S.hs(c, 11000, g); else S.pk(c, OCT[i], 1.05, g); } }); } return ch; };
    /* one bad sample would silence a filter of the mixer for good: never let it out */
    S.clean = ch => { let bad = 0; for (const c of ch) for (let i = 0; i < c.length; i++) if (!(c[i] < 1e4 && c[i] > -1e4)) { c[i] = 0; bad++; } return bad; };
    S.def = (name, o, fn) => { S.defs[name] = Object.assign({ name, n: 1, db: -12 }, o, { fn }); };
    S.render = function (name, v) {
      const d = S.defs[name]; if (!d) throw new Error('no sound ' + name); const r = S.rng(S.hash(name) + (v || 0) * 7919); let x; S.wrap = !!d.loop; let half = !!d.half;
      let ch; try { x = d.fn(r, v || 0, d); ch = Array.isArray(x) ? x : [x]; S.bad = S.clean(ch); if (d.eq) S.match(ch, d.eq, d.eqa); } finally { S.wrap = false; } let n = ch[0].length; if (d.raw) { if (half) ch = ch.map(S.half); return { ch, sr: half ? SR / 2 : SR, lost: 0 }; }
      if (d.loop) { S.wrap = true; for (const c of ch) { let m = 0; for (let i = 0; i < n; i++) m += c[i]; m /= n; for (let i = 0; i < n; i++) c[i] -= m; S.hp1(c, 18); if (half) { c.h = S.half(c); if (d.half === 2) c.h = S.half(c.h); } } S.wrap = false; if (half) ch = ch.map(c => c.h); }
      else {
        for (const c of ch) S.hp1(c, 18); let pk = 0; for (const c of ch) pk = max(pk, S.peak(c)); let a = 0, b = n - 1; const lo = pk * .001; const loud = i => { for (const c of ch) if (abs(c[i]) > lo) return true; return false; }; while (b > 64 && !loud(b)) b--; if (d.trim !== false) while (a < b && !loud(a)) a++; a = max(0, a - 20); b = min(n, b + 440);
        ch = ch.map(c => S.fade(c.slice(a, b), .0004, d.tail || .012)); if (half) ch = ch.map(S.half); if (d.half === 2) ch = ch.map(S.half);
      }
      let pk = 0; for (const c of ch) pk = max(pk, S.peak(c)); const L = S.loud(ch, !!d.loop, half ? (d.half === 2 ? 4 : 2) : 1) || 1e-9; let g = .1 / L, lost = 0; const lim = d.loop ? .9 : .97; if (g * pk > lim) { lost = 20 * Math.log10(g * pk / lim); g = lim / pk; } for (const c of ch) S.gain(c, g); return { ch, sr: half ? SR / (d.half === 2 ? 4 : 2) : SR, lost };
    };
  }, -10);

  /* ================= impulse responses of the places (energy 1 per channel, without the direct sound) ================= */
  A.lib(function (S) {
    'use strict';
    /* o: len s ; on = build-up s ; b = [[Hz from, Hz to, t60, level], …] diffuse tail by band ; er = [[ms, level, low-pass Hz, pan -1..1], …] first echoes ; fl = [period ms, t60, level, Hz] flutter between two parallel hard walls ; ring = [[Hz, level, t60]] metal roof */
    const { exp, pow, floor, sqrt } = Math, SR = S.SR, ir = (name, o) => S.def('ir_' + name, { raw: 1, st: 1, pre: 0 }, r => {
      const n = floor(o.len * SR), out = [0, 1].map(c => {
        const x = new Float32Array(n); for (const [lo, hi, t60, g] of o.b) { const y = S.white(n, r); if (lo) S.hp(y, lo, .6); if (hi) S.lp(y, hi, .6); const k = pow(10, -3 / (t60 * SR)); let e = g; for (let i = 0; i < n; i++) { x[i] += y[i] * e * (1 - exp(-i / (o.on * SR))); e *= k; } }
        if (o.fl) { const [p, t60, g, f] = o.fl; for (let i = 0; i * p / 1000 < t60 * .8; i++) { const y = S.white(90, r); S.ad(y, .0002, .002); S.bp(y, f * r.v(.1), .8); S.add(x, y, .002 + i * p / 1000 * (1 + c * .013) + r() * .0004, g * pow(10, -3 * i * p / 1000 / t60)); } }
        for (const [ms, g, f, p] of o.er || []) { const y = S.white(160, r); S.ad(y, .0003, .004); S.lp1(y, f); S.lp1(y, f * 1.5); S.add(x, y, ms / 1000 * (1 + (c ? .02 : -.02) * (p || 0)), g * (c ? 1 + (p || 0) * .7 : 1 - (p || 0) * .7) * 2.2); }
        if (o.ring) for (const q of o.ring) S.modes(x, .01, [[q[0] * r.v(.01), q[1] * .02, q[2]]]);
        return S.fade(x, 0, o.len * .12); }); let e = 0; for (const c of out) for (let i = 0; i < n; i++) e += c[i] * c[i]; const g = 1 / sqrt(e / 2); for (const c of out) S.gain(c, g); return out; });
    ir('bath', { len: 1.5, on: .004, b: [[90, 400, 1.15, .5], [400, 2500, 1.5, 1], [2500, 7000, 1, .8], [7000, 0, .55, .45]], fl: [8.8, .7, .8, 1700], er: [[5, .9, 9000, -.6], [7.5, .8, 9000, .7], [11, .7, 8000, .2], [14, .6, 8000, -.8], [19, .5, 7000, .5]] });
    ir('corridor', { len: 1.7, on: .012, b: [[90, 350, 1.1, .7], [350, 2000, 1.45, 1], [2000, 6000, .9, .55], [6000, 0, .45, .22]], fl: [9.6, .55, .55, 1300], er: [[6, .6, 6000, -.9], [6.8, .6, 6000, .9], [16, .5, 5000, 0], [27, .4, 4500, .3], [64, .35, 3500, -.2], [103, .25, 2800, .2]] });
    ir('atrium', { len: 3, on: .03, b: [[70, 300, 2.2, .8], [300, 1800, 2.7, 1], [1800, 5000, 1.7, .5], [5000, 0, .8, .18]], er: [[14, .7, 6000, -.7], [21, .7, 6000, .8], [33, .6, 5000, -.3], [46, .5, 4500, .5], [61, .5, 4000, -.8], [82, .4, 3500, .4], [118, .3, 3000, 0]], ring: [[212, .5, 1.1], [337, .4, .9], [518, .3, .7]] });
    ir('hall', { len: 1.2, on: .008, b: [[80, 350, .95, .8], [350, 2200, 1, 1], [2200, 6000, .7, .5], [6000, 0, .4, .2]], er: [[8, .7, 6000, -.5], [11, .7, 6000, .7], [17, .5, 5000, -.8], [24, .5, 5000, .3], [38, .35, 4000, 0]] });
    ir('room', { len: .5, on: .003, b: [[80, 350, .5, .8], [350, 2200, .38, 1], [2200, 7000, .3, .6], [7000, 0, .2, .3]], er: [[4, .9, 7000, -.6], [6, .8, 6500, .6], [9, .6, 6000, .3], [13, .5, 5000, -.4]] });
    ir('stair', { len: 2.2, on: .006, b: [[90, 350, 1.6, .7], [350, 2500, 2, 1], [2500, 6500, 1.3, .7], [6500, 0, .6, .3]], fl: [8.2, 1.1, .85, 1500], er: [[5, .9, 8000, .8], [8, .8, 7000, -.8], [15, .6, 6000, .2], [29, .5, 5000, -.3]] });
    ir('outdoor', { len: 1.3, on: .05, b: [[80, 500, .9, .5], [500, 2500, .8, .5], [2500, 0, .4, .15]], er: [[38, .9, 3200, -.6], [62, .9, 2800, .7], [97, .7, 2400, -.2], [151, .5, 2000, .5], [236, .35, 1500, -.6]] });
    ir('shed', { len: .8, on: .004, b: [[120, 500, .55, .7], [500, 3000, .6, 1], [3000, 0, .4, .6]], er: [[9, 1, 7000, -.3], [13, .9, 7000, .5], [22, .6, 5000, -.5]], ring: [[305, .6, .4], [472, .5, .35], [731, .4, .3]] });
    ir('dead', { len: .14, on: .001, b: [[80, 600, .1, 1], [600, 0, .06, .5]], er: [[1.5, .8, 3000, -.4], [2.6, .8, 3000, .4]] });
  }, 5);

  /* ================= 2. render farm ================= */
  const F = A.farm = { mode: 'none', jobs: [], busy: 0, done: 0, ms: 0, mb: 0, err: [], workers: [], cb: null }; let nid = 1; const wait = new Map();
  A.S = {};
  F.start = function (libs, n) {
    F.libs = libs; for (const f of libs) f(A.S); if (BY.q && BY.q.get('noworker') !== null) { F.mode = 'main'; lite(); return; }
    const boot = function (l) { const S = {}; for (const f of l) f(S); self.onmessage = e => { const q = e.data, t = performance.now(); try { const o = q.call ? S[q.call](q.args) : S.render(q.name, q.v); S.clean(o.ch); self.postMessage({ id: q.id, ch: o.ch, sr: o.sr, lost: o.lost, ms: performance.now() - t }, o.ch.map(c => c.buffer)); } catch (err) { self.postMessage({ id: q.id, err: String(err && err.stack || err) }); } }; self.postMessage({ ready: 1 }); };
    const src = '(' + boot + ')([' + libs.map(f => '(' + f + ')').join(',\n') + '])';
    const make = url => { const w = new Worker(url); w.free = false; w.onmessage = e => { const m = e.data; if (m.ready) { w.free = true; F.late = false; F.mode = 'worker'; clearTimeout(F.dog); pump(); return; } w.free = true; F.busy--; finish(m); pump(); }; w.onerror = e => { if (e.preventDefault) e.preventDefault(); w.dead = true; w.free = false; if (F.workers.every(q => q.dead)) toMain(); }; F.workers.push(w); return w; };
    try { const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); F.mode = 'starting'; for (let i = 0; i < (n || 1); i++) make(u); F.dog = setTimeout(slow, 8000); } catch (e) { toMain(); }
  };
  /* a busy computer: the workers need long to start. Until they report only what is needed at once is made here */
  const slow = () => { if (F.mode !== 'starting') return; F.mode = 'main'; F.late = true; F.dog = setTimeout(() => { if (F.late) toMain(); }, 40000); };
  /* no worker allowed: fewer variations, because the picture has to wait for every single one */
  const lite = () => { for (const k in A.S.defs) if (!/^(i_|ir_)/.test(k) && A.S.defs[k].n > 2) A.S.defs[k].n = 2; F.jobs = F.jobs.filter(j => j.call || /^(i_|ir_)/.test(j.name) || j.v < 2); };
  const toMain = () => { if (F.mode === 'main' && !F.late) return; F.late = false; for (const w of F.workers) { try { w.terminate(); } catch (e) { } } F.workers = []; F.mode = 'main'; for (const j of wait.values()) F.jobs.unshift(j); wait.clear(); F.busy = 0; lite(); };
  const finish = m => { const j = wait.get(m.id); if (!j) return; wait.delete(m.id); if (m.err) { F.err.push(j.name + ': ' + m.err); console.error('[audio] ' + j.name + ': ' + m.err); j.fail = true; if (j.no) j.no(new Error(m.err)); } else { F.done++; F.ms += m.ms || 0; let b = 0; for (const c of m.ch) b += c.length * 4; F.mb += b / 1048576; j.lost = m.lost; j.ms = m.ms; } if (j.call) { if (!m.err && j.ok) { const b = new AudioBuffer({ length: Math.max(1, m.ch[0].length), numberOfChannels: m.ch.length, sampleRate: m.sr }); m.ch.forEach((c, i) => b.copyToChannel(c, i)); j.ok(b); } return; } if (F.cb) F.cb(j, m); };
  /* calm = the picture is moving and we are on its thread: running sounds, instruments and room echoes take long, they wait for a menu or (if somebody asked for them) for their share of the time */
  const heavy = j => { const d = !j.call && A.S.defs[j.name]; return !!d && (!!d.loop || /^(i_|ir_)/.test(j.name)); };
  const next = (lim, calm, rest) => { let b = -1, bp = lim || 1e9; for (let i = 0; i < F.jobs.length; i++) { const j = F.jobs[i], p = j.pri; if (p >= bp || calm && (p >= 100 || rest || F.late) && heavy(j)) continue; bp = p; b = i; } return b < 0 ? null : F.jobs.splice(b, 1)[0]; };
  const pump = () => { if (F.mode !== 'worker') return; for (const w of F.workers) if (w.free && !w.dead) { const j = next(); if (!j) return; w.free = false; F.busy++; j.id = nid++; wait.set(j.id, j); w.postMessage({ id: j.id, name: j.name, v: j.v, call: j.call, args: j.args }); } };
  /* ask for one variation of one sound; small pri = sooner */
  F.want = function (name, v, pri) { for (const j of F.jobs) if (j.name === name && j.v === v) { if (pri < j.pri) j.pri = pri; return j; } for (const j of wait.values()) if (j.name === name && j.v === v) return j; const j = { name, v, pri }; F.jobs.push(j); pump(); return j; };
  /* call S[fn](args) in the background -> Promise<AudioBuffer> (spoken lines) */
  F.ask = (fn, args, pri) => new Promise((ok, no) => { F.jobs.push({ name: '#' + fn, call: fn, args, pri: pri || 0, ok, no }); pump(); });
  /* main thread mode: call every frame with a time budget. Everything that can wait takes at most 1/13 of the time (1/3 in menus) */
  F.tick = function (budget) { if (F.mode !== 'main' || !F.jobs.length) return; const t0 = performance.now(); let t = t0; do { const rest = t < (F.rest || 0), j = next(F.late || rest ? 6 : 1e9, budget < 5, rest); if (!j) return; j.id = nid++; wait.set(j.id, j); let m; try { const o = j.call ? A.S[j.call](j.args) : A.S.render(j.name, j.v); A.S.clean(o.ch); m = { id: j.id, ch: o.ch, sr: o.sr, lost: o.lost, ms: performance.now() - t }; } catch (e) { m = { id: j.id, err: String(e && e.stack || e) }; } const ms = performance.now() - t; finish(m); t = performance.now(); if (j.pri >= 6 || heavy(j)) F.rest = t + ms * (budget >= 5 ? 2 : j.pri < 100 ? 4 : 12); } while (t - t0 < budget); };
})();
