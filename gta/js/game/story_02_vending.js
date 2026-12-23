/* 碧苑 — chapter 2: 四台販賣機 (three drinks, one machine that keeps the money, the first star). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  const N = { reward: 240, payback: 60, time: 420, kicks: 3, price: 20, hideHelp: 14, bribe: 1 };
  /* what counts as the right drink (names of items.js) ; near = accepted with a comment */
  const WANT = {
    akai: { ok: /^(salt_sarsi|sarsi_salt|sarsi)$/, near: /^(coke|pepsi|pepsi_can)$/, name: '沙士', def: 'salt_sarsi' },
    bear: { ok: /^(sport|pocari)$/, near: /^(fin|fin_b|energy|wild)$/, name: '運動飲料', def: 'sport' },
    an: { ok: /^(cha_green|oi_ocha|ice_green|mai_green)$/, near: /^(cha_oolong|kaihsi|honey_oolong|fourseason)$/, name: '綠茶', def: 'cha_green' }
  };
  const T = {
    title: '四台販賣機', brief: '三個室友，三種飲料，一台會吃錢的販賣機。',
    order: [
      ['akai', '學弟，緊急狀況。我的副本三分鐘後開打，血糖只剩一格。'], ['me', '要我去保健室拿藥？'], ['akai', '拿沙士。加鹽的。要冰，冰到像前女友回的訊息。'],
      ['an', '那我、我要綠茶。麻煩看一下日期，要今天以後才過期的。上次喝到昨天的，我擔心了一個禮拜。'], ['akai', '還有大熊，在樓下打球，他要運動飲料。他沒有講，可是他的臉有講。'],
      ['me', '錢呢？'], ['akai', '錢我出！', { mood: 'happy' }], ['akai', '……你先出。'], ['akai', '回來我給你三百。扣掉飲料，剩下是跑腿費、精神賠償，還有封口費。'], ['me', '封什麼口？'], ['akai', '還沒發生的事，先付。']
    ],
    buy: '在{b:籃球場旁的販賣機}買三罐飲料', buyHelp: '看著販賣機按 {key:interact}。{b:沙士}在藍色和白色那台，{b:運動飲料}在粉紅色或藍色那台，{b:綠茶}在藍色那台。', count: n => `飲料 ${n}/3`, tip: ['阿凱', '白色那台下面那排，紅白罐，加鹽沙士。不要買成可樂。我會知道的。'],
    stuck: ['我', '……它吃了我的錢。'], stuckObj: '讓販賣機把{b:飲料}吐出來', stuckHelp: '用力一點：揮拳（{key:attack}）或{b:踹一下}。\n想當好人：去{b:櫃台}登記退費，再買一次。', kick: '踹一下', kicked: ['它動了一下。', '它動搖了。'], out: '咚。', claim: '登記販賣機吃錢', claimed: ['秀琴阿姨', '又是那台喔？來，二十塊。它一個月薪水比我還高。'], again: '再買一次{b:綠茶}',
    noise: ['阿傑', '是哪一寢的！踹機器？那台比你老，尊重一下長輩！'], hide: '躲到{b:星星}消失', hideHelp: '★ 有人在找你。離開他的視線、繞過樓梯、蹲下（{key:crouch}），等星星熄掉。\n或者……請他喝點什麼？',
    bribe: '請他喝飲料', bribed: [['me', '學長辛苦了，天氣熱，請你喝。'], ['jie', '……這是賄賂嗎？'], ['me', '這是關懷。'], ['jie', '好。我只喝關懷。下次關懷要冰一點。']], noDrink: '你手上沒有多的飲料。',
    deliver: l => `把飲料送到：{b:${l}}`, whereBear: '大熊（球場）', whereAn: '小安（交誼廳）', whereAkai: '阿凱（217）', give: '把飲料給他', spare: '多一罐', extra: '機器多吐了一罐。這叫利息。',
    bear: [['bear', '喔！你怎麼知道我要這個？'], ['me', '阿凱說你的臉有講。'], ['bear', '……我的臉好厲害。謝啦。欸，下次我教你投籃，你的臉也有講你想學。', { mood: 'happy' }]],
    bearNear: [['bear', '這個有一點怪……可是有心意的味道。謝啦。']],
    an: [['an', '等一下，我先看日期。'], ['an', '……明年的。安全。'], ['me', '你也可以說謝謝。'], ['an', '謝謝。罐子有一點凹。它發生什麼事了？'], ['me', '它跟一台機器有點誤會。']],
    anNear: [['an', '這不是綠茶……沒關係，烏龍也是葉子。'], ['an', '罐子有一點凹。它發生什麼事了？'], ['me', '不要問。']],
    akai: [['akai', '你怎麼喘成這樣？'], ['me', '被追。'], ['akai', '為了沙士？'], ['me', '為了沙士。'], ['akai', '……你是我看過最有前途的室友。', { mood: 'happy' }], ['akai', '來，三百。我說話算話，尤其是有人在旁邊的時候。', { anim: 'give' }]],
    akaiCalm: [['akai', '這麼快？沒有人追你？'], ['me', '我去櫃台登記退費，然後再買一次。'], ['akai', '……你是正常人。217 終於有正常人了。小安，你可以退休了。'], ['akai', '來，三百。', { anim: 'give' }]],
    akaiNear: [['akai', '這是可樂。'], ['me', '都是黑的。'], ['akai', '……算了，在黑暗裡它們是兄弟。來，三百，扣五十心靈損失。', { anim: 'give' }]],
    post: '販賣機剛剛被踹到吐出兩罐。它一定很委屈，它也只是想存錢。'
  };
  const has = r => { if (!BY.items || !BY.items.list) return null; const l = BY.items.list('drink'); return l.find(i => r.test(i.name)) || null; };
  const got = id => has(WANT[id].ok) || has(WANT[id].near), n3 = () => ['akai', 'bear', 'an'].filter(got).length;

  BY.missions.def({
    id: 'm02', no: 2, title: T.title, brief: T.brief, giver: 'akai', start: 'room:217', after: ['m01'], hours: [7, 22], reward: N.reward, post: { text: T.post, by: '四樓以下都聽到了', likes: 142 },
    medals: { time: N.time, clean: { t: '沒有拿到任何星星', f: A => !A.st.stars && !A.d.kicked }, money: { t: '多拿到一罐免費飲料', f: A => !!A.d.free } },
    stages: [{
      name: '點餐', cp: false, async run(M) {
        const p = U.place('room:217'), R = ST.room(217), a = p.ry || -Math.PI / 2, side = k => BY.places.stand({ x: p.x + Math.sin(a) * .1 + Math.cos(a) * k, y: p.y, z: p.z + Math.cos(a) * .1 - Math.sin(a) * k, ry: Math.atan2(-Math.cos(a) * k, Math.sin(a) * k) }), akai = M.actor('akai', side(1.05), { put: 1 }), an = M.actor('an', side(1.75), { put: 1 }); if (R && R.door && !R.door.isOpen) M.open(R.door, true);
        await M.scene(async S => { akai.face(M.A.double || BY.player); an.face(M.A.double || BY.player); for (const l of T.order) await S.say(...l); }, { at: BY.places.stand({ x: p.x - Math.sin(a) * .6 - Math.cos(a) * .55, y: p.y, z: p.z - Math.cos(a) * .6 + Math.sin(a) * .55, ry: a }), fade: true });
      }
    }, {
      name: '販賣機', pos: 'room:217', async run(M, d) { M.help(T.buyHelp, 12); await buy(M, d, 2); }
    }, {
      name: '吃錢的機器', pos: 'vending', cpText: '接下來這一台，心情不太好。', async run(M, d) { await stuck(M, d); }
    }, {
      name: '躲起來', pos: 'vending', cp: false, async run(M, d) { if (d.kicked) await hide(M, d); }
    }, {
      name: '送飲料', pos: 'court', async run(M, d) {
        const bear = M.actor('bear', 'hoop'), an = M.actor('an', 'lounge_seat'), akai = M.actor('akai', 'room:217'); ST.sit(an, U.place('lounge_seat'));
        const give = (id, l, near, sfxN) => async (Q, e) => { const it = got(id), wrong = it && !WANT[id].ok.test(it.name); if (it) M.take(it.name, 1); d[id] = wrong ? 2 : 1; M.sfx(sfxN || 'can_open', e.n); if (id === 'akai') { await M.scene(async S => { for (const q of wrong ? T.akaiNear : d.kicked ? T.akai : T.akaiCalm) await S.say(...q); }, {}); if (wrong) M.A.reward = N.reward - 50; } else await M.talk(wrong ? near : l, { near: e.n }); };
        await M.visit([{ n: bear, use: T.give, label: '大熊', route: true, run: give('bear', T.bear, T.bearNear) }, { n: an, use: T.give, label: '小安', run: give('an', T.an, T.anNear) }, { n: akai, use: T.give, label: '阿凱', run: give('akai', T.akai) }], { text: l => T.deliver(l.map(e => ({ bear: T.whereBear, an: T.whereAn, akai: T.whereAkai })[e.n.castId]).join('、')) });
        G.earn(N.payback, 'mission');
      }
    }]
  });

  /* buy until k of the three wishes are fulfilled ; the real machines (use_vending.js), or simple points when they are missing */
  async function buy(M, d, k) {
    const real = BY.vending && BY.vending.list().length > 0; M.objective(T.buy); let t = 0, hint = false; const c = () => M.counter('drinks', T.count(n3())); c(); M.stepEnd(BY.on('item', c)); const b = M.blip(null, 'vending', { color: 'yellow', route: true });
    if (!real) fallback(M, k); M.want({ kind: 'task', hint: T.buyHelp, solve() { for (const id of ['akai', 'bear', 'an']) if (!got(id) && n3() < k) { M.item(WANT[id].def); G.spend(20, '飲料'); } } });
    if (real && G.money < 60) M.message('akai', '你錢包是裝飾品喔？先轉你五十，等一下從三百扣。'), G.earn(50, 'mission');
    await M.until(() => { t += G.dt; if (!hint && t > 45) { hint = true; M.message(...T.tip); } return n3() >= k || !BY.items; }); b.remove(); M.A.want = null;
  }
  function fallback(M) { const p = U.place('vending'), l = [['akai', '沙士 NT$20'], ['bear', '運動飲料 NT$20'], ['an', '綠茶 NT$20']]; l.forEach((q, i) => M.spot({ x: p.x - 1.2 + i * 1.2, y: p.y, z: p.z - .5 }, { label: '買' + q[1], blip: false, can: () => !got(q[0]) && G.money >= N.price, fn: () => { if (G.spend(N.price, '飲料')) { M.sfx('vend_can', 'vending'); M.item(WANT[q[0]].def); } } })); }

  /* the third drink: the machine swallows the coin. Ways out: violence (star) or the counter (money back, buy again) */
  async function stuck(M, d) {
    const V = BY.vending, left = ['an', 'bear', 'akai'].filter(i => !got(i)), id = left[0]; if (!id) return; const shops = V ? V.list().filter(m => (V.machine(m.id) || {}) && V.VM[m.brand].slots.some(s => WANT[id].ok.test(s.item))) : [], real = shops.length > 0; let state = 'buy', kicks = 0, mach = null; M.objective(T.buy); M.counter('drinks', T.count(n3()));
    const b = M.blip(null, 'vending', { color: 'yellow', route: true }); let point = null; const m0 = U.place('vending');
    const jam = it => { if (state !== 'buy') return; state = 'jam'; mach = it || { x: m0.x, y: m0.y + 1, z: m0.z - .8 }; b.set(mach); G.after(.7, () => { U.hud('sub', ...T.stuck, 2.6); U.aud('say', T.stuck[1], { seed: 217, role: 'student' }); }); M.objective(T.stuckObj); M.help(T.stuckHelp, 12); point = M.spot({ x: mach.x, y: (it ? it.y - 1.05 : m0.y), z: mach.z }, { label: T.kick, blip: false, prio: 1.6, r: 2, fn: () => { U.combat('play', 'kick'); BY.cam.kick(3, 0); hit(); } }); };
    const hit = () => { if (state !== 'jam') return; kicks++; d.kicked = kicks; M.sfx('vend_kick', mach); BY.cam.shake(.25, .2); if (kicks < N.kicks) { U.hud('toast', T.kicked[Math.min(kicks, 2) - 1], 2); return; } state = 'out'; if (V && mach.id) { V.settle(mach.id); V.rig(mach.id, 'ok'); } M.sfx('vend_can', mach); U.hud('toast', T.out, 2); M.item(WANT[id].def); G.after(.8, () => { M.sfx('vend_can', mach); M.item(WANT.akai.def); d.free = 1; M.note(T.spare, T.extra, 'vending', 5); }); };
    if (real) { for (const s of shops) V.rig(s.id, 'stuck'); M.stepEnd(() => { for (const s of shops) V.rig(s.id, 'ok'); }); M.stepEnd(BY.on('vending', e => { const s = shops.find(q => q.id === e.id); if (!s) return; if (e.result === 'stuck') jam(s.it); else if (e.result !== 'short' && state === 'buy' && !got(id)) V.rig(e.id, 'stuck'); })); M.stepEnd(BY.on('vending_kick', e => { if (mach && e.id === mach.id) hit(); })); M.stepEnd(BY.on('machine_hit', it => { if (mach && it && it.id === mach.id) hit(); })); }
    else { M.spot({ x: m0.x + 1.2, y: m0.y, z: m0.z - .5 }, { label: '買' + WANT[id].name + ' NT$20', blip: false, can: () => state === 'buy' && G.money >= N.price, fn: () => { if (G.spend(N.price, '飲料')) { M.sfx('vend_stuck', 'vending'); jam(null); } } }); }
    /* the decent way: the counter pays back, afterwards the machine behaves */
    let honest = null; M.tick(() => { if (state === 'jam' && !honest) { honest = M.spot('counter', { label: T.claim, blip: true, color: 'green', r: 2, prio: 1.2, fn: () => { if (state !== 'jam' || kicks) return; state = 'again'; honest.remove(); if (point) point.remove(); G.earn(N.price, '退費'); U.hud('sub', ...T.claimed, 4); U.aud('say', T.claimed[1], { seed: 4409, role: 'staff' }); if (V) for (const s of shops) { V.settle(s.id); V.rig(s.id, 'ok'); } M.objective(T.again); b.set('vending'); if (!real) M.spot({ x: m0.x + 1.2, y: m0.y, z: m0.z - .5 }, { label: '買' + WANT[id].name + ' NT$20', blip: false, fn: () => { G.spend(N.price, '飲料'); M.item(WANT[id].def); } }); } }); } if (state === 'jam' && kicks && honest) { honest.remove(); } if (state === 'jam' && U.dist(BY.player.body, mach) < 2 && !real && BY.input.pressed('attack')) hit(); });
    M.want({ kind: 'task', hint: T.stuckHelp, every: .5, solve() { if (state === 'buy') jam(real ? shops[0].it : null); else if (state === 'jam') hit(); else if (state === 'again') M.item(WANT[id].def); } });
    await M.until(() => state === 'out' || got(id)); if (state === 'out') await M.wait(1.4); M.A.want = null;
  }

  /* the first star: 阿傑 heard it */
  async function hide(M, d) {
    const L = BY.law; if (!L || !L.set) { await M.wait(.5); return; } L.off = false; const at = U.place('vending'); if (!L.stars) L.set(1, '腳踹公家機器'); if (BY.guards && BY.guards.send) BY.guards.send('c1', at, T.noise[1]); else { U.hud('sub', ...T.noise, 4); U.aud('say', T.noise[1], { x: at.x, y: 1.5, z: at.z + 6, seed: 5101, role: 'captain', mood: 'angry' }); }
    M.objective(T.hide); M.help(T.hideHelp, N.hideHelp); let bribed = false; const spare = () => { const l = BY.items ? BY.items.list('drink') : [], c = l.reduce((s, i) => s + i.count, 0); return c > 3 ? (has(WANT.akai.ok) && has(WANT.akai.ok).count > 1 ? has(WANT.akai.ok) : l[l.length - 1]) : null; };
    M.focus((eye, dir) => { const g = ST.guardNear(3); if (!g || bribed || !g.npc) return null; const dx = g.x - eye.x, dz = g.z - eye.z, l = Math.hypot(dx, dz) || 1; if ((dx * dir.x + dz * dir.z) / l < .75) return null; const s = spare(); return { label: T.bribe, score: -1, why: s ? null : T.noDrink, use: () => { if (!s) return; bribed = true; M.take(s.name, 1); d.bribe = 1; L.clear('bribe'); G.run(async q => { for (const t of T.bribed) { const w = t[0] === 'me' ? '你' : g.name; U.hud('sub', w, t[1], U.lineSec(t[1])); U.aud('say', t[1], t[0] === 'me' ? { seed: 217, role: 'student' } : { x: g.x, y: g.y + 1.5, z: g.z, seed: 5101, role: 'captain' }); await q.wait(U.lineSec(t[1]) + .1); } }, { name: 'bribe' }); } }; });
    M.want({ kind: 'task', hint: T.hideHelp, solve() { L.clear('test'); } }); await M.wait(1); await M.until(() => !L.stars); M.A.want = null; await M.wait(bribed ? 5 : .4);
  }
})();
