/* 碧苑 — 保證金: after the great inspection (chapter 10) the cat lives in the house. By day it follows the sun, at night the 秀琴阿姨; it can be stroked, runs away from people who sprint, and walks from place to place by itself. (owner: missions)
   BY.side.cat {on, x, y, z, pets, place()}     seen by the photo album */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util, pick = U.pick;

  /* ================= numbers and texts ================= */
  /* home: [from hour, mark or place, what it thinks there, 1 = it lies down there (otherwise it sits)] ; stay: seconds it waits for more when it is stroked on its way ; seen: metres ; flee: a sprinting player closer than this ; step: m/s */
  const N = { seen: 22, anim: 14, flee: 1.7, walk: .95, run: 3.6, reach: 1.75, home: [[0, 'counter_in', '在櫃台值夜班', 1], [7, 'lounge_window', '在交誼廳等太陽', 1], [10, 'front_bench', '在大門口曬太陽', 1], [14, 'room:217', '在你們寢室門口等人回來'], [17, 'atrium_umpire', '坐在裁判的位子上'], [21, 'room:315', '在三一五門口串門子'], [23, 'counter_in', '在櫃台值夜班', 1]], stay: 4.5 };
  const T = {
    name: '保證金', use: '摸保證金', pet: ['呼嚕呼嚕呼嚕呼嚕。', '牠把頭塞進你手裡。這是押金。', '牠翻肚子了。這是陷阱，你知道，可是你還是摸了。', '牠用臉蓋了一個章在你手上。你被簽收了。', '牠看著你，慢慢眨了一下眼睛。你差點哭出來。', '你摸到第三下，牠用尾巴提醒你：摸三下要收費。'], bite: ['牠咬了你一口。保證金不退。', '喵！！（翻譯：今天到這裡。）', '牠揮了你一拳。很軟，但是很有誠意。'], flee: ['牠用一種看學弟的眼神看你，然後走了。', '在走廊上跑步的人，貓不想認識。'],
    post: ['有人知道那隻橘貓住幾號寢嗎？牠今天走進我們寢室，坐了二十分鐘，站起來，走了。沒有解釋。', '雷教官今天蹲在走廊上講話，語氣好溫柔。我走近一看，他在跟貓開會。', '貓坐在我的報告上。我等了一個小時。報告遲交，教授問為什麼，我給他看照片，他給我九十分。'], first: ['保證金搬進來了', '牠自己決定每天要待在哪裡。看到牠可以蹲下來摸一摸。不要用跑的。']
  };
  const C = SD.cat = { on: false, x: 0, y: 0, z: 0, pets: 0 }; let o = null, yaw = 0, way = null, wi = 0, spd = 0, sit = 1, home = -1, t = 0, anim = 0, look = 0, mood = 0, told = false, petT = 0, fleeT = 0, stay = 0, kSit = 1, kLoaf = 0, kPurr = 0, kWalk = 0;
  const POSE = { walk: 0, sit: 1, loaf: 0, purr: 0, look: 0 }, slot = () => { let i = 0; N.home.forEach((h, k) => { if (G.hour >= h[0]) i = k; }); return i; }, at = i => { const h = N.home[i][1], m = BY.rt.mark(h), p = m || U.place(h), q = BY.places.stand({ x: p.x + .55, y: p.y, z: p.z + .35 }); return q; };
  C.place = () => N.home[slot()][2]; const free = () => BY.missions.done('m10') && !(BY.missions.busy && (BY.missions.active === 'm10' || BY.missions.active === 'm13'));
  const show = v => { if (v === C.on) return; C.on = v; if (v) { if (!o) o = BY.story.mesh.cat(); BY.story.addObj(o, C.x, C.y, C.z, 0, { r: .16 }); } else if (o) BY.story.delObj(o); };
  const go = (p, run) => { way = BY.nav && BY.nav.ready ? BY.nav.path({ x: C.x, y: C.y, z: C.z }, p) : null; wi = 1; spd = run ? N.run : N.walk; sit = 0; if (!way || way.length < 2) { way = null; if (!SD.seen(C.x, C.y + .2, C.z, 26)) { C.x = p.x; C.y = p.y; C.z = p.z; } sit = 1; } };
  const stroke = () => { if (petT > G.t) return; petT = G.t + 2.2; mood++; C.pets++; G.stat('cat', 1); const bad = mood > 3 && Math.random() < .45, l = pick(bad ? T.bite : T.pet); U.hud('sub', T.name, l, U.lineSec(l)); U.sfx(bad ? 'cat_hiss' : Math.random() < .4 ? 'cat_meow' : 'cat_purr', { x: C.x, y: C.y + .2, z: C.z, sec: 2.5 }); if (!bad) stay = G.t + N.stay; if (bad) { stay = 0; BY.cam.shake(.25, .2); mood = 0; go(BY.nav && BY.nav.ready && BY.nav.random(C.x, C.y, C.z, 6, true) || at(slot()), true); } else { BY.player.sta = 1; if (BY.player.hp < 100 && BY.player.hp > 0) BY.player.hp = Math.min(100, BY.player.hp + 3); } };
  BY.rt.addFocus((eye, dir) => { if (!C.on || BY.missions.inScene) return null; const x = C.x - eye.x, y = C.y + .2 - eye.y, z = C.z - eye.z, d = Math.hypot(x, y, z); if (d > N.reach + .5 || Math.hypot(x, z) > N.reach) return null; const c = (x * dir.x + y * dir.y + z * dir.z) / d; return c < .86 ? null : { label: T.use, why: null, hold: 0, score: d * .5 + (1 - c) * 5 - .4, use: stroke }; });

  G.system('side_cat', 61, {
    reset() { show(false); home = -1; way = null; C.pets = 0; told = false; mood = 0; }, save() { return { pets: C.pets, told }; }, load(q) { C.pets = q.pets || 0; told = !!q.told; home = -1; },
    update(dt) {
      if (G.state !== 'play' && G.state !== 'cutscene') return; t -= dt; const b = BY.player.body; if (t <= 0) {
        t = .4; if (!free()) { show(false); home = -1; return; } if (!told) { told = true; G.after(20, () => { SD.queue(() => SD.note(...T.first, 'heart', 7), 5); if (BY.phone && BY.phone.post) G.after(40, () => U.phone('post', { text: pick(T.post), by: '走廊目擊者', likes: 888 })); }); }
        const s = slot(), d = Math.hypot(C.x - b.x, C.z - b.z) + Math.abs(C.y - b.y) * 2; if (home !== s) { const p = at(s); if (home < 0 || d > N.seen + 6) { C.x = p.x; C.y = p.y; C.z = p.z; way = null; sit = 1; } else go(p, false); home = s; mood = 0; } show(d < N.seen);
        if (C.on && fleeT < G.t && BY.player.sprinting && d < N.flee) { fleeT = G.t + 12; SD.say('', pick(T.flee), 2.4); U.sfx('cat_hiss', C); go(BY.nav && BY.nav.ready && BY.nav.random(C.x, C.y, C.z, 8, true) || at(s), true); }
      }
      const go2 = way && stay < G.t; if (go2) { const p = way[wi]; if (!p) { way = null; sit = 1; yaw += .6; } else { const dx = p.x - C.x, dz = p.z - C.z, d = Math.hypot(dx, dz), k = Math.min(d, spd * dt); if (d > 1e-3) { C.x += dx / d * k; C.z += dz / d * k; C.y = BY.damp(C.y, p.y, 9, dt); yaw = BY.dampAngle ? BY.dampAngle(yaw, Math.atan2(dx, -dz), 8, dt) : Math.atan2(dx, -dz); } if (d - k < .06) wi++; } }
      if (!C.on || !o) return; anim += dt * (go2 ? spd / N.walk * .8 : 1); const dx = b.x - C.x, dz = b.z - C.z, d = Math.hypot(dx, dz); o.position.set(C.x, C.y, C.z); o.rotation.y = Math.PI - yaw; if (d < N.anim) { const w = d < 5 && !go2 ? BY.clamp(-BY.wrapPi(Math.atan2(dx, -dz) - yaw), -1.1, 1.1) : 0; look = BY.damp(look, w, 4, dt); const lie = !go2 && !way && N.home[slot()][3] && d > 1 ? 1 : 0; kWalk = BY.damp(kWalk, go2 ? 1 : 0, 9, dt); kLoaf = BY.damp(kLoaf, lie, 2.6, dt); kSit = BY.damp(kSit, go2 || lie ? 0 : 1, 4, dt); kPurr = BY.damp(kPurr, stay > G.t && d < 2.4 ? 1 : 0, 4, dt); POSE.walk = kWalk; POSE.sit = kSit; POSE.loaf = kLoaf; POSE.purr = kPurr; POSE.look = look; o.anim(anim, POSE); }
    }
  });
})();
