/* 碧苑 — chapter 8: 門禁時間 (no star allowed: torches, a soap opera, a sleepwalking warden, three drawers and one power bank). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  const N = { reward: 800, clock: 23.1, time: 420, clocks: 2, pct: 70, quiet: [2.7, 4.3], wake: .8, start: 8.6, win: 1.3, grace: .42, count: [2.4, 4.6], look: [1.5, 2.6], tries: 4, ring: 22, ringLen: 26, card: 9 };
  /* rounds of the captains (names of places) */
  const ROUND = { c1: ['corW1', 'corN1', 'corE1', 'corN1'], c2: ['corE2', 'hall2', 'corE2', 'corN2'], c3: ['corE3', 'corN3', 'corW3', 'corN3'] }, ROUND2 = { c1: ['corN1', 'corE1', 'corN1', 'corW1'], c2: ['corN2', 'corE2', 'hall2', 'corE2'], c3: ['corN3', 'corE3'] };
  const T = {
    title: '門禁時間', brief: '阿凱的行動電源被關在舍長室。公會戰半小時後開打。一顆星星都不能有。',
    call: ['學弟！出大事了！', ['me', '怎麼了？哪裡失火？'], '比失火嚴重。手機剩百分之四。', ['me', '……充電啊。'], '熄燈以後插座會斷電。行動電源昨天被老K收走了。二十三點三十分公會戰。', '你什麼都不用問，回寢室就對了。輕輕的。'],
    intro: [
      ['akai', '噓——'], ['akai', '（用氣音）燈一關，插座就斷電。四趴。公會有四十個人在等我。'], ['me', '（用氣音）行動電源呢？'], ['akai', '（用氣音）老K收走的。他說會發熱的東西都算電器。我說那大熊也會發熱。'], ['akai', '（用氣音）他沒有笑。'],
      ['akai', '（用氣音）它在 112，舍長室。鑰匙在秀琴阿姨後面的鑰匙櫃。'], ['me', '（用氣音）外面都是中隊長。'], ['akai', '（用氣音）所以才叫你去。我被看到的話，全棟都認得我的頭髮。'], ['akai', '（用氣音）這兩個鬧鐘給你。丟出去，它在哪裡叫，他們就去哪裡。'], ['me', '（正常音量）那我——', { sec: 1.1 }], ['akai', '（用氣音）噓！！！', { sec: 1 }], ['akai', '（用氣音）記住，一顆星星都不能有。有星星，明天整個公會都會知道我是誰。']
    ],
    down: '避開手電筒，下樓去{b:一樓大廳}', downHelp: '{key:crouch} 蹲下，看不清楚也聽不清楚你。\n手電筒照到你就是遊戲結束。{key:w9} 換成{b:鬧鐘}，丟出去引開他們。', seen: ['被手電筒照到了。阿凱的公會少了一個隊長', '「217，你知道現在幾點嗎？」你知道，手機剩百分之四'],
    pct: ['3%', '2%', '1%'], pctName: '阿凱的手機', pctMsg: ['3%。我把亮度調到最低，現在是靠記憶在玩。', '2%。我關掉了震動、聲音，還有希望。', '1%。如果我不在了，請替我照顧公會。還有泡麵。'],
    tv: '拿{b:鑰匙櫃}裡的 112 鑰匙', tvHelp: '阿姨在看八點檔重播。\n電視{b:吵}的時候走，電視{b:安靜}的時候停。', tvBar: '電視', auntBar: '阿姨的耳朵', key: '拿 112 的鑰匙',
    drama: [
      [['董事長', '你為什麼要瞞著我！'], ['神祕人', '因為我就是你失散多年的……鄰居！']], [['美鳳', '我懷疑你根本沒有失憶！'], ['志豪', '……請問妳是？']], [['大媳婦', '他三年前就死了！'], ['二媳婦', '那站在門口的是誰？'], ['門口的人', '外送。']],
      [['志豪', '我們是雙胞胎啊！'], ['志明', '可是你比我大八歲！']], [['律師', '公司是他的，兒子也是他的。'], ['董事長', '那這碗麵呢！'], ['律師', '……麵是您的。']], [['醫生', '這份親子鑑定報告……'], ['大媳婦', '怎麼樣！'], ['醫生', '是影印的！']], [['美鳳', '你走！你走了就不要回來！'], ['志豪', '這裡是我家。'], ['美鳳', '……那我走！']]
    ],
    hush: ['（兩個人對看。沒有人講話。）', '（廣告）腰痠嗎？背痛嗎？……下一位。', '（一個很長的眼神。配樂停了。）', '（廣告）本節目由——大家的耐心——贊助播出。', '（女主角在流眼淚。很小聲的那種。）'],
    ok: [['aunt', '（閉著眼睛）……左邊數來第二支。第一支是廁所的。', { quiet: true }], ['me', '……']], woke: [['aunt', '217 的。'], ['me', '……阿姨好。'], ['aunt', '你在那邊一停一停，是電池快沒電喔？'], ['me', '我想借一下鑰匙。'], ['aunt', '112 的，左邊數來第二支。行動電源嘛。'], ['me', '妳怎麼——'], ['aunt', '他昨天收的時候，我就在算你們幾點會來。你們遲到。'], ['aunt', '走路腳抬高，地板我剛拖過。']],
    hall: '拿到鑰匙了。去{b:112}', kay0: [['me', '（老K？他站在門口幹嘛……）', { quiet: true }], ['kay', '一……', { quiet: true }], ['me', '（他眼睛是閉著的。）', { quiet: true }], ['kay', '二……', { quiet: true }], ['me', '（他在夢遊。他在跟人家玩一二三木頭人。）', { quiet: true }]],
    game: '走到老K背後，{b:拍他肩膀}', gameHelp: '他數的時候走，他{b:轉過來}的時候一動也不要動。', kayName: '老K（夢遊中）', counts: ['一……二……三……', '一、二、三……', '一…………二…………', '一二三！', '一……二……二點五……', '一……我剛剛數到哪……'], turn: '木頭人！', fake: ['木頭……櫃子。', '木頭……地板。', '木頭……是要分類的。', '木……沒事。'], calm: ['……很好。', '……大家都很乖。', '……217 站姿不錯。', '……嗯，是一根柱子。'],
    moved: ['你動了。左腳。', '你動了。我聽到你的良心。', '呼吸太大聲。', '你動了。記點，夢裡也要記。'], back: '他閉著眼睛，把你牽回了起點。', awake: '老K醒了。他說這是他最好的一場夢，被你破壞了', tap: '拍肩膀', won: [['kay', '……嗯？'], ['kay', '你贏了。……小時候都沒有人贏過我。', { quiet: true }], ['kay', '獎品自己拿。第二格抽屜……', { quiet: true }], ['kay', '（站著打呼）', { quiet: true, sec: 1.6 }], ['me', '（他真的睡著了。）', { quiet: true }]],
    door: '用鑰匙打開{b:舍長室}', doorUse: '輕輕轉鑰匙', desk: '找{b:行動電源}', deskUse: '打開書桌', list: ['抽屜上的清單', '「沒收物品：電蚊拍（電到我）、吉他弦六條（隔壁求我收的）、會唱歌的生日卡（停不下來）、行動電源一顆（217）。學期末歸還。」'], which: '抽屜有三格', drawers: [['第一格', 1], ['第二格', 2], ['第三格', 3]],
    card: [['（生日卡）', '♪ 祝你生日快樂——祝你生日快樂——'], ['me', '停、停、停！']], cardOff: '你把它坐在屁股下面，它唱得比較小聲了。', three: ['第三格', '一整格的藍白拖，全部都是左腳。你把抽屜關回去，當作沒看過。'], got: [['me', '找到了。……上面貼著「217 阿凱」，還畫了一個愛心？'], ['me', '不對，那是「會發熱」的意思。']], swapQ: '抽屜裡空了一塊，看起來很明顯', swap: [['放一隻藍白拖（嫁禍給三樓）', 'slipper'], ['放一個鬧鐘（幫他起床）', 'alarm'], ['放一張紙條：「謝謝保管」', 'note'], ['什麼都不放', 'none']], noClock: '（鬧鐘丟完了）',
    swapR: { slipper: '左腳的。跟第三格剛好湊成一套。', alarm: '你把它轉到「等一下」。', note: '你寫得很工整。媽媽會很驕傲。', none: '你走得很快。良心走得比較慢。' }, ring: ['鈴鈴鈴鈴鈴——', '112 的鬧鐘響了。全部的手電筒都往那邊跑。'],
    aunt2: ['拿到了喔？鑰匙放桌上就好。……腳抬高。'], back217: '把行動電源帶回 {b:217}', end: [
      ['akai', '（用氣音）拿到了？！你是神！'], ['akai', '（用氣音）插上去、插上去……亮了！登入……'], ['akai', '……'], ['me', '（用氣音）怎麼了？'], ['akai', '「伺服器維護中。23:00 至 06:00。」'], ['me', '……'], ['akai', '寫在公告第一條。我沒看。'], ['me', '我剛剛跟一個睡著的舍長玩一二三木頭人。'], ['akai', '你贏了嗎？'], ['me', '贏了。'], ['akai', '那今天晚上，我們寢室至少有一個人贏。'], ['akai', '公會知道你闖 112，大家湊了八百。他們以為你去拿的是聖杯。']
    ], endNote: '（隔壁）你們兩個用氣音講話，比平常還吵！', post: { slipper: ['112 的抽屜裡長出一隻左腳的藍白拖。跟我收的那些配成一整排了。是誰。——老K', '老K'], alarm: ['凌晨十二點舍長室鬧鐘響。舍長說他設的，可是他的表情不是這樣說的。', '一樓住戶'], note: ['抽屜裡有人留「謝謝保管」。字很漂亮。不客氣。充電線忘了拿。——老K', '老K'], none: ['昨晚夢到小時候玩木頭人，第一次輸了。醒來人站在門口。抽屜少了一顆行動電源，也算公平。——老K', '老K'] }, kayMsg: '充電線在第二格最裡面，你忘了拿。木頭人什麼時候再來一場？'
  };

  const now = (n, name, text, sec, o) => { U.hud('sub', name, text, sec || U.lineSec(text)); const c = o || {}; U.aud('say', text, { x: n.x, y: (n.y || 0) + 1.5, z: n.z, seed: c.seed || n.seed || 7, role: c.role || n.role || 'student', mood: c.mood, vol: c.vol }); if (n.goto) n.talkT = sec || 2; };
  const rnd = q => q[0] + Math.random() * (q[1] - q[0]);
  /* the rules of the night: any star, any talking-to, any hand on the shoulder is the end */
  function night(M, d, round) {
    if (BY.law) { BY.law.off = false; if (BY.law.lights && BY.law.setLights) { BY.law.setLights(false, true); } M.stepEnd(BY.on('warned', () => { M.o.told = true; })); M.stepEnd(BY.on('grab', () => { M.o.told = true; })); } M.o.told = false; M.failIf(() => M.o.told || M.stars > 0 || BY.law && BY.law.mode === 'warn' && BY.law.seen, U.pick(T.seen));
    const Q = BY.guards; if (Q && Q.route && round) { for (const id in round) Q.route(id, round[id].map(p => { const q = U.place(p); return { x: q.x, y: q.y, z: q.z }; })); M.stepEnd(() => { for (const id in round) Q.route(id, null); }); }
    /* four per cent */
    if (d.pct === undefined) { d.pct = 4; d.pt = N.pct; } const show = () => M.counter('phone', d.pct + '%', { icon: 'mobile', label: T.pctName }); show(); M.tick(dt => { if (d.pct <= 1) return; d.pt -= dt; if (d.pt > 0) return; d.pt = N.pct; d.pct--; show(); M.message('akai', T.pctMsg[3 - d.pct]); });
  }
  /* the little screen on her desk */
  const tablet = () => { const g = new window.THREE.Group(), K = ST.kit; K.box(g, ST.mat.black(), 0, .02, 0, .27, .19, .014); K.box(g, ST.mat.black(), 0, 0, -.05, .1, .012, .12); const m = BY.gfx.dynMaterial({ color: 0x9fb8d8, rough: .4, emit: [.5, .6, .8] }); const s = K.box(g, m, 0, .032, .009, .25, .165, .002); g.flick = v => { if (m.emissive && m.emissive.setRGB) m.emissive.setRGB(...v); else if (s.material.color) s.material.color.setRGB(...v); }; return g; };

  /* 八點檔: loud and quiet by turns ; she hears steps only when nobody on the screen is shouting */
  function drama(M, aunt, desk) {
    const L = BY.player, S = { loud: false, t: .2, i: Math.floor(Math.random() * T.drama.length), l: 0, k: 0, woke: false, h: Math.floor(Math.random() * T.hush.length) }; const tb = ST.prop(M, tablet(), { x: desk.x, y: desk.y, z: desk.z, ry: desk.ry }, { shadow: false }); let fl = 0;
    M.tick(dt => {
      S.t -= dt; fl -= dt; if (S.t <= 0) {
        const D = T.drama[S.i % T.drama.length]; if (S.loud && ++S.l < D.length || !S.loud) { if (!S.loud) { S.loud = true; S.l = 0; S.i++; } const q = T.drama[S.i % T.drama.length][S.l]; S.t = U.lineSec(q[1]) + .25; U.hud('sub', '電視・' + q[0], q[1], S.t); U.aud('say', q[1], { x: desk.x, y: desk.y + .1, z: desk.z, seed: q[0].length * 97 + q[0].charCodeAt(0), role: 'staff', mood: 'angry', vol: 1.2 }); if (S.l === D.length - 1) U.aud('stinger', 'secret'); }
        else { S.loud = false; S.t = rnd(N.quiet); U.hud('sub', '電視', T.hush[S.h++ % T.hush.length], S.t); }
      }
      if (fl <= 0) { fl = .09 + Math.random() * .3; const v = S.loud ? .55 + Math.random() * .6 : .32; tb.flick([v * (.7 + Math.random() * .3), v * .8, v]); }
      const sp = L.speed, near = U.dist(L.body, aunt) < 11 && Math.abs(L.body.y - aunt.y) < 1.5, move = sp > .35 ? L.crouched ? .5 : L.sprinting ? 2.4 : 1 : 0, q = !near ? 0 : S.loud ? L.sprinting && sp > 3 ? .5 : 0 : move; S.k = BY.sat(S.k + (q ? q * dt * N.wake : -dt * .3)); M.bar('tv', { label: T.tvBar, value: S.loud ? .92 : .08, color: S.loud ? '#6fd08a' : '#e2574c' }); M.bar('ear', { label: T.auntBar, value: S.k, color: S.k > .6 ? '#e2574c' : '#ffcf4a' }); if (S.k >= 1) S.woke = true;
    }); return S;
  }

  /* 一二三木頭人 with a man who is asleep */
  async function statues(M, d, kay, p) {
    const L = BY.player, dir = BY.yawOf(p.ry || 0), back = dir + Math.PI, f = [Math.sin(dir), -Math.cos(dir)], start = BY.places.stand({ x: p.x - f[0] * N.start, y: p.y, z: p.z - f[1] * N.start, ry: BY.ryOf(dir) }); let tries = 0, won = false; kay.face(dir); const say = (t, s) => now(kay, T.kayName, t, s, { role: 'warden', seed: 6112 });
    await M.go(start, { text: T.game, r: 2.2 }); M.help(T.gameHelp, 8); M.objective(T.game); M.blip(null, kay, { color: 'yellow', label: '老K', arrow: true }); M.want({ kind: 'task', hint: T.gameHelp, every: .5, after: 1, solve() { won = true; } });
    const sp = M.spot({ x: kay.x, y: kay.y, z: kay.z }, { label: T.tap, y: 1.3, r: N.win + .35, blip: false, prio: 1.2, fn: () => { won = true; } }); const here = () => won || U.near(kay, N.win); let first = true;
    while (!won) {
      const n = Math.floor(Math.random() * T.counts.length), len = first ? N.count[1] : rnd(N.count) * (tries ? 1 : .92); say(T.counts[n], len); if (await M.until(here, len)) break; if (!first && Math.random() < .3) { const q = T.fake[Math.floor(Math.random() * T.fake.length)]; say(q, 1.5); if (Math.random() < .4) kay.face(dir + .9); if (await M.until(here, 1.5)) break; kay.face(dir); }
      first = false; say(T.turn, 1.2); M.sfx('whoosh', kay, { vol: .5 }); kay.face(back); if (await M.until(() => won, N.grace)) break; let bad = false, t = rnd(N.look); await M.until(() => { t -= G.dt; if (L.speed > .3 || L.state !== 'walk') bad = true; return bad || t <= 0; }); if (won) break;
      if (!bad) { say(T.calm[Math.floor(Math.random() * T.calm.length)], 1.3); kay.face(dir); if (await M.until(here, .7)) break; continue; }
      tries++; d.moved = (d.moved || 0) + 1; L.lock('statue', { look: true }); say(T.moved[Math.min(tries, T.moved.length) - 1], 1.9); BY.cam.shake(.2, .2); await M.wait(1.9); if (tries >= N.tries) { L.unlock('statue'); M.fail(T.awake); } await M.fade(1, .35); L.teleport({ x: start.x, y: start.y, z: start.z, yaw: dir }); kay.face(dir); U.hud('toast', T.back, 2.4); await M.wait(.4); await M.fade(0, .4); L.unlock('statue'); first = true;
    }
    L.unlock('statue'); sp.remove(); M.A.want = null; kay.face(L); M.sfx('ok', kay); await M.talk(T.won); kay.face(dir + 1.2);
  }

  BY.missions.def({
    id: 'm08', no: 8, title: T.title, brief: T.brief, giver: 'akai', start: 'room:217', after: ['m07'], hours: [22.7, 4], clock: N.clock, reward: N.reward, call: { after: 18, when: () => G.hour > 8 && G.hour < 23.5, lines: T.call },
    medals: { time: N.time, clean: { t: '阿姨沒聽到你，老K沒抓到你動', f: A => !A.d.woke && !A.d.moved } }, after2(a) { const q = T.post[a.d.swap || 'none']; U.phone('post', { text: q[0], by: q[1], likes: 217 }); if (a.d.swap !== 'note') G.after(50, () => U.phone('message', { from: '老K', text: T.kayMsg })); },
    stages: [{
      name: '百分之四', cp: false, async run(M) { const p = U.place('room:217'); M.actor('akai', p); await M.scene(async S => { for (const l of T.intro) await S.say(l[0], l[1], Object.assign({ quiet: /^（用氣音）/.test(l[1]) }, l[2])); }, { fade: true, at: BY.places.stand({ x: p.x, y: p.y, z: p.z - 1.35, ry: 0 }) }); M.give('alarm', N.clocks); }
    }, {
      name: '手電筒', pos: 'room:217', async run(M, d) { if (BY.combat && BY.combat.has && !BY.combat.has('alarm')) M.give('alarm', N.clocks); night(M, d, ROUND); M.music('stealth'); M.help(T.downHelp, 11); await M.go('lobby', { text: T.down, r: 5.5, dy: 1.4, hint: T.downHelp }); }
    }, {
      name: '八點檔', pos: 'lounge', async run(M, d) {
        night(M, d, { c1: ['corN1', 'corE1', 'corN1'], c2: ROUND.c2, c3: ROUND.c3 }); M.music('stealth'); const ci = U.place('counter_in'), seat = BY.rt.mark && BY.rt.mark('lobby_desk_sit1') || ci, aunt = M.actor('aunt', ci, { put: 1 }); if (aunt.sit) aunt.sit({ x: seat.x, y: seat.y, z: seat.z, ry: seat.ry || 0 }, { now: true }); const pc = BY.rt.useItem && BY.rt.useItem('lobby_pc'), ry = seat.ry || 0, desk = pc ? { x: pc.x + .1, y: Math.max(.74, pc.y - .22), z: pc.z - .42, ry: ry + Math.PI } : { x: seat.x + Math.sin(ry) * .7, y: .78, z: seat.z + Math.cos(ry) * .7, ry: ry + Math.PI }, S = drama(M, aunt, desk); M.help(T.tvHelp, 9); M.objective(T.tv);
        const kb = BY.rt.useItem && BY.rt.useItem('lobby_keys'); let hit = false; const sp = M.spot(kb ? { x: kb.x, y: 0, z: kb.z } : ci, { label: T.key, y: kb ? kb.y : 1.35, r: 1.7, hold: 1.1, prio: 1.5, blip: true, route: true, fn: () => { hit = true; } }); M.want({ kind: 'use', test: it => it === sp.it, list: [sp.it], hint: T.tvHelp }); await M.until(() => hit || S.woke); M.A.want = null; sp.remove(); if (S.woke) { d.woke = 1; aunt.look && aunt.look(BY.player); M.bar('ear', null); await M.talk(T.woke, { near: aunt, r: 10 }); } else { await M.wait(.5); await M.talk(T.ok); } M.sfx('keys', BY.player); if (BY.items && BY.items.add) M.o.key = 1; d.key = 1;
      }
    }, {
      name: '木頭人', pos: 'lobby', async run(M, d) {
        night(M, d, { c1: ['corN1', 'corW1', 'corN1'], c2: ROUND.c2, c3: ROUND.c3 }); M.music('tension'); const p = U.place('room:112'), kay = M.actor('kay', p, { put: 1 }); kay.face(BY.yawOf(p.ry || 0)); M.lock(p.id || 'door_112', true); await M.go(p, { text: T.hall, r: 10, marker: false }); await M.talk(T.kay0); await statues(M, d, kay, p); if (p.id) { const D = BY.rt.door(p.id); if (D) D.locked = false; }
      }
    }, {
      name: '舍長室', pos: 'room:112', async run(M, d) {
        night(M, d, { c1: ['corN1', 'corW1', 'corN1'], c2: ROUND2.c2, c3: ROUND2.c3 }); const R = ST.room(112), p = U.place('room:112'), kay = M.actor('kay', BY.places.stand({ x: p.x - 1.3, y: p.y, z: p.z - 1.1 }), { put: 1 }); kay.face(BY.yawOf(p.ry || 0) + 1.9); let snore = 2; M.tick(dt => { snore -= dt; if (snore < 0) { snore = 3.4; M.sfx('snore', kay, { vol: .7 }); } });
        await M.interact({ x: p.door ? p.door.x : p.x, y: p.y, z: p.door ? p.door.z : p.z }, { label: T.doorUse, text: T.door, hold: 1.2, r: 1.8, prio: 1.5 }); if (p.id) { const D = BY.rt.door(p.id); if (D) { D.locked = false; } M.open(p.id, true, { silent: true }); } M.sfx('lock_open', p, { vol: .5 }); const u = R && R.ok ? U.nearUse('desk', R.at(3, 0), 3.2) : null, at = u ? { x: u.x, y: p.y, z: u.z, h: u.y - p.y } : R && R.ok ? Object.assign(R.stand(3.4, .5), { h: .8 }) : { x: p.x, y: p.y, z: p.z, h: 1.1 };
        await M.interact(at, { label: T.deskUse, text: T.desk, y: at.h, r: 1.9, prio: 1.5 }); U.hud('sub', T.list[0], T.list[1], 7); M.sfx('paper', BY.player); await M.wait(1.6); const seen = {}; for (;;) { const k = await M.choice(T.drawers.map(q => ({ text: q[0], value: q[1], disabled: !!seen[q[1]] })), { title: T.which }) || 2; M.sfx('drawer_open', BY.player); if (k === 2) break; seen[k] = 1; if (k === 3) { U.hud('sub', T.three[0], T.three[1], 5); await M.wait(2.6); } else { d.card = 1; U.aud('loop', 'mis_card', 'music_box', { x: at.x, y: at.y + .8, z: at.z, vol: 1 }); M.stepEnd(() => U.aud('loop', 'mis_card', null)); if (BY.law && BY.law.noise) BY.law.noise({ x: at.x, y: at.y + .8, z: at.z, r: N.card, kind: 'music', by: 'player' }); for (const l of T.card) await M.say(...l); await ST.mash(M, { text: T.cardOff, sec: 5, loss: .2, gain: .16, sound: 'paper' }); U.aud('loop', 'mis_card', null); U.hud('toast', T.cardOff, 2.5); } }
        M.sfx('pick', BY.player); await M.talk(T.got); const c = BY.combat && BY.combat.ammo ? BY.combat.ammo('alarm') > 0 : true, s = await M.choice(T.swap.map(q => ({ text: q[0] + (q[1] === 'alarm' && !c ? T.noClock : ''), value: q[1], disabled: q[1] === 'alarm' && !c })), { title: T.swapQ }) || 'none'; d.swap = s; if (s === 'alarm') U.combat('take', 'alarm', 1); U.hud('toast', T.swapR[s], 3); M.sfx('drawer_close', BY.player); d.desk = [at.x, at.y + .8, at.z]; await M.wait(.6);
      }
    }, {
      name: '回家的路', pos: 'room:112', async run(M, d) {
        night(M, d, ROUND2); M.music('stealth'); const b = BY.player.body; if (d.swap === 'alarm') { let t = N.ring, on = false; M.tick(dt => { t -= dt; if (!on && t <= 0) { on = true; t = N.ringLen; const q = d.desk || [b.x, b.y, b.z]; U.aud('loop', 'mis_clock', 'alarm_clock', { x: q[0], y: q[1], z: q[2], vol: 1.3 }); if (BY.law && BY.law.noise) BY.law.noise({ x: q[0], y: q[1], z: q[2], r: 60, kind: 'alarm', by: 'npc' }); if (BY.guards && BY.guards.send) for (const id of ['c1', 'c2']) BY.guards.send(id, { x: U.place('room:112').x, y: 0, z: U.place('room:112').z }); U.hud('note', { title: T.ring[0], text: T.ring[1], icon: 'alarm', sec: 5 }); } else if (on && t <= 0) { U.aud('loop', 'mis_clock', null); return false; } }); M.stepEnd(() => U.aud('loop', 'mis_clock', null)); }
        let told = false; const cp = U.place('counter'); M.tick(() => { if (!told && U.near(cp, 4.5)) { told = true; now({ x: cp.x - 1.5, y: 0, z: cp.z, seed: 4409, role: 'staff' }, '秀琴阿姨', T.aunt2[0], 3.4, { seed: 4409, role: 'staff', vol: .7 }); } }); await M.go('room:217', { text: T.back217, r: 1.6 }); M.music(null); const p = U.place('room:217'), akai = M.actor('akai', p, { put: 1 });
        await M.scene(async S => { const D = M.A.double || BY.player; akai.face(D); for (const l of T.end) { await S.say(l[0], l[1], Object.assign({ quiet: /^（用氣音）/.test(l[1]) }, l[2])); } S.sfx('door_pound', p); await S.say('隔壁', T.endNote, { shot: 'two' }); });
      }
    }]
  });
})();
