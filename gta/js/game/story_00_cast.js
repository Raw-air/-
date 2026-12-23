/* 碧苑 — the people of the story between the missions, and the small things the stories need. (owner: missions)
   BY.story.mesh.<name>()        little procedural objects (origin = middle of the bottom): suitcase cooker coil cat roach megaphone speaker bag bento lightbox carton notepaper trophy jar slipper sock
   BY.story.residents            room-mates who are simply there: 阿凱 in/at 217, 大熊 at the hoop, 小安 in the lounge. They talk (E), know the story and the hour, and are borrowed by missions (BY.missions.host)
   BY.story.owe()                what is still missing for the bill */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story = {};

  /* ================= texts ================= */
  /* small talk: first group whose test is true wins (else the last one) ; {owe} = money still missing ; {t} = time */
  const TALK = {
    akai: [
      { f: s => s.wet, t: ['你是去游泳還是去飲水機？', '站在外面滴乾再進來，我的泡麵怕潮。'] },
      { f: s => s.stars > 0, t: ['不要站我旁邊，我只有一點點前科。', '你在被追？太帥了吧。……離我遠一點。'] },
      { f: s => s.h >= 1 && s.h < 6, t: ['噓——現在是全伺服器最安靜的時候，掉寶率比較高。', '我沒有熬夜，我只是比明天早一點開始。'] },
      { f: s => s.done('m12'), t: ['屋頂那天晚上，我夢到我會跳舞。醒來腳還在抖。', '雷教官昨天跟我點頭。我差點自首。', '還差 {owe}？加油，精神上我全額贊助。'] },
      { f: s => s.done('m09'), t: ['現在我聞到九層塔就會想流淚。', '你送鹹酥雞的樣子，好像奧運選手。奧運外送。'] },
      { f: s => s.done('m04'), t: ['你媽寄的泡麵，我替你先試毒了三包。都沒毒。', '你追人那天我有看到。我在三樓邊吃邊看。'] },
      { t: ['我不是宅，我是在守護這個房間。', '泡麵的湯算不算喝水？算的話，我超健康。', '你上鋪的床板會叫。叫三聲正常，叫四聲要跑。', '剛剛那場不算，網路延遲。……人生也是網路延遲。', '學長說大學要學會獨立，所以我學會一個人吃兩碗。', '還差 {owe} 對不對？數字越大，越像在玩遊戲。'] }
    ],
    bear: [
      { f: s => s.stars > 0, t: ['跑的時候膝蓋抬高，呼吸，兩步一吸。', '往樓梯跑，中隊長下樓會怕膝蓋痛。'] },
      { f: s => s.hp < 40, t: ['你臉色好差。坐一下，我這邊有橘子。', '受傷要休息。我教練說的，他自己沒休息，現在在賣雞排。'] },
      { f: s => s.done('m11'), t: ['那天你的水槍打得不錯，手腕很穩，可以練罰球。', '拖鞋哥現在會跟我打招呼了。他用拖鞋打招呼。'] },
      { f: s => s.done('m05'), t: ['我的球衣洗得好乾淨，對手都說我變白了。', '左腳襪子找到沒？沒有喔。它自由了。'] },
      { t: ['投籃不要想太多。想太多就會像小安。', '我媽寄了一箱橘子，等一下拿給你。你太瘦了，風大會飛走。', '地上紅線是羽球場的。我們跟羽球社輪流吵架，今天輪到我們道歉。', '籃框十英尺高，我每天都在求它。', '你不用怕我，我只是比較靠近天花板。'] }
    ],
    an: [
      { f: s => s.stars > 0, t: ['你有星星！舍規第三條！我、我什麼都沒看到！', '不要過來，我會老實說的，我控制不了自己。'] },
      { f: s => s.h >= 22 && s.h < 23, t: ['熱水剩不到半小時，你怎麼還站在這裡？', '現在離門禁還有 {left} 分鐘。我不是在催，我是在倒數。'] },
      { f: s => s.h >= 23 || s.h < 6, t: ['已經過門禁了。我們現在的對話在法律上不存在。', '你怎麼還在外面？我怎麼也還在外面？'] },
      { f: s => s.done('m10'), t: ['教官的貓……不是，教官「保管」的貓，今天又胖了。', '我把那天的事寫成檢討報告，寫到一半開始佩服自己。'] },
      { t: ['舍規第十七條：不得在飲水機煮泡麵。去年加的，因為阿凱。', '曬衣場的門十一點以後打開會叫。我測過，九十二分貝。', '我每天提早四十分鐘起床，這樣就有四十分鐘可以緊張。', '走路請靠右。……你寫字用左手？天啊，那你先不要動。', '第七天要繳清。還差 {owe}。我用你的速度算過了，不要問我結果。'] }
    ],
    aunt: [
      { f: s => s.stars > 0, t: ['跑慢一點，地板我早上才拖。', '你往左跑，他就會往右。不要說是我說的。'] },
      { f: s => s.wet, t: ['擦乾再走，滑倒了我還要寫報告。', '去吹頭髮，浴室有公用吹風機，不用自備。'] },
      { f: s => s.h >= 23 || s.h < 6, t: ['這麼晚還沒睡，跟我兒子一樣。他也沒錢。', '我在看八點檔重播。女主角又失憶了，你不要吵。'] },
      { f: s => s.owe <= 0, t: ['錢夠了喔？拿來，阿姨收，趁你還沒買飲料。', '你口袋今天比較重，走路聲音不一樣。'] },
      { f: s => s.day >= 6, t: ['明後天就到期了，還差 {owe}。阿姨沒有在催，阿姨只是記性很好。'] },
      { t: ['還差 {owe}。阿姨沒有在催，阿姨只是記性很好。', '你昨天兩點多才睡喔？不用問我怎麼知道。', '吃飽沒？沒吃要講。講了我也沒有，但是要講。', '雷教官今天心情很好，大聲公剛換電池。你們自己小心。', '這棟樓幾塊磁磚、誰跟誰在冷戰，我都知道。', '217 那個，你鞋帶掉了。……騙你的，你穿拖鞋。'] }
    ]
  };
  /* where they are. [from hour, to hour, place, pose] */
  const HOME = {
    akai: [[0, 24, 'room:217', 'phone']],
    bear: [[9, 12, 'hoop', 'idle2'], [14, 21.8, 'hoop', 'idle2']],
    an: [[8, 22, 'lounge_seat', 'sit']]
  };
  const RANGE = 26, FEE = 5500, DEPOSIT = 5000;
  ST.FEE = FEE; ST.DEPOSIT = DEPOSIT; ST.TOTAL = FEE + DEPOSIT;
  ST.owe = () => Math.max(0, ST.TOTAL - (G.flag('paid') || 0) - G.money);

  /* ================= small meshes ================= */
  const T = window.THREE, mats = {}; const mat = (k, o) => mats[k] || (mats[k] = BY.gfx.dynMaterial(o));
  const M = {
    box: (g, m, x, y, z, w, h, d, ry) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y + h / 2, z); if (ry) q.rotation.y = ry; g.add(q); return q; },
    cyl: (g, m, x, y, z, r0, r1, h, seg) => { const q = new T.Mesh(new T.CylinderGeometry(r1, r0, h, seg || 18), m); q.position.set(x, y + h / 2, z); g.add(q); return q; },
    ball: (g, m, x, y, z, rx, ry, rz, seg) => { const q = new T.Mesh(new T.SphereGeometry(1, seg || 14, 10), m); q.position.set(x, y, z); q.scale.set(rx, ry === undefined ? rx : ry, rz === undefined ? rx : rz); g.add(q); return q; }
  };
  const mk = f => (...a) => { const g = new T.Group(); f(g, ...a); return g; };
  const C = { white: () => mat('white', { color: 0xf1efe8, rough: .5 }), black: () => mat('black', { color: 0x1b1c1f, rough: .5 }), steel: () => mat('steel', { color: 0xb9bdc2, rough: .3, metal: .7 }), green: () => mat('green', { color: 0x5f9c78, rough: .45 }), red: () => mat('red', { color: 0xc43a34, rough: .5 }), blue: () => mat('blue', { color: 0x2f62b8, rough: .55 }), navy: () => mat('navy', { color: 0x27375c, rough: .6 }), kraft: () => mat('kraft', { color: 0xb98a55, rough: .9 }), paper: () => mat('paper', { color: 0xf5f0df, rough: .9, two: true }), gold: () => mat('gold', { color: 0xe2b13c, rough: .28, metal: .75 }), fur: () => mat('fur', { color: 0xd98a3d, rough: .95 }), fur2: () => mat('fur2', { color: 0xf3e3cd, rough: .95 }), roach: () => mat('roach', { color: 0x4a2411, rough: .25, spec: .6 }), rubber: () => mat('rubber', { color: 0x3565b5, rough: .7 }), pink: () => mat('pink', { color: 0xe98fa8, rough: .7 }), glass: () => mat('glass', { color: 0xcfe3e6, rough: .1, alpha: .35 }) };
  ST.mat = C; ST.kit = M; ST.given = new Set();       // names that items3d.js got from here
  ST.mesh = {
    suitcase: mk(g => { M.box(g, C.navy(), 0, .05, 0, .42, .62, .24); for (const x of [-.14, 0, .14]) M.box(g, C.navy(), x, .09, .122, .05, .54, .012); for (const x of [-.12, .12]) M.box(g, C.steel(), x, .67, -.06, .014, .3, .014); M.box(g, C.black(), 0, .96, -.06, .27, .03, .03); for (const x of [-.17, .17]) for (const z of [-.08, .08]) M.ball(g, C.black(), x, .03, z, .03); }),
    /* the electric pot every Taiwanese dormitory forbids and every room has */
    cooker: mk(g => { M.cyl(g, C.black(), 0, 0, 0, .125, .125, .02, 26); M.cyl(g, C.green(), 0, .02, 0, .135, .14, .16, 30); M.cyl(g, C.steel(), 0, .18, 0, .146, .146, .012, 30); const l = M.ball(g, C.steel(), 0, .19, 0, .138, .05, .138, 24); l.name = 'lid'; M.cyl(g, C.black(), 0, .235, 0, .02, .026, .03, 14); for (const s of [-1, 1]) M.box(g, C.black(), s * .16, .13, 0, .05, .025, .07); M.box(g, C.white(), 0, .05, .136, .06, .05, .012); M.box(g, C.red(), 0, .06, .144, .022, .022, .01); }),
    coil: mk(g => { const h = M.cyl(g, C.black(), 0, .2, 0, .018, .022, .11, 12); h.name = 'grip'; const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832 * 4; p.push(new T.Vector3(Math.cos(a) * .035, .02 + i / 60 * .12, Math.sin(a) * .035)); } p.push(new T.Vector3(0, .21, 0)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 90, .005, 6), C.steel())); }),
    megaphone: mk(g => { const a = new T.Group(); a.position.y = .14; a.rotation.x = Math.PI / 2; g.add(a); const q = new T.Mesh(new T.CylinderGeometry(.115, .035, .2, 24, 1, true), mat('mega', { color: 0xf1efe8, rough: .5, two: true })); q.position.y = .12; a.add(q); const r = new T.Mesh(new T.TorusGeometry(.115, .008, 8, 26), C.red()); r.rotation.x = Math.PI / 2; r.position.y = .22; a.add(r); const b = new T.Mesh(new T.CylinderGeometry(.04, .04, .1, 18), C.red()); b.position.y = -.03; a.add(b); M.box(g, C.black(), 0, .0, -.02, .03, .11, .035); }),
    speaker: mk(g => { M.box(g, C.black(), 0, 0, 0, .34, .56, .3); for (const [y, r] of [[.2, .12], [.42, .06]]) { const q = M.cyl(g, C.steel(), 0, 0, 0, r, r * .9, .015, 26); q.rotation.x = Math.PI / 2; q.position.set(0, y, .155); const k = M.ball(g, C.black(), 0, y, .16, r * .45, r * .45, .02); k.name = 'cone'; } M.box(g, C.steel(), 0, .56, 0, .2, .02, .03); }),
    bag: mk(g => { M.box(g, C.kraft(), 0, 0, 0, .13, .2, .08); M.box(g, C.paper(), 0, .19, 0, .12, .03, .07); const r = BY.rng(5); for (let i = 0; i < 9; i++) M.ball(g, mat('fry', { color: 0xc98232, rough: .85 }), r.range(-.045, .045), .215 + r() * .02, r.range(-.025, .025), .018 + r() * .01); for (let i = 0; i < 3; i++) M.box(g, C.green(), r.range(-.04, .04), .225, r.range(-.02, .02), .035, .004, .02, r() * 3); }),
    bento: mk(g => { M.box(g, C.kraft(), 0, 0, 0, .19, .05, .13); M.box(g, C.white(), 0, .05, 0, .2, .008, .14); M.box(g, C.red(), 0, .058, 0, .21, .004, .012); }),
    lightbox: mk(g => { M.box(g, C.kraft(), 0, 0, 0, .4, .26, .3); const col = [0xff5a4d, 0xffd23c, 0x58d68d, 0x5dade2, 0xf28cd0]; for (let i = 0; i < 12; i++) M.ball(g, mat('bulb' + i % 5, { color: col[i % 5], rough: .3, emit: [.3, .3, .3] }), -.17 + i * .031, .27 + (i % 3) * .012, Math.sin(i * 2.1) * .11, .018); }),
    carton: mk((g, w, h, d) => { w = w || .42; h = h || .3; d = d || .32; M.box(g, C.kraft(), 0, 0, 0, w, h, d); M.box(g, mat('tape', { color: 0xd9b877, rough: .4 }), 0, h, 0, w * 1.002, .003, .05); M.box(g, C.paper(), w * .2, h * .35, d / 2, w * .32, h * .34, .004); }),
    notepaper: mk(g => { const q = M.box(g, C.paper(), 0, 0, 0, .15, .002, .21); q.rotation.y = .2; }),
    trophy: mk(g => { M.cyl(g, C.black(), 0, 0, 0, .06, .055, .05, 20); M.cyl(g, C.gold(), 0, .05, 0, .014, .014, .26, 12); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .3 + i * .0045; const b = M.box(g, C.gold(), Math.cos(a) * .028, y, Math.sin(a) * .028, .012, .012, .05, -a + 1.57); b.name = 'brush'; } M.ball(g, C.gold(), 0, .435, 0, .018); }),
    jar: mk(g => { M.cyl(g, C.glass(), 0, 0, 0, .075, .075, .17, 24); M.cyl(g, C.red(), 0, .17, 0, .078, .078, .025, 24); const r = BY.rng(9); for (let i = 0; i < 26; i++) { const q = M.cyl(g, i % 3 ? C.steel() : C.gold(), r.range(-.045, .045), r() * .09 + .004, r.range(-.045, .045), .013, .013, .003, 12); q.rotation.set(r() * .6, 0, r() * .6); } }),
    slipper: mk(g => { const s = new T.Shape(); s.moveTo(-.045, -.13); s.quadraticCurveTo(0, -.16, .045, -.13); s.quadraticCurveTo(.05, 0, .055, .08); s.quadraticCurveTo(.03, .15, -.02, .135); s.quadraticCurveTo(-.055, .1, -.045, 0); const e = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), C.rubber()); e.rotation.x = -Math.PI / 2; g.add(e); const top = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: false }), C.white()); top.rotation.x = -Math.PI / 2; top.position.y = .026; top.scale.set(.94, .96, 1); g.add(top); for (const k of [-1, 1]) { const c = new T.QuadraticBezierCurve3(new T.Vector3(k * .05, .03, .01), new T.Vector3(k * .035, .085, -.05), new T.Vector3(0, .032, -.085)); g.add(new T.Mesh(new T.TubeGeometry(c, 12, .008, 6), C.rubber())); } }),
    sock: mk(g => { const a = M.ball(g, C.white(), 0, .02, .03, .035, .022, .07); a.name = 'foot'; const b = M.ball(g, C.white(), 0, .025, -.045, .034, .024, .06); b.rotation.y = .5; M.box(g, C.blue(), .0, .012, -.092, .06, .024, .012, .5); })
  };
  ST.addObj = (o, x, y, z, ry, o2) => { o.position.set(x, y, z); o.rotation.y = ry || 0; BY.gfx.scene.add(o); if (BY.gfx.track) BY.gfx.track(o, { y: .15 }); if (BY.gfx.shadow && !(o2 && o2.shadow === false)) BY.gfx.shadow(o, { r: o2 && o2.r || .2, strength: .5 }); return o; };
  ST.delObj = o => { if (!o || !o.parent) return; o.parent.remove(o); if (BY.gfx.untrack) BY.gfx.untrack(o); if (BY.gfx.unshadow) BY.gfx.unshadow(o); };
  /* object that belongs to a mission: removed at its end (or with .kill()) */
  ST.prop = (m, o, at, o2) => { const p = U.pos(at); ST.addObj(o, p.x, p.y + (o2 && o2.y || 0), p.z, o2 && o2.ry !== undefined ? o2.ry : p.ry || 0, o2); o.kill = () => ST.delObj(o); m.onEnd(o.kill); return o; };
  /* the same names for the first-person hands and for things on the floor */
  BY.on('ready', () => { const I = BY.items3d; if (!I) return; const reg = I.define || I.register || I.add; if (typeof reg !== 'function') return; for (const k in ST.mesh) { try { if (!(I.has && I.has(k))) { ST.given.add(k); reg.call(I, k, () => ST.mesh[k]()); } } catch (e) { G.report('items3d.define ' + k, e); } } });

  /* ================= rooms and doors ================= */
  /* inside of a dormitory room: .ok = it is really built ; .at(depth in m from the door, metres to the side) -> place (ry looks towards the door) ; .door = door or null ; .spot('kay', depth, side) -> the mark rooms_<no>_kay of the level builders, otherwise that place */
  ST.room = no => {
    const P = BY.PLAN, r = P.rooms.find(q => q.no === no), p = U.room(no); if (!r || !p) return null; const y = p.y, dx = r.side || 0, dz = r.side ? 0 : -1, d = p.door, door = p.id ? BY.rt.door(p.id) : null;
    const at = (depth, side) => { const x = d.x + dx * depth + (dx ? 0 : side), z = d.z + dz * depth + (dx ? side : 0); return { x, y, z, ry: Math.atan2(-dx, -dz) }; }, q = at(1.6, .2), g = BY.phys.groundAt(q.x, q.z, y + .6, .1);
    return { no, r, door, place: p, ok: !!(door && g && Math.abs(g.y - y) < .4 && BY.phys.free(q.x, g.y, q.z, .25, 1.7)), at, stand: (a, b) => BY.places.stand(at(a, b)), spot(id, a, b) { const m = BY.rt.mark('rooms_' + no + '_' + id); return m ? { x: m.x, y: m.y, z: m.z, ry: m.ry || 0 } : BY.places.stand(at(a, b)); } };
  };
  /* the big doors: 'front' | 'yard' | 'side' */
  const EXIT = { front: [-3.4, 32.1, 0, 2.6], yard: [12.05, -.8, 0, 1.6], side: [-12.05, -.8, 0, 1.6], bath: [-3.2, -1.7, 0, 1.3] };
  ST.door = k => { const e = BY.law && BY.law.exits && BY.law.exits.find(q => q.kind === k); if (e) return e.d; const q = EXIT[k]; return q ? BY.rt.doorAt(q[0], q[1], q[2], q[3]) : null; };
  /* closest free chair-like place near p, or p */
  ST.seat = (p, r) => { const u = U.nearUse('sit', p, r || 6); return u ? { x: u.x, y: p.y, z: u.z, ry: u.ry, use: u } : null; };
  /* let somebody sit down there at once */
  ST.sit = (n, p, anim) => { const s = ST.seat(p) || p; if (n.sit) n.sit({ x: s.x, y: s.y, z: s.z, ry: s.ry }, { now: true, anim }); return !!s.use; };

  /* ================= residents ================= */
  const R = ST.residents = {}; for (const id in HOME) R[id] = { id, n: null, slot: null, lent: false, last: -9, i: Math.floor(Math.random() * 9) };
  const slotOf = id => HOME[id].find(s => G.hour >= s[0] && G.hour < s[1]) || null;
  const ctx = () => ({ h: G.hour, day: G.day, stars: BY.law && BY.law.stars || 0, hp: BY.player.hp, wet: !!(BY.player.wet > .3 || G.flag('wet')), owe: ST.owe(), done: i => BY.missions.done(i) });
  const fill = t => t.replace('{owe}', 'NT$' + ST.owe().toLocaleString('en-US')).replace('{t}', G.timeText()).replace('{left}', Math.max(0, Math.round((23 - G.hour) * 60)));
  ST.line = id => { const c = ctx(), l = TALK[id].find(g => !g.f || g.f(c)) || TALK[id][TALK[id].length - 1], r = R[id] || (R[id] = { id, i: 0, last: -9 }); return fill(l.t[r.i++ % l.t.length]); };
  ST.chat = (id, n) => { const r = R[id], now = G.t; if (r && now - r.last < 1.2) return; const w = BY.missions.cast[id], t = ST.line(id), sec = U.lineSec(t); if (r) r.last = now; U.hud('sub', w.name, t, sec); U.aud('say', t, { x: n.x, y: n.y + 1.55, z: n.z, seed: w.seed, role: w.role }); if (n.face && !n.sitting) n.face(BY.player); if (n.look) { n.look(BY.player); G.after(sec + 1.5, () => { if (!n.removed && n.look) n.look(null); }); } n.talkT = sec; G.stat('chats', 1); BY.emit('npc_talk', n); };
  const offer = (id, n) => { n.onUse = { label: '跟' + BY.missions.cast[id].name + '聊天', use: () => ST.chat(id, n) }; };
  const spawn = (r, s) => { const p = U.pos(s[2]), c = BY.missions.cast[r.id]; if (!p) return; const q = homeAt(s); r.n = U.spawnNpc(Object.assign({ ai: 'script', persist: true }, c, { id: 'res_' + r.id, x: q.x, y: q.y, z: q.z, ry: q.ry || 0 })); r.slot = s; r.n.castId = r.id; pose(r, s, p, q); offer(r.id, r.n); };
  const pose = (r, s, p, q) => { const n = r.n; if (s[3] === 'sit' && n.sit) n.sit(p.use ? { x: p.use.x, y: p.y, z: p.use.z, ry: p.use.ry } : q, { now: n.lod === 2 }); else { if (q.ry !== undefined) n.face(BY.yawOf(q.ry)); if (n.play) n.play(s[3], { loop: true }); } };
  /* given back by a mission: walks home by himself */
  const goHome = (r, n) => { const s = slotOf(r.id); r.n = n; r.lent = false; r.slot = s; if (!s) { r.slot = {}; return; } const q = homeAt(s), p = U.pos(s[2]); Promise.resolve(n.goto(q, { timeout: 60 })).then(ok => { if (ok && r.n === n && !r.lent && r.slot === s) pose(r, s, p, q); }); };
  const kill = r => { if (r.n && r.n.remove && !r.n.removed && !r.n.gone) { r.n.remove(); r.n.gone = true; } r.n = null; r.slot = null; };
  const homeAt = s => { const p = U.pos(s[2]); if (!s[2].startsWith('room:')) return p; const d = p.door, dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz) || 1; return BY.places.stand({ x: p.x + dz / l * .75, y: p.y, z: p.z - dx / l * .75, ry: Math.atan2(-dx, -dz) }); };
  for (const id in HOME) BY.missions.host(id, () => { const r = R[id]; if (!r.n || r.lent) return null; r.lent = true; r.n.onUse = null; if (r.n.sitting && r.n.stand) r.n.stand(); return r.n; }, n => goHome(R[id], n), () => R[id].lent ? null : R[id].n);
  /* captains, warden and officer belong to guards.js: a mission borrows them there */
  const GID = { jie: 'c1', guan: 'c2', zi: 'c3', kay: 'w', lei: 'o' }; for (const id in GID) BY.missions.host(id, () => { const Q = BY.guards; return Q && Q.take ? Q.take(GID[id]) || null : null; }, () => { const Q = BY.guards; if (Q && Q.release) Q.release(GID[id]); }, () => { const g = BY.guards && BY.guards.get && BY.guards.get(GID[id]); return g && g.out && g.npc && !g.npc.gone && !g.npc.removed && !g.active ? g.npc : null; });
  /* the nearest captain who is awake and walking about */
  ST.guardNear = r => { const b = BY.player.body; let q = null, d = r || 8; for (const g of BY.law && BY.law.guards || []) { if (!g.npc || g.out === false || Math.abs(g.y - b.y) > 2) continue; const l = Math.hypot(g.x - b.x, g.z - b.z); if (l < d) { d = l; q = g; } } return q; };
  /* the desk lady belongs to the npc module; she gets her knowledge from here (BY.story.chat('aunt', n)) */
  let t = 0; G.system('story_people', 62, {
    reset() { for (const id in R) { const r = R[id]; if (r.n) kill(r); r.lent = false; } t = 0; },
    update(dt) {
      t -= dt; if (t > 0 || G.state !== 'play') return; t = .5; const b = BY.player.body, st = BY.missions.starts;
      for (const id in HOME) { const r = R[id]; if (r.lent) continue; const s = slotOf(id), p = s && U.pos(s[2]), d = p ? Math.hypot(p.x - b.x, p.z - b.z) + Math.abs(p.y - b.y) * 3 : 1e9; if (r.n && (s !== r.slot || d > RANGE + 8 || r.n.removed || r.n.gone)) { if (d > 9 || r.n.removed || r.n.gone || d > RANGE) kill(r); } else if (!r.n && s && d < RANGE && (d > 5 || G.t < 2 || r.fast)) spawn(r, s); if (r.n && !r.n.onUse && !st.some(q => q.npc === r.n)) offer(id, r.n); }
    }
  });
})();
