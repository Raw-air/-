/* 碧苑 — game core: system registry, clock, timers, cancellable scripts, money, flags, save games. (owner: main; contract in docs/GAME.md)
   BY.game.system(name, order, {init(), reset(), update(dt), save(), load(o)})     modules register here; update runs in rising order
   BY.game.run(async S => {...}, {name}) -> handle {cancel(), done, promise}       S.wait(sec) S.until(fn[,timeout]) S.frame() ; every await ends with BY.CANCEL when cancelled
   BY.game.after(sec, fn)  .every(sec, fn)  .tween(sec, k => {}, ease)             game time; each returns {stop()}
   BY.game.hour (0..24) .day .minute()  .setHour(h)  .skipTo(h)  .night (0..1)  .between(h0,h1)      events 'minute' (h,m), 'hour' (h), 'day' (n)
   BY.game.money .earn(n, why) .spend(n, why) -> bool     events 'money' (now, diff, why)
   BY.game.flag(name[, value])                            story flags, saved. event 'flag:<name>'
   BY.game.stat(name, +n)                                 counters for the statistics page
   BY.game.save(slot) .load(slot) .slots()                localStorage, always inside try/catch */
(function () {
  'use strict';
  const BY = window.BY, KEY = 'biyuan_gta_';
  const G = BY.game = { state: 'boot', t: 0, real: 0, dt: 0, timeScale: 1, day: 1, hour: 7.6, clockRate: .5 / 60, clockStop: 0, money: 500, flags: {}, stats: {}, sys: [], byName: {}, frame: 0, slowmo: 1 };
  BY.CANCEL = { cancelled: true };

  G.system = function (name, order, o) { o.name = name; o.order = order; G.sys.push(o); G.byName[name] = o; G.sys.sort((a, b) => a.order - b.order); return o; };
  const each = (fn, ...a) => { for (const s of G.sys) if (s[fn]) { try { s[fn](...a); } catch (e) { report(s.name + '.' + fn, e); } } };
  const seen = {}; const report = G.report = (where, e) => { if (e === BY.CANCEL) return; const k = where + (e && e.message); seen[k] = (seen[k] || 0) + 1; if (seen[k] < 4) console.error('[game] ' + where + ': ' + (e && e.stack || e)); };
  G.init = async function (progress) { let i = 0; for (const s of G.sys) { if (s.init) { try { await s.init(); } catch (e) { report(s.name + '.init', e); } } i++; if (progress) progress(i / G.sys.length, s.name); } };
  /* fresh game */
  G.reset = function () { G.cancelAll(); timers.length = 0; G.t = 0; G.day = 1; G.hour = 7.6; G.clockStop = 0; G.money = 500; G.flags = {}; G.stats = {}; G.timeScale = 1; G.slowmo = 1; each('reset'); BY.emit('money', G.money, 0); };

  /* ---- timers ---- */
  const timers = []; const add = o => { timers.push(o); o.stop = () => { o.dead = true; }; return o; };
  G.after = (sec, fn) => add({ t: sec, fn }); G.every = (sec, fn) => add({ t: sec, per: sec, fn });
  G.ease = { lin: k => k, io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) * (1 - k), in: k => k * k, out3: k => 1 - Math.pow(1 - k, 3), back: k => { const s = 1.6, q = k - 1; return q * q * ((s + 1) * q + s) + 1; }, bounce: k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; } };
  G.tween = (sec, fn, ease) => { const e = typeof ease === 'function' ? ease : G.ease[ease || 'io']; return add({ t: 0, len: Math.max(1e-4, sec), tw: k => fn(e(k), k) }); };
  const tick = dt => { for (let i = 0; i < timers.length; i++) { const o = timers[i]; if (o.dead) continue; try { if (o.tw) { o.t += dt; const k = Math.min(1, o.t / o.len); o.tw(k); if (k >= 1) o.dead = true; } else { o.t -= dt; if (o.t <= 0) { if (o.per) o.t += o.per; else o.dead = true; if (o.fn() === false) o.dead = true; } } } catch (e) { o.dead = true; report('timer', e); } } for (let i = timers.length - 1; i >= 0; i--) if (timers[i].dead) timers.splice(i, 1); };

  /* ---- scripts ---- */
  const scripts = new Set();
  class Script {
    constructor(name) { this.name = name || 'script'; this.w = []; this.cancelled = false; this.done = false; this.clean = []; }
    _wait(test) { if (this.cancelled) return Promise.reject(BY.CANCEL); return new Promise((ok, no) => { this.w.push({ test, ok, no }); }); }
    wait(sec) { let t = sec; return this._wait(dt => (t -= dt) <= 0); }
    frame() { let n = 1; return this._wait(() => n-- <= 0); }
    /* resolves with the first truthy value of fn() ; false after timeout seconds */
    until(fn, timeout) { let t = timeout === undefined ? 1e18 : timeout; const w = { v: 0 }; return this._wait(dt => { const v = fn(); if (v) { w.v = v; return true; } return (t -= dt) <= 0; }).then(() => w.v || false); }
    /* wait for any promise, but stay cancellable */
    of(p) { let d = 0, v, e; Promise.resolve(p).then(x => { v = x; d = 1; }, x => { e = x; d = 2; }); return this._wait(() => d).then(() => { if (d === 2) throw e; return v; }); }
    onEnd(fn) { this.clean.push(fn); return fn; }
    _tick(dt) { const l = this.w; for (let i = 0; i < l.length; i++) { let r = false; try { r = l[i].test(dt); } catch (e) { const w = l.splice(i--, 1)[0]; w.no(e); continue; } if (r) { const w = l.splice(i--, 1)[0]; w.ok(); } } }
    cancel() { if (this.done || this.cancelled) return; this.cancelled = true; const l = this.w; this.w = []; for (const w of l) w.no(BY.CANCEL); }
  }
  BY.Script = Script;
  G.run = function (fn, o) { const s = new Script(o && o.name); if (o && o.extend) o.extend(s); scripts.add(s); const end = () => { s.done = true; scripts.delete(s); for (const f of s.clean.splice(0)) { try { f(); } catch (e) { report('script end ' + s.name, e); } } }; s.promise = Promise.resolve().then(() => fn(s)).then(v => { s.result = v; end(); return v; }, e => { end(); if (e !== BY.CANCEL) { s.error = e; if (!(e && e.handled)) report('script ' + s.name, e); } }); return s; };
  G.cancelAll = () => { for (const s of [...scripts]) s.cancel(); };

  /* ---- clock ---- */
  let lastM = -1, lastH = -1;
  G.minute = () => Math.floor((G.hour % 1) * 60); G.between = (a, b) => a <= b ? G.hour >= a && G.hour < b : G.hour >= a || G.hour < b;
  G.timeText = () => { const m = Math.floor(G.hour * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  G.setHour = h => { G.hour = ((h % 24) + 24) % 24; lastM = -1; lastH = Math.floor(G.hour); BY.emit('clock_set', G.hour); };
  /* jump forward to hour h (next day if already past) */
  G.skipTo = h => { if (h <= G.hour) { G.day++; BY.emit('day', G.day); } G.setHour(h); };
  const clock = dt => { if (G.clockStop > 0) return; G.hour += dt * G.clockRate; if (G.hour >= 24) { G.hour -= 24; G.day++; BY.emit('day', G.day); } const m = Math.floor(G.hour * 60); if (m !== lastM) { lastM = m; BY.emit('minute', Math.floor(m / 60), m % 60); const h = Math.floor(m / 60); if (h !== lastH) { lastH = h; BY.emit('hour', h); } } };
  Object.defineProperty(G, 'night', { get: () => { const h = G.hour; return h < 12 ? 1 - BY.smooth(5.2, 6.6, h) : BY.smooth(17.6, 18.9, h); } });

  /* ---- money, flags, statistics ---- */
  G.earn = (n, why) => { n = Math.round(n); if (!n) return; G.money = Math.max(0, G.money + n); if (n > 0) G.stat('earned', n); BY.emit('money', G.money, n, why); };
  G.spend = (n, why) => { n = Math.round(n); if (G.money < n) { BY.emit('money_short', n); return false; } G.money -= n; G.stat('spent', n); BY.emit('money', G.money, -n, why); return true; };
  G.flag = function (k, v) { if (arguments.length > 1) { G.flags[k] = v; BY.emit('flag:' + k, v); BY.emit('flag', k, v); } return G.flags[k]; };
  G.stat = (k, n) => { if (n !== undefined) G.stats[k] = (G.stats[k] || 0) + n; return G.stats[k] || 0; };

  /* ---- main update: called by main.js with the real frame time ---- */
  G.update = function (dtReal) {
    G.frame++; G.real += dtReal; const run = G.state === 'play' || G.state === 'cutscene' || G.state === 'dead' || G.state === 'busted'; const dt = G.dt = run ? Math.min(dtReal, .05) * G.timeScale * G.slowmo : 0;
    if (run) { G.t += dt; G.stat('time', dtReal); if (G.state === 'play') clock(dt); tick(dt); for (const s of [...scripts]) s._tick(dt); }
    for (const s of G.sys) { if (s.update && (run || s.always)) { try { s.update(dt, dtReal); } catch (e) { report(s.name + '.update', e); } } }
  };
  G.setState = s => { if (s === G.state) return; const o = G.state; G.state = s; BY.emit('state', s, o); };

  /* ---- save games ---- */
  const store = { get(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return store.m[k] || null; } }, set(k, v) { store.m[k] = v; try { localStorage.setItem(KEY + k, v); return true; } catch (e) { return false; } }, del(k) { delete store.m[k]; try { localStorage.removeItem(KEY + k); } catch (e) { } }, m: {} };
  G.store = store;
  G.snapshot = function () { const o = { v: 1, at: new Date().toISOString(), t: G.t, day: G.day, hour: G.hour, money: G.money, flags: G.flags, stats: G.stats, sys: {} }; for (const s of G.sys) if (s.save) { try { o.sys[s.name] = s.save(); } catch (e) { report(s.name + '.save', e); } } return o; };
  G.restore = function (o) { G.reset(); G.t = o.t || 0; G.day = o.day || 1; G.setHour(o.hour === undefined ? 7.6 : o.hour); G.money = o.money || 0; G.flags = Object.assign({}, o.flags); G.stats = Object.assign({}, o.stats); for (const s of G.sys) if (s.load && o.sys && o.sys[s.name] !== undefined) { try { s.load(o.sys[s.name]); } catch (e) { report(s.name + '.load', e); } } BY.emit('money', G.money, 0); BY.emit('restored'); };
  G.save = function (slot) { const o = G.snapshot(), ok = store.set('save_' + (slot || 'auto'), JSON.stringify(o)); BY.emit('saved', slot || 'auto', ok); return ok; };
  G.load = function (slot) { const s = store.get('save_' + (slot || 'auto')); if (!s) return false; try { G.restore(JSON.parse(s)); return true; } catch (e) { report('load', e); return false; } };
  G.slots = () => ['auto', '1', '2', '3'].map(k => { const s = store.get('save_' + k); if (!s) return { slot: k, empty: true }; try { const o = JSON.parse(s); return { slot: k, at: o.at, day: o.day, hour: o.hour, money: o.money, progress: o.flags && o.flags.progress || 0, title: o.flags && o.flags.last_mission || '' }; } catch (e) { return { slot: k, empty: true }; } });
  /* settings (own key, not part of a save game) */
  G.settings = Object.assign({ quality: 'auto', sens: 1, invertY: false, fov: 92, master: .9, sfx: 1, music: .7, voice: .9, subtitles: true, headbob: 1, grain: 1, minimap: true, blood: false }, (() => { try { return JSON.parse(store.get('settings') || '{}'); } catch (e) { return {}; } })());
  G.setSetting = (k, v) => { G.settings[k] = v; store.set('settings', JSON.stringify(G.settings)); BY.emit('setting', k, v); BY.emit('setting:' + k, v); };
})();
