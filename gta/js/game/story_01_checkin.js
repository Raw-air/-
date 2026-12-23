/* 碧苑 — chapter 1: 新生報到 (arrival, card reader, bill at the counter, room 217). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  const N = { reward: 100, time: 300, calls: [16, 38, 66], openAfter: 84, runHear: 7, caseSlow: .16 };
  const T = {
    title: '新生報到', brief: '拖著行李箱走進碧苑。先按感應鈕，再刷卡。順序很重要，人生也是。',
    momMsg: ['到了沒？五百塊省著點花。', '記得跟管理員阿姨問好。你這張臉不笑很像來收租的。'], me0: '……好。先笑一下。',
    move: '{key:move} 走路　{key:look} 看四周　{key:sprint} 跑步', caseHelp: '你拖著行李箱。{key:drop} 放下，{key:attack} 丟出去——裡面有你媽摺的衣服，自己想清楚。',
    toGate: '走到{b:大門}', gate: '進門：先按{b:感應鈕}，再{b:刷卡}', gateHelp: '報到通知單裡夾著一張{b:臨時卡}。門旁邊有一個按鈕和一台讀卡機：看著它，按 {key:interact}。', btn: '按感應鈕', card: '刷卡', cardFirst: '嗶嗶嗶——（它不認識你。）', okBtn: '嗶。讀卡機亮了。現在刷卡。', slow: '嗶——（太慢了，燈又暗了。）',
    aunt1: '先按那個鈕！……不是，是鈕，不是門！', aunt2: '對，先按鈕，再刷卡。每年開學都要教六百次。', aunt3: '好啦好啦，阿姨幫你開。你這樣以後門禁怎麼辦喔。',
    toCounter: '去{b:櫃台}報到', counterHelp: '跟人講話也是 {key:interact}。',
    desk: [
      ['aunt', '行李箱左前輪卡住了喔？從外面坡道就聽到了。'], ['me', '阿姨好，我是新來的，住……'], ['aunt', '217。怕冷，睡覺踢被子，媽媽昨天打來三次。', { mood: 'happy' }],
      ['me', '……我媽有跟妳說我的名字嗎？'], ['aunt', '有。可是住久了大家都叫房號，省事。217，這裡簽名。']
    ],
    desk2: [
      ['aunt', '臨時卡還我。鑰匙一把，掉了賠一百。感應卡一張，掉了也賠一百。面子掉了去失物招領找，那個免費。'], ['aunt', '住宿費五千五，保證金五千，{b:第七天}以前繳清。包水包電。'], ['me', '所以一共一萬零五百。我身上有……五百。'],
      ['aunt', '還差一萬。阿姨當會計三十年，這題我會。']
    ],
    q: '你要怎麼回？', a: [['可以分期嗎？', 'split'], ['阿姨，妳今天氣色真好。', 'nice'], ['我會自己賺！', 'work']],
    r: { split: [['aunt', '可以啊。分一期。']], nice: [['aunt', '我知道。五千五，加五千。', { mood: 'happy' }]], work: [['aunt', '上一個這樣講的，後來留下來當{b:舍長}了。你自己想清楚。']] },
    desk3: [['aunt', '樓上那些幹部常常缺人手，做事就有錢。樓梯在籃球場那邊，217 在二樓西側。'], ['aunt', '走路不要用跑的。一樓那個中隊長，耳朵比貓好。']],
    bill: ['碧苑住宿費繳費單', '住宿費 5,500 ＋ 保證金 5,000\n期限：第 7 天。包水包電，不包早餐。'], keyNote: ['拿到了', '217 的鑰匙和感應卡。掉一樣賠一百，兩樣都掉就不要上樓了。'],
    up: '上{b:二樓}，找到 {b:217 室}', upHelp: '左下角是小地圖，黃線會帶路。{key:map} 打開大地圖。',
    jieRun: ['嗶——！走廊不要跑！……樓梯也不要！……呼吸小聲一點！', '很好。就是這樣。用走的。人類本來就會走。'], jieWalk: ['新生？用走的。很好。', '你是我今天看到第一個會走路的人。217 往上，西側。'], jieHit: '你剛剛……用行李箱對付我？好，我寫下來。「217，行李箱」。',
    door: '用鑰匙開門', doorText: '打開 {b:217} 的門',
    room: [
      ['akai', '等一下等一下等一下……好，死了。我死了。', { nolook: true }], ['me', '……你好，我是新室友。'], ['akai', '喔！你就是那個不會打呼的，對不對？拜託說是。'], ['me', '我媽說會。'],
      ['akai', '沒關係，大熊也會。你們可以合唱。'], ['bear', '嗨。我打呼很小聲的。教練說，只有隔壁棟聽得到。', { mood: 'happy' }],
      ['an', '你、你好，我是小安。熱水到十點半，門禁十一點，曬衣場十一點以後開門會叫，舍長叫老K，還有——'], ['an', '不要相信阿凱。'], ['akai', '欸！'],
      ['akai', '你看那面牆。那不是牆，是{b:糧倉}。三十二碗。動我的電腦可以；動我的泡麵，我會變成另外一個人。', { anim: 'point' }]
    ],
    bash: [['bear', '你的行李箱……怎麼像從四樓下來的？'], ['me', '它自己想下來的。']], noBash: [['bear', '你行李箱提這麼穩，以後搬冰箱找你。']],
    room2: [['me', '我現在有一個行李箱、五百塊，還有一張一萬零五百的帳單。'], ['bear', '喔……我們精神上支持你。'], ['akai', '缺錢？碧苑什麼工作都有，腿長就好。來，見面禮。', { anim: 'give' }]],
    gift: ['藍白拖（左腳）', '近身拍，或瞄準 {key:aim} 丟出去。丟完記得撿回來，它只有一隻。'],
    room3: [['me', '……只有左腳？'], ['akai', '右腳上學期丟出去了。丟得很準。就是沒有回來。'], ['an', '他丟到教官。'], ['akai', '這件事我們寢室不討論。']],
    post: '217 新來的，行李箱左前輪卡住，從大門響到二樓。我整棟都認識他了，只是還沒看過他。'
  };

  BY.missions.def({
    id: 'm01', no: 1, auto: true, title: T.title, brief: T.brief, start: 'plaza', reward: N.reward, post: { text: T.post, by: '二樓西側受害者', likes: 87 },
    medals: { time: N.time, clean: { t: '行李箱一次都沒有摔到', f: A => !A.d.bash } },
    stages: [{
      name: '到達', cp: false, async run(M, d) {
        M.law(false); G.flag('billDay', 7);
        await M.scene(async S => {
          S.music('title', { fade: .5 }); const p = U.place('start');
          S.shot({ pos: [-11.46, 1.5, 45.4], yaw: 4, pitch: 8, fov: 52, to: { pos: [-10.75, 1.6, 45.9], yaw: 47, pitch: 8.5, fov: 50 }, dur: 6.4, ease: 'io' }); await S.wait(1.1); U.hud('big', { title: '俠盜宿舍：碧苑', sub: '第 1 章　' + T.title, kind: 'title', sec: 4.6 }); await S.wait(5.1);
          const me = M.A.double, box = M.o.box = ST.prop(M, ST.mesh.suitcase(), { x: p.x + .55, y: p.y, z: p.z + .15, ry: .3 }); if (me) { me.face(BY.yawOf(Math.PI)); }
          S.shot({ pos: [p.x + 7.5, p.y + 5.4, p.z + 7.5], look: [p.x, p.y + 1.6, p.z - 5], fov: 48, to: { pos: [p.x + 1.9, p.y + 1.7, p.z + 2.6], look: [p.x, p.y + 1.35, p.z - .6], fov: 40 }, dur: 4.2, ease: 'io' }); await S.wait(3.3);
          if (me && me.play) me.play('phone', { dur: 9 }); S.sfx('phone_buzz', p); await S.wait(.9); S.frameShot('close', me || BY.player.body, null, { dist: 1.5 });
          for (const t of T.momMsg) await S.say('mom', t, { quiet: true, shot: false }); await S.say('me', T.me0, { shot: false });
        }, { at: 'start', end: () => { if (M.o.box) M.o.box.kill(); } });
        M.music(null); for (const t of T.momMsg) if (BY.phone && BY.phone.message) U.phone('message', { from: '媽媽', text: t, quiet: true });
      }
    }, {
      name: '大門口', pos: 'start', cp: false, async run(M, d) { suitcase(M, d); M.help(T.move, 9); await M.go('gate', { text: T.toGate, r: 2.4, hint: T.move }); M.help(T.caseHelp, 7); await gate(M); }
    }, {
      name: '大廳', pos: 'lobby', cp: false, async run(M, d) {
        suitcase(M, d); const aunt = M.actor('aunt', 'counter_in'); await M.meet(aunt, { text: T.toCounter, r: 1.5, hint: T.counterHelp }); put(M); let box = null;
        await M.scene(async S => { const p = U.place('counter'), a = p.ry || 0; box = ST.prop(M, ST.mesh.suitcase(), BY.places.stand({ x: p.x - Math.cos(a) * .7, y: p.y, z: p.z + Math.sin(a) * .7, ry: a })); for (const l of T.desk) await S.say(...l); if (aunt.play && !aunt.sitting) aunt.play('stamp', { dur: 1 }); S.sfx('stamp', aunt); for (const l of T.desk2) await S.say(...l);
          S.frameShot('close', aunt, M.A.double, { dist: 1.45 }); const c = await S.choice(T.a.map(q => ({ text: q[0], value: q[1] })), { title: T.q }) || 'nice'; G.flag('m01_choice', c); for (const l of T.r[c]) await S.say(...l); for (const l of T.desk3) await S.say(...l); }, { at: 'counter' }); if (box) box.kill();
        M.item('key217'); M.item('card'); M.sfx('keys', aunt); M.note(T.bill[0], T.bill[1], 'coin', 9); await M.wait(.8); M.note(T.keyNote[0], T.keyNote[1], 'key', 6); G.flag('bill', 1); d.bill = 1;
      }
    }, {
      name: '樓梯口', pos: 'counter', async run(M, d) {
        suitcase(M, d); M.help(T.upHelp, 9); const f = U.place('tower_foot'), jie = M.actor('jie', { x: f.x + (f.x < 0 ? -1.5 : 1.5), y: f.y, z: f.z, ry: Math.PI / 2 }, { protect: true }); let met = false, ran = 0;
        M.tick(dt => { const L = BY.player; if (met) return; const w = U.dist(jie, L.body); if (w < N.runHear && Math.abs(jie.y - L.body.y) < 1.5) { if (L.speed > 3) ran += dt; if (ran > .25 || w < 2.6) { met = true; if (jie.face) jie.face(L); greet(M, jie, ran > .25); } } });
        await M.go('room:217', { text: T.up, r: 1.6 });
      }
    }, {
      name: '217 室', pos: 'room:217', async run(M, d) {
        const R = ST.room(217), door = R && R.door; if (door) M.lock(door, true); suitcase(M, d);
        const dp = R ? { x: R.place.door.x, y: R.place.y, z: R.place.door.z } : 'room:217'; await M.interact(dp, { label: T.door, text: T.doorText, r: 1.7, prio: 1.4, blip: false }); put(M); M.sfx('keys', dp);
        if (door) { door.locked = false; M.open(door, true); } await M.wait(.55); await room(M, d, R); M.give('slipper', 1); M.note(T.gift[0], T.gift[1], 'slipper', 9); if (door) M.open(door, false); d.done = 1;
      }
    }]
  });

  /* the suitcase is carried through all stages (made anew after a retry) */
  const put = M => { if (M.o.case) M.o.case.put(); M.o.case = null; };
  function suitcase(M, d) { let c = M.o.case; if (!c || c.state === 'done') c = M.o.case = M.carry('suitcase', { label: '行李箱', slow: N.caseSlow, make: ST.mesh.suitcase, quiet: true, onDrop: k => { if (k !== 'put') d.bash = (d.bash || 0) + 1; } }); let r = 0; M.tick(dt => { if (c.state !== 'held' || BY.player.speed < .6 || !BY.player.body.onGround) return; r += dt * BY.player.speed; if (r > .62) { r = 0; M.sfx('suitcase_roll', BY.player, { vol: .4 }); } }); }

  /* 感應鈕 first, card second. The real machines if the lobby has them, otherwise two points made here. Both leaves are locked meanwhile; who rattles at them hears from the lady. Nobody stays outside for good: she opens in the end */
  async function gate(M) {
    const door = BY.rt.door('door_front_r') || ST.door('front'), leaves = [door, ST.door('front'), BY.rt.door('door_front_l')].filter((q, i, l) => q && l.indexOf(q) === i), inside = () => { const b = BY.player.body; return b.z < 31.7 && Math.abs(b.y) < 1 && Math.abs(b.x) < 12; };
    const real = BY.rt.uses.filter(u => /card|reader|感應/.test(u.type + u.id) && U.dist(u, U.place('reader')) < 5), aunt = M.actor('aunt', 'counter_in'), open = by => { for (const q of leaves) q.locked = false; if (door) door.set(true, { force: true, by }); }; let t = 0, k = 0, ok = false, hush = 0;
    const shout = l => { if (G.t < hush) return; hush = G.t + 4.5; U.hud('sub', '秀琴阿姨', l, 4); U.aud('say', l, { x: aunt.x, y: 1.5, z: aunt.z, seed: BY.missions.cast.aunt.seed, role: 'staff' }); };
    for (const q of leaves) { if (q.isOpen) q.set(false, { force: true, silent: true }); M.lock(q, true); } M.stepEnd(() => { for (const q of leaves) q.locked = false; });
    M.stepEnd(BY.on('door_locked', (q, by) => { if (leaves.includes(q) && by !== 'npc') { shout(T.aunt1); k = Math.max(k, 1); } })); M.stepEnd(BY.on('card', (id, what) => { if (what === 'fail') { shout(T.aunt2); k = Math.max(k, 2); } }));
    M.objective(T.gate); M.help(T.gateHelp, 8); M.blip(null, 'reader', { color: 'yellow', route: true });
    if (!real.length) {
      let lit = -9; const p = U.place('reader'), s = Math.sin(p.ry || Math.PI), c = Math.cos(p.ry || Math.PI), at = q => ({ x: p.x + s * .55 + c * q, y: p.y, z: p.z + c * .55 - s * q });
      M.spot(at(-.18), { label: T.btn, y: 1.25, r: 1.5, blip: false, fn: () => { lit = G.t; M.sfx('card_ok', p); U.hud('toast', T.okBtn, 3); } });
      M.spot(at(.18), { label: T.card, y: 1.25, r: 1.5, blip: false, fn: () => { if (G.t - lit < 6) { ok = true; M.sfx('card_ok', p); open('player'); } else { M.sfx('card_fail', p); U.hud('toast', lit > 0 ? T.slow : T.cardFirst, 3); lit = -9; } } });
    }
    M.want({ kind: 'task', hint: T.gateHelp, solve() { ok = true; open('mission'); } });
    await M.until(() => { t += G.dt; if (ok || inside() || leaves.some(q => q.isOpen)) return true; if (k < 3 && t > N.calls[k]) shout([T.aunt1, T.aunt2, T.aunt3][k++]); if (t > N.openAfter) { open('mission'); return true; } return false; });
    M.A.want = null; await M.go('lobby', { r: 2.2, marker: false });
  }

  function greet(M, jie, ran) { const l = M.A.d.bash > 2 && Math.random() < .5 ? [T.jieHit] : ran ? T.jieRun : T.jieWalk; if (ran) M.sfx('whistle', jie); G.run(async s => { for (const t of l) { U.hud('sub', '阿傑', t, U.lineSec(t)); U.aud('say', t, { x: jie.x, y: jie.y + 1.5, z: jie.z, seed: 5101, role: 'captain', mood: ran ? 'angry' : null }); jie.talkT = U.lineSec(t); jie.mood = ran ? 'angry' : null; if (ran && jie.play) jie.play('whistle', { dur: 1.2 }); await s.wait(U.lineSec(t) + .15); } }, { name: 'jie' }); }

  async function room(M, d, R) {
    const inR = R && R.ok, base = U.place('room:217'), a = base.ry || -Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a), at = (u, v) => inR ? R.stand(u, v) : BY.places.stand({ x: base.x - fx * (u - 2) * .5 - fz * v, y: base.y, z: base.z - fz * (u - 2) * .5 + fx * v, ry: a + Math.PI });
    const sp = (id, u, v) => inR ? R.spot(id, u, v) : at(u, v), akai = M.actor('akai', sp('kai_stand', 3.1, -.75), { put: 1 }), bear = M.actor('bear', sp('bear_talk', 2.5, .85), { put: 1 }), an = M.actor('an', sp('an_talk', 1.9, -.7), { put: 1 }), me = sp('door', .75, .1); let box = null;
    await M.scene(async S => {
      const seat = ST.seat(akai, 2.2); if (seat && akai.sit) akai.sit(seat, { now: true, anim: 'sit_type' }); else akai.face(BY.yawOf(a)); for (const n of [bear, an]) { n.face(M.A.double || BY.player); } const D = M.A.double; if (D) D.face(akai);
      box = ST.prop(M, ST.mesh.suitcase(), BY.places.stand({ x: me.x + fz * .5, y: me.y, z: me.z - fx * .5, ry: a })); S.sfx('keyboard', akai); S.frameShot('wide', akai, D, { dist: 2.4 });
      await S.say(...T.room[0].slice(0, 2), Object.assign({ shot: 'keep' }, T.room[0][2])); if (akai.sitting && akai.stand) akai.stand(); for (const l of T.room.slice(1)) await S.say(...l); for (const l of d.bash ? T.bash : T.noBash) await S.say(...l); for (const l of T.room2) await S.say(...l); S.sfx('slap', akai); for (const l of T.room3) await S.say(...l);
    }, { at: me, fade: true, end: () => { if (box) box.kill(); } });
  }
})();
