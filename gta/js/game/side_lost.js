/* 碧苑 — 失物招領: twenty lost things, each with its own little story. Found ones go into the pocket; the counter takes them (use_counter.js pays and counts, event 'lost_return'), then the owner says thank you. (owner: missions)
   BY.side.lost {table, found:{name:1}, back:{name:1}, count()} */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util, T3 = window.THREE;

  /* ================= table =================
     k: name in BY.items.LOST without 'lost_' ; at: marks (first that exists wins) or [x,y,z] ; d: offset in metres (x, z) ; h: look for the surface below this height above the mark (default .5 = floor)
     s: what you think when you find it ; e: what the owner says when he gets it back */
  const L = [
    { k: 'glasses', at: ['bath_dryers', [-.2, 0, -2.45]], d: [.55, .1], s: '眼鏡一副，度數很深。你戴了一下，看到了未來。未來很模糊。', e: ['近視八百度的同學', '謝謝！我這個禮拜都在跟掃把打招呼，我還以為它在生我的氣。'] },
    { k: 'earphones', at: ['lounge_sofa_7', 'lounge_an', [-4, 0, 25.2]], d: [.3, .1], h: 1, s: '耳機，還在播歌。副歌已經重複唱了三天，它累了，你聽得出來。', e: ['熱音社新生', '太好了！沒有它，我只能聽到室友咬指甲。'] },
    { k: 'bottle', at: ['atrium_umpire', [3.3, -.12, 13.9]], d: [.4, .35], s: '水壺，上面用奇異筆寫「喝了會變強」。裡面是養樂多。', e: ['羽球社長', '原來在你那邊！難怪我最近一直輸。……裡面的你沒有喝吧？你有變強嗎？'] },
    { k: 'keyring', at: ['corridors_door_224', [5.4, 3.2, 8.8]], d: [-.3, .7], s: '一大串鑰匙，十一把，沒有一把是這棟的。這個人的人生有很多門。', e: ['鑰匙圈的主人', '其實我也不知道它們開什麼。可是不見的時候，心裡還是空空的。'] },
    { k: 'usb', at: ['lounge_reading_books', [3.7, 0, 23.5]], d: [.35, .2], h: 1.1, s: '隨身碟。只有一個檔案：「報告_最終版_真的_不改了_v9」。', e: ['大四學長', 'v9 已經沒有用了，現在是 v14。但是謝謝你，它是一段歷史。'] },
    { k: 'cap', at: ['front_tree', [-10.6, 0, 36.8]], d: [-.5, .4], s: '棒球帽，掛在樹下。帽子裡有一片葉子，看起來比誰都舒服。', e: ['每天戴帽子的同學', '你不要看我現在的頭！給我！……謝謝。'] },
    { k: 'scarf', at: ['front_bench', [-5.9, 0, 32.8]], d: [.35, .3], h: .9, s: '圍巾，手織的，越後面織得越快。織的人應該是趕著要送。', e: ['二樓的學弟', '那是我阿嬤織的！她說織到後面看不清楚了，所以後面比較長。……謝謝你，真的。'] },
    { k: 'glove', at: ['front_parking_1', [-10.7, 0, 41.4]], d: [.6, .5], s: '手套一隻，左手的。碧苑的東西，永遠只剩下左邊。', e: ['騎車很冷的同學', '另外一隻我上個月剛丟掉。……沒關係，我可以一手一手輪流戴。'] },
    { k: 'calc', at: ['corridors_table_2m', [0, 3.2, 29.5]], d: [.3, -.45], h: 1.1, s: '工程計算機，螢幕停在「5201314」。他不是在算工程。', e: ['工科直男', '……你沒有看到螢幕吧？沒有吧？我只是在算混凝土。'] },
    { k: 'book', at: ['wing_study_a', [.8, 9.6, 33.2]], d: [.3, .3], h: 1.1, s: '微積分課本，第一章畫滿重點，第二章以後像新的一樣。', e: ['重修微積分的學長', '它自己走丟三次了，每次都有好心人撿回來。你們為什麼都這麼善良。'] },
    { k: 'ball', at: ['lounge_roof', 'lounge_roof_edge', [0, 3.1, 24.5]], d: [1.6, -1.1], s: '籃球，在交誼廳屋頂曬了很久的太陽，表情很安詳。', e: ['大熊的隊友', '這是我們去年冠軍賽的球！最後一球飛出去就沒有回來。……所以比賽其實還沒結束？'] },
    { k: 'sock', at: ['corridors_dryer_2w', [-9.8, 3.2, -1.1]], d: [.75, .1], s: '襪子一隻，還有點溫。烘衣機吐出來的，它也有不想吃的東西。', e: ['少一隻襪子的同學', '是右腳！可是我找的是左腳。……我先收著，總有一天。'] },
    { k: 'slipper', at: ['atrium_rail_3w2', [-4.7, 6.4, 15.8]], d: [-.25, .45], s: '拖鞋一隻……右腳的！你心跳漏了一拍。尺寸不對。你心跳又回來了。', e: ['三樓某位大哥', '謝啦。走一隻腳的路，走了兩個月，我的左腳現在特別壯。'] },
    { k: 'comb', at: ['bath_in', 'bath_center', [-1, 0, -2.5]], d: [.5, .25], s: '梳子，中間斷了三根齒。它跟主人一起經歷過很多早晨。', e: ['髮量很多的同學', '終於！我今天早上是用叉子梳的。'] },
    { k: 'watch', at: ['site_yard', 'yard', [13.3, -.1, -3.6]], d: [.3, 1.3], s: '手錶，停在十點半。熱水結束的那一刻，它也不想走了。', e: ['手錶的主人', '難怪！我一直以為現在是十點半，所以每天都覺得還來得及。'] },
    { k: 'doll', at: ['corridors_walk_3w1', [-5.4, 6.4, 2.2]], d: [-.4, .6], s: '一隻穿拖鞋的小熊，背後繡著「316」。', e: ['拖鞋哥', '那個不是我的。……不是我的。……放門口就好。'] },
    { k: 'cable', at: ['lobby_wait1', 'lobby_sit_red', [-5.4, 0, 30.9]], d: [.45, .3], s: '充電線，接頭包了三層膠帶。它已經在加護病房了，還在上班。', e: ['手機剩 3% 的同學', '你救了我！也救了它！我去買新的膠帶！'] },
    { k: 'wallet', at: ['front_road_w', [-18, -.1, 47.5]], d: [.9, -.8], s: '錢包，裡面有五百塊、三張集點卡，還有一張紙條：「撿到的人是好人。」', e: ['掉錢包的同學', '我那張紙條真的有用！你真的是好人！……集點卡借你集一格。'], money: 500 },
    { k: 'umbrella', at: ['wing_landing_1', [4.7, 1.6, 28.8]], d: [.35, .3], s: '雨傘，好的。一把沒有壞的雨傘。這在宿舍算是傳說中的武器。', e: ['淋了三場雨的同學', '它是好的？！它回來的時候是好的？！你是哪裡來的神仙！'] },
    { k: 'lunchbox', at: ['wing_store_door', 'wing_store', [2.6, 0, 33.4]], d: [-.35, .3], s: '便當盒。很輕，可是裡面有東西在動。……是你在抖。', e: ['便當盒的主人', '喔！你沒有打開吧？沒有就好。……不要問，那是上學期的滷蛋。'] }
  ];
  const T = {
    label: n => n, found: (n, a) => `失物 ${a}/${L.length}：${n}`, first: '別人掉的東西可以拿去{b:服務櫃台}，秀琴阿姨會給一點獎金。', all: ['失物招領', '二十件都找到了。這棟樓從來沒有這麼完整過。'], walletQ: '錢包裡有五百塊', walletA: [['原封不動，拿去櫃台', 'good'], ['先「保管」五百塊', 'bad']],
    walletBad: ['掉錢包的同學', '找到了！……可是裡面的五百塊呢？……紙條還在。「撿到的人是好人」。'], walletAunt: ['秀琴阿姨', '裡面本來有五百。阿姨沒有在說誰，阿姨只是記性很好。'], many: n => ['失主們', `櫃台前面排了 ${n} 個人，每個人都要跟你握手。有一個握了兩次。`]
  };
  /* real models: names of items3d.js, or small ones made here ; everything else is its picture lying on the ground */
  const MODEL = {
    keyring: 'keys', book: 'book', slipper: 'slipper', umbrella: 'umbrella', lunchbox: 'bento',
    bottle(g, K, c) { K.cyl(g, c('flask', 0x2f6f5f, .32), 0, 0, 0, .033, .034, .165, 24); K.cyl(g, c('steel', 0xc9ced2, .25, .7), 0, .165, 0, .031, .029, .038, 24); K.cyl(g, c('steel', 0xc9ced2, .25, .7), 0, .012, 0, .0345, .0345, .006, 24); },
    ball(g) { const m = ball.m || (ball.m = BY.gfx.dynMaterial({ map: ball(), rough: .78 })), q = new T3.Mesh(new T3.SphereGeometry(.12, 30, 20), m); q.position.y = .12; q.rotation.set(.5, .4, .9); g.add(q); },
    doll(g, K, c) { const f = c('bear', 0x9a6a3c, .95), l = c('bear2', 0xd9b584, .95), k = c('dark', 0x16130f, .3), b = c('slip', 0x2f62b8, .6); K.ball(g, f, 0, .07, 0, .046, .052, .04); K.ball(g, l, 0, .066, .022, .03, .034, .022); K.ball(g, f, 0, .142, .004, .04, .037, .036); K.ball(g, l, 0, .132, .035, .017, .013, .013); K.ball(g, k, 0, .138, .047, .005, .004, .004); for (const s of [-1, 1]) { K.ball(g, f, s * .03, .174, 0, .015, .015, .008); K.ball(g, k, s * .014, .15, .037, .0038); K.ball(g, f, s * .05, .09, .012, .015, .03, .016).rotation.z = s * .6; K.ball(g, f, s * .026, .026, .034, .017, .017, .034); K.box(g, b, s * .026, 0, .058, .036, .008, .05); K.box(g, b, s * .026, .036, .066, .036, .006, .018); } },
    cap(g, K, c) { const n = c('cap', 0x274b8c, .85), d = c('cap2', 0x1c3768, .8); K.ball(g, n, 0, .008, 0, .088, .078, .098, 24); K.ball(g, d, 0, .012, .1, .074, .005, .066, 20); K.ball(g, d, 0, .086, 0, .009, .005, .009, 10); }
  };
  const NR = 9, RANGE = 40;      // the little star shows from NR metres ; things exist only within RANGE

  /* ================= logic ================= */
  const S = SD.lost = { table: L, found: {}, back: {}, bad: false, count: () => Object.keys(S.found).length }, live = {}; let t = 1, star = null;
  const where = e => { if (e.p) return e.p; let m = null; for (const a of e.at) { if (Array.isArray(a)) { m = { x: a[0], y: a[1], z: a[2] }; break; } const q = BY.rt.mark(a) || (BY.places.table[a] ? U.place(a) : null); if (q) { m = q; break; } } if (!m) return null; const h = e.h || .5, x0 = m.x + e.d[0], z0 = m.z + e.d[1], wide = e.h ? .19 : .1; let r = null, low = null; for (let k = 0; k < (e.h ? 44 : 14) && !r; k++) { const a = k * 2.4, q = Math.sqrt(k) * wide, x = x0 + Math.sin(a) * q, z = z0 + Math.cos(a) * q, g = BY.phys.groundAt(x, z, m.y + h, .04); if (!g || g.y < m.y - .4 || !BY.phys.free(x, g.y + .01, z, .06, .12)) continue; const c = { x, y: g.y, z }; if (e.h && g.y < m.y + .3) low = low || c; else r = c; } return e.p = r || low || { x: m.x, y: m.y, z: m.z }; };
  const mats = {}, colour = (k, hex, rough, metal) => mats[k] || (mats[k] = BY.gfx.dynMaterial({ color: hex, rough, metal: metal || 0 }));
  /* the skin of a basketball that has been in the sun for a long time */
  const ball = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = BY.rng(5); g.fillStyle = '#c0652c'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(70,30,10,.16)' : 'rgba(255,190,130,.13)'; g.fillRect(r() * 256, r() * 128, 2, 2); } g.strokeStyle = '#241710'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); for (const x of [0, 128, 256]) { g.moveTo(x, 0); g.lineTo(x, 128); } g.stroke(); for (const x of [64, 192]) { g.beginPath(); g.ellipse(x, 64, 34, 46, 0, 0, 7); g.stroke(); } const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; };
  const model = e => { const m = MODEL[e.k]; if (!m) return null; try { if (typeof m === 'string') { const I = BY.items3d; return I && I.create && I.has && I.has(m) ? I.create(m) : null; } const g = new T3.Group(); m(g, BY.story.kit, colour); return g; } catch (x) { G.report('side.lost model ' + e.k, x); return null; } };
  const label = e => { const d = BY.items && BY.items.D && BY.items.D['lost_' + e.k]; return d ? d.label : e.k; };
  const put = e => { const p = where(e); if (!p) return; const n = 'lost_' + e.k; live[e.k] = SD.thing({ id: n, item: n, label: label(e), x: p.x, y: p.y, z: p.z, ry: e.k.length * 1.7, obj: model(e), take: () => take(e) }); };
  const add = e => { S.found[e.k] = 1; delete live[e.k]; if (BY.items && BY.items.add) BY.items.add('lost_' + e.k, 1); };
  const take = e => {
    add(e); U.sfx('pick', BY.player.body); U.uis('item'); G.stat('lost_found', 1); const n = S.count(); SD.note(T.found(label(e), n), e.s, 'bag', 9); if (n === 1) G.after(5, () => U.hud('help', T.first, 7)); if (n === L.length) SD.queue(() => { SD.note(...T.all, 'star', 8); U.aud('stinger', 'secret'); }, 6);
    if (e.money) G.after(.5, async () => { const c = await U.ask(T.walletA.map(q => ({ text: q[0], value: q[1] })), { title: T.walletQ }); if (c === 'bad') { S.bad = true; G.earn(e.money, '「保管」'); if (BY.law && BY.law.good) BY.law.karma = Math.max(-10, (BY.law.karma || 0) - 2); } });
  };
  BY.on('lost_return', q => {
    const k = String(q && q.name || '').replace(/^lost_/, ''), e = L.find(x => x.k === k); if (!e || S.back[k]) return; S.back[k] = 1; pend.push(e); pt = 1.6;
  });
  const pend = []; let pt = 0; const thanks = () => { const l = pend.splice(0), show = l.slice(0, 3); for (const e of show) SD.queue(() => { if (e.money && S.bad) { SD.note(...T.walletBad, 'msg', 8); G.after(4, () => SD.say(...T.walletAunt)); } else SD.note(...e.e, 'msg', 8); }, 5.5); if (l.length > 3) SD.queue(() => SD.note(...T.many(l.length - 3), 'msg', 6), 5); };
  /* a small star over a thing that is close and visible */
  const mkStar = () => { const g = new T3.Group(), m = BY.gfx.dynMaterial({ color: 0xffe9a0, rough: 1, emit: [1.6, 1.25, .5], two: true }), s = new T3.Shape(); for (let i = 0; i < 8; i++) { const r = i % 2 ? .012 : .05, a = i * Math.PI / 4; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } const q = new T3.ShapeGeometry(s); for (const a of [0, Math.PI / 2]) { const o = new T3.Mesh(q, m); o.rotation.y = a; g.add(o); } g.visible = false; BY.gfx.scene.add(g); return g; };

  G.system('side_lost', 61, {
    reset() { for (const k in live) { if (!live[k].gone) live[k].remove(); delete live[k]; } S.found = {}; S.back = {}; S.bad = false; pend.length = 0; pt = 0; if (star) star.visible = false; for (const e of L) e.p = null; }, save() { return { found: S.found, back: S.back, bad: S.bad }; }, load(o) { S.found = o.found || {}; S.back = o.back || {}; S.bad = !!o.bad; },
    update(dt) {
      if (pt > 0 && (pt -= dt) <= 0) thanks(); if (star && star.visible) { star.rotation.y += dt * 2.2; const s = .8 + Math.sin(G.t * 5) * .25; star.scale.setScalar(s); } t -= dt; if (t > 0) return; t = .5; const b = BY.player.body; let near = null, nd = NR;
      for (const e of L) { if (S.found[e.k]) continue; const p = where(e); if (!p) continue; const d = Math.hypot(p.x - b.x, p.z - b.z) + Math.abs(p.y - b.y) * 1.5, l = live[e.k]; if (!l && d < RANGE) put(e); else if (l && d > RANGE + 6) { l.remove(); delete live[e.k]; } if (d < nd && SD.seen(p.x, p.y + .15, p.z, NR + 2)) { nd = d; near = p; } }
      if (near) { if (!star) star = mkStar(); star.position.set(near.x, near.y + .34, near.z); star.visible = true; } else if (star) star.visible = false;
    }
  });
})();
