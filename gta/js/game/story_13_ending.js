/* 碧苑 — chapter 13: 你要不要住碧苑？ (the bill, two endings, the last question of the dormitory film, the morning after, credits). (owner: missions)
   Ending A: the whole bill paid with money of your own.   Ending B: it is not enough, and then the house arrives.
   Flags: ending 'A'|'B', paid, story_done. Callbacks: m01_choice, film_tone, sock, trophy, slow_song, gang_party. */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story, T3 = window.THREE;

  /* ================= numbers and texts ================= */
  const N = { keep: 100, change: 17, morning: 7.1, beep: 2.6, credits: 170 };
  const money = n => 'NT$' + Math.round(n).toLocaleString('en-US');
  const T = {
    title: '你要不要住碧苑？', brief: '回到櫃台，把帳單結清。或者，承認結不清。',
    call: ['217，有空來櫃台一下。', ['me', '阿姨，還沒有到期吧？'], '沒有在催你。阿姨只是記性很好。'],
    rich: [['aunt', '來啦。'], ['aunt', '錢夠了喔。我聽得出來，你今天走路比較重。']], richQ: '櫃台上有一張帳單，跟一枝用繩子綁住的原子筆', richA: n => [[`付清 ${money(n)}`, 'pay'], ['再等一下，我想多抱它一會兒', 'wait']],
    /* everything already paid at the counter */
    early: [['aunt', '來啦。你的帳早就繳清了，收據還被你拿去墊泡麵。'], ['me', '……阿姨妳怎麼知道？'], ['aunt', '收據上面有一圈湯。'], ['aunt', '不過今天是期限，手續還是要走完。來，站好。']], A0: [['aunt', '別人今天來繳錢，你今天來簽名。阿姨在這裡三十年，第一次看到提早的。'], ['aunt', '住宿費五千五，收到。{b:保證金}五千，收到。'], ['cat', '喵。'], ['aunt', '不是叫你。']], leiRest: '剩下的，我出。',
    poor: n => [['aunt', '來啦。還差 ' + n + '，對不對？'], ['me', '……阿姨妳怎麼知道？'], ['aunt', '你口袋摸了三下。摸三下就是不夠。']], poorQ: '你要怎麼辦？', poorA: [['承認：「阿姨，我不夠。」', 'ask'], ['「我再去賺一點！」', 'wait']], wait: '帳單還在櫃台。阿姨也還在。慢慢來。', waitSay: ['aunt', '去吧。門關上之前都算今天。'],
    /* ---- A ---- */
    A: [
      ['me', '（把錢放在櫃台上）全部都在這裡。'], ['aunt', '五百、一千、一千五……這張是濕的。'], ['me', '水槍大戰。'], ['aunt', '這張有九層塔的味道。'], ['me', '……鹹酥雞。'], ['aunt', '這張上面寫了字：「217 加油」。'], ['me', '誰寫的？'], ['aunt', '字這麼醜，還有誰。他用藍白拖的顏色寫的。'],
      ['aunt', '住宿費五千五，收到。{b:保證金}五千，收到。'], ['cat', '喵。'], ['aunt', '不是叫你。']
    ], stamp: '繳清', A2: [['aunt', '好了。從今天開始，你是碧苑的人了。'], ['me', '我前幾天不是嗎？'], ['aunt', '前幾天你是碧苑的麻煩。']],
    A3: [['akai', '等一下！！我們來了！！'], ['bear', '（抱著兩箱橘子）學弟，錢不夠對不對？我們湊好了！'], ['aunt', '他自己付清了。'], ['akai', '……那我可以把泡麵搬回去了嗎？'], ['an', '我明細都寫好了，一式三份……'], ['slip', '217。你自己賺的？'], ['me', '嗯。'], ['slip', '……我以前也想過要賺錢。後來我開了一個幫派。'], ['kay', '上一個自己賺到一萬零五的新生，後來留下來當舍長。'], ['me', '誰啊？'], ['kay', '……'], ['kay', '你小心一點。']],
    /* ---- B ---- */
    B: n => [['me', '阿姨，我不夠。'], ['aunt', '我知道。'], ['me', '我真的有努力。'], ['aunt', '我也知道。你努力到隔壁棟都知道。'], ...(n > 0 ? [['me', '我身上有 ' + money(n) + '。'], ['aunt', '拿來。留一百塊吃飯。']] : []), ['aunt', '你等一下。']],
    pa: ['aunt', '（廣播）217 寢室的、三樓穿拖鞋的，還有在停車場吃便當的那一位。到櫃台。{b:現在}。'],
    give: [
      { k: 'akai', l: [['akai', '（抱著一座山）三十碗。這是我的靈魂。'], ['me', '阿凱……'], ['akai', '不要看我。看牠們。跟牠們說再見。']], p: 'bowls' },
      { k: 'bear', l: [['bear', '我媽寄的橘子，兩箱。她說甜的算貴一點。']], p: 'oranges' },
      { k: 'an', l: [['an', '我從來沒有被罰過錢，所以我存了一個「罰款基金」。一直……沒有用到。'], ['an', '明細在這裡，一式三份。']], p: 'list' },
      { k: 'slip', l: [['slip', '保護費。'], ['slip', '我們想很久，終於想到要保護誰了。'], ['slip', '……你啦。'], ['g1', '我們有投票，五比零。'], ['slip', '六比零。我投兩票。']], p: 'jar' },
      { k: 'guan', l: [['guan', '我把我的躺椅賣了。'], ['me', '真的嗎？！'], ['guan', '沒有。可是我很認真地想過。'], ['guan', '……這兩百給你。椅子不能賣，椅子是我的心。']], p: 'note' },
      { k: 'lei', l: [['lei', '讓開。'], ['me', '（他沒有拿大聲公。）'], ['lei', '那個五千塊，我出。'], ['lei', '……保證金。'], ['cat', '喵。'], ['aunt', '……'], ['aunt', '保證金，{b:收到}。']], p: 'cat' }
    ],
    sumLess: [['aunt', '（按計算機）泡麵、橘子、罰款基金、零錢、兩百，再加你自己的……'], ['aunt', '還差十七塊。'], ['akai', '（翻口袋）我只有一根吸管。'], ['aunt', '……'], ['aunt', '（打開自己的皮包）早餐店找的。剛好十七塊。']], sumMore: [['aunt', '（按計算機）泡麵、橘子、罰款基金、零錢、兩百，再加你自己的……'], ['aunt', '多了十七塊。'], ['aunt', '拿去。買一瓶水。不要踹機器。']],
    B2: [['me', '……謝謝大家。'], ['akai', '不要哭，泡麵會變鹹。'], ['lei', '欠大家的，要還。'], ['me', '怎麼還？'], ['lei', '（拿出一條紅色的值星帶）見習中隊長。明天早上七點，大門口。'], ['jie', '報告教官，他是全宿舍被追最多次的人。'], ['lei', '所以他路最熟。']],
    /* ---- the question ---- */
    Q: [['kay', '都不要動。'], ['kay', '那支宿舍介紹影片，學校退回來了。'], ['me', '為什麼？！'], ['kay', '他們說沒有結尾。最後要有人問一句話，然後有人回答。']], tone: { hot: ['kay', '你上次的旁白太熱血，有主任聽完去跑操場。這次正常一點。'], soft: ['kay', '你上次的旁白太溫柔，評審睡著兩個。這次有精神一點。'], flat: ['kay', '你上次的旁白像捷運到站。這次像人一點。'] }, roll: [['kay', '看鏡頭。三、二、一。']], askA: ['aunt', '你，要不要住碧苑？'], askB: ['lei', '（很小聲）……你，要不要住碧苑？'],
    ansQ: '所有人都看著你', ans: [['「要！」', 'yes'], ['「我考慮一下。」', 'think'], ['「熱水到幾點？」', 'water']],
    ansR: { yes: [['me', '要！'], ['kay', '卡。再一次，表情自然一點。'], ['me', '要！！！'], ['kay', '……好啦，收工。這樣也很像你。']], think: [['me', '我考慮一下。'], ['akai', '蛤？！'], ['aunt', '你錢都繳了。'], ['me', '……要啦。'], ['kay', '就是這個。真實。收工。']], water: [['me', '熱水到幾點？'], ['an', '十點半！'], ['slip', '十點半！'], ['lei', '十點半！！'], ['me', '那……要。'], ['kay', '卡。比原本的好。收工。']] },
    sock: [['bear', '……等一下。保證金頭上那個。'], ['bear', '那是我的左腳襪子！！'], ['cat', '喵。'], ['bear', '……算了。牠戴比較好看。']], slipper: [['kay', '對了。這隻誰的？第二圈那邊撿到的，右腳。'], ['g2', '……我的信仰！！！']], trophy: [['aunt', '那支金色的馬桶刷，你要記得來刷。冠軍的義務。']],
    /* ---- the morning after ---- */
    kid: '新生', kidObj: '大門口有個{b:新生}站很久了', kidUse: '走過去', kid1: [['kid', '不好意思……這個門要怎麼開？我刷了七次。'], ['me', '（你看著他的行李箱。左前輪卡住了。）']], kidQ: '你要怎麼說？', kidA: [['「先按感應鈕，再刷卡。上面有寫。」', 'kind'], ['「一直刷，刷到它習慣你。」', 'prank'], ['「歡迎來到碧苑。」', 'warm']],
    kidR: { kind: [['kid', '……真的有寫。'], ['me', '大家都沒看到。我那時候也沒看到。']], prank: [['kid', '好！（嗶嗶嗶——嗶嗶嗶——）'], ['aunt', '（從裡面）217！不要欺負學弟！先按那個鈕！'], ['me', '……對，先按鈕。']], warm: [['kid', '這裡……好住嗎？'], ['me', '（回頭看了一眼。）'], ['me', '熱水到十點半。'], ['me', '其他的，你住了就知道。']] },
    kidB: [['kid', '學長你是……中隊長？'], ['me', '見習的。試用期四年。']], kid2: [['kid', '那我要注意什麼？'], ['me', '拖鞋要顧好，泡麵要泡三分鐘，看到雷教官要先打招呼。'], ['kid', '雷教官是誰？'], ['mega', '（大聲公）那個新生！！為什麼站在門口！！！', { pa: 1 }], ['me', '他。'], ['me', '不用怕，他喜歡你。']],
    title2: '碧苑', free: ['自由時間', '故事講完了，宿舍還在。機器還會吃錢，熱水還是到十點半。'],
    momA: '聽說你自己把一萬零五繳清了？媽媽很感動。那下個月生活費減半喔。', momB: '管理員阿姨打給我，說你升官了？見習的也算官啦。記得吃飯。', postA: '217 繳清了。我們寢室下注賭他撐不到第三天，輸了一箱泡麵。輸得很開心。', postB: '今天櫃台前面排了一堆人，抱著泡麵、橘子跟一隻貓。我以為是普渡，結果是在繳住宿費。'
  };

  /* ================= things on the counter ================= */
  const K = ST.kit, C = ST.mat, col = (c, o) => BY.gfx.dynMaterial(Object.assign({ color: c, rough: .7 }, o));
  const MESH = {
    bowls: () => { const g = new T3.Group(), a = col(0xd8482f), b = col(0xe8b13c), w = C.white(); let i = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3 - y; x++) for (let z = 0; z < 3; z++) { const px = (x - (2 - y) / 2) * .15, pz = (z - 1) * .15, m = i++ % 2 ? a : b; K.cyl(g, m, px, y * .085, pz, .05, .068, .075, 16); K.cyl(g, w, px, y * .085 + .075, pz, .07, .07, .006, 16); } return g; },
    oranges: () => { const g = new T3.Group(), o = col(0xf0862a, { rough: .55 }); for (const x of [-.17, .17]) { K.box(g, C.kraft(), x, 0, 0, .31, .16, .26); for (let i = 0; i < 11; i++) K.ball(g, o, x - .1 + (i % 4) * .068, .165 + (i % 3) * .012, -.08 + Math.floor(i / 4) * .075, .036); } return g; },
    list: () => { const g = new T3.Group(); for (let i = 0; i < 3; i++) { const p = ST.mesh.notepaper(); p.position.set(i * .012, i * .003, i * .01); p.rotation.y = i * .12; g.add(p); } return g; }, jar: () => ST.mesh.jar(), note: () => { const g = new T3.Group(); for (let i = 0; i < 2; i++) K.box(g, col(0xc56b6b), i * .02, i * .002, i * .015, .155, .0015, .07, .2 + i * .25); return g; }, cat: () => ST.mesh.cat(),
    coins: () => { const g = new T3.Group(); for (let i = 0; i < 4; i++) K.cyl(g, i ? C.steel() : C.gold(), i * .032 - .05, 0, (i % 2) * .02, .0125, .0125, .0025, 14); return g; }, stamp: () => { const g = new T3.Group(); K.box(g, C.paper(), 0, 0, 0, .21, .002, .29); K.box(g, C.red(), .03, .0021, .06, .08, .001, .04, .18); return g; }
  }, AT = { bowls: [0, .62], oranges: [0, -.62], list: [.12, .2], jar: [-.1, .28], note: [.14, -.18], cat: [-.02, 0], coins: [.14, 0], stamp: [.1, .06] };
  const desk = k => { const p = U.place('counter'), x = p.x - .97 + k[0], z = p.z + k[1], g = BY.phys.groundAt(x, z, 1.25, .04); return { x, y: g && g.y > .45 ? g.y : .745, z, ry: Math.PI / 2 }; };
  const put = (M, k) => { const o = ST.prop(M, MESH[k](), desk(AT[k]), { shadow: false }); if (k === 'cat') { if (G.flag('sock')) { const s = ST.mesh.sock(); if (o.head) { s.position.set(.012, .078, .012); s.rotation.set(.25, 1.2, .15); o.head.add(s); } else { s.position.set(0, .37, .16); s.rotation.set(.4, 1.2, .3); o.add(s); } } ST.loop(M, () => o.anim(G.t, { sit: 1, look: Math.sin(G.t * .4) * .5 })); } M.sfx(k === 'cat' ? 'cat_meow' : k === 'jar' || k === 'coins' ? 'coins' : k === 'list' || k === 'note' ? 'paper' : 'box_put', o.position); return o; };
  /* where they stand in the lobby, seen from the counter mark (x east, z south) */
  const STAND = { akai: [.95, -.75], bear: [1.35, .8], an: [1.9, -.55], slip: [2.35, .45], g1: [3.0, -.35], g2: [3.3, .7], guan: [2.6, 1.15], lei: [1.55, .05], jie: [3.7, .1], zi: [3.9, .9], kay: [2.2, -1.1] };
  const spot = k => { const p = U.place('counter'), s = STAND[k]; return BY.places.stand({ x: p.x + s[0], y: p.y, z: p.z + s[1], ry: -Math.PI / 2 }); };
  /* every line of the cat is a sound */
  const lines = async (S, l) => { for (const q of l) { if (q[0] === 'cat') { U.hud('sub', '保證金', q[1], 1.3); S.sfx('cat_meow', desk(AT.cat)); await S.wait(1.4); } else await S.say(q[0], q[1], Object.assign({ pa: q[0] === 'mega' }, q[2])); } };
  const come = (M, k, now) => { const n = M.actor(k, spot(k), { put: 1 }), s = spot(k); if (n.hide) n.hide(false); if (now) M.put(n, s); else { M.put(n, BY.places.stand({ x: s.x + 2.6, y: s.y, z: s.z, ry: -Math.PI / 2 })); n.goto(s, { run: k === 'akai', r: .3, timeout: 6 }); } return n; };

  /* wait until they stand where they want to stand (not for ever) */
  const there = (S, l) => S.until(() => S.skipping || l.every(n => !n || !n.go), 2.8);
  /* over the counter into the lobby: who is coming now? */
  const hall = (S, p) => S.shot({ pos: [p.x - .35, p.y + 2.1, p.z + 1.05], look: [p.x + 2.7, p.y + 1.1, p.z - .25], fov: 50, to: { pos: [p.x - .2, p.y + 2.05, p.z + .95], look: [p.x + 2.7, p.y + 1.1, p.z - .25] }, dur: 5, ease: 'lin' });

  BY.missions.def({
    id: 'm13', no: 13, title: T.title, brief: T.brief, giver: 'aunt', start: 'counter', after: ['m12'], hours: [7, 23], reward: 0, big: true, call: { after: 24, when: () => G.hour > 8 && G.hour < 22, lines: T.call }, medals: { clean: { t: '自己付清全部的帳單', f: A => A.d.end === 'A' }, money: { t: '付完之後還有錢買飲料（NT$100 以上）', f: () => G.money >= 100 } },
    after2(a) { U.phone('message', { from: '媽媽', text: a.d.end === 'A' ? T.momA : T.momB }); U.phone('post', { text: a.d.end === 'A' ? T.postA : T.postB, by: '一樓大廳目擊者', likes: 1317 }); U.hud('note', { title: T.free[0], text: T.free[1], icon: 'home', sec: 9 }); },
    stages: [{
      name: '結帳', cp: false, async run(M, d) {
        M.freezeClock(); const due = Math.max(0, ST.TOTAL - (G.flag('paid') || 0)), aunt = M.actor('aunt', 'counter_in'), rich = G.money >= due; if (aunt.face) aunt.face(BY.player); if (!due) { await M.talk(T.early, { near: aunt }); d.end = 'A'; d.due = 0; return; } await M.talk(rich ? T.rich : T.poor(money(due - G.money)), { near: aunt });
        const c = await M.choice((rich ? T.richA(due) : T.poorA).map(q => ({ text: q[0], value: q[1] })), { title: rich ? T.richQ : T.poorQ, look: aunt }) || 'wait'; if (c === 'wait') { await M.say(...T.waitSay); await M.leave(T.wait); } d.end = c === 'pay' ? 'A' : 'B'; d.due = due;
      }
    }, {
      name: '繳清', cp: false, async run(M, d) {
        M.freezeClock(); M.law(false); const p = U.place('counter'), at = { x: p.x, y: p.y, z: p.z, ry: -Math.PI / 2 }; M.actor('aunt', 'counter_in');
        if (d.end === 'A') {
          await M.scene(async S => { M.o.cat = put(M, 'cat'); await lines(S, d.due ? T.A : T.A0); if (!d.paid) { d.paid = 1; if (d.due) M.pay(-d.due, '住宿費'); G.flag('paid', ST.TOTAL); } put(M, 'stamp'); S.sfx('stamp', p); BY.cam.shake(.25, .25); U.hud('toast', T.stamp, 1.6); await S.wait(1.1); await lines(S, T.A2); const five = ['akai', 'bear', 'an', 'slip', 'kay'].map(k => come(M, k)); await S._ready(2.4, [five[0]]); hall(S, p); await S.wait(.6); await there(S, five); await lines(S, T.A3); }, { fade: true, at });
        } else {
          const mine = Math.max(0, Math.min(d.due, G.money - N.keep)), rest = d.due - 5000 - mine; await M.scene(async S => {
            S.music('sad', { fade: .8 }); await lines(S, T.B(mine)); if (!d.paid) { d.paid = 1; if (mine > 0) M.pay(-mine, '住宿費'); } S.sfx('pa_on', p); await S.say(T.pa[0], T.pa[1], { pa: 1 }); S.sfx('pa_off', p); hall(S, p); await S.wait(1); S.music('ending', { fade: 1 });
            for (const g of T.give) { const n = come(M, g.k); if (g.k === 'slip') { come(M, 'g1'); come(M, 'g2'); } if (g.k === 'lei' && n.carry) n.carry({ item: 'cat', make: ST.mesh.cat }); await S._ready(2.4, [n]); hall(S, p); await S.wait(.5); await there(S, [n]); let i = 0; for (const l of g.l) { if (i++ === (g.k === 'lei' ? 3 : 1) || g.l.length === 1) { const o = put(M, g.p); if (g.p === 'cat') M.o.cat = o; if (n.carry) n.carry(null); } await lines(S, [rest < 0 && l[1] === T.give[5].l[2][1] ? [l[0], T.leiRest] : l]); } await S.wait(.25); }
            await lines(S, rest > N.change ? T.sumLess : T.sumMore); put(M, 'coins'); if (rest <= N.change) M.pay(N.change, '找錢'); G.flag('paid', ST.TOTAL); put(M, 'stamp'); S.sfx('stamp', p); BY.cam.shake(.25, .25); U.hud('toast', T.stamp, 1.6); await S.wait(1.2); come(M, 'jie'); await lines(S, T.B2);
          }, { fade: true, at });
        } G.flag('ending', d.end);
      }
    }, {
      name: '最後一個問題', pos: 'counter', async run(M, d) {
        M.freezeClock(); M.law(false); const p = U.place('counter'); M.actor('aunt', 'counter_in'); if (!M.o.cat) M.o.cat = put(M, 'cat'); for (const k of ['akai', 'bear', 'an', 'slip', 'g1', 'g2', 'lei', 'jie', 'guan', 'zi', 'kay']) come(M, k, true); const kay = M.actorOf('kay'); if (kay.carry) kay.carry('phone'); let c = 'yes';
        await M.scene(async S => {
          const D = M.A.double; for (const k in STAND) { const n = M.actorOf(k); if (n) n.face(D || BY.player); } await lines(S, T.Q); const t = T.tone[G.flag('film_tone')]; if (t) await S.say(...t); await lines(S, T.roll); S.sfx('camera_shutter', kay); S.music('ending', { fade: 1.5 }); const q = d.end === 'A' ? T.askA : T.askB; await S.say(q[0], q[1], { shot: 'close' }); if (D) S._cover('me', null, 'close'); c = await S.choice(T.ans.map(e => ({ text: e[0], value: e[1] })), { title: T.ansQ }) || 'yes'; await lines(S, T.ansR[c]); S.sfx('crowd_cheer', p); if (BY.gfx.particles) BY.gfx.particles.burst('paper', [p.x + 1.4, p.y + 2.2, p.z], [0, .2, 0], 50); for (const k in STAND) { const n = M.actorOf(k); if (n && n.play && k !== 'kay') n.play(k === 'lei' ? 'point' : 'wave', { loop: true, dur: 3 }); } await S.wait(1.6); if (G.flag('sock')) await lines(S, T.sock); if (G.flag('trophy')) { await lines(S, T.slipper); await lines(S, T.trophy); } await S.wait(.5); await S.fade(1, .9);
        }, { at: { x: p.x + .1, y: p.y, z: p.z, ry: Math.PI / 2 }, release: 0 }); d.ans = c;
      }
    }, {
      name: '隔天早上', pos: 'plaza', cpText: '新的一天。帳單沒了，鬧鐘還在。', async run(M, d) {
        M.freezeClock(); M.law(false); M.music(null); await M.fade(1, .3); if (Math.abs(G.hour - N.morning) > .1) await M.clock(N.morning); for (const k in STAND) M.drop(k, true); const r = U.place('reader'), kid = M.spawn({ id: 'story_new', name: T.kid, seed: 3141, role: 'student', at: r }), box = ST.prop(M, ST.mesh.suitcase(), BY.places.stand({ x: r.x - .7, y: r.y, z: r.z + .3 }), { ry: .4 }); if (kid.face) kid.face(BY.yawOf(r.ry || 0) + Math.PI); M.teleport('plaza'); await M.fade(0, 1.1); let t = 1.2; const b = M.tick(dt => { t -= dt; if (t > 0) return; t = N.beep; M.sfx('card_fail', r); if (kid.play) kid.play('point', { dur: .8 }); });
        await M.meet(kid, { text: T.kidObj, label: T.kidUse, r: 1.9 }); b.stop(); const at = BY.places.stand({ x: r.x + .2, y: r.y, z: r.z + 1.5, ry: Math.PI });
        await M.scene(async S => {
          kid.face(M.A.double || BY.player); const say = async l => { for (const q of l) if (q[0] === 'kid') await S.say(kid, q[1], q[2]); else await lines(S, [q]); }; await say(T.kid1); const c = await S.choice(T.kidA.map(e => ({ text: e[0], value: e[1] })), { title: T.kidQ }) || 'kind'; if (c === 'prank') for (let i = 0; i < 2; i++) { S.sfx('card_fail', r); await S.wait(.4); } await say(T.kidR[c]); if (d.end === 'B') await say(T.kidB); await say(T.kid2); S.sfx('card_ok', r); const door = ST.door('front'); if (door) M.open(door); await S.wait(.6); box.kill(); if (kid.carry) kid.carry({ item: 'suitcase', make: ST.mesh.suitcase }); kid.goto('lobby', { timeout: 14 });
          S.music('title', { fade: 1.2 }); const q = U.place('start'); S.shot({ pos: [q.x + 1.2, q.y + 1.7, q.z - 3.6], look: [r.x - 1, r.y + 2.1, r.z], fov: 46, to: { pos: [q.x + 3.4, q.y + 6.2, q.z + 6.5], look: [r.x - 1, r.y + 3.4, r.z], fov: 50 }, dur: 9, ease: 'io' }); await S.wait(3.4); U.hud('big', { title: T.title2, sub: T.title, kind: 'title', sec: 4.4 }); await S.wait(5); await S.fade(1, .8);
        }, { at, fade: true, release: 0, end: () => { box.kill(); } });
        G.flag('story_done', 1); if (BY.menu && BY.menu.credits) { M.fade(0, .6); let p = null; try { p = BY.menu.credits(); } catch (e) { G.report('credits', e); } if (p && p.then) await M.upTo(p, N.credits); } M.music(null); M.teleport('plaza'); await M.fade(0, .6);
      }
    }]
  });
})();
