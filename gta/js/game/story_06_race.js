/* 碧苑 — chapter 6: 碧苑盃 (three times along the west lane to the back yard and home again, three rivals, one golden toilet brush). (owner: missions)
   Uses BY.vehicles.race (line, countdown, check points, places). The course is ST.ring() in story_00_games.js. Without the vehicles module the cup is a running race.
   Tricks: everybody has one mishap, but only while he leads ; 子軒 takes a bicycle bell for the morning roll call (twice). */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  /* speed: m/s on the straight ; skill: how well he takes corners ; trip: on which lap (from 0) his mishap comes, only while he is in front of the player ; easier: speed factor per lost attempt */
  const RIVAL = [{ k: 'zi', design: 'pinktape', speed: 5.05, skill: .86, trip: 1.55, sec: 3.4 }, { k: 'g2', design: 'red', speed: 4.75, skill: .62, trip: 1.1, sec: 4.6 }, { k: 'akai', design: 'fold', speed: 4.45, skill: .5, trip: .45, sec: 5 }];
  /* late: seconds after the first rival ; off: seconds beside the bicycle ; motor: seconds in something with an engine ; bell: metres, pause ; foot: way of the running race, footV: speeds */
  const N = { reward: 1000, laps: 3, rubber: .7, easier: .94, floor: .8, late: 25, off: 40, motor: 2.5, bell: { r: 7, gap: 6 }, foot: ['west', 'north', 'west', 'race'], footV: [3.9, 3.7, 3.4], fans: [[2.2, -8.3], [1.1, -8.6]] };
  const T = {
    title: '碧苑盃', brief: '大門口到後院，來回三趟。獎盃是金色的，用途不要問。',
    call: ['學弟，你會騎腳踏車嗎？', ['me', '會啊。'], '有多會？', ['me', '就……兩個輪子都會動的那種會。'], '夠了。碧苑盃缺一個人，下午，出大門右手邊的草地。我們每年都缺一個人。'],
    intro: [
      ['bear', '第十九屆碧苑盃，現在開始——介紹選手。'], ['me', '前面十八屆誰贏？'], ['bear', '沒有人騎完過。'], ['bear', '一號，三樓中隊長，子軒。'], ['zi', '風阻係數零點二七。安全帽是我自己削的。'], ['me', '那是……泡麵碗？'], ['zi', '空氣動力學泡麵碗。'],
      ['bear', '二號，藍白拖幫代表，小白。'], ['g2', '我穿拖鞋騎。這是信仰。'], ['bear', '三號，阿凱。'], ['akai', '這台可以折。折起來就不用騎了。'], ['me', '你的策略是？'], ['akai', '最後一圈之前有人受傷。'],
      ['akai', '（小聲）欸，子軒那個人，聽到腳踏車鈴會以為是早點名。會停下來立正喔。', { quiet: true }], ['me', '（小聲）那不是犯規？', { quiet: true }], ['akai', '（小聲）按鈴叫交通安全。', { quiet: true }], ['aunt', '獎盃我帶來了。新的，沒有用過。'], ['me', '阿姨，那是馬桶刷。'], ['aunt', '金色的馬桶刷。'], ['aunt', '……應該是沒有用過。']
    ],
    pick: '挑一台車', bikes: [['紅色淑女車（穩，有籃子，會發出尊嚴掉落的聲音）', 'red'], ['螢光黃公路車（快，煞車比較像建議）', 'lime'], ['銀藍登山車（什麼都能騎過去，包括花圃）', 'blue']], mount: '騎上你的車 {key:vehicle}', notYours: '選手的車，不要亂摸', raceHelp: '{key:sprint} 站起來衝，但是腿會痠。過彎前先放開。\n每個{b:黃色檢查點}都要經過。追在{b:子軒}後面的時候，按 {key:horn} 試試看。',
    lapLead: ['第一！學弟第一！我沒有偏心！', '217 還在前面！他的腿還在！'], lapMid: ['不錯不錯，還有兩趟！……還是一趟！隨便啦快一點！', '膝蓋抬高！呼吸！'], lapLast: ['你在幫大家斷後嗎？', '學弟！前面！要往前面騎！'], final: '最後一趟！輸的人請喝飲料！',
    trip: { akai: ['阿凱', '它折起來了！我還在上面！它自己折起來了！'], g2: ['小白', '我的拖鞋！停！我的信仰掉了！'], zi: ['子軒', '教官好！（立正，敬禮）'] }, leiSalute: ['雷教官', '繼續！'], bell: [['早點名！中隊長到！（立正）', 3], ['早點名！……等一下，現在是下午。', 1.8], ['那是腳踏車鈴。我不會再上當了。', 0]],
    lose: n => `第 ${n} 名。馬桶刷跟你沒有緣分`, late: '大家都領便當了，你還在騎', off: '你把車丟了。獎盃是發給騎車的人的', motor: '有引擎的不算腳踏車。輪子多兩個也不算', footText: (n, m) => `跑過所有檢查點 {b:${n}/${m}}`, foot0: '腳踏車今天全部爆胎。……沒關係，用跑的。', footLose: '他們用跑的都比你快', count: ['3', '2', '1', '出發！'],
    end: [['bear', '冠軍！217！學弟！'], ['zi', '不可能。我的數據說我應該贏。'], ['me', '你停下來敬禮三秒半。'], ['zi', '……數據沒有算到禮貌。'], ['g2', '我有一隻拖鞋掉在第二圈。拜託看到的人不要踩，它會痛。'], ['akai', '我有破自己的紀錄。我以前沒有紀錄。'], ['aunt', '來，頒獎。金色的喔。'], ['me', '……謝謝阿姨。它會發光。'], ['aunt', '那是清潔劑。'], ['bear', '還有獎金一千。大家報名費湊的。'], ['bear', '記得，冠軍要負責刷第一天的馬桶。'], ['me', '規則有這條？'], ['bear', '有。第一條。你沒看。']],
    post: '碧苑盃冠軍誕生。冠軍抱著金色馬桶刷哭了，我以為是感動，他說是清潔劑。'
  };

  const say = (n, q, sec) => ST.tell(n, q[0], q[1], sec);
  const line = (M, p) => { const a = p.ry || 0, f = [Math.sin(a), Math.cos(a)], r = [f[1], -f[0]]; return k => BY.places.stand({ x: p.x + r[0] * k[0] + f[0] * k[1], y: p.y, z: p.z + r[1] * k[0] + f[1] * k[1], ry: a }); };

  async function cup(M, d) {
    const V = BY.vehicles, R = ST.ring(), p = ST.line(R), s0 = p.s, ease = Math.max(N.floor, Math.pow(N.easier, M.A.st.tries || 0)), g0 = V.race({ route: R, laps: 1, racers: [], player: true, start: s0, hud: false, key: 'grid' });
    if (!d.bike) { d.bike = await M.choice(T.bikes.map(q => ({ text: q[0], value: q[1] })), { title: T.pick }) || 'red'; }
    /* everybody beside his machine */
    const racers = RIVAL.map((r, i) => { const g = g0.grid(i), n = M.actor(r.k, BY.places.stand({ x: g.x - .85, y: g.y, z: g.z + .3, ry: g.ry }), { put: 1 }), v = M.vehicle({ kind: 'bike', design: r.design, id: 'cup_' + r.k, at: g, ry: g.ry, owner: { name: n.name, id: n.id }, can: () => T.notYours }); return { n, v, speed: r.speed * ease, skill: r.skill, name: n.name, r }; }), g = g0.grid(3), me = M.vehicle({ kind: 'bike', design: d.bike, id: 'cup_me', at: g, ry: g.ry, owner: 'player' });
    M.objective(T.mount); M.blip(null, me, { color: 'green', arrow: true, route: true }); M.want({ kind: 'task', after: .6, solve() { me.enter(undefined, { now: true }); } }); await M.until(() => V.current === me); M.A.want = null; M.objective(null); M.help(T.raceHelp, 9);
    const fin = line(M, p), bear = M.actor('bear', fin(N.fans[0]), { put: 1 }), aunt = M.actor('aunt', fin(N.fans[1]), { put: 1 }); for (const n of [bear, aunt]) { n.face(me); if (n.look) n.look(BY.player); } bear.carry && bear.carry({ item: 'megaphone', make: ST.mesh.megaphone }); aunt.carry && aunt.carry({ item: 'trophy', make: ST.mesh.trophy }); let lead = 0;
    const race = V.race({ route: R, laps: N.laps, racers, start: s0, r: ST.lineR, rubber: N.rubber, key: 'cup', ghost: false, checkpoints: ST.gates(p), onLap(n) { if (n >= N.laps) return; const k = race.place, l = n === N.laps - 1 ? T.final : k === 1 ? T.lapLead[lead++ % 2] : k > racers.length ? T.lapLast[lead++ % 2] : T.lapMid[lead++ % 2]; say(bear, ['大熊', l]); if (bear.play) bear.play('wave', { loop: true, dur: 2 }); M.sfx('crowd_cheer', bear, { vol: .6 }); } }); M.stepEnd(() => { if (!race.done) race.stop(); });
    await M.fade(1, .3); race.line(); await M.wait(.35); await M.fade(0, .35); M.music('race'); await M.of(race.start(3)); let firstIn = 0, off = 0, mot = 0; d.falls = d.falls || 0; M.stepEnd(BY.on('vehicle_fall', v => { if (v === me) d.falls++; }));
    M.failIf(() => { if (race.done) return false; if (!firstIn && race.R && race.R.some(q => q.n && q.done)) firstIn = G.t; const bike = V.current && V.current.kind === 'bike'; off = bike ? 0 : off + G.dt; mot = V.current && !bike ? mot + G.dt : 0; return firstIn && G.t - firstIn > N.late ? T.late : mot > N.motor ? T.motor : off > N.off ? T.off : false; }, T.late);
    /* the bell */
    let bells = 0, bellT = 0; M.stepEnd(BY.on('vehicle_bell', v => { const q = racers[0], e = race.R.find(z => z.n === q.n); if (v !== me || race.done || !race.running || G.t < bellT || !e || !e.ride || e.done || q.trip > 0 || q.n.down || U.dist(q.v, me) > N.bell.r) return; bellT = G.t + N.bell.gap; const b = T.bell[Math.min(bells++, T.bell.length - 1)]; say(q.n, ['子軒', b[0]], 2.4); if (b[1]) { q.bell = G.t + b[1]; e.ride.hold = true; M.sfx('whistle', q.n, { vol: .3 }); } }));
    /* everybody has one bad moment, but only in front of the player */
    for (const q of racers) q.trip = q.bell = 0; M.tick(() => { for (const q of racers) { const e = race.R.find(z => z.n === q.n); if (!e || !e.ride || e.done) continue; if (q.bell) { if (G.t < q.bell) continue; q.bell = 0; e.ride.hold = false; } if (q.trip === 0 && e.dist > q.r.trip * race.len && e.dist > (race.me ? race.me.dist : 0) - 2) { q.trip = G.t + q.r.sec; q.was = e.ride.speed; if (q.r.k === 'zi') e.ride.hold = true; else e.ride.speed = .9; say(q.n, T.trip[q.r.k], 2.6); M.sfx(q.r.k === 'g2' ? 'slipper_slap' : 'metal_crash', q.n, { vol: .6 }); if (q.r.k === 'g2') ST.prop(M, ST.mesh.slipper(), { x: q.n.x, y: q.n.y, z: q.n.z }, { ry: 1.1 }); if (q.r.k === 'zi') G.after(1.6, () => { if (!race.done) ST.tell(q.n, ...T.leiSalute, 1.6, { role: 'officer', seed: 7001 }); }); } else if (q.trip > 0 && G.t > q.trip) { q.trip = -1; e.ride.hold = false; e.ride.speed = q.was; } } });
    M.want({ kind: 'task', every: .25, solve() { const n = race.next, v = V.current; if (n && v) { v.x = n.x; v.y = n.y; v.z = n.z; v.speed = 2; } } }); const res = await M.of(race.result); M.A.want = null; M.music(null); d.time = res.time; d.len = race.len; if (!res.win) { await M.wait(.8); M.fail(T.lose(res.place)); } M.sfx('crowd_cheer', bear);
  }

  /* on foot: the same gates, one lap */
  async function foot(M, d) {
    U.hud('sub', '大熊', T.foot0, 3); const p = U.place('race'), at = line(M, p), run = RIVAL.map((r, i) => M.actor(r.k, at([i * .8 - .8, -.6]), { put: 1 })); M.teleport(at([1.7, -.6])); BY.player.lock('race', { look: true }); for (const c of T.count) { U.hud('toast', c, .9); U.uis('countdown'); await M.wait(.9); } BY.player.unlock('race'); M.music('race'); let won = null, k = 0; run.forEach((n, i) => { (async () => { for (const g of N.foot) { if (won) return; await n.goto(U.place(g), { run: true, v: N.footV[i], r: 1.6, timeout: 60, face: false }); } if (!won) won = n; })(); }); M.failIf(() => won && won !== 'me', T.footLose);
    for (const g of N.foot) { await M.go(g, { text: T.footText(k++, N.foot.length), r: 3 }); } won = 'me'; M.music(null); d.time = 60;
  }

  BY.missions.def({
    id: 'm06', no: 6, title: T.title, brief: T.brief, giver: 'bear', start: 'race', after: ['m05'], hours: [13, 18], clock: 15, reward: N.reward, call: { after: 20, when: () => G.hour > 9 && G.hour < 18, lines: T.call }, post: { text: T.post, by: '停車場靠北組', likes: 319 },
    medals: { time: 260, clean: { t: '沒有跌倒，也沒有被記星星', f: A => !A.d.falls && !A.st.gained } },
    stages: [{
      name: '第十九屆', cp: false, async run(M) { const p = U.place('race'), at = line(M, p), bear = M.actor('bear', at([0, 0])), zi = M.actor('zi', at([-1.5, .4]), { put: 1 }), g2 = M.actor('g2', at([-2.5, .2]), { put: 1 }), akai = M.actor('akai', at([1.5, .3]), { put: 1 }), aunt = M.actor('aunt', at([2.6, .1]), { put: 1 }); if (aunt.carry) aunt.carry({ item: 'trophy', make: ST.mesh.trophy }); await M.scene(async S => { const D = M.A.double || BY.player; for (const n of [bear, zi, g2, akai, aunt]) n.face(D); for (const l of T.intro) await S.say(...l); }, { fade: true, at: at([.2, 2.6]) }); /* where the bicycles stand */ const R = ST.ring(), l = R && ST.line(R), b = BY.player.body; BY.player.yaw = l ? Math.atan2(l.x - b.x, b.z - l.z) : BY.yawOf(p.ry || 0); }
    }, {
      name: '起跑線', pos: 'race', async run(M, d) { if (BY.law) BY.law.off = false; const V = BY.vehicles; if (V && V.race && ST.ring()) await cup(M, d); else await foot(M, d); }
    }, {
      name: '馬桶刷', pos: 'race', async run(M) {
        const V = BY.vehicles; if (V && V.current) { await M.fade(1, .4); try { V.current.exit({ force: true, now: true }); } catch (e) { G.report('exit', e); } await M.wait(.3); } const p = U.place('race'), at = line(M, p), c = { bear: [0, 0], zi: [-1.6, .5], g2: [-2.6, .2], akai: [1.6, .4], aunt: [.9, .1] }, q = {}; for (const k in c) { q[k] = M.actor(k, at(c[k]), { put: 1 }); M.put(q[k], at(c[k])); if (q[k].stop) q[k].stop(); } if (q.aunt.carry) q.aunt.carry({ item: 'trophy', make: ST.mesh.trophy });
        await M.scene(async S => { const D = M.A.double || BY.player; for (const k in q) q[k].face(D); S.sfx('applause', p); if (BY.gfx.particles) BY.gfx.particles.burst('paper', [p.x, p.y + 2.6, p.z], [0, .6, 0], 40); for (const l of T.end) { if (l[0] === 'aunt' && /頒獎/.test(l[1])) { S.say(...l); await S.wait(1.2); if (q.aunt.carry) q.aunt.carry(null); if (D.carry) D.carry({ item: 'trophy', make: ST.mesh.trophy }); U.aud('stinger', 'win'); await S.wait(1.6); } else await S.say(...l); } }, { fade: true, at: at([.2, 2.4]) }); G.flag('trophy', 1);
      }
    }]
  });
})();
