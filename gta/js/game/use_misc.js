/* 碧苑 — small things: bins and recycling, the card reader of the front door, fire alarm, telephone, extinguisher and bike fallbacks. (owner: uses)
   BY.reader.state(it) -> {armed, err, ok}      .swipe(it) .button(it) .star(it)      A reader is one interactable (type 'card') or two (one of them with button:true or 按鈕/感應鈕/button in its label or id)
        optional fields: door = id of the door it opens (else the nearest door within 4 m)
   BY.phoneLine.call(name)      the fixed telephone
   events: 'recycle' ({id, n, money})   'trash' ({id, n})   'card' (id, 'ok'|'fail'|'button'|'reset')   'fire_alarm' (interactable) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, R = BY.rt, U = BY.uses, L = BY.player, I = BY.items; if (!U || !I) return;

  /* ================= bins ================= */
  const REC = ['e_can', 'e_pet', 'e_brik'], isRec = it => it.recycle || /回收|recycl/i.test((it.label || '') + it.id) || !(isRec.any === undefined ? isRec.any = R.usesOf('trash').some(q => q.recycle || /回收|recycl/i.test((q.label || '') + q.id)) : isRec.any), junk = () => I.list('trash'), n_ = l => l.reduce((a, q) => a + q.count, 0);
  const FIND = [['一張寫著「我會早起」的紙條。日期是去年。'], ['半包洋芋片。……你看了它很久，放下了。'], ['三隻左腳的襪子。'], ['一張 98 分的考卷，旁邊寫「還是不行」。'], ['一張發票。沒中。你也沒中。'], ['泡麵調味包，沒拆過。人生就是這樣錯過的。'], ['有一隻蟑螂。你們互相點了點頭。']];
  BY.use.on('trash', {
    label: it => { const l = junk(), n = n_(l), r = l.filter(q => REC.indexOf(q.name) >= 0).reduce((a, q) => a + q.count, 0); return n ? (isRec(it) && r ? '回收瓶罐（' + r + '）' : '丟垃圾（' + n + '）') : '翻垃圾桶'; }, can: it => n_(junk()) || U.hours() - (it._dug || -99) > 2 ? true : '已經翻過了。給自己留一點尊嚴',
    use(it) {
      const l = junk(), rec = isRec(it); if (n_(l)) return void U.script('trash', async S => {
        let k = 0, pay = 0, n = 0; const top = { x: it.x, y: it.y + .12, z: it.z }; U.snd('hit_plastic', it, { vol: .4 }); for (const q of l) { const good = REC.indexOf(q.name) >= 0; I.remove(q.name, q.count); n += q.count; if (good && rec) pay += q.count; for (let i = 0; i < q.count && k < 6; i++, k++) { let o = null; try { o = I.mesh(q.name); } catch (e) { } U.anim('throw'); if (o) U.toss(S, o, top, .42).then(() => U.snd(q.name === 'e_can' ? 'can_drop' : q.name === 'e_pet' ? 'bottle_drop' : 'trash', it), () => { }); else U.snd('trash', it, { delay: .3 }); await S.wait(.13); } } await S.wait(.45);
        if (pay) { G.earn(pay, '資源回收'); G.stat('recycled', pay); BY.emit('recycle', { id: it.id, n: pay, money: pay }); /* tips and ranks: side_recycle.js does it better when it is there */ const side = BY.side && BY.side.recycle; if (!side && !G.flags.tip_rec) { G.flags.tip_rec = 1; U.help('回收一個瓶罐 {money:1}。走廊、中庭到處都是，彎腰就有。', 6); } if (!side && G.stat('recycled') >= 50 && !G.flags.rec50) { G.flags.rec50 = 1; U.good('recycle', 2, '環保小尖兵'); U.note({ title: '環保小尖兵', text: '回收滿 50 個。阿姨送你一條毛巾。', icon: 'trash', sec: 6 }); if (I.D.towel) I.add('towel', 1); } } if (n > pay) { G.stat('trashed', n - pay); BY.emit('trash', { id: it.id, n: n - pay }); if (!pay) U.good('clean', 0); } });
      it._dug = U.hours(); U.anim('grab'); U.script('dig', async S => { L.lock('dig'); S.onEnd(() => L.unlock('dig')); for (let i = 0; i < 3; i++) { U.snd(i % 2 ? 'bag' : 'junk_fall', it, { vol: .4 }); BY.cam.kick(-2, U.rnd(-2, 2)); await S.wait(.42); } U.addClean(-.05); const r = Math.random(); if (r < .45) { const n = 1 + Math.floor(Math.random() * 3), a = U.pick(REC); const k = I.add(a, n); U.toast(k ? '挖到 ' + k + ' 個' + I.D[a].label + '。可以賣錢。' : '有瓶罐，但是手上拿不下了。'); } else if (r < .52) { const n = U.pick([1, 5, 5, 10]); G.earn(n, '垃圾桶裡的零錢'); } else U.toast(U.pick(FIND)[0], 3.4); const p = U.people(5)[0]; if (p) U.say(p, U.pick(['……同學，你還好嗎？', '需要我請你吃東西嗎？', '那是我剛剛丟的。', '（假裝沒看到）'])); });
    }
  });

  /* ================= card reader: 請先刷感應鈕 → then the card ; 誤觸按鈕會無法通行，請按＊鍵後重新刷卡 ================= */
  const S0 = {}; const RD = BY.reader = {}; const isBtn = it => !!(it.button || /button|感應鈕|按鈕/i.test(it.id + ' ' + (it.label || ''))), others = it => R.near(it.x, it.y, it.z, 1.3, 'card').filter(q => q !== it), pair = it => others(it).some(q => isBtn(q) !== isBtn(it)), key = it => it.door || Math.round(it.x / 1.6) + ',' + Math.round(it.z / 1.6) + ',' + Math.round(it.y / 2);
  const st = RD.state = it => { const l = [it].concat(others(it)).map(key).sort(); return S0[l[0]] || (S0[l[0]] = { armed: -9, err: false, ok: 0, fail: 0 }); }, WIN = 6, armed = s => G.t - s.armed < WIN;
  const doorOf = it => { if (it.door) return R.door(it.door); let b = null, bd = 4; for (const d of R.doors.values()) { if (Math.abs(d.e.y - (it.y - 1.2)) > 1.4) continue; const q = Math.hypot(d.x - it.x, d.z - it.z) - (/front|大門|main/.test(d.id + (d.e.label || '')) ? 2 : 0); if (q < bd) { bd = q; b = d; } } return b; };
  /* small light on the reader: amber waiting, green ok, red no */
  let led = null, ledT = 0; const light = (it, col, sec) => { if (!led) led = U.glow(.09, .09, 0xffffff, .9, U.softMap()); led.material.color.setHex(col); led.position.set(it.x + Math.sin(it.ry || 0) * .035, it.y + .03, it.z + Math.cos(it.ry || 0) * .035); led.rotation.y = it.ry || 0; if (!led.parent) U.scene(led); ledT = sec; };
  const hasCard = () => I.has('card') || !G.flags.bill;
  RD.button = function (it) { const s = st(it); U.anim('press'); U.snd('card_button', it); if (s.err) { U.snd('card_fail', it, { delay: .15 }); light(it, 0xff3020, .6); U.toast('逼逼。要先按 ＊ 鍵。'); return; } if (armed(s)) { s.err = true; s.armed = -9; U.snd('card_fail', it, { delay: .15 }); light(it, 0xff3020, 1.2); U.help('「誤觸按鈕會無法通行，請按 {b:＊} 鍵後重新刷卡。」', 5); BY.emit('card', it.id, 'fail'); return; } s.armed = G.t; light(it, 0xffb020, WIN); BY.emit('card', it.id, 'button'); };
  RD.star = function (it) { const s = st(it); U.anim('press'); U.snd('keypad', it); s.err = false; s.armed = -9; light(it, 0xff3020, .4); BY.emit('card', it.id, 'reset'); U.toast('重設好了。先按感應鈕，再刷卡。'); };
  RD.swipe = function (it) {
    const s = st(it); if (!hasCard()) { U.snd('card_fail', it); U.toast('感應卡不在身上。櫃台可以補辦，一百塊。'); return; } U.script('card', async S => {
      U.hold('card'); S.onEnd(() => U.hold(null)); U.anim('swipe'); await S.wait(.28); if (s.err || !armed(s)) { s.fail++; U.snd('card_fail', it); light(it, 0xff3020, 1.2); BY.emit('card', it.id, 'fail'); U.help(s.err ? '機器在鬧脾氣。先按 {b:＊} 鍵。' : s.armed < 0 ? '逼——。牌子上寫：「請{b:先按感應鈕} →」，再刷卡。' : '太慢了，感應鈕的燈已經熄了。再按一次。', 5); if (s.fail === 3) { const n = U.people(5)[0]; if (n) U.say(n, U.pick(['先按鈕，再刷卡啦。', '大家第一天都這樣。', '你慢慢來，我不急（很急）。'])); } await S.wait(.4); return; }
      s.armed = -9; s.ok++; s.fail = 0; G.stat('card_ok', 1); U.snd('card_ok', it); light(it, 0x30ff60, 1.6); BY.emit('card', it.id, 'ok'); const d = doorOf(it); await S.wait(.2); if (d) { U.snd('card_lock', { x: d.x, y: d.y, z: d.z }); d.locked = false; if (!d.isOpen) d.set(true, { by: 'player' }); relock.push(d); } await S.wait(.4);
    });
  };
  const relock = []; const lockTick = () => { for (let i = relock.length - 1; i >= 0; i--) { const d = relock[i]; if (!d.isOpen && d.k === 0) { if (d.e.locked) d.locked = true; relock.splice(i, 1); } } };
  /* somebody who knows how it works does both with one long press */
  const both = it => { const s = st(it); return U.script('card2', async S => { if (!armed(s)) RD.button(it); await S.wait(.32); RD.swipe(it); }); }, pro = () => (G.stats.card_ok || 0) >= 3;
  BY.use.on('card', {
    label(it) { const s = st(it); it.hold = 0; if (s.err) return '按 ＊ 鍵重設'; if (isBtn(it) && pair(it)) return armed(s) ? '感應鈕（亮著）' : '按感應鈕'; if (pair(it)) return '刷卡'; if (armed(s)) return '刷卡'; if (pro()) { it.hold = .45; return '按鈕、刷卡（一氣呵成）'; } return s.fail || G.flags.tip_card ? '按感應鈕' : '刷卡'; },
    can: it => U.quest(it) ? false : true, use(it) { const s = st(it); if (s.err) return RD.star(it); if (isBtn(it) && pair(it)) return RD.button(it); if (pair(it)) return RD.swipe(it); if (armed(s)) return RD.swipe(it); if (pro()) return void both(it); if (s.fail || G.flags.tip_card) return RD.button(it); G.flags.tip_card = 1; RD.swipe(it); }
  });

  /* ================= fire alarm: glass, button, consequences ================= */
  let lastBell = -99; const alarm = { label: '敲破玻璃按警鈴（長按）', hold: 1.3, can: () => BY.law && G.t - lastBell < 40 ? '已經在響了。整棟都知道了' : true, use(it) { lastBell = G.t; U.snd('glass_break', it); BY.cam.shake(.4, .3); if (BY.gfx.particles) BY.gfx.particles.burst('paper', [it.x, it.y, it.z], [Math.sin(it.ry || 0), .4, Math.cos(it.ry || 0)], 18, { size: .2, life: .5, color: [.78, .88, .92] }); G.stat('fire', 1); BY.emit('fire_alarm', it); if (BY.law && BY.law.alarm) U.safe(BY.law, 'alarm', 'fire', { x: it.x, y: it.y, z: it.z, by: 'player' }); else U.crime('fire', it, 1); G.after(1.2, () => U.comment('fire', { force: true, r: 9 })); } }; for (const t of ['alarm', 'fire_alarm', 'firealarm']) BY.use.on(t, alarm); U.fireAlarm = it => { const c = alarm.can(); if (c !== true) { U.toast(c); return false; } alarm.use(it); return true; };

  /* ================= telephone ================= */
  const PH = BY.phoneLine = {}; const LINES = [
    { t: '打給媽媽', on: () => G.day - (G.flags.momcall || -9) >= 3, no: '這幾天打過了，再打她會坐車來', async fn(S) { G.flags.momcall = G.day; for (const [w, x] of [['媽媽', '喂？……你怎麼用市話打？手機又忘記繳錢？'], ['你', '沒有啦……就想說打一下。'], ['媽媽', '缺錢喔。'], ['你', '……對。'], ['媽媽', '匯兩百給你。衣服要晾，澡要洗，不要跟人家打架。有打架嗎？'], ['你', '沒有。（這週。）']]) { U.sub(w, x, Math.max(2, x.length * .15)); U.safe(BY.audio, 'say', x, { seed: w === '你' ? 217 : 9001, role: w === '你' ? 'student' : 'staff', vol: .8 }); await S.wait(Math.max(2, x.length * .15) + .1); } G.earn(200, '媽媽'); U.addEnergy(.1); } },
    { t: '打內線 112（舍長室）', async fn(S) { U.sub('老K', '舍長室。……喂？……喂？……我聽得到你在呼吸。', 3.4); await S.wait(3.2); const v = await S.of(U.choice('要說什麼？', [{ text: '「請問有賣雞排嗎？」', value: 1 }, { text: '「你的拖鞋很吵。」', value: 2 }, { text: '（掛掉）', value: 0 }])); if (!v) return; U.sub('老K', v === 1 ? '……有。你過來，我幫你炸。217 對不對？' : '……你給我站在電話旁邊，不要動。', 3.2); await S.wait(1.4); U.crime('noise', L.body, 1.4); } },
    { t: '點一首歌給全棟聽', on: () => G.flags.dedic !== G.day, no: '今天點過了。大家還在恢復', async fn(S) { G.flags.dedic = G.day; U.sub('總機', '校園廣播。請問要點什麼歌，送給誰？', 3); await S.wait(2.8); const v = await S.of(U.choice('送給……', [{ text: '還沒醒的人', value: '還沒醒的人' }, { text: '那台吃錢的販賣機', value: '那台吃錢的販賣機' }, { text: '雷教官', value: '雷教官' }])); if (!v) return; if (BY.law && BY.law.pa) U.safe(BY.law, 'pa', '以下這首歌，由 217 的同學，送給' + v + '。'); await S.wait(1); if (BY.audio && BY.audio.radio) U.safe(BY.audio.radio, 'play', Math.floor(Math.random() * 3)); if (v === '雷教官') G.after(5, () => { U.sub('雷教官', '誰點的！！……音量再大一點。', 3); }); G.stat('songs', 1); } },
    { t: '訂披薩', async fn(S) { U.sub('披薩店', '您好……碧苑喔？你們的大門有人進得去嗎？上次外送員在感應鈕前面站到披薩涼掉。', 5); await S.wait(4.6); U.sub('你', '……沒關係，謝謝。', 1.8); await S.wait(1.5); } },
    { t: '打回自己的寢室', async fn(S) { U.snd('phone_dial', null); await S.wait(1.6); U.sub('阿凱', '喂，217，現在沒有人在。', 2.4); await S.wait(2.3); U.sub('你', '你就是人。', 1.4); await S.wait(1.4); U.sub('阿凱', '那你就知道我在忙。', 2); await S.wait(1.8); } }
  ];
  /* the inside line of the officers' room can speak to the whole house */
  const CAP = ['c1', 'c2', 'c3'], INNER = [
    { t: '全棟廣播：「全體中隊長到中庭集合」', s: '捏著鼻子講，比較像', on: () => G.flags.pa_all !== G.day, no: '今天廣播過了，他們還在生氣', async fn(S) { G.flags.pa_all = G.day; const x = '全體中隊長，立刻到中庭集合。重複，立刻。'; U.sub('你', '（捏著鼻子）' + x, 3); U.safe(BY.audio, 'say', x, { seed: 217, role: 'student' }); await S.wait(2.2); U.safe(BY.law, 'pa', x); G.stat('pranks', 1); const m = R.mark('atrium_center') || { x: 0, y: L.body.y, z: 12.4 }, Q = BY.guards; if (Q && Q.get && Q.send) CAP.forEach((id, i) => { const g = U.safe(Q, 'get', id); if (g && !g.taken && !g.active) U.safe(Q, 'send', id, { x: m.x + (i - 1) * 1.3, y: m.y, z: m.z + i * .5 }, U.pick(['集合？現在？', '收到！', '……誰講的？'])); }); G.after(55, () => { if (G.state === 'play') U.safe(BY.law, 'radio', '阿傑', '……所以，是誰叫我們集合的？'); }); } },
    { t: '全棟廣播：「今天熱水到十一點半」', s: '真的會有人去開鍋爐', on: () => G.flags.hotlate !== G.day && G.hour >= 17 && G.hour < 22.6, no: '傍晚以後說才有人信', async fn(S) { G.flags.hotlate = G.day; const x = '各位同學，今天熱水延長到十一點半。重複，十一點半。'; U.sub('你', '（用很官方的聲音）' + x, 3.4); await S.wait(2.6); U.safe(BY.law, 'pa', x); G.stat('pranks', 1); U.good('hot', 1); await S.wait(3); U.snd('crowd_cheer', { x: 0, y: L.body.y + 1, z: 14 }, { vol: .8 }); U.toast('整棟樓都在歡呼。鍋爐阿伯真的信了。', 3.4); } },
    { t: '打給總務處', async fn(S) { U.sub('總務處', '您好，總務處。……熱水器？……電梯？……好的，您前面還有兩百一十六位。', 5); await S.wait(4.8); U.sub('你', '我可以等。', 1.6); await S.wait(1.5); U.sub('總務處', '（嘟嘟嘟嘟嘟）', 1.8); await S.wait(1.2); } }
  ], inner = it => /內線|_111_phone/.test(it.id + (it.label || '')), linesOf = it => inner(it) ? INNER.concat(LINES.filter(q => /寢室|舍長/.test(q.t))) : LINES;
  BY.on('money', (m, n, why) => { if (n >= 200 && /媽/.test(why || '')) G.flags.momcall = G.day; }); /* what mum sends to the mobile phone counts here too */
  PH.call = (t, it) => { const q = LINES.concat(INNER).find(x => x.t.indexOf(t) >= 0); if (q) dial(q, it || L.body); return !!q; };
  const dial = (q, it, m) => U.script('phone', async S => { S.onEnd(() => { U.snd('phone_hang', it); U.hold(null); L.unlock('phone_line'); if (m && !m.ended) m.end('ok'); }); L.lock('phone_line', { look: false }); U.snd('phone_pick', it); await S.wait(.4); U.snd('phone_dial', it); await S.wait(1.1); await q.fn(S); });
  BY.use.on('phone', { label: it => it.label || '電話', use(it) { G.stat('phonecalls', 1); U.menu({ name: 'phone', title: it.label || '電話', sub: inner(it) ? '牆上貼著：非公務請勿使用。這是公務，你的公務' : '通話費由宿舍支付（請長話短說）', body: '話筒上黏著一張貼紙：<b>「不要亂按 9」</b>。', list: () => linesOf(it).map(q => { const on = q.on ? q.on() : true; return { t: q.t, s: on ? q.s || '' : q.no, off: !on, fn: m => { m.busy = true; m.hide(true); m.end('ok'); dial(q, it); } }; }).concat([{ t: '按 9', fn: () => { U.snd('deskphone_ring', it); G.after(1.2, () => U.sub('電話', '「您所按的號碼，是 9。」', 3)); return true; } }, { t: '掛掉' }]) }); } });

  /* ================= fallbacks for types that belong to combat and vehicles ================= */
  G.system('use_misc', 55, {
    init() {
      const h = BY.use.h, C = () => BY.combat; if (!h.extinguisher || !h.extinguisher.use) BY.use.on('extinguisher', { label: it => it.gone ? '空的滅火器架' : '拿滅火器', can: it => !it.gone, use(it) { if (C() && C().give) { C().give('extinguisher', 100, { select: true }); it.gone = 1; U.snd('metal_crash', it, { vol: .3 }); } } });
      if (!h.bike || !h.bike.use) BY.use.on('bike', { label: '腳踏車', can: () => '鎖住了' , use() { } });
    },
    reset() { for (const k in S0) delete S0[k]; relock.length = 0; if (led) U.gone(led); lastBell = -99; for (const it of R.uses) { delete it._dug; if (it.type === 'extinguisher') it.gone = 0; } isRec.any = undefined; L.hidden = null; },
    update(dt) { if (relock.length) lockTick(); if (led && led.parent) { ledT -= dt; led.material.opacity = Math.min(.9, ledT * 3); if (ledT <= 0) U.gone(led); } }
  });
  BY.on('hide', h => { L.hidden = h || null; });
})();
