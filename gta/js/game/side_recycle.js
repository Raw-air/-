/* 碧苑 — 回收: people leave cans and bottles where they stood. Pick them up, throw them into a bin (the bins pay, see use_misc.js); here: where they lie, the way to the next bin, bonus and ranks. (owner: missions)
   BY.side.recycle {list, total, rank()} ; event of the bins: 'recycle' ({id, n, money}) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util;

  /* ================= numbers and texts ================= */
  /* want: how many lie around within reach, by hour ; bonusFrom: so many at once are paid double ; full: chance that a can is still full ; roach: chance at night that somebody lives in it */
  const N = { r0: 6, r1: 34, drop: 46, every: 1.1, want: [[0, 6], [7, 8], [10, 10], [12, 14], [14, 11], [17, 14], [22, 12], [24, 6]], bonusFrom: 8, hint: 4, full: .03, roach: .12, kinds: [['e_pet', 5], ['e_can', 4], ['e_brik', 2]] };
  const T = {
    label: { e_pet: '空寶特瓶', e_can: '空罐子', e_brik: '空鋁箔包' }, bin: n => `回收 ${n} 個`, bonus: n => ['整批回收', `一次 ${n} 個，回收價加倍。`], full: '這罐還沒開！丟的人今天一定很慘。',
    first: '走廊和中庭到處都有人放空瓶。撿起來丟進{b:垃圾桶}就有錢，一次丟 {b:8 個}以上加倍。', roach: '罐子裡有住戶。',
    /* ranks: total number, title, text, money */
    rank: [[10, '撿瓶新手', '你開始用看罐子的眼光看世界。', 30], [30, '瓶罐獵人', '掃地的同學遠遠對你點了一下頭。', 80], [60, '環保實習生', '秀琴阿姨說你比上一屆的回收桶還會裝。', 150], [120, '地球的朋友', '寶特瓶看到你，會自己躺好。', 300], [250, '碧苑回收之神', '現在同學喝完會直接站著等你。', 800]],
    pick: ['一瓶一塊，積少成多。', '彎腰有助於腰部健康。小安說的。', '這瓶還是溫的。', '有人在瓶子上寫名字。沒有用的。', '瓶口有口紅印……不對，是番茄醬。', '你聞了一下。你後悔了。']
  };
  const R = SD.recycle = { list: [], total: 0, best: 0, told: false }; let t = 2, uid = 0, blip = false, picks = 0;
  const have = () => { const I = BY.items; return I && I.count ? I.count('e_pet') + I.count('e_can') + I.count('e_brik') : 0; }, want = () => { const h = G.hour; let v = N.want[0][1]; for (const q of N.want) if (h >= q[0]) v = q[1]; return v; };
  const kind = () => { let k = Math.random() * 11; for (const q of N.kinds) if ((k -= q[1]) < 0) return q[0]; return 'e_pet'; }, off = e => { const i = R.list.indexOf(e); if (i >= 0) R.list.splice(i, 1); };
  R.rank = () => { let q = null; for (const r of T.rank) if (R.total >= r[0]) q = r[1]; return q; };
  R.spawn = (s, k) => { k = k || kind(); const e = { k, x: s.x, y: s.y, z: s.z, s, p: null }; e.p = SD.thing({ id: 'rec' + (++uid), item: k, label: T.label[k], x: s.x, y: s.y, z: s.z, lie: k !== 'e_brik' && Math.random() < .6, take: () => take(e) }); R.list.push(e); return e; };
  const take = e => {
    const I = BY.items; if (!I || !I.add) return false; if (I.room && I.room(e.k) < 1) { U.hud('help', T.bin(have()) + '：手上已經拿不下了，先找垃圾桶。', 4); return false; } if (!I.add(e.k, 1)) return false; off(e); picks++; U.sfx(e.k === 'e_can' ? 'can_drop' : e.k === 'e_brik' ? 'cardboard' : 'bottle_drop', { x: e.x, y: e.y, z: e.z, vol: .45, rate: 1.2 }); G.stat('picked_empties', 1);
    if (!R.told) { R.told = true; U.hud('help', T.first, 9); } else if (Math.random() < N.full && I.random) { const d = I.random('drink'); I.add(typeof d === 'string' ? d : d.name, 1); U.hud('toast', T.full, 2.6); } else if (Math.random() < N.roach && (G.hour > 21 || G.hour < 5) && SD.roach && SD.roach.at) { SD.roach.at(e.x, e.y, e.z, true); U.hud('toast', T.roach, 2.4); } else if (picks % 7 === 0) SD.say('', T.pick[Math.floor(picks / 7) % T.pick.length], 2.6); };
  BY.on('recycle', q => {
    const n = q && q.n || 0; if (!n) return; const was = R.total; R.total += n; R.best = Math.max(R.best, n); if (n >= N.bonusFrom) { G.after(.8, () => { G.earn(n, '整批回收'); SD.note(...T.bonus(n), 'trash', 4); }); }
    for (const r of T.rank) if (was < r[0] && R.total >= r[0]) SD.queue(() => { G.earn(r[3], '回收獎勵'); SD.note(r[1], r[2] + `　（累計 ${R.total} 個）`, 'trash', 7); U.uis('medal'); }, 5);
  });
  const nearest = () => { const b = BY.player.body; let m = null, d = 1e9; for (const u of BY.rt.usesOf('trash')) { const q = Math.hypot(u.x - b.x, (u.y - b.y - .4) * 4, u.z - b.z); if (q < d) { d = q; m = u; } } return m; };
  G.system('side_recycle', 61, {
    reset() { for (const e of R.list.splice(0)) if (e.p && !e.p.gone) e.p.remove(); R.total = R.best = 0; R.told = false; t = 2; blip = false; U.hud('blip', 'recycle', null); }, save() { return { total: R.total, best: R.best, told: R.told }; }, load(o) { R.total = o.total || 0; R.best = o.best || 0; R.told = !!o.told; },
    update(dt) {
      t -= dt; if (t > 0 || G.state !== 'play') return; t = N.every; const b = BY.player.body; for (let i = R.list.length - 1; i >= 0; i--) { const e = R.list[i]; if (Math.hypot(e.x - b.x, e.z - b.z) > N.drop || e.p.gone) { if (!e.p.gone) e.p.remove(); R.list.splice(i, 1); } }
      if (R.list.length < want()) { const s = SD.pickSpot({ r0: N.r0, r1: N.r1, test: q => !R.list.some(e => e.s === q) }); if (s) R.spawn(s); }
      const n = have(), show = n >= N.hint && !BY.missions.busy; if (show) { const u = nearest(); if (u) { U.hud('blip', 'recycle', { x: u.x, y: u.y - .4, z: u.z, color: 'green', icon: 'trash', label: T.bin(n) }); blip = true; } } else if (blip) { blip = false; U.hud('blip', 'recycle', null); }
    }
  });
})();
