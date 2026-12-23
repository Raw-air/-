/* 碧苑 — 計時賽: four bicycle courses and one for the feet. Signs stand at the starts; bronze, silver and gold, own record as ghost (vehicles.js keeps it). Runs as mission 'trial'. (owner: missions)
   BY.side.trials {COURSE, medal:{key: 1..3}, best:{key: seconds}, par(key) -> [gold, silver, bronze], route(key), start(key)} */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util;

  /* ================= numbers and texts ================= */
  /* v: average speed of a gold ride on the straight (corners are taken from the course itself) ; mul: gold, silver, bronze ; pay for each medal the first time ; again: for a new record ; off: seconds beside the bicycle */
  const N = { v: 5.7, mul: [1.12, 1.28, 1.6], add: 1.5, pay: [200, 100, 50], again: 20, off: 7, near: 40, stairs: [24, 30, 40] };
  /* at: place of the table in missions.js where the sign stands ; pts: way of the course (x, z, ground floor), without: the course of the cup, ST.ring() in story_00_games.js ; back: the other way about ; pay: factor */
  const COURSE = {
    ring: { name: '後院折返', sub: '去得快不算，回得來才算', at: 'race', laps: 1, r: 2.1, col: '#c22630' },
    rev: { name: '西側逆行', sub: '跟大家反方向', at: 'west', laps: 1, r: 2.1, back: true, col: '#2c6e8f' },
    lot: { name: '停車場三圈', sub: '小心公務車', at: 'lot', laps: 3, r: 2.4, col: '#4b7a3e', pts: [[-4.4, 39.6], [.4, 40.6], [5, 42.4], [8.2, 46.6], [5.6, 51], [-1.5, 52.4], [-9, 51.4], [-11.6, 48.4], [-7.6, 45.6]] },
    inner: { name: '一樓迴廊夜賽', sub: '中隊長也是障礙物', at: 'corW1', laps: 1, r: 2.2, col: '#3b3f63', pay: 1.5, pts: [[-5.35, 14], [-5.35, 3], [0, -.8], [5.35, 3], [5.35, 14], [5.35, 24], [3.2, 30], [-3.2, 30.4], [-5.35, 24]] },
    stairs: { name: '樓梯王', sub: '一樓到三樓，再回來。用腳', at: 'tower_foot', foot: true, col: '#a4611f', way: ['tower_3', 'tower_foot'] }
  };
  const T = {
    title: '計時賽', medal: ['金牌', '銀牌', '銅牌'], sign: '計時賽', go: '開始計時賽', rec: t => `紀錄 ${t}`, none: '還沒有紀錄', par: p => `金 ${p[0]}　銀 ${p[1]}　銅 ${p[2]}`, need: '先等一下，有人在找你。', shut: '助教還在擺三角錐，路還沒開。等一下再來。', mount: '借你一台公用車。它的煞車有自己的想法。', off: '比賽中下車散步，算棄權', again: '再來一次', stop: '今天先這樣', new: '新紀錄！', next: (m, s) => `離${m}還差 ${s} 秒`,
    res: { 0: '黃金右腿。', 1: '再快一點點，你就會飛起來。', 2: '有完成。腳踏車也有完成。', 3: '騎得很優雅。非常非常優雅。' }, foot: '三樓碰到欄杆就折返。小心下樓，樓梯不等人。', up: '衝上{b:三樓}', down: '衝回{b:一樓}', inside: '在宿舍裡騎車，中隊長會有意見。', all: ['碧苑車神', '五面金牌。交通隊想找你談談，體育組也想。'], phone: k => `到「${k}」的牌子旁邊開始。`
  };
  const S = SD.trials = { COURSE, medal: {}, best: {}, start: k => BY.missions.start('trial', { data: { c: k } }) }, routes = {}, pars = {}; let signs = [], t = 0, blip = null, placed = false; const V = () => BY.vehicles, fmt = s => { const m = Math.floor(s / 60), q = s - m * 60; return m + ':' + (q < 10 ? '0' : '') + q.toFixed(1); };
  S.route = k => {
    if (routes[k]) return routes[k]; const C = COURSE[k], v = V(); if (!v || !v.route || C.foot) return null; let r = null; if (C.pts) r = v.route(C.pts.map(p => [p[0], 0, p[1]]), { closed: true, name: 'trial_' + k }); else { r = BY.story && BY.story.ring ? BY.story.ring(C.back) : null; } if (r) routes[k] = r; return r;
  };
  /* times from the shape of the course: slow corners cost what they cost */
  S.par = k => { if (pars[k]) return pars[k]; const C = COURSE[k]; if (C.foot) return pars[k] = N.stairs; const r = S.route(k); if (!r) return [60, 75, 95]; let s = 0; for (let i = 0; i < r.n; i++) s += r.h / Math.min(r.V[i], N.v); s *= C.laps; return pars[k] = N.mul.map(m => Math.round(s * m + N.add)); };
  const rank = (k, s) => { const p = S.par(k); return s <= p[0] ? 3 : s <= p[1] ? 2 : s <= p[2] ? 1 : 0; }, record = k => COURSE[k].foot ? S.best[k] || 0 : V() && V().best['trial_' + k] ? V().best['trial_' + k].t : S.best[k] || 0;
  const label = k => `${T.title}：${COURSE[k].name}（${record(k) ? T.rec(fmt(record(k))) : T.none}）`;

  /* ================= one run ================= */
  const mount = async (M, C, race) => { const v = V(), g = race.grid(0); if (!v.current || v.current.kind !== 'bike') { await M.fade(1, .25); const b = M.vehicle({ kind: 'bike', design: 'share', at: g, ry: g.ry, id: 'trial_bike', owner: 'player' }); if (!b) M.fail(T.need); b.enter({ now: true, force: true }); await M.until(() => v.current === b, 2); await M.fade(0, .3); M.help(T.mount, 5); } };
  const ride = async (M, k) => {
    const C = COURSE[k], v = V(), r = S.route(k); if (!r) { U.hud('help', T.shut, 5); return null; } const p = U.place(C.at), q = C.pts || C.back ? BY.story.line(r, p.x, p.z) : BY.story.line(r), race = v.race({ route: r, laps: C.laps, racers: [], start: q.s, r: C.r, ghost: true, key: 'trial_' + k, checkpoints: C.pts ? undefined : BY.story.gates(q) }); M.stepEnd(() => { if (!race.done) race.stop(); }); await mount(M, C, race); race.line(); let off = 0; const w = M.failIf(() => { if (v.current && v.current.kind === 'bike') off = 0; else off += G.dt; return off > N.off; }, T.off); await M.wait(.4); await M.of(race.start(3)); M.want({ kind: 'task', every: .25, solve() { const n = race.next, c = v.current; if (n && c) { c.x = n.x; c.y = n.y; c.z = n.z; c.speed = 2; } } }); const res = await M.of(race.result); M.A.want = null; w.stop(); return res ? res.time : null;
  };
  const run = async (M, k) => { const C = COURSE[k], L = BY.player; if (L.state === 'vehicle' && V().current) { V().current.exit(); await M.until(() => L.state === 'walk', 3); } M.help(T.foot, 5); M.teleport(C.at); for (let i = 3; i > 0; i--) { U.hud('toast', String(i), 1); U.uis('countdown'); L.lock('trial'); await M.wait(1); } L.unlock('trial'); U.hud('toast', '出發！', 1); M.sfx('whistle'); let s = 0; const w = M.tick(dt => { s += dt; }); U.hud('timer', 0, { up: true, label: '時間' }); M.stepEnd(() => U.hud('timer', null)); M.onEnd(() => L.unlock('trial')); for (let i = 0; i < C.way.length; i++) await M.go(C.way[i], { r: 1.5, text: i ? T.down : T.up }); w.stop(); U.hud('timer', null); return s; };
  BY.missions.def({
    id: 'trial', kind: 'side', hidden: true, no: 91, title: T.title, brief: T.par([0, 0, 0]), stages: [{ name: 'run', run: async (M, d) => {
      const k = COURSE[d.c] ? d.c : 'ring', C = COURSE[k]; d.title = T.title + '：' + C.name; if (k === 'inner') M.help(T.inside, 5);
      for (;;) {
        const old = record(k), s = C.foot ? await run(M, k) : await ride(M, k); if (s === null) return; const m = rank(k, s), was = S.medal[k] || 0, par = S.par(k); let pay = 0; for (let i = was + 1; i <= m; i++) pay += Math.round(N.pay[3 - i] * (C.pay || 1)); const isRec = !old || s < old - .005; if (isRec) { S.best[k] = Math.round(s * 100) / 100; if (old && !pay) pay = N.again; } if (m > was) S.medal[k] = m; G.stat('trials', 1);
        U.uis(m ? 'achievement' : 'error'); M.sfx(m ? 'crowd_cheer' : 'whistle'); U.hud('big', { title: m ? T.medal[3 - m] : fmt(s), sub: C.name + '　' + T.res[3 - m], kind: m ? 'pass' : 'fail', sec: 3.4, reward: pay || undefined, rows: [['時間', fmt(s)], [T.medal[0], par[0] + ' 秒'], isRec ? ['', T.new] : ['紀錄', fmt(old)]] }); if (pay) G.earn(pay, '計時賽'); if (m < 3) M.help(T.next(T.medal[2 - m], (s - par[2 - m]).toFixed(1)), 5); sign(k); if (m > was && Object.keys(COURSE).every(q => S.medal[q] === 3)) SD.queue(() => { G.earn(1000, '五面金牌'); SD.note(...T.all, 'star', 8); }, 6);
        await M.wait(3.2); if (await M.choice([{ text: T.again, value: 1 }, { text: T.stop, value: 0 }], { title: d.title, timeout: 25 }) !== 1) return; await M.wait(.2);
      }
    } }]
  });

  /* ================= the signs ================= */
  const sign = k => { const o = signs.find(q => q.k === k); if (o && o.m) { SD.off(o.m); o.m = null; o.face(); } };
  /* near the start and visible from there, beside a wall rather than in the way, not in front of something usable ; turned towards the start */
  const signSpot = p => {
    let best = null, bs = 1e9; for (let i = 0; i < 60; i++) {
      const a = (p.ry || 0) + Math.PI / 2 + (i % 20) * .314, d = 1 + Math.floor(i / 20) * .45, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, g = BY.phys.groundAt(x, z, p.y + .5, .12); if (!g || Math.abs(g.y - p.y) > .16 || !BY.phys.free(x, g.y + .02, z, .36, 1.2) || !BY.phys.los(p.x, p.y + 1.55, p.z, x, g.y + .38, z, null)) continue;
      let w = 1.6; for (let k = 0; k < 8; k++) { const r = BY.phys.ray(x, g.y + .4, z, Math.sin(k * .7854), 0, Math.cos(k * .7854), 1.6); if (r && r.t < w) w = r.t; } const s = Math.abs(d - 1.1) * .5 + Math.abs(w - .55) * .8 + (BY.rt.near(x, g.y + .9, z, 1).some(u => u.type !== 'side') ? 2 : 0); if (s < bs) { bs = s; best = { x, y: g.y, z }; }
    }
    if (!best) best = BY.places.stand({ x: p.x + Math.cos(p.ry || 0) * .95, y: p.y, z: p.z - Math.sin(p.ry || 0) * .95 }); best.ry = Math.atan2(p.x - best.x, p.z - best.z); return best;
  };
  const place = () => {
    for (const o of signs) { if (o.m) SD.off(o.m); o.it.off(); } signs = []; placed = true; for (const k in COURSE) { const C = COURSE[k], p = U.place(C.at), q = signSpot(p), a = q.ry, o = { k, m: null, p: q }; o.face = () => { const md = S.medal[k] || 0, par = S.par(k); o.m = SD.sign(C.col, [[T.sign, 34, '#ffe27a'], [C.name, 46], [C.sub, 20, '#f2efe2'], ['金 ' + par[0] + ' 秒', 34, '#ffd23c'], ['銀 ' + par[1] + '　銅 ' + par[2], 24, '#e3e8ee'], [record(k) ? T.rec(fmt(record(k))) : '　', 24, '#bff0a8'], [md ? '★'.repeat(md) + '☆'.repeat(3 - md) : '☆☆☆', 34, '#ffd23c']]); BY.story.addObj(o.m, q.x, q.y, q.z, a, { r: .3 }); }; o.it = SD.spot({ id: 'trial_' + k, x: q.x, y: q.y + .5, z: q.z, r: 1.5, prio: .2, text2: () => label(k), can: () => true, go: () => { if (BY.law && BY.law.stars > 0) { U.hud('help', T.need, 4); return; } S.start(k); } }); signs.push(o); }
  };
  BY.on('ready', () => { for (const k in routes) delete routes[k]; for (const k in pars) delete pars[k]; placed = false; });
  const jobs = () => { if (!G.flag('bill')) return []; const k = Object.keys(COURSE).find(q => (S.medal[q] || 0) < 3 && (COURSE[q].foot || S.route(q))); if (!k) return []; const C = COURSE[k], m = S.medal[k] || 0, par = S.par(k), p = U.place(C.at); return [{ id: 'trial_' + k, icon: C.foot ? 'flag' : 'bike', title: T.title + '：' + C.name, text: C.sub + '。' + T.par(par) + '。' + T.phone(C.name), pay: Math.round(N.pay[2 - m] * (C.pay || 1)), from: C.foot ? '樓梯' : '', to: '', limit: par[2 - m], start: () => { if (BY.map && BY.map.waypoint) BY.map.waypoint({ x: p.x, y: p.y, z: p.z }); return true; } }]; };
  S.jobs = jobs; let reg = false; G.system('side_trials', 61, {
    reset() { S.medal = {}; S.best = {}; if (placed) for (const o of signs) sign(o.k); if (blip) { blip = null; U.hud('blip', 'trial', null); } }, save() { return { medal: S.medal, best: S.best }; }, load(o) { S.medal = o.medal || {}; S.best = o.best || {}; if (placed) for (const q of signs) sign(q.k); },
    update(dt) {
      if (!reg && BY.phone && BY.phone.jobSource) { reg = true; BY.phone.jobSource(jobs); } t -= dt; if (t > 0 || G.state !== 'play') return; t = .7; if (!placed) { if (!V() || !BY.nav || !BY.nav.ready || G.t < 3) return; place(); return; }
      const b = BY.player.body; let n = null, d = N.near; for (const o of signs) { const q = Math.hypot(o.p.x - b.x, (o.p.y - b.y) * 3, o.p.z - b.z); if (!o.m && q < 24) o.face(); else if (o.m && q > 34) { SD.off(o.m); o.m = null; } if (q < d) { d = q; n = o; } } if (BY.missions.busy) n = null; if ((n && n.k) !== blip) { blip = n && n.k; U.hud('blip', 'trial', n ? { x: n.p.x, y: n.p.y, z: n.p.z, color: 'blue', icon: 'flag', label: T.title + '：' + COURSE[n.k].name } : null); }
    }
  });
})();
