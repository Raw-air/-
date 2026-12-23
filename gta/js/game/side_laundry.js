/* 碧苑 — 代洗衣: somebody puts a basket in front of his door, you wash it in the real machines (use_laundry.js) and bring it back. Runs beside everything else, no mission: washing takes its time. (owner: missions)
   BY.side.laundry {offers, job, step(), jobs() what the phone shows}     job = {who, seed, room, wish, pay, due, st:'fetch'|'have', how, wp, dp, soap, m} ; the next step follows from what the player carries */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util, ST = () => BY.story, pick = U.pick, rnd = (a, b) => a + Math.random() * (b - a);

  /* ================= numbers and texts ================= */
  /* due: hours ; fast: for the urgent ones ; forget: hours until the owner gives up ; coins found in pockets */
  const N = { max: 2, every: [90, 200], hours: [7, 21.5], pay: [130, 175], bonus: 50, due: 10, fast: 3.2, forget: 26, life: 8, find: .75, coins: [3, 27] };
  const T = {
    who: ['從來沒洗過衣服的同學', '衣服堆到窗戶的人', '期中考週的學長', '只剩一件乾淨的人', '社團成發前一天的人', '以為洗衣籃是衣櫃的同學', '跟洗衣機吵架的人'],
    title: '代洗衣', text: ['一籃衣服放在門口了。它在那邊站了三天，現在有自己的個性。', '我不敢用洗衣機，它每次都多收我一隻襪子。', '下禮拜要回家，不能讓我媽看到這個。', '先不要聞。拿了就走。'],
    /* wish: t = text, ok/bad = what he says at the end */
    wish: {
      any: { w: 3, t: '洗乾淨就好，我沒有別的要求。', ok: ['香的！我上次聞到這個味道是在百貨公司。', '乾淨到我以為是別人的。'], bad: [] },
      low: { w: 2, t: '裡面有毛衣，烘衣機請用{b:低溫}或{b:冷風}。', ok: ['毛衣還是毛衣的大小！你是專業的！'], bad: ['我的毛衣……現在適合我的手。', '這件好可愛，是送給我的小熊的嗎？'] },
      sun: { w: 1.6, t: '不要烘，請用{b:曬的}。我想聞太陽。', ok: ['……是太陽。是小時候阿嬤家的味道。', '我要抱著它睡。你先走，不要看。'], bad: ['這是烘衣機的味道。太陽不是這個味道。', '你說曬過了？在哪裡曬，在機器裡面曬？'] },
      soft: { w: 1.4, t: '有一件面試要穿的襯衫，請按{b:精緻洗}。', ok: ['沒有皺！我覺得我會上！', '襯衫看起來比我還會講話。'], bad: ['它現在很有皺紋，很有經驗的樣子。', '面試官會以為我從行李箱裡走出來。'] },
      soap: { w: 1.3, t: '請加{b:洗衣精}。上次沒加，朋友都站得離我很遠。', ok: ['有花香！今天終於有人要坐我旁邊了！'], bad: ['有洗過……可是沒有洗過的感覺。', '聞起來像濕掉的星期三。'] },
      fast: { w: 1.4, t: '急件！{b:三小時內}要穿去約會。', ok: ['還是熱的！我愛你！……不是，我愛她！'], bad: ['沒關係，她已讀不回了。衣服放著吧。', '約會改成跟室友吃滷味了。'] }
    },
    snow: '衛生紙是你放進去的嗎？……喔，是我口袋裡的。那這些雪是我自己下的。', swap: '……這不是我的衣服。……可是尺寸剛剛好。好，成交。', late: '我等到穿睡衣去上課了。', lost: ['代洗衣', '整籃衣服不見了。同學說沒關係，他早就想換一個人生。但是沒有錢。'], gone: ['代洗衣', '等太久，同學已經去夜市買了新的。舊的那籃送你。'],
    take: '拿走一籃髒衣服', give: '交還洗好的衣服', full: '你手上已經有一籃衣服了，先把那籃處理掉。', got: r => `${r} 寢的衣服。{b:洗衣機}在樓上樓下的浴室，NT$10。`, yes: r => `去 {b:${r} 寢}門口拿衣服。`, busy: '你手上已經有一件代洗衣了，先做完。',
    step: { fetch: r => `去 ${r} 寢門口拿衣服`, wash: () => '放進洗衣機', wait: () => '等機器洗好', take: () => '去機器收衣服', dry: () => '去烘乾，或是拿去曬', line: () => '等衣服曬乾', give: r => `送回 ${r} 寢` }, running: '進行中：',
    /* in the pockets */
    find: [['coin', n => `口袋裡叮叮噹噹：洗出 {money:${n}}。洗得很乾淨。`], ['snow', () => '口袋裡有一包衛生紙。現在整桶都在下雪。'], ['letter', () => '口袋裡有一封情書。字被水洗掉了，只剩下「我……妳……很久……泡麵」。'], ['plum', () => '口袋裡有一顆話梅。它現在是無糖的。'], ['exam', () => '口袋裡有一張考卷，七分。洗完以後變成一分。'], ['key', () => '口袋裡有一把鑰匙，和一張紙條：「不要再弄丟了」。']],
    wishOk: '願望完成 +', mile: [[3, '洗衣學徒', '洗衣機看到你，自己把蓋子打開。', 100], [8, '衣物療癒師', '有人說穿了你洗的衣服，考試會過。', 250], [15, '碧苑洗衣部長', '你的手指永遠是皺的。這是榮耀。', 500]]
  };

  /* ================= state ================= */
  const S = SD.laundry = { offers: [], job: null, n: 0, T }; let next = 20, uid = 1, t = 0, prop = null, spot = null, blip = '', lost = 0; const I = () => BY.items, cnt = n => I() ? I().count(n) : 0, now = () => G.day * 24 + G.hour, plain = o => JSON.parse(JSON.stringify(o));
  const doorOf = no => { const p = U.room(no), sx = Math.abs(p.door.x - p.x) > Math.abs(p.door.z - p.z); return { x: p.x + (sx ? Math.sign(p.door.x - p.x) * .42 : 0), y: p.y, z: p.z + (sx ? .5 : Math.sign(p.door.z - p.z) * .42), ry: p.ry }; };
  const machine = () => S.job && S.job.m ? BY.rt.useItem(S.job.m) : null;
  /* what has to be done now */
  S.step = () => { const j = S.job; if (!j) return null; if (j.st === 'fetch') return 'fetch'; if (cnt('laundry_dry')) return 'give'; if (cnt('laundry_wet')) return 'dry'; const it = machine(), W = BY.laundry; if (it && W) { if (it.type === 'clothesline') { const l = W.lines[it.id]; if (l) return l.dry >= .985 ? 'take' : 'line'; } else { const s = W.state(it); if (s.pile === 'me' || s.who === 'me' && s.st === 'done') return 'take'; if (s.who === 'me' && s.st === 'run') return 'wait'; } } if (cnt('laundry_dirty')) return 'wash'; return 'lost'; };
  const make = () => { let s = 0; const W = T.wish; for (const k in W) s += W[k].w; let v = Math.random() * s, w = 'any'; for (const k in W) { v -= W[k].w; if (v < 0) { w = k; break; } } if (w === 'sun' && (BY.gfx.weather === 'rain' || G.hour > 16)) w = 'any'; return { id: 'wash' + (uid++), who: pick(T.who), seed: Math.floor(rnd(100, 9000)), room: SD.room(), wish: w, text: pick(T.text), pay: Math.round(rnd(...N.pay) / 5) * 5, born: now() }; };
  const accept = o => { if (S.job) { U.hud('help', T.busy, 4); return false; } const i = S.offers.indexOf(o); if (i >= 0) S.offers.splice(i, 1); S.job = Object.assign(plain(o), { st: 'fetch', due: now() + (o.wish === 'fast' ? N.fast : N.due) }); dress(); G.after(.6, () => U.hud('help', T.yes(o.room) + '\n' + T.wish[o.wish].t, 8)); return true; };
  const undress = () => { if (prop) { ST().delObj(prop); prop = null; } if (spot) { spot.off(); spot = null; } };
  /* basket and spot in front of the door */
  const dress = () => { undress(); const j = S.job; if (!j) return; const p = doorOf(j.room); if (j.st === 'fetch') { prop = ST().addObj(ST().mesh.basket(true), p.x, p.y, p.z, j.seed % 6, { r: .26 }); spot = SD.spot({ id: 'wash_take', x: p.x, y: p.y + .4, z: p.z, label: T.take, r: 1.5, prio: .8, go: fetch }); } else spot = SD.spot({ id: 'wash_give', x: p.x, y: p.y + 1.1, z: p.z, label: T.give, r: 1.6, prio: .7, can: () => cnt('laundry_dry') > 0, go: give }); };
  const fetch = () => { const j = S.job; if (!j || !I()) return; if (I().room('laundry_dirty') < 1) { U.hud('help', T.full, 4); return; } I().add('laundry_dirty', 1); U.sfx('cloth', prop ? prop.position : null); j.st = 'have'; dress(); U.hud('help', T.got(j.room) + '\n' + T.wish[j.wish].t, 8); };
  const good = j => ({ any: 1, low: j.how === 'line' || j.dp >= 2, sun: j.how === 'line', soft: j.wp === 2, soap: j.soap, fast: now() <= j.due })[j.wish];
  const give = () => {
    const j = S.job, p = doorOf(j.room); if (!j || !cnt('laundry_dry')) return; I().remove('laundry_dry', 1); U.sfx('door_knock', p); const mine = j.wp === undefined, late = now() > j.due, ok = !mine && good(j), W = T.wish[j.wish]; let line = mine ? T.swap : j.wish !== 'fast' && late ? T.late : ok ? pick(W.ok) : W.bad.length ? pick(W.bad) : pick(W.ok), n = j.pay + (ok && j.wish !== 'any' ? N.bonus : 0); if (mine || late || !ok) n = Math.round(n * .55); S.job = null; undress(); show(null); S.n++; G.stat('washed', 1);
    G.after(.8, () => { ST().tell({ x: p.x, y: p.y, z: p.z }, j.who, line, null, { seed: j.seed }); U.sfx('cloth', p); G.earn(n, 'job'); if (ok && j.wish !== 'any') U.hud('toast', T.wishOk + N.bonus, 2); if (j.snow) G.after(U.lineSec(line) + .4, () => ST().tell({ x: p.x, y: p.y, z: p.z }, j.who, T.snow, null, { seed: j.seed })); }); const m = T.mile.find(q => q[0] === S.n); if (m) SD.queue(() => { G.earn(m[3], '洗衣獎金'); SD.note(m[1], m[2], 'washer', 7); }, 6); next = Math.min(next, 40);
  };
  const end = txt => { S.job = null; undress(); show(null); SD.note(txt[0], txt[1], 'washer', 7); };
  BY.on('laundry', e => {
    const j = S.job; if (!j || j.st !== 'have' || !e || e.who && e.who !== 'me') return; const W = BY.laundry;
    if (e.state === 'start') { j.m = e.id; const s = W && W.M[e.id]; if (e.type === 'washer') { j.wp = s ? s.prog : 0; j.soap = !!(s && s.soap); if (Math.random() < N.find) G.after(rnd(4, 9), () => { if (S.job !== j) return; const f = pick(T.find), n = Math.floor(rnd(...N.coins)); if (f[0] === 'coin') G.earn(n, '口袋裡的零錢'); if (f[0] === 'snow') j.snow = 1; U.hud('help', f[1](n), 6); }); } else { j.how = 'dryer'; j.dp = s ? s.prog : 0; } }
    else if (e.state === 'hang') { j.how = 'line'; j.m = e.id; } else if (e.state === 'stolen') { j.m = null; }
  });
  /* the next place on the map */
  const near = type => { const b = BY.player.body; let m = null, d = 1e9; for (const u of BY.rt.usesOf(type)) { if (BY.laundry && type !== 'clothesline' && BY.laundry.state(u).st !== 'idle') continue; const q = Math.hypot(u.x - b.x, (u.y - b.y - 1) * 4, u.z - b.z); if (q < d) { d = q; m = u; } } return m; };
  const show = (p, label, col) => { const k = p ? label + Math.round(p.x * 4) + ',' + Math.round(p.z * 4) + ',' + Math.round(p.y) + col : ''; if (k === blip) return; blip = k; U.hud('blip', 'wash', p ? { x: p.x, y: p.y, z: p.z, color: col || 'green', icon: 'washer', label } : null); };
  const track = () => { const j = S.job; if (!j || BY.missions.busy) { show(null); return; } const s = S.step(), L = T.step; if (s === 'lost') { if (++lost > 8) { lost = 0; end(T.lost); } return; } lost = 0; const it = machine(), dn = q => ({ x: q.x, y: q.y - 1, z: q.z }); if (s === 'fetch' || s === 'give') show(doorOf(j.room), L[s](j.room)); else if (s === 'wash') { const m = near('washer'); show(m && dn(m), L.wash()); } else if (s === 'dry') { const m = near(j.wish === 'sun' ? 'clothesline' : 'dryer'); show(m && dn(m), L.dry()); } else show(it && dn(it), L[s](), s === 'take' ? 'green' : 'gray'); if (now() > j.due - 0 + (N.forget - N.due)) end(T.gone); };
  const jobs = () => { const l = S.offers.map(o => ({ id: o.id, icon: 'washer', title: T.title, text: o.text + T.wish[o.wish].t, pay: o.pay, from: o.room + ' 寢', to: '洗衣機', start: () => accept(o) })); const j = S.job; if (j) { const s = S.step(); l.unshift({ id: 'washing', icon: 'washer', title: T.running + T.title, text: T.wish[j.wish].t + '　下一步：' + (T.step[s] ? T.step[s](j.room) : ''), pay: j.pay, from: j.room + ' 寢', to: T.step[s] ? T.step[s](j.room) : '', start: () => { U.hud('help', (T.step[s] ? T.step[s](j.room) : '') + '\n' + T.wish[j.wish].t, 6); return true; } }); } return l; };

  S.jobs = jobs; let reg = false; G.system('side_laundry', 61, {
    reset() { S.offers.length = 0; S.job = null; S.n = 0; next = 20; lost = 0; undress(); show(null); }, save() { return { n: S.n, uid, offers: S.offers, job: S.job }; }, load(o) { S.n = o.n || 0; uid = Math.max(uid, o.uid || 1); S.offers = o.offers || []; S.job = o.job || null; if (S.job) G.after(.1, dress); },
    update(dt) {
      if (!reg && BY.phone && BY.phone.jobSource) { reg = true; BY.phone.jobSource(jobs); } if (G.state !== 'play') return; t -= dt; if (t <= 0) { t = .5; track(); }
      next -= dt; if (next > 0) return; next = rnd(...N.every); if (!G.flag('bill') || !BY.laundry || !G.between(...N.hours)) return; for (let i = S.offers.length - 1; i >= 0; i--) if (now() > S.offers[i].born + N.life) S.offers.splice(i, 1); if (S.offers.length + (S.job ? 1 : 0) < N.max) S.offers.push(make());
    }
  });
})();
