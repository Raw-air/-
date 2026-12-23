/* 碧苑 — chapter 4: 掛號包裹 (witnesses, a line-up by ear, a chase through both staircases, mother's parcel). (owner: missions) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story;

  /* ================= numbers and texts ================= */
  const N = { reward: 500, time: 480, wrongMax: 2, tired: 44, fast: 4.35, slow: 3.2, boxesAt: [2, 5, 8], stepGap: .52 };
  /* the way he runs: places of the table in missions.js, round and round */
  const WAY = ['hall3', 'hall2', 'corE2', 'corN2', 'tower_foot', 'corW1', 'lobby', 'corE1', 'corN1', 'tower_2', 'corW2', 'hall2', 'hall3', 'corE3', 'corN3', 'corW3'];
  const T = {
    title: '掛號包裹', brief: '媽媽寄的包裹不見了。目擊者很多，都很會形容聲音。',
    call: ['217 喔？有你的包裹，媽媽寄的，好大一箱，聞起來是泡麵。阿姨四點要去買菜，快下來。'],
    desk: [
      ['aunt', '來來來，在這——'], ['aunt', '……咦？'], ['me', '咦？'], ['aunt', '我去倒個茶而已，三分鐘。包裹不見了。', { mood: 'angry' }], ['me', '有看到是誰嗎？'], ['aunt', '沒看到，但是我有聽到。ㄆㄧㄚ、嘶。ㄆㄧㄚ、嘶。'],
      ['me', '……什麼意思？'], ['aunt', '藍白拖。左腳的斷過，黏膠帶，所以走路會「嘶」。這棟樓三百雙拖鞋，阿姨每一雙都認得。'], ['aunt', '去問人。碧苑沒有祕密，只有還沒被問的。', { anim: 'point' }]
    ],
    ask: l => `問問{b:目擊者}：${l}`, clue: n => `線索 ${n}/3`, clueT: ['線索', '左腳拖鞋黏著膠帶，走路是「ㄆㄧㄚ、嘶」。'],
    bear: [['me', '你有看到一個人抱著箱子過去嗎？'], ['bear', '有啊。他還幫我把球踢回來。人滿好的，很有禮貌。'], ['me', '他是賊。'], ['bear', '……有禮貌的賊。他往樓梯上去，{b:三樓西側}。箱子比他的上半身大。']],
    an: [['an', '我、我不是在監視，我只是習慣記錄。十五點四十二分，白上衣，藍白拖，抱著一箱東西。'], ['me', '還有呢？'], ['an', '他經過的時候先{b:左邊大聲}，再「嘶」一下。很不對稱。我當下就覺得很不舒服。']],
    clerk: ['路過的同學', [['me', '同學，有看到一個抱箱子的嗎？'], ['w', '有。他問我：「這個寫 217，是不是可以給 316？」'], ['me', '你怎麼說？'], ['w', '我說數學上不可以。然後他就跑了。'], ['w', '{b:藍白拖幫}的吧。他們什麼都想收保護費，上次還收走我的優惠券。']]],
    line: '到{b:三樓西側}，用{b:耳朵}找出那雙拖鞋', lineHelp: '走近一點，看他們腳邊冒出來的聲音。\n找左腳大聲、右腳會「嘶」的那個人，再按 {key:interact} 指認。只有兩次機會。', accuse: '「就是你！」', wrongN: n => `認錯人了（${n}/${N.wrongMax}）`,
    wrong: [['我只是來借衛生紙的……你要也可以分你。', '我這雙是室內拖！高級的！'], ['你聽錯了吧？我這是涼鞋。涼鞋沒有在偷東西的。', '我穿襪子走路。我沒有聲音。我連存在感都沒有。'], ['我右腳有石頭啦！我也很困擾！', '不是我！我從小到大只偷過懶！']],
    found: [['me', '同學，你的左腳……聲音很特別。'], ['thief', '……這是流行。'], ['me', '217 的箱子也是流行？'], ['thief', '……'], ['thief', '兄弟們！我先走了！', { mood: 'angry' }]], alarm: '那個是在找我嗎？……快跑！',
    chase: '抓住{b:小藍}！', chaseHelp: '{key:sprint} 跑。靠近他就能抓住（或 {key:attack} 撲上去）。\n拖鞋丟得準也可以。他跑久了會喘。', run: ['不要追啦！我膝蓋不好！', '我只是幫你保管！', '你不累嗎？我很累欸！', '樓梯！又是樓梯！', '我可以分你一碗！……半碗！', '你追我幹嘛，外面那麼多人！', '呼……這棟樓……為什麼……是圓的……'],
    boxes: '他把紙箱推倒了！跳過去（{key:jump}）！', lost: '小藍跑掉了，連拖鞋聲都聽不到了',
    caught: [
      ['thief', '好啦好啦！不跑了……呼……我體育都是補考過的……'], ['me', '我的包裹。'], ['thief', '在曬衣籃裡啦。我們老大說，二樓的都要交保護費，泡麵也可以。'], ['me', '保護什麼？'], ['thief', '……保護你不要被我們收保護費。'], ['me', '你們有想過這個邏輯嗎？'], ['thief', '沒有。老大說不要想，想了就會散會。'],
      ['thief', '217，你完蛋了，拖鞋哥會記住你的。'], ['me', '他記得住人嗎？'], ['thief', '……他記房號。']
    ],
    parcelL: '媽媽的包裹', home: '把包裹搬回 {b:217}', homeHelp: '很重，跑不快。摔到的話，三十碗會變成三十包餅乾。', open: '打開包裹',
    unbox: [['akai', '這個重量……這個聲音……不要動，讓我聽。'], ['akai', '三十碗。紅燒十二，麻辣十，肉燥八。'], ['me', '你怎麼知道？'], ['akai', '學長不是當假的。'], ['me', '裡面還有一張紙條……'], ['mom', '「記得吃飯。不要老是吃泡麵。」'], ['me', '……所以她寄了泡麵。'], ['akai', '你媽媽是詩人。'], ['akai', '我宣布，糧倉擴建！這五百塊是入股金，拿去。', { mood: 'happy', anim: 'give' }]],
    bashed: [['akai', '……這三碗是粉的。你摔過喔？'], ['me', '它遇到一點人生。'], ['akai', '沒關係，粉的加水就是湯。']], post: '剛剛有兩個人在走廊跑了四圈。我以為是體育課，還幫他們計時。'
  };
  /* sounds at the feet: [left, right] */
  const FEET = { thief: ['ㄆㄧㄚ！', '嘶…'], a: ['啪', '啪'], b: ['叩', '叩'], c: ['…', '…'], d: ['嘶…', 'ㄆㄧㄚ'], e: ['ㄆㄧㄚ', 'ㄆㄧㄚ'] };

  BY.missions.def({
    id: 'm04', no: 4, title: T.title, brief: T.brief, giver: 'aunt', start: 'counter', after: ['m03'], hours: [9, 21], reward: N.reward, call: { after: 20, lines: T.call }, post: { text: T.post, by: '三樓計時員', likes: 98 },
    medals: { time: N.time, clean: { t: '第一次就認對人', f: A => !A.d.wrong } },
    stages: [{
      name: '櫃台', cp: false, async run(M) { M.actor('aunt', 'counter_in'); await M.scene(async S => { for (const l of T.desk) await S.say(...l); }, { at: 'counter' }); }
    }, {
      name: '目擊者', pos: 'counter', async run(M, d) {
        d.clues = d.clues || {}; const n = () => Object.keys(d.clues).length, c = () => M.counter('clue', T.clue(n())); c(); const bear = M.actor('bear', 'hoop'), an = M.actor('an', 'lounge_seat'), v = U.place('vending'), w = M.spawn({ id: 'story_witness', name: T.clerk[0], seed: 612, at: BY.places.stand({ x: v.x + 1.6, y: v.y, z: v.z, ry: Math.PI }) }); ST.sit(an, U.place('lounge_seat')); if (w.play) w.play('phone', { loop: true });
        const run = (k, l) => async (Q, e) => { await M.talk(l.map(q => [q[0] === 'w' ? w : q[0], q[1], q[2]]), { near: e.n }); d.clues[k] = 1; c(); M.sfx('page', BY.player); };
        await M.visit([{ n: bear, label: '大熊', route: true, run: run('bear', T.bear), done: d.clues.bear }, { n: an, label: '小安', run: run('an', T.an), done: d.clues.an }, { n: w, label: T.clerk[0], run: run('w', T.clerk[1]), done: d.clues.w }], { text: l => T.ask(l.map(e => e.label).join('、')) }); M.note(T.clueT[0], T.clueT[1], 'eye', 6);
      }
    }, {
      name: '認拖鞋', pos: 'tower_3', async run(M, d) { d.wrong = 0; await lineup(M, d); }
    }, {
      name: '追！', pos: 'corW3', cpText: '他往南邊跑了。拖鞋聲很好認。', async run(M, d) {
        const th = M.o.thief && !M.o.thief.removed ? M.o.thief : M.spawn({ id: 'story_thief', who: 'g1', at: BY.places.stand({ x: U.place('corW3').x, y: U.place('corW3').y, z: U.place('corW3').z + 5 }) }); M.o.thief = th; th.shoe = 'slipper'; M.music('chase'); M.help(T.chaseHelp, 10); let li = 0, told = false; const boxes = []; M.stepEnd(() => boxes.forEach(b => b.kill())); if (M.law && BY.law) BY.law.allow && BY.law.allow('noise', true); M.stepEnd(() => BY.law && BY.law.allow && BY.law.allow('noise', false));
        steps(M, th, FEET.thief, .3); await M.chase(th, WAY, { text: T.chase, tired: N.tired, fast: N.fast, slow: N.slow, hint: T.chaseHelp, lose: { dist: 36, sec: 10, why: T.lost }, onWay: i => { if (i && i % 2 === 0) { const s = T.run[li++ % T.run.length]; if (th.say) th.say(s, { quiet: U.dist(th, BY.player.body) > 14 }); else U.hud('sub', th.name, s, 3); } if (N.boxesAt.includes(i % WAY.length)) { if (!told && U.dist(th, BY.player.body) < 14) { told = true; M.help(T.boxes, 4); } spill(M, th, boxes); } } });
        M.sfx('body_fall', th); if (!th.down && th.fall && BY.nav) th.fall({ dx: Math.sin(th.yaw), dz: -Math.cos(th.yaw), sec: 2.2 }); BY.cam.shake(.35, .35); M.music(null); await M.wait(1.1); if (th.down) await M.until(() => !th.down, 4);
        const b = BY.player.body; await M.scene(async S => { M.A.cast.thief = th; th.face(M.A.double || BY.player); if (th.play) th.play('idle2', { loop: true }); for (const l of T.caught) await S.say(...l); }, { at: BY.places.stand({ x: b.x, y: b.y, z: b.z }), end: () => { delete M.A.cast.thief; } }); if (th.flee) th.flee(BY.player, 9); d.pos = [b.x, b.y, b.z];
      }
    }, {
      name: '搬回家', async run(M, d) {
        const c = M.carry('parcel', { label: T.parcelL, slow: .3, make: () => ST.mesh.carton(.46, .34, .36), onDrop: k => { if (k !== 'put') d.bash = (d.bash || 0) + 1; } }); M.help(T.homeHelp, 7); const akai = M.actor('akai', 'room:217');
        await M.go('room:217', { text: T.home, r: 1.7 }); await M.until(() => c.state === 'held' || U.near(c, 2.4)); const p = { x: BY.player.body.x, y: BY.player.body.y, z: BY.player.body.z }; c.put(); let box = null;
        await M.scene(async S => { const D = M.A.double; box = ST.prop(M, ST.mesh.carton(.46, .34, .36), BY.places.stand({ x: (akai.x + p.x) / 2, y: p.y, z: (akai.z + p.z) / 2 + .3 })); akai.face(D || BY.player); S.sfx('box_put', box.position); for (const l of T.unbox.slice(0, 5)) await S.say(...l); if (d.bash) for (const l of T.bashed) await S.say(...l); for (const l of T.unbox.slice(5)) await S.say(...l); }, { end: () => { if (box) box.kill(); } });
        if (BY.items) { M.item('weili', 2); } G.flag('noodles', 30);
      }
    }]
  });

  /* little words that jump up at the feet, left and right different */
  function steps(M, n, w, vol) { let s = 0, k = 0; const last = { x: n.x, z: n.z }; return M.tick(() => { const d = Math.hypot(n.x - last.x, n.z - last.z); last.x = n.x; last.z = n.z; s += d; if (s < N.stepGap * (n.speed > 2.4 ? 1.7 : 1)) return; s = 0; k ^= 1; const b = BY.player.body, l = Math.hypot(n.x - b.x, n.z - b.z); if (l > 9 || Math.abs(n.y - b.y) > 1.6) return; M.sfx(k ? 'slipper_land' : w[1] === '嘶…' ? 'tape_rip' : 'slipper_land', { x: n.x, y: n.y - .9, z: n.z }, { vol: (vol || .7) * (k ? 1 : .55), rate: k ? 1 : 1.25 }); word(w[k ? 0 : 1], n, l); }); }
  BY.missions.ui.style('.pia{position:absolute;font-weight:900;color:#fff;text-shadow:0 0 .4vh #000,0 0 1vh #1d4f96;pointer-events:none;animation:pia .6s ease-out forwards;white-space:nowrap}@keyframes pia{from{opacity:0;transform:translate(-50%,0) scale(.5) rotate(-8deg)}20%{opacity:1;transform:translate(-50%,-1vh) scale(1.1)}to{opacity:0;transform:translate(-50%,-4vh) rotate(4deg)}}'); const _v = window.THREE ? new THREE.Vector3() : null;
  function word(t, n, l) { if (!BY.gfx.camera || !_v) return; _v.set(n.x, n.y + .12, n.z).project(BY.gfx.camera); if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.1) return; const e = BY.missions.ui.el(t, 'pia'); e.style.left = (_v.x * .5 + .5) * 100 + '%'; e.style.top = (.5 - _v.y * .5) * 100 + '%'; e.style.fontSize = Math.max(1.6, Math.min(4.6, 11 / Math.max(1, l))) + 'vh'; setTimeout(() => e.remove(), 620); }

  async function lineup(M, d) {
    M.help(T.lineHelp, 16); const p = U.place('corW3'), seeds = [331, 442, 553, 664, 8401], kinds = ['a', 'b', 'c', 'd'], pl = [], run = []; const z0 = p.z - 6.5, mk = (i, k) => { const q = BY.places.stand({ x: p.x + (i % 2 ? .3 : -.2), y: p.y, z: z0 + i * 3.1 }), th = k === 'thief', n = M.spawn(th ? { id: 'story_thief', who: 'g1', at: q } : { id: 'story_susp' + i, name: '同學', seed: seeds[i % 4], at: q }); pl.push({ n, k, q }); steps(M, n, FEET[k]); return n; };
    const order = [...kinds]; order.splice(Math.floor(Math.random() * 4) + 1, 0, 'thief'); order.forEach((k, i) => mk(i, k)); M.o.thief = pl.find(e => e.k === 'thief').n; let state = '', hit = null;
    for (const e of pl) { let dir = 1; const walk = () => { if (state || e.n.removed) return; const g = { x: e.q.x, y: e.q.y, z: e.q.z + dir * 1.9 }; dir = -dir; Promise.resolve(e.n.goto(g, { r: .4, timeout: 9, face: false })).then(() => { if (!state) G.after(.4 + Math.random() * .9, walk); }); }; G.after(Math.random() * 1.2, walk); e.n.onUse = { label: T.accuse, use: () => { if (!hit && !state) hit = e; } }; run.push(e); }
    const b = M.blip(null, 'corW3', { color: 'yellow', route: true }); M.objective(T.line); M.want({ kind: 'talk', npc: M.o.thief, use: () => { hit = pl.find(e => e.k === 'thief'); }, hint: T.lineHelp });
    while (!state) {
      await M.until(() => hit || (U.near('corW3', 7) && b.remove(), false)); const e = hit; if (e.n.stop) e.n.stop(); e.n.face(BY.player); if (e.k === 'thief') { state = 'found'; M.A.cast.thief = e.n; await M.talk(T.found, { near: e.n }); delete M.A.cast.thief; break; }
      hit = null; d.wrong++; const l = T.wrong[(d.wrong - 1) % T.wrong.length]; e.n.onUse = null; await M.say(e.n, U.pick(l)); M.note(T.title, T.wrongN(d.wrong), 'warn', 4); M.A.want = { kind: 'talk', npc: M.o.thief, use: () => { hit = pl.find(q => q.k === 'thief'); } }; if (d.wrong >= N.wrongMax) { state = 'alarm'; await M.say(M.o.thief, T.alarm, { mood: 'scared' }); }
    }
    M.A.want = null; for (const e of pl) { e.n.onUse = null; if (e.n !== M.o.thief) { if (e.n.look) e.n.look(M.o.thief); } }
  }

  /* he pushes cartons over: they lie across the corridor for a while */
  function spill(M, n, list) { const s = Math.sin(n.yaw), c = -Math.cos(n.yaw); for (let i = 0; i < 3; i++) { const x = n.x - s * .7 + c * (i - 1) * .55, z = n.z - c * .7 - s * (i - 1) * .55, g = BY.phys.groundAt(x, z, n.y + .6, .1); if (!g || Math.abs(g.y - n.y) > .4) continue; const h = .24 + (i % 2) * .12, o = ST.mesh.carton(.4, h, .32); ST.addObj(o, x, g.y, z, i * 1.3); const k = BY.phys.addDyn({ k: 'box', x, y: g.y + h / 2, z, hx: .2, hy: h / 2, hz: .16, ry: i * 1.3, tag: 'carton', surf: 'carton' }); o.kill = () => { if (o.dead) return; o.dead = true; ST.delObj(o); BY.phys.removeDyn(k); }; list.push(o); G.after(16, o.kill); } M.sfx('box_put', n); if (BY.gfx.particles) BY.gfx.particles.burst('dust', [n.x, n.y + .2, n.z], [0, 1, 0], 10); }
})();
