/* 碧苑 — sinks (hands, face, teeth), mirror, toilet, public hair dryer. The shower is mini_shower.js. (owner: uses)
   BY.uses.urge 0..1 grows with every drink.   events: 'flush' ({x,y,z}) — the shower gets hot for a moment   'wash' (kind) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, R = BY.rt, U = BY.uses, L = BY.player, T = window.THREE, I = BY.items; if (!U || !I) return;

  U.css('.bu-low{left:50%;bottom:8%;transform:translateX(-50%);min-width:21em;text-align:center}.bu-low h2{margin:0 0 .2em}.bu-meter{height:.62em;border-radius:.35em;background:rgba(255,255,255,.16);overflow:hidden;margin-top:.7em}.bu-meter i{display:block;height:100%;width:100%;background:#f8c91a;transform:scaleX(0);transform-origin:left;transition:transform .12s}');

  /* ================= sink ================= */
  const brushTime = () => { const h = G.hour, k = h >= 5 && h < 11 ? 'am' : h >= 20 || h < 2 ? 'pm' : null; return k && I.has('toothbrush') && G.flags['brush_' + k] !== G.day ? k : null; };
  const sinkDo = () => brushTime() ? 'teeth' : U.energy < .4 ? 'face' : 'hands', SINK = { teeth: ['刷牙', 3.4], face: ['洗把臉', 1.9], hands: ['洗手', 1.7] };
  /* the long stone troughs: laundry by hand, free of charge, costs sweat */
  const trough = it => /trough|洗衣台|洗手槽/.test(it.id + (it.label || '')), byHand = it => trough(it) && I.has('laundry_dirty') && I.room('laundry_wet') > 0;
  const scrub = it => {
    const f = U.front(it), soap = I.has('detergent'), m = U.mode({ name: 'scrub', keepPointer: true, hurt: true, cam: U.view(f, { u: 0, v: it.y - f.y - .05, w: .95, h: .75 }, { fov: 50, tilt: 34 }), hints: [['ui_ok', '用力搓'], ['ui_back', '不洗了']], key: a => { if (a === 'ui_back') m.end('back'); else if (/ui_ok|attack|ui_left|ui_right|interact/.test(a)) rub(); }, down: () => rub() }); if (!m) return; let k = 0, last = -9, side = 1, done = false; const need = soap ? 9 : 14, p = { x: it.x, y: it.y - .06, z: it.z }, st = BY.gfx.particles ? BY.gfx.particles.stream('water') : null, bar = U.panel('<h2>手洗衣服</h2><div class="bu-body">' + (soap ? '洗衣精：有。水：冰的。' : '沒有洗衣精。只有意志力。') + '</div><div class="bu-meter"><i></i></div>', 'bu-card bu-in bu-low'), fill = bar.querySelector('i');
    U.snd('tap_on', it); U.loop('scrub', 'tap_run', it, { vol: .6 }); if (st) st.set([p.x, p.y + .16, p.z], [0, -1.2, 0], 26); U.anim('wash');
    U.script('scrub', async S => { S.onEnd(() => { U.loop('scrub', null); if (st) st.stop(); U.snd('tap_off', it); if (!m.ended) m.end('ok'); }); await S.until(() => done || m.ended, 60); });
    const rub = () => { if (done || G.t - last < .16) return; last = G.t; k++; side = -side; U.snd(k % 3 ? 'cloth' : 'squish', it, { vol: .5, rate: 1 + Math.random() * .3 }); BY.cam.kick(.5, side * .7); if (BY.gfx.particles) BY.gfx.particles.burst(soap ? 'foam' : 'water', [p.x + side * .08, p.y + .06, p.z], [side * .3, .5, 0], 5); if (k % 4 === 0) U.anim('wash'); fill.style.transform = 'scaleX(' + BY.sat(k / need).toFixed(3) + ')'; if (k < need) return; done = true; I.remove('laundry_dirty', 1); if (soap) I.remove('detergent', 1); I.add('laundry_wet', 1); U.addEnergy(-.05); U.addWet(.12); G.stat('handwash', 1); BY.emit('wash', 'clothes'); BY.emit('laundry', { id: it.id, type: 'sink', state: 'hand', who: 'me' }); U.help(soap ? '手洗完成。擰乾了，拿去{b:晾}或{b:烘}。你的手現在像阿嬤的手。' : '乾淨了……八成。拿去{b:晾}或{b:烘}。省了十塊，賺到兩條手臂。', 5); };
  };
  BY.use.on('sink', {
    label: it => byHand(it) ? '手洗衣服（免費）' : SINK[sinkDo()][0], use(it) {
      if (byHand(it)) return scrub(it);
      const what = sinkDo(), sec = SINK[what][1], f = U.front(it), m = U.mode({ name: 'sink', keepPointer: true, hurt: true, key: a => { if (a === 'ui_back') m.end('back'); } }); if (!m) return;
      U.script('sink', async S => {
        S.onEnd(() => { if (!m.ended) m.end('ok'); U.loop('sink', null); if (st) st.stop(); }); const p = { x: it.x + f.nx * .02, y: it.y - .02, z: it.z + f.nz * .02 }, st = BY.gfx.particles ? BY.gfx.particles.stream('water') : null; U.snd('tap_on', it); U.loop('sink', 'tap_run', it, { vol: .8 }); U.anim('wash'); const pitch = L.pitch; if (st) st.set([p.x, p.y + .12, p.z], [0, -1.2, 0], 26);
        if (what === 'teeth') { await S.wait(.4); U.loop('sink', null); if (st) st.set([0, -60, 0], [0, 0, 0], 0); for (let i = 0; i < 3; i++) { U.snd('brush_teeth', null, { rate: .95 + i * .06 }); if (BY.gfx.particles) BY.gfx.particles.burst('foam', [p.x, p.y + .25, p.z], [0, -.5, 0], 3); BY.cam.kick(i % 2 ? .5 : -.5, i % 2 ? 1 : -1); await S.wait(sec / 4); if (m.ended) return; } U.snd('splash', it, { vol: .4 }); G.flags['brush_' + (brushTime() || 'pm')] = G.day; U.addClean(.12); U.addEnergy(.05); U.toast('牙齒亮晶晶。媽媽會很欣慰。'); BY.emit('wash', 'teeth'); return; }
        await S.wait(.3); U.snd('wash_hands', null); if (what === 'face') { G.tween(.5, k => { L.pitch = BY.lerp(pitch, -.75, k); }, 'io'); await S.wait(.7); U.snd('splash', it, { vol: .6 }); if (BY.gfx.fx) BY.gfx.fx.wet = Math.max(BY.gfx.fx.wet || 0, .5); U.addEnergy(.09); U.addClean(.06); U.addWet(.1); await S.wait(.5); if (m.ended) return; U.toast('冷水打在臉上，靈魂回來了一點點。'); } else { await S.wait(.9); if (m.ended) return; U.addClean(.05); if (G.stat('hands') < 1) U.toast('洗手。內外夾弓大立腕。'); G.stat('hands', 1); } BY.emit('wash', what); await S.wait(.2); U.snd('tap_off', it);
      });
    }
  });

  /* ================= mirror: the camera stands behind the glass and looks at the player's own figure; the picture is flipped like a real mirror ================= */
  const looks = () => {
    const l = [], o = G.flags.outfit; if (U.stars() > 0) l.push('眼神飄忽，額頭冒汗。這張臉寫著「就是我」。'); if (U.wet > .5) l.push('頭髮貼在額頭上，像一隻被雨淋過的吐司。'); if (U.clean < .2) l.push('鏡子好像往後退了一步。該洗澡了。'); else if (U.clean > .85) l.push('乾淨得可以去拍洗髮精廣告。'); if (U.energy < .15) l.push('黑眼圈深到可以放錢。'); else if (U.energy > .85) l.push('精神好到有點可疑。'); if (L.hp < 40) l.push('有幾塊瘀青。比昨天多，比明天少。');
    if (o === 'pajamas') l.push('穿著睡衣站在公共場所，氣勢不減。'); if (o === 'hawaii') l.push('這件花襯衫讓整間浴室都度假了。'); if (o === 'captain') l.push('紅色背帶很挺。心虛也很明顯。'); if (o === 'pe') l.push('一身運動服，看起來隨時要去買飲料。'); if (BY.law && BY.law.demerits > 2) l.push('額頭上彷彿刻著「' + BY.law.demerits + ' 支記點」。'); if (!l.length) l.push('今天的你，跟昨天差不多。這很好。'); return l;
  };
  BY.use.on('mirror', {
    label: '照鏡子', use(it) { U.script('mirror', async S => {
      const b = L.body, H = BY.humans, f = U.front(it), cv = document.getElementById('c'); let fig = null, open = false, t = 0, said = 0; if (H && H.create) { try { fig = H.create({ seed: L.seed || 217, role: 'student', outfit: L.outfit, player: true }); } catch (e) { G.report('mirror', e); } }
      const out = () => { if (fig) { U.gone(fig.root); BY.gfx.untrack && BY.gfx.untrack(fig.root); fig.dispose && fig.dispose(); fig = null; } if (cv) cv.style.transform = ''; }; S.onEnd(() => { if (!open) out(); });
      /* the figure gets its clothes in the background: a few pictures, the first time longer. Whoever walks away meanwhile sees nothing */
      if (fig && H.preload && !fig.built) { const x = b.x, z = b.z; if (!await S.until(() => fig.built || Math.hypot(b.x - x, b.z - z) > .8, 2)) { out(); } if (Math.hypot(b.x - x, b.z - z) > .8) return; } if (G.state !== 'play' || U.act || L.locked) return;
      if (fig) { fig.root.position.set(b.x, b.y, b.z); fig.root.rotation.y = Math.atan2(it.x - b.x, it.z - b.z); U.scene(fig.root); fig.play && fig.play('idle'); BY.gfx.track && BY.gfx.track(fig.root, { y: 1 }); }
      const e = L.eyePos({}), gap = Math.hypot(e.x - it.x, e.z - it.z), ax = { x: it.x - f.nx * .02, z: it.z - f.nz * .02 }, cam = fig ? { pos: [ax.x + f.nx * .06, b.y + 1.5, ax.z + f.nz * .06], look: [b.x, b.y + 1.44, b.z], fov: gap < .9 ? 62 : 48, dur: .01 } : U.view(f, { u: 0, v: it.y - f.y, w: 1, h: .85 }, { fov: 45, shift: .12 });
      const m = U.menu({
        name: 'mirror', cam, title: '鏡子裡的你', sub: { uniform: '制服', hoodie: '帽 T', pe: '體育服', pajamas: '睡衣', hawaii: '夏威夷花襯衫', captain: '紅色值星帶（假的）' }[G.flags.outfit] || '制服', body: () => looks().slice(0, 3).join('<br>'), onEnd: out, update(dt) { t += dt; if (fig && fig.update) fig.update(dt); },
        list: () => [{ t: '整理頭髮', s: '用手沾水，抓一下', fn: () => { U.addClean(.02); U.snd('cloth', null, { vol: .4 }); if (fig && fig.play) fig.play('wave'); U.toast(U.pick(['左邊好多了。右邊放棄。', '很帥。真的。跟自己說不算說謊。', '越抓越像阿凱。'])); return true; } }, { t: '對自己喊話', s: said ? '再一次！' : '「你可以的！」', fn: () => { said++; const s = U.pick(['你可以的！一萬零五百算什麼！', '今天也要當一個有洗澡的人！', '我是 217！我不怕教官！', '加油！撐到星期五！']); U.sub('你', s, 2.6); U.safe(BY.audio, 'say', s, { seed: 217, role: 'student', mood: 'happy' }); if (fig && fig.play) fig.play('cheer'); if (said === 1) U.addEnergy(.05); L.noise = 1; const n = U.people(6)[0]; if (n) G.after(1.4, () => U.say(n, U.pick(['……你還好嗎？', '加油喔（退後）。', '對，你可以的。小聲一點也可以。']))); return true; } }, { t: '離開' }]
      }); if (!m) return; open = true; if (fig && cv) cv.style.transform = 'scaleX(-1)'; G.stat('mirror', 1);
    }); }
  });

  /* ================= toilet ================= */
  const GRAF = ['「到此一遊」——第 7 屆', '這扇門後面的人，請不要思考太久。', '沒有紙的人請唱歌，隔壁會懂。', '誰偷了我的洗髮精，頭髮會變綠。', '期末加油。——一個也在拉肚子的人', '往左看→ 往右看→ 你在看什麼？', '老K 的鞋子我認得。他在隔壁。', '217 永遠的神（字跡很像阿凱）', '請對準。阿姨也是人。', '人生就像這個門鎖，要稍微抬一下才會順。'];
  const paperless = async (S, it) => {
    const v = await S.of(U.choice('……沒有衛生紙。', [{ text: '小聲求救', value: 'help' }, { text: '拿公告紙湊合', value: 'paper', sub: '是「節約用水」那一張' }, { text: '假裝沒這回事', value: 'none' }])); if (v === 'help') { L.noise = 1; U.sub('你', '那個……隔壁有人嗎？可以借我衛生紙嗎？', 3); await S.wait(2.6); if (Math.random() < .75) { U.sub('隔壁間', U.pick(['……接好。下次記得帶。', '一張五十。……開玩笑的，拿去。', '你是 217 對不對，我認得你的拖鞋。']), 3.4); U.snd('paper', it); await S.wait(1.5); return .02; } U.sub('隔壁間', '……我也在等。', 3); await S.wait(1.6); return -.08; } if (v === 'paper') { U.snd('paper_tear', it); U.toast('有點刺。不過很環保。'); G.stat('notices', 1); return -.05; } U.toast('你決定把這件事帶進墳墓。'); return -.2;
  };
  /* standing: quick, no door, no secrets */
  const WALL = ['「向前一步，離文明更近一步。」', '「再靠近一點。阿姨會謝謝你。」', '「看前面。不要看手機。」手機在震動。', '「這裡沒有答案，但是有水聲。」', '「用完請沖水。它也想要有尊嚴。」', '（一隻壁虎。牠先看到你的。）'];
  const stand = it => {
    const f = { nx: Math.sin(it.ry || 0), nz: Math.cos(it.ry || 0) }, y = L.body.y, m = U.mode({ name: 'toilet', keepPointer: true, hurt: true, cam: { pos: [it.x + f.nx * .5, y + 1.56, it.z + f.nz * .5], look: [it.x - f.nx * .2, y + 1.42, it.z - f.nz * .2], fov: 56, dur: .5 }, key: a => { if (a === 'ui_back' && m.t > .4) m.end('back'); } }); if (!m) return;
    U.script('urinal', async S => { S.onEnd(() => { U.loop('urinal', null); if (!m.ended) m.end('ok'); }); await S.wait(.5); U.snd('zipper', null, { vol: .5 }); U.panel('<h2>牆上貼著</h2><div class="bu-body" style="font-size:1.1em">' + U.pick(WALL) + '</div>', 'bu-card bu-menu bu-in'); await S.wait(.5); if (m.ended) return; const was = U.urge || 0; U.loop('urinal', 'pour', { x: it.x, y: it.y, z: it.z }, { vol: .35 }); await S.wait(1.2 + was * 2.4); U.loop('urinal', null); if (m.ended) return; U.urge = 0; const n = U.people(3)[0]; if (n && Math.random() < .5) U.say(n, U.pick(['（兩個人都看著前面的牆壁）', '……嗨。', '今天天氣不錯。（看牆壁）'])); await S.wait(.5); U.snd('zipper', null, { vol: .5, rate: 1.15 }); await S.wait(.35); U.snd('flush', it, { vol: .7, rate: 1.2 }); BY.emit('flush', { x: it.x, y: it.y, z: it.z }); G.stat('flush', 1); if (was > .5) { U.addEnergy(.06); U.toast('世界突然變得很寬敞。'); } await S.wait(.3); });
  };
  BY.use.on('toilet', {
    label: it => ((U.urge || 0) > .7 ? '上廁所（很急！）' : /urinal|小便斗/.test(it.id + (it.label || '')) ? '上小號' : '上廁所'), use(it) {
      if (/urinal|小便斗/.test(it.id + (it.label || ''))) return stand(it); const squat = /蹲/.test(it.label || '') || /_wc_\w+_[123]$/.test(it.id);
      const f = { nx: Math.sin(it.ry || 0), nz: Math.cos(it.ry || 0) }, d = R.doorAt(it.x + f.nx * .8, it.z + f.nz * .8, L.body.y, 1.3), y = L.body.y; const m = U.mode({ name: 'toilet', keepPointer: false, cam: { pos: [it.x + f.nx * .1, y + (squat ? .66 : .86), it.z + f.nz * .1], look: [it.x + f.nx * 2, y + (squat ? .92 : .98), it.z + f.nz * 2], fov: 58, dur: .7 }, key: a => { if (a === 'ui_back' && m.t > .5) m.end('back'); } }); if (!m) return;
      U.script('toilet', async S => {
        S.onEnd(() => { if (!m.ended) m.end('ok'); }); if (d && d.isOpen && d.set) d.set(false, { by: 'player' }); await S.wait(.8); if (m.ended) return; U.snd('zipper', null, { vol: .5 }); const big = (U.urge || 0) < .35 ? Math.random() < .5 : Math.random() < .3; const c = U.panel('<h2>門上的字</h2><div class="bu-body" style="font-family:DFKai-SB,BiauKai,serif;font-size:1.15em">' + U.pick(GRAF) + '</div>', 'bu-card bu-menu bu-in'); await S.wait(1); U.snd(big ? 'drop' : 'pour', it, { vol: .4, rate: 1.1 }); await S.wait(big ? 2.2 : 1.4); if (m.ended) return; let cl = 0; if (big) { if (I.has('tissue')) { I.remove('tissue', 1); U.snd('paper_tear', null); await S.wait(.4); } else { c.remove(); m.end('ask'); const q = await paperless(S, it); cl = q; } }
        const was = U.urge || 0; U.urge = 0; if (cl) U.addClean(cl); U.snd('flush', it); BY.emit('flush', { x: it.x, y: it.y, z: it.z }); G.stat('flush', 1); if (was > .5) { U.addEnergy(.06); U.toast('世界突然變得很寬敞。'); } else if (squat && big && Math.random() < .4) U.toast('腳麻了。站起來的那一刻，你理解了老人家。'); if (!m.ended) await S.wait(.5);
        const h = G.hour; if (h > 6 && h < 22.6 && Math.random() < .3) G.after(1.2, () => { const p = R.usesOf('shower')[0]; const s = U.pick(['啊啊啊——燙！誰沖馬桶！！', '沖水先講一聲好不好！！', '我的背！！']); U.sub('隔壁淋浴間', s, 3); U.safe(BY.audio, 'say', s, { x: (p || it).x, y: it.y + 1, z: (p || it).z, seed: 77, role: 'student', mood: 'angry' }); });
      });
    }
  });
  const feed0 = U.feed; U.feed = (E, n, d) => { feed0(E, n, d); if (d && d.kind === 'drink') U.urge = Math.min(1, (U.urge || 0) + .16); };

  /* ================= public hair dryer ================= */
  BY.use.on('hairdryer', {
    label: it => { const C = BY.combat, mine = C && C.has && C.weapons && C.weapons.hairdryer && C.has('hairdryer'), dry = (U.wet || 0) < .06; it.hold = dry && !mine ? .9 : 0; return it.gone ? '空的吹風機架' : !dry ? '吹頭髮（按住）' : mine ? '把吹風機放回去' : '借走吹風機（不太好吧）'; }, can: it => it.gone && !(BY.combat && BY.combat.has && BY.combat.has('hairdryer')) ? '有人借走了。八成是你。' : true,
    use(it) {
      const C = BY.combat; if ((U.wet || 0) < .06) { if (C && C.has && C.weapons && C.weapons.hairdryer) { if (C.has('hairdryer')) { C.take('hairdryer'); it.gone = 0; U.snd('plug', it); U.good('return', 1, '把吹風機放回去了'); U.toast('放回去了。沒有人看到，除了你的良心。'); } else { C.give('hairdryer'); it.gone = 1; U.snd('plug', it); U.crime('theft', it, 1); G.stat('stolen', 1); U.help('你「借」走了公用吹風機。風很大。', 4); } } return; }
      U.script('dryhair', async S => { S.onEnd(() => { U.loop('dryhair', null); U.snd('hairdryer_off', it); }); U.snd('hairdryer_on', it); U.hold('hairdryer'); S.onEnd(() => U.hold(null)); const x = L.body.x, z = L.body.z; let n = 0; await S.until(() => { const dt = G.dt; if (!(BY.input.down('interact')) || Math.hypot(L.body.x - x, L.body.z - z) > .9 || L.locked) return true; U.loop('dryhair', 'hairdryer', it, { vol: .9 }); U.dry(dt * .17); BY.cam.shake(.05, .1); n += dt; if (n > .3) { n = 0; if (BY.gfx.particles) { const e = L.eyePos({}), d = L.lookDir({}); BY.gfx.particles.burst('water', [e.x + d.x * .4, e.y - .05, e.z + d.z * .4], [d.x, .3, d.z], 2); } } return U.wet <= .01; }, 14); if (U.wet <= .02) { U.wet = 0; U.buff('fresh', 240); U.toast('蓬鬆。像一朵有學歷的蒲公英。'); G.stat('dried', 1); BY.emit('wash', 'dry'); } });
    }
  });
  G.system('use_bath', 55, { reset() { for (const it of R.usesOf('hairdryer')) it.gone = 0; }, save: () => ({ g: R.usesOf('hairdryer').filter(i => i.gone).map(i => i.id) }), load(o) { for (const id of o.g || []) { const it = R.useItem(id); if (it) it.gone = 1; } } }); BY.on('day', () => { for (const it of R.usesOf('hairdryer')) if (!(BY.combat && BY.combat.has && BY.combat.has('hairdryer'))) it.gone = 0; });
})();
