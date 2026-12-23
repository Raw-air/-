/* 碧苑 — chapter 5: 洗衣大作戰 (a washer that wants to leave, pegs in the wind, stolen laundry, cleaning the third floor). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  const N = { reward: 500, time: 720, coin: 20, again: 10, wash: .64, steal: 22.2, shut: 22.97, hold: 7.5, bribe: 60, thanks: 60, lineH: 1.95, gap: .66, zone: .15, zoneLess: .008 };
  const CLOTH = [['jersey', '23 號球衣'], ['jersey2', '備用的 23 號球衣'], ['boxers', '恐龍內褲（不要問）'], ['tee', '你的白T（曾經是白的）'], ['towel', '毛巾'], ['sock', '右腳襪子', 1], ['sockL', '左腳襪子', 1]];
  const T = {
    title: '洗衣大作戰', brief: '大熊的球衣已經會自己走路了。洗它，曬它，然後把它搶回來。',
    call: ['學弟嗎？我是大熊。你有沒有聞到什麼？', ['me', '有。我以為是水管。'], '不是水管，是我的球衣。明天系際盃，拜託你來一下籃框這邊。'],
    intro: [
      ['bear', '來了喔。你站那邊就好，那邊是上風處。'], ['me', '……這是什麼味道？'], ['bear', '兩個禮拜的努力。'], ['bear', '明天系際盃。我洗過一次，洗衣機洗到一半把門打開，叫我拿回去。'], ['me', '洗衣機會講話？'], ['bear', '它用燈號講的。'],
      ['bear', '你也丟兩件進來，一起洗比較省。我要練罰球，籃子給你。'], ['me', '這籃子在動。'], ['bear', '那是風。'], ['bear', '……應該是風。']
    ],
    basket: '洗衣籃', toWash: '把{b:洗衣籃}抱到{b:洗衣機}那邊', pick: '找一台{b:可以用的}洗衣機',
    m1: ['第一台：轉動中', '「剩 53 分。我在趕報告，不要催我，也不要催洗衣機。」'], m3: ['第三台：貼了紙條', '「故障。不要踢。踢過了。」'], m2: '第二台：洗好了，沒人收',
    m2q: '裡面的衣服已經洗好很久了，久到有自己的個性', m2a: [['折好放旁邊，留張紙條', 'fold'], ['直接倒在機器上面', 'dump'], ['等他來收', 'wait']], m2wait: '你等了三十秒，覺得自己已經盡力了。', fold: '連襪子都幫他配對了。你對自己感到有點害怕。', dump: '嘩啦。有一件滑到地上，你用腳把它推回去。', foldNote: ['衣服的主人', '謝謝你幫我折衣服。我女朋友都沒有折過。錢給你買飲料。'], dumpPost: '是誰把我的內褲倒在洗衣機上面。它現在變成一件公共藝術。',
    coin: n => `投幣 NT$${n}，開始洗`, noCoin: '你沒有零錢。大熊的球衣口袋裡有四個銅板，還有半塊口香糖。', prog: '選一個模式', progA: [['標準（38 分）', 1], ['強力（38 分，但是比較生氣）', 2], ['大熊建議：「多加一匙，跟它說加油」', 3]], progR: ['它嘆了一口氣，開始轉。', '它好像認得這件球衣。它不高興。', '「加油。」……洗衣機抖了一下，不知道是感動還是害怕。'],
    walk: '洗衣機要走了！壓住它！', walkSay: '欸、欸、欸！你要去哪裡！', walkNo: n => `它走了三步，停下來思考人生。再投 NT$${n}，好好談一次。`, walkYes: '它冷靜了。你們之間有了一點感情。', later: '三十八分鐘以後', laterT: '你跟洗衣機坐在一起，兩個人都沒有講話。',
    toDry: '拿去{b:烘衣機}烘乾', dry: ['看一下烘衣機', '「故障。不要踢。踢過了。」'], drySay: [['me', '……字跡一樣。'], ['an', '啊，你也要烘衣服喔？它們一起壞的，感情很好。'], ['an', '用曬的啦。可是曬衣場的門十一點以後打開會叫，九十二分貝。我測過。']],
    toLine: '在 23:00 以前，把衣服拿去{b:曬衣場}', shut: '十一點了，曬衣場的門會叫。你也想叫', wet: '濕的，好重。它在滴水，你也是。',
    hang: (i, n) => `曬衣服 {b:${i}/${n}}`, hangHelp: '風大的時候不要急。等指針慢下來，在{b:綠色}的地方按 {key:interact} 夾好。\n沒夾好的，風會幫你處理。', peg: (n, k, m) => `${n}　第 ${k}/${m} 支夾子`, miss: ['夾到空氣。', '夾到手。很痛。', '夾到自己的袖子。'], gust: '風來了——', fly: n => `${n}飛走了！`, flyGo: n => `把{b:${n}}追回來`, hop: '它又飛了。它有它的夢想。', got: n => `抓到${n}了`, backTo: '回到{b:曬衣繩}', hung: [['me', '很好，很整齊。好像一支很香的隊伍。']],
    nap: ['22:12', '你回房間躺了一下。真的只有一下。'], callAn: [['an', '喂？我、我不確定該不該打這通電話。'], ['me', '怎麼了？'], ['an', '你的白T剛剛從我面前走過去。'], ['me', '被風吹的？'], ['an', '裡面有人。'], ['an', '後面還有兩件 23 號，走得很整齊。往三樓。']],
    toLine2: '回{b:曬衣場}看看', note: '讀夾在繩子上的紙條', noteT: ['夾在曬衣繩上的紙條', '「要衣服，三樓 316。襪子一隻十塊，恐龍那件免費，拜託拿走。——藍白拖幫」'],
    bear: [['bear', '……我的球衣呢？'], ['me', '被請去三樓了。'], ['bear', '（安靜了五秒。整個曬衣場都跟著安靜。）', { quiet: true, sec: 3 }], ['bear', '我不喜歡吵架。'], ['me', '我也不喜歡。'], ['bear', '所以我們不要吵。我們去打掃。'], ['me', '打掃？'], ['bear', '三樓很髒。拿著。', { anim: 'give' }]],
    toGang: '跟大熊去{b:三樓 316} 打掃', gang: [
      ['g2', '你們誰？'], ['bear', '我是 23 號。'], ['g3', '我身上這件也是 23 號。'], ['me', '那件三個小時前還在曬衣場。'], ['g4', '曬衣場是公共空間。公共空間的東西，就是大家的。'], ['me', '那飲水機你怎麼不搬走？'], ['g4', '……我們試過了。'], ['g2', '保護費啦。欸，這件領子後面有縫名字——「大熊寶貝」？'], ['bear', '那是我媽縫的。'], ['g2', '寶貝～'], ['bear', '……學弟，你退後一點，我要開始打掃了。']
    ],
    how: '怎麼做？', howA: [['大熊，上！', 'fight'], [`請他們喝飲料，換回衣服（NT$${N.bribe}）`, 'pay'], ['「雷教官在你們後面。」', 'bluff']], pay: [['g2', '一人一罐喔？……成交。我們也是講道理的人。'], ['g4', '恐龍那件拜託也帶走。它晚上會看我。'], ['bear', '……我掃把都舉起來了。']], bluff: [['g3', '哪裡？'], ['g4', '我沒看到啊。'], ['g2', '……欸不對，他說的是『你們後面』，後面是牆壁！']],
    fight: n => `打掃三樓：還有 {b:${n}} 個人`, fightHelp: '{key:attack} 揮掃把，按住 {key:aim} 擋。掃腳會跌倒。大熊會幫忙，別打到他。', out: ['我的拖鞋！我的拖鞋飛了！', '好了好了！我自己會去回收！', '寶貝很強……大熊寶貝很強……'],
    zi: [['zi', '三樓！什麼聲音！', { mood: 'angry' }], ['g2', '（小聲）掃把！全部拿掃把！'], ['zi', '……你們在幹嘛？'], ['g2', '報告學長，打掃。'], ['zi', '晚上十點半？'], ['bear', '髒東西晚上比較明顯。'], ['zi', '……'], ['zi', '很好。三樓自動自發，本樓層加兩分。我就知道我管理有方。'], ['zi', '繼續掃，掃到會反光。我要拍照給舍長看。'], ['g2', '……他走了。現在真的要掃嗎？'], ['bear', '掃。']],
    ziPay: [['zi', '三樓！什麼聲音！', { mood: 'angry' }], ['g2', '報告學長，是友情的聲音。'], ['zi', '……你們幾個，手上為什麼有掃把？'], ['bear', '打掃。'], ['zi', '晚上十點半？很好。本樓層加兩分，我就知道我管理有方。']],
    collect: n => `把衣服{b:收回來}（${n}/6）`, col: n => '收' + n, sock: [['me', '一、二、三……襪子怎麼只有一隻？左腳的呢？'], ['g2', '另一隻我們沒拿。真的。它自己走的。'], ['bear', '……它一直都比較獨立。']],
    home: '把衣服抱回 {b:217}', end: [['akai', '這是什麼味道？'], ['me', '乾淨。'], ['akai', '好陌生喔。'], ['bear', '（聞）……嗯。', { quiet: true }], ['me', '洗不掉？'], ['bear', '還有一點點。沒關係，那是我。'], ['bear', '這個給你，我媽說有人幫忙要包紅包。'], ['me', '襪子少一隻，對不起。'], ['bear', '沒關係。它長大了。'], ['bear', '掃把你留著。三樓以後應該還會再髒。']], endFly: [['akai', '恐龍上面為什麼有草？'], ['me', '它去過侏羅紀。']],
    post: '三樓今天好乾淨。晚上十點半有六個人在掃地，我以為我在做夢，夢裡還有人叫我腳抬高。'
  };

  /* washers next to each other: real ones of the level or three places along the wall */
  const washers = () => { const p = U.place('washer1'), l = BY.rt.uses.filter(u => u.type === 'washer' && Math.abs(u.y - p.y - .9) < 1.4 && U.dist(u, p) < 6).sort((a, b) => U.dist(a, p) - U.dist(b, p)).slice(0, 3); if (l.length >= 3) return l.map(u => Object.assign(U.inFront(u, .55), { y: p.y, u })); const a = p.ry || 0, f = [Math.sin(a), Math.cos(a)]; return [-1, 0, 1].map(k => ({ x: p.x - f[0] * .5 + f[1] * k * .85, y: p.y, z: p.z - f[1] * .5 - f[0] * k * .85, ry: a })); };
  const basket = (M, o) => M.carry('basket', Object.assign({ label: T.basket, slow: .24, make: () => ST.mesh.basket() }, o));
  const shut = M => M.failIf(() => G.hour >= N.shut || G.hour < 6, T.shut);

  /* the line: where the pieces hang, and which way the wind blows */
  const lineOf = () => { const p = U.place('line'), yaw = BY.yawOf(p.ry || 0), f = [Math.sin(yaw), -Math.cos(yaw)], r = [Math.cos(yaw), Math.sin(yaw)], u = p.use, c = u ? { x: u.x, z: u.z } : { x: p.x + f[0] * .8, z: p.z + f[1] * .8 }; return { p, f, r, y: p.y + (u && u.lineY ? u.lineY - p.y : N.lineH), real: !!u, at: k => ({ x: c.x + r[0] * k, z: c.z + r[1] * k }), ry: Math.atan2(-f[0], -f[1]) }; };
  const rope = (M, L) => { if (L.real) return; const T3 = window.THREE, g = new T3.Group(), m = ST.mat.steel(); const q = new T3.Mesh(new T3.CylinderGeometry(.004, .004, 5.2, 5), ST.mat.white()); q.rotation.z = Math.PI / 2; q.position.y = N.lineH; g.add(q); for (const s of [-1, 1]) ST.kit.cyl(g, m, s * 2.6, 0, 0, .025, .025, N.lineH + .05, 10); const c = L.at(0); ST.prop(M, g, { x: c.x, y: L.p.y, z: c.z, ry: L.ry }, { shadow: false }); };

  async function hang(M, d) {
    const L = lineOf(), W = ST.wind, n = CLOTH.length, up = []; W.calm(); rope(M, L); let gT = false; M.o.cloth = up; M.tick(dt => { const v = W.tick(dt), t = G.t; for (const c of up) if (!c.dead) c.sway(t, v); if (W.gust > .3 && !gT) { gT = true; U.hud('toast', T.gust, 1.4); M.sfx('wind', L.p, { vol: .8 }); if (BY.gfx.particles) BY.gfx.particles.burst('leaf', [L.p.x, L.p.y + 1.2, L.p.z], [L.r[0], .3, L.r[1]], 10); } else if (W.gust < .05) gT = false; }); M.help(T.hangHelp, 12);
    for (let i = 0; i < n; i++) {
      const [k, name, one] = CLOTH[i], at = L.at((i - (n - 1) / 2) * N.gap), need = one ? 1 : 2; let ok = false; while (!ok) {
        M.objective(T.hang(i, n)); if (!U.near(L.p, 1.9)) await M.go('line', { text: T.backTo, r: 1.5 }); const c = ST.prop(M, ST.cloth(k), { x: at.x, y: L.y, z: at.z, ry: L.ry }, { shadow: false }); up.push(c); BY.player.yaw = Math.atan2(at.x - BY.player.body.x, -(at.z - BY.player.body.z)); BY.player.pitch = .12; M.sfx('cloth', BY.player); let miss = 0, pegs = 0;
        while (pegs < need) { const r = await ST.timing(M, { zone: N.zone - i * N.zoneLess, label: T.peg(name, pegs + 1, need), speed: () => 2.3 + W.v * 6.5, amp: () => .5 + Math.min(.5, W.v * .6), sound: ['clothes_pin', 'cloth_shake'] }); if (r.ok) { pegs++; continue; } miss++; if (miss > 1 || W.gust > .55) break; U.hud('toast', U.pick(T.miss), 1.6); }
        if (pegs === need) { ok = true; U.uis('ok'); } else { d.flown = (d.flown || 0) + 1; up.splice(up.indexOf(c), 1); await fly(M, c, name, L); }
      }
    }
    M.objective(null);
  }
  /* a piece sails away, lands in the grass and must be fetched ; the first time it hops once more */
  async function fly(M, c, name, L) {
    const from = { x: c.position.x, y: c.position.y, z: c.position.z }, s = Math.random() < .5 ? -1 : 1, spot = q => BY.places.stand(q); let to = spot({ x: L.p.x + L.r[0] * s * 4.6 - L.f[0] * .6, y: L.p.y, z: L.p.z + L.r[1] * s * 4.6 - L.f[1] * .6 }); if (!BY.phys.los(L.p.x, L.p.y + 1.5, L.p.z, to.x, to.y + .5, to.z)) to = spot({ x: L.p.x - L.r[0] * s * 3.4, y: L.p.y, z: L.p.z - L.r[1] * s * 3.4 }); U.hud('sub', '你', T.fly(name), 2); M.sfx('whoosh', c.position);
    const glide = (a, b, sec, h) => { let t = 0; return M._wait(dt => { t += dt / sec; const q = Math.min(1, t), e = q * (2 - q); c.position.set(a.x + (b.x - a.x) * e, a.y + (b.y + .06 - a.y) * q + Math.sin(q * Math.PI) * h, a.z + (b.z - a.z) * e); c.rotation.y += dt * 5; c.rotation.x = q * 1.5; c.sway(G.t, .7); return q >= 1; }); };
    await glide(from, to, 1.5, .9); const b = M.blip(null, () => c.position, { color: 'green', label: name, route: true }); let hops = 0, hit = false; M.objective(T.flyGo(name)); let sp = null; const lie = () => { sp = M.spot({ x: to.x, y: to.y, z: to.z }, { label: '抓住' + name, y: .3, r: 1.6, blip: false, prio: 1, fn: () => { hit = true; } }); M.want({ kind: 'use', test: it => it === sp.it, list: [sp.it] }); }; lie();
    while (!hit) { await M.until(() => hit || !hops && U.near(to, 1.7)); if (hit) break; hops = 1; sp.remove(); const a = { x: to.x, y: to.y + .06, z: to.z }; to = spot({ x: to.x + (to.x - BY.player.body.x) * 1.1 + (Math.random() - .5), y: to.y, z: to.z + (to.z - BY.player.body.z) * 1.1 + (Math.random() - .5) }); if (!BY.phys.los(a.x, a.y + .5, a.z, to.x, to.y + .5, to.z)) to = { x: a.x, y: a.y - .06, z: a.z }; U.hud('toast', T.hop, 2); M.sfx('cloth_shake', a); await glide(a, to, .8, .7); lie(); }
    sp.remove(); b.remove(); M.A.want = null; c.kill(); M.sfx('pick', BY.player); U.hud('toast', T.got(name), 1.6);
  }

  BY.missions.def({
    id: 'm05', no: 5, title: T.title, brief: T.brief, giver: 'bear', start: 'hoop', after: ['m04'], hours: [14, 20.5], reward: N.reward, call: { after: 20, lines: T.call }, post: { text: T.post, by: '三樓靠北組', likes: 187 },
    medals: { time: N.time, clean: { t: '沒有一件衣服被風帶走', f: A => !A.d.flown } },
    stages: [{
      name: '籃框下', cp: false, async run(M) { const p = U.place('hoop'), bear = M.actor('bear', p); await M.scene(async S => { bear.face(M.A.double || BY.player); for (const l of T.intro) await S.say(...l); }, { fade: true, at: BY.places.stand({ x: p.x + Math.sin(p.ry || 0) * 1.5, y: p.y, z: p.z + Math.cos(p.ry || 0) * 1.5, ry: (p.ry || 0) + Math.PI }), end: () => { if (bear.play) bear.play('idle2', { loop: true }); } }); }
    }, {
      name: '洗衣機', pos: 'hoop', async run(M, d) {
        shut(M); const c = basket(M), W = washers(); await M.go('washer1', { text: T.toWash, r: 2.6 }); await M.until(() => c.state === 'held' || U.near(c, 3)); let use = false; M.objective(T.pick); const read = l => () => { U.hud('sub', '紙條', l[1], 4); M.sfx('paper', BY.player); }; const s1 = M.spot(W[1], { label: T.m1[0], fn: read(T.m1) }), s3 = M.spot(W[2], { label: T.m3[0], fn: read(T.m3) }), s2 = M.spot(W[0], { label: T.m2, prio: .8, fn: () => { use = true; } }); let waited = false;
        while (!d.old) { use = false; M.want({ kind: 'use', test: it => it === s2.it, list: [s2.it] }); await M.until(() => use); M.A.want = null; const a = await M.choice(T.m2a.filter(q => q[1] !== 'wait' || !waited).map(q => ({ text: q[0], value: q[1] })), { title: T.m2q }); if (a === 'fold' || a === 'dump') { d.old = a; U.hud('sub', '你', T[a], 3.4); M.sfx('cloth', BY.player); await M.wait(1.6); } else if (a === 'wait') { waited = true; U.hud('toast', T.m2wait, 3); await M.wait(1); } }
        for (const s of [s1, s2, s3]) s.remove(); if (d.old === 'fold' && BY.law && BY.law.good) BY.law.good('kind', 1, T.fold); c.put(); M.sfx('washer_lid_close', W[0]); let pay = N.coin; for (;;) {
          await M.interact(W[0], { label: T.coin(pay), text: T.coin(pay) }); if (G.money >= pay) M.pay(-pay, 'washer'); else { U.hud('sub', '你', T.noCoin, 4); await M.wait(1); } M.sfx('coin_slide', W[0]); await M.wait(.5); if (!d.prog) { const k = await M.choice(T.progA.map(q => ({ text: q[0], value: q[1] })), { title: T.prog }) || 1; d.prog = k; U.hud('toast', T.progR[k - 1], 3); }
          M.sfx('washer_start', W[0]); U.aud('loop', 'mis_washer', 'washer_spin', { x: W[0].x, y: W[0].y + .5, z: W[0].z, vol: .9 }); const off = () => U.aud('loop', 'mis_washer', null); M.stepEnd(off); await M.wait(.6); M.look({ x: W[0].x, y: (BY.phys.groundAt(W[0].x, W[0].z, BY.player.body.y + 1.6, .1) || BY.player.body).y - .45, z: W[0].z }, .5); await M.wait(.8); U.hud('sub', '你', T.walkSay, 2.5); M.objective(T.walk); const ok = await ST.mash(M, { text: T.walk, sec: N.hold, loss: .2 + d.prog * .03, gain: .095, sound: 'metal_crash', onTick: (v, dt) => { if (Math.random() < dt * 9) BY.cam.shake(.12 + (1 - v) * .3, .16); } }); off(); if (ok) { U.hud('toast', T.walkYes, 2.6); break; } M.sfx('washer_done', W[0]); BY.cam.shake(.5, .4); pay = N.again; U.hud('help', T.walkNo(pay), 5); await M.wait(1.2);
        }
        await M.wait(.8); await M.fade(1, .5); G.setHour(Math.min(N.shut - .5, G.hour + N.wash)); U.hud('note', { title: T.later, text: T.laterT, icon: 'washer', sec: 5 }); await M.wait(.6); await M.fade(0, .5); if (d.old === 'fold') { M.message(T.foldNote[0], T.foldNote[1]); G.earn(N.thanks, 'thanks'); } else U.phone('post', { text: T.dumpPost, by: '找內褲的人', likes: 44 });
      }
    }, {
      name: '烘衣機', pos: 'washer1', async run(M) {
        shut(M); basket(M, { quiet: true, slow: .34 }); U.hud('toast', T.wet, 3); let drip = 0; M.tick(dt => { drip -= dt; const b = BY.player.body; if (drip <= 0 && M.A.carry) { drip = .5 + Math.random() * .6; if (BY.player.speed > .5) { M.sfx('drip', b, { vol: .5 }); if (BY.gfx.particles) BY.gfx.particles.burst('water', [b.x, b.y + .8, b.z], [0, -1, 0], 2); } } }); await M.interact('dryer1', { label: T.dry[0], text: T.toDry }); U.hud('sub', '紙條', T.dry[1], 3.6); M.sfx('paper', BY.player); await M.wait(2.2); const p = U.place('dryer1'), an = M.spawn({ who: 'an', copy: false, at: BY.places.stand({ x: p.x + Math.sin(p.ry || 0) * 1.6, y: p.y, z: p.z + Math.cos(p.ry || 0) * 1.6 }) }); an.face(BY.player); M.A.cast.an = M.A.cast.an || an; await M.talk(T.drySay, { near: an }); M.drop('an');
      }
    }, {
      name: '曬衣場', pos: 'dryer1', async run(M, d) { shut(M); const c = basket(M, { quiet: true, slow: .34 }); await M.go('line', { text: T.toLine, r: 1.6 }); await M.until(() => c.state === 'held' || U.near(c, 2.5)); c.put(); const b = BY.player.body, y = BY.player.yaw; ST.prop(M, ST.mesh.basket(), { x: b.x + Math.cos(y) * .6, y: b.y, z: b.z + Math.sin(y) * .6 }); M.law(false); await hang(M, d); await M.talk(T.hung); }
    }, {
      name: '走路的白T', pos: 'line', async run(M) {
        const cl = M.o.cloth || []; await M.fade(1, .6); for (const c of cl) if (c.kill) c.kill(); if (G.hour < N.steal - .05 && G.hour > 6) await M.clock(N.steal); M.teleport('room:217'); U.hud('note', { title: T.nap[0], text: T.nap[1], icon: 'clock', sec: 5 }); await M.wait(.4); await M.fade(0, .6); await M.wait(.6); await M.call('an', T.callAn); await M.go('line', { text: T.toLine2, r: 2.4 });
        const L = lineOf(); rope(M, L); const q = L.at(0), paper = ST.prop(M, ST.mesh.notepaper(), { x: q.x, y: L.y - .24, z: q.z, ry: L.ry }, { shadow: false }); paper.rotation.x = Math.PI / 2; await M.interact({ x: L.p.x, y: L.p.y, z: L.p.z }, { label: T.note, text: T.toLine2, y: 1.5, r: 2.4 }); M.sfx('paper', BY.player); await M.say(...T.noteT, { quiet: true, sec: 6 }); const b = BY.player.body, from = BY.places.stand({ x: b.x - L.f[0] * 6, y: b.y, z: b.z - L.f[1] * 6 }), bear = M.actor('bear', from, { put: 1 }); await M.walk(bear, BY.places.stand({ x: b.x - L.f[0] * 1.6, y: b.y, z: b.z - L.f[1] * 1.6 }), { run: true, sec: 5, force: true }); bear.face(BY.player);
        await M.scene(async S => { bear.face(M.A.double || BY.player); for (const l of T.bear) await S.say(...l); }); M.give('broom', 1); U.combat('select', 'broom');
      }
    }, {
      name: '三樓打掃', pos: 'tower_3', async run(M, d) {
        if (BY.combat && BY.combat.has && !BY.combat.has('broom')) M.give('broom', 1); U.combat('select', 'broom'); const p = U.place('room:316'), bear = M.actor('bear', BY.places.stand({ x: BY.player.body.x + .8, y: BY.player.body.y, z: BY.player.body.z + .8 }), { put: 1 }); if (bear.follow) bear.follow(BY.player, { dist: 1.7, run: true }); const at = (a, b) => BY.places.stand({ x: p.x + a, y: p.y, z: p.z + b, ry: 0 }), g = ['g2', 'g3', 'g4'].map((k, i) => M.actor(k, at([-.5, .1, -.4][i], [-.8, 0, .9][i]), { put: 1 }));
        const rack = []; const names = CLOTH.slice(0, 6); names.forEach(([k, nm], i) => { const s = p.door ? Math.sign(p.door.x - p.x) || 1 : 1, x = (p.door ? p.door.x : p.x + s * .8) - s * .16, z = p.z + 1.5 + i * .62, c = ST.prop(M, ST.cloth(k), { x, y: p.y + 1.78, z, ry: -s * Math.PI / 2 }, { shadow: false }); rack.push({ c, nm, x: x - s * .5, z }); }); M.o.rack = rack; M.tick(() => { for (const r of rack) if (!r.c.dead) r.c.sway(G.t, .06); });
        for (const n of g) if (n.play) n.play('idle2', { loop: true }); await M.go('room:316', { text: T.toGang, r: 3.2, dy: 1.4 }); for (const n of g) n.face(BY.player); await M.talk(T.gang, { near: g[0], r: 8 });
        const can = G.money >= N.bribe, how = await M.choice(T.howA.map(q => ({ text: q[0], value: q[1], disabled: q[1] === 'pay' && !can })), { title: T.how, look: g[0] }) || 'fight'; d.how = how; if (bear.follow) bear.follow(null);
        if (how === 'pay') { M.pay(-N.bribe, 'bribe'); await M.talk(T.pay, { near: g[0] }); } else {
          if (how === 'bluff') { for (const n of g) n.face(BY.yawOf(p.ry || 0) + Math.PI); await M.talk(T.bluff, { near: g[0] }); for (const n of g) if (n.stun) n.stun(2.6); }
          M.music('tension'); M.help(T.fightHelp, 8); let li = 0, bt = 0; const left = () => g.filter(n => !n.down && n.hp > 0 && !n.misOut), tk = M.tick(dt => { bt -= dt; if (bt > 0) return; bt = 1.6; const b = left().sort((x, y) => U.dist(x, bear) - U.dist(y, bear))[0]; if (b && bear.attack && !bear.down) bear.attack(b, { sec: 3 }); }); M.objective(T.fight(3));
          await M.fight(g, { max: 2, hint: T.fightHelp, stay: 1.4, flee: false, onOut: (n, k) => { n.misOut = true; if (n.say) n.say(T.out[li++ % 3]); M.objective(k ? T.fight(k) : null); M.counter('foe', k ? k + '' : null, { icon: 'broom' }); } }); tk.stop(); if (bear.calm) bear.calm(); M.music(null); await M.wait(1.4);
        }
        await M.until(() => !g.some(n => n.down) && !bear.down, 7); for (const n of g) n.misOut = false; await sweep(M, g, bear, p, how === 'pay' ? T.ziPay : T.zi); d.swept = 1;
      }
    }, {
      name: '少一隻襪子', pos: 'room:316', async run(M, d) {
        const p = U.place('room:316'); let rack = M.o.rack; if (!rack) { rack = M.o.rack = []; CLOTH.slice(0, 6).forEach(([k, nm], i) => { const s = p.door ? Math.sign(p.door.x - p.x) || 1 : 1, x = (p.door ? p.door.x : p.x + s * .8) - s * .16, z = p.z + 1.5 + i * .62; rack.push({ c: ST.prop(M, ST.cloth(k), { x, y: p.y + 1.78, z, ry: -s * Math.PI / 2 }, { shadow: false }), nm, x: x - s * .5, z }); }); }
        let n = 0; M.tick(() => { for (const r of rack) if (!r.c.dead) r.c.sway(G.t, .06); }); await M.visit(rack.map(r => ({ at: BY.places.stand({ x: r.x, y: p.y, z: r.z }), label: r.nm, use: T.col(r.nm), y: 1.35, r: 1.7, run: async () => { r.c.kill(); n++; M.sfx('cloth', BY.player); U.combat('play', 'grab'); } })), { text: () => T.collect(n) }); const g2 = M.actorOf('g2') || M.actor('g2', BY.places.stand({ x: p.x, y: p.y, z: p.z - 1.2 }), { put: 1 }), bear = M.actorOf('bear') || M.actor('bear', BY.places.stand({ x: p.x, y: p.y, z: p.z + 1.4 }), { put: 1 }); g2.face(BY.player); bear.face(BY.player); await M.talk(T.sock, { near: bear }); for (const k of ['g2', 'g3', 'g4']) M.drop(k); G.flag('sock', 1);
        const c = basket(M, { quiet: true }); if (bear.follow) bear.follow(BY.player, { dist: 1.8, run: true }); await M.go('room:217', { text: T.home, r: 1.7 }); await M.until(() => c.state === 'held' || U.near(c, 2.4)); c.put(); if (bear.follow) bear.follow(null); const q = U.place('room:217'), akai = M.actor('akai', q); if (U.dist(bear, q) > 3 || Math.abs(bear.y - q.y) > 1) M.put(bear, BY.places.stand({ x: q.x, y: q.y, z: q.z - 1.6 }));
        await M.scene(async S => { const D = M.A.double || BY.player; akai.face(D); bear.face(D); ST.prop(M, ST.mesh.basket(), BY.places.stand({ x: (akai.x + D.x) / 2 || q.x, y: q.y, z: (akai.z + D.z) / 2 || q.z })); for (const l of T.end.slice(0, 3)) await S.say(...l); if (d.flown) for (const l of T.endFly) await S.say(...l); for (const l of T.end.slice(3)) await S.say(...l); });
      }
    }]
  });

  /* 子軒 comes to look, everybody sweeps */
  async function sweep(M, g, bear, p, lines) {
    const zi = M.actor('zi', BY.places.stand({ x: p.x, y: p.y, z: p.z - 8.5 }), { put: 1 }); await M.scene(async S => {
      const D = M.A.double, all = [...g, bear, D].filter(Boolean); all.forEach((n, i) => { if (n.calm) n.calm(); if (n.maxHp) n.hp = n.maxHp; M.put(n, BY.places.stand({ x: p.x + (i % 2 ? .45 : -.45), y: p.y, z: p.z - .6 + i * .75, ry: i * 1.3 })); }); const w = zi.goto ? zi.goto({ x: p.x, y: p.y, z: p.z - 2.6 }, { r: .5, timeout: 9 }) : null; await S.say(...lines[0]); if (lines === T.zi) await S.say(...lines[1]); for (const n of all) { if (n.carry) n.carry('broom'); if (n.play) n.play('sweep', { loop: true }); } S.shot({ pos: { x: p.x, y: p.y + .9, z: p.z - 3.4 }, look: { x: p.x, y: p.y, z: p.z + 1 }, fov: 52 }); await S.upTo(w, 5); await S.wait(.6);
      for (const l of lines.slice(lines === T.zi ? 2 : 1)) { await S.say(l[0], l[1], Object.assign({ shot: l[0] === 'zi' ? undefined : 'close' }, l[2])); if (/反光|管理有方。$/.test(l[1]) && l[0] === 'zi' && zi.goto) zi.goto('corE3', { timeout: 20 }); }
    }, { end: () => { for (const n of [...g, bear]) if (n.carry) n.carry(null); } }); M.drop('zi');
  }
})();
