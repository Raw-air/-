/* 碧苑 — 打蟑螂: at night they come out. 小安 pays for each one. Hit them with the slipper (or with anything), they run in bursts, follow the walls, hide in the dark, and some of them can fly. (owner: missions)
   BY.side.roach {list, kills, spawn(x,y,z), at(x,y,z, run)} ; event 'roach'(kills, how: 'hit'|'throw'|'step') */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util, ST = () => BY.story, { sin, cos, hypot, abs, PI } = Math;

  /* ================= numbers and texts ================= */
  /* night: hours ; max: at the same time ; gap: seconds until the next one ; run: m/s ; scare: a player who comes closer than this (and is not creeping) makes them run ; fly: chance after a miss ; reach/cone: of a blow, from the eye ; pay */
  const N = { night: [21.6, 5.4], max: 3, gap: [14, 40], r0: 4.5, r1: 15, gone: 24, run: [.9, 1.75], rest: [.5, 2.8], scare: 1.9, fly: .4, flyFree: .05, reach: 1.75, spread: .3, thrown: .34, step: .13, pay: 10, stepPay: 0, body: 7, hitAt: .16 };
  const T = {
    msg: '有蟑螂！！！我在浴室看到的！！一隻 NT$10！！現金！！拜託！！（我人現在在椅子上面）', help: '蟑螂出沒中。拿{b:藍白拖}靠近，看著牠，按 {key:attack}。蹲著走牠比較不會跑。', see: ['……有東西在動。', '牠看到我了。', '不要飛。不要飛。拜託不要飛。', '牠的觸鬚在算我的步數。'],
    fly: ['會飛！！！', '牠會飛！！！', '啊啊啊啊臉臉臉臉！！'], hit: ['啪！', '中！', '安息吧。', '乾淨俐落。', '三樓都聽到了。'], step: ['你踩到了。用襪子那隻腳。', '啪嘰。你決定不看腳底。'], miss: ['打到地板。地板沒有錯。', '牠笑了。你確定牠有笑。', '差一點。牠也這樣覺得。'],
    /* kills, from, text, money */
    mile: [[1, '小安', '死了嗎？確定嗎？牠們會裝死！……錢轉給你了。', 0], [5, '小安', '五隻了！你是我的英雄！我可以從椅子上下來了嗎？', 50], [10, '小安', '我把你的照片貼在浴室門口當門神。', 100], [20, '阿凱', '聽說蟑螂那邊也開始流傳你的名字了。牠們叫你「拖鞋」。', 200], [40, '小安', '今天晚上，浴室一隻都沒有。我第一次好好地刷完牙。我哭了。', 500]], who: ['啊啊啊啊！會飛！！', '不要過來！！', '媽——！！']
  };
  const R = SD.roach = { list: [], kills: 0, told: false }; let next = 6, tick = 0, thrown = [], strike = 0, seenT = 0, tell = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], night = () => G.between(N.night[0], N.night[1]), B = () => BY.player.body;

  /* ================= one roach ================= */
  R.at = (x, y, z, run) => { if (!ST() || !ST().mesh || !ST().mesh.roach) return null; const o = ST().mesh.roach(), e = { o, x, y, z, yaw: Math.random() * 6.28, v: 0, st: run ? 'run' : 'still', t: run ? .7 : rnd(.4, 1.6), life: 0, vy: 0, hug: 0, seen: false, dead: 0, flew: 0 }; BY.gfx.scene.add(o); if (BY.gfx.track) BY.gfx.track(o, { y: .05 }); place(e); R.list.push(e); return e; };
  R.spawn = (x, y, z) => R.at(x, y, z, false);
  const place = e => { e.o.position.set(e.x, e.y, e.z); e.o.rotation.y = PI - e.yaw; }, kill = e => { const i = R.list.indexOf(e); if (i >= 0) R.list.splice(i, 1); if (e.o.parent) e.o.parent.remove(e.o); if (BY.gfx.untrack) BY.gfx.untrack(e.o); };
  const hop = e => { e.st = 'fly'; e.t = 0; e.flew++; const b = B(), face = Math.random() < .75, d = hypot(b.x - e.x, b.z - e.z) || 1, a = face ? Math.atan2(b.x - e.x, -(b.z - e.z)) + rnd(-.25, .25) : Math.random() * 6.28; e.yaw = a; e.v = face ? Math.max(1.6, Math.min(3, d * 1.35)) : 2; e.vy = 3.1; U.sfx('card_shuffle', { x: e.x, y: e.y, z: e.z, rate: 1.5 }); if (d < 4) { SD.say('', pick(T.fly), 1.6); BY.cam.shake(.35, .35); if (d < 2.4 && G.state === 'play') U.aud('say', pick(T.fly), { seed: 217, role: 'student', mood: 'scared', x: b.x, y: b.y + 1.5, z: b.z }); }
    for (const n of BY.npc && BY.npc.near ? BY.npc.near(e.x, e.y, e.z, 2.6) : []) if (!n.claimed && !n.down && n.role === 'student' && Math.random() < .7) { if (n.say) n.say(pick(T.who), { sec: 1.8, mood: 'scared' }); if (n.flee) n.flee(e, 3); } };
  const away = (e, q) => { e.yaw = Math.atan2(e.x - q.x, -(e.z - q.z)) + rnd(-.6, .6); };
  const step = (e, dt) => {
    e.life += dt; const b = B(), P = BY.phys, L = BY.player, dx = b.x - e.x, dz = b.z - e.z, d = hypot(dx, dz), near = abs(b.y - e.y) < 1.2;
    if (e.dead) { e.dead -= dt; if (e.dead < 1) e.o.scale.setScalar(Math.max(.01, e.dead) * 1.6); return e.dead > 0; } if (d > N.gone) return false; e.t -= dt; let run = 0;
    if (e.st === 'fly') { e.t += 2 * dt; e.vy -= 7.4 * dt; e.y += e.vy * dt; const nx = e.x + sin(e.yaw) * e.v * dt, nz = e.z - cos(e.yaw) * e.v * dt; if (P.ray(e.x, e.y + .03, e.z, nx - e.x, 0, nz - e.z, hypot(nx - e.x, nz - e.z) + .06, { noDyn: true })) e.yaw += PI * .7; else { e.x = nx; e.z = nz; } if (e.vy < 0) { const g = P.groundAt(e.x, e.z, e.y + .12, .02); if (g && e.y <= g.y + .01) { e.y = g.y; e.st = 'run'; e.t = rnd(.5, 1.1); e.v = 0; if (d < 1.2) away(e, b); } else if (!g && e.y < b.y - 4) return false; } }
    else {
      const quiet = L.crouched ? .45 : L.sprinting ? 1.5 : 1, sees = near && d < N.scare * quiet && (L.speed > .5 || d < .55); if (sees && e.st === 'still') { e.st = 'run'; e.t = rnd(.5, 1.3); away(e, b); if (d < 1 && Math.random() < N.flyFree) hop(e); }
      if (e.st === 'run') {
        run = 1; e.v = BY.damp(e.v, rnd(N.run[0], N.run[1]) * (sees ? 1.35 : 1), 12, dt); e.yaw += (Math.random() - .5) * 5 * dt; const s = e.v * dt, fx = sin(e.yaw), fz = -cos(e.yaw), hit = P.ray(e.x, e.y + .03, e.z, fx, 0, fz, .07 + s, { noDyn: true });
        if (hit) { /* along the wall, to the side that is freer */ const l = P.ray(e.x, e.y + .03, e.z, -fz, 0, fx, .4, { noDyn: true }), r = P.ray(e.x, e.y + .03, e.z, fz, 0, -fx, .4, { noDyn: true }), lt = l ? l.t : .4, rt = r ? r.t : .4; e.yaw += (lt > rt ? 1 : -1) * (PI / 2 + rnd(-.1, .15)); e.hug = 1; }
        else { const x = e.x + fx * s, z = e.z + fz * s, g = P.groundAt(x, z, e.y + .06, .02); if (g && abs(g.y - e.y) < .07) { e.x = x; e.z = z; e.y = g.y; } else e.yaw += PI * .8; } if (e.t <= 0) { e.st = 'still'; e.v = 0; e.t = rnd(N.rest[0], N.rest[1]) * (e.hug ? 1.3 : 1); }
      } else if (e.t <= 0) { e.st = 'run'; e.t = rnd(.25, .9); if (!e.hug || Math.random() < .3) e.yaw += rnd(-1.6, 1.6); e.hug = 0; }
      /* stepped on by accident */
      if (near && d < N.step && L.speed > 1 && L.body.onGround && L.state === 'walk' && e.life > .6) { squash(e, 'step'); return true; }
    } place(e); if (d < 11) e.o.anim(e.life + e.yaw, { run: run * Math.min(1, e.v), fly: e.st === 'fly' }); return true;
  };
  const squash = (e, how) => {
    if (e.dead) return; e.dead = N.body; e.st = 'dead'; e.o.anim(0, {}); e.o.scale.set(1.9, .5, 1.8); const g = BY.phys.groundAt(e.x, e.z, e.y + .3, .02); if (g) e.y = g.y; place(e); R.kills++; G.stat('roaches', 1); U.sfx('squish', { x: e.x, y: e.y, z: e.z }); if (BY.gfx.particles) BY.gfx.particles.burst('dust', [e.x, e.y + .03, e.z], [0, 1, 0], 4); BY.emit('roach', R.kills, how); const pay = how === 'step' ? N.stepPay : N.pay; SD.say('', pick(how === 'step' ? T.step : T.hit), 1.6); if (pay) G.earn(pay, '蟑螂獎金');
    const m = T.mile.find(q => q[0] === R.kills); if (m) G.after(2.2, () => { if (BY.phone && BY.phone.message) U.phone('message', { from: m[1], text: m[2] }); if (m[3]) G.earn(m[3], '小安的謝禮'); });
  };
  /* where the blow lands: a thin cone from the eye */
  const blow = () => { const c = BY.cam.pos, L = BY.player, cp = cos(L.pitch), f = [sin(L.yaw) * cp, sin(L.pitch), -cos(L.yaw) * cp]; let b = null, bd = 9; for (const e of R.list) { if (e.dead) continue; const x = e.x - c.x, y = e.y + .02 - c.y, z = e.z - c.z, l = hypot(x, y, z); if (hypot(x, z) > N.reach || l > 2.6) continue; const k = (x * f[0] + y * f[1] + z * f[2]), q = hypot(x - f[0] * k, y - f[1] * k, z - f[2] * k); if (k > 0 && q < N.spread && q < bd) { bd = q; b = e; } } if (b) { squash(b, 'hit'); return; } let n = 0; for (const e of R.list) { if (e.dead || hypot(e.x - c.x, e.z - c.z) > 2.6 || abs(e.y - B().y) > 1) continue; n++; e.st = 'run'; e.t = rnd(.6, 1.4); away(e, B()); if (Math.random() < N.fly) G.after(.15 + Math.random() * .5, () => { if (!e.dead && e.st !== 'fly') hop(e); }); } if (n && G.t > tell) { tell = G.t + 4; SD.say('', pick(T.miss), 1.7); } };
  BY.on('attack', (w, o) => { if (!R.list.length) return; if (o && o.thrown) { if (o.body) thrown.push({ b: o.body, t: 2 }); } else strike = N.hitAt; });

  G.system('side_roach', 61, {
    reset() { for (const e of R.list.slice()) kill(e); thrown = []; R.kills = 0; R.told = false; next = 6; strike = 0; }, save() { return { kills: R.kills, told: R.told }; }, load(o) { R.kills = o.kills || 0; R.told = !!o.told; },
    update(dt) {
      if (G.state !== 'play') return; if (strike > 0 && (strike -= dt) <= 0) blow(); for (let i = R.list.length - 1; i >= 0; i--) if (!step(R.list[i], dt)) kill(R.list[i]);
      for (let i = thrown.length - 1; i >= 0; i--) { const q = thrown[i], b = q.b; q.t -= dt; if (q.t <= 0 || b.x === undefined) { thrown.splice(i, 1); continue; } for (const e of R.list) if (!e.dead && hypot(e.x - b.x, (e.y - b.y) * .8, e.z - b.z) < N.thrown) { squash(e, 'throw'); break; } }
      tick -= dt; if (tick > 0) return; tick = .5; const b = B(); if (!night()) { if (R.list.length && !R.list.some(e => SD.seen(e.x, e.y, e.z, 14))) for (const e of R.list.slice()) kill(e); return; }
      for (const e of R.list) if (!e.seen && !e.dead && hypot(e.x - b.x, e.z - b.z) < 4.2 && abs(e.y - b.y) < 1.5 && SD.seen(e.x, e.y, e.z, 5)) { e.seen = true; if (!R.told) { R.told = true; if (BY.phone && BY.phone.message) U.phone('message', { from: '小安', text: T.msg }); else SD.note('小安', T.msg, 'msg', 8); G.after(4, () => U.hud('help', T.help, 9)); } else if (G.t > seenT) { seenT = G.t + 25; SD.say('你', pick(T.see), 2.2); } }
      next -= .5; if (next > 0 || BY.missions.busy || R.list.length >= N.max || BY.law && BY.law.stars > 1) return; next = rnd(N.gap[0], N.gap[1]); if (!BY.law || !BY.law.indoor || !BY.law.indoor(b.x, b.y, b.z)) return; const s = SD.pickSpot({ r0: N.r0, r1: N.r1, dy: 1.2, test: q => BY.law.indoor(q.x, q.y, q.z) }); if (s) R.at(s.x, s.y, s.z, Math.random() < .5);
    }
  });
})();
