/* 碧苑 — the four drink machines and the bread machine. (owner: uses)
   The player looks at the real front: camera glides in, mouse (or W A S D) picks a product, coins, motor, thunk, flap. Products, prices, sold-out lamps and positions are those of the video (f_048-f_057).
   BY.vending.list() -> [{id, brand, name, it}]     .find('coke') -> [{id, slot, price, stock}]     .machine(id|brand) -> state
     .rig(id|brand, 'stuck'|'double'|'ok')           what the next purchase does (missions)     .kick(it) -> true when something fell out     .claims() -> [{id, item, paid}] money the counter owes     .settle(id)
   events: 'vending' ({id, brand, slot, item, price, result:'ok'|'double'|'stuck'|'soldout'|'short'})   'vending_kick' ({id, brand, free}) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, R = BY.rt, U = BY.uses, L = BY.player, T = window.THREE; if (!U) return;
  /* positions in millimetres: x from the left edge, y down from the top edge of the measured front (W x H) ; slot = [number, x, y, product, price, sold-out-in-the-video, x of button/lamp] */
  const row = (n0, xs, y, h, list, lx) => list.trim().split(/\s+/).map((q, i) => { const [p, c, s] = q.split(':'); return { n: n0 + i, x: xs[i], y, w: Math.min(66, 60), h, item: p, price: +c, dead: s === 'x', lx: lx(i) }; }), step = (a, d) => i => a + d * i, of = l => i => l[i];
  const KEYS = '123456789C0E', pad = (xs, ys) => KEYS.split('').map((k, i) => ({ k, x: xs[i % 3], y: ys[i / 3 | 0] }));
  const VM = {
    uni: { name: '統一販賣機', W: 1079, H: 1814, pad: pad([893, 921, 948], [567, 588, 610, 631]), lcd: [920, 516, 98, 36, '#3fb4c4', '#0c3a48'], coin: [964, 819], ret: [880, 817], flap: [325, 1405, 810, 1578], view: [565, 500, 950, 790], out: .011, deep: -.03, lampOut: -.0328, slots: [].concat(
      row(1, [197, 266, 343, 407, 473, 543, 611, 679, 748, 822, 884, 955], 299, 204, 'ph9:25 h2o:10 veg:25 cha_green:20 maicui:25 cha_black:20 mai_milk_b:28:x mai_black_b:25 pepsi:30 cha_oolong:20 pocari:29 herb:25', step(186.4, 69.9)).map(s => (s.ly = 408, s)),
      row(13, [203, 275, 345], 535, 138, 'mai_milk:10:x mai_milk:10:x mai_black:10:x', of([186, 258, 330])).map(s => (s.ly = 616, s)), row(16, [627, 696, 765], 536, 138, 'mai_black:10:x kaihsi:10 apple:15', of([626, 698, 770])).map(s => (s.ly = 616, s)),
      row(19, [203, 271, 341], 733, 134, 'mai_green:10 honeybean:12 coffee_sq:15', of([186, 258, 330])).map(s => (s.ly = 823, s)), row(22, [635, 697, 765], 737, 122, 'salt_sarsi:20 mansi:25 vita_grape:20', of([626, 698, 770])).map(s => (s.ly = 823, s))) },
    heysong: { name: '黑松販賣機', W: 1027, H: 1843, pad: pad([834, 862, 889], [568, 590, 611, 633]), lcd: [862, 517, 98, 36, '#5f9f84', '#0b2a20'], coin: [907, 818], ret: [825, 818], flap: [265, 1416, 758, 1584], view: [530, 500, 950, 790], out: .011, deep: -.03, lampOut: -.0328, slots: [].concat(
      row(1, [131, 200, 271, 343, 413, 481, 550, 619, 683], 292, 218, 'tianlin:10 tianlin:10 teaflower:25 fin:27 chaxunwei:25:x lipton_eng:28:x sarsi:27:x lipton_green:28:x sparkling:20', step(126.8, 71.5)).map(s => (s.ly = 405, s)), row(10, [754, 822, 889], 338, 126, 'cc_lemon:20 calpis:20:x wien_extra:25', step(770.3, 71.5)).map(s => (s.ly = 405, s)),
      row(13, [147, 213, 277], 548, 120, 'milk_peanut:25:x milk_peanut:25:x cc_apple:20', of([136, 207.5, 279])).map(s => (s.ly = 613, s)), row(16, [560, 629, 699], 542, 128, 'lipton_choco:10:x lipton_choco:10:x lipton_milk:10:x', of([571, 643, 715])).map(s => (s.ly = 613, s)),
      row(19, [133, 202, 271], 742, 126, 'lipton_berry:10:x fin_b:10 applec:10', of([133, 204.5, 276])).map(s => (s.ly = 821, s)), row(22, [560, 629, 699], 742, 126, 'peachc:10 grapec:10:x barley:10:x', of([571, 643, 715])).map(s => (s.ly = 821, s))) },
    white: { name: '泰山販賣機（白）', W: 1136, H: 1830, lcd: [792, 906, 104, 40, '#0b0f0c', '#39e85a'], coin: [980, 895], ret: [905, 920], flap: [101, 1376, 884, 1559], view: [560, 500, 980, 800], out: .006, deep: -.03, lampOut: -.0328, button: true, slots: [].concat(
      row(1, [180, 250, 320, 388, 455, 523, 598, 662, 733, 802, 865, 935], 200, 212, 'twist:10 twist:10 ice_peach:25 ice_lychee:25 herb_can:20 fourseason:20 oi_ocha:30 honey_oolong:25 twist:10 ice_black:25 ice_green:25 tiger:35', step(167, 70.9)).map(s => (s.ly = 342, s)),
      row(13, [180, 248, 320, 387, 456, 523, 594, 662, 730, 796, 867, 935], 520, 122, 'wien:25 wien:25 lipton_milk:10 lipton_milk:10 ice_milk:10 ice_milk:10 crush_noodle:20 crush_noodle:20 energy:25 energy:25 cola_snack:20 cola_snack:20', step(167, 70.9)).map(s => (s.ly = 621, s)),
      row(25, [180, 248, 316, 384, 454, 522, 594, 664, 731, 798, 866, 937], 709, 126, 'coke:25 sarsi_salt:15 brown:15 eight:30 vita_grape:20 original:15 pepsi_can:20 brown:15 jianlao:20 soda_red:20 choco_milk:20 soymilk:15', step(167, 70.9)).map(s => (s.ly = 815, s))) },
    pink: { name: '泰山販賣機（粉紅）', W: 954, H: 1849, lcd: [800, 836, 118, 40, '#2a2c22', '#c8e03a'], coin: [835, 765], ret: [750, 765], flap: [225, 1449, 728, 1632], view: [490, 520, 880, 860], out: .006, deep: -.03, lampOut: -.0328, button: true, slots: [].concat(
      row(1, [140, 215, 295, 365, 445, 520, 597, 672, 752, 830], 285, 216, 'twist:10 ice_black:25 tiger:35 sport:30 ice_orange:25 ice_lychee:25 lipton_milk:10 lychee:20 applec:10 ice_orange_b:10', step(113, 80.8)).map(s => (s.ly = 434, s)),
      row(11, [139, 214, 290, 367, 445, 519, 596], 565, 122, 'coffee36:25 choco_milk:20 fin_b:10 vita_grape:20 suxian:10 wild:20 coconut:15', step(113, 80.8)).map(s => (s.ly = 676, s)),
      row(18, [135, 238, 312, 380, 460, 528, 592], 797, 116, 'wintermelon:15 aq_noodle:35 aq_noodle:35 manhan:35 yidu:25 yidu:25 weili:25', step(113, 80.8)).map(s => (s.ly = 917, s))) },
    bread: { name: '麵包點心販賣機', W: 900, H: 1800, grid: true, lcd: null, coin: [780, 900], ret: [780, 960], flap: [180, 1380, 720, 1560], view: [450, 700, 900, 1150], out: .01, deep: .005, lampOut: .005, slots: 'bread_luosong:35 bread_scallion:32 bread_custard:28 bread_redbean:25 bread_floss:32 sci_noodle:10 shrimp_chips:20 choco_bar:15'.split(' ').map((q, i) => { const [p, c] = q.split(':'); return { n: i + 1, x: 0, y: 0, w: 0, h: 0, item: p, price: +c }; }) }
  };
  const brandOf = it => { if (it._brand) return it._brand; const s = [it.brand, it.machine, it.prop, it.kind, it.sub, it.id, it.label].join(' ').toLowerCase(); return it._brand = /pink|粉/.test(s) ? 'pink' : /hey|黑松|green/.test(s) ? 'heysong' : /white|白/.test(s) ? 'white' : /bread|麵包|snack|點心|toast/.test(s) ? 'bread' : /uni|統一|blue|藍/.test(s) ? 'uni' : null; };
  const V = BY.vending = { VM, S: {}, next: {} };
  /* machines without a readable brand: order along the wall, as in the video from left to right */
  const assign = () => { const l = R.usesOf('vending'), used = {}; for (const it of l) { const b = brandOf(it); if (b) used[b] = 1; } const free = ['pink', 'heysong', 'white', 'uni', 'bread'].filter(b => !used[b]); l.filter(it => !it._brand).sort((a, b) => a.x - b.x).forEach((it, i) => { it._brand = free[i] || 'uni'; }); };
  const fill = (b, day) => { const r = BY.rng(day * 131 + b.length * 17 + b.charCodeAt(0)); return VM[b].slots.map(s => s.dead ? 0 : r() < .07 ? 0 : 3 + r.int(6)); };
  const st = it => { const b = brandOf(it) || 'uni'; return V.S[it.id] || (V.S[it.id] = { brand: b, stock: fill(b, G.day), stuck: null, broken: 0, kicks: 0, last: 0, bought: 0, flap: null }); };
  V.list = () => { assign(); return R.usesOf('vending').map(it => ({ id: it.id, brand: brandOf(it), name: VM[brandOf(it) || 'uni'].name, it })); };
  const byKey = k => V.list().find(m => m.id === k || m.brand === k); V.machine = k => { const m = byKey(k); return m ? st(m.it) : null; }; V.rig = (k, what) => { const m = byKey(k); if (m) V.next[m.id] = what === 'ok' ? 'ok' : what; return !!m; };
  V.find = item => { const o = []; for (const m of V.list()) VM[m.brand].slots.forEach((s, i) => { if (s.item === item) o.push({ id: m.id, brand: m.brand, name: m.name, slot: s.n, price: s.price, stock: st(m.it).stock[i] }); }); return o; };
  V.claims = () => Object.keys(V.S).filter(k => V.S[k].stuck).map(k => ({ id: k, item: V.S[k].stuck.item, paid: V.S[k].stuck.paid })); V.settle = id => { if (V.S[id]) V.S[id].stuck = null; }; BY.on('money', (m, n, why) => { if (n > 0 && /販賣機退款/.test(why || '')) for (const c of V.claims()) V.settle(c.id); });
  const out = it => st(it).broken > U.hours();

  /* ---- kicking, also from outside the close-up (fists, broom: event 'machine_hit' of combat.js) ---- */
  V.kick = function (it, quiet) {
    const s = st(it), at = { x: it.x, y: it.y, z: it.z }; s.kicks++; s.last = G.t; let free = null; U.snd('vend_kick', at); G.stat('kicks', 1);
    if (!quiet) U.crime('kick', at, 1);
    if (s.stuck) { s.stuck.tries++; if (Math.random() < .42 + s.stuck.tries * .16 || s.stuck.tries >= 4) { free = s.stuck.item; s.stuck = null; } else U.snd('vend_stuck', at, { vol: .7 }); }
    else if (Math.random() < .035 && !out(it)) { const l = VM[s.brand].slots.map((q, i) => i).filter(i => s.stock[i] > 0); if (l.length) { const i = U.pick(l); s.stock[i]--; free = VM[s.brand].slots[i].item; } }
    if (s.kicks > 9 && !out(it) && !s.stuck) { s.kicks = 0; s.broken = U.hours() + 2; U.snd('vend_empty', at); if (BY.gfx.particles) BY.gfx.particles.burst('spark', [at.x, at.y + .3, at.z], [Math.sin(it.ry || 0), .3, Math.cos(it.ry || 0)], 18); U.toast('機器被你踹到罷工了。'); }
    if (free) { G.stat('freecans', 1); U.comment(Math.random() < .5 ? 'jackpot' : 'kick', { force: true, r: 6 }); } else U.comment('kick', { r: 5 }); BY.emit('vending_kick', { id: it.id, brand: s.brand, free }); return free;
  };
  const roll = (it, item) => { /* a thing that fell out while nobody has the close-up open */ const f = U.front(it), m = VM[st(it).brand], a = m.flap, p = U.at(f, ((a[0] + a[2]) / 2 / m.W - .5) * f.w, .12, .32), g = BY.phys.groundAt(p.x, p.z, p.y + .3, .05), k = kind(item); U.snd(k, p); const o = BY.items.mesh(item); o.rotation.z = 1.5; R.pickup({ id: 'vend' + Math.floor(Math.random() * 1e9), item, x: p.x, y: (g ? g.y : p.y) + .035, z: p.z, ry: Math.random() * 6, label: BY.items.D[item].label, obj: o, take: () => BY.items.add(item, 1) > 0 }); };
  const kind = item => { const d = BY.items.D[item], f = d && d.spec ? d.spec.f : 'bag'; return f === 'pet' ? 'vend_bottle' : f === 'brik' || f === 'bowl' || !d.spec ? 'vend_carton' : 'vend_can'; };
  BY.on('machine_hit', (it, info) => { if (!it || it.type !== 'vending' || U.act) return; if (info && info.power !== undefined && info.power < .2) return; const s = st(it); if (G.t - s.last < .25) return; const f = V.kick(it, true); if (f) { roll(it, f); U.toast('掉出來了！'); } });
  BY.on('short_circuit', it => { if (!it || it.type !== 'vending') return; const s = st(it); s.broken = U.hours() + 1; U.snd('vend_empty', it); if (Math.random() < .3) { const i = U.pick(VM[s.brand].slots.map((q, k) => k).filter(k => s.stock[k] > 0)); if (i !== undefined) { s.stock[i]--; roll(it, VM[s.brand].slots[i].item); } } });

  /* ================= the close-up ================= */
  U.css(`
.bv-card{right:5.5%;top:50%;transform:translateY(-50%);width:17.5em;padding:1.1em 1.2em 1em}
.bv-ic{height:10em;display:flex;align-items:center;justify-content:center;margin:0 0 .2em}.bv-ic img{height:100%;filter:drop-shadow(0 .5em .7em rgba(0,0,0,.5))}
.bv-n{font-size:1.25em;font-weight:800;line-height:1.25}.bv-d{font-size:.8em;color:#b8c4ce;min-height:2.9em;margin:.25em 0 .4em}.bv-r{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid rgba(255,255,255,.14);padding-top:.45em}
.bv-p{font:800 1.9em Bahnschrift,"Segoe UI",sans-serif;color:#f8c91a}.bv-p.no{color:#ff5a52}.bv-m{font-size:.85em;color:#a9cde3}.bv-s{font-size:.85em;margin-top:.35em;min-height:1.45em;font-weight:700}.bv-s.bad{color:#ff7a70}.bv-s.ok{color:#8be08a}
.bv-grid{left:7%;top:50%;transform:translateY(-50%);display:grid;grid-template-columns:repeat(4,7.2em);gap:.6em;background:rgba(14,20,27,.9)}.bv-grid h2{grid-column:1/-1}
.bv-cell{pointer-events:auto;cursor:pointer;background:rgba(255,255,255,.08);border-radius:.4em;text-align:center;padding:.5em .3em .4em;font-size:.86em;line-height:1.25}.bv-cell img{display:block;margin:0 auto .1em;width:5em;height:5em}.bv-cell b{display:block;color:#f8c91a;font:800 1.15em Bahnschrift,sans-serif}.bv-cell.on{background:#f8c91a;color:#0e141b}.bv-cell.on b{color:#0e141b}.bv-cell.out{opacity:.45}`);
  const COINS = [50, 10, 5, 1], change = n => { const o = []; for (const c of COINS) while (n >= c) { o.push(c); n -= c; } return o; };
  const open = function (it) {
    assign(); const s = st(it), D = VM[s.brand], I = BY.items; if (!I) return; const f = U.front(it), sx = f.w / D.W, sy = f.h / D.H, px = x => (x / D.W - .5) * f.w, py = y => f.h - y * sy; let sel = -1, busy = false, digits = '', credit = 0, msg = null, last = null, job = null, over = null, lcd = null, fr = null, lamps = [], can = null, down = false;
    const slotUV = q => ({ u: px(q.x), v: py(q.y), w: q.w * sx, h: q.h * sy }), prod = D.view, main = U.view(f, { u: px(prod[0]), v: py(prod[1]), w: prod[2] * sx, h: prod[3] * sy }, { fov: 40, shift: D.grid ? 0 : .13, tilt: 2 }), fl = D.flap, low = U.view(f, { u: px((fl[0] + fl[2]) / 2), v: py((fl[1] + fl[3]) / 2) + .1, w: .8, h: .62 }, { fov: 40, shift: .1, tilt: 24 });
    const m = U.mode({ name: 'vending', cam: Object.assign({ dur: .6 }, main), cursor: 'pointer', hints: null, onEnd, key, code, move, down: click, update });
    if (!m) return; m.it = it; m.slots = D.slots; m.state = s; const hints = () => U.hints(s.stuck ? [['attack', '踹一腳'], ['reload', '按退幣'], ['ui_back', '算了']] : last ? [['ui_ok', '再買'], ['reload', '馬上' + (I.D[last].kind === 'drink' ? '喝' : '吃')], ['ui_back', '離開']] : [[['ui_left', 'ui_right'], '選'], ['ui_ok', '投幣購買']].concat(D.pad ? [['0–9', '輸入號碼']] : [], [['ui_back', '離開']]));
    const card = U.panel('<div class="bv-ic"></div><div class="bv-n"></div><div class="bv-d"></div><div class="bv-r"><span class="bv-p"></span><span class="bv-m"></span></div><div class="bv-s"></div>', 'bu-card bv-card bu-in'), $ = c => card.querySelector(c); let grid = null;
    if (D.grid) { grid = U.panel('<h2>' + D.name + '<small>現烤是不可能的，但很好吃</small></h2>', 'bu-card bv-grid bu-in'); D.slots.forEach((q, i) => { const c = U.el('div', 'bv-cell', '<img src="' + I.D[q.item].icon + '">' + I.D[q.item].label + '<b>' + q.price + '</b>', grid); c.onmouseenter = () => pick(i); c.onclick = () => { pick(i); buy(); }; }); }
    if (D.lcd) { const q = D.lcd; lcd = U.screen(q[2] * sx, q[3] * sy, 256, 94); U.put(lcd.mesh, f, px(q[0]), py(q[1]), D.out + .0015); U.scene(lcd.mesh); }
    fr = U.frame(.07, .2); fr.visible = false; U.scene(fr); D.slots.forEach((q, i) => { if (!D.grid && !q.dead && s.stock[i] < 1) lamp(i); });
    function lamp(i) { const q = D.slots[i], g = U.glow(.026, .015, 0xff2a34, 1, U.softMap()), h = U.glow(.010, .0045, 0xff5a5a, 1); U.put(g, f, px(q.lx), py(q.ly), D.lampOut); U.put(h, f, px(q.lx), py(q.ly), D.lampOut + .0008); U.scene(g); U.scene(h); lamps.push(g, h); }
    function show(t, sub, blink) { if (!lcd) return; const g = lcd.g, q = D.lcd; g.fillStyle = q[4]; g.fillRect(0, 0, 256, 94); g.fillStyle = q[5]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + (sub ? 42 : 48) + 'px "Microsoft JhengHei",sans-serif'; g.fillText(t, 128, sub ? 34 : 48, 240); if (sub) { g.font = '700 28px Bahnschrift,"Microsoft JhengHei",sans-serif'; g.fillText(sub, 128, 73, 240); } lcd.up(); void blink; }
    function idle() { if (s.stuck) show('ERR 07', '卡料'); else if (out(it)) show('故障中', '請洽管理室'); else show(digits ? digits + '_' : '販賣中', credit ? 'NT$ ' + credit : digits ? '輸入號碼' : ''); }
    function status(t, c) { const e = $('.bv-s'); e.textContent = t || ''; e.className = 'bv-s ' + (c || ''); msg = t; }
    function paint() {
      const q = D.slots[sel]; if (!q) { $('.bv-n').textContent = D.name; $('.bv-d').textContent = s.stuck ? '「' + I.D[s.stuck.item].label + '」卡在裡面，看得到拿不到。' : '用滑鼠點飲料，或用方向鍵選。'; $('.bv-p').textContent = ''; $('.bv-m').textContent = '錢包 NT$ ' + G.money; return; }
      const d = I.D[q.item], n = s.stock[sel]; $('.bv-ic').innerHTML = '<img src="' + I.icon(q.item, 256).toDataURL() + '">'; $('.bv-n').textContent = d.label; $('.bv-d').textContent = d.desc; const p = $('.bv-p'); p.textContent = 'NT$ ' + q.price; p.classList.toggle('no', G.money < q.price); $('.bv-m').textContent = '錢包 NT$ ' + G.money; if (!busy) status(s.stuck ? '機器卡住了' : n < 1 ? '售完' : G.money < q.price ? '錢不夠' : I.count(q.item) ? '身上有 ' + I.count(q.item) + ' 個' : '', n < 1 || G.money < q.price || s.stuck ? 'bad' : 'ok');
      if (grid) grid.querySelectorAll('.bv-cell').forEach((c, i) => { c.classList.toggle('on', i === sel); c.classList.toggle('out', s.stock[i] < 1); }); else { const r = slotUV(q); U.put(fr, f, r.u, r.v, D.deep); fr.scale.set(r.w * 1.35, r.h * 1.16, 1); fr.visible = true; }
    }
    function pick(i) { if (busy || i === sel || !D.slots[i]) return; sel = i; if (last) { last = null; hints(); } U.ui('tick'); paint(); }
    function move(x, y) { if (busy || D.grid) return; const h = U.hit(f, x, y, D.deep); if (!h) return; const i = at(h); if (i >= 0) pick(i); over = h; }
    function at(h) { let b = -1, bd = 1e9; D.slots.forEach((q, i) => { const r = slotUV(q), du = Math.abs(h.u - r.u), dv = Math.abs(h.v - r.v); if (du < r.w * .62 && dv < r.h * .62) { const d = du * 2 + dv; if (d < bd) { bd = d; b = i; } } const bu = Math.abs(h.u - px(q.lx)), bv = Math.abs(h.v - py(q.ly)); if (bu < 34 * sx && bv < 22 * sy) { const d = bu; if (d < bd) { bd = d; b = i; } } }); return b; }
    function click(x, y, b) {
      if (s.stuck && !busy) { if (b === 0) kick(); return; } if (busy) return; if (s.flap) { takeFlap(); return; } if (D.grid) return; const h = U.hit(f, x, y); if (!h) return; const near = (p, r) => Math.hypot(h.u - px(p[0]), h.v - py(p[1])) < (r || .025);
      if (near(D.ret, .03)) { U.snd('coin_return', it); status('沒有零錢可以退。'); return; } if (near(D.coin, .03)) { if (sel >= 0) buy(); else status('先選一個。'); return; }
      if (D.pad) for (const k of D.pad) if (Math.abs(h.u - px(k.x)) < .013 && Math.abs(h.v - py(k.y)) < .011) { digit(k.k); return; } const h2 = U.hit(f, x, y, D.deep), i = h2 ? at(h2) : -1; if (i >= 0) { pick(i); buy(); }
    }
    function digit(k) { if (busy) return; U.snd('keypad', it, { vol: .7 }); if (k === 'C') digits = ''; else if (k === 'E') { enter(); return; } else { digits = (digits + k).slice(-2); const n = +digits, i = D.slots.findIndex(q => q.n === n); if (i >= 0) pick(i); if (digits.length === 2) { enter(); return; } } idle(); }
    function enter() { const n = +digits; digits = ''; const i = D.slots.findIndex(q => q.n === n); if (i < 0) { show('無此商品'); U.snd('card_fail', it, { vol: .5 }); G.after(.9, () => { if (!m.ended && !busy) idle(); }); return; } pick(i); buy(); }
    function code(c) { const q = /^(Digit|Numpad)(\d)$/.exec(c); if (q && D.pad) { digit(q[2]); return true; } if (q && !D.pad) { const i = +q[2] - 1; if (D.slots[i]) pick(i); return true; } if (c === 'NumpadEnter' && digits) { enter(); return true; } return false; }
    function key(a) {
      if (a === 'ui_back') { if (busy && !can) return; if (can) { take(); return; } m.end('back'); return; } if (busy) { if (can && (a === 'ui_ok' || a === 'attack')) take(); return; }
      if (s.stuck) { if (a === 'ui_ok' || a === 'jump' || a === 'attack') kick(); else if (a === 'reload') { U.snd('coin_return', it); status('退幣鈕按到發燙，沒反應。', 'bad'); } return; }
      if (a === 'reload' && last) { const n = last; m.end('drink'); I.use(n); return; } if (a === 'ui_ok') { if (sel < 0 && !s.flap) pick(0); else buy(); return; }
      if (sel < 0) { pick(0); return; } const q = D.slots[sel]; if (D.grid) { const n = D.slots.length, k = { ui_left: -1, ui_right: 1, ui_up: -4, ui_down: 4 }[a]; if (k && D.slots[sel + k]) pick(sel + k); void n; return; }
      const dx = a === 'ui_right' ? 1 : a === 'ui_left' ? -1 : 0, dy = a === 'ui_down' ? 1 : a === 'ui_up' ? -1 : 0; if (!dx && !dy) return; let b = -1, bd = 1e9; D.slots.forEach((r, i) => { if (i === sel) return; const u = r.x - q.x, v = r.y - q.y; if (dx ? u * dx <= 5 || Math.abs(v) > 60 : v * dy <= 60) return; const d = dx ? Math.abs(u) + Math.abs(v) * 2 : Math.abs(v) + Math.abs(u) * 2; if (d < bd) { bd = d; b = i; } }); if (b >= 0) pick(b);
    }
    function kick() { if (busy) return; busy = true; U.anim('kick'); const run = G.run(async S => { S.onEnd(() => { busy = false; }); await S.wait(.12); BY.cam.shake(.55, .3); BY.cam.kick(-2.5, U.rnd(-2, 2)); const g = V.kick(it); if (BY.gfx.particles) { const p = U.at(f, 0, .35, .05); BY.gfx.particles.burst('dust', [p.x, p.y, p.z], [f.nx, .4, f.nz], 8); } if (g) { await S.wait(.25); await drop(S, g, Math.random() < .12); idle(); hints(); } else { show('ERR 07', '別踢了'); if (s.stuck) status(U.pick(['動了一下！再一次。', '差一點點……', '它在晃，它在晃！', '裡面叩了一聲。'])); else { paint(); idle(); hints(); } await S.wait(.3); } }, { name: 'kick' }); job = run; }
    /* thunk: camera looks down, the thing falls behind the flap, the hand takes it */
    async function drop(S, item, twice) {
      s.flap = item; s.flapN = twice ? 2 : 1; /* whoever is interrupted finds it in the flap later */ U.glide(low, .42); await S.wait(.16); const c = I.mesh(item), k = kind(item), a = D.flap, u = px((a[0] + a[2]) / 2), v0 = py(a[1]) - .01, v1 = py(a[3]) + .045; c.rotation.order = 'YXZ'; U.put(c, f, u, v0, .02); c.rotation.set(0, f.ry, 1.5708); U.scene(c); can = c; down = true; let vy = -.6, y = v0, b = 0; const x0 = c.position.y - v0;
      await S.until(() => { const dt = G.dt || .016; vy -= 9 * dt; y += vy * dt; if (y < v1) { y = v1; if (!b) { U.snd(k, it); BY.cam.shake(.32, .2); if (twice) U.snd(k, it, { delay: .35 }); } vy = -vy * .32; b++; } c.position.y = x0 + y; c.rotation.x += dt * (b ? 1.5 : 6) * (b < 3 ? 1 : 0); return b > 2 || m.ended; }, 1.4);
      if (m.ended) return; status(twice ? '掉了兩罐！！' : '掉下來了', 'ok'); U.hints([['ui_ok', '拿出來']]); let done = false; take = () => { done = true; }; await S.until(() => done || m.ended, 1.1); take = none; if (m.ended) return; U.snd('vend_flap', it); U.anim('reach'); const p0 = c.position.clone(), e = BY.cam.pos, p1 = { x: BY.lerp(p0.x, e.x, .72), y: BY.lerp(p0.y, e.y, .55), z: BY.lerp(p0.z, e.z, .72) }; await S.of(new Promise(ok => { G.tween(.3, q => { c.position.set(BY.lerp(p0.x, p1.x, q), BY.lerp(p0.y, p1.y, q), BY.lerp(p0.z, p1.z, q)); c.rotation.z = 1.5708 * (1 - q); if (q >= 1) ok(); }, 'in'); })); U.gone(c); can = null; down = false;
      if (!flapTo()) status('包包滿了，先放在取物口。', 'bad'); if (!m.ended) { U.glide(main, .4); await S.wait(.25); }
    }
    /* what lies in the flap goes into the bag */ function flapTo() { const w = s.flap, n = s.flapN || 1, got = I.add(w, n); if (!got) return 0; s.flapN = n - got; if (s.flapN < 1) { s.flap = null; s.flapN = 0; } last = w; return got; }
    function takeFlap() { const w = s.flap; if (!flapTo()) { status('包包滿了，先喝掉一瓶再說。', 'bad'); return; } U.snd('vend_flap', it); U.anim('pickup'); status('拿到了：' + I.D[w].label, 'ok'); hints(); }
    let take = none; function none() { }
    function buy() {
      if (busy) return; if (s.flap) { takeFlap(); return; } if (sel < 0) return; const q = D.slots[sel], n = s.stock[sel], ev = r => BY.emit('vending', { id: it.id, brand: s.brand, slot: q.n, item: q.item, price: q.price, result: r });
      if (s.stuck) { status('先處理卡住的那一罐。', 'bad'); return; } if (out(it)) { status('機器故障中，晚一點再來。', 'bad'); U.snd('vend_empty', it); idle(); return; }
      if (n < 1) { status('售完，紅燈亮著。', 'bad'); show('售完'); U.snd('vend_empty', it, { vol: .8 }); G.after(1, () => { if (!m.ended && !busy) idle(); }); ev('soldout'); return; }
      if (I.room(q.item) < 1) { status('「' + I.D[q.item].label + '」你已經拿太多了。', 'bad'); return; } if (G.money < q.price) { status('錢不夠，還差 NT$ ' + (q.price - G.money), 'bad'); show('金額不足'); U.snd('card_fail', it, { vol: .5 }); BY.emit('money_short', q.price - G.money); G.after(1, () => { if (!m.ended && !busy) idle(); }); ev('short'); return; }
      busy = true; last = null; U.hints(null); status('投幣中…'); job = G.run(async S => {
        S.onEnd(() => { busy = false; take = none; if (!m.ended) { paint(); hints(); idle(); } if (can) { U.gone(can); can = null; } }); const at = U.at(f, px(D.coin[0]), py(D.coin[1]), .02), cs = change(q.price); G.spend(q.price, D.name); U.anim('coin'); $('.bv-m').textContent = '錢包 NT$ ' + G.money; credit = 0;
        for (const c of cs) { credit += c; U.snd('coin_insert', at, { rate: c === 50 ? .85 : c === 10 ? 1 : c === 5 ? 1.12 : 1.25 }); show('NT$ ' + credit); await S.wait(cs.length > 6 ? .09 : .15); if (m.ended) break; } await S.wait(.12); U.snd('vend_button', it); credit = 0; show('謝謝惠顧', D.pad ? 'No.' + q.n : ''); fr.material.color.setHex(0x7dff8a); status('請稍候…'); await S.wait(.18); fr.material.color.setHex(0xffd23c); U.snd('vend_motor', it); await S.wait(.75); s.stock[sel]--; s.bought++; G.stat('vending', 1);
        const rig = V.next[it.id]; delete V.next[it.id]; const first = G.stat('vending') <= 2, luck = BY.read && BY.read.luck ? BY.read.luck() : 2, r = rig || (!first && !s.justStuck && Math.random() < (luck > 3 ? 1 / 40 : luck < 1 ? 1 / 7 : 1 / 12) ? 'stuck' : Math.random() < (luck > 3 ? 1 / 8 : 1 / 70) ? 'double' : 'ok'); s.justStuck = r === 'stuck';
        if (r === 'stuck') { s.stuck = { item: q.item, paid: q.price, tries: 0 }; U.snd('vend_stuck', it); show('ERR 07', '卡料'); status('卡住了！錢被吃掉了！', 'bad'); BY.cam.shake(.2, .2); ev('stuck'); G.stat('stuck', 1); if (!G.flags.tip_stuck) { G.flags.tip_stuck = 1; U.help('機器吃錢了！{key:attack} {b:踹一腳}試試看（很大聲），或到{b:櫃台}登記退費。', 9); } if (m.ended) return; await S.wait(.35); return; }
        ev(r === 'double' ? 'double' : 'ok'); if (m.ended) { roll(it, q.item); return; } await drop(S, q.item, r === 'double'); if (s.stock[sel] < 1 && !D.grid) lamp(sel); if (r === 'double') U.comment('jackpot', { force: true, r: 6 });
      }, { name: 'vending' });
    }
    function update() { if (s.stuck && !busy) { $('.bv-s').style.opacity = .6 + Math.sin(m.t * 6) * .4; } else $('.bv-s').style.opacity = 1; if (fr.visible) fr.material.opacity = .75 + Math.sin(m.t * 5) * .22; }
    function onEnd() { if (lcd) lcd.free(); U.gone(fr); for (const g of lamps) U.gone(g); if (can) { U.gone(can); can = null; } }
    m.buy = buy; m.pick = pick; m.kick = kick; Object.defineProperty(m, 'busy', { get: () => busy }); Object.defineProperty(m, 'sel', { get: () => sel }); if (s.stuck || s.flap) paint(); if (s.flap) status('取物口裡還有東西：按 ' + BY.input.keyName('ui_ok') + ' 拿走'); else { const i = D.slots.findIndex((q, k) => s.stock[k] > 0); sel = -1; pick(i < 0 ? 0 : i); } hints(); idle();
  };
  BY.use.on('vending', { label: it => { const s = V.S[it.id], n = VM[brandOf(it) || 'uni'].name; return s && s.flap ? n + '（取物口有東西）' : s && s.stuck ? n + '（卡住了）' : s && s.broken > U.hours() ? n + '（故障）' : '看' + n; }, use: open });

  G.system('use_vending', 55, {
    init() { assign(); }, reset() { V.S = {}; V.next = {}; for (const it of R.usesOf('vending')) if (it.brand) it._brand = null; assign(); },
    save: () => ({ S: V.S }), load(o) { V.S = o.S || {}; for (const k in V.S) if (!VM[V.S[k].brand] || !Array.isArray(V.S[k].stock)) delete V.S[k]; }
  });
  BY.on('day', d => { for (const k in V.S) { const s = V.S[k]; s.stock = fill(s.brand, d); s.kicks = 0; s.broken = 0; s.flap = null; s.flapN = 0; } });
})();
