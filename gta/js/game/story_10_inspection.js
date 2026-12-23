/* 碧苑 — chapter 10: 突擊檢查 (four forbidden things, four hiding places, one megaphone with fresh batteries). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  /* first: seconds before the first room ; room: seconds per room ; eye: how far / how fast he notices what you carry ; answer: seconds for an excuse */
  const N = { each: 250, need: 3, clock: 20, first: 24, room: 8.5, walk: 1.75, eyeR: 9.5, eyeA: 1.25, eye: .62, answer: 9, calm: 11, burn: 7.5, cool: 2.6, rattle: 3.4, hear: 15, wriggle: [9, 14], pet: 2.1, catV: 4.2, hops: 2, time: 260 };
  const TOUR = [227, 225, 223, 221, 219, 217, 215, 213, 214, 216, 218];
  const T = {
    title: '突擊檢查', brief: '雷教官的大聲公換了新電池。四樣不能存在的東西，要在他到之前消失。',
    call: ['喂喂喂喂喂？', ['me', '小安？你在抖嗎？'], '我、我沒有抖，是電話在抖。雷教官剛剛去倉庫領了電池。四顆。大顆的那種。', ['me', '所以？'], '大聲公要吃四顆！二十點，突擊檢查！交誼廳，快！'],
    intro: [
      ['an', '二十點，二樓，從最北邊那間開始，一間一間來。'], ['me', '我們寢室有什麼不能有的嗎？'], ['an', '……'], ['an', '阿凱有{b:電鍋}。221 有{b:電湯匙}。215 有一副{b:麻將}。218 有……一隻{b:貓}。'], ['me', '貓？'], ['an', '叫保證金。因為交出去就拿不回來了。'],
      ['an', '舍規第十五條，違禁品沒收，全寢連坐，還要念悔過書，用大聲公念。'], ['me', '那你緊張什麼？你又沒有。'], ['an', '我怕我會說出來。我控制不了自己。'], ['an', '藏哪裡都好！{b:故障的烘衣機}、{b:阿姨的櫃台}、{b:沙發底下}……'], ['me', '輔導員室呢？'], ['an', '那是教官自己的辦公——'], ['an', '……你是天才，還是瘋子？'], ['mega', '（大聲公）喂。喂。一二三，三二一。……很好。整棟都聽得到了。'], ['an', '啊啊啊啊啊。']
    ],
    obj: (n, k) => `把違禁品藏起來　藏好 {b:${n}}／沒收 {b:${k}}`, help: '一次只能拿一樣。拿著的時候不要被教官看到。\n他會{b:一間一間}查，看地圖上的紅點。被攔下來，就靠一張嘴。', near: '再被沒收一樣就完了', failed: '二樓的違禁品被一網打盡。悔過書要用大聲公念',
    items: {
      coil: { room: 221, name: '電湯匙', give: ['221 的同學', '剛煮完麵，還很燙！不要握那邊！也不要握這邊！'], late: '221！這是什麼！電湯匙！你在煮什麼！……還有剩嗎！' },
      cooker: { room: 217, name: '電鍋', give: ['akai', '我的電鍋！裡面有滷蛋，八顆。少一顆我會知道。'], late: '217！電鍋！還插著電！……滷得不錯！沒收！' },
      mahjong: { room: 215, name: '麻將', give: ['215 的同學', '慢慢走就好，你一跑，它們就會聊天。'], late: '215！一百四十四張！你們這是在開什麼研討會！' },
      cat: { room: 218, name: '保證金', give: ['218 的同學', '牠很乖。牠只是不喜歡被抱、不喜歡走路、不喜歡停下來。'], late: '218！……這是……貓？……過來。過來教官這裡。……沒收！我親自保管！' }
    },
    take: n => `拿${n}`, hot: ['燙燙燙！', '它還是紅的！', '手！我的手！'], hotBar: '手的溫度', rattle: ['嘩啦嘩啦嘩啦——', '（麻將：碰！）', '（麻將：聽牌了！）'], meow: ['喵。', '喵——', '……嗚。', '喵喵喵。', '（盯著你看）'], wriggle: '牠開始扭了！', petHelp: '{key:interact} 摸摸牠！', purr: '呼嚕呼嚕……', jumped: '保證金跑了！', catch: '抱起保證金', catObj: '把{b:保證金}抱回來',
    hide: { dryer: ['塞進故障的烘衣機', 'dryer1'], aunt: ['拜託阿姨', 'counter'], sofa: ['塞到沙發底下', 'lounge'], lei: ['藏進輔導員室（他現在不在）', 'room:111'] }, put: {
      dryer: { coil: '烘衣機裡多了一支湯匙。它們會處得來，都是用電的。', cooker: '放進去剛剛好，好像它本來就是裝電鍋的。', mahjong: '轉起來應該很好聽。', cat: '牠在裡面轉了一圈，坐下了。故障的東西，牠最喜歡。' }, aunt: { coil: '「放腳邊。這支比我的還新。」', cooker: '「裡面有滷蛋喔？……現在剩七顆。」', mahjong: '「放腳邊。三缺一再叫我。」', cat: '「放腳邊。牠上禮拜就是在這邊出生的，回娘家。」' },
      sofa: { coil: '貼個紙條：「這一區不要坐。真的。」', cooker: '沙發高了五公分，看起來比較貴。', mahjong: '有人坐下去，沙發說：「碰。」', cat: '牠從另一邊走出來。你再塞一次。牠又從另一邊走出來。……好，牠自己決定留下來。' }, lei: { coil: '你把它插在他的筆筒裡。看起來很專業。', cooker: '你把它放在他的鋼盔旁邊。長得幾乎一樣。', mahjong: '抽屜一打開……裡面已經有一副了。', cat: '牠跳上他的椅子，坐下，看起來比他還像教官。' } },
    door: ['227！開門！檢查！', '棉被！這是棉被還是山！', '窗戶打開！通風！', '床底下！……你是誰？出來！', '這個味道！是襪子還是起司！', '很好！很乾淨！……你剛剛才掃的吧！', '不要跟我說那是「朋友的」！', '桌子上那是什麼！……喔，是我發的傳單。', '下一間！'], hear: '什麼聲音！',
    stop: ['站住！', '你手上那個！是什麼！'], q: n => `怎麼解釋你手上的${n}？`, excuses: {
      coil: [['這是麥克風。', 1, [['lei', '……麥克風？'], ['lei', '唱。校歌。'], ['me', '♪ 碧——苑——之——光——照——四——方——'], ['lei', '……'], ['lei', '（立正）字正腔圓！去！']]], ['這是打蛋器。', 0, [['lei', '打什麼蛋！宿舍哪來的蛋！']]], ['我撿到的。', 0, [['lei', '撿到要交公！很好！謝謝你！']]]],
      cooker: [['這是安全帽。', 1, [['lei', '你在室內戴什麼安全帽！'], ['me', '天花板會掉。'], ['lei', '（看了一眼天花板）'], ['lei', '……戴上。……很合。注意安全！']]], ['社團的鼓。', 0, [['lei', '打一段。'], ['me', '（咚。咚。……有一顆滷蛋滾出來。）'], ['lei', '這顆鼓，沒收！']]], ['我的便當盒。', 0, [['lei', '你一餐吃六人份！']]]],
      mahjong: [['國文作業。', 1, [['lei', '國文作業？'], ['me', '用「中、發、白」造句。'], ['lei', '造。'], ['me', '「中」午起床，「發」現頭髮「白」了。'], ['lei', '……（沉默）'], ['lei', '……寫得很深。去吧，孩子。']]], ['積木。', 0, [['lei', '你幾歲！']]], ['我奶奶的。', 0, [['lei', '叫你奶奶來領！']]]],
      cat: [['圍巾。', 1, [['lei', '圍巾會動？'], ['me', '進口的。'], ['保證金', '喵。'], ['lei', '……還會叫？'], ['me', '高級的才會。'], ['lei', '（摸了一下）……很暖。天氣冷，圍好。去。']]], ['襪子，很久沒洗。', 0, [['lei', '襪子有尾巴？'], ['me', '……真的很久沒洗。'], ['lei', '沒收！我……我親自洗！']]], ['交換學生。', 0, [['lei', '哪一國的！'], ['保證金', '喵。'], ['lei', '……喵國的，沒收。']]]]
    }, silent: [['lei', '說不出話來了吧！沒收！']], used: '（剛剛用過了）', ok: '他相信了。你自己都不太相信。',
    fin: '去{b:輔導員室}門口找小安', end: [['an', '他回去了。他真的回去了。四……不對，我算一下，藏了 {n} 樣。'], ['me', '貓呢？'], ['an', '……你聽。'], ['mega', '（全棟廣播）……誰是最棒的小朋友呀～'], ['mega', '（全棟廣播）是你呀～就是你呀～肚子餓餓嗎～'], ['保證金', '（全棟廣播）喵。'], ['an', '……大聲公沒有關。'], ['mega', '（全棟廣播）保證金乖～教官今天罵人罵得好累喔～你有沒有想教官呀～'], ['me', '整棟都聽得到。'], ['an', '整棟都在聽。你看，連中隊長都坐下來了。'], ['mega', '（全棟廣播）……這個紅色的燈怎麼亮著……'], ['mega', '（全棟廣播）……', { sec: 2 }], ['mega', '（全棟廣播）剛剛那個是！廣播劇！第一集！全體解散！'], ['an', '……第二集什麼時候播？']],
    endPay: ['an', '這是大家的謝禮。一樣東西兩百五。我有開收據。'], post: '請問昨天晚上八點廣播劇《教官與貓》什麼時候播第二集？我們寢室四個人都哭了。', lost: n => `${n}被沒收了`, hidN: n => `${n}藏好了`
  };
  const KEYS = Object.keys(T.items);
  BY.missions.cast.mega = BY.missions.cast.mega || { name: '雷教官', role: 'officer', seed: 7001, col: '#ff4d4d' };
  ST.mesh.mahjong = () => { const g = new window.THREE.Group(), K = ST.kit; K.box(g, BY.gfx.dynMaterial({ color: 0x5b3a22, rough: .6 }), 0, 0, 0, .34, .1, .24); const r = BY.rng(4), t = ST.mat.white(), b = ST.mat.green(); for (let i = 0; i < 22; i++) { const x = r.range(-.13, .13), z = r.range(-.09, .09), a = r() * 3; K.box(g, t, x, .1 + (i > 14 ? .018 : 0), z, .024, .014, .033, a); K.box(g, b, x, .096 + (i > 14 ? .018 : 0), z, .024, .005, .033, a); } return g; };
  const make = { coil: () => { const g = ST.mesh.coil(); g.scale.setScalar(1.4); return g; }, cooker: () => ST.mesh.cooker(), mahjong: () => ST.mesh.mahjong(), cat: () => ST.mesh.cat() };
  const slow = { coil: 0, cooker: .34, mahjong: .12, cat: .1 };

  /* a little animal running along a path of the navigation net */
  function scamper(M, obj, to, v) {
    const p = obj.position, path = BY.nav && BY.nav.ready && BY.nav.path && BY.nav.path({ x: p.x, y: p.y, z: p.z }, to) || [to]; let i = 0, t = 0; return M._wait(dt => { t += dt; const q = path[Math.min(i, path.length - 1)], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), s = v * dt; if (l < .12 || s >= l) { if (l > .001) { p.x = q.x; p.z = q.z; } p.y = q.y; if (++i >= path.length) { if (obj.anim) obj.anim(G.t, { sit: 1 }); return true; } } else { p.x += dx / l * s; p.z += dz / l * s; p.y += (q.y - p.y) * Math.min(1, s / l * 1.5); obj.rotation.y = Math.atan2(dx, dz); } if (obj.anim) obj.anim(G.t, { walk: 1 }); return t > 14; });
  }

  /* the officer on his round */
  function tour(M, d, lei) {
    const S = d.tour || (d.tour = { i: 0, t: N.first }), rooms = TOUR.filter(n => U.room(n)); let st = S.i || S.t < N.first ? 'walk' : 'wait', busy = false, li = 0, go = 0, ear = null; const R = { stop: false, get done() { return S.i >= rooms.length; }, hold(v) { busy = v; if (v && lei.stop) lei.stop(); if (!v) { st = 'walk'; go = 0; } } };
    const yell = t => ST.tell(lei, '雷教官', t, 2.4, { role: 'officer', seed: 7001, mood: 'angry', pa: true }); M.stepEnd(BY.on('noise', o => { if (!o || busy || R.done || st === 'wait') return; const l = Math.hypot(o.x - lei.x, o.z - lei.z) + Math.abs(o.y - lei.y) * 2; if (l < Math.min(o.r || N.hear, 40)) { ear = { x: o.x, y: Math.max(0, o.y - .8), z: o.z, t: 7 }; yell(T.hear); if (lei.goto) lei.goto(ear, { run: true, r: 1.5, timeout: 8 }); } }));
    M.tick(dt => {
      if (R.stop || busy || M.A.scene) return; if (ear) { ear.t -= dt; if (ear.t <= 0) { ear = null; st = 'walk'; go = 0; } return; } if (R.done) return; S.t -= dt; const n = rooms[S.i], p = U.room(n); M.counter('tour', n + ' 室', { icon: 'mega', label: '教官' });
      if (st === 'wait') { if (S.t <= 0) { st = 'walk'; go = 0; } return; } if (st === 'walk') { go -= dt; if (U.dist(lei, p) < 1.3 && Math.abs(lei.y - p.y) < 1) { st = 'room'; S.t = N.room; lei.face(BY.yawOf(p.ry || 0)); if (lei.play) lei.play('point', { loop: true, dur: 2 }); M.sfx('door_pound', p); const k = KEYS.find(q => T.items[q].room === n && !d.it[q]); if (k) { d.it[k] = 'lost'; yell(T.items[k].late); lost(M, d, k); } else yell(T.door[li++ % T.door.length].replace(/^227/, n)); } else if (go <= 0) { go = 3; if (lei.goto) lei.goto({ x: p.x, y: p.y, z: p.z }, { r: .9, v: N.walk, timeout: 20 }); } return; }
      if (st === 'room' && S.t <= 0) { S.i++; st = 'walk'; go = 0; if (R.done) { M.counter('tour', null); if (lei.goto) lei.goto('room:111', { timeout: 60 }); } }
    }); return R;
  }
  const lost = (M, d, k) => { U.uis('bad'); U.hud('note', { title: T.lost(T.items[k].name), text: KEYS.filter(q => d.it[q] === 'lost').length > KEYS.length - N.need - 1 ? T.near : '', icon: 'cross', sec: 4 }); if (M.o.refresh) M.o.refresh(); };

  BY.missions.def({
    id: 'm10', no: 10, title: T.title, brief: T.brief, giver: 'an', start: 'lounge_talk', after: ['m09'], hours: [18, 21], clock: N.clock, reward: 0, call: { after: 20, when: () => G.hour > 9 && G.hour < 21, lines: T.call }, post: { text: T.post, by: '二樓全體', likes: 733 },
    medals: { time: N.time, clean: { t: '四樣全部藏好', f: A => KEYS.every(k => A.d.it && A.d.it[k] === 'hid') } },
    stages: [{
      name: '四顆電池', cp: false, async run(M) { const p = U.place('lounge_seat'), an = M.actor('an', p); ST.sit(an, p); const a = p.ry || 0; await M.scene(async S => { for (const l of T.intro) await S.say(l[0], l[1], Object.assign({ pa: l[0] === 'mega', shot: l[0] === 'mega' ? 'two' : undefined }, l[2])); }, { fade: true, at: BY.places.stand({ x: p.x + Math.sin(a) * 1.5, y: p.y, z: p.z + Math.cos(a) * 1.5, ry: a + Math.PI }) }); }
    }, {
      name: '一間一間', pos: 'lounge', async run(M, d) {
        M.law(false); if (!d.it) d.it = {}; const L = BY.player, b = L.body, first = U.room(TOUR.find(n => U.room(n))), lei = M.actor('lei', { x: first.x, y: first.y, z: first.z - 3 }, { put: 1 }); lei.god = true; if (lei.carry) lei.carry({ item: 'megaphone', make: ST.mesh.megaphone }); M.blip(null, lei, { color: 'red', label: '雷教官' }); M.music('chase', { fade: 2, intensity: .5 }); M.help(T.help, 12); const R = tour(M, d, lei); let cur = null, c = null, notice = 0, calm = 0, act = null; const used = d.used || (d.used = {});
        const count = v => KEYS.filter(k => d.it[k] === v).length, left = () => KEYS.filter(k => !d.it[k]), occ = d.occ || (d.occ = {}), spots = {}, hides = []; const obj = () => M.objective(T.obj(count('hid'), count('lost')));
        const refresh = M.o.refresh = () => { obj(); for (const k of KEYS) { const s = spots[k]; if (s && (d.it[k] || cur)) { s.remove(); delete spots[k]; } if (!spots[k] && !d.it[k] && !cur) { const q = T.items[k]; spots[k] = M.spot('room:' + q.room, { label: T.take(q.name), y: 1.2, r: 1.7, prio: 1.3, color: 'green', fn: () => { if (!act && !cur) act = ['take', k]; } }); } } while (hides.length) hides.pop().remove(); if (cur) for (const h in T.hide) if (!occ[h]) hides.push(M.spot(T.hide[h][1], { label: T.hide[h][0], y: 1, r: 1.9, prio: 1.4, color: 'yellow', fn: () => { if (!act && cur) act = ['hide', h]; } })); const pool = cur ? hides : KEYS.map(k => spots[k]).filter(Boolean); M.want({ kind: 'use', hint: T.help, test: it => pool.some(s => s.it === it), list: pool.map(s => s.it) }); };
        const grab = k => { cur = k; c = M.carry(k === 'cat' ? 'cat' : k, { label: T.items[k].name, slow: slow[k], make: make[k], quiet: true }); refresh(); };
        if (d.cur && !d.it[d.cur]) { grab(d.cur); } else refresh(); let burn = 0, rt = 0, wr = N.wriggle[0], pet = 0, me = 3, ri = 0; const cat = { obj: null, sp: null, hops: 0 };
        /* the cat has other plans */
        const flee = async () => { U.hud('sub', '你', T.jumped, 2); M.sfx('cat_meow', b); const old = c; c = null; old.put(); const o = cat.obj = ST.prop(M, ST.mesh.cat(), { x: b.x, y: b.y, z: b.z }, { r: .16 }); M.objective(T.catObj); const bl = M.blip(null, () => o.position, { color: 'green', label: '保證金', route: true }); cat.hops = 0; const run = async () => { const q = BY.nav && BY.nav.ready && BY.nav.random ? BY.nav.random(o.position.x, o.position.y, o.position.z, 9, true) : null, to = q || BY.places.stand({ x: o.position.x + Math.random() * 5 - 2.5, y: o.position.y, z: o.position.z + Math.random() * 5 - 2.5 }); await scamper(M, o, to, N.catV); }; await run(); let got = false; for (;;) { const s = M.spot({ x: o.position.x, y: o.position.y, z: o.position.z }, { label: T.catch, y: .3, r: 1.7, prio: 1.6, blip: false, fn: () => { got = true; } }); M.want({ kind: 'use', test: it => it === s.it, list: [s.it] }); const skip = cat.hops >= N.hops; await M.until(() => got || !skip && U.dist(o.position, b) < 1.5 && L.speed > 2.9 || d.it.cat); s.remove(); if (got || d.it.cat) break; cat.hops++; U.hud('toast', T.meow[cat.hops % T.meow.length], 1.4); await run(); } bl.remove(); o.kill(); cat.obj = null; if (d.it.cat) { cur = null; d.cur = null; refresh(); return; } M.sfx('cat_purr', b); U.hud('toast', T.purr, 1.6); wr = N.wriggle[1]; grab('cat'); };
        M.tick(dt => {
          calm -= dt; if (!cur || !c || c.state !== 'held' || act) { burn = Math.max(0, burn - dt / N.cool); if (cur !== 'coil') M.bar('burn', null); else M.bar('burn', { label: T.hotBar, value: burn, color: '#ff6a3c' }); }
          else if (cur === 'coil') { burn += dt / N.burn; M.bar('burn', { label: T.hotBar, value: burn, color: burn > .7 ? '#ff3b2c' : '#ff9a3c' }); if (burn >= 1) { U.hud('sub', '你', T.hot[ri++ % T.hot.length], 1.6); M.sfx('ouch', b); BY.cam.shake(.3, .25); c.drop('fall', .2); burn = .85; } }
          else if (cur === 'mahjong') { rt -= dt; if (L.speed > N.rattle && rt <= 0) { rt = 2.4; U.hud('toast', T.rattle[ri++ % T.rattle.length], 1.4); M.sfx('mahjong', b); if (BY.law && BY.law.noise) BY.law.noise({ x: b.x, y: b.y + 1, z: b.z, r: N.hear, kind: 'rattle', by: 'player' }); } }
          else if (cur === 'cat') { me -= dt; if (me <= 0 && pet <= 0) { me = 4 + Math.random() * 4; U.hud('sub', '保證金', T.meow[ri++ % T.meow.length], 1.3); M.sfx('cat_meow', b, { vol: .8 }); if (BY.law && BY.law.noise) BY.law.noise({ x: b.x, y: b.y + 1, z: b.z, r: 7, kind: 'meow', by: 'player' }); } if (pet > 0) { pet -= dt; if (BY.input.pressed('interact') || BY.input.pressed('attack2')) { pet = 0; wr = N.wriggle[0] + Math.random() * (N.wriggle[1] - N.wriggle[0]); U.hud('help', null); U.hud('toast', T.purr, 1.6); M.sfx('cat_purr', b); } else if (pet <= 0) { U.hud('help', null); act = ['flee']; } } else { wr -= dt; if (wr <= 0) { pet = N.pet; U.hud('toast', T.wriggle, 1.6); U.hud('help', T.petHelp, N.pet); BY.cam.shake(.15, .3); } } }
          /* does he see it? */
          const l = Math.hypot(b.x - lei.x, b.z - lei.z), vis = cur && c && c.state === 'held' && calm <= 0 && !act && l < N.eyeR && Math.abs(b.y - lei.y) < 1.7 && Math.abs(BY.wrapPi(Math.atan2(b.x - lei.x, -(b.z - lei.z)) - lei.yaw)) < N.eyeA && BY.phys.los(lei.x, lei.y + 1.6, lei.z, b.x, b.y + 1.2, b.z, lei.coll || null); notice = BY.sat(notice + (vis ? dt * N.eye * (1 + (N.eyeR - l) / N.eyeR * 1.6) * (L.crouched ? .7 : 1) : -dt * .4)); if (notice > .02) M.bar('eye', { label: '教官的眼睛', value: notice, color: '#ff4d4d' }); else M.bar('eye', null); if (notice >= 1) { notice = 0; act = ['stop']; }
        });
        while (left().length) {
          await M.until(() => act || !left().length || count('lost') > KEYS.length - N.need); if (count('lost') > KEYS.length - N.need) { await M.wait(1.6); M.fail(T.failed); } if (!act) break; const [w, k] = act; M.A.want = null;
          if (w === 'take') { const q = T.items[k]; if (d.it[k]) { act = null; continue; } M.sfx('door_knock', b); await M.wait(.35); if (k === 'cooker') { const p = U.place('room:217'), a = M.actor('akai', p); a.face && a.face(L); } ST.tell(b, q.give[0] === 'akai' ? '阿凱' : q.give[0], q.give[1], 3.4, { seed: q.room * 3 }); burn = 0; wr = N.wriggle[0]; act = null; d.cur = k; grab(k); }
          else if (w === 'hide') { const it = cur; if (!c || c.state === 'ground' && !U.near(c, 2.5)) { act = null; continue; } c.put(); M.sfx(k === 'dryer' ? 'dryer_close' : 'box_put', b); d.it[it] = 'hid'; occ[k] = it; if (it === 'cat') d.catAt = k; cur = null; d.cur = null; c = null; U.hud('sub', k === 'aunt' ? '秀琴阿姨' : '你', T.put[k][it], 4.2); if (k === 'aunt') { const p = U.place('counter_in'); U.aud('say', T.put[k][it], { x: p.x, y: 1.4, z: p.z, seed: 4409, role: 'staff' }); } U.uis('ok'); U.hud('toast', T.hidN(T.items[it].name), 2); act = null; if (left().length) refresh(); else obj(); }
          else if (w === 'flee') { await flee(); act = null; }
          else if (w === 'stop') { R.hold(true); if (lei.face) lei.face(L); const it = cur, n = T.items[it].name; for (const t of T.stop) await M.say('lei', t, { mood: 'angry', anim: 'point', sec: 1.3 }); const l = T.excuses[it].map((q, i) => ({ text: q[0] + (used[it + i] ? T.used : ''), value: i, disabled: !!used[it + i], s: Math.random() })).sort((p, q) => p.s - q.s), v = await M.choice(l, { title: T.q(n), timeout: N.answer }), e = v === null || v === undefined ? null : T.excuses[it][v]; if (e) used[it + v] = 1; await M.talk(e ? e[2] : T.silent); if (e && e[1]) { U.hud('toast', T.ok, 2.4); calm = N.calm; } else { if (c) c.put(); c = null; cur = null; d.cur = null; d.it[it] = 'lost'; M.sfx('pick', b); lost(M, d, it); calm = 4; } R.hold(false); act = null; if (left().length) refresh(); }
        }
        R.stop = true; if (count('lost') > KEYS.length - N.need) { await M.wait(1.2); M.fail(T.failed); } M.A.want = null; M.music(null);
      }
    }, {
      name: '廣播劇', pos: 'lounge', async run(M, d) {
        M.law(false); const p = U.place('room:111'), an = M.actor('an', BY.places.stand({ x: p.x + .4, y: p.y, z: p.z - 1.1 }), { put: 1 }), lei = M.actorOf('lei'); if (lei) { if (lei.carry) lei.carry(null); M.drop('lei'); } await M.go(p, { text: T.fin, r: 2.4 }); const n = KEYS.filter(k => d.it && d.it[k] === 'hid').length; M.reward(n * N.each);
        await M.scene(async S => { const D = M.A.double || BY.player; an.face(D); for (const l of T.end) { if (l[0] === 'mega') M.sfx('megaphone', p, { vol: .4 }); if (l[0] === '保證金') M.sfx('cat_meow', p); await S.say(l[0], l[1].replace('{n}', n), Object.assign({ pa: l[0] === 'mega', shot: l[0] === 'mega' || l[0] === '保證金' ? 'two' : undefined, mood: l[0] === 'mega' ? 'happy' : undefined }, l[2])); } await S.say(...T.endPay); }); G.flag('radio_drama', 1);
      }
    }]
  });
})();
