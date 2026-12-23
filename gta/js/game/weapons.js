/* 碧苑 — combat 2/3: the single weapons with their icons, what other people do with them, where they lie around, what can be broken, simple stand-in hands. (owner: combat)
   C.def(name, {label, desc, slot, kind:'melee'|'throw'|'tool', max, start, tank, give, heavy, len, muzzle, refill, icon, help, text(n), tick(dt, input, def), stop()})        a new weapon needs nothing else
   C.attacks[name]        swings (fields: see C.swing in combat.js)
   C.NPC_ATTACKS          fist push slipper broom | slipper_throw balloon throw | watergun foam | shout        used by BY.combat.npcAttack(npc, target, name[, {dmg, sec, skill 0..1, text}])
   Places of weapons: marks whose names contain extinguisher / broom / weapon_<name>; movable objects (B.dyn) with such ids are used themselves */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE, G = BY.game, P = BY.phys, L = BY.player, C = BY.combat, F = C.fx, D = Math.PI / 180;
  const clamp = BY.clamp, lerp = BY.lerp, sat = BY.sat, damp = BY.damp, rnd = Math.random, R2 = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
  const hud = (f, ...a) => { const h = BY.hud; if (h && h[f]) try { return h[f](...a); } catch (e) { G.report('hud.' + f, e); } };
  /* sound that goes on as long as it is asked for every frame */
  const keep = (id, name, o) => { const A = BY.audio; if (A && A.hold) try { A.hold(id, name, o); } catch (e) { G.report('audio.hold', e); } };

  /* ================================================================== icons: 128 x 128 SVG */
  const svg = b => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><g stroke="#141a22" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">' + b + '</g></svg>');
  const ICON = {
    fist: '<path fill="#2c5f9e" d="M12 106l22-28 30 22-14 24H12z"/><path fill="#f0c096" d="M32 52c0-11 8-19 19-19h40c14 0 24 10 24 24v14c0 18-13 30-31 30H62L32 80z"/><path d="M55 34v22M74 33v23M93 35v21"/><path fill="#f8d5b5" d="M32 64c0-6 4-10 11-10h35c13 0 14 18 2 19H62"/>',
    slipper: '<g transform="rotate(-36 64 64)"><path fill="#24539f" d="M8 68c0-17 13-27 32-27 15 0 23 5 38 5 24 0 42 9 42 24s-18 25-42 25c-15 0-23 5-38 5C21 100 8 86 8 68z"/><path fill="#f5f6f2" d="M14 63c0-13 11-20 27-20 14 0 22 5 37 5 21 0 36 7 36 19S99 87 78 87c-15 0-23 5-37 5-16 0-27-14-27-29z"/><path fill="#2f6fd0" d="M62 46c-6 13-6 31 0 45 14 0 30-2 42-7 6-9 6-22 0-32-12-4-28-6-42-6z"/><path stroke="#a5c8f7" stroke-width="4" d="M76 54c-3 9-3 20 0 29M91 56c-3 8-3 17 0 25"/></g>',
    broom: '<path stroke-width="16" d="M112 14L60 72"/><path stroke="#3b86cf" stroke-width="7" d="M112 14L60 72"/><path fill="#1f5f9f" d="M46 60l30 26-9 11-32-27z"/><path fill="#e2b75a" d="M35 70l32 27c-7 11-24 23-43 21-7-1-12-6-12-13 8-5 17-21 23-35z"/><path stroke="#94702a" stroke-width="3" d="M42 82c-5 10-11 19-19 27M53 91c-6 8-13 15-22 20"/>',
    watergun: '<path fill="#2fae5a" d="M14 54h78v26H64l-6 34H36l6-34H14z"/><path fill="#6cc8f2" d="M32 26h44c6 0 10 4 10 10v18H22V36c0-6 4-10 10-10z"/><path fill="#ff7a2e" d="M92 58h20v16H92zM64 80h24v9c0 4-3 6-6 6H66z"/><path stroke="#fff" stroke-width="5" d="M34 37h22"/><path fill="#bfe8ff" stroke-width="3.500" d="M118 78c5 7 5 13 0 13s-5-6 0-13z"/>',
    balloon: '<path fill="#e4384c" d="M64 12c25 0 40 18 40 40 0 23-19 42-34 46l7 14H51l7-14C43 94 24 75 24 52c0-22 15-40 40-40z"/><path stroke="#ffb6bf" stroke-width="7" d="M41 50c0-11 7-19 16-21"/>',
    extinguisher: '<path fill="#d0202a" d="M42 52c0-12 8-18 23-18s23 6 23 18v60c0 4-3 7-7 7H49c-4 0-7-3-7-7z"/><path fill="#f4efe2" d="M42 68h46v24H42z"/><path fill="#30353e" d="M52 22h27v12H52zM45 15l42-6v9l-42 7z"/><path stroke="#30353e" stroke-width="7" d="M52 28C27 26 22 46 24 74"/><path fill="#30353e" d="M18 74h13l4 19H13z"/>',
    hairdryer: '<path fill="#2a2e36" d="M24 26h62c17 0 28 10 28 23S103 72 86 72H68l9 42H54L44 71l-20-4z"/><path fill="#ff7a2e" d="M12 24h14v46H12z"/><circle fill="#99a1a9" cx="86" cy="49" r="13"/><path stroke-width="3.500" d="M78 49h16M86 41v16"/>',
    soap: '<path fill="#f39fbd" d="M18 66c0-11 8-19 19-19h54c11 0 19 8 19 19v17c0 11-8 19-19 19H37c-11 0-19-8-19-19z"/><path stroke="#ffd9e6" stroke-width="7" d="M36 60h50"/><g fill="#e6f6ff" stroke-width="4"><circle cx="94" cy="28" r="12"/><circle cx="68" cy="20" r="7.500"/><circle cx="114" cy="46" r="6"/></g>',
    alarm: '<path fill="#f1c232" d="M18 42a19 19 0 0 1 32-20zM110 42a19 19 0 0 0-32-20z"/><path stroke-width="9" d="M37 102l-11 14M91 102l11 14"/><circle fill="#e23b32" cx="64" cy="69" r="43"/><circle fill="#fbf7ec" cx="64" cy="69" r="31"/><path stroke-width="6" d="M64 49v20l14 9"/>'
  };

  /* ================================================================== swings. wind / act / rec in seconds, reach in metres, arc in degrees, force = push in m/s (5 and more: falls over) */
  C.attacks = {
    jab: { anim: 'punch_l', wind: .07, act: .07, rec: .17, reach: 1.02, arc: 52, dmg: 8, force: 1.5, stop: .042, kick: [.4, .8], kind: 'fist', snd: 'whoosh', hit: 'punch', word: '啪！', next: 'cross', sta: .015, lunge: .7, power: .5 },
    cross: { anim: 'punch_r', wind: .09, act: .07, rec: .21, reach: 1.08, arc: 52, dmg: 10, force: 2.1, stop: .052, kick: [.6, -1], kind: 'fist', snd: 'whoosh', hit: 'punch', word: '咚！', next: 'hook', sta: .02, lunge: .8, power: .6 },
    hook: { anim: 'punch_big', wind: .17, act: .09, rec: .36, reach: 1.12, arc: 74, dmg: 18, force: 5.4, stop: .08, kick: [1.7, 2.4], kind: 'fist', snd: 'whoosh_heavy', hit: 'punch_heavy', word: '砰！', heavy: true, next: 'jab', sta: .05, lunge: 1.3 },
    shove: { anim: 'push', wind: .08, act: .1, rec: .3, reach: 1.05, arc: 84, dmg: 2, force: 4.4, stop: .05, kick: [-.8, 0], kind: 'push', snd: 'whoosh', hit: 'shove', word: '咚！', sta: .05, lunge: 1.5, power: .5, max: 2 },
    slap: { anim: 'slap', wind: .1, act: .08, rec: .2, reach: 1.22, arc: 74, dmg: 12, force: 1.5, stop: .05, kick: [.4, 1.7], kind: 'slipper', snd: 'whoosh', hit: 'slipper_slap', word: '啪！', decal: 'print', next: 'slap2', sta: .02, lunge: .7 },
    slap2: { anim: 'slap_back', wind: .1, act: .08, rec: .21, reach: 1.22, arc: 74, dmg: 12, force: 1.7, stop: .05, kick: [.4, -1.7], kind: 'slipper', snd: 'whoosh', hit: 'slipper_slap', word: '啪！', decal: 'print', next: 'slap3', sta: .02, lunge: .7 },
    slap3: { anim: 'smash', wind: .19, act: .09, rec: .36, reach: 1.28, arc: 60, dmg: 20, force: 5.2, stop: .08, kick: [-2.2, .6], kind: 'slipper', snd: 'whoosh_heavy', hit: 'slipper_slap', word: '啪！', decal: 'print', heavy: true, next: 'slap', sta: .05, lunge: 1.2 },
    swing: { anim: 'swing', wind: .2, act: .15, rec: .3, reach: 1.95, arc: 160, sweep: true, side: -1, max: 3, dmg: 13, force: 3, stop: .055, kick: [.2, 2.2], kind: 'broom', snd: 'broom_swing', hit: 'broom_hit', word: '唰！', next: 'swing2', sta: .045, lunge: .5, decal: 'scuff', decalSize: .4 },
    swing2: { anim: 'swing_back', wind: .17, act: .15, rec: .32, reach: 1.95, arc: 160, sweep: true, side: 1, max: 3, dmg: 13, force: 3.2, stop: .055, kick: [.2, -2.2], kind: 'broom', snd: 'broom_swing', hit: 'broom_hit', word: '唰！', next: 'swing', sta: .045, lunge: .5, decal: 'scuff', decalSize: .4 },
    chop: { anim: 'overhead', wind: .14, act: .1, rec: .44, reach: 2.05, arc: 38, dmg: 20, force: 5.2, stop: .085, kick: [-3, 0], kind: 'broom', snd: 'broom_swing', hit: 'broom_hit', word: '咚！', heavy: true, sta: .08, lunge: 1, decal: 'scuff', decalSize: .45 },
    sweep: { anim: 'sweep', wind: .22, act: .17, rec: .38, reach: 2, arc: 170, sweep: true, side: 1, low: true, trip: true, max: 4, dmg: 6, force: 2.6, stop: .05, kick: [-.6, -2], kind: 'broom', snd: 'broom_sweep', hit: 'trip', word: '滑！', sta: .1, lunge: .3 },
    bash: { anim: 'bash', wind: .24, act: .1, rec: .46, reach: 1.25, arc: 60, dmg: 22, force: 6, stop: .09, kick: [1.6, -1.6], kind: 'extinguisher', snd: 'whoosh_heavy', hit: 'punch_heavy', word: '砰！', heavy: true, sta: .12, lunge: 1.4 }
  };

  /* ================================================================== the weapons */
  Object.assign(C.attacks, {
    kick: { anim: 'kick', foot: true, wind: .13, act: .09, rec: .32, reach: 1.2, arc: 70, dmg: 13, force: 4.2, stop: .06, kick: [2.2, 0], kind: 'kick', snd: 'whoosh', hit: 'kick', word: '砰！', sta: .03, lunge: .9, power: 1.2, heavy: true },
    flykick: { anim: 'kick', foot: true, wind: .12, act: .16, rec: .4, reach: 1.35, arc: 74, dmg: 17, force: 5.4, stop: .085, kick: [2.8, 0], kind: 'kick', snd: 'whoosh_heavy', hit: 'kick', word: '砰！', sta: .1, power: 1.5, heavy: true }
  });
  const mz = { x: 0, y: 0, z: 0 }, dr = { x: 0, y: 0, z: 0, t: 0 }, full = n => Math.ceil(n) + '%', cnt = n => '×' + n;
  C.def('fist', { label: '拳頭', desc: '三連打，第三拳會把人打飛。跑步中出手是飛踢，低頭可以踢地上的東西。右鍵格擋，格擋中按左鍵推人。', slot: 1, max: 1, start: 1, dmg: 8, len: .32, text: () => '', tick(dt) { C.melee(dt, { first: 'jab', both: 'shove', block: true, low: 'kick', run: 'flykick' }); } });

  /* ---- 藍白拖 ---- */
  const slipperBody = o => F.body(Object.assign({ type: 'slipper', dmg: 14, kind: 'slipper', pick: { name: 'slipper', n: 1 }, fly(b, dt) { if (!b.touch && b.age < 2.5) keep('slip' + b.id, 'slipper_fly', { x: b.x, y: b.y, z: b.z, vol: .5 }); void dt; },
    onHit(b, who, i) {
      if (who === 'player') { if (i.v > 6) C.bodyHit(b, who, i); return; } if (who === 'world') { if (i.v > 4 && Math.abs(i.ny) < .7 && !b.printed) { b.printed = true; F.decal('print', i.x, i.y, i.z, i.nx, i.ny, i.nz, .3, 60, R2(-.7, .7)); } if (!b.bounced) { b.bounced = true; b.dmg = Math.round(b.dmg * .55); } return; } if (i.v < 3.5) return;
      F.snd('slipper_hit', i.x, i.y, i.z, 1, R2(.94, 1.08)); F.word('啪！', i.x, i.y + .2, i.z, .4); C.bodyHit(b, who, i); b.dmg = Math.round(b.dmg * .4);
    }
  }, o));
  C.def('slipper', {
    label: '藍白拖', desc: '台灣最強近戰兵器。按住右鍵瞄準、左鍵蓄力丟出，丟完要自己撿。', slot: 2, max: 2, start: 2, dmg: 12, len: .5, text: n => n + ' 隻', manual: false, body: 'slipper',
    help: '{key:attack} 甩巴掌，按住 {key:aim} 瞄準再按 {key:attack} 蓄力{b:丟拖鞋}。丟出去的要走過去撿，不然就赤腳。',
    tick(dt, inp) { if (C.inv.slipper <= 0) return; if (inp.aim || C.charge > 0) { if (C.throwing(dt, { needAim: true, type: 'slipper', v0: 9, v1: 19.5, up: 3, make: slipperMake })) return; } C.melee(dt, { first: 'slap' }); }
  });
  const slipperMake = o => { const a = Math.atan2(o.vx, -o.vz); G.stat('slippers_thrown', 1); F.snd('slipper_throw', null, null, null, .7); return slipperBody(Object.assign(o, { ry: -a, rx: .4, wx: -17 * Math.cos(a), wz: -17 * Math.sin(a), wy: R2(-2, 2), dmg: Math.round(12 + o.charge * 14), force: 3.2 + o.charge * 2.4 })); };

  /* ---- 掃把 ---- */
  C.def('broom', { label: '掃把', desc: '長距離橫掃，一次掃倒一整排。右鍵格擋，格擋中按左鍵掃腳。按住左鍵蓄力重劈。', slot: 3, max: 1, dmg: 13, len: 1.15, body: 'broom', text: () => '', help: '{key:attack} 橫掃，{b:按住}再放開是重劈。{key:aim} 格擋，格擋中按 {key:attack} {b:掃腿}。', tick(dt) { C.melee(dt, { first: 'swing', both: 'sweep', block: true, charge: 'chop' }); } });

  /* ---- 水槍: pressure falls while shooting, comes back by itself or with R ---- */
  const wg = { p: 1, pump: 0, on: false, warn: 0 };
  C.def('watergun', {
    label: '強力水槍', desc: '壓力越低射得越近，放開會自動打氣。飲水機和洗手台可以裝水。', slot: 4, kind: 'tool', max: 100, tank: true, dmg: 14, len: .62, body: 'watergun', muzzle: [.13, -.11, -.66], refill: /^(water|sink|shower)$/, refillText: '裝水（水槍）', text: full,
    help: '按住 {key:attack} 噴水，{key:aim} 瞄準，{key:reload} 打氣。濕透的人跑步會{b:滑倒}，電器會冒火花。沒水就去飲水機。',
    tick(dt, inp) {
      const n = C.inv.watergun, fire = inp.down && n > 0 && wg.pump <= 0; C.aiming = inp.aim; if (inp.reload && wg.p < .96 && wg.pump <= 0) { wg.pump = .62; }
      if (wg.pump > 0) { const a = wg.pump; wg.pump -= dt; for (const t of [.6, .38, .16]) if (a >= t && wg.pump < t) { C.snd('gun_pump', .7, R2(.95, 1.05)); C.play('pump'); C.rigKick(0, .004, .02); wg.p = Math.min(1, wg.p + .36); } }
      if (inp.att && n <= 0) { C.snd('gun_empty', .7); if (wg.warn < G.real) { wg.warn = G.real + 12; hud('help', '水箱空了。拿著水槍到{b:飲水機}或{b:洗手台}按住 {key:interact} 裝水。', 5); } }
      if (fire) {
        if (!wg.on) { wg.on = true; C.snd('jet_start', .6); } wg.p = Math.max(.04, wg.p - dt / 3.4); C.drain('watergun', dt * 8.5); C.muzzle(mz, .62); C.converge(dr, mz, 11); const v = lerp(7.6, 13.8, Math.sqrt(wg.p)), t = dr.t / v, up = Math.min(.09, .5 * 9.8 * t * t / dr.t * .55), l = Math.hypot(dr.x, dr.y + up, dr.z);
        F.jet('player').fire(mz.x, mz.y, mz.z, dr.x / l, (dr.y + up) / l, dr.z / l, v, dt, 'player', { spread: C.aiming ? .004 : .009 }); keep('gun', 'jet', { vol: .35 + wg.p * .35, rate: .8 + wg.p * .35 }); C.using = true; C.rigKick((rnd() - .5) * .0016, (rnd() - .5) * .0016, .0012); crimeEvery('splash', 2.5, .5);
      } else { if (wg.on) { wg.on = false; C.snd('jet_stop', .5); if (wg.p < .3 && n > 0) wg.pump = .62; } wg.p = Math.min(1, wg.p + dt * .22); }
      C.pressure = wg.p;
    }, stop() { wg.on = false; }
  });
  /* crimes that go on: reported every few seconds */
  const ce = {}; const crimeEvery = (k, sec, w) => { if ((ce[k] || 0) > G.t && ce[k] - G.t < sec + 1) return; ce[k] = G.t + sec; C.crime(k, L.body.x, L.body.y, L.body.z, w); };

  /* ---- 水球 ---- */
  let color = 0; const balloonBody = o => F.body(Object.assign({ type: ['balloon', 'balloon2', 'balloon3'][color++ % 3], dmg: 9, kind: 'water', life: 40, onHit(b, who, i) { if (who === 'world' && i.v < 1.7) return; b.spent = true; const x = i.x + (i.nx || 0) * .12, y = i.y + (i.ny || 0) * .12, z = i.z + (i.nz || 0) * .12, by = b.by === 'none' ? b.by0 : b.by; F.snd('balloon_burst', x, y, z, .9, R2(.92, 1.1)); F.splash(x, y, z, 1.65, by, b.dmg); if (who !== 'world' && who !== 'player') F.word('噗！', x, y + .25, z, .42); if (b.done) b.done(who); if (who === 'world') { const w = Math.abs(i.ny) < .7; if (w) F.decal('splat', i.x, i.y, i.z, i.nx, i.ny, i.nz, .95, 30); } if (by === 'player') { C.crime('splash', x, y, z, 1); C.noise(x, y, z, 7, 'splash'); if (who !== 'world') G.stat('balloon_hits', 1); } F.kill(b); return 'stop'; } }, o));
  C.def('balloon', { label: '水球', desc: '按住蓄力，放開丟出。砸中的人全濕，地板也會變滑。', slot: 5, kind: 'throw', max: 20, give: 5, dmg: 9, len: .42, empty: true, body: 'balloon', text: cnt, look: () => ['balloon', 'balloon2', 'balloon3'][color % 3], help: '按住 {key:attack} 蓄力丟{b:水球}，虛線就是落點。{key:aim} 看得更準。', tick(dt) { C.throwing(dt, { type: 'balloon', v0: 6, v1: 17.5, up: 7, make: o => balloonBody(Object.assign(o, { by0: 'player', wx: R2(-5, 5), wz: R2(-5, 5) })) }); } });

  /* ---- 滅火器 ---- */
  const ex = { acc: 0, pin: false, wait: 0, on: false, warn: 0 };
  C.def('extinguisher', {
    label: '滅火器', desc: '白霧會擋住視線好幾秒，巡邏的也看不穿。右鍵用鋼瓶敲。空中對地噴可以跳更遠。', slot: 6, kind: 'tool', max: 100, tank: true, dmg: 22, len: .6, heavy: .14, body: 'extinguisher', muzzle: [-.03, -.112, -.76], text: n => n > 0 ? full(n) : '空瓶',
    help: '按住 {key:attack} 噴出{b:白霧}：擋住視線、嗆到追你的人。{key:aim} 用鋼瓶敲。沒火也亂噴會被記點喔。',
    tick(dt, inp) {
      const n = C.inv.extinguisher; if (inp.aimP) { C.swing('bash'); return; } if (inp.att && n > 0 && !ex.pin) { ex.pin = true; ex.wait = .34; C.play('pull_pin'); C.snd('spray_pin', .8); } if (ex.wait > 0) { ex.wait -= dt; return; }
      if (inp.att && n <= 0) { C.snd('spray_empty', .7); if (ex.warn < G.real) { ex.warn = G.real + 12; hud('help', '這瓶噴完了，還可以{b:敲人}（{key:aim}）。整棟樓還有好幾支。', 5); } }
      if (inp.down && n > 0 && !C.busy) {
        if (!ex.on) { ex.on = true; C.noise(L.body.x, L.body.y, L.body.z, 11, 'foam'); } C.drain('extinguisher', dt * 8); C.muzzle(mz, .7); C.converge(dr, mz, 6); ex.acc += dt * 19; while (ex.acc > 1) { ex.acc--; F.foam(mz.x + dr.x * .1, mz.y + dr.y * .1, mz.z + dr.z * .1, dr.x, dr.y, dr.z, 3.6 + 5.8 * Math.sqrt(rnd()), 'player'); } if (rnd() < dt * 22) F.flakes(mz.x + dr.x * .3, mz.y + dr.y * .3, mz.z + dr.z * .3, dr.x * 6, dr.y * 6, dr.z * 6, 1); F.blow(mz.x, mz.y, mz.z, dr.x, dr.y, dr.z, 2.6, .9, 5, dt, 'player', true);
        /* thrust: pushes you back a little on the ground, really carries in the air (always weaker than gravity) */
        const b = L.body, k = b.onGround ? 1.6 : 7; if (!b.onGround || Math.hypot(L.vx, L.vz) < 2.8) { L.vx -= dr.x * k * dt; L.vz -= dr.z * k * dt; } if (!b.onGround && dr.y < -.25) b.vy += -dr.y * (b.vy > 0 ? 3.4 : 9.2) * dt; const h = Math.hypot(L.vx, L.vz); if (!b.onGround && h > 6.6) { L.vx *= 6.6 / h; L.vz *= 6.6 / h; }
        keep('spray', 'spray', { vol: .75 }); C.using = true; C.rigKick((rnd() - .5) * .003, (rnd() - .5) * .003, .004); if (rnd() < dt * 8) BY.cam.shake(.07, .15); crimeEvery('foam', 3, 1);
      } else ex.on = false;
    }, stop() { ex.on = false; }
  });

  /* ---- 吹風機 ---- */
  const hd = { heat: 0, hot: 0, on: false };
  C.def('hairdryer', {
    label: '無線吹風機', desc: '沒插電也能吹，不要問為什麼。吹人、吹紙、吹散白霧；右鍵把自己吹乾。', slot: 7, kind: 'tool', max: 1, dmg: 0, len: .5, body: 'hairdryer', muzzle: [.13, -.09, -.56], text: () => hd.hot > 0 ? '過熱' : '', help: '按住 {key:attack} 把人和紙{b:吹跑}，{key:aim} 吹乾自己。吹太久會過熱。',
    tick(dt, inp) {
      const self = inp.aim && !inp.down, on = (inp.down || self) && hd.hot <= 0; if (hd.hot > 0) { hd.hot -= dt; if (rnd() < dt * 9) { C.muzzle(mz, .5); F.burst('smoke', mz.x, mz.y, mz.z, 0, .5, 0, 1); } if (hd.hot <= 0) C.changed(); }
      if (on !== hd.on) { hd.on = on; C.snd(on ? 'hairdryer_on' : 'hairdryer_off', .6); } if (!on) { hd.heat = Math.max(0, hd.heat - dt * .3); return; } keep('dry', 'hairdryer', { vol: .7, rate: 1 + hd.heat * .12 }); C.using = true; hd.heat += dt / 9; if (hd.heat >= 1) { hd.hot = 2.6; hd.heat = .4; C.snd('hairdryer_off', .7); C.changed(); F.word('噗！', eyeX(), BY.cam.pos.y - .1, eyeZ(), .25); return; }
      if (self) { C.dry(dt * .4); return; } C.muzzle(mz, .5); C.converge(dr, mz, 6); F.blow(mz.x, mz.y, mz.z, dr.x, dr.y, dr.z, 4, .87, 15, dt, 'player');
    }, stop() { if (hd.on) { hd.on = false; C.snd('hairdryer_off', .5); } }
  });
  const eyeX = () => BY.cam.pos.x + L.fwd()[0] * .6, eyeZ = () => BY.cam.pos.z + L.fwd()[1] * .6;

  /* ---- 肥皂: slides along the floor, whoever steps on it goes down. The trap travels with the bar ---- */
  const soapRest = b => { const g = P.groundAt(b.x, b.z, b.y + .1, .02); if (!g || b.zone) return; b.zone = F.puddle(b.x, g.y, b.z, .34, 'soap', { by: b.by0, body: b }); b.zone.onSlip = who => { b.used = (b.used || 0) + 1; F.unslip(b.zone); b.zone = null; const a = rnd() * 6.283; b.vx = Math.cos(a) * 2.6; b.vz = Math.sin(a) * 2.6; b.vy = 1.6; b.wy = R2(-9, 9); F.wake(b); if (b.by0 === 'player' && who !== 'player') G.stat('soap_slips', 1); if (b.used >= 5) { F.burst('foam', b.x, b.y, b.z, 0, .6, 0, 6); F.kill(b); } }; };
  const soapBody = o => F.body(Object.assign({ type: 'soap', kind: 'thrown', dmg: 3, keep: true, roll: 1.3, pick: { name: 'soap', n: 1, manual: true }, onRest: soapRest, onKick(b) { if (b.zone) { F.unslip(b.zone); b.zone = null; } }, onGone(b) { if (b.zone) F.unslip(b.zone); }, fly(b, dt) { if (b.zone && !b.sleep) { F.unslip(b.zone); b.zone = null; } if (b.ground) { const h = Math.hypot(b.vx, b.vz); if (h > .4 && rnd() < dt * 14) F.burst('foam', b.x, b.y, b.z, 0, .3, 0, 1); } } }, o));
  C.def('soap', { lay: o => soapBody(Object.assign(o, { by0: 'player' })), label: '肥皂', desc: '丟在地上，踩到的人都會滑倒——包括你。', slot: 8, kind: 'throw', max: 9, give: 1, dmg: 0, len: .4, empty: true, body: 'soap', manual: true, text: cnt, help: '{key:attack} 把{b:肥皂}滑出去。誰踩到誰倒，自己走路也要小心。', tick(dt) { C.throwing(dt, { type: 'soap', v0: 3.2, v1: 9, up: 0, make: o => { C.crime('soap', o.x, o.y, o.z, .7); return soapBody(Object.assign(o, { by0: 'player', wy: R2(-6, 6) })); } }); } });

  /* ---- 鬧鐘 ---- */
  const RING = 15; const alarmBody = o => F.body(Object.assign({ type: 'alarm', kind: 'thrown', dmg: 7, keep: true, ring: -1, pick: { name: 'alarm', n: 1, manual: true }, tick0: 0, fly: null, onGone(b) { b.ring = 1e9; } }, o)), clocks = [];
  const clockTick = dt => { for (let i = clocks.length - 1; i >= 0; i--) { const b = clocks[i]; if (b.dead) { clocks.splice(i, 1); continue; } b.ring += dt; if (b.ring < 0) { if (b.ring + dt * 2 > 0) F.snd('breaker', b.x, b.y, b.z, .3, 2); continue; } if (b.ring > RING) { b.keep = false; clocks.splice(i, 1); continue; } keep('clock' + b.id, 'alarm_clock', { x: b.x, y: b.y, z: b.z, vol: 1 }); b.tick0 -= dt; if (b.tick0 <= 0) { b.tick0 = 1; C.noise(b.x, b.y, b.z, 19, 'alarm', b.by0); F.word('叮—', b.x, b.y + .32, b.z, .34); } if (Math.abs(b.vy) < .3 && rnd() < dt * 9) { F.wake(b); b.vy += .75; b.vx += R2(-.35, .35); b.vz += R2(-.35, .35); b.wy += R2(-5, 5); b.wx += R2(-3, 3); } } };
  C.def('alarm', { label: '鬧鐘', desc: '丟出去一秒後開始狂響，附近的人都會跑去看。', slot: 9, kind: 'throw', max: 3, give: 1, dmg: 7, len: .42, empty: true, body: 'alarm', manual: true, text: cnt, help: '把{b:鬧鐘}丟到遠處，巡邏的會過去看。你就趁機溜走。', tick(dt) { C.throwing(dt, { type: 'alarm', v0: 4.5, v1: 14.5, up: 6, make: o => { const b = alarmBody(Object.assign(o, { by0: 'player', ring: -1.1, wx: R2(-6, 6), wz: R2(-6, 6) })); clocks.push(b); return b; } }); } });
  for (const n in ICON) if (C.weapons[n]) C.weapons[n].icon = svg(ICON[n]);

  /* ================================================================== what other people do
     at = moment of the blow, len = whole action, tell = a sound that warns. A hit during the wind-up breaks it off */
  C.NPC_ATTACKS = {
    fist: { anim: 'punch', at: .34, len: .75, reach: 1.1, dmg: 7, force: 1.7, kind: 'fist', tell: 'whoosh' },
    push: { anim: 'push', at: .32, len: .8, reach: 1.1, dmg: 2, force: 3.9, kind: 'push', tell: 'cloth', hit: 'shove' },
    slipper: { anim: 'punch', at: .4, len: .85, reach: 1.25, dmg: 9, force: 1.6, kind: 'slipper', tell: 'whoosh', item: 'slipper' },
    broom: { anim: 'punch', at: .5, len: 1, reach: 1.95, dmg: 11, force: 3.6, kind: 'broom', tell: 'broom_swing', item: 'broom' },
    slipper_throw: { anim: 'punch', at: .5, len: .9, throw: 'slipper', v: 12.5, dmg: 8, tell: 'cloth', item: 'slipper', spread: 5 },
    balloon: { anim: 'punch', at: .55, len: 1, throw: 'balloon', v: 10.5, dmg: 7, tell: 'squish', item: 'balloon', spread: 5 },
    throw: { anim: 'punch', at: .5, len: .95, throw: 'can', v: 11, dmg: 5, tell: 'cloth', item: 'can', spread: 6 },
    watergun: { anim: 'point', at: .45, sec: 1.7, stream: 'water', v: 12.2, dmg: 9, tell: 'gun_pump', item: 'watergun' },
    foam: { anim: 'point', at: .5, sec: 1.5, stream: 'foam', v: 7.5, dmg: 0, tell: 'spray_pin', item: 'extinguisher' },
    shout: { anim: 'argue', at: .85, len: 1.7, shout: true, range: 7.5, cone: .74, dmg: 4, force: 6.6, tell: 'breath' }
  };
  const HANDS = { slipper: { pos: [0, -.02, -.1], rot: [0, 0, 0] }, broom: { pos: [0, 0, .25], rot: [0, 0, 0] }, watergun: { pos: [0, .07, .06], rot: [0, Math.PI, 0] }, extinguisher: { pos: [0, -.25, .05], rot: [0, 0, 0] }, can: { pos: [0, 0, .03] }, balloon: { pos: [0, 0, .05] } };
  const acts = [], tq = { x: 0, y: 0, z: 0, vx: 0, vz: 0, h: 1.75 }, hw = new T.Vector3(), from = { x: 0, y: 0, z: 0 };
  const isP = q => q === 'player' || q === L || q === L.body || (BY.npc && BY.npc.isPlayer && BY.npc.isPlayer(q));
  const where = t => { if (t === 'player') { const b = L.body; tq.x = b.x; tq.y = b.y; tq.z = b.z; tq.vx = L.vx; tq.vz = L.vz; tq.h = b.h || 1.75; } else { tq.x = t.x; tq.y = t.y; tq.z = t.z; tq.vx = t.vx || 0; tq.vz = t.vz || 0; tq.h = t.down ? .5 : 1.7; } return tq; };
  const handOf = n => { const h = n.human; if (h && h.handR && h.root && h.root.parent) { h.handR.getWorldPosition(hw); if (Math.abs(hw.x - n.x) < 1.2 && Math.abs(hw.z - n.z) < 1.2) { from.x = hw.x; from.y = hw.y; from.z = hw.z; return from; } } from.x = n.x + Math.sin(n.yaw) * .35; from.y = n.y + 1.42; from.z = n.z - Math.cos(n.yaw) * .35; return from; };
  /* start velocity that meets a point; the flight time follows from the wanted speed */
  const lob = (a, x, y, z, v, g, drag) => { const dx = x - a.x, dy = y - a.y, dz = z - a.z, t = clamp(Math.hypot(dx, dy, dz) / v, .1, 1.7), k = 1 + drag * t * .5; return { vx: dx / t * k, vy: (dy / t + .5 * g * t) * (1 + drag * t * .25), vz: dz / t * k, t }; };
  const finish = (a, r) => { const i = acts.indexOf(a); if (i >= 0) acts.splice(i, 1); if (a.had) { try { a.n.carry(null); } catch (e) { G.report('carry', e); } } if (a.jet) a.jet.stop(); a.n._cAct = null; a.ok(Object.assign({ hit: false, blocked: false }, a.res, r)); };
  C.npcAttack = function (n, target, weapon, o) {
    const t = isP(target || 'player') ? 'player' : target; if (weapon === 'slipper' && n && t) { const q = where(t); if (Math.hypot(q.x - n.x, q.z - n.z) > 1.7) weapon = 'slipper_throw'; }        // the same word for both: far away it is thrown
    const A = Object.assign({ skill: .6 }, C.NPC_ATTACKS[weapon] || C.NPC_ATTACKS.fist, o); return new Promise(ok => {
      if (!n || n.down || n.removed || n.gone || n._cAct || !t) { ok({ hit: false, blocked: false, failed: true }); return; } const a = n._cAct = { n, target: t, w: weapon, A, t: 0, ok, res: { hit: false, blocked: false }, fired: false, acc: 0, had: false }; if (A.stream) A.len = A.at + A.sec + .25; acts.push(a); const q = where(t);
      try { if (n.play) n.play(A.anim, A.stream ? { loop: true, dur: A.len, move: !!A.move } : A.shout ? { dur: A.len } : { speed: .3 / A.at, move: !!A.move }); if (n.face) n.face(t === 'player' ? L.body : t); if (A.item && n.carry && !n.carried) { a.had = true; const h = HANDS[A.item] || {}, I3 = BY.items3d; n.carry(I3 && I3.hold && I3.hold(A.item) ? { item: A.item, big: false } : { item: A.item, make: () => F.model(A.item), big: false, pos: h.pos, rot: h.rot }); } if (A.shout && n.say && A.text !== null) n.say(A.text || pick(['站！住！', '給我——站住！！', '你！哪一寢的！！']), { sec: 1.6, mood: 'angry', loud: true }); } catch (e) { G.report('npcAttack', e); }
      a.px = q.x; a.pz = q.z; a.py = q.y; if (A.tell) F.snd(A.tell, n.x, n.y + 1.3, n.z, .6, R2(.95, 1.05)); BY.emit('npc_windup', n, t, weapon, A.at);
    });
  };
  const blow = (n, a, q) => { /* close combat of others */ const A = a.A, dx = q.x - n.x, dz = q.z - n.z, d = Math.hypot(dx, dz) || 1; if (d > A.reach + .28 || Math.abs(q.y - n.y) > 1.15 || Math.cos(Math.atan2(dx, -dz) - n.yaw) < .5 || !C.clear(n.x, n.y + 1.25, n.z, q.x, q.y + 1.2, q.z)) return; const i = { dmg: A.dmg, dx: dx / d, dz: dz / d, force: A.force, kind: A.kind, by: n, x: n.x, y: n.y + 1.3, z: n.z, weapon: a.w }; if (a.target === 'player') { const r = C.hurt(i); if (r === 'hit' && A.hit) F.snd(A.hit, q.x, q.y + 1.3, q.z, .9); a.res.hit = r === 'hit'; a.res.blocked = r === 'blocked' || r === 'parry'; } else { i.x = q.x - dx / d * .25; i.z = q.z - dz / d * .25; F.snd(A.kind === 'slipper' ? 'slipper_slap' : A.kind === 'broom' ? 'broom_hit' : A.hit || 'punch', i.x, i.y, i.z, .8); F.flash(i.x, i.y, i.z, .18); C.damage(a.target, i); a.res.hit = true; } };
  const launch = (n, a, q) => {
    const A = a.A, h = handOf(n), g = 10.5, ty = q.y + (q.h > 1 ? (A.throw === 'slipper' ? 1.35 : 1) : .3), d = Math.hypot(q.x - h.x, q.z - h.z), t = d / A.v, sp = (A.spread || 4) * (1.15 - A.skill) * D * d; const ld = A.skill * .8 * t, v = lob(h, q.x + q.vx * ld + R2(-sp, sp), ty + R2(-sp, sp) * .6, q.z + q.vz * ld + R2(-sp, sp), A.v, g, .06), team = n.team, o = { x: h.x, y: h.y, z: h.z, vx: v.vx, vy: v.vy, vz: v.vz, by: n, by0: n, dmg: A.dmg, skip: m => m === n || (team && m.team === team) }; const w = Math.atan2(v.vx, -v.vz); a.wait = 2.4; const done = (who, r) => { if (a.wait <= 0) return; a.wait = 0; a.res.hit = who === (a.target === 'player' ? 'player' : a.target) && r !== 'blocked'; a.res.blocked = r === 'blocked'; };
    F.snd('throw', h.x, h.y, h.z, .7); if (a.had) { n.carry(null); a.had = false; }
    if (A.throw === 'balloon') { o.done = who => done(who); balloonBody(o); return; }
    const hit = (b, who, i) => { if (who === 'world') { if (a.wait > 0) done(null); return; } b.kind = 'spent'; if (who === 'player') { const r = C.hurt({ dmg: b.dmg, dx: i.dx, dz: i.dz, force: 1.7, kind: A.throw === 'slipper' ? 'slipper' : 'thrown', by: n, x: n.x, y: n.y + 1.4, z: n.z }); if (r === 'hit' && L.state === 'walk' && L.body.onGround && L.body.y > n.y + .5 && L.body.y < n.y + 2.8) L.knock(i.dx, i.dz, 3.4); /* off the machine, off the ledge */ done('player', r === 'blocked' || r === 'parry' ? 'blocked' : 'hit'); if (r === 'parry') { /* straight back to the sender */ const k = lob(b, n.x, n.y + 1.35, n.z, 15, g, .06); b.vx = k.vx; b.vy = k.vy; b.vz = k.vz; b.by = 'player'; b.skip = null; b.kind = 'slipper'; b.dmg = 16; b.onHit = A.throw === 'slipper' ? slipperBody.hit : null; b.hitT = .08; return 'stop'; } } else { C.bodyHit(b, who, i); done(who); } b.dmg = 0; b.by = 'none'; };
    if (A.throw === 'slipper') slipperBody(Object.assign(o, { ry: -w, rx: .3, wx: -16 * Math.cos(w), wz: -16 * Math.sin(w), life: 45, onHit: hit })); else F.body(Object.assign(o, { type: A.throw === 'can' ? pick(['can', 'can2', 'bottle', 'paperball']) : A.throw, wx: R2(-12, 12), wz: R2(-12, 12), life: 40, onHit: hit }));
  };
  slipperBody.hit = (b, who, i) => { if (who === 'world') return; F.snd('slipper_hit', i.x, i.y, i.z, 1); F.word('啪！', i.x, i.y + .2, i.z, .42); C.bodyHit(b, who, i); b.onHit = null; };
  const spray = (n, a, q, dt) => {
    const A = a.A, k = 1 - Math.exp(-dt * (2 + A.skill * 4)); a.px += (q.x - a.px) * k; a.pz += (q.z - a.pz) * k; a.py += (q.y - a.py) * k; const h = handOf(n), w = Math.sin(a.t * 5.3) * .12 * (1.2 - A.skill), l = Math.hypot(a.px - h.x, a.pz - h.z) || 1, v = lob(h, a.px - (a.pz - h.z) / l * w, a.py + (q.h > 1 ? 1.2 : .3), a.pz + (a.px - h.x) / l * w, A.v, A.stream === 'water' ? 9.8 : 1, .2), s = Math.hypot(v.vx, v.vy, v.vz) || 1, dx = v.vx / s, dy = v.vy / s, dz = v.vz / s; h.x += dx * .22; h.y += dy * .22; h.z += dz * .22;
    if (A.stream === 'water') { a.jet = F.jet(n); const w0 = a.target === 'player' ? C.wet : F.status(a.target).wet; a.jet.fire(h.x, h.y, h.z, dx, dy, dz, A.v, dt, n, { dmg: A.dmg, rate: 46 }); if (a.w0 !== undefined && w0 > a.w0) a.res.hit = true; a.w0 = w0; keep('jet_' + n.id, 'jet', { at: n, vol: .5, rate: 1.1 }); }
    else { a.acc += dt * 15; while (a.acc > 1) { a.acc--; F.foam(h.x, h.y, h.z, dx, dy, dz, A.v * (.5 + .7 * Math.sqrt(rnd())), n); } if (a.target === 'player' ? F.foamAt(BY.cam.pos.x, BY.cam.pos.y, BY.cam.pos.z) > .3 : F.status(a.target).blind > 0) a.res.hit = true; keep('spray_' + n.id, 'spray', { at: n, vol: .7 }); }
  };
  /* the shout of the officer: a visible wave, everything in front of him flies back */
  const shout = (n, a, q) => {
    const A = a.A, fx = Math.sin(n.yaw), fz = -Math.cos(n.yaw), y = n.y + 1.5; const dy = clamp((q.y - n.y) / Math.max(1, Math.hypot(q.x - n.x, q.z - n.z)), -.4, .4); F.wave(n.x + fx * .3, y, n.z + fz * .3, fx, dy, fz, A.range); if (BY.audio && BY.audio.voice) BY.audio.voice('angry', { at: n, seed: n.seed, vol: 1 }); F.snd('whoosh_heavy', n.x, y, n.z, 1, .6); F.blow(n.x, y, n.z, fx, dy, fz, A.range, A.cone, 70, .1, n, true); C.noise(n.x, n.y, n.z, 14, 'shout', n);
    const test = (x, yy, z) => { const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz) || 1; return d < A.range && (dx * fx + dz * fz) / d > A.cone && Math.abs(yy - n.y) < 1.6 && C.clear(n.x, y, n.z, x, yy + 1.3, z) ? d : 0; }; const b = L.body, d = test(b.x, b.y, b.z); if (d && L.state !== 'dead') { const k = 1 - d / A.range * .7; BY.cam.shake(.9 * k, .5); const r = C.hurt({ dmg: Math.round(A.dmg * k), dx: (b.x - n.x) / d, dz: (b.z - n.z) / d, force: A.force * k, kind: 'shout', by: n, x: n.x, y, z: n.z }); if (a.target === 'player') a.res.hit = r === 'hit'; }
    for (const m of F.people(n.x, n.y, n.z, A.range).slice()) { if (m === n || m.down || (n.team && m.team === n.team) || m.role !== 'student') continue; const e = test(m.x, m.y, m.z); if (!e) continue; if (m === a.target) { a.res.hit = true; C.damage(m, { dmg: A.dmg, dx: (m.x - n.x) / e, dz: (m.z - n.z) / e, force: A.force * (1 - e / A.range * .6), kind: 'shout', by: n, x: m.x, y: m.y + 1.3, z: m.z }); } else if (m.play && !m.foe) m.play('cower', { dur: 1.6 }); }
  };
  C.tickNpc = function (dt) {
    clockTick(dt); for (let i = acts.length - 1; i >= 0; i--) {
      const a = acts[i]; if (!a) continue; const n = a.n, A = a.A; a.t += dt; if (n.down || n.removed || n.gone || a.broken || (a.target !== 'player' && (a.target.removed || a.target.gone))) { finish(a, a.fired ? null : { interrupted: true }); continue; } const q = where(a.target);
      if (a.t < A.at && n.face && !a.f2 && a.t > A.at * .5) { a.f2 = true; n.face(a.target === 'player' ? L.body : a.target); } if (a.t >= A.at) { if (A.stream) { if (a.t < A.at + A.sec) spray(n, a, q, dt); else if (a.jet) { a.jet.stop(); a.jet = null; } } else if (!a.fired) { a.fired = true; if (A.throw) launch(n, a, q); else if (A.shout) shout(n, a, q); else blow(n, a, q); } }
      if (a.wait > 0) a.wait -= dt; if (a.t >= A.len && !(a.wait > 0)) finish(a);
    }
  };
  C.resetNpc = () => { for (const a of acts.splice(0)) { a.n._cAct = null; a.ok({ hit: false, blocked: false, failed: true }); } clocks.length = 0; wg.p = 1; wg.pump = 0; ex.pin = false; ex.wait = 0; hd.heat = hd.hot = 0; for (const k in ce) delete ce[k]; };
  BY.on('npc_hit', (n, i) => { if (n && n._cAct && !n._cAct.fired && i && i.by !== n && (i.dmg > 3 || i.force > 2)) n._cAct.broken = true; });
  /* plain blows of npc.js go through the same door: block, direction, stumble */
  BY.on('npc_strike', (n, q, i) => { if (!isP(q) || i.blocked) return; i.blocked = true; if (L.state === 'vehicle' || L.state === 'dead') return; const l = Math.hypot(i.dx, i.dz) || 1, r = C.hurt({ dmg: i.dmg, dx: i.dx / l, dz: i.dz / l, force: i.force, kind: i.kind || 'fist', by: n, x: n.x, y: n.y + 1.3, z: n.z }); if (r === 'hit' && i.kind === 'push') F.snd('shove', L.body.x, L.body.y + 1.2, L.body.z, .9); });

  /* ================================================================== where weapons wait to be found. Extinguishers and brooms come back every morning, the rest is found once */
  const PLACES = [[/exting|滅火/i, 'extinguisher', 'day'], [/broom|掃把/i, 'broom', 'day'], [/weapon_?(watergun|balloon|soap|alarm|hairdryer|slipper)/i, null, 'once'], [/(^|_)soap/i, 'soap', 'day']]; let src = [], took = {};
  const kindOf = s => { for (const [re, w, mode] of PLACES) { const m = re.exec(s); if (m) return { w: w || m[1].toLowerCase(), mode }; } return null; };
  /* the thing itself: a movable object of the level (s.dyn) or a piece of the building (s.th, see F.things) */
  const showSrc = (s, on) => { if (s.dyn) { const d = BY.rt.dyn.get(s.dyn); if (d && d.obj) d.obj.visible = on; } if (s.th) { F.setThing(s.th, on); if (s.b) { s.b.out = !on; if (on) F.broken.delete(s.b.id); } } };
  const place = s => { if (s.p) return; showSrc(s, true); s.p = C.pickup(s.w, { id: s.id, x: s.x, y: s.y, z: s.z, gy: s.gy, ry: s.ry, n: s.n, world: s.dyn || s.th, glow: !(s.th && s.w === 'slipper'), onTake() { s.p = null; took[s.id] = C.morning(); showSrc(s, false); if (s.w === 'slipper') C.crime('theft', s.x, s.y, s.z, .3); } }); };
  C.placeSources = function () {
    for (const s of src) if (s.p) { s.p.remove(); s.p = null; } src = []; took = {}; const R = BY.rt, seen = []; if (!R.marks) return; const add = (id, x, y, z, ry, k, dyn) => { if (!C.weapons[k.w] || seen.some(q => q.w === k.w && Math.hypot(q.x - x, q.z - z) < .8 && Math.abs(q.y - y) < 1.2)) return; const s = { id, x, y, z, ry, w: k.w, mode: k.mode, dyn: dyn || null, n: k.w === 'balloon' ? 6 : k.w === 'watergun' ? 100 : undefined, p: null }; seen.push(s); src.push(s); };
    for (const d of R.dyn.values()) { const k = d.e.type !== 'door' && kindOf(d.id); if (k) add(d.id, d.e.x, d.e.y, d.e.z, d.e.ry || 0, k, d.id); } for (const n in R.marks) { const k = kindOf(n), m = R.marks[n]; if (k) add(n, m.x, m.y, m.z, m.ry || 0, k); } for (const s of src) place(s); scan(); addThings(); if (F.bindThings) F.bindThings(); C.placeThings();
  };
  /* table of the loose things (end of this file) -> F.things. ids are made of the place, so a saved game finds them again */
  const addThings = () => { const Q = C.THINGS; if (!Q || !F.addThing || F.things.length) return; const m = v => v / 1000; for (const e of Q.l) F.addThing({ id: e[0] + '@' + e[2] + '_' + e[3] + '_' + e[4], name: e[0], k: e[1], x: m(e[2]), y: m(e[3]), z: m(e[4]), ry: e[5] * Math.PI / 180, b: e.slice(6, 12).map(m), n: e[12], c: Q.c[e[0]], only: e[1] === 'soap' ? /bat_white/ : null }); };
  const FROM = { ext: 'extinguisher', broom: 'broom', soap: 'soap', slip: 'slipper' }, KIND = { paper: 'news' }, CRIMEW = { pot: .7, bottle: .3, bin: .5, box: .2, chair: .3, thing: .3, plant: .5, paper: .3, ext: .6, broom: .2 }, FIRST = { win_guitar: 'guitar_far', win_trophy: 'hit_metal', lob_tin: 'can_drop', umbrella_stand: 'junk_fall', desk_lamp: 'junk_fall', fan_box: 'junk_fall', pillow: 'hit_soft', win_ball: 'ball_bounce', atr_bucket_red: 'plastic', bucket: 'plastic', mop_bucket: 'junk_fall' };
  /* extinguishers, brooms, soap at their real places; chairs, bins, cartons … as breakables. Called again when the renderer had to load the building anew */
  C.placeThings = function () {
    src = src.filter(s => { if (!s.th) return true; if (s.p) { s.p.remove(); s.p = null; } return false; }); for (let i = F.brk.length - 1; i >= 0; i--) if (F.brk[i].th) F.brk.splice(i, 1);
    for (const t of F.things || []) {
      if (!t.ok) continue; const w = FROM[t.k], k = KIND[t.k] || t.k, b = F.BREAK[k] && !(BY.rt.dyn.has(t.id)) ? F.breakable({ id: t.id, x: t.cx, y: t.cy, z: t.cz, hx: t.h[0], hy: t.h[1], hz: t.h[2], ry: t.ry, r: Math.max(t.h[0], t.h[1], t.h[2]) + .04, kind: k, type: t.type, th: t, crime: CRIMEW[t.k], first: FIRST[t.name], own: !!w, out: t.out }) : null;
      if (!w || !C.weapons[w] || src.some(s => !s.th && s.w === w && Math.hypot(s.x - t.cx, s.z - t.cz) < .8 && Math.abs(s.y - t.y) < 1.2)) continue;
      const s = { id: t.id, x: t.cx, y: t.cy - .12, gy: t.y + (t.b[1] < .1 ? t.b[1] : 0), z: t.cz, ry: t.ry, w, mode: 'day', dyn: null, th: t, n: w === 'slipper' ? 2 : w === 'soap' ? 1 : undefined, p: null, b }; src.push(s); if (b) b.onBreak = () => { if (s.p) { s.p.remove(); s.p = null; } took[s.id] = C.morning(); }; if (took[s.id] === undefined) place(s); else showSrc(s, false);
    }
  };
  C.saveSources = () => took; C.loadSources = o => { took = Object.assign({}, o); for (const s of src) if (took[s.id]) { if (s.p) { s.p.remove(); s.p = null; } showSrc(s, false); } else place(s); };
  C.sources = () => src;
  /* morning: brooms and extinguishers are back at their places, the cleaning lady has found your slippers */
  let mt = 0, shoesDue = 0; const far = (x, y, z) => Math.abs(y - L.body.y) > 2.6 || (BY.npc && BY.npc.spotVisible ? !BY.npc.spotVisible(x, y, z, 40) : Math.hypot(x - L.body.x, z - L.body.z) > 12);
  /* whoever borrows one of the public hair dryers (use_bath.js) has it in the hand and no longer on the counter */
  const dryers = () => { for (const t of F.things || []) if (t.k === 'dryer' && t.ok) { if (t.u === undefined) { t.u = null; let d = .5; for (const u of BY.rt.usesOf('hairdryer')) { const l = Math.hypot(u.x - t.cx, u.y - t.cy, u.z - t.cz); if (l < d) { d = l; t.u = u; } } } if (t.u) F.setThing(t, !t.u.gone); } }; BY.on('use', () => { mt = Math.min(mt, .2); });
  C.tickSources = function (dt) {
    if ((mt -= dt) > 0) return; mt = 1.5; dryers(); const now = C.now(); for (const s of src) if (!s.p && s.mode === 'day' && took[s.id] !== undefined && took[s.id] <= now && far(s.x, s.y + .5, s.z) && !(s.th && F.people(s.x, s.y - .4, s.z, .6).length)) { delete took[s.id]; place(s); /* and the one that was left lying about is tidied away */ const b = F.bodies.find(q => q.pick && q.pick.name === s.w && s.w !== 'slipper' && q.sleep && far(q.x, q.y + .3, q.z)); if (b && s.th) F.kill(b); }
    if (C.inv.slipper >= 2) shoesDue = 0; else if (!shoesDue) shoesDue = C.morning(); else if (now >= shoesDue && G.state === 'play' && !L.locked) { shoesDue = 0; for (const b of F.bodies.slice()) if (b.pick && b.pick.name === 'slipper') F.kill(b); C.give('slipper', 2, { quiet: true }); C.snd('slipper_land', .8, 1.2); hud('note', { title: '秀琴阿姨', text: '你的拖鞋我掃地掃到了，放回你腳邊喔。', icon: '秀琴阿姨', sec: 6 }); }
  };

  /* ================================================================== what can be broken: movable objects of the level by their ids, boards and bins by their interactables */
  const box = d => { const o = d.obj; if (!o) return null; o.updateMatrixWorld(true); const b = new T.Box3(), v = BY.gfx.dynBox ? BY.gfx.dynBox(d.id) : null; if (v) b.set(new T.Vector3(v[0], v[1], v[2]), new T.Vector3(v[3], v[4], v[5])).applyMatrix4(o.matrixWorld); else b.setFromObject(o); return b.isEmpty() ? null : b; };
  const THINGS = [[/pot|vase|flower|plant/i, 'pot'], [/bottle|can_|cup|drink|bento/i, 'bottle'], [/bin|trash|waste/i, 'bin'], [/sign|cone|stand|notice/i, 'sign'], [/paper|news|poster|leaflet|flyer/i, 'paper']];
  const scan = function () {
    F.brk.length = 0; for (const d of BY.rt.dyn.values()) { if (d.e.type === 'door' || d.e.type === 'veh' || /exting|broom/i.test(d.id)) continue; const k = THINGS.find(t => t[0].test(d.e.breaks || d.id)); if (!k) continue; const b = box(d); if (!b) continue; const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()).multiplyScalar(.5); if (Math.max(s.x, s.y, s.z) > .8) continue; const n = 'b_' + d.id; if (k[1] !== 'pot' && k[1] !== 'paper') F.type(n, { h: [Math.max(.012, s.x), Math.max(.012, s.y), Math.max(.012, s.z)], m: clamp(s.x * s.y * s.z * 8 * 140, .05, 4), e: .25, mu: .5, snd: k[1] === 'bin' ? 'hit_plastic' : k[1] === 'bottle' ? 'bottle_drop' : 'hit_metal' }); F.breakable({ id: d.id, x: c.x, y: c.y, z: c.z, r: Math.max(s.x, s.y, s.z) + .05, kind: k[1], type: n, dyn: d.id }); }
    for (const it of BY.rt.uses) { if (it.type === 'board' && !it.solid) F.breakable({ id: 'u_' + it.id, x: it.x, y: it.y, z: it.z, r: .85, kind: /glass|玻璃|掛號/.test(it.id + (it.label || '')) ? 'glass' : 'paper', nx: Math.sin(it.ry || 0), nz: Math.cos(it.ry || 0), crime: .4 }); } for (const [n, m] of BY.rt.marksLike(/glass_?board|parcel_?board/i)) F.breakable({ id: n, x: m.x, y: m.y + (m.y % 3.2 < .3 ? 1 : 0), z: m.z, r: .75, kind: 'glass', nx: Math.sin(m.ry || 0), nz: Math.cos(m.ry || 0), crime: 1 });
  };
  C.scan = scan;

  /* ================================================================== stand-in hands: used only while js/game/hands.js is missing. Same interface */
  const PI = Math.PI, V = (a, i, d) => a && a[i] !== undefined ? a[i] : d || 0;
  /* I = the thing in front of the camera, R / L = grips of the hands in the space of the thing: x y z rx ry rz curl ; A aiming, B blocking, C charging (added), W close to a wall */
  const HOLD = {
    fist: { R: [.155, -.165, -.4, .35, .2, -.5, 1], L: [-.15, -.17, -.44, .35, -.2, .5, 1], B: { R: [.085, -.075, -.34, 1.15, .1, .1, 1], L: [-.085, -.07, -.36, 1.15, -.1, -.1, 1] } },
    slipper: { I: [.16, -.12, -.43, .72, .22, -.12], R: [0, .026, .15, 0, 0, 0, .55], A: [.2, -.03, -.46, 1.35, .3, -.4], C: [.03, .07, .12, .5, 0, 0] },
    broom: { I: [.0, -.17, -.72, .34, .5, .1], R: [.05, .034, .5, 0, 1.35, 0, .92], L: [-.05, -.034, .06, 0, -1.35, PI, .92], B: [0, -.09, -.5, .1, 1.45, .1], C: [.05, .22, .2, 1.3, -.4, 0], W: [.07, -.05, -.5, 1.25, .2, -.12] },
    watergun: { I: [.15, -.165, -.47, .03, .09, 0], R: [.03, -.075, .185, .3, 0, -PI / 2, .8], L: [0, -.078, -.095, 0, .15, PI, .75], A: [.015, -.115, -.4, 0, 0, 0] },
    balloon: { I: [.17, -.09, -.42, 0, 0, 0], R: [0, -.068, .062, .1, 0, PI, .4], A: [.22, .0, -.36, .3, 0, 0], C: [.03, .05, .12, .4, 0, 0] },
    extinguisher: { M: 'extinguisher_fp', I: [.2, -.25, -.5, .06, 0, -.04], R: [.038, .236, .056, -.1, 1.22, 0, .85], L: [-.285, .079, -.123, 0, -1.35, PI, .92] },
    hairdryer: { I: [.14, -.1, -.42, .03, .1, 0], R: [.03, -.04, .12, .28, 0, -PI / 2, .85], A: [.05, -.14, -.36, .6, 2.6, 0] },
    soap: { I: [.16, -.1, -.4, .25, .35, 0], R: [0, -.035, .06, 0, -.2, PI, .4], A: [.2, -.04, -.34, .2, .3, 0], C: [.02, 0, .1, 0, 0, 0] },
    alarm: { I: [.15, -.08, -.42, .12, -.18, 0], R: [0, -.085, .055, .1, 0, PI, .4], A: [.22, .0, -.36, .1, -.2, 0], C: [.03, .05, .12, .3, 0, 0] },
    big: { big: true, I: [0, -.2, -.56, .06, 0, 0], R: [.175, -.05, .05, .2, .25, -1.45, .25], L: [-.175, -.05, .05, .2, -.25, 1.45, .25] },
    small: { I: [.14, -.12, -.4, .1, .15, 0], R: [.045, -.03, .08, .2, .25, -1.3, .75] }
  };
  for (const k of ['2', '3']) HOLD['balloon' + k] = HOLD.balloon;
  /* the empty hands at everyday work: absolute positions. x y z rx ry rz curl ; pt = the forefinger stays straight */
  const D0 = [.24, -.62, -.2, .4, 0, 0, .4], DL = [-.24, -.62, -.2, .4, 0, 0, .4], FREE = {
    press: { t: [.24, .3], pt: 1, r: [[0, ...D0], [.6, .13, -.2, -.36, .3, .12, -.25, .85], [1, .055, -.075, -.52, .12, .08, -.2, .85], [1.25, .07, -.1, -.46, .16, .08, -.2, .85], [2, ...D0]] },
    coin: { t: [.3, .34], r: [[0, ...D0], [.55, .15, -.2, -.34, .1, .3, -1.1, .72], [.85, .075, -.09, -.5, 0, .22, -1.15, .74], [1, .06, -.08, -.55, 0, .2, -1.15, .7], [1.3, .1, -.13, -.44, .1, .25, -1, .3], [2, ...D0]] },
    reach: { t: [.28, .36], r: [[0, ...D0], [.7, .09, -.15, -.5, .15, .1, -.2, .12], [1, .06, -.13, -.62, .05, .08, -.25, .3], [1.25, .06, -.14, -.6, .1, .08, -.25, .85], [1.6, .13, -.24, -.4, .3, .1, -.2, .85], [2, ...D0]] },
    wash: { t: [.5, .7], r: [[0, ...D0], [.35, .055, -.2, -.42, .5, .5, -.9, .3], [.55, .035, -.17, -.45, .5, .6, -1.1, .4], [.8, .06, -.2, -.4, .5, .5, -.9, .3], [1, .035, -.17, -.45, .5, .6, -1.1, .4], [1.25, .06, -.2, -.4, .5, .5, -.9, .3], [1.5, .035, -.17, -.45, .5, .6, -1.1, .4], [2, ...D0]], l: [[0, ...DL], [.35, -.035, -.17, -.45, .5, -.6, 1.1, .4], [.55, -.06, -.2, -.4, .5, -.5, .9, .3], [.8, -.035, -.17, -.45, .5, -.6, 1.1, .4], [1, -.06, -.2, -.4, .5, -.5, .9, .3], [1.25, -.035, -.17, -.45, .5, -.6, 1.1, .4], [1.5, -.06, -.2, -.4, .5, -.5, .9, .3], [2, ...DL]] },
    swipe: { t: [.3, .3], r: [[0, ...D0], [.55, .16, -.05, -.42, .1, .15, -1.2, .7], [.8, .1, -.03, -.5, 0, .1, -1.3, .75], [1.15, .08, -.16, -.5, -.1, .1, -1.3, .75], [2, ...D0]] },
    throw: { t: [.12, .3], r: [[0, .26, -.02, -.24, .9, 0, -.2, .8], [1, .06, .02, -.56, -.2, .1, -.1, .1], [1.4, 0, -.14, -.5, -.6, .1, 0, .15], [2, ...D0]] }
  };
  FREE.grab = FREE.pickup = FREE.reach; FREE.pour = FREE.refill = FREE.press; FREE.knock = FREE.press;
  /* [k, x y z rx ry rz]: k 0 start, 1 the hit, 2 the end. tracks: i thing, r / l hands (fists) */
  const MOVES = {
    punch_l: { l: [[0], [.6, -.02, -.01, .06, 0, .1, .2], [1, .135, .115, -.34, -.3, .12, -.9], [1.25, .12, .1, -.28, -.25, .1, -.7], [2]], r: [[0], [1, .02, 0, .05], [2]] }, punch_r: { r: [[0], [.6, .02, -.01, .07, 0, -.1, -.2], [1, -.14, .11, -.38, -.3, -.12, .9], [1.25, -.12, .1, -.3, -.25, -.1, .7], [2]], l: [[0], [1, -.02, 0, .05], [2]] },
    punch_big: { r: [[0], [.65, .12, -.03, .12, .2, -.5, -.6], [1, -.2, .13, -.34, -.2, 1.05, .7], [1.3, -.3, .09, -.2, -.2, 1.3, .6], [2]], l: [[0], [1, -.03, -.03, .08], [2]] }, push: { r: [[0], [.6, 0, 0, .08, .9, 0, .4], [1, -.05, .09, -.3, 1.1, 0, .5], [1.3, -.05, .09, -.28, 1.1, 0, .5], [2]], l: [[0], [.6, 0, 0, .08, .9, 0, -.4], [1, .05, .09, -.3, 1.1, 0, -.5], [1.3, .05, .09, -.28, 1.1, 0, -.5], [2]] },
    slap: { i: [[0], [.65, .16, .04, .08, .1, -.7, -.5], [1, -.12, .07, -.12, -.35, .7, .5], [1.3, -.26, .03, -.04, -.3, 1.2, .6], [2]] }, slap_back: { i: [[0], [.6, -.24, .03, .05, 0, .9, .4], [1, -.02, .08, -.12, -.3, -.3, -.4], [1.3, .13, .04, -.03, -.2, -.8, -.5], [2]] }, smash: { i: [[0], [.7, .04, .2, .1, 1, 0, -.2], [1, -.09, .02, -.17, -.95, .1, .1], [1.25, -.1, -.1, -.13, -1.25, .1, .1], [2]] },
    swing: { i: [[0], [.65, .32, .06, .12, 0, -1.6, -.2], [.95, .16, .06, -.08, -.1, -.8, -.1], [1.2, -.3, .04, -.05, -.15, .9, .2], [1.45, -.38, .0, .06, -.1, 1.3, .2], [2]] }, swing_back: { i: [[0], [.65, -.36, .05, .08, 0, 1.2, .2], [.95, -.2, .06, -.08, -.1, .5, .1], [1.2, .26, .05, -.05, -.15, -1.1, -.2], [1.45, .34, .0, .06, -.1, -1.5, -.2], [2]] },
    overhead: { i: [[0], [.6, .05, .24, .2, 1.25, -.45, 0], [1, .03, -.1, -.36, -.6, -.42, 0], [1.3, .03, -.17, -.32, -.86, -.42, 0], [2]] }, sweep: { i: [[0], [.6, -.35, -.12, .05, -.7, 1.1, 0], [.95, -.2, -.16, -.1, -.85, .6, 0], [1.25, .28, -.16, -.1, -.85, -1, 0], [2]] }, bash: { i: [[0], [.6, .1, .1, .2, .3, -.3, -.2], [1, -.06, .15, -.26, .2, .25, .3], [1.3, -.08, .12, -.2, .1, .3, .3], [2]] },
    throw: { i: [[0, 0, .04, .1, .3], [1, -.05, .1, -.35, -.8], [1.5, -.05, -.1, -.2, -1.2], [2]] }, pump: { l: [[0], [.6, 0, 0, .06], [2]], i: [[0], [1, 0, -.01, .02, .05], [2]] }, pull_pin: { l: [[0], [1, .05, .05, .1, 0, 0, .8], [2]], i: [[0], [1, 0, .03, 0, .1, 0, .15], [2]] }, equip: { i: [[0, 0, -.12, .05, .7, 0, .3], [2]] }, pickup: { i: [[0], [1, 0, -.16, 0, -.4], [2]], r: [[0], [1, 0, -.12, 0], [2]] }, refill: { i: [[0], [1, -.08, .06, -.12, -.25, .2, 0], [2]] },
    block_hit: { r: [[0, 0, .01, .07, .2], [2]], l: [[0, 0, .01, .07, .2], [2]], i: [[0, 0, .01, .08, .15], [2]] }, parry: { r: [[0, -.05, .05, -.12, -.2, 0, .5], [2]], l: [[0, .05, .05, -.12, -.2, 0, -.5], [2]], i: [[0, 0, .05, -.14, -.1, .2, .3], [2]] }, eat: { i: [[0], [.8, -.1, .06, .17, .55, .25, .1], [1.1, -.1, .075, .19, .7, .25, .1], [1.35, -.1, .06, .17, .55, .25, .1], [2]] }, drink: { i: [[0], [.6, -.1, .05, .15, .5, .2, 0], [1, -.115, .07, .2, 1.15, .2, 0], [1.5, -.115, .075, .2, 1.3, .2, 0], [2]] }, pour: { i: [[0], [.6, -.05, .06, -.06, -.1, .1, .5], [1, -.07, .07, -.08, -.15, .1, 1], [1.6, -.07, .07, -.08, -.15, .1, 1.1], [2]] }, press: { l: [[0], [2]] }, swipe: { i: [[0], [.5, -.05, .06, -.08, 0, -.1, -.2], [.8, -.07, .07, -.14, 0, -.1, -.3], [1.2, -.07, -.03, -.14, .1, -.1, -.3], [2]] }, reach: { i: [[0], [1, -.05, .04, -.16, -.1], [2]] },
    hurt: { r: [[0, .04, -.05, .06, 0, 0, -.3], [2]], l: [[0, -.04, -.05, .06, 0, 0, .3], [2]], i: [[0, .04, -.07, .06, -.2, 0, -.25], [2]] }
  };
  /* what these arms and this leg wear: sleeves (null = bare), trousers, long or short. BY.player.outfit is one of BY.outfits */
  const WEAR = { uniform: ['#d6dde6', '#2b303a', 1], hoodie: ['#3a4656', '#3d5272', 1], pe: [null, '#24413a', 1], pajamas: [null, '#8fb0dc', 0], hawaii: [null, '#cbbd93', 0], captain: ['#d6dde6', '#2b303a', 1] }, wear = () => WEAR[BY.player.outfit] || WEAR.uniform;
  /* skin over oval cross-sections: z, half width, bottom, top. The bare foot: low at the toes, so that the strap of the slipper goes over it */
  const loft = (K, S) => { const p = [], ix = [], n = 16, e = v => Math.sign(v) * Math.pow(Math.abs(v), .8); for (const [z, w, b, t] of S) for (let u = 0; u < n; u++) { const a = u / n * 2 * PI; p.push(e(Math.cos(a)) * w, (b + t) / 2 + e(Math.sin(a)) * (t - b) / 2, z); } for (let i = 0; i < S.length - 1; i++) for (let u = 0; u < n; u++) { const a = i * n + u, b = i * n + (u + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return K.add(g, '#ffffff'); };
  const FOOT = [[-.112, .004, .002, .012], [-.108, .03, -.003, .017], [-.09, .039, -.004, .021], [-.055, .0405, -.004, .03], [-.015, .037, -.004, .043], [.02, .034, -.004, .058], [.05, .0325, -.004, .078], [.075, .032, -.003, .082], [.094, .027, -.001, .06], [.104, .016, .006, .04], [.106, .002, .018, .024]];
  /* the right leg, seen only while kicking: foot with or without its slipper, shin, knee, thigh. The sole goes first, the toes point up */
  C.makeLeg = function () {
    const root = new T.Group(), skin = BY.gfx.dynMaterial({ color: '#dfae88', rough: .6, spec: .035 }), cloth = BY.gfx.dynMaterial({ color: '#2b303a', rough: .92, spec: .02, two: true }), foot = new T.Group(), shin = new T.Group(), thigh = new T.Group(), hip = new T.Vector3(), lathe = (l, m) => { const g = new T.LatheGeometry(l.map(p => new T.Vector2(p[0], p[1])), 20); g.rotateX(PI / 2); return new T.Mesh(g, m); }, K = new F.Kit(); loft(K, FOOT); [[-.03, .0165, .1], [-.0075, .0125, .108], [.0105, .0115, .102], [.026, .0105, .094], [.0385, .0095, .084]].forEach(t => K.ball(t[1], '#ffffff', { x: t[0], y: .004, z: -t[2], sz: 1.35 }, 10)); foot.add(new T.Mesh(K.geo(), skin)); const sl = F.model('slipper'); sl.scale.set(1.04, 1.35, 1); foot.add(sl);
    shin.add(lathe([[.034, -.012], [.036, .03], [.05, .14], [.058, .22], [.054, .32], [.05, .38], [.055, .43], [.05, .475], [.03, .5], [0, .507]], skin)); const long = [lathe([[.046, .066], [.0635, .06], [.0665, .068], [.069, .2], [.073, .36], [.078, .44], [.07, .495], [.045, .52], [0, .53]], cloth), lathe([[.078, -.03], [.084, .05], [.094, .25], [.1, .5]], cloth)], short = [lathe([[.05, -.03], [.06, .04], [.07, .16]], skin), lathe([[.07, .094], [.083, .088], [.086, .1], [.094, .3], [.1, .5]], cloth)]; shin.add(long[0]); thigh.add(long[1], short[0], short[1]); root.add(foot, shin, thigh); root.visible = false;
    /* foot x y z pitch, knee x y z   at   rest, drawn up, hit, back */
    const KEY = [[.15, -1.15, -.15, -.2, .15, -.72, -.28], [.135, -.91, -.34, .25, .14, -.43, -.41], [.045, -.15, -.95, 1.42, .14, -.36, -.47], [.12, -.8, -.46, .55, .135, -.4, -.43], [.15, -1.15, -.15, -.2, .15, -.72, -.28]]; let t = 9, at = [.09, .16, .34, .52]; const knee = new T.Vector3(), v = [0, 0, 0, 0, 0, 0, 0];
    return { root, play(s, shoe) { t = 0; sl.visible = !!shoe; const c = wear(); cloth.color.set(c[1]); long.forEach(m => { m.visible = !!c[2]; }); short.forEach(m => { m.visible = !c[2]; }); const w = s ? s.wind : .13, a = s ? s.act : .09, r = s ? s.rec : .3; at = [w * .62, w + .015, w + a + r * .4, w + a + r * .9]; root.visible = true; }, update(dt) { if (!root.visible) return; t += dt; let i = 0; while (i < 4 && t > at[i]) i++; if (i > 3) { root.visible = false; return; } const t0 = i ? at[i - 1] : 0, k0 = sat((t - t0) / (at[i] - t0)), k = i === 1 ? k0 * k0 : k0 * k0 * (3 - 2 * k0); for (let j = 0; j < 7; j++) v[j] = lerp(KEY[i][j], KEY[i + 1][j], i === 2 ? sat(k * 1.7 - .7) : k); foot.position.set(v[0], v[1], v[2]); foot.rotation.set(v[3], -.05, 0, 'YXZ'); knee.set(v[4], v[5], v[6]); shin.position.set(v[0], v[1] + .07 * Math.cos(v[3]) - .045 * Math.sin(v[3]), v[2] + .045 * Math.cos(v[3]) + .07 * Math.sin(v[3])); knee.sub(shin.position).setLength(.455).add(shin.position); thigh.position.copy(knee); shin.lookAt(root.localToWorld(knee)); thigh.lookAt(root.localToWorld(hip.set(.12, -.92, .14))); } };
  };
  MOVES.grab = MOVES.coin = MOVES.reach;
  /* how a thing is held. I = middle of the thing in front of the camera, R / L = grips in its space (x y z rx ry rz curl).
     HELD: things whose handle is somewhere else, or whose front has to point away (ry turns the thing first; own = model from this game instead of a flat picture) */
  const boxOf = o => { const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()); return { s, c }; };
  const HELD = {
    suitcase: { I: [.17, -.645, -.4, .03, -.16, -.02], R: [.05, .503, .018, -.12, .14, 0, .95] },
    megaphone: { ry: PI, I: [.17, -.1, -.5, .1, .15, 0], R: [.03, -.065, .179, .2, 0, -PI / 2, .85] },
    trophy: { I: [.13, -.09, -.46, .1, 0, -.12], R: [.028, -.07, .05, .1, .35, -1.4, .92] },
    umbrella: { I: [.17, .24, -.44, .05, 0, -.05], R: [.024, -.415, .05, .1, .35, -1.4, .95] },
    card: { I: [.115, -.105, -.36, -.16, -.22, .05], R: [.062, -.034, .046, .15, .38, -1.35, .5] },
    parcel: { own: 'box' }, carton: { own: 'box' }
  };
  /* items3d.js knows how its things are held: c = the point in the hand, d = direction of a bar on the thumb side (r its radius, s its slant) or f = where the fingers point, p = where the palm looks; I / A / B = place of c in front of the camera.
     My hand: -z along the fingers, y out of its back, the thumb on the inner side */
  const X1 = new T.Vector3(), Y1 = new T.Vector3(), Z1 = new T.Vector3(), X2 = new T.Vector3(), E1 = new T.Euler(), M1 = new T.Matrix4();
  const grip3 = (g, s) => {
    Y1.set(g.p[0], g.p[1], g.p[2]).normalize().negate(); if (g.d) { X1.set(g.d[0], g.d[1], g.d[2]).multiplyScalar(-s); X1.addScaledVector(Y1, -X1.dot(Y1)).normalize(); Z1.crossVectors(X1, Y1); } else { Z1.set(-g.f[0], -g.f[1], -g.f[2]); Z1.addScaledVector(Y1, -Z1.dot(Y1)).normalize(); X1.crossVectors(Y1, Z1); }
    if (g.s) { const c = Math.cos(g.s * D), n = Math.sin(g.s * D) * s; X2.copy(X1); X1.multiplyScalar(c).addScaledVector(Z1, -n); Z1.multiplyScalar(c).addScaledVector(X2, n); }
    const x = g.o ? s * g.o[0] / 1000 : 0, y = g.o ? g.o[1] / 1000 - .003 : -.0165 - (g.r || .012), z = g.o ? -g.o[2] / 1000 : -.074; E1.setFromRotationMatrix(M1.makeBasis(X1, Y1, Z1), 'YXZ');
    return [g.c[0] - X1.x * x - Y1.x * y - Z1.x * z, g.c[1] - X1.y * x - Y1.y * y - Z1.y * z, g.c[2] - X1.z * x - Y1.z * y - Z1.z * z, E1.x, E1.y, E1.z, g.d ? clamp(1.12 - g.r * 19, .36, .95) : g.pinch ? .6 : .24];
  };
  const place3 = (q, c) => { E1.set(q.rot[0] * D, q.rot[1] * D, q.rot[2] * D, 'YXZ'); X1.set(c[0], c[1], c[2]).applyEuler(E1); return [q.at[0] - X1.x, q.at[1] - X1.y, q.at[2] - X1.z, E1.x, E1.y, E1.z]; };
  const hold3 = (h, s) => { const c = h.R.c, k = { amp: clamp(.085 / Math.max(s.x, .085), .38, 1), big: !!h.two, I: place3(h.two ? h.I : { at: [h.I.at[0], Math.max(h.I.at[1], h.I.at[2] * .466 + .028), h.I.at[2]], rot: h.I.rot }, c), R: grip3(h.R, 1) }; /* the hand stays inside the picture */ if (h.two && h.L) k.L = grip3(h.L, -1); if (h.A) k.A = place3(h.A, c); if (h.B) k.B = place3(h.B, c); return k; };
  /* everything else by its size: small things in the right hand, big ones between both hands. The hands of a big thing lie near its upper edge: the thing fills the lower part of the picture and both hands stay in it */
  const holdOf = (n, s, two, c) => {
    const amp = clamp(.085 / Math.max(s.x, .085), .38, 1), k = HELD[n]; if (k && k.I && !(n === 'card' && s.y < .04)) return Object.assign({ amp }, k);
    /* rackets, sticks, poles: in one hand at the end where the origin of the model is (or at the lower or nearer one), the rest points forwards and up, its flat side too. c = middle of the model */
    const up = s.y > s.z, len = up ? s.y : s.z, w = up ? s.z : s.y; if (!two && len > .34 && Math.max(s.x, w) < .3 && Math.min(s.x, w) < .12 && len > Math.max(s.x, w) * 2.4) { const g = [0, 0, len / 2 - .075]; return { amp: .5, lay: [up ? (-c.y > len * .15 ? PI / 2 : -PI / 2) : 0, !up && -c.z < -len * .15 ? PI : 0, s.x < w * .5 ? PI / 2 : 0], I: place3({ at: [.17, -.155, -.36], rot: [30, 17, 0] }, g), R: grip3({ c: g, d: [0, 0, -1], p: [-.5, .86, 0], r: .012 }, 1) }; }
    if (Math.max(s.x, s.z) > .25 || s.y > .36 || two || /parcel|basket|box|carton|tray|laundry/.test(n)) { const d = Math.min(.3, s.z / 2), w = Math.min(.31, s.x / 2 + .006), y = s.y / 2 - Math.min(.065, s.y * .42); return { big: true, amp, I: [0, -.108 - s.y / 2, -.42 - d, .05, 0, 0], R: [w, y, .035, .2, .25, -1.45, .22], L: [-w, y, .035, .2, -.25, 1.45, .22] }; }
    if (s.y > s.x * .8 && s.y > .06 || /cup|bottle|can|noodle|tea|coffee|milk|water|juice|soda/.test(n)) return { amp, I: [.13, -.15, -.41, .06, -.1, 0], R: [s.x / 2 + .012, -.012, .058, .15, .38, -1.35, .62 - Math.min(.3, s.x * 2.2)] };
    return { amp, I: [.12, -.13 - s.y * .5, -.4, .5, .15, 0], R: [.012, -s.y / 2 - .018, .07 + Math.max(0, s.z / 2 - .05) * .5, .05, -.1, PI, .22] };
  };
  const at = (tr, k, o) => { let i = 0; while (i < tr.length - 2 && tr[i + 1][0] <= k) i++; const a = tr[i], b = tr[i + 1] || a, q = b === a ? 0 : sat((k - a[0]) / (b[0] - a[0])), e = q * q * (3 - 2 * q); for (let j = 0; j < o.length; j++) o[j] = lerp(V(a, j + 1), V(b, j + 1), e); return o; };
  /* running: the fists go up and down alternately in front of the chest. x y z rx ry rz curl of the right one, and how much the step adds */
  const RUN = [.15, -.18, -.38, .45, .15, -1.15, .95], RUNP = [-.03, .062, -.1, .3, 0, 0], LEFT = /^(press|coin|reach|grab|knock|pickup)$/, ease = q => { q = sat(q); return q * q * (3 - 2 * q); };
  C.makeHands = function () {
    const root = new T.Group(), skin = BY.gfx.dynMaterial({ color: '#dfae88', rough: .58, spec: .035 }), cloth = BY.gfx.dynMaterial({ color: '#31496b', rough: .95, spec: .02 }), seg = (r, l) => { const g = new T.CapsuleGeometry(r, l, 5, 12); g.rotateX(PI / 2); g.translate(0, 0, -l / 2); return new T.Mesh(g, skin); };
    const palm = new F.Kit().box(.079, .03, .094, .0145, '#ffffff', { z: -.046 }).geo(), armG = new T.CylinderGeometry(.026, .036, .16, 16); armG.rotateX(-PI / 2); armG.translate(0, 0, .07); const slG = new T.LatheGeometry([[.031, 0], [.036, .002], [.038, .012], [.036, .03], [.042, .08], [.05, .3], [.052, .42]].map(p => new T.Vector2(p[0], p[1])), 20); slG.rotateX(PI / 2); const faG = new T.LatheGeometry([[.0318, .036], [.036, .08], [.0405, .15], [.043, .24], [.0435, .34], [.042, .42]].map(p => new T.Vector2(p[0], p[1])), 20); faG.rotateX(PI / 2);
    const make = s => { const g = new T.Group(), arm = new T.Group(), f = []; g.add(new T.Mesh(palm, skin)); [[.038, .0095], [.042, .0098], [.039, .0094], [.031, .0083]].forEach(([l, r], i) => { const a = new T.Group(), b = new T.Group(), c = new T.Group(); a.position.set(s * (-.0285 + i * .019), .001, -.087); b.position.z = -l; c.position.z = -.025; a.add(seg(r, l), b); b.add(seg(r * .95, .025), c); c.add(seg(r * .88, .016)); g.add(a); f.push([a, b, c]); }); const t = new T.Group(), t2 = new T.Group(); t.position.set(-s * .031, -.008, -.022); t2.position.z = -.036; t.add(seg(.0125, .036), t2); t2.add(seg(.0108, .024)); g.add(t); arm.add(new T.Mesh(armG, skin)); const sl = new T.Mesh(slG, cloth); sl.position.z = .062; arm.add(sl); root.add(g, arm); return { s, g, arm, f, t, t2, sl, cur: null, cv: undefined }; };
    const R = make(1), Lh = make(-1), hold = new T.Group(); root.add(hold); let item = null, model = null, H = null, anim = null, an = 0, wind = .1, rest = .25, amp = 1, run = 0; const Ic = [0, -.6, -.3, 0, 0, 0], tmp = [0, 0, 0, 0, 0, 0], ra = [0, 0, 0, 0, 0, 0], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1), g2 = new T.Matrix4(), el = new T.Vector3();
    const put = (a, h) => { p.set(a[0], a[1], a[2]); q.setFromEuler(e.set(a[3], a[4], a[5], 'YXZ')); return h.compose(p, q, one); }; const DN = { '1': [.24, -.62, -.2, .4, 0, 0, .4], '-1': [-.24, -.62, -.2, .4, 0, 0, .4] };
    const finger = (h, c, k) => { h.curl = damp(h.curl === undefined ? c : h.curl, c, 18, k); const u = h.curl; h.f.forEach((f, i) => { const v = u * (1 + (i - 1.5) * .05) * (h.pt && i === 0 ? .12 : 1); f[0].rotation.x = -v * 1.45 + .06; f[1].rotation.x = -v * 1.7; f[2].rotation.x = -v * 1.1; f[0].rotation.y = h.s * (1 - u) * (1.5 - i) * .07; }); h.t.rotation.set(-.25 - u * .35, h.s * lerp(.85, -.1, u), 0); h.t2.rotation.set(-u * .3, h.s * lerp(-.2, -.75, u), 0); };
    const arm = h => { const s = h.s; h.arm.position.copy(h.g.position); el.set(s * .3 + (h.g.position.x - s * .15) * .35, -.5 + (h.g.position.y + .16) * .35, .02 + (h.g.position.z + .4) * .3); h.arm.lookAt(el); h.arm.visible = h.g.position.y > -.55; h.g.visible = h.arm.visible; };
    /* free: want is a place in front of the camera, reached with some inertia; otherwise a grip in the space of the thing, exactly */
    const hand = (h, want, tr, k, dt, free) => { if (!h.cur || h.fr !== free) { h.cur = (h.cur ? h.cur.slice(0, 6) : DN[h.s].slice(0, 6)); if (free && h.fr === false) { e.setFromQuaternion(h.g.quaternion, 'YXZ'); h.cur = [h.g.position.x, h.g.position.y, h.g.position.z, e.x, e.y, e.z]; } h.fr = free; } const c = h.cur, w = want || DN[h.s]; for (let i = 0; i < 6; i++) c[i] = free ? damp(c[i], w[i], 15, dt) : w[i]; for (let i = 0; i < 6; i++) tmp[i] = 0; if (tr) at(tr, k, tmp); if (free) { h.g.position.set(c[0] + tmp[0], c[1] + tmp[1], c[2] + tmp[2]); h.g.rotation.set(c[3] + tmp[3], c[4] + tmp[4], c[5] + tmp[5], 'YXZ'); } else { for (let i = 0; i < 6; i++) tmp[i] += c[i]; put(tmp, g2); m.multiplyMatrices(hold.matrix, g2).decompose(h.g.position, h.g.quaternion, p); } finger(h, h.cv !== undefined ? h.cv : V(w, 6, .5), dt); };
    const free7 = [0, 0, 0, 0, 0, 0, 0], w7 = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]]; let fr = null, lf = null, la = 0, worn = null; const dress = () => { if (worn === (BY.player.outfit || 'uniform')) return; worn = BY.player.outfit || 'uniform'; const c = wear()[0]; if (c) cloth.color.set(c); for (const h of [R, Lh]) { h.sl.geometry = c ? slG : faG; h.sl.material = c ? cloth : skin; } };
    /* pose of a hand between base (null = hanging down) and running */
    const jog = (h, base, sn) => { if (run < .01) return base; const o = w7[h.s > 0 ? 0 : 1], b = base || DN[h.s], u = sn * h.s; for (let i = 0; i < 6; i++) o[i] = lerp(b[i], (RUN[i] + RUNP[i] * u) * (i === 0 || i > 3 ? h.s : 1), run); o[6] = lerp(V(b, 6, .5), RUN[6], run); return o; };
    /* the left hand leaves what it holds, does its everyday work and comes back */
    const lp = new T.Vector3(), lq = new T.Quaternion(); let lk = 0; const left0 = dt => { if (!lf) return; la += dt; const w = lf.t[0], u = la < w ? la / w : 1 + (la - w) / lf.t[1]; if (u >= 2) { lf = null; lk = 0; Lh.pt = false; Lh.cv = undefined; return; } lk = u < .55 ? ease(u / .55) : u > 1.3 ? 1 - ease((u - 1.3) / .7) : 1; at(lf.r, clamp(u, .56, 1.3), free7); Lh.pt = !!lf.pt && lk > .4; Lh.cv = lk > .4 ? free7[6] : undefined; }, left1 = () => { if (!lf) return; lp.set(-free7[0], free7[1], free7[2]); lq.setFromEuler(e.set(free7[3], -free7[4], -free7[5], 'YXZ')); Lh.g.position.lerp(lp, lk); Lh.g.quaternion.slerp(lq, lk); };
    return {
      root, stand: true, ownSprint: true, muzzle: null, get ownWall() { return !!(H && H.W); },
      setItem(n, o2) {
        if (model) { hold.remove(model); model = null; } item = n; H = n ? HOLD[n] || HOLD[/parcel|basket|box|carton|tray|pot|bucket|laundry|bag/.test(n) ? 'big' : 'small'] : null; anim = fr = lf = null; lk = 0; R.pt = Lh.pt = false; R.cv = Lh.cv = undefined; if (!n || n === 'fist') return; const k = HELD[n] || {}, has3 = BY.items3d && BY.items3d.create && (!BY.items3d.has || BY.items3d.has(n)); let o = null; try { o = o2 && o2.make ? o2.make() : HOLD[n] ? null : has3 && BY.items3d.create(n) || k.own && F.model(k.own) || BY.items && BY.items.mesh && BY.items.get && BY.items.get(n) && BY.items.mesh(n) || null; } catch (x) { G.report('held thing ' + n, x); }
        const h3 = o && !(o2 && o2.make) && has3 && BY.items3d.hold ? BY.items3d.hold(n) : null; if (h3 && h3.R && h3.I) { const g = new T.Group(); H = hold3(h3, boxOf(o).s); g.add(o); o = g; }
        else {
          /* nobody has a model of it: the nearest thing we know */
          if (!o && !HOLD[n]) o = F.model(n) || F.model(HOLD.big === H ? 'box' : /can|drink|tea|cola/.test(n) ? 'can' : /cup|coffee/.test(n) ? 'cup' : /bottle|water/.test(n) ? 'bottle' : 'book');
          if (o) { if (k.ry) { const g = new T.Group(); o.rotation.y = k.ry; g.add(o); o = g; } const q = boxOf(o); if (q.s.x > 0) { const g = new T.Group(); H = holdOf(n, q.s, o2 && o2.two, q.c); o.position.sub(q.c); g.add(o); o = g; if (H.lay) { const t = new T.Group(); g.rotation.set(H.lay[0], H.lay[1], 0); t.rotation.z = H.lay[2]; t.add(g); o = t; } } }
        }
        model = o || F.model(H.M || n); hold.add(model); if (H.I) for (let i = 0; i < 6; i++) Ic[i] = H.I[i]; R.cur = Lh.cur = null; },
      play(n, o) {
        const fm = FREE[n], s = o && o.spec; if (fm && !(H && H.I)) { fr = fm; an = 0; wind = fm.t[0]; rest = fm.t[1]; anim = null; return; } if (fm && LEFT.test(n) && !H.big) { lf = fm; la = 0; return; }
        const a = MOVES[n]; if (!a) return; fr = null; R.pt = false; anim = a; an = 0; amp = /^(eat|drink|pour)$/.test(n) && H && H.amp || 1; wind = s ? s.wind + s.act * (s.sweep ? .5 : .1) : n === 'pump' ? .07 : .12; rest = s ? s.rec + s.act * (s.sweep ? .5 : .9) : n === 'pull_pin' ? .22 : .24; if (o && o.speed) { wind /= o.speed; rest /= o.speed; } },
      update(dt, s) {
        dress(); let k = 0; if (anim) { an += dt; k = an < wind ? an / wind : 1 + (an - wind) / rest; if (k >= 2) { anim = null; k = 0; } } const A = anim || {}, sn = Math.sin(s.phase || 0), wall = (s.wall || 0) * (anim ? .4 : 1); run = damp(run, s.sprint && s.speed > 3 && !anim && !fr && !s.charge && !s.block && !(s.aim > .2) ? 1 : 0, 8, dt);
        if (fr) { an += dt; k = an < wind ? an / wind : 1 + (an - wind) / rest; if (k < 2) { for (let i = 0; i < 2; i++) { const h = i ? Lh : R, tr = i ? fr.l : fr.r; if (!tr) { hand(h, null, null, 0, dt, true); arm(h); continue; } at(tr, k, free7); h.pt = !!fr.pt; h.g.position.set(free7[0], free7[1], free7[2]); h.g.rotation.set(free7[3], free7[4], free7[5], 'YXZ'); finger(h, free7[6], dt * 1.4); h.cur = h.cur || []; h.fr = true; for (let j = 0; j < 6; j++) h.cur[j] = free7[j]; arm(h); } return; } fr = null; R.pt = Lh.pt = false; k = 0; }
        if (!H || !H.I) { const b = H ? s.block && H.B ? H.B : H : null; hand(R, jog(R, b && b.R, sn), A.r, k, dt, true); hand(Lh, jog(Lh, b && b.L, sn), A.l, k, dt, true); arm(R); arm(Lh); return; }
        const b = s.block && H.B, w = b || H.I; for (let i = 0; i < 6; i++) { let v = w[i]; if (H.A && !b) v = lerp(v, H.A[i], s.aim || 0); if (H.W && !b) v = lerp(v, H.W[i], wall); if (H.C && s.charge) v += H.C[i] * s.charge; Ic[i] = damp(Ic[i], v, 17, dt); ra[i] = 0; }
        /* with a thing in the hands: it swings along, long ones are carried across the chest */
        if (run > .01) { if (H.big) { ra[0] = .014 * sn; ra[1] = -.012 * Math.abs(sn); ra[5] = .025 * sn; } else if (H.L) { ra[0] = -.02 + .02 * sn; ra[1] = -.004 - .012 * Math.abs(sn); ra[2] = .06; ra[3] = .16; ra[4] = .34; ra[5] = .2 + .045 * sn; } else { ra[0] = -.02 - .012 * sn; ra[1] = .012 + .036 * sn; ra[2] = .02 - .05 * sn; ra[3] = .1 + .16 * sn; ra[5] = -.1; } }
        for (let i = 0; i < 6; i++) tmp[i] = 0; if (A.i) at(A.i, k, tmp); for (let i = 0; i < 6; i++) tmp[i] = Ic[i] + tmp[i] * amp + ra[i] * run; hold.position.set(tmp[0], tmp[1], tmp[2]); hold.rotation.set(tmp[3], tmp[4], tmp[5], 'YXZ'); hold.updateMatrix(); left0(dt); hand(R, H.R, A.r && !A.i ? A.r : null, k, dt, false); if (H.L) hand(Lh, H.L, A.l, k, dt, false); else hand(Lh, jog(Lh, null, sn), null, 0, dt, true); left1(); arm(R); arm(Lh);
      }
    };
  };
  /* builds every model once while the game is loading and lets the renderer prepare its shaders: nobody waits when the first slipper flies */
  C.warm = async function () {
    const X = BY.items3d, S = BY.gfx, pause = () => new Promise(k => setTimeout(k, 0)), g = new T.Group(); let t = performance.now(); const rest = async () => { if (performance.now() - t > 24) { await pause(); t = performance.now(); } };
    F.fit3d(); if (X && X.preload) try { await X.preload(); } catch (e) { G.report('items3d.preload', e); } for (const n in F.T) { F.geo(n); await rest(); } F.geo('extinguisher_fp');
    if (X && X.create) for (const n of [...C.order.filter(n => n !== 'fist'), 'can', 'bottle', 'book', 'box']) { try { if (!X.has || X.has(n)) { const o = X.create(n); if (n === 'slipper' || n === 'can') g.add(o); } } catch (e) { G.report('items3d ' + n, e); } await rest(); }
    if (F.warm) F.warm(g); if (S.warm) try { S.warm(g); } catch (e) { G.report('gfx.warm', e); }
  };
  /* things that other files give to items3d.js without a word about how they are held: big ones would stand right in front of the eyes. They are held at their sides, near the top, and low enough to see where one is going. Tells it to the detailed hands h while they take the thing (they remember it); everybody else finds items3d.js as it was */
  const SAME = { bowl: 'e_bowl', soup: 'e_bowl', stick: 'broom', mop: 'broom', package: 'parcel', letter: 'card', mug: 'cup', soda: 'can', juice: 'bottle' };        // names of things that only exist under another one
  const low = {}; C.lowHold = function (h, n, o) {
    const X = BY.items3d; let d = null; if (n && X && X.has && !X.has(n) && SAME[n] && X.has(SAME[n])) n = SAME[n]; if (n && X && X.holds && X.hold && X.has && X.has(n) && !X.hold(n)) { if (low[n] === undefined) try { low[n] = lowFor(X.create(n), n); } catch (e) { low[n] = null; G.report('hold ' + n, e); } d = low[n]; }
    if (!d) { h.setItem(n, o); return; } X.holds[n] = d; try { h.setItem(n, o); } finally { delete X.holds[n]; }
  };
  const lowFor = (o, n) => {
    o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return null; const s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), h = s.x / 2, top = b.max.y, w = Math.max(s.x, s.z), pet = n === 'cat'; if (s.y < .19) return null;
    /* a pole: upright, held where its origin is */
    if (s.y > .45 && Math.min(s.x, s.z) < .07 && w < s.y * .45) { const y = clamp(0, b.min.y + .05, top - .1), r = .014, x = b.min.x < 0 && b.max.x > 0 ? 0 : c.x, z = b.min.z < 0 && b.max.z > 0 ? 0 : c.z; return { R: { c: [x, y, z], d: [0, 1, 0], p: [-1, 0, -.1], r }, sdf: [['cyl', x, b.min.y, z, x, y + .12, z, r, r]], I: { at: [.17, -.165, -.40], rot: [-14, 24, 6] } }; }
    /* tall and narrow (bag, jar): in one hand, near the top */
    if (w < .18) { const y = top - Math.min(.105, s.y * .45); return { R: { c: [c.x, y, c.z], d: [0, 1, 0], p: [-1, 0, -.1], r: clamp(w / 2, .008, .06) }, sdf: [['cyl', c.x, b.min.y, c.z, c.x, top, c.z, w / 2, w / 2]], I: { at: [.15, -.16, -.385], rot: [8, 20, 0] } }; }
    const y = top - (pet ? .21 : Math.min(.1, s.y * .42)), z = c.z + Math.min(.14, s.z * .2), over = pet ? .035 : -.075, g = q => ({ c: [c.x + q * h, y, z], f: [0, -.36, -.93], p: [-q, 0, 0], o: [2, -15, 76], thumb: [c.x + q * h * .98, Math.min(top + .001, y + .062), z - .018], open: .8 });
    return { R: g(1), L: g(-1), two: 1, sdf: [['box', c.x, c.y, c.z, h, s.y / 2, s.z / 2, .002]], I: { at: [h, over - (top - y), -.37 - s.z / 2 + (z - c.z)], rot: [7, 0, 0] } };
  };
  /* the detailed hands look for the grip of a thing when they take it for the first time (some milliseconds each): done for everything that is used often while the game is loading */
  C.warmHands = async function () {
    const h = C.hands, S = BY.gfx; if (!h || !h.setItem || h.stand) return; let t = performance.now();
    for (const n of [...C.order.filter(n => n !== 'fist'), 'balloon2', 'balloon3', 'phone', 'parcel', 'card', 'can', 'coke', 'bottle', 'cup', 'towel', 'basket']) { if (BY.items3d && BY.items3d.has && !BY.items3d.has(n)) continue; try { h.setItem(n, C.weapons[n] ? null : { two: /parcel|basket/.test(n) }); } catch (e) { G.report('hands.setItem ' + n, e); } if (performance.now() - t > 24) { await new Promise(k => setTimeout(k, 0)); t = performance.now(); } }
    try { h.setItem(null, { now: true }); if (h.reset) h.reset(); if (S.warm) S.warm(h.root); } catch (e) { G.report('hands.warm', e); }
  };
  /*THINGS*/
  /* ================================================================== loose things of the building: name, kind, place x y z (mm), direction (deg), box in its own frame (mm), triangles; c = mean colour of every material.
     Made from the level by scratchpad/work/combat/bake_list.js + mk_things.ps1 (2026-12-22T17:43 UTC). Entries whose triangles are not found any more are ignored. */
  C.THINGS = {
    c: {'bath_soap':{'bat_white':'dfded8'},'bottle':{'fur_plastic':'ececea','fur_label':'d5dfe3','fur_pet':'dfe9ea'},'slippers':{'fur_plastic':'ececea','fur_plastic2':'ececea'},'carton':{'fur_matte':'ececea','fur_paper':'9d7e5a','fur_gloss':'ececea'},'fan_box':{'fit_fan':'b69e72','fit_plain':'ffffff','fit_dev':'a28c65'},'chair_camel':{'fur_black':'242526','fur_camel':'734d2c'},'trash_bin':{'fur_plastic':'ececea','fur_plastic2':'ececea','fur_petal':'ececea'},'hair_dryer':{'plastic_green':'3f8f5b','plastic_black':'1b1c1e'},'bin_pink':{'fur_plastic':'ececea','fur_plastic2':'ececea','fur_petal':'ececea'},'chair_wood':{'fur_orangewood':'9d6037'},'book_stack':{'fur_matte':'ececea','paper':'eceae3','fur_label':'918e84','fur_plastic':'ececea','fur_sheet':'d9d8db'},'magazine':{'fur_matte':'ececea','fur_label':'b58d89'},'bath_bin':{'bat_white':'dfded8'},'mop_bucket':{'galv':'a3a7a6','fur_plastic':'ececea','fur_plastic2':'ececea','fur_petal':'ececea'},'broom':{'fur_plastic':'ececea','fur_petal':'ececea'},'dustpan':{'fur_plastic':'ececea','fur_plastic2':'ececea'},'bucket':{'galv':'a3a7a6','fur_plastic':'ececea'},'extinguisher':{'fit_black':'151517','fit_plain':'ffffff','fit_ext':'9b3635','galv':'a4a7a6','rubber':'28282a','fit_signs':'NaNNaNNaN','plastic_red':'b3282a'},'chair_school':{'chrome':'dcdedf','fur_plastic':'ececea','fur_beech':'caa87d'},'cone':{'out_satin':'ffffff'},'sit_rattan':{'out_satin':'ffffff'},'lob_tin':{'lob_tin':'7d5c30','white':'ffffff'},'lob_glove':{'white':'ffffff','lob_glove':'8b9e57'},'pot_dryflower':{'fur_gloss':'ececea','fur_matte':'ececea','fur_petal':'ececea'},'chair_maroon':{'fur_gloss':'ececea','fur_plastic':'ececea'},'chair_red':{'fur_matte':'ececea','fur_plastic':'ececea','chrome':'dcdedf'},'pen_pot':{'fur_label':'c8cacc','fur_gloss':'ececea','fur_matte':'ececea','chrome':'dcdedf','fur_plastic':'ececea'},'chair_office_red':{'chrome':'dcdedf','fur_plastic':'ececea','fur_upholst':'eeeeee','fur_black':'242526'},'box_yellow':{'brass':'b08d4f','fur_label':'d7981c','fur_plastic':'ececea'},'helmet':{'fur_gloss':'ececea','fur_matte':'ececea','fur_plastic':'ececea','fur_upholst':'eeeeee','fur_label':'6c7d27','fur_pet':'dfe9ea'},'parcel':{'fur_label':'d7d8d0','fur_gloss':'ececea','fur_matte':'ececea','fur_paper':'d8d8d3','fur_plastic':'ececea','fur_petal':'ececea'},'pillow':{'fur_cloth':'eeeeee'},'desk_lamp':{'fur_plastic':'ececea','fur_gloss':'ececea','chrome':'dcdedf'},'umbrella_stand':{'chrome':'dcdedf','fur_plastic':'ececea','fur_upholst':'eeeeee','fur_black':'242526'},'laundry_basket':{'fur_lattice':'cbcbcb','fur_plastic2':'ececea','fur_plastic':'ececea','fur_cloth':'eeeeee','fur_plaid':'8b858e'},'cup':{'fur_label':'ceccc6','fur_gloss':'ececea'},'tissue_box':{'fur_petal':'ececea','fur_label':'d0dce3','fur_matte':'ececea'},'win_ball':{'win_ball':'bc5e29'},'potted_plant':{'plt_strap':'6c7a45','plt_pot_terra':'9a5a3c','soil':'5c4a3b','plt_pot_black':'26272a','plt_bark_p':'61584d'},'instant_noodles':{'fur_matte':'ececea','fur_plastic':'ececea','fur_label':'d19d8b','fur_gloss':'ececea','fur_sheet':'d5a492'},'win_books':{'win_spines':'8c807b','paper':'eceae3'},'win_print':{'win_misc':'acaaa9','plastic_white':'e4e3df'},'snack_box':{'fur_label':'d0806b','fur_matte':'ececea'},'win_trophy':{'fur_walnut':'403436','brass':'b08d4f'},'win_guitar':{'win_dark':'1b1c1f','chrome':'dcdedf','win_guitar':'c98a45','fur_walnut':'433538'}},
    l: [
    ['bath_soap','soap',-4044,979,-4781,0,-34,-2,21,34,26,67,64], ['bottle','bottle',-3564,1666,-4685,40,-40,0,-27,40,213,42,278], ['slippers','slip',-2316,0,-4013,177,-114,0,-147,114,76,147,564],
    ['bath_soap','soap',-257,979,-4781,0,-34,-2,21,34,26,67,64], ['bottle','bottle',1169,1666,-4685,140,-32,0,-33,32,219,33,340], ['bath_soap','soap',3529,979,-4781,0,-34,-2,21,34,26,67,64],
    ['slippers','slip',4376,0,-4013,240,-114,0,-147,114,76,147,564], ['bath_soap','soap',-6970,1056,-3792,90,-34,-2,21,34,26,67,64], ['bottle','bottle',-6874,1742,-4277,170,-32,0,-33,32,219,33,340],
    ['slippers','slip',-6202,77,-7027,96,-114,0,-147,114,76,147,564], ['carton','box',-5938,1840,-1930,88,-162,1,-119,162,187,119,196], ['fan_box','thing',-2140,2667,22425,0,-291,-68,-291,291,0,291,674],
    ['fan_box','thing',-2140,2667,24849,90,-291,-68,-291,291,0,291,674], ['chair_camel','chair',-1426,0,25279,174.1,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-905,0,25306,171.1,-219,-2,-319,219,816,228,1362],
    ['chair_camel','chair',-462,0,24732,271.3,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-792,0,24108,270.2,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-828,0,23235,278.4,-219,-2,-319,219,816,228,1362],
    ['chair_camel','chair',-1452,0,23020,355.9,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-930,0,23210,349,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-1579,0,24547,92.2,-219,-2,-319,219,816,228,1362],
    ['chair_camel','chair',-1553,0,24057,95.7,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-1445,0,23585,90.7,-219,-2,-320,219,816,228,1362], ['chair_camel','chair',-2982,0,25778,264.6,-219,-2,-319,219,816,228,1362],
    ['chair_camel','chair',-2966,0,24715,277.6,-219,-2,-318,219,816,228,1362], ['chair_camel','chair',-2866,0,23731,273.8,-219,-2,-318,219,816,228,1362], ['chair_camel','chair',-2792,0,22521,278.6,-219,-2,-319,219,816,228,1362],
    ['chair_camel','chair',-2724,0,21401,267.9,-219,-2,-319,219,816,228,1362], ['chair_camel','chair',-1432,0,21264,93.2,-219,-2,-320,219,816,228,1362], ['chair_camel','chair',-413,0,21345,274.2,-219,-2,-319,219,816,228,1362],
    ['trash_bin','bin',-1920,0,27650,0,-143,0,-142,143,310,144,452], ['hair_dryer','dryer',-317,864,-1882,128,-100,15,-35,100,85,35,48], ['hair_dryer','dryer',58,864,-1858,0,-100,15,-35,100,85,35,48],
    ['bin_pink','bin',-1685,0,-1858,15,-132,0,-133,133,297,132,420], ['fan_box','thing',2102,2667,23637,90,-291,-68,-291,291,0,291,674], ['fan_box','thing',2102,2667,26061,0,-291,-68,-291,291,0,291,674],
    ['chair_wood','chair',2080,0,21660,4,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2790,0,21600,354,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2100,0,22760,178,-213,0,-369,213,900,218,1152],
    ['chair_wood','chair',2850,0,22830,187,-213,0,-369,212,900,218,1152], ['chair_wood','chair',2090,0,23790,357,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2800,0,23700,5,-213,0,-369,213,900,218,1152],
    ['chair_wood','chair',2060,0,24930,183,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2870,0,25050,171,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2120,0,25920,2,-213,0,-369,213,900,218,1152],
    ['chair_wood','chair',2830,0,25840,355,-213,0,-369,213,900,218,1152], ['chair_wood','chair',2100,0,27030,180,-212,0,-369,212,900,218,1152], ['chair_wood','chair',4050,0,25800,270,-213,0,-368,213,900,218,1152],
    ['book_stack','paper',2620,735,24420,12,-148,-1,-124,114,300,100,104], ['magazine','paper',2150,735,22080,346,-105,0,-140,105,25,140,64], ['trash_bin','bin',4240,0,24550,0,-143,0,-142,143,310,144,452],
    ['bath_bin','bin',-11780,0,-4350,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,0,-5300,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,0,-6250,0,-110,4,-105,110,280,112,90],
    ['bath_bin','bin',-11780,0,-7250,0,-110,4,-105,110,280,112,90], ['bath_soap','soap',-9790,1125,-3810,90,-34,-2,21,34,26,67,64], ['bath_soap','soap',-9790,1125,-4560,90,-34,-2,21,34,26,67,64],
    ['bath_bin','bin',-11780,3200,-4350,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,3200,-5300,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,3200,-6250,0,-110,4,-105,110,280,112,90],
    ['bath_bin','bin',-11780,3200,-7250,0,-110,4,-105,110,280,112,90], ['bath_soap','soap',-9790,4325,-3060,90,-34,-2,21,34,26,67,64], ['bath_soap','soap',-9790,4325,-4560,90,-34,-2,21,34,26,67,64],
    ['bath_bin','bin',-11780,6400,-4350,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,6400,-5300,0,-110,4,-105,110,280,112,90], ['bath_bin','bin',-11780,6400,-6250,0,-110,4,-105,110,280,112,90],
    ['bath_bin','bin',-11780,6400,-7250,0,-110,4,-105,110,280,112,90], ['bath_soap','soap',-9790,7525,-3060,90,-34,-2,21,34,26,67,64], ['bath_soap','soap',-9790,7525,-3810,90,-34,-2,21,34,26,67,64],
    ['mop_bucket','thing',-9470,0,-6480,20,-198,0,-139,198,1260,147,964], ['broom','broom',-9040,0,-7340,6,-151,2,-103,151,975,45,296], ['dustpan','thing',-8690,0,-7310,352,-162,2,-147,162,833,170,297],
    ['bucket','thing',-7870,0,-6280,30,-157,0,-148,157,262,148,608], ['trash_bin','bin',-9690,0,-2520,0,-143,0,-142,143,310,144,452], ['mop_bucket','thing',9470,0,-6480,340,-198,0,-139,198,1260,147,964],
    ['broom','broom',9040,0,-7340,354,-151,2,-103,151,975,45,296], ['dustpan','thing',8690,0,-7310,8,-162,2,-147,162,833,170,297], ['bucket','thing',7870,0,-6280,330,-157,0,-148,157,262,148,608],
    ['trash_bin','bin',9690,0,-2520,0,-143,0,-142,143,310,144,452], ['mop_bucket','thing',-9470,3200,-6480,50,-198,0,-139,198,1260,147,964], ['broom','broom',-9040,3200,-7340,6,-151,2,-103,151,975,45,296],
    ['dustpan','thing',-8690,3200,-7310,352,-162,2,-147,162,833,170,297], ['bucket','thing',-7150,3200,-6280,30,-157,0,-148,157,262,148,608], ['trash_bin','bin',-9690,3200,-2520,0,-143,0,-142,143,310,144,452],
    ['mop_bucket','thing',9470,3200,-6480,310,-198,0,-139,198,1260,147,964], ['broom','broom',9040,3200,-7340,354,-151,2,-103,151,975,45,296], ['dustpan','thing',8690,3200,-7310,8,-162,2,-147,162,833,170,297],
    ['bucket','thing',7150,3200,-6280,330,-157,0,-148,157,262,148,608], ['trash_bin','bin',9690,3200,-2520,0,-143,0,-142,143,310,144,452], ['mop_bucket','thing',-9470,6400,-6480,80,-198,0,-139,198,1260,147,964],
    ['broom','broom',-9040,6400,-7340,6,-151,2,-103,151,975,45,296], ['dustpan','thing',-8690,6400,-7310,352,-162,2,-147,162,833,170,297], ['bucket','thing',-7150,6400,-6280,30,-157,0,-148,157,262,148,608],
    ['trash_bin','bin',-9690,6400,-2520,0,-143,0,-142,143,310,144,452], ['mop_bucket','thing',9470,6400,-6480,280,-198,0,-139,198,1260,147,964], ['broom','broom',9040,6400,-7340,354,-151,2,-103,151,975,45,296],
    ['dustpan','thing',8690,6400,-7310,8,-162,2,-147,162,833,170,297], ['bucket','thing',7150,6400,-6280,330,-157,0,-148,157,262,148,608], ['trash_bin','bin',9690,6400,-2520,0,-143,0,-142,143,310,144,452],
    ['extinguisher','ext',-5660,3200,32050,180,-80,284,0,82,760,145,433], ['extinguisher','ext',-5600,6400,32050,180,-86,284,0,87,760,147,433], ['extinguisher','ext',-6145,0,13746,90,-86,284,0,87,760,147,433],
    ['extinguisher','ext',-6145,3200,14520,90,-86,284,0,87,760,147,433], ['extinguisher','ext',-6145,6400,14520,90,-86,284,0,87,760,147,433], ['extinguisher','ext',6145,3200,10620,270,-86,284,0,87,771,147,437],
    ['extinguisher','ext',6145,6400,10620,270,-86,284,0,87,771,147,437], ['extinguisher','ext',6145,0,14620,270,-86,284,0,87,773,147,437], ['extinguisher','ext',-11250,0,-75,180,-86,284,0,87,772,147,437],
    ['extinguisher','ext',11450,0,-75,180,-86,284,0,87,772,147,437], ['extinguisher','ext',-11250,3200,-75,180,-86,284,0,87,771,147,437], ['extinguisher','ext',11450,3200,-75,180,-86,284,0,87,771,147,437],
    ['extinguisher','ext',-11250,6400,-75,180,-86,284,0,87,773,147,437], ['extinguisher','ext',11450,6400,-75,180,-86,284,0,87,771,147,437], ['bucket','thing',-5750,3150,33200,0,-157,0,-148,157,262,148,608],
    ['bucket','thing',-5750,6350,33200,0,-157,0,-148,157,262,148,608], ['broom','broom',-6105,20,32020,8,-151,2,-103,151,975,45,296], ['dustpan','thing',-6070,20,32180,20,-162,2,-147,162,833,170,297],
    ['carton','box',13940,640,1620,86,-232,1,-174,232,322,174,196], ['carton','box',13950,640,2140,93,-232,1,-174,232,322,174,196], ['carton','box',13930,640,2660,88,-232,1,-174,232,322,174,196],
    ['carton','box',13900,1200,2450,82,-232,1,-174,232,322,174,196], ['carton','box',13920,1200,1780,97,-232,1,-174,232,322,174,196], ['carton','box',15100,-50,1750,4,-232,1,-174,232,322,174,196],
    ['carton','box',15750,-50,1800,353,-232,1,-174,232,322,174,196], ['carton','box',15120,360,1780,12,-232,1,-174,232,322,174,196], ['carton','box',16400,-50,1900,9,-232,1,-174,232,322,174,196],
    ['carton','box',16350,380,1860,356,-232,1,-174,232,322,174,196], ['carton','box',15200,-50,2500,25,-232,1,-174,232,322,174,196], ['bucket','thing',13950,-50,5200,0,-157,0,-148,157,262,148,608],
    ['chair_school','chair',16000,-50,3600,200,-203,-2,-248,203,787,204,836], ['mop_bucket','thing',14600,-50,5300,40,-198,0,-139,198,1260,147,964], ['broom','broom',14350,-50,5350,10,-151,2,-103,151,975,45,296],
    ['cone','thing',21620,-130,19500,5,-185,0,-187,188,990,187,902], ['cone','thing',21920,-130,19250,25,-185,0,-187,188,945,187,808], ['bucket','thing',19860,-100,27420,207.9,-157,0,-148,157,262,148,608],
    ['bucket','thing',19930,-100,27120,113.5,-157,0,-148,157,262,148,608], ['bucket','thing',20320,-130,27800,280.4,-157,0,-148,157,262,148,608], ['bucket','thing',19620,-100,26620,219.4,-157,0,-148,157,262,148,608],
    ['bucket','thing',18000,-100,21600,2.9,-157,0,-148,157,262,148,608], ['bucket','thing',18020,160,21620,335.5,-157,0,-148,157,262,148,608], ['carton','box',20050,-100,26920,12,-232,1,-174,232,322,174,196],
    ['carton','box',20100,-100,26400,352,-232,1,-174,232,322,174,196], ['carton','box',20620,-130,26750,20,-232,1,-174,232,322,174,196], ['carton','box',20750,-130,26100,5,-232,1,-174,232,322,174,196],
    ['carton','box',20620,260,26600,346,-232,1,-174,232,322,174,196], ['carton','box',20950,300,26350,8,-232,1,-174,232,322,174,196], ['sit_rattan','chair',24000,-130,22350,300,-312,-2,-384,312,1113,331,808],
    ['lob_tin','bottle',-4113,868,27932,20,-52,0,-53,52,117,53,486], ['lob_glove','thing',-3770,868,28062,0,-137,-54,-85,129,46,22,764], ['pot_dryflower','pot',-2158,868,27945,20,-76,0,-66,67,202,65,952],
    ['pot_dryflower','pot',-2000,868,27945,325,-66,0,-67,73,184,62,946], ['pot_dryflower','pot',-1812,868,27940,70,-70,0,-67,65,191,62,970], ['extinguisher','ext',-4050,0,28020,6,-86,-1,18,87,475,152,415],
    ['chair_maroon','chair',-5715,0,30158,275,-277,-3,-292,277,772,255,1336], ['chair_red','chair',-5722,0,30930,274.5,-276,1,-238,276,823,222,1432], ['pen_pot','pot',-6180,741,30488,60,-58,0,-52,85,227,51,1018],
    ['book_stack','paper',-6585,741,31620,280,-148,-1,-124,114,300,100,104], ['chair_office_red','chair',-7385,0,30000,78,-299,0,-299,299,932,298,2230], ['chair_office_red','chair',-7415,0,31160,96,-299,0,-299,299,932,298,2230],
    ['box_yellow','box',-8610,1806,31265,90,-138,0,-91,137,226,97,146], ['helmet','thing',-8690,1800,31330,60,-129,0,-150,129,258,162,1084], ['helmet','thing',-8630,1806,30985,80,-129,0,-150,129,258,162,1084],
    ['helmet','thing',-8630,1806,30645,105,-123,0,-150,123,258,141,720], ['helmet','thing',-8630,1806,30380,110,-129,0,-150,129,258,162,1164], ['helmet','thing',-8630,1806,30000,84,-129,0,-150,129,258,162,1084],
    ['dustpan','thing',-7265,0,28930,0,-162,2,-147,162,833,170,297], ['broom','broom',-7125,0,28900,0,-151,2,-103,151,975,45,296], ['parcel','box',-7380,735,31800,170,-152,1,-113,152,164,114,194],
    ['parcel','box',-7420,0,31780,150,-187,1,-129,187,99,130,432], ['carton','box',-8020,0,31790,184,-232,1,-174,232,322,174,196], ['trash_bin','bin',-6950,0,31830,0,-143,0,-142,143,310,144,452],
    ['pillow','thing',-11440,480,29140,0,-310,1,-199,310,124,199,252], ['desk_lamp','thing',-10350,740,31850,200,-81,0,-112,81,424,76,616], ['book_stack','paper',-9620,740,31830,175,-107,0,-138,123,109,138,136],
    ['chair_wood','chair',-9950,0,31300,10,-213,0,-369,213,900,218,1152], ['extinguisher','ext',3165,3200,35789,300,-86,169,0,87,645,147,433], ['extinguisher','ext',3165,6400,35789,300,-86,169,0,87,645,147,433],
    ['extinguisher','ext',3165,9600,35789,300,-86,169,0,87,645,147,433], ['slippers','slip',-5975,3200,4530,98,-114,0,-147,114,76,147,564], ['slippers','slip',-5985,3200,4270,85,-114,0,-147,114,76,147,564],
    ['slippers','slip',-5725,3200,19770,114,-114,0,-147,114,76,147,564], ['umbrella_stand','thing',-5985,3200,25550,90,-222,-9,-120,259,967,122,1454], ['slippers','slip',5965,3200,8010,258,-114,0,-147,114,76,147,564],
    ['carton','box',5905,3200,16610,276,-232,1,-174,232,322,174,196], ['slippers','slip',5685,3200,15770,282,-114,0,-147,114,76,147,564], ['slippers','slip',-5965,6400,1010,96,-114,0,-147,114,76,147,564],
    ['umbrella_stand','thing',-5985,6400,2470,90,-222,-9,-120,259,967,122,1454], ['slippers','slip',-5975,6400,16510,74,-114,0,-147,114,76,147,564], ['slippers','slip',5975,6400,12950,279,-114,0,-147,114,76,147,564],
    ['slippers','slip',5955,6400,13200,266,-114,0,-147,114,76,147,564], ['laundry_basket','box',5905,6400,21930,278,-233,0,-173,233,312,173,832], ['umbrella_stand','thing',-5985,0,22030,90,-222,-9,-120,259,967,122,1454],
    ['slippers','slip',5965,0,18510,280,-114,0,-147,114,76,147,564], ['slippers','slip',2415,0,34629,312,-114,0,-147,114,76,147,564], ['slippers','slip',2784,0,35189,292,-114,0,-147,114,76,147,564],
    ['slippers','slip',3112,0,35877,305,-114,0,-147,114,76,147,564], ['slippers','slip',3567,0,36585,110,-114,0,-147,114,76,147,564], ['umbrella_stand','thing',1975,0,33347,300,-222,-9,-120,259,967,122,1454],
    ['parcel','box',2779,1660,34499,308,-187,1,-129,187,99,130,432], ['carton','box',3035,1660,34963,295,-232,1,-174,232,322,174,196], ['chair_maroon','chair',3576,0,33381,124,-277,-3,-292,277,772,255,1336],
    ['chair_maroon','chair',4035,0,34236,112,-277,-3,-292,277,772,255,1336], ['chair_maroon','chair',4626,0,32740,294,-277,-3,-292,277,772,255,1336], ['chair_maroon','chair',5110,0,33638,309,-277,-3,-292,277,772,255,1336],
    ['chair_maroon','chair',3787,0,32485,36,-277,-3,-292,277,772,255,1336], ['chair_maroon','chair',4837,0,34465,230,-277,-3,-292,277,772,255,1336], ['magazine','paper',4177,735,33322,325,-105,0,-140,105,25,140,64],
    ['cup','bottle',4607,735,33767,300,-41,0,-41,75,95,41,396], ['trash_bin','bin',6119,0,33725,300,-143,0,-142,143,310,144,452], ['carton','box',4572,627,36305,216,-232,1,-174,232,322,174,196],
    ['carton','box',5075,80,36037,208,-232,1,-174,232,322,174,196], ['bucket','thing',4536,80,36302,300,-157,0,-148,157,262,148,608], ['tissue_box','box',4449,1173,36352,220,-118,0,-61,117,167,61,108],
    ['tissue_box','box',4605,1173,36262,205,-117,0,-61,118,167,61,108], ['bottle','bottle',4790,1173,36144,300,-40,0,-27,40,213,42,278], ['bottle','bottle',4912,1173,36154,300,-82,0,-38,62,241,38,306],
    ['bottle','bottle',4976,1173,36025,300,-32,0,-33,32,219,33,340], ['helmet','thing',5021,627,36022,240,-123,0,-150,123,258,141,720], ['win_ball','thing',4605,1720,36262,300,-119,1,-120,119,239,120,256],
    ['mop_bucket','thing',5592,0,34873,100,-198,0,-139,198,1260,147,964], ['broom','broom',4815,0,34986,30,-151,2,-103,151,975,45,296], ['broom','broom',4959,0,34915,24,-151,2,-103,151,975,45,296],
    ['dustpan','thing',5147,0,34841,20,-162,2,-147,162,833,170,297], ['carton','box',6972,0,35462,312,-232,1,-174,232,322,174,196], ['carton','box',7300,0,35930,293,-232,1,-174,232,322,174,196],
    ['carton','box',7014,320,35495,296,-232,1,-174,232,322,174,196], ['chair_school','chair',6665,0,34831,108,-203,-2,-248,203,787,204,836], ['chair_school','chair',2394,3200,32793,116,-203,-2,-248,203,787,203,836],
    ['chair_school','chair',2784,3200,33549,128,-203,-2,-248,203,787,203,836], ['chair_school','chair',3295,3200,32354,305,-203,-2,-248,203,787,204,836], ['chair_school','chair',3710,3200,32992,288,-203,-2,-248,203,787,204,836],
    ['chair_school','chair',4541,3200,33851,24,-203,-2,-248,203,787,204,836], ['chair_school','chair',5274,3200,33382,41,-203,-2,-248,203,787,204,836], ['book_stack','paper',4688,3940,34506,220,-148,-1,-124,114,300,100,104],
    ['desk_lamp','thing',5762,3940,33966,180,-81,0,-112,81,424,76,616], ['cup','bottle',5049,3940,34032,300,-41,0,-41,75,95,41,396], ['magazine','paper',2866,3940,32751,314,-105,0,-140,105,25,140,64],
    ['trash_bin','bin',2563,3200,33966,300,-143,0,-142,143,310,144,452], ['potted_plant','plant',3399,3200,35273,300,-160,0,-159,165,755,159,484], ['chair_school','chair',5392,3200,32506,302,-203,-2,-248,203,787,204,836],
    ['chair_school','chair',5366,3320,32521,301,-203,-2,-248,203,787,204,836], ['chair_wood','chair',3431,6400,33430,36,-213,0,-369,213,900,218,1152], ['chair_wood','chair',4208,6400,33016,20,-213,0,-369,213,900,218,1152],
    ['chair_wood','chair',4115,6400,34513,215,-213,0,-369,213,900,218,1152], ['chair_wood','chair',4797,6400,34096,202,-213,0,-369,213,900,218,1152], ['potted_plant','plant',6058,6400,33680,300,-418,0,-427,390,415,432,810],
    ['trash_bin','bin',3380,6400,35341,300,-143,0,-142,143,310,144,452], ['instant_noodles','bottle',3894,7135,33832,330,-95,0,-74,120,136,74,480], ['bottle','bottle',4446,7135,33687,300,-32,0,-33,32,219,33,340],
    ['chair_school','chair',-100,9600,33280,181,-203,-2,-248,203,787,204,836], ['chair_school','chair',770,9600,33220,196,-203,-2,-248,203,787,204,836], ['chair_school','chair',1800,9600,33280,176,-203,-2,-248,203,787,204,836],
    ['chair_school','chair',2670,9600,33220,176,-203,-2,-248,203,787,204,836], ['desk_lamp','thing',-350,10340,32550,25,-81,0,-112,81,424,76,616], ['book_stack','paper',1000,10340,32620,8,-152,0,-151,152,56,204,136],
    ['cup','bottle',2000,10340,32800,0,-41,0,-41,75,95,41,396], ['carton','box',4481,9600,34648,292,-232,1,-174,232,322,174,196], ['carton','box',4488,9920,34621,306,-232,1,-174,232,322,174,196],
    ['carton','box',4284,9600,34207,303,-232,1,-174,232,322,174,196], ['chair_wood','chair',2795,9600,34028,110,-213,0,-369,213,900,218,1152], ['chair_wood','chair',3128,9600,34505,125,-213,0,-369,213,900,218,1152],
    ['bucket','thing',3818,9600,33299,300,-157,0,-148,157,262,148,608], ['trash_bin','bin',4315,9600,37920,300,-143,0,-142,143,310,144,452], ['desk_lamp','thing',-9365,3950,17787,30,-81,0,-112,81,424,76,616],
    ['win_books','paper',-8925,3950,17737,0,-260,0,-92,252,235,79,104], ['pen_pot','pot',-8545,3950,17737,0,-58,0,-52,85,227,51,1018], ['tissue_box','box',-8435,3950,17887,90,-117,0,-61,117,167,61,108],
    ['magazine','paper',-8985,3950,18007,0,-105,0,-140,105,25,140,64], ['cup','bottle',-8605,3950,17967,0,-41,0,-41,75,95,41,396], ['win_print','paper',-8505,4520,17631,357,-38,-38,2,38,38,7,2],
    ['win_print','paper',-8495,4400,17631,4,-38,-38,2,38,38,7,2], ['pillow','thing',-9325,4920,18087,90,-310,1,-199,310,124,199,252], ['slippers','slip',-8385,3200,18547,180,-114,0,-147,114,76,147,564],
    ['chair_school','chair',-8885,3200,18377,180,-203,-2,-248,203,787,203,836], ['bottle','bottle',-10605,3950,17787,0,-32,0,-33,32,219,33,340], ['bottle','bottle',-10505,3950,17887,40,-32,0,-33,32,219,33,340],
    ['bottle','bottle',-10475,3950,17737,10,-40,0,-27,40,213,42,278], ['snack_box','box',-11405,3950,17787,20,-80,0,-27,80,220,28,10], ['win_trophy','thing',-10745,3950,17707,10,-82,0,-55,82,200,55,382],
    ['pillow','thing',-11345,4920,18107,84,-310,1,-199,310,124,199,252], ['slippers','slip',-10445,3200,18507,150,-114,0,-147,114,76,147,564], ['chair_school','chair',-10885,3200,18567,164,-203,-2,-248,203,787,204,836],
    ['win_ball','thing',-11715,3200,18730,270,-119,1,-120,119,239,120,256], ['win_ball','thing',-11765,3200,18270,270,-119,2,-118,119,238,118,256], ['instant_noodles','bottle',-8865,3950,20463,200,-95,0,-74,120,135,74,480],
    ['bottle','bottle',-7845,3950,20473,180,-82,0,-38,62,241,38,306], ['pillow','thing',-7965,4920,20353,250,-310,1,-199,310,124,199,252], ['snack_box','box',-8845,3200,20243,240,-80,0,-28,80,220,28,10],
    ['bottle','bottle',-8905,3200,19993,180,-40,0,-27,40,213,42,278], ['desk_lamp','thing',-10845,3950,20733,145,-81,0,-112,81,424,76,616], ['magazine','paper',-9945,3950,20533,198,-105,0,-140,105,25,140,64],
    ['win_print','paper',-10705,4500,20869,183,-38,-38,2,38,38,7,2], ['pillow','thing',-11345,4920,20413,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-10405,3200,19963,350,-203,-2,-248,203,787,204,836],
    ['carton','box',-11655,3200,19830,282,-232,1,-174,232,322,174,196], ['bottle','bottle',-6595,4052,20740,270,-32,0,-33,32,219,33,340], ['snack_box','box',-6545,4052,20530,284,-80,0,-28,80,220,28,10],
    ['instant_noodles','bottle',-6445,4052,20760,300,-95,0,-74,120,135,74,480], ['win_print','paper',-6565,4500,20925,180,-105,-148,2,105,148,7,2], ['trash_bin','bin',-6495,3200,19970,270,-143,0,-142,143,310,144,452],
    ['broom','broom',-6415,3200,17675,300,-151,2,-103,151,975,45,296], ['dustpan','thing',-6595,3200,17735,0,-162,2,-147,162,833,170,297], ['laundry_basket','box',-7315,3200,17875,0,-233,0,-173,233,312,173,832],
    ['cup','bottle',-8425,750,7487,0,-41,0,-41,75,95,41,396], ['win_books','paper',-9285,750,7227,0,-130,0,-94,85,235,79,48], ['pillow','thing',-9305,1720,7587,86,-310,1,-199,310,124,199,252],
    ['chair_school','chair',-8805,0,8107,158,-203,-2,-248,203,787,204,836], ['magazine','paper',-11145,750,7447,12,-105,0,-140,105,25,140,64], ['magazine','paper',-11065,750,7467,340,-105,0,-140,105,25,140,64],
    ['desk_lamp','thing',-10485,750,7287,330,-81,0,-112,81,424,76,616], ['bottle','bottle',-11425,750,7307,0,-40,0,-27,40,213,42,278], ['win_print','paper',-11305,1220,7131,4,-40,-40,2,40,40,7,2],
    ['pillow','thing',-11365,1720,7587,90,-310,1,-199,310,124,199,252], ['win_books','paper',-8545,750,10263,180,-300,0,-93,357,239,80,128], ['desk_lamp','thing',-7865,750,10213,205,-81,0,-112,81,424,76,616],
    ['pen_pot','pot',-8045,750,10273,180,-58,0,-52,85,227,51,1018], ['magazine','paper',-8245,750,10013,184,-105,0,-140,105,25,140,64], ['cup','bottle',-8745,750,9993,180,-41,0,-41,75,95,41,396],
    ['pillow','thing',-9325,1720,9913,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-8395,0,9493,356,-203,-2,-248,203,787,204,836], ['tissue_box','box',-10825,750,10193,260,-118,0,-61,118,167,61,108],
    ['instant_noodles','bottle',-10845,750,9973,180,-95,0,-74,120,136,74,480], ['pillow','thing',-11345,1720,9913,96,-310,1,-199,310,124,199,252], ['chair_school','chair',-10335,0,9513,6,-203,-2,-248,203,787,203,836],
    ['win_guitar','thing',-11695,0,7350,60,-190,-12,-237,190,938,49,404], ['win_guitar','thing',-11765,0,8330,98,-190,-8,-155,190,954,49,404], ['magazine','paper',-9495,9,8770,310,-105,0,-140,105,25,140,64],
    ['cup','bottle',-9463,9,9057,310,-41,0,-41,75,95,41,396], ['trash_bin','bin',-6495,0,9490,270,-143,0,-142,143,310,144,452], ['umbrella_stand','thing',-6515,0,10200,270,-222,-9,-120,259,967,122,1454],
    ['instant_noodles','bottle',8685,3950,7307,0,-95,0,-74,120,135,74,480], ['instant_noodles','bottle',8785,3950,7447,40,-95,0,-74,120,135,74,480], ['instant_noodles','bottle',8705,4060,7307,70,-95,0,-74,120,135,74,480],
    ['bottle','bottle',7945,3950,7427,0,-32,0,-33,32,219,33,340], ['bottle','bottle',7845,3950,7307,0,-40,0,-27,40,213,42,278], ['bottle','bottle',7905,3950,7567,0,-82,0,-38,62,241,38,306],
    ['snack_box','box',8845,3950,7227,30,-80,0,-28,80,220,28,10], ['pillow','thing',8005,4920,7687,60,-310,1,-199,310,124,199,252], ['chair_school','chair',8525,3200,8167,140,-203,-2,-248,203,787,203,836],
    ['cup','bottle',9905,3950,7527,0,-41,0,-41,75,95,41,396], ['book_stack','paper',10885,3950,7287,12,-152,0,-151,152,56,204,136], ['pillow','thing',11345,4920,7647,40,-310,1,-199,310,124,199,252],
    ['book_stack','paper',9325,3950,10213,186,-148,-1,-124,114,300,100,104], ['book_stack','paper',9065,3950,10213,171,-107,0,-138,123,109,138,136], ['desk_lamp','thing',8445,3950,10193,120,-81,0,-112,81,424,76,616],
    ['snack_box','box',8705,3950,10193,180,-80,0,-27,80,220,28,10], ['magazine','paper',8885,3950,9973,210,-105,0,-140,105,25,140,64], ['magazine','paper',8805,3950,9993,166,-105,0,-140,105,25,140,64],
    ['tissue_box','box',8485,3950,9973,200,-118,0,-61,118,167,61,108], ['pillow','thing',7965,4920,9833,110,-310,1,-199,310,124,199,252], ['chair_school','chair',8905,3200,9393,20,-203,-2,-248,203,787,204,836],
    ['bottle','bottle',10525,3950,10093,180,-40,0,-27,40,213,42,278], ['instant_noodles','bottle',11365,3950,10033,190,-95,0,-74,120,135,74,480], ['pillow','thing',9965,4920,9913,84,-310,1,-199,310,124,199,252],
    ['chair_school','chair',10845,3200,9293,298,-203,-2,-248,203,787,203,836], ['bottle','bottle',9495,3200,9090,70,-40,0,-27,40,213,42,278], ['bottle','bottle',7945,3200,9150,90,-32,0,-33,32,219,33,340],
    ['bottle','bottle',10695,3200,8330,90,-82,0,-38,62,241,38,306], ['bottle','bottle',11395,3200,9050,10,-32,0,-33,32,219,33,340], ['snack_box','box',8495,3200,8450,57,-80,0,-28,80,220,28,10],
    ['slippers','slip',7545,3200,8900,250,-114,0,-147,114,76,147,564], ['slippers','slip',11495,3200,8300,60,-114,0,-147,114,76,147,564], ['carton','box',6595,3200,10110,86,-232,1,-174,232,322,174,196],
    ['carton','box',6585,3530,10090,99,-232,1,-174,232,322,174,196], ['carton','box',6605,3860,10130,76,-232,1,-174,232,322,174,196], ['carton','box',7095,3200,10110,104,-232,1,-174,232,322,174,196],
    ['parcel','box',7075,3530,10130,70,-187,1,-129,187,99,130,432], ['trash_bin','bin',6515,3200,9470,90,-143,0,-142,143,310,144,452], ['bottle','bottle',6755,3200,9550,90,-32,0,-33,32,219,33,340],
    ['instant_noodles','bottle',6775,3200,9370,60,-95,0,-74,120,136,74,480], ['laundry_basket','box',6615,3200,7355,10,-233,0,-173,233,312,173,832], ['win_books','paper',-8855,7150,21237,0,-360,0,-94,320,236,80,160],
    ['desk_lamp','thing',-9405,7150,21307,30,-81,0,-112,81,424,76,616], ['cup','bottle',-8445,7150,21507,0,-41,0,-41,75,95,41,396], ['win_print','paper',-8965,7720,21131,0,-460,-186,2,460,186,7,2],
    ['pillow','thing',-9325,8120,21587,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-8855,6400,22007,176,-203,-2,-248,203,787,203,836], ['win_books','paper',-10645,7150,21237,0,-210,0,-85,208,239,80,96],
    ['potted_plant','plant',-11405,7150,21307,0,-160,0,-159,165,755,159,484], ['pen_pot','pot',-11145,7150,21227,0,-58,0,-51,85,227,51,1018], ['magazine','paper',-10945,7150,21487,6,-105,0,-140,105,25,140,64],
    ['pillow','thing',-11365,8120,21587,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-10895,6400,22007,176,-203,-2,-248,203,787,203,836], ['win_books','paper',-8125,7150,24263,180,-260,0,-98,326,232,80,112],
    ['desk_lamp','thing',-8825,7150,24193,150,-81,0,-112,81,424,76,616], ['pen_pot','pot',-8625,7150,24273,180,-58,0,-51,85,227,51,1018], ['pen_pot','pot',-8705,7150,24193,220,-58,0,-51,85,227,51,1018],
    ['pillow','thing',-9325,8120,23913,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-8395,6400,23493,356,-203,-2,-248,203,787,203,836], ['tissue_box','box',-10825,7150,24193,270,-117,0,-61,117,167,61,108],
    ['cup','bottle',-9925,7150,24033,180,-41,0,-41,75,95,41,396], ['win_print','paper',-10805,7670,24369,183,-40,-40,2,40,40,7,2], ['pillow','thing',-11365,8120,23913,90,-310,1,-199,310,124,199,252],
    ['chair_school','chair',-10585,6400,23493,352,-203,-2,-248,203,787,204,836], ['trash_bin','bin',-6495,6400,23470,270,-143,0,-142,143,310,144,452], ['umbrella_stand','thing',-6515,6400,24200,270,-222,-9,-120,259,967,122,1454],
    ['potted_plant','plant',-11695,6400,23500,270,-418,0,-427,390,415,432,810], ['bottle','bottle',8765,7150,21347,0,-82,0,-38,62,241,38,306], ['bottle','bottle',8845,7150,21467,0,-40,0,-27,40,213,42,278],
    ['snack_box','box',7885,7150,21347,14,-80,0,-28,80,220,28,10], ['pillow','thing',7925,8120,21587,80,-310,1,-199,310,124,199,252], ['slippers','slip',8845,6400,22007,170,-114,0,-147,114,76,147,564],
    ['chair_school','chair',8445,6400,22087,164,-203,-2,-248,203,787,204,836], ['bucket','thing',10845,7150,21327,0,-157,0,-148,157,262,148,608], ['pillow','thing',9965,8120,21587,96,-310,1,-199,310,124,199,252],
    ['slippers','slip',10285,6400,21957,175,-114,0,-147,114,76,147,564], ['slippers','slip',10605,6400,21977,184,-114,0,-147,114,76,147,564], ['slippers','slip',10885,6400,21947,190,-114,0,-147,114,76,147,564],
    ['magazine','paper',9205,7150,24053,192,-105,0,-140,105,25,140,64], ['magazine','paper',8965,7150,24033,172,-105,0,-140,105,25,140,64], ['cup','bottle',8605,7150,24093,180,-41,0,-41,75,95,41,396],
    ['desk_lamp','thing',8425,7150,24213,150,-81,0,-112,81,424,76,616], ['instant_noodles','bottle',9385,7150,24193,180,-95,0,-74,120,136,74,480], ['pillow','thing',7925,8120,23913,92,-310,1,-199,310,124,199,252],
    ['chair_school','chair',8925,6400,23443,10,-203,-2,-248,203,787,203,836], ['cup','bottle',10415,6820,22810,0,-41,0,-41,75,95,41,396], ['cup','bottle',10995,6820,22630,0,-41,0,-41,75,95,41,396],
    ['bottle','bottle',10595,6820,22610,0,-40,0,-27,40,213,42,278], ['snack_box','box',10815,6820,22770,30,-80,0,-28,80,220,28,10], ['win_trophy','thing',10335,6820,22610,0,-74,0,-50,74,180,50,382],
    ['bucket','thing',11675,6400,23370,90,-157,0,-148,157,262,148,608], ['trash_bin','bin',6495,6400,23470,90,-143,0,-142,143,310,144,452], ['win_print','paper',7145,8120,21075,0,-370,-132,2,370,132,7,2],
    ['win_ball','thing',6545,6400,21275,90,-119,1,-120,119,239,120,256], ['umbrella_stand','thing',6515,6400,24200,90,-222,-9,-120,259,967,122,1454], ['slippers','slip',6915,6400,21330,355,-114,0,-147,114,76,147,564],
    ['slippers','slip',7115,6400,21330,2,-114,0,-147,114,76,147,564], ['slippers','slip',7315,6400,21330,358,-114,0,-147,114,76,147,564], ['slippers','slip',7495,6400,23050,275,-114,0,-147,114,76,147,564],
    ['slippers','slip',7515,6400,22730,266,-114,0,-147,114,76,147,564], ['win_books','paper',-10945,750,21237,0,-500,0,-91,460,235,80,208], ['desk_lamp','thing',-11465,750,21427,0,-81,0,-112,81,424,76,616],
    ['pen_pot','pot',-10445,750,21447,0,-58,0,-51,85,227,52,1018], ['pillow','thing',-11365,1720,21587,90,-310,1,-199,310,124,199,252], ['chair_school','chair',-10945,0,21847,180,-203,-2,-248,203,787,204,836],
    ['chair_school','chair',-10515,0,23445,0,-203,-2,-248,203,787,204,836], ['win_books','paper',-10195,741,24255,180,-220,0,-116,203,281,99,88], ['cup','bottle',-10075,741,23935,180,-41,0,-41,75,95,41,396],
    ['win_trophy','thing',-8755,1722,21185,0,-82,0,-55,82,200,55,382], ['win_trophy','thing',-8575,1722,21185,0,-70,0,-47,70,170,47,382], ['win_trophy','thing',-8395,1722,21185,0,-57,0,-39,57,140,38,382],
    ['carton','box',-8305,1320,24115,180,-232,1,-174,232,322,174,196], ['trash_bin','bin',-6495,0,23470,270,-143,0,-142,143,310,144,452], ['broom','broom',-6395,0,21175,270,-151,2,-103,151,975,45,296],
    ['mop_bucket','thing',-6635,0,21315,0,-198,0,-139,198,1260,147,964], ['snack_box','box',-11365,3950,28327,20,-80,0,-28,80,220,28,10], ['bottle','bottle',-10465,3950,28357,0,-32,0,-33,32,219,33,340],
    ['bottle','bottle',-11185,3950,28547,0,-40,0,-27,40,213,42,278], ['pillow','thing',-11285,4920,28587,70,-310,1,-199,310,124,199,252], ['pillow','thing',-10005,4920,28537,20,-310,1,-199,310,124,199,252],
    ['chair_school','chair',-10845,3200,29207,150,-203,-2,-248,203,787,203,836], ['pillow','thing',-9445,3650,31684,260,-310,1,-199,310,124,199,252], ['instant_noodles','bottle',-10185,3620,30420,0,-95,0,-74,120,136,74,480],
    ['instant_noodles','bottle',-10145,3620,30270,40,-95,0,-74,120,136,74,480], ['snack_box','box',-9785,3620,30420,12,-80,0,-27,80,220,27,10], ['bottle','bottle',-9545,3620,30290,0,-82,0,-38,62,241,38,306],
    ['cup','bottle',-9445,3620,30450,0,-41,0,-41,75,95,41,396], ['magazine','paper',-9905,3620,30250,22,-105,0,-140,105,25,140,64], ['magazine','paper',-8510,3200,29380,20,-105,0,-140,105,25,140,64],
    ['magazine','paper',-8474,3200,29457,330,-105,0,-140,105,25,140,64], ['pillow','thing',-11296,3340,31998,358,-310,1,-199,310,124,199,252], ['bottle','bottle',-6545,4052,31730,270,-32,0,-33,32,219,33,340],
    ['snack_box','box',-6545,4052,31930,290,-80,0,-28,80,220,27,10], ['trash_bin','bin',-6495,3200,31450,270,-143,0,-142,143,310,144,452], ['bottle','bottle',-6715,3200,31350,270,-40,0,-27,40,213,42,278],
    ['laundry_basket','box',-6895,3200,28375,0,-233,0,-173,233,312,173,832], ['win_books','paper',-10995,7150,28237,0,-525,0,-94,483,236,79,216], ['desk_lamp','thing',-10445,7150,28427,340,-81,0,-112,81,424,76,616],
    ['magazine','paper',-11045,7150,28507,0,-105,0,-140,105,25,140,64], ['cup','bottle',-11445,7150,28467,0,-41,0,-41,75,95,41,396], ['pillow','thing',-11365,8120,28587,90,-310,1,-199,310,124,199,252],
    ['chair_school','chair',-10895,6400,29007,176,-203,-2,-248,203,787,203,836], ['chair_school','chair',-11415,6400,31170,90,-203,-2,-248,203,787,203,836], ['pen_pot','pot',-10495,7141,30850,270,-58,0,-52,85,227,52,1018],
    ['chair_school','chair',-8015,6400,30730,356,-203,-2,-248,203,787,204,836], ['chair_school','chair',-8715,6400,30710,6,-203,-2,-248,203,787,204,836], ['chair_school','chair',-8345,6400,31770,178,-203,-2,-248,203,787,204,836],
    ['cup','bottle',-7945,7141,31420,0,-41,0,-41,75,95,41,396], ['magazine','paper',-7925,7141,31180,80,-105,0,-140,105,25,140,64], ['win_books','paper',-8365,6480,28295,0,-510,0,-113,468,259,95,224],
    ['win_books','paper',-8365,7063,28295,0,-510,0,-112,469,259,95,224], ['win_books','paper',-8365,7647,28295,0,-510,0,-111,471,259,95,224], ['win_trophy','thing',-8695,8230,28275,0,-82,0,-55,82,200,55,382],
    ['win_trophy','thing',-8465,8230,28275,0,-66,0,-44,66,160,44,382], ['carton','box',-8025,8230,28275,0,-232,1,-174,232,322,174,196], ['carton','box',-6615,6400,31870,270,-232,1,-174,232,322,174,196],
    ['carton','box',-6625,6730,31870,276,-232,1,-174,232,322,174,196], ['carton','box',-6595,6400,31370,266,-232,1,-174,232,322,174,196], ['potted_plant','plant',-7045,6400,28395,270,-418,0,-427,390,415,432,810],
    ['potted_plant','plant',-11655,6400,30250,270,-160,0,-159,165,755,159,484], ['trash_bin','bin',-6495,6400,30470,270,-143,0,-142,143,310,144,452], ['win_print','paper',-7395,8060,28075,0,-210,-297,2,210,297,7,2],
    ['chair_office_red','chair',9515,0,30410,274,-299,0,-299,299,932,298,2230], ['pen_pot','pot',8585,741,29870,90,-58,0,-52,85,227,52,1018], ['cup','bottle',9045,741,30110,90,-41,0,-41,75,95,41,396],
    ['carton','box',8675,80,28305,357,-232,1,-174,232,322,174,196], ['win_ball','thing',8095,1930,28305,0,-119,1,-120,119,239,120,256], ['carton','box',8695,1930,28305,5,-232,1,-174,232,322,174,196],
    ['win_guitar','thing',9145,1930,28325,0,-190,0,-50,190,965,64,404], ['win_print','paper',8595,1620,28517,0,-210,-90,0,210,90,4,12], ['magazine','paper',11035,420,29315,78,-105,0,-140,105,25,140,64],
    ['pillow','thing',10155,470,31634,90,-310,1,-199,310,124,199,252], ['win_trophy','thing',8285,1320,31804,180,-82,0,-55,82,200,55,382], ['potted_plant','plant',7785,1320,31804,180,-160,0,-159,165,755,159,484],
    ['trash_bin','bin',6495,0,30490,90,-143,0,-142,143,310,144,452], ['potted_plant','plant',11695,0,30870,90,-418,0,-427,390,415,432,810], ['broom','broom',6395,0,28155,90,-151,2,-103,151,975,45,296],
    ['chair_office_red','chair',-11275,0,26800,88,-299,0,-299,299,932,298,2230], ['pen_pot','pot',-10325,741,27270,270,-58,0,-51,85,227,52,1018], ['cup','bottle',-10735,741,26370,270,-41,0,-41,75,95,41,396],
    ['chair_school','chair',-8895,0,25575,180,-203,-2,-248,203,787,203,836], ['cup','bottle',-8305,741,25105,0,-41,0,-41,75,95,41,396], ['book_stack','paper',-9405,741,25105,8,-148,-1,-124,114,300,100,104],
    ['carton','box',-8935,1320,27595,183,-232,1,-174,232,322,174,196], ['book_stack','paper',-9415,1320,27595,194,-152,0,-151,152,56,204,136], ['helmet','thing',-9855,1320,27595,110,-123,0,-150,123,258,141,720],
    ['potted_plant','plant',-11645,0,25700,270,-418,0,-427,390,415,432,810], ['trash_bin','bin',-11015,0,26150,270,-143,0,-142,143,310,144,452]
    ]
  };
  /*END*/
})();
