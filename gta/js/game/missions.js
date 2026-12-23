/* 碧苑 — mission engine. (owner: missions; contract in docs/GAME.md section 5)
   Definition   BY.missions.def({ id, no, title, giver:'akai', start:'place'|{x,y,z}, after:[ids], when(), hours:[a,b], clock:22.1, reward, brief,
                                  call:{from,after,lines}, medals:{time:240, clean:{t,f(A)}, money:{t,f(A)}},
                                  stages:[{name, pos:'place', cp:false?, run: async M => {...}}, ...]   (every stage is a checkpoint; M.d = data that survives a retry)
                                  or run: async M => {...} with M.checkpoint(name) / M.past(name) })
   Control      .start(id[,{replay:true,force,stage}]) -> bool   .retry() .abort() .fail(reason) .active (id|null) .busy .done(id) .open(id) .progress() 0..100   .want (what the running step waits for; used by hints and tests)
   For menus    .list = [{id, no, kind:'story'|'side', title, giver, brief, reward, hours:[a,b]|null, state:'locked'|'open'|'active'|'done', done, best (seconds), n (times played), medals:[{key,text,won}]}]   .info(id)
                replay from the phone: BY.missions.start(id,{replay:true}) (no pay, medals can still be won, afterwards time and place are put back)      .starts = open start points [{id,p:{x,y,z},ok}]
   Events       'mission_start'(id) 'mission_checkpoint'(id,name) 'mission_fail'(id,why) 'mission_pass'(id,{first,pay,medals,t}) 'mission_end'(id,passed)   'scene'(on) a cut-scene begins/ends
   People       .cast[id] = {name, role, seed, team, ...}: 'akai' 'bear' 'an' 'aunt' 'jie' 'guan' 'zi' 'kay' 'lei' 'slip' 'g1' 'g2' 'g3' 'mom'.   A module that owns one of them for good (desk lady, captains ...) calls
                BY.missions.host(id, () => npc|null, npc => {give back}) ; then missions borrow that person instead of making a second one. Without it people with the same name are looked up in BY.npc.all
   Places       BY.places.get('counter') -> {x,y,z,ry} : every address of the stories goes through this table: marks and interactables of the level builders first, plan coordinates as fallback
   Script M     = BY.Script plus everything in section 6 below. M.d = plain data saved with every checkpoint, M.o = objects of this attempt. Whatever is made through M (people, blips, timers, doors, lamps, items, camera ...) is undone at the end of the mission. */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, RAD = Math.PI / 180;

  /* ================= 1. tables: numbers and texts ================= */
  const CFG = { markerR: .75, armR: 1.0, callAfter: 16, farTalk: 9, farWait: 22, hintAfter: 70, skipHold: .7, retryHp: 80, angry: 45, medalPay: 50, autosave: true, giverDist: 34, beatHits: 3, spotR: .85 };
  const TX = {
    failed: '任務失敗', passed: '任務完成', cp: '檢查點', cpText: '進度記住了。跌倒也不怕，頂多從這裡再丟臉一次。', retry: '從檢查點再來一次', restart: '從頭再來一次', leave: '算了，先去喝飲料',
    busted: '你被記點了', dead: '你昏倒了', aborted: '任務已放棄', stuck: '劇情打結了（這次真的不是你的錯）', stars: '先甩掉{b:中隊長}再來，不然會連累人家。', car: '先下車。{key:vehicle}', skip: BY.input.touch ? '長按跳過' : '長按 E 跳過', next: BY.input.touch ? '' : 'E 下一句',
    wait: h => `這件事要 ${h} 才能開始。`, waitGo: h => `滑手機滑到 ${h}`, waitNo: '晚點再來', waited: ['你看完三十七支貓咪影片，時間就到了。', '你只是閉上眼睛五分鐘。真的，只有五分鐘。', '你盯著天花板想了一下人生，天花板沒有回答。', '你幫手機充電，手機幫你殺時間。'],
    angry: ['打我還想找我幫忙？你先冷靜一下。', '好，很好，我記住你了。等一下再說。', '我的臉是臉，不是門鈴。'], beaten: n => `你把${n}打昏了，任務也跟著昏了`, hurt: ['欸！自己人！', '你幹嘛啦！我們一國的！', '再打我就不演了喔！'],
    far: n => `回到{b:${n}}旁邊`, farSay: ['欸，我還沒講完欸？', '人咧？跑去哪？', '同學，對話是兩個人的運動。'], farCall: '（你走太遠，後面的話改用手機聽。）', medal: { time: '手腳很快', clean: '清清白白', money: '精打細算' }, medalWon: '獎章', next2: '下一件事', reward: '酬勞',
    carryBack: n => `把{b:${n}}撿回來`, carryHelp: n => `{key:drop} 放下${n}　丟出去也可以，後果自負`, pick: n => `撿起${n}`, replayBack: '回憶結束，回到現在。', lost: n => `${n}跑掉了，連拖鞋聲都聽不到了`
  };
  /* people of the stories. seed keeps faces and voices the same everywhere. col = subtitle/blip colour */
  const CAST = {
    me: { name: '你', role: 'student', seed: 217, col: '#ffffff' },
    akai: { name: '阿凱', role: 'student', seed: 1103, col: '#6fd3ff', team: 'friend', like: '泡麵' },
    bear: { name: '大熊', role: 'student', seed: 2207, col: '#ffb066', team: 'friend' },
    an: { name: '小安', role: 'student', seed: 3305, glasses: true, col: '#b7f07c', team: 'friend' },
    aunt: { name: '秀琴阿姨', role: 'staff', seed: 4409, col: '#ff9ecb', team: 'staff' },
    jie: { name: '阿傑', role: 'captain', seed: 5101, col: '#ff6b5e', floor: 1 },
    guan: { name: '冠宇', role: 'captain', seed: 5202, col: '#ff6b5e', floor: 2 },
    zi: { name: '子軒', role: 'captain', seed: 5303, col: '#ff6b5e', floor: 3 },
    kay: { name: '老K', role: 'warden', seed: 6112, col: '#ffd23c' },
    lei: { name: '雷教官', role: 'officer', seed: 7001, col: '#ff4d4d' },
    slip: { name: '拖鞋哥', role: 'student', seed: 8316, col: '#7ea6ff', team: 'slipper' },
    g1: { name: '小藍', role: 'student', seed: 8401, col: '#7ea6ff', team: 'slipper' },
    g2: { name: '小白', role: 'student', seed: 8402, col: '#7ea6ff', team: 'slipper' },
    g3: { name: '阿拖', role: 'student', seed: 8403, col: '#7ea6ff', team: 'slipper' },
    g4: { name: '夾腳', role: 'student', seed: 8404, col: '#7ea6ff', team: 'slipper' },
    mom: { name: '媽媽', role: 'staff', seed: 9001, col: '#ffc4dd' },
    uncle: { name: '鹹酥雞伯', role: 'staff', seed: 9102, col: '#ffcf8a' }
  };
  /* addresses. m: exact mark names or /regex/ (first hit wins) ; use: kind of interactable, nearest to `at` (stand = distance in front of it) ; at: [x,y,z,ryDegrees] from the plan ; keep: do not search for a free standing place */
  const Y2 = 3.2, Y3 = 6.4;
  const PLACES = {
    start: { m: ['start', 'front_start', 'site_start'], at: [-3.4, 0, 40, 180] },
    plaza: { m: ['front_plaza', 'plaza', 'site_plaza'], at: [-3.6, 0, 36.2, 180] },
    gate: { m: ['front_door_out', 'front_door'], at: [-2.9, 0, 33.6, 180] },
    reader: { m: ['front_reader', 'front_card', 'card_reader'], use: 'card', at: [-1.7, 0, 33.2, 180] },
    lobby: { m: ['lobby_center', 'lobby_mid', 'lobby'], at: [-3.0, 0, 30.6, 0] },
    counter: { m: ['lobby_counter', 'counter_front', 'counter'], use: 'counter', at: [-5.2, 0, 30.9, -90] },
    counter_in: { m: ['lobby_desk_lady', 'desk_lady', 'counter_in', 'lobby_clerk'], at: [-7.5, 0, 30.9, 90], keep: true },
    board: { m: ['lobby_board', 'board_front'], use: 'board', at: [-3.0, 0, 29.6, 180] },
    glassboard: { m: ['lobby_glassboard', 'lobby_parcel', 'parcel_board', /parcel/], at: [-4.3, 0, 29.4, 180] },
    lounge: { m: ['lounge_center', 'lounge_mid', 'lounge'], at: [.4, 0, 26.6, 180] },
    lounge_seat: { m: ['lounge_an', /^lounge_(seat|chair|sofa|sit)/], use: 'sit', at: [-2.6, 0, 24.6, 90], keep: true }, lounge_talk: { m: ['lounge_aisle'], at: [-2.2, 0, 24.4, -90] },
    court: { m: ['atrium_court', 'atrium_center', 'court_center', 'atrium_mid'], at: [0, -.12, 12.5, 0] },
    courtN: { m: ['atrium_court_n', 'court_n'], at: [0, -.12, 7.2, 180] },
    courtS: { m: ['atrium_court_s', 'court_s'], at: [0, -.12, 19.2, 0] },
    hoop: { m: ['atrium_hoop', 'court_hoop'], at: [2.6, -.12, 17.6, 0] },
    vending: { m: ['atrium_vending', 'vending_front', 'vending'], at: [0, -.12, 5.4, 180] },
    tower_foot: { m: ['atrium_stair_1f', 'atrium_stair_1', 'stairN_1', 'atrium_stairs_1f', 'stairn_foot'], at: [-.8, 0, -.8, 0] },
    tower_2: { m: ['atrium_stair_2f', 'atrium_stair_2', 'stairN_2'], at: [-.8, Y2, -.8, 0] },
    tower_3: { m: ['atrium_stair_3f', 'atrium_stair_3', 'stairN_3'], at: [-.8, Y3, -.8, 0] },
    tower_top: { m: ['atrium_stair_1m', 'atrium_tower_top', 'tower_top', 'stairN_top'], at: [.75, 1.6, 2.6, 0] },
    corN1: { at: [0, 0, -.8, 90] }, corN2: { at: [2.4, Y2, -.8, -90] }, corN3: { at: [2.4, Y3, -.8, -90] },
    corW1: { at: [-5.3, 0, 14, 0] }, corE1: { at: [5.3, 0, 14, 0] }, corW2: { at: [-5.3, Y2, 12, 0] }, corE2: { at: [5.3, Y2, 12, 0] }, corW3: { at: [-5.3, Y3, 12, 0] }, corE3: { at: [5.3, Y3, 12, 0] },
    hall2: { m: ['f2_hall', 'corridors_hall2', 'hall_2'], at: [-1, Y2, 30.6, 180] }, hall3: { m: ['f3_hall', 'corridors_hall3', 'hall_3'], at: [-1, Y3, 30.6, 180] },
    wing1: { m: ['wing_1', 'wing_stair_1', 'wing_1f'], at: [2.6, 0, 34.0, 150] }, wing2: { m: ['wing_2', 'wing_stair_2', 'wing_2f'], at: [2.6, Y2, 34.0, 150] }, wing3: { m: ['wing_3', 'wing_stair_3', 'wing_3f'], at: [2.6, Y3, 34.0, 150] }, wing4: { m: ['wing_4', 'wing_stair_4', 'wing_4f'], at: [2.6, 9.6, 34.0, 150] },
    balcony2: { m: ['front_balcony_2', 'f2_balcony', 'balcony_2'], at: [-3.4, Y2, 33.1, 0] },
    lounge_roof: { m: ['lounge_roof', 'atrium_lounge_roof'], at: [0, 2.78, 24.5, 180] },
    roof: { m: ['roof_party', 'roof_center', 'atrium_roof'], at: [8.2, 9.35, 18, -90] }, roof_door: { m: ['roof_door', 'wing_roof_door', 'roof_exit'], at: [4.2, 9.35, 31.0, 180] }, roof_in: { m: ['wing_roof_door_in', 'wing_4'], at: [4.6, 9.6, 33.2, 180] },
    exitNE: { m: ['site_yard_door', 'yard_door_in', 'corridors_exit_ne', 'dry_door'], at: [10.9, 0, -.82, 90] }, exitNW: { m: ['corridors_exit_nw', 'exit_nw'], at: [-10.9, 0, -.82, -90] },
    yard: { m: ['site_yard', 'yard_center', 'site_dry', 'dry_yard', /yard/], use: 'clothesline', at: [13.2, 0, -3.6, 0] },
    line: { m: ['site_line', 'yard_line'], use: 'clothesline', at: [13.2, 0, -4.8, 180] },
    shed: { m: ['site_shed', 'shed_center', 'site_bikes', /shed/], use: 'bike', at: [16.6, -.1, 12, 90] },
    race: { m: ['site_race', 'race_start'], at: [-10.4, .1, 36.4, 180] },
    lot: { m: ['site_lot', 'front_lot', 'front_parking_2', 'lot'], at: [-6, -.1, 43, 180] },
    van: { m: ['front_van', 'site_van', 'van'], at: [-9.5, -.1, 44, 90] },
    street: { m: ['front_road_e', 'site_booth', 'lot_gate'], at: [6, -.1, 45.5, -90] },
    wallgap: { m: ['site_wall_gap', 'site_back_gate', 'site_fence'], at: [13.1, -.1, 29.8, 90] },
    west: { m: ['site_west', 'site_pass_w'], at: [-13.4, -.1, 14, 0] }, east: { m: ['site_east', 'site_pass_e'], at: [13.1, -.1, 14, 0] }, north: { m: ['site_north', 'site_tanks'], at: [0, -.1, -10.5, 90] },
    water1: { use: 'water', at: [-5.6, 0, .6, 180] }, water1e: { use: 'water', at: [5.6, 0, .6, 180] }, water2: { use: 'water', at: [-5.6, Y2, .6, 180] }, water3: { use: 'water', at: [5.6, Y3, .6, 180] },
    washer2: { use: 'washer', at: [-8.6, Y2, -3, -90] }, washer1: { use: 'washer', at: [-8.6, 0, -3, -90] }, washer3: { use: 'washer', at: [8.6, Y3, -3, 90] },
    dryer2: { use: 'dryer', at: [-7.4, Y2, -2.6, 90] }, dryer1: { use: 'dryer', at: [-7.4, 0, -2.6, 90] }, dryer3: { use: 'dryer', at: [7.4, Y3, -2.6, -90] },
    bath_door: { m: ['bath_door', 'bath_entry', 'bath_in'], at: [-3.2, 0, -.9, 180] }, bath: { m: ['bath_center', 'bath_mid', 'bath_aisle', 'bath'], at: [-1, 0, -2.2, 90] },
    blowers: { m: ['bath_dryers', 'bath_hairdryer', 'bath_blowers'], use: 'hairdryer', at: [3.6, 0, -2.2, 90] },
    toilet2: { m: ['bath_toilet2'], use: 'toilet', at: [-10.4, Y2, -4, -90] }
  };
  /* sounds of the engine (names of the audio module; unknown names are silent) */
  const SFX = { cp: 'checkpoint', marker: 'marker', pick: 'box_pick', drop: 'box_put', bad: 'error', msg: 'message', medal: 'achievement' };

  /* ================= 2. safe access to the other modules ================= */
  const call = (o, f, a) => { const m = BY[o]; if (!m || typeof m[f] !== 'function') return undefined; try { return m[f](...a); } catch (e) { G.report(o + '.' + f, e); } };
  const hud = (f, ...a) => call('hud', f, a), aud = (f, ...a) => call('audio', f, a), phone = (f, ...a) => call('phone', f, a), combat = (f, ...a) => call('combat', f, a);
  const VOX = { ouch: 1, hurt: 1, laugh: 1, gasp: 1, scream: 1 }, sfx = (n, o) => VOX[n] ? aud('voice', n, o || {}) : aud('play', SFX[n] || n, o || {}), uis = n => aud('ui', SFX[n] || n);
  const pick = a => a[Math.floor(Math.random() * a.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wait0 = () => new Promise(k => setTimeout(k, 0));
  const PB = () => BY.player.body, hhmm = h => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60) % 60).padStart(2, '0');
  const lineSec = t => { let n = 0; for (const c of String(t).replace(/\{\w+:([^}]*)\}/g, '$1')) n += c.charCodeAt(0) > 255 ? 1 : .5; return BY.clamp(.8 + n * .135, 1.5, 7.5); };
  /* fade: the HUD's one, or the renderer's */
  const fade = (v, sec) => { const p = hud('fade', v, sec); if (p) return p; const f = BY.gfx && BY.gfx.fx; if (!f) return Promise.resolve(); const a = f.fade || 0; return new Promise(ok => { if (!sec) { f.fade = v; ok(); return; } G.tween(sec, k => { f.fade = a + (v - a) * k; if (k >= 1) ok(); }); }); };
  /* a question with buttons ; without HUD the first possible answer wins (tests) */
  const ask = (list, o) => { const l = list.map(q => typeof q === 'string' ? { text: q, value: q } : q), p = hud('choice', l, o || {}); return p && p.then ? p : Promise.resolve((l.find(q => !q.disabled) || l[0]).value); };

  /* ================= 3. places ================= */
  const cache = new Map();
  const standAt = p => {      // nearest place where a person can really stand
    const F = BY.phys; if (!F || !F.all.length) return p; const test = (x, z) => { const g = F.groundAt(x, z, p.y + .75, .2); if (!g || Math.abs(g.y - p.y) > .55) return null; const y = g.y; return F.free(x, y, z, .27, 1.7) ? y : null; };
    let y = test(p.x, p.z); if (y !== null) return Object.assign({}, p, { y }); for (let r = .25; r < 2.8; r += .25) for (let a = 0; a < 16; a++) { const x = p.x + Math.sin(a * .3927) * r, z = p.z + Math.cos(a * .3927) * r; y = test(x, z); if (y !== null && !F.ray(p.x, p.y + 1.2, p.z, x - p.x, 0, z - p.z, r, { noDyn: true })) return Object.assign({}, p, { x, y, z }); }
    return p;
  };
  const inFront = (it, d) => { const a = it.ry || 0; return { x: it.x + Math.sin(a) * d, y: it.y, z: it.z + Math.cos(a) * d, ry: a + Math.PI }; };
  const nearUse = (type, q, r) => { let b = null, bd = r || 14; for (const u of BY.rt.uses) { if (u.type !== type || u.enabled === false) continue; const fy = Math.abs((u.y - q.y) - .9); if (fy > 1.5) continue; const d = dist(u, q); if (d < bd) { bd = d; b = u; } } return b; };
  const rooms = {}; for (const r of BY.PLAN.rooms) rooms[r.no] = r;
  /* room 217 -> {x,y,z,ry} in the corridor facing its door, .door = centre of the doorway, .id of a door that opens (or null) */
  const roomPlace = no => { const k = 'room:' + no; if (cache.has(k)) return cache.get(k); const r = rooms[no], P = BY.PLAN; if (!r) return null; const y = [0, P.y2, P.y3][r.floor - 1]; let q; if (r.side) { const z = r.z0 + P.doorOff; q = { x: r.side * 5.35, y, z, ry: r.side * Math.PI / 2, door: { x: r.side * P.xCor, y, z } }; } else { const z = P.zNorthCor, x = (r.x0 + r.x1) / 2; q = { x, y, z: z + .85, ry: Math.PI, door: { x, y, z } }; } const d = BY.rt.door('door_' + no) || BY.rt.doorAt(q.door.x, q.door.z, y, .9); q.id = d ? d.id : null; const m = BY.rt.mark('room_' + no) || BY.rt.mark('door_' + no); if (m) Object.assign(q, { x: m.x, y: m.y, z: m.z, ry: m.ry }); Object.assign(q, standAt(q)); q.no = no; cache.set(k, q); return q; };
  const place = n => {
    if (typeof n === 'number') return roomPlace(n); if (cache.has(n)) return cache.get(n); if (n.startsWith('room:')) return roomPlace(+n.slice(5)); const e = PLACES[n]; let q = null, how = 'plan'; const M = BY.rt.marks;
    if (!e) { const m = BY.rt.mark(n); q = m ? Object.assign({}, m) : null; if (!q) { console.warn('missions: unknown place ' + n); q = { x: 0, y: 0, z: 30, ry: 0 }; } how = 'mark ' + n; }
    else {
      const f = e.at ? { x: e.at[0], y: e.at[1], z: e.at[2], ry: (e.at[3] || 0) * RAD } : null;
      for (const k of e.m || []) { if (typeof k === 'string') { if (M[k]) { q = Object.assign({}, M[k]); how = 'mark ' + k; break; } } else { let bd = 1e9; for (const [nm, m] of BY.rt.marksLike(k)) { const d = f ? Math.hypot(m.x - f.x, (m.y - f.y) * 4, m.z - f.z) : 0; if (d < bd) { bd = d; q = Object.assign({}, m); how = 'mark ' + nm; } } if (q) break; } }
      if (!q && e.use && f) { const u = nearUse(e.use, f); if (u) { q = inFront(u, e.stand || .85); q.y = f.y; q.use = u; how = 'use ' + u.id; } }
      if (!q) q = f; if (!e.keep) q = standAt(q); if (e.use && !q.use) q.use = nearUse(e.use, q, 2.6);
    }
    q.how = how; q.name = n; cache.set(n, q); return q;
  };
  BY.places = { table: PLACES, get: place, room: roomPlace, stand: standAt, nearUse, inFront, clear() { cache.clear(); }, all() { const o = {}; for (const k in PLACES) { const p = place(k); o[k] = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), how: p.how }; } return o; } };
  /* anything that has a position */
  const pos = q => { if (typeof q === 'function') return pos(q()); if (typeof q === 'string' || typeof q === 'number') return place(q); if (q === BY.player) return q.body; if (Array.isArray(q)) return { x: q[0], y: q[1], z: q[2], ry: (q[3] || 0) * RAD }; return q; };
  const near = (q, r, dy) => { const b = PB(), p = pos(q); return !!p && Math.abs(p.y - b.y) < (dy || 1.7) && dist(p, b) < r; };

  /* ================= 4. people ================= */
  /* stand-in when the npc module is absent: no body, walks in straight lines, keeps every promise */
  const dummies = new Set();
  const dummy = o => {
    const n = { dummy: true, id: o.id, name: o.name, role: o.role, team: o.team, x: o.x, y: o.y, z: o.z, yaw: BY.yawOf(o.ry || 0), hp: o.hp || 100, state: 'idle', down: false, tg: null, fo: null, onUse: null, item: null };
    Object.assign(n, {
      goto(q, p) { const t = pos(q); if (n.tg) n.tg.ok(false); return new Promise(ok => { n.tg = { x: t.x, y: t.y, z: t.z, r: p && p.r || .3, v: p && p.run ? 3.8 : 1.4, ok }; }); }, stop() { if (n.tg) { n.tg.ok(false); n.tg = null; } n.fo = null; }, follow(t, p) { n.fo = t ? { t, d: p && p.dist || 1.6, v: p && p.run ? 3.9 : 2.2 } : null; },
      face(q) { if (typeof q === 'number') n.yaw = q; else { const t = pos(q); n.yaw = Math.atan2(t.x - n.x, -(t.z - n.z)); } }, look() { }, play(a, p) { const d = p && p.dur || .8; return new Promise(ok => G.after(d, ok)); }, say(t, p) { return new Promise(ok => G.after(p && p.sec || 1, ok)); }, sit(m) { const t = pos(m); Object.assign(n, { x: t.x, y: t.y, z: t.z, state: 'sit' }); }, stand() { n.state = 'idle'; },
      attack(t) { n.foe = t; }, flee() { }, calm() { n.foe = null; }, hit(i) { if (n.down) return; n.hp -= i.dmg || 10; BY.emit('npc_hit', n, i); if (n.hp <= 0) { n.down = true; BY.emit('npc_down', n, i.by); } }, carry(i) { n.item = i; }, remove() { n.gone = true; n.stop(); dummies.delete(n); }
    }); dummies.add(n); return n;
  };
  const tickDummies = dt => { for (const n of dummies) { let t = n.tg, v = 0; if (t) v = t.v; else if (n.fo) { t = pos(n.fo.t); v = dist(t, n) > n.fo.d ? n.fo.v : 0; } if (!t || !v || n.down) continue; const dx = t.x - n.x, dz = t.z - n.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 1e-3) { n.x += dx / d * s; n.z += dz / d * s; n.yaw = Math.atan2(dx, -dz); } n.y = BY.damp(n.y, t.y, 3, dt); if (n.tg && d - s <= n.tg.r) { const k = n.tg.ok; n.y = n.tg.y; n.tg = null; k(true); } } };
  const spawnNpc = o => { let n = null; if (BY.npc && BY.npc.spawn) { try { n = BY.npc.spawn(o); } catch (e) { G.report('npc.spawn', e); } } return n || dummy(o); };
  const castOf = id => CAST[id] || null, whoIs = q => typeof q === 'string' ? castOf(q) || { name: q, seed: 77, role: 'student' } : q ? { name: q.name, seed: q.seed || 5, role: q.role, npc: q } : CAST.me;
  /* points of a head: to the side, up, weight ; edges of a picture: to the side, up (in halves of its height) */
  const HEAD = [[0, 0, 2], [0, .13, 1], [0, -.16, 1], [.1, 0, 1], [-.1, 0, 1]], EDGE = [[0, .8], [0, -.8], [1.2, 0], [-1.2, 0]];
  const headH = n => n.state === 'sit' || n.sitting ? 1.2 : 1.58, made = n => !n || n.dummy || n.removed || n.gone || !n.goto || !!n.human && !!(n.human.built || n.human.dummy || !(BY.humans && BY.humans.preload));

  /* ================= 5. registry, progress, running mission ================= */
  const D = {}, ORDER = [], S = { done: {}, called: {}, tries: {} }; let A = null, resume = null, starts = [], angryT = {}, callT = 0, scan = 0, armedStory = true;
  class Fail extends Error { constructor(w) { super(w); this.why = w; this.handled = true; } }
  const MIS = BY.missions = {
    defs: D, order: ORDER, saved: S, cast: CAST, cfg: CFG, places: PLACES, util: { pos, near, dist, place, room: roomPlace, stand: standAt, inFront, nearUse, hud, aud, phone, combat, sfx, uis, fade, ask, pick, lineSec, hhmm, spawnNpc, castOf, headH, wait0 },
    def(o) { o.kind = o.kind || 'story'; o.after = o.after || []; if (!D[o.id]) ORDER.push(o.id); D[o.id] = o; if (o.run && !o.stages) o.stages = [{ name: 'run', run: o.run }]; ORDER.sort((a, b) => (D[a].no || 99) - (D[b].no || 99)); return o; },
    get active() { return A && A.phase !== 'leaving' ? A.id : null; }, get busy() { return !!A; }, get want() { return A && A.want; }, get run() { return A; }, get inScene() { return !!(A && A.scene); },
    done: id => !!S.done[id], fail(why) { fail(why); }, abort() { if (A && (A.phase === 'run' || A.phase === 'failed')) { stop(A); leave(A, TX.aborted); } }, retry() { if (A && (A.phase === 'run' || A.phase === 'failed')) { stop(A); again(A); } },
    get list() { return ORDER.filter(id => !D[id].hidden || A && A.id === id).map(id => MIS.info(id)); },   // hidden: odd jobs that have no page of their own
    info(id) { const o = D[id]; if (!o) return null; const d = S.done[id], st = A && A.id === id ? 'active' : d ? 'done' : open(o) ? 'open' : 'locked'; return { id, no: o.no, kind: o.kind, title: o.hidden && A && A.id === id && A.d.title || o.title, giver: o.giver ? CAST[o.giver] && CAST[o.giver].name || o.giver : '', brief: o.brief || '', reward: o.reward || 0, hours: o.hours || null, state: st, done: !!d, best: d ? d.best : null, medals: medalList(o).map(m => ({ key: m.k, text: m.t, won: !!(d && d.medals && d.medals[m.k]) })), n: d ? d.n : 0 }; },
    start(id, o) { return begin(id, o || {}); }, open: id => D[id] && open(D[id]), progress() { const l = ORDER.filter(i => D[i].kind === 'story'); return l.length ? Math.round(l.filter(i => S.done[i]).length / l.length * 100) : 0; }, get starts() { return starts; }
  };
  const open = o => o.kind === 'story' && !S.done[o.id] && o.after.every(a => S.done[a] || !D[a]) && (!o.when || !!o.when());
  const inHours = o => !o.hours || G.between(o.hours[0], o.hours[1]);
  const medalList = o => { const m = o.medals || {}, l = []; if (m.time) l.push({ k: 'time', t: `${Math.floor(m.time / 60)} 分 ${String(m.time % 60).padStart(2, '0')} 秒內完成`, f: a => a.t <= m.time }); if (m.clean) l.push(Object.assign({ k: 'clean' }, m.clean)); if (m.money) l.push(Object.assign({ k: 'money' }, m.money)); return l; };

  /* ---- start ---- */
  function begin(id, o) {
    const def = D[id]; if (!def || A) return false; if (!o.force && !o.replay && def.kind === 'story' && !open(def) && !o.snap) return false;
    const b = PB(); A = { id, def, d: {}, stage: 0, t: 0, tw: 0, phase: 'run', replay: !!o.replay || def.kind === 'story' && !!S.done[id], opt: o, clean: [], step: [], watch: [], timers: [], move: [], cast: {}, st: { stars: 0, busts: 0, hurt: 0, hits: 0, m0: G.money, tries: 0 }, want: null, back: o.replay ? { x: b.x, y: b.y, z: b.z, yaw: BY.player.yaw, day: G.day, hour: G.hour } : null, snap: o.snap || null, spots: [] };
    if (o.data) Object.assign(A.d, o.data); clearStarts(id); G.flag('mission', id); BY.emit('mission_start', id); launch(A, o.snap ? o.snap.stage : o.stage || 0, { first: !o.snap }); return true;
  }
  function launch(a, k, o) {
    a.phase = 'run'; a.skip = false; a.scene = 0; a.cpName = null; a.o = {}; a.away = false; a.black = false; a.carryTold = 0; const st = a.def.stages;
    const s = a.script = G.run(async M => {
      if (o.back) { await M.of(fade(1, .3)); purge(); restore(a); await M.frame(); } else if (o.first) { if (a.def.clock !== undefined && a.def.clock !== null) await M.clock(a.def.clock); if (a.def.kind === 'story') { hud('big', { title: a.def.title, sub: a.def.no ? '第 ' + a.def.no + ' 章' : '', kind: 'title', sec: 3.2 }); } }
      if (o.back) M.fade(0, .5);
      for (let i = k; i < st.length; i++) { a.stage = i; if (st[i].cp !== false && !(o.back && i === k)) snapshot(a, i, i > k); await st[i].run(M, a.d); M.stepClean(); }
    }, { name: 'mission ' + a.id, extend: q => { Object.setPrototypeOf(q, MP); q.A = a; q.d = a.d; a.M = q; } });
    /* G.run never rejects: an error (also M.fail) is in s.error */
    const over = e => { if (A !== a || a.script !== s || a.phase !== 'run' || s.cancelled || e === BY.CANCEL) return; if (!e) { pass(a); return; } if (!(e instanceof Fail)) console.warn('mission ' + a.id + ' broke in stage ' + a.stage + ' ' + (st[a.stage] && st[a.stage].name)); stop(a); failed(a, e instanceof Fail ? e.why : TX.stuck, 'fail'); }; s.promise.then(() => over(s.error), over);
  }
  /* state at a checkpoint. everything a retry must bring back */
  function snapshot(a, i, tell) {
    const b = PB(), L = BY.player, w = {}; if (BY.combat && BY.combat.weapons && BY.combat.has) for (const n in BY.combat.weapons) if (BY.combat.has(n)) w[n] = BY.combat.ammo ? BY.combat.ammo(n) : 1;
    a.snap = { stage: i, name: a.cpName || a.def.stages[i].name, d: JSON.parse(JSON.stringify(a.d)), x: b.x, y: b.y, z: b.z, yaw: L.yaw, hp: L.hp, money: G.money, hour: G.hour, day: G.day, t: a.t, w, st: Object.assign({}, a.st) };
    if (tell && a.def.kind === 'story') { hud('note', { title: TX.cp, text: a.def.stages[i].cpText || TX.cpText, icon: 'check', sec: 3 }); uis('cp'); } BY.emit('mission_checkpoint', a.id, a.snap.name);
  }
  function restore(a) {
    const s = a.snap, L = BY.player, st = a.def.stages[s.stage]; for (const k in a.d) delete a.d[k]; Object.assign(a.d, JSON.parse(JSON.stringify(s.d))); a.t = s.t; const n = a.st.tries, bu = a.st.busts; a.st = Object.assign({}, s.st, { tries: n, busts: bu });
    if (L.state === 'vehicle' && BY.vehicles && BY.vehicles.current) { try { BY.vehicles.current.exit(); } catch (e) { G.report('vehicle.exit', e); } } L.state = 'walk'; if (L.stand && L.seatInfo) L.stand(); const p = st.pos ? pos(st.pos) : s; L.teleport(p === s ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw } : p); L.hp = Math.max(CFG.retryHp, s.hp); L.sta = 1; L.crouched = false; if (G.money !== s.money) { const df = s.money - G.money; G.money = s.money; BY.emit('money', G.money, df, 'retry'); } if (Math.abs(G.hour - s.hour) > .02 || G.day !== s.day) { G.day = s.day; G.setHour(s.hour); }
    if (BY.law && BY.law.clear) BY.law.clear(); if (BY.combat && BY.combat.has) for (const n2 in s.w) if (!BY.combat.has(n2)) combat('give', n2, s.w[n2]);
  }
  const runList = l => { while (l.length) { const f = l.pop(); try { f(); } catch (e) { G.report('mission clean', e); } } };
  /* a question that is still on the screen belongs to the script that is stopped now: the HUD closes the old one when a new one comes, and that one runs out at once */
  const shutAsk = a => { if (!a.asking) return; a.asking = 0; if (BY.ui && BY.ui.is && BY.ui.is('choice')) hud('choice', [{ text: '……', value: 0 }], { timeout: .001 }); };
  /* stop the script and undo everything at once */
  function stop(a) { const M = a.M; a.phase = 'stopped'; a.want = null; if (a.ask) { const q = a.ask; a.ask = null; q.cancel(); } shutAsk(a); if (a.script) a.script.cancel(); if (M) M.stepClean(); a.watch.length = 0; a.timers.length = 0; a.move.length = 0; runList(a.clean); a.cast = {}; a.skip = false; hud('objective', null); hud('timer', null); if (a.scene) endScene(a, true); UI.skip(-1); }
  function fail(why, kind) { if (!A || A.phase !== 'run') return; const a = A; stop(a); failed(a, why, kind || 'fail'); }
  function failed(a, why, kind) {
    a.phase = 'failed'; a.st.tries++; S.tries[a.id] = (S.tries[a.id] || 0) + 1; G.stat('missions_failed', 1); BY.emit('mission_fail', a.id, why);
    const h = a.ask = G.run(async s => {
      if (kind === 'fail') { aud('music', null, { fade: .5 }); const p = hud('big', { title: TX.failed, sub: why, kind: 'fail', sec: 2.6 }); G.slowmo = .3; const tw = G.tween(.35, k => { BY.gfx.fx.gray = k * .85; }); s.onEnd(() => { tw.stop(); G.slowmo = 1; BY.gfx.fx.gray = 0; }); await s.wait(.75); G.slowmo = 1; if (p && p.then) await s.of(Promise.race([p, new Promise(k => G.after(3, k))])); else await s.wait(1.2); }
      else { await s.wait(.5); await s.until(() => G.state === 'play' && BY.player.state !== 'dead' && !BY.player.locked && !(BY.law && BY.law.scene), 45); await s.wait(.8); }   // the law / the lounge sofa show their own scene first
      if (a.def.kind !== 'story' && !a.def.canRetry) { BY.gfx.fx.gray = 0; leave(a); return; }
      BY.player.lock('mission_ask'); s.onEnd(() => BY.player.unlock('mission_ask')); a.asking = 1; const c = await s.of(ask([{ text: a.snap && a.snap.stage > 0 ? TX.retry : TX.restart, value: 'retry' }, { text: TX.leave, value: 'leave' }], { title: a.def.title + '：' + why })); a.asking = 0; BY.gfx.fx.gray = 0; if (c === null) await s.until(() => G.state === 'play' && BY.player.state !== 'dead', 45);            // the question was closed by something worse
      if (c === 'leave') leave(a); else again(a);
    }, { name: 'mission failed' }); h.onEnd(() => { if (a.ask === h) a.ask = null; });
  }
  function again(a) { if (!a.snap) snapshot(a, a.stage || 0); a.phase = 'run'; launch(a, a.snap.stage, { back: true }); }
  function leave(a, text) { a.phase = 'leaving'; A = null; if (a.pre) { retire(a.pre); a.pre = null; } G.flag('mission', null); if (text) hud('note', { title: a.def.title, text, icon: 'cross', sec: 3 }); goBack(a); BY.emit('mission_end', a.id, false); armedStory = false; callT = 0; }
  function goBack(a) { if (!a.back) return; const b = a.back; G.run(async s => { await s.of(fade(1, .4)); BY.player.teleport(b); G.day = b.day; G.setHour(b.hour); hud('note', { title: a.def.title, text: TX.replayBack, icon: 'check', sec: 3 }); await s.of(fade(0, .5)); }, { name: 'mission back' }); }
  function pass(a) {
    a.phase = 'passed'; if (a.M) a.M.stepClean(); runList(a.clean); a.cast = {}; if (a.scene) endScene(a, true); hud('objective', null); hud('timer', null); const def = a.def, first = !S.done[a.id], r = S.done[a.id] || (S.done[a.id] = { n: 0, medals: {}, best: null }), won = []; r.n++; a.want = null;
    for (const m of medalList(def)) { let ok = false; try { ok = !!m.f(a); } catch (e) { G.report('medal', e); } if (ok) { won.push(m); if (!r.medals[m.k]) { r.medals[m.k] = 1; m.fresh = true; } } } if (r.best === null || a.t < r.best) r.best = Math.round(a.t);
    const pay = first || def.kind !== 'story' ? (a.reward !== undefined ? a.reward : def.reward || 0) : 0; G.stat('missions_passed', 1); if (first && def.kind === 'story') { G.flag('last_mission', def.title); G.flag('progress', MIS.progress()); } G.flag('mission', null); BY.emit('mission_pass', a.id, { first, pay, medals: won.map(m => m.k), t: a.t });
    G.run(async s => {
      if (def.kind === 'story' || def.big) { const p = hud('big', { title: TX.passed, sub: def.title, kind: 'pass', sec: 4.4, reward: pay || undefined, rows: medalList(def).map(m => [(won.some(w => w.k === m.k) ? '★ ' : '☆ ') + TX.medal[m.k], m.t]).concat([['時間', Math.floor(a.t / 60) + ':' + String(Math.round(a.t) % 60).padStart(2, '0')]]) }); await s.wait(.9); if (pay) G.earn(pay, 'mission'); for (const m of won) if (m.fresh) { await s.wait(.55); G.earn(CFG.medalPay, 'medal'); hud('note', { title: TX.medalWon + '：' + TX.medal[m.k], text: m.t, icon: 'star', sec: 4 }); uis('medal'); } if (p && p.then) await s.of(Promise.race([p, new Promise(k => G.after(6, k))])); else await s.wait(1.4); }
      else if (pay) G.earn(pay, 'job');
      A = null; if (a.pre) { retire(a.pre); a.pre = null; } armedStory = false; callT = 0; if (def.post && first) phone('post', def.post); if (def.after2) { try { def.after2(a); } catch (e) { G.report('after2', e); } } if (def.kind === 'story' && first && CFG.autosave && G.state === 'play') G.save('auto'); BY.emit('mission_end', a.id, true); goBack(a);
    }, { name: 'mission passed' }).onEnd(() => { if (A === a) A = null; });
  }

  /* ================= 6. the mission script M ================= */
  const MP = Object.create(BY.Script.prototype), SP = BY.Script.prototype; const def = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(MP, k, Object.getOwnPropertyDescriptor(o, k)); };
  def({
    /* ---- waiting (ends at once while a scene is being skipped) ---- */
    get skipping() { return this.A.skip && this.A.scene > 0; }, get o() { return this.A.o; },   // M.o = things of this attempt (objects, people), M.d = plain data that is saved with the checkpoint
    wait(sec) { let t = sec; return this._wait(dt => this.skipping || (t -= dt) <= 0); },
    until(fn, timeout) { return SP.until.call(this, fn, timeout); },
    of(p) { return SP.of.call(this, p); },
    /* wait for a promise, but not longer than sec and not while skipping */
    async upTo(p, sec) { let d = 0, t = sec === undefined ? 20 : sec, v; Promise.resolve(p).then(x => { v = x; d = 1; }, () => { d = 1; }); await this._wait(dt => d || this.skipping || (t -= dt) <= 0); return v; },
    onEnd(fn) { this.A.clean.push(fn); return fn; }, stepEnd(fn) { this.A.step.push(fn); return fn; },
    stepClean() { const a = this.A; runList(a.step); a.watch = a.watch.filter(w => w.all); a.want = null; a.tw = 0; hud('objective', null); },
    want(o) { this.A.want = o; this.A.tw = 0; return o; },
    fail(why) { throw new Fail(why); }, pass() { },
    /* mission fails as soon as fn() is true ; {all:true} = also in the following stages. returns {stop()} */
    failIf(fn, why, o) { const w = { fn, why, all: !!(o && o.all), dead: false, stop() { w.dead = true; } }; this.A.watch.push(w); return w; },
    past(name) { const s = this.A.snap; return !!(s && this.A.def.run && s.cp && s.cp.indexOf(name) >= 0 && s.back); },
    checkpoint(name) { const a = this.A, old = a.snap && a.snap.cp || []; a.cpName = name; snapshot(a, a.stage, true); a.snap.cp = old.concat(name); a.snap.back = true; },
    reward(n) { this.A.reward = n; }, bonus(n) { this.A.reward = (this.A.reward === undefined ? this.A.def.reward || 0 : this.A.reward) + n; }, pay(n, why) { if (n > 0) G.earn(n, why || 'mission'); else return G.spend(-n, why || 'mission'); return true; },

    /* a friendly end without a result: the mission stays open and can be started again */
    leave(text) { const a = this.A; G.after(0, () => { if (A === a && a.phase === 'run') { stop(a); leave(a, text || null); } }); return this._wait(() => false); },

    /* ---- texts ---- */
    objective(t) { this.A.obj = t; hud('objective', t); }, help(t, sec) { hud('help', t, sec === undefined ? 7 : sec); }, note(title, text, icon, sec) { hud('note', { title, text, icon, sec: sec || 5 }); },
    message(from, text) { const f = whoIs(from).name; if (BY.phone && BY.phone.message) phone('message', { from: f, text }); else { uis('msg'); hud('note', { title: f, text, icon: f, sec: 7 }); } },
    /* a phone call: the player listens while walking on */
    async call(from, lines) { const w = whoIs(from), p = phone('call', { from: w.name, must: true, lines: lines.map(l => Array.isArray(l) ? { who: whoIs(l[0]).name, text: l[1], sec: lineSec(l[1]) } : { who: w.name, text: l, sec: lineSec(l) }) }); if (p && p.then) { await this.upTo(p, lines.reduce((s, l) => s + lineSec(Array.isArray(l) ? l[1] : l) + .6, 24)); return; } for (const l of lines) await this.say(Array.isArray(l) ? l[0] : from, Array.isArray(l) ? l[1] : l); },
    /* outside scenes: the player's eyes turn to a person or a place (a question covers the lower half of the picture, the face must stay above it) */
    look(q, sec) { const p = pos(q), L = BY.player, b = L.body; if (!p || this.A.scene || L.state === 'vehicle') return; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < .15) return; const e = p.y + (p.goto ? headH(p) - .06 : 1.2), y0 = L.yaw, p0 = L.pitch, dy = BY.wrapPi(Math.atan2(dx, -dz) - y0), p1 = BY.clamp(Math.atan2(e - b.y - (L.state === 'seat' ? 1.13 : 1.6), d) - .08, -1, 1); G.tween(sec || .4, k => { L.yaw = y0 + dy * k; L.pitch = p0 + (p1 - p0) * k; }); },
    /* a question. list [{text, value, disabled}] ; o {title, timeout, look: the person who asks} -> value or null */
    choice(list, o) { const a = this.A; if (a.skip) a.skip = false; if (o && o.look) this.look(o.look); this.want({ kind: 'choice', list }); a.asking = 1; return this.of(ask(list, o)).then(v => { a.asking = 0; if (a.want && a.want.kind === 'choice') a.want = null; return v; }); },

    /* ---- dialogue. who: cast id | npc | name. o: seconds or {sec, mood, anim, shot, quiet} ---- */
    async say(who, text, o) {
      o = typeof o === 'number' ? { sec: o } : o || {}; const a = this.A; if (this.skipping) return; let w = whoIs(who); const n = w.npc || (typeof who === 'string' && this.actorOf(who)) || null; if (n && typeof who === 'string' && !castOf(who)) w = whoIs(n); const me = who === 'me' || who === BY.player, sec = o.sec || lineSec(text);
      if (a.scene) { const b = me ? a.double : n; if (o.shot !== false) { if (!made(b)) { await this._ready(1.6, [b]); if (this.skipping) return; } this._cover(who, n, o.shot); } if (o.turn !== false && !o.pa) { this._turn(b, me ? a.lastTo : a.double); if (!me) this._turn(a.double, n); } } hud('sub', me ? CAST.me.name : w.name, text, sec); if (!o.quiet) { const q = n || PB(); aud('say', text.replace(/\{\w+:([^}]*)\}/g, '$1'), me ? { seed: w.seed, role: 'student', mood: o.mood, vol: .8 } : { x: q.x, y: q.y + 1.55, z: q.z, seed: w.seed, role: w.role, mood: o.mood, pa: o.pa }); }
      const b = n && !n.dummy ? n : me && a.double && !a.double.dummy ? a.double : null; if (b && !b.down) { if (!me && b.look && !o.nolook) b.look(a.scene && a.double ? a.double : BY.player); b.talkT = sec; b.mood = o.mood || null; if (o.anim && b.play && !b.sitting && !b.go) { try { b.play(o.anim, { loop: true, dur: sec }); } catch (e) { G.report('npc.play', e); } } }
      a.next = false; let t = sec + .12; await this._wait(dt => a.next && a.scene || this.skipping || (t -= dt) <= 0); a.next = false;
    },
    /* lines [[who,text,o]…]. o.near = person who must stay in reach (outside scenes): if the player walks off, the speaker complains, then goes on by phone */
    async talk(lines, o) { o = o || {}; for (const l of lines) { if (typeof l === 'function') { await l(this); continue; } if (o.near && !this.A.scene) await this._reach(o.near, o.r || CFG.farTalk); await this.say(l[0], l[1], l[2]); if (!this.A.scene) await this.wait(.12); } },
    async _reach(n, r) { if (near(n, r, 2.4) || this.A.away) return; const nm = n.name || '', old = this.A.obj; this.objective(TX.far(nm)); const id = this.blip(null, n, { color: 'blue', label: nm }); hud('sub', nm, pick(TX.farSay), 2.5); const ok = await this.until(() => near(n, r * .8, 2.4), CFG.farWait); id.remove(); this.objective(old || null); if (!ok) { this.A.away = true; this.stepEnd(() => { this.A.away = false; }); hud('help', TX.farCall, 5); } },

    /* ---- scenes: skippable (hold E), camera cuts by themselves to whoever speaks. end() puts everything into its final state, also after a skip ---- */
    async scene(fn, o) {
      o = o || {}; const a = this.A, L = BY.player; if (L.state === 'vehicle' && BY.vehicles && BY.vehicles.current && !o.vehicle) { try { BY.vehicles.current.exit(); } catch (e) { G.report('exit', e); } await this.until(() => L.state !== 'vehicle', 2); }
      if (L.state === 'seat' && L.stand && !o.seat) L.stand(); if (o.fade) await this.of(fade(1, .3)); beginScene(a, o); if (o.me !== false) this.double(o.at); if (o.pre) o.pre(this); await this._ready(1.8); if (o.fade) this.fade(0, .4);
      await fn(this); if (o.end) o.end(this); endScene(a, false, o.release === undefined ? .45 : o.release); a.skip = false; await this.frame();
    },
    /* people are put together in the background, one after the other: a scene begins, and the picture cuts to somebody, when he can be seen, but not later than after sec. A.building tells test tools to give the page real time */
    async _ready(sec, who) { const a = this.A, b = PB(), l = who || [a.double, ...Object.values(a.cast)].filter(n => n && dist(n, b) < 6 && Math.abs(n.y - b.y) < 2); if (l.every(made)) return; a.building = true; await this.until(() => this.skipping || l.every(made), sec); a.building = false; },
    /* whoever talks turns to the other one, unless he is busy */
    _turn(n, to) { if (!n || !to || n === to || to.removed || n.dummy || n.down || n.sitting || n.act && !n.act.loop || n.go || n.leaning || !n.face) return; const d = dist(n, to); if (d > .3 && d < 7 && Math.abs(BY.wrapPi(Math.atan2(to.x - n.x, -(to.z - n.z)) - n.yaw)) > .9) n.face(to); },
    /* a body for the player in third-person pictures */
    double(at) { const a = this.A, b = PB(), p = at ? pos(at) : null; if (p) { BY.player.teleport(p); } if (a.double) { return a.double; } const L = BY.player, q = { x: b.x, y: b.y, z: b.z, ry: BY.ryOf(L.yaw) }; const n = spawnNpc(Object.assign({}, CAST.me, { id: 'me_double', ai: 'script', outfit: L.outfit, god: true }, q)); a.double = n; n.isDouble = true; n.god = true; return n; },
    /* camera. q: BY.cam.shot parameters, positions may be places/people. returns at once; await M.hold(sec) to stay on it */
    shot(q) { if (!this.A.scene && !q.free) return; const f = v => { if (!v || Array.isArray(v)) return v; const p = pos(v); return [p.x, p.y + (v.name && !v.how ? headH(v) : 1.4), p.z]; }; const o = Object.assign({}, q, { pos: f(q.pos), look: f(q.look), ease: G.ease[q.ease] ? q.ease : 'io' }); if (q.to) o.to = Object.assign({}, q.to, { pos: f(q.to.pos), look: f(q.to.look) }); this.A.shotT = G.t; const p = BY.cam.shot(o); return p; },
    hold(sec) { return this.wait(sec); },
    /* automatic pictures: 'close' | 'over' | 'two' | 'wide' */
    _cover(who, n, kind) {
      const a = this.A, me = who === 'me', subj = me ? a.double : n; if (!subj) return; let oth = me ? a.lastTo : a.double || null; if (!me) a.lastTo = n; if (oth && dist(oth, subj) > 7) oth = null; a.cut = (a.cut || 0) + 1;
      if (kind === 'keep' || (!kind && a.lastWho === who && a.cut % 3)) return; a.lastWho = who; if (typeof kind === 'object' && kind) return void this.shot(kind); kind = kind || (oth && a.cut % 5 === 1 ? 'two' : oth && a.cut % 2 ? 'over' : 'close'); this.frameShot(kind, subj, oth);
    },
    /* the picture with the best view of the face wins: five points of the head are looked at from every candidate, other heads, glass and things right in front of the lens count against it. Somebody who is just walking up is taken where he is going to stand */
    frameShot(kind, n, m, o) {
      o = o || {}; const F = BY.phys, g = n.go && n.go.x !== undefined && Math.hypot(n.go.x - n.x, n.go.z - n.z) < 3 ? n.go : n, h = { x: g.x, y: (g.y === undefined ? n.y : g.y) + headH(n), z: g.z }, HO = { see: true, ignore: n.coll || null }, free = (ax, ay, az, bx, by, bz, max) => { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz), r = F.ray(ax, ay, az, dx, dy, dz, max ? Math.min(max, d) : d, HO); return r ? r.t / d : 1; };
      let yaw = n.yaw; if (m) yaw = Math.atan2(m.x - h.x, -(m.z - h.z)); const cand = [], add = (a, d, up, lk, fov) => cand.push({ x: h.x + Math.sin(a) * d, y: h.y + up, z: h.z - Math.cos(a) * d, lk, fov });
      if (kind === 'two' && m) { const mx = (h.x + m.x) / 2, mz = (h.z + m.z) / 2, my = (n.y + m.y) / 2 + 1.36, L = Math.max(1.2, dist(h, m)), px = Math.cos(yaw), pz = Math.sin(yaw), hs = [h, { x: m.x, y: m.y + headH(m), z: m.z }]; for (const s of [1, -1]) for (const k of [1.25, .95]) cand.push({ x: mx + px * s * (L * k + 1.1), y: my + .12, z: mz + pz * s * (L * k + 1.1), lk: [mx, my, mz], fov: 38, from: [mx, my, mz], hs }); }
      else if (kind === 'over' && m) { const l = dist(h, m), d = l + .7 + .25 * Math.max(0, l - .9); for (const s of [1, -1]) cand.push({ x: h.x + Math.sin(yaw) * d + Math.cos(yaw) * .55 * s, y: m.y + headH(m) + .16, z: h.z - Math.cos(yaw) * d + Math.sin(yaw) * .55 * s, lk: [h.x, h.y - .06, h.z], fov: 32 }); }
      else if (kind === 'wide') { for (const s of [.5, -.5, 1.1, -1.1, 0]) add(yaw + s, o.dist || 4.2, .5, [h.x, h.y - .5, h.z], 46); }
      const own = cand.length, hh = [h]; for (const s of [.38, -.38, .8, -.8, 1.3, -1.3]) add(yaw + s, o.dist || 1.25, .02, [h.x, h.y - .07, h.z], 34); for (const s of [.25, -.25]) add(yaw + s, .9, .05, [h.x, h.y - .05, h.z], 42); for (const s of [.6, -.6]) add(yaw + s, .74, .03, [h.x, h.y - .04, h.z], 48);
      /* other heads between the lens and the face, or right in front of the lens */ const heads = (BY.npc && BY.npc.all || []).filter(q => q !== n && !q.down && dist(q, h) < 6 && Math.abs(q.y - n.y) < 1.2), crowd = (c, f, two) => { let s = 0; const dx = c.x - f[0], dz = c.z - f[2], l2 = dx * dx + dz * dz || 1; for (const q of heads) { if (two && q === m) continue; const k = ((q.x - f[0]) * dx + (q.z - f[2]) * dz) / l2; if (k < .05 || k > 1.2) continue; const e = Math.min(1, k); if (Math.hypot(q.x - f[0] - dx * e, q.z - f[2] - dz * e) < .33 && f[1] + (c.y - f[1]) * e < q.y + headH(q) + .24) s += .4; } return s; };
      /* how much of the head(s) can be seen: middle, hair, chin, both ears */ const face = c => { let s = 0, w = 0; for (const q of c.hs || hh) { const dx = c.x - q.x, dz = c.z - q.z, l = Math.hypot(dx, dz) || 1; for (const p of HEAD) { w += p[2]; if (free(q.x + dz / l * p[0], q.y + p[1], q.z - dx / l * p[0], c.x, c.y, c.z) >= .999) s += p[2]; } } return s / w; };
      /* things in front of the lens at the edges of the picture ; stickers and mirrors of a pane */ const edge = c => { const vx = c.lk[0] - c.x, vy = c.lk[1] - c.y, vz = c.lk[2] - c.z, D = Math.hypot(vx, vy, vz) || 1, H = Math.hypot(vx, vz) || 1, T = Math.tan(c.fov * RAD / 2) * D; let s = 0; for (const e of EDGE) if (free(c.x, c.y, c.z, c.lk[0] - vz / H * e[0] * T, c.lk[1] + e[1] * T, c.lk[2] + vx / H * e[0] * T, D * .6) < .999) s += .1; return s; };
      const pane = (c, f) => { const ig = n.coll ? [n.coll] : []; for (let i = 0; i < 4; i++) { const r = F.ray(f[0], f[1], f[2], c.x - f[0], c.y - f[1], c.z - f[2], Math.hypot(c.x - f[0], c.y - f[1], c.z - f[2]), { ignore: ig }); if (!r) return 0; if (r.c && r.c.surf === 'glass') return .45; ig.push(r.c); } return 0; };
      /* a wall in between: as close as the wall allows */ let best = null, bs = -99; cand.forEach((c, i) => { const f = c.from || [h.x, h.y, h.z]; let s = 1 - crowd(c, f, i < own) - i * .03; if (s <= bs) return; const t = free(f[0], f[1], f[2], c.x, c.y, c.z); if (t < .999) { const k = Math.max(.35, t * .86); c.x = f[0] + (c.x - f[0]) * k; c.y = f[1] + (c.y - f[1]) * k; c.z = f[2] + (c.z - f[2]) * k; c.fov += 8; s -= .05 + (1 - t) * .4; if (s <= bs) return; } s -= 1 - face(c); if (s <= bs) return; s -= pane(c, f); if (s <= bs) return; s -= edge(c); if (s > bs) { bs = s; best = c; } }); if (!best) return;
      const v = [best.lk[0] - best.x, best.lk[1] - best.y, best.lk[2] - best.z], push = .05; this.shot({ pos: [best.x, best.y, best.z], look: best.lk, fov: o.fov || best.fov, to: { pos: [best.x + v[0] * push, best.y + v[1] * push, best.z + v[2] * push], look: best.lk, fov: (o.fov || best.fov) - 1 }, dur: 5, ease: 'lin' });
    },
    async fade(v, sec) { const p = fade(v, sec); await this.upTo(p, (sec || 0) + 1); if (v) this.A.black = true; else this.A.black = false; },
    /* set the clock forward to hour h (short black picture) unless it is already about that time */
    async clock(h, o) { const df = Math.abs(((G.hour - h + 36) % 24) - 12); if (df < (o && o.tol || .12)) return; const was = this.A.black; if (!was) await this.fade(1, .35); const back = ((h - G.hour) + 24) % 24; if (this.A.replay && back > 12) G.setHour(h); else G.skipTo(h); await this.wait(.25); if (!was) await this.fade(0, .45); },
    freezeClock() { G.clockStop++; this.onEnd(() => { G.clockStop = Math.max(0, G.clockStop - 1); }); },
    teleport(q, keep) { BY.player.teleport(pos(q), keep); },

    /* ---- map ---- */
    /* blip on the map (and route). target may move. returns {remove(), set(target)} */
    blip(id, target, o) { const a = this.A; id = id || 'm' + (a.bn = (a.bn || 0) + 1); o = Object.assign({ color: 'yellow' }, o); const b = { id, t: target, o, gone: false, x: 1e9, y: 0, z: 0, set(q) { b.t = q; b.x = 1e9; b.up(); }, up() { if (b.gone) return; const p = pos(b.t); if (!p || Math.abs(p.x - b.x) + Math.abs(p.y - b.y) + Math.abs(p.z - b.z) < .12) return; const mv = p.goto || p.isVehicle; if (mv && b.x < 1e8 && b.fo === p) return; b.fo = mv ? p : null; b.x = p.x; b.y = p.y; b.z = p.z; const w = mv ? { follow: p, x: p.x, y: p.y, z: p.z } : { x: p.x, y: p.y, z: p.z }; hud('blip', id, Object.assign({}, w, o, { marker: undefined })); if (o.marker) hud('marker', id, Object.assign({}, w, { r: o.marker, color: o.color })); else if (o.arrow) hud('marker', id, Object.assign({}, w, { arrow: true, color: o.color })); }, remove() { if (b.gone) return; b.gone = true; hud('blip', id, null); if (o.marker || o.arrow) hud('marker', id, null); const i = a.move.indexOf(b); if (i >= 0) a.move.splice(i, 1); } }; b.up(); a.move.push(b); this.stepEnd(() => b.remove()); return b; },
    /* walk (or ride) to a place. o {r, text, color, label, dy, vehicle:'only'|'no', marker:false, still:true, hint, timeout} -> true (or false after timeout) */
    async go(target, o) {
      o = o || {}; const r = o.r || 1.3; if (o.text) this.objective(o.text); const b = this.blip(null, target, { color: o.color || 'yellow', label: o.label || '', route: o.route !== false, marker: o.marker === false ? 0 : Math.max(.7, Math.min(1.4, r * .8)) }); this.want({ kind: 'go', to: target, r, dy: o.dy || 1.7, hint: o.hint, vehicle: o.vehicle });
      const L = BY.player, ok = await this.until(() => near(target, r, o.dy) && (o.vehicle === 'only' ? L.state === 'vehicle' : o.vehicle === 'no' || o.still ? L.state === 'walk' || L.state === 'seat' : true) && (!o.still || L.speed < 1.2) && L.state !== 'down', o.timeout); b.remove(); this.A.want = null; if (ok) uis('marker'); return ok;
    },
    /* wait until the player used an interactable: its id, its type or a test fn(it). Shows the nearest one on the map */
    async use(what, o) {
      o = o || {}; const f = typeof what === 'function' ? what : it => it.id === what || it.type === what, list = BY.rt.uses.filter(f), n = o.n || 1; if (o.text) this.objective(o.text); let b = null; const nearest = () => { const p = PB(); let m = null, d = 1e9; for (const u of list) { const q = Math.hypot(u.x - p.x, (u.y - p.y - .9) * 3, u.z - p.z); if (q < d) { d = q; m = u; } } return m; }; if (list.length) b = this.blip(null, nearest, { color: o.color || 'yellow', label: o.label || '', route: true }); this.want({ kind: 'use', test: f, list, hint: o.hint });
      let hits = [], off = BY.on('use', q => { if (q && q.it && f(q.it)) hits.push(q.it); }); this.stepEnd(off); const ok = await this.until(() => hits.length >= n, o.timeout); off(); if (b) b.remove(); this.A.want = null; return ok ? hits[hits.length - 1] : null;
    },
    /* something to do at a place, only for this mission. o {label, hold, text, y, r, fn, can, blip} resolves when done ; .spot() makes one that stays until removed */
    spot(at, o) { const p = pos(at), it = BY.rt.addUse({ id: 'mis_' + (this.A.un = (this.A.un || 0) + 1) + '_' + this.A.id, type: 'mission', x: p.x, y: p.y + (o.y === undefined ? 1.05 : o.y), z: p.z, r: o.r || 1.4, label: o.label, hold: o.hold || 0, prio: o.prio === undefined ? .6 : o.prio, deep: 9, fn: o.fn, can: o.can, it: null }); let gone = false; const A0 = this.A, s = { it, n: 0, remove() { if (gone) return; gone = true; const i = A0.spots.indexOf(it); if (i >= 0) A0.spots.splice(i, 1); BY.rt.removeUse(it); if (s.b) s.b.remove(); } }; A0.spots.push(it); it.done = () => { s.n++; if (o.fn) o.fn(s); }; if (o.blip !== false) s.b = this.blip(null, { x: p.x, y: p.y, z: p.z }, { color: o.color || 'green', label: o.label, route: !!o.route, marker: o.marker }); this.stepEnd(() => s.remove()); return s; },
    async interact(at, o) { if (o.text) this.objective(o.text); const s = this.spot(at, Object.assign({ route: true }, o)); this.want({ kind: 'use', test: it => it === s.it, list: [s.it], hint: o.hint }); const ok = await this.until(() => s.n > 0, o.timeout); s.remove(); this.A.want = null; return !!ok; },

    /* ---- people ---- */
    /* the actor with this cast id: the one already there, or a new one at the place */
    actor(id, at, o) {
      const a = this.A; let n = a.cast[id]; if (n && !n.gone && !n.removed) return n; o = o || {}; const c = castOf(o.as || id) || {}, p = at ? pos(at) : { x: PB().x + 1, y: PB().y, z: PB().z, ry: 0 }, pre = a.pre && a.pre.castId === id && !goneN(a.pre) ? a.pre : null, host = pre ? null : borrow(id); if (pre) { a.pre = null; n = pre; } else if (host) n = host; else n = spawnNpc(Object.assign({ ai: 'script', hp: 100 }, c, { id: 'story_' + id }, o, { x: p.x, y: p.y, z: p.z, ry: o.ry !== undefined ? o.ry * RAD : p.ry || 0 }));
      n.misHost = host ? id : null; n.misOwn = !host; if (host && n.maxHp) n.hp = n.maxHp; if (host && n.act && n.stop && !n.down) n.stop(); claim(n); n.castId = id; if (!n.name && c.name) n.name = c.name; if (!n.seed) n.seed = c.seed; n.protect = o.protect !== undefined ? o.protect : c.team === 'friend' || c.team === 'staff'; n.hitN = 0; a.cast[id] = n; if ((pre || host) && at && (o.put || dist(n, p) > 3.5 || Math.abs(n.y - p.y) > 1.5)) { place3(n, p); if (p.ry !== undefined) n.face(BY.yawOf(p.ry)); } this.onEnd(() => { if (a.cast[id] === n) delete a.cast[id]; letGo(n); }); return n;
    },
    actorOf(id) { return this.A.cast[id] || null; },
    drop(id, now) { const a = this.A, n = typeof id === 'string' ? a.cast[id] : id; if (!n) return; for (const k in a.cast) if (a.cast[k] === n) delete a.cast[k]; letGo(n, now); },
    spawn(o) { const p = pos(o.at || o), c = o.who ? castOf(o.who) : null, h = o.who && !o.copy && !Object.keys(this.A.cast).some(k => this.A.cast[k].misHost === o.who) ? borrow(o.who) : null; if (h) { h.misHost = o.who; h.misOwn = false; h.castId = o.who; h.hitN = 0; if (h.maxHp) h.hp = h.maxHp; claim(h); place3(h, p); if (p.ry !== undefined || o.ry !== undefined) h.face(BY.yawOf(o.ry !== undefined ? o.ry : p.ry)); this.onEnd(() => letGo(h)); return h; } const n = spawnNpc(Object.assign({ ai: 'script', hp: 100, role: 'student' }, c, o, { x: p.x, y: p.y, z: p.z, ry: o.ry !== undefined ? o.ry : p.ry || 0 })); if (!n.name && o.name) n.name = o.name; n.misOwn = true; n.misHost = null; this.onEnd(() => letGo(n)); return n; },
    /* wait for a walking person, at most sec; puts him there if he got stuck */
    async walk(n, to, o) { o = o || {}; const p = pos(to), r = await this.upTo(n.goto(p, Object.assign({ r: .35, timeout: (o.sec || 15) + 2 }, o)), o.sec || 15); if (!r && (this.skipping || o.force) && !n.down) { place3(n, p); } if (o.face) n.face(o.face); else if (p.ry !== undefined && o.turn !== false) n.face(BY.yawOf(p.ry)); return r; },
    put(n, at) { const p = pos(at); place3(n, p); if (p.ry !== undefined) n.face(BY.yawOf(p.ry)); },
    /* go to a person and talk (E). o {text, label, r: also start when that close, hint} */
    async meet(n, o) {
      o = o || {}; if (o.text) this.objective(o.text); const b = this.blip(null, n, { color: o.color || 'blue', label: n.name || '', route: o.route !== false, arrow: true }); let hit = false; const old = n.onUse; n.onUse = { label: o.label || '跟' + (n.name || '他') + '講話', use: () => { hit = true; } }; this.stepEnd(() => { n.onUse = old || null; }); this.want({ kind: 'talk', npc: n, use: () => { hit = true; }, hint: o.hint });
      const ok = await this.until(() => hit || (o.r && near(n, o.r)), o.timeout); n.onUse = old || null; b.remove(); this.A.want = null; if (ok && n.face && !n.sitting) n.face(BY.player); return !!ok;
    },
    /* several people or things in any order. list [{n: npc | at: place, label, color, icon, text, hold, r, run: async (M, e) => {}, done}] ; o {text | text(left), min: enough when so many are done} */
    async visit(list, o) {
      o = o || {}; const all = list.length, need = o.min || all; let hit = null; const set = e => { if (e.done || e.on) return; e.on = true; const nm = e.label || e.n && e.n.name || ''; if (e.n) { e.old = e.n.onUse; e.n.onUse = { label: e.use || '跟' + nm + '講話', hold: e.hold || 0, can: e.can, use: () => { if (!hit) hit = e; } }; e.b = this.blip(null, e.n, { color: e.color || 'blue', label: nm, route: !!e.route, arrow: true }); } else e.s = this.spot(e.at, { label: e.use || nm, hold: e.hold, r: e.r, y: e.y, can: e.can, color: e.color || 'green', marker: e.marker, route: !!e.route, prio: e.prio, fn: () => { if (!hit) hit = e; } }); };
      const unset = e => { if (!e.on) return; e.on = false; if (e.n) { e.n.onUse = e.old || null; if (e.b) e.b.remove(); } else if (e.s) e.s.remove(); }; this.stepEnd(() => list.forEach(unset)); const txt = () => { const t = typeof o.text === 'function' ? o.text(list.filter(e => !e.done)) : o.text; if (t) this.objective(t); };
      while (list.filter(e => e.done).length < need) { list.forEach(set); txt(); const nx = list.filter(e => !e.done); this.want(nx[0].n ? { kind: 'talk', npc: nx[0].n, hint: o.hint, use: () => { hit = nx[0]; } } : { kind: 'use', test: it => nx.some(e => e.s && e.s.it === it), list: nx.filter(e => e.s).map(e => e.s.it), hint: o.hint }); hit = null; if (!await this.until(() => hit, o.timeout)) return false; const e = hit; list.forEach(unset); this.A.want = null; if (e.n && e.n.face && !e.n.sitting) e.n.face(BY.player); if (e.run) await e.run(this, e); if (e.done !== false) e.done = true; else e.done = undefined; if (o.each) o.each(e, list.filter(q => q.done).length); } return true;
    },
    /* n runs along the way (list of places), round and round, and gets tired. The player wins by getting close: catchR, or grabR together with the attack key, or by knocking him down.
       o {text, catchR, grabR, tired: seconds until he slows down, fast, slow, lose:{dist, sec, why}, onWay(i,n), hint} -> 'caught' | 'down' */
    async chase(n, way, o) {
      o = Object.assign({ catchR: .95, grabR: 1.75, tired: 42, fast: 4.3, slow: 3.3, lose: { dist: 34, sec: 9, why: TX.lost(n.name || '他') } }, o); if (o.text) this.objective(o.text); this.blip(null, n, { color: 'red', label: n.name || '', route: true, arrow: true }); let i = 0, st = 0, cool = 0, t = 0, far = 0, stun = 0, res = null, tok = 0; const M = this;
      this.stepEnd(BY.on('npc_hit', q => { if (q === n && !stun) { stun = 1.5; st = 0; tok++; if (n.stop) n.stop(); M.sfx('ouch', n); } })); this.want({ kind: 'chase', npc: n, hint: o.hint, win: () => { res = 'caught'; } });
      await this._wait(dt => {
        t += dt; if (res) return true; if (n.down) { res = 'down'; return true; } const d = dist(n, PB()), dy = Math.abs(n.y - PB().y), L = BY.player; if (dy < 1.3 && (d < o.catchR || d < o.grabR && BY.input.pressed('attack') && L.state === 'walk')) { res = 'caught'; return true; }
        const total = d + dy * 5; if (total > o.lose.dist) { far += dt; if (far > o.lose.sec) { res = 'lost'; return true; } } else far = Math.max(0, far - dt * 2); if (stun > 0) { stun -= dt; if (stun <= 0) { stun = 0; st = 0; } return false; } cool -= dt;
        /* rubber band: far ahead he looks back and jogs, with the player on his heels he runs */
        const v = BY.clamp((t > o.tired ? o.slow : o.fast) + (d < 3 ? .25 : d > 14 ? -1.1 : 0), 2.2, 6); if (n.go) n.go.v = v;
        if (st === 0 && cool <= 0) { st = 1; cool = .3; const my = ++tok, q = pos(way[i % way.length]); if (o.onWay) o.onWay(i, n); Promise.resolve(n.goto(q, { run: true, v, r: 1.1, timeout: 22, face: false, keys: o.keys })).then(() => { if (my === tok) { st = 0; i++; } }, () => { if (my === tok) { st = 0; i++; } }); } return false;
      });
      tok++; if (n.stop) n.stop(); this.A.want = null; if (res === 'lost') this.fail(o.lose.why); return res;
    },
    /* a function called every frame (dt) until the end of the stage ; an own thing under the crosshair: fn(eye,dir) -> null | {label,use,hold,why,score} */
    tick(fn) { const w = { fn: () => { if (fn(G.dt) === false) w.dead = true; return false; }, why: '', all: false, dead: false, stop() { w.dead = true; } }; this.A.watch.push(w); return w; },
    focus(fn) { const l = this.A.focus || (this.A.focus = []); l.push(fn); this.stepEnd(() => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }); },
    /* a fight. list of people; resolves when all are beaten. o {text, attack:true, flee:true, max: number who attack at the same time} */
    async fight(list, o) {
      o = o || {}; if (o.text) this.objective(o.text); const L = list.map(n => ({ n, out: false, b: this.blip(null, n, { color: 'red', label: n.name || '' }) })), off1 = BY.on('npc_down', n => { const q = L.find(e => e.n === n); if (q && !q.out) { q.out = true; q.b.remove(); G.stat('beaten', 1); if (o.onOut) o.onOut(n, L.filter(e => !e.out).length); G.after(o.stay || 2.4, () => { if (n.gone || n.removed) return; if (n.calm) n.calm(); if (o.flee !== false && n.flee) n.flee(BY.player, 12); }); } }); this.stepEnd(off1); let k = 0;
      this.want({ kind: 'fight', list, alive: () => L.filter(e => !e.out).map(e => e.n), hint: o.hint }); const max = o.max || 3; let t = 0; await this._wait(dt => { t -= dt; if (t <= 0 && o.attack !== false) { t = .5; const al = L.filter(e => !e.out && !e.n.down); let act = al.filter(e => e.on).length; for (const e of al) if (!e.on && act < max) { e.on = true; act++; if (e.n.attack) e.n.attack(BY.player); } } for (const e of L) if (!e.out && (e.n.gone || e.n.removed || e.n.hp <= 0 && e.n.down)) { e.out = true; e.b.remove(); } k = L.filter(e => !e.out).length; return k === 0; }); off1(); this.A.want = null;
    },

    /* ---- things ---- */
    give(w, n) { const had = BY.combat && BY.combat.has && BY.combat.has(w); combat('give', w, n); return had; }, lend(w, n) { const had = BY.combat && BY.combat.has && BY.combat.has(w); combat('give', w, n); if (!had) this.onEnd(() => combat('take', w)); },
    item(n, k) { if (BY.items && BY.items.add) { BY.items.add(n, k || 1); } }, count(n) { return BY.items && BY.items.count ? BY.items.count(n) || 0 : 0; }, take(n, k) { if (BY.items && BY.items.remove) BY.items.remove(n, k || 1); },
    pickup(o) { const p = pos(o.at || o), q = Object.assign({}, o, { x: p.x, y: p.y + (o.dy || 0), z: p.z }); const k = BY.rt.pickup(q); this.onEnd(() => { if (!k.gone) k.remove(); }); return k; },
    /* carry something in both hands. o {label, slow, item, make() -> Object3D, fragile, onDrop(kind), locked}. returns {state:'held'|'ground'|'done', put(), drop(), obj} */
    carry(item, o) {
      o = Object.assign({ label: '東西', slow: .22 }, o); const a = this.A, L = BY.player, c = { item, o, state: 'none', drops: 0, bash: 0, pk: null, b: null, t: 0 }; a.carry = c; const M = this;
      const hold = () => { c.state = 'held'; c.t = G.t; combat('hold', item); L.carry = { name: item, slow: o.slow }; if (c.b) { c.b.remove(); c.b = null; } if (c.old !== undefined) { M.objective(c.old); c.old = undefined; } BY.emit('carry', item, true); };
      const free = () => { if (L.carry && L.carry.name === item) L.carry = null; combat('hold', null); BY.emit('carry', item, false); };
      c.drop = (kind, v) => { if (c.state !== 'held') return; free(); c.state = 'ground'; c.drops++; const b = PB(), f = L.fwd(), sp = v || 0, P = BY.phys; let d = .55 + sp * .42; const r = P.ray(b.x, b.y + .9, b.z, f[0], 0, f[1], d + .3, null); if (r) d = Math.max(0, r.t - .3); let x = b.x + f[0] * d, z = b.z + f[1] * d; const g = P.groundAt(x, z, b.y + .7, .1); let y = g ? g.y : b.y; if (kind !== 'put') { c.bash += sp ? 1 : .4; sfx('drop', { x, y, z }); if (BY.gfx.particles) BY.gfx.particles.burst('dust', [x, y + .05, z], [0, 1, 0], 6); } const s = standAt({ x, y, z }); if (Math.abs(s.y - y) < .3) { x = s.x; z = s.z; y = s.y; } c.x = x; c.y = y; c.z = z; c.pk = BY.rt.pickup({ id: 'carry_' + item, item, x, y: y + (o.lift || 0), z, label: o.label, obj: o.make ? o.make() : undefined, ry: L.yaw, sh: .3, take: () => { if (c.state !== 'ground') return false; c.pk = null; sfx('pick'); hold(); if (o.onPick) o.onPick(c); } }); if (c.old === undefined) c.old = a.obj; M.objective(TX.carryBack(o.label)); c.b = M.blip(null, { x, y, z }, { color: 'green', label: o.label, route: true }); if (o.onDrop) o.onDrop(kind, c); };
      c.put = () => { if (c.state === 'held') free(); if (c.pk) { c.pk.remove(); c.pk = null; } if (c.b) c.b.remove(); if (c.old !== undefined) { c.old = undefined; } c.state = 'done'; if (a.carry === c) a.carry = null; }; c.hold = hold; hold(); if (!a.carryTold && !o.quiet) { a.carryTold = 1; this.help(TX.carryHelp(o.label), 6); } this.onEnd(() => c.put()); return c;
    },
    vehicle(o) { if (!BY.vehicles || !BY.vehicles.spawn) return null; const p = pos(o.at || o), v = BY.vehicles.spawn(Object.assign({}, o, { x: p.x, y: p.y, z: p.z, ry: o.ry !== undefined ? o.ry : p.ry || 0 })); if (v) this.onEnd(() => { try { if (BY.vehicles.current === v && v.exit) v.exit(); if (v.remove && !v.removed) v.remove(); } catch (e) { G.report('vehicle.remove', e); } }); return v; },

    /* ---- clocks and bars ---- */
    timer(sec, o) { o = o || {}; const t = { left: sec, len: sec, run: true, o, stop() { t.run = false; t.dead = true; hud('timer', null); }, add(s) { t.left = Math.max(0, t.left + s); }, hold(v) { t.run = !v; }, end: false }; this.A.timers.push(t); hud('timer', sec, { label: o.label || '' }); this.stepEnd(() => t.stop()); return t; },
    /* both may be called every frame: only changes reach the HUD, the clean-up is registered once per stage */
    _show(kind, id, off) { const l = this.A.shown || (this.A.shown = {}), k = kind + id; let b = l[k]; if (off) { if (b) b.off(); return null; } if (!b) { b = l[k] = { v: NaN, c: '', t: '', off() { delete l[k]; hud(kind, id, null); } }; this.stepEnd(() => { if (l[k] === b) b.off(); }); } return b; },
    bar(id, o) { const b = this._show('bar', id, !o); if (!b) return; const v = Math.round(o.value * 250); if (v === b.v && o.color === b.c && o.label === b.t) return; b.v = v; b.c = o.color; b.t = o.label; hud('bar', id, o); },
    /* text null = away. o {label, icon} */
    counter(id, t, o) { const b = this._show('counter', id, t === null || t === undefined || t === ''); if (!b || b.t === t) return; b.t = t; hud('counter', id, t, o); },

    /* ---- the world ---- */
    law(o) { if (!BY.law) return; if (o === false) { const was = BY.law.off; BY.law.off = true; this.onEnd(() => { BY.law.off = was; }); } else if (typeof o === 'number') { if (BY.law.set) BY.law.set(o); } else if (o === true) BY.law.off = false; }, get stars() { return BY.law ? BY.law.stars || 0 : 0; },
    crime(type, o) { const b = PB(); if (BY.law && BY.law.crime) BY.law.crime(type, Object.assign({ x: b.x, y: b.y, z: b.z, by: 'player' }, o)); },
    lock(id, v) { const d = typeof id === 'object' ? id : BY.rt.door(id); if (!d) return; const was = d.locked; d.locked = v !== false; if (d.locked && d.isOpen) d.set(false, { force: true }); this.onEnd(() => { d.locked = was; }); }, open(id, v, o) { const d = typeof id === 'object' ? id : BY.rt.door(id); if (d) d.set(v !== false, Object.assign({ force: true, by: 'mission' }, o)); },
    crowd(k) { if (!BY.npc) return; const was = BY.npc.density; BY.npc.density = k; this.onEnd(() => { BY.npc.density = was; }); },
    lamps(v, z) { if (BY.gfx.setLamps) BY.gfx.setLamps(v, z); this.onEnd(() => { BY.emit('lamps_reset', z); if (BY.gfx.setLamps && !(BY.law && BY.law.lamps)) BY.gfx.setLamps(1, z); }); },
    weather(w) { const was = BY.gfx.weather || 'overcast'; if (BY.gfx.setWeather) BY.gfx.setWeather(w); this.onEnd(() => { if (BY.gfx.setWeather) BY.gfx.setWeather(was); }); },
    music(t, o) { aud('music', t, o || { fade: 1 }); if (t) this.onEnd(() => aud('music', null, { fade: 1.2 })); }, sfx(n, at, o) { const p = at ? pos(at) : null; return sfx(n, Object.assign(p ? { x: p.x, y: p.y + 1, z: p.z } : {}, o)); },
    slow(k) { BY.player.slow = k; this.onEnd(() => { BY.player.slow = 1; }); }
  });

  /* (_upT: npc.js moves somebody who has just got up from a chair back beside that chair, also after tp()) */
  const place3 = (n, p) => { if (n.tp) { if (n._upT) n._upT = null; n.tp(p); return; } if (n.stop) n.stop(); if (n.state === 'sit' && n.stand) n.stand(); n.x = p.x; n.y = p.y; n.z = p.z; if (p.ry !== undefined) n.yaw = BY.yawOf(p.ry); };
  /* the daily routine (crowd.js) must leave a person of a mission alone */
  const claim = n => { if (n && n.claim && !n.claimed) { n.claim('mission'); n.misClaim = true; } }, unclaim = n => { if (n && n.misClaim) { n.misClaim = false; if (n.release && !n.removed) n.release(); } };
  /* persons who live in the building all the time (desk lady, guards, room-mates) are borrowed for a mission instead of being doubled */
  const hosts = {}; MIS.host = (id, get, back, peek) => { hosts[id] = { get, back, peek }; };
  const goneN = n => !n || n.gone || n.removed;
  /* people who are no longer needed do not vanish before the player's eyes: they wander off and are removed when nobody looks */
  const retired = []; const kill = n => { if (goneN(n)) return; if (n.remove) n.remove(); n.gone = true; };
  const retire = n => { if (goneN(n)) return; n.protect = false; n.onUse = null; try { if (n.calm) n.calm(); if (n.stop && !n.down) n.stop(); } catch (e) { G.report('retire', e); } retired.push({ n, t: 0, go: false }); };
  const purge = () => { for (const r of retired.splice(0)) kill(r.n); };
  const inView = n => { const c = BY.cam.pos, dx = n.x - c.x, dz = n.z - c.z, d = Math.hypot(dx, dz); if (d > 42 || Math.abs(n.y - c.y + 1.6) > 6) return false; if (d < 1.5) return true; const a = Math.abs(BY.wrapPi(Math.atan2(dx, -dz) - BY.cam.yaw)); return a < 1.05 && BY.phys.los(c.x, c.y, c.z, n.x, n.y + 1.3, n.z, n.coll || null); };
  let retT = 0; const tickRetired = dt => { retT -= dt; if (retT > 0) return; retT = .5; for (let i = retired.length - 1; i >= 0; i--) { const r = retired[i], n = r.n; r.t += .5; if (goneN(n)) { retired.splice(i, 1); continue; } if (r.t > 1.5 && !inView(n) || r.t > 45) { kill(n); retired.splice(i, 1); continue; } if (r.t > 2.5 && !r.go && !n.down) { r.go = true; const q = BY.nav && BY.nav.ready && BY.nav.random(n.x, n.y, n.z, 16) || place(n.y > 5 ? 'corN3' : n.y > 2 ? 'corN2' : 'corN1'); if (n.goto) n.goto(q, { timeout: 40 }); } } };
  const byName = id => { const nm = CAST[id] && CAST[id].name, l = BY.npc && BY.npc.all; if (!nm || !l || id === 'me') return null; if (BY.npc.person) { let q = null; try { q = BY.npc.person(nm); } catch (e) { G.report('npc.person', e); } if (q && !q.removed) { if (q.gone && q.hide) q.hide(false); if (q.resident) { q.resident.in = false; if (q.resident.brain) q.resident.brain.left = 0; } if (!q.gone) return q; } } for (const n of l) if (n.name === nm && !n.isDouble && !n.gone && !n.removed && !String(n.id).startsWith('story_') && !String(n.id).startsWith('giver_')) return n; return null; };
  const borrow = id => { const h = hosts[id]; if (!h) return byName(id); try { const n = h.get(); return n && !n.gone && !n.removed ? n : null; } catch (e) { G.report('host ' + id, e); return null; } };
  /* a borrowed person goes back to his owner, an own one wanders off */
  const letGo = (n, now) => { if (!n) return; if (n.misHost) { const id = n.misHost; n.misHost = null; giveBack(n, id); } else if (n.misOwn) { if (now) kill(n); else retire(n); } };
  const giveBack = (n, id) => { if (n.removed) { const h = hosts[id]; if (h && h.back) { try { h.back(n); } catch (e) { G.report('host back', e); } } return; } { const h = hosts[id]; n.protect = false; n.onUse = null; n.god = false; if (n.carry) n.carry(null); if (n.look) n.look(null); if (n.calm) n.calm(); if (n.stop && !n.down) n.stop(); unclaim(n); if (h && h.back) { try { h.back(n); } catch (e) { G.report('host back', e); } } } };
  const peekHost = id => { const h = hosts[id]; try { if (h) return h.peek ? h.peek() : null; const nm = CAST[id] && CAST[id].name, q = BY.npc && BY.npc.person && nm && BY.npc.person(nm); return q && !goneN(q) ? q : q ? null : byName(id); } catch (e) { return null; } };

  /* ---- scene state ---- */
  function beginScene(a, o) { if (a.scene++) return; const L = BY.player; a.cut = 0; a.lastWho = null; a.skip = false; a.wasOff = BY.law ? BY.law.off : false; if (BY.law) BY.law.off = true; L.lock('scene'); L.sprinting = false; L.vx = L.vz = 0; if (G.state === 'play') G.setState('cutscene'); hud('letterbox', true); if (BY.gfx.fp && BY.gfx.fp.scene) BY.gfx.fp.scene.visible = false; UI.skip(0); BY.emit('scene', true); }
  function endScene(a, hard, rel) { if (!a.scene) return; if (!hard && --a.scene) return; a.scene = 0; BY.cam.release(hard ? 0 : rel); if (a.double) { const n = a.double; a.double = null; if (n.remove) n.remove(); } a.lastTo = null; if (BY.law) BY.law.off = a.wasOff; BY.player.unlock('scene'); hud('letterbox', false); hud('sub', null); if (BY.gfx.fp && BY.gfx.fp.scene) BY.gfx.fp.scene.visible = true; if (G.state === 'cutscene') G.setState('play'); UI.skip(-1); BY.input.clear(); BY.emit('scene', false); if (hard && a.black) { a.black = false; fade(0, .3); } }

  /* ================= 7. little screen layer (viewfinder, rhythm, credits … of the missions) ================= */
  const css = document.createElement('style'); css.textContent = `#mis{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:"Microsoft JhengHei","微軟正黑體","PingFang TC","Noto Sans TC",sans-serif;color:#fff;overflow:hidden}#mis *{box-sizing:border-box}#mis-skip{position:absolute;right:2.6vw;bottom:2.4vh;font-size:max(12px,1.5vh);letter-spacing:.08em;opacity:0;transition:opacity .4s;text-shadow:0 1px 3px #000}#mis-skip i{display:block;height:3px;margin-top:5px;background:rgba(255,255,255,.25);border-radius:2px;overflow:hidden}#mis-skip b{display:block;height:100%;width:0;background:#ffd23c}`; document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'mis'; root.innerHTML = '<div id="mis-skip"><span></span><i><b></b></i></div>'; const boot = () => { if (!root.parentNode && document.body) document.body.appendChild(root); }; boot();
  const UI = MIS.ui = {
    root, style(t) { css.textContent += t; }, el(html, cls) { boot(); const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html || ''; root.appendChild(d); return d; },
    _s: -1, skip(k) { const e = root.firstChild; if (!e || k === UI._s) return; UI._s = k; e.style.opacity = k < 0 ? 0 : k > 0 ? 1 : .62; if (k >= 0) { e.firstChild.textContent = TX.next + '　' + TX.skip; e.lastChild.firstChild.style.width = Math.round(k * 100) + '%'; } }
  };

  /* ================= 8. start points ================= */
  const giverAt = o => { const p = pos(o.start); return p; };
  function clearStarts(id) { const l = starts; starts = []; for (const s of l) { dropStart(s); const n = s.left; if (!n) continue; n.onUse = null; if (A && s.id === id && s.def.giver) { n.castId = s.def.giver; A.pre = n; } else retire(n); } }
  function dropStart(s) { hud('blip', 'start_' + s.id, null); hud('marker', 'start_' + s.id, null); if (s.npc && !s.host) { s.left = s.npc; } else if (s.npc) s.npc.onUse = null; s.npc = null; }
  const trigger = (s, talk) => {
    const o = s.def; if (A || G.state !== 'play' || BY.player.locked) return; if (BY.law && BY.law.stars > 0) { hud('help', TX.stars, 4); return; } if (BY.player.state === 'vehicle') { hud('help', TX.car, 3); return; } if (angryT[o.giver] > G.t) { hud('sub', CAST[o.giver] ? CAST[o.giver].name : '', pick(TX.angry), 3); return; }
    if (inHours(o)) { begin(o.id, {}); return; } const h = o.hours[0], t = hhmm(h); s.armed = false; BY.player.lock('mission_wait'); G.run(async q => { q.onEnd(() => BY.player.unlock('mission_wait')); const c = await q.of(ask([{ text: TX.waitGo(t), value: 1 }, { text: TX.waitNo, value: 0 }], { title: TX.wait(t) })); if (!c || A) return; await q.of(fade(1, .5)); G.skipTo(h + .02); hud('note', { title: t, text: pick(TX.waited), icon: 'clock', sec: 5 }); await q.wait(.5); fade(0, .6); await q.wait(.2); BY.player.unlock('mission_wait'); begin(o.id, {}); }, { name: 'mission wait' });
  };
  function scanStarts() {
    const b = PB(); if (G.state !== 'play') return; const l = ORDER.map(i => D[i]).filter(o => open(o) && o.start);
    for (const s of starts.slice()) if (l.indexOf(s.def) < 0) { dropStart(s); starts.splice(starts.indexOf(s), 1); }
    for (const o of l) {
      if (o.call && !S.called[o.id]) { if (starts.length === 0 && !BY.player.locked && !(BY.law && BY.law.stars) && !(BY.ui && BY.ui.any()) && BY.player.state !== 'vehicle') { callT += .25; if (callT >= (o.call.after || CFG.callAfter) && (!o.call.when || o.call.when())) { S.called[o.id] = 1; callT = 0; ring(o); } } continue; }
      let s = starts.find(q => q.id === o.id); const ok = inHours(o); if (!s) { const p = giverAt(o); s = { id: o.id, def: o, p, armed: armedStory && dist(p, b) > CFG.armR + .8 || Math.abs(p.y - b.y) > 2, npc: null, ok: null }; starts.push(s); }
      if (s.ok !== ok) { s.ok = ok; const c = CAST[o.giver] || {}; hud('blip', 'start_' + o.id, { x: s.p.x, y: s.p.y, z: s.p.z, color: ok ? 'yellow' : 'gray', icon: (c.name || o.title)[0], label: o.title + (ok ? '' : `（${hhmm(o.hours[0])} 開始）`), mission: o.id }); hud('marker', 'start_' + o.id, { x: s.p.x, y: s.p.y, z: s.p.z, r: CFG.markerR, color: ok ? 'yellow' : 'gray' }); }
      /* the giver himself stands there while somebody can see him */
      if (s.npc && goneN(s.npc)) { s.npc = null; s.host = false; } const hn = o.giver && !o.giverAt && !o.alone ? peekHost(o.giver) : null; if (hn && !s.npc && dist(hn, s.p) < 4.5 && Math.abs(hn.y - s.p.y) < 2) { s.npc = hn; s.host = true; hn.onUse = { label: '找' + CAST[o.giver].name, use: () => trigger(s, true) }; }
      if (o.giver && !o.alone && CAST[o.giver] && (o.giverAt || !hosts[o.giver] && !hn)) { const dd = Math.hypot(s.p.x - b.x, (s.p.y - b.y) * 3, s.p.z - b.z); if (!s.npc && dd < CFG.giverDist) { const q = o.giverAt && o.giverAt !== o.start ? pos(o.giverAt) : behind(s.p); s.npc = spawnNpc(Object.assign({ ai: 'idle' }, CAST[o.giver], { id: 'giver_' + o.giver, x: q.x, y: q.y, z: q.z, ry: q.ry })); s.npc.castId = o.giver; s.npc.misOwn = true; s.npc.onUse = { label: '找' + CAST[o.giver].name, use: () => trigger(s, true) }; } else if (s.npc && !s.host && dd > CFG.giverDist + 10) { kill(s.npc); s.npc = null; } }
    }
    armedStory = true;
  }
  const behind = p => { const a = p.ry || 0, q = standAt({ x: p.x + Math.sin(a) * 1.0, y: p.y, z: p.z + Math.cos(a) * 1.0 }); return { x: q.x, y: q.y, z: q.z, ry: Math.atan2(p.x - q.x, p.z - q.z) }; };
  function ring(o) { const c = o.call, w = whoIs(c.from || o.giver); G.run(async s => { const p = phone('call', { from: w.name, lines: c.lines.map(l => Array.isArray(l) ? { who: whoIs(l[0]).name, text: l[1], sec: lineSec(l[1]) } : { who: w.name, text: l, sec: lineSec(l) }) }); if (p && p.then) await s.of(p); else hud('note', { title: w.name, text: c.lines.map(l => Array.isArray(l) ? l[1] : l).join(' '), icon: w.name, sec: 9 }); }, { name: 'mission call' }); }

  /* ================= 9. system ================= */
  BY.use.on('mission', { label: it => it.label, can: it => { if (it.can) return it.can(it); return true; }, use: it => { if (it.done) it.done(); } });
  /* a spot is also a place to stand on: whoever stands in it gets the prompt without having to look down at the point itself */
  const spotUse = () => { const it = spotF.it; if (it && it.enabled && it.done) it.done(); }, spotF = { it: null, label: '', why: null, hold: 0, score: 0, use: spotUse };
  if (BY.rt.addFocus) BY.rt.addFocus((eye, dir) => {
    if (!A || !A.spots.length || A.scene) return null; const b = PB(), dl = Math.hypot(dir.x, dir.z) || 1; let best = null, bs = 1e9;
    for (const it of A.spots) { const dx = it.x - b.x, dz = it.z - b.z, d = Math.hypot(dx, dz), y = it.y - b.y; if (d > CFG.spotR || y < -.4 || y > 2.2 || !it.enabled) continue; const c = d > .35 ? (dx * dir.x + dz * dir.z) / (d * dl) : 1; if (c < -.35) continue; const s = .3 + d * .9 + (1 - c) * .4 - (it.prio || 0); if (s < bs) { bs = s; best = it; } }
    if (!best) return null; const w = best.can ? best.can(best) : true; if (w === false) return null; spotF.it = best; spotF.label = typeof best.label === 'function' ? best.label(best) : best.label; spotF.why = typeof w === 'string' ? w : null; spotF.hold = best.hold || 0; spotF.score = bs; return spotF;
  });
  BY.on('ready', () => { cache.clear(); boot(); }); BY.rt.addFocus((eye, dir) => { const l = A && A.phase === 'run' && A.focus; if (!l || !l.length) return null; let b = null; for (const f of l) { const q = f(eye, dir); if (q && (!b || q.score < b.score)) b = q; } return b; }); BY.on('stars', (n, o) => { if (A && A.phase === 'run') { A.st.stars = Math.max(A.st.stars, n); if (n > o) A.st.gained = (A.st.gained || 0) + 1; } });
  BY.on('hurt', n => { if (A && A.phase === 'run') A.st.hurt += n; }); BY.on('busted', () => { if (A && A.phase === 'run' && !A.def.busted) { A.st.busts++; fail(TX.busted, 'busted'); } }); BY.on('player_dead', () => { if (A && A.phase === 'run') fail(TX.dead, 'dead'); });
  BY.on('npc_hit', (n, i) => { if (!n || !i || i.by !== 'player' && i.by !== BY.player) return; for (const s of starts) if (s.npc === n) { if ((angryT[s.def.giver] || 0) < G.t) hud('sub', n.name, pick(TX.angry), 3); angryT[s.def.giver] = G.t + CFG.angry; } if (!A || A.phase !== 'run' || !n.protect) return; A.st.hits++; n.hitN = (n.hitN || 0) + 1; if (n.hitN < CFG.beatHits && !n.down) hud('sub', n.name, TX.hurt[(n.hitN - 1) % TX.hurt.length], 2.2); else fail(TX.beaten(n.name)); });
  BY.on('npc_down', (n, by) => { if (A && A.phase === 'run' && n && n.protect && (by === 'player' || by === BY.player)) fail(TX.beaten(n.name)); });
  BY.on('dev_mission', id => { G.after(.1, () => { if (A) { stop(A); A = null; } const q = BY.q.get('stage'); begin(id, { force: true, stage: q ? +q : 0 }); }); });
  /* a new game: the story begins by itself (the development page only with &story=1) */
  BY.on('start', slot => { if (slot || S.done[ORDER[0]] || A) return; if (BY.q.get('start') !== null && BY.q.get('story') === null) return; const f = ORDER.find(i => D[i].auto); if (f) G.after(.05, () => begin(f, { force: true })); });

  let skipT = 0;
  G.system('missions', 60, {
    reset() { if (A) { const a = A; stop(a); A = null; } clearStarts(); S.done = {}; S.called = {}; S.tries = {}; resume = null; angryT = {}; callT = 0; scan = 0; armedStory = true; if (BY.gfx && BY.gfx.fx) BY.gfx.fx.gray = 0; purge(); for (const n of [...dummies]) n.remove(); },
    save() { return { done: S.done, called: S.called, tries: S.tries, active: A && A.phase === 'run' && A.snap && !A.replay ? { id: A.id, snap: A.snap } : null }; },
    load(o) { S.done = o.done || {}; S.called = o.called || {}; S.tries = o.tries || {}; resume = o.active && D[o.active.id] ? o.active : null; },
    update(dt) {
      if (dummies.size) tickDummies(dt); if (retired.length) tickRetired(dt); if (resume && G.state === 'play') { const r = resume; resume = null; if (begin(r.id, { snap: r.snap, force: true })) { stop(A); again(A); } return; }
      const a = A; if (!a) { scan -= dt; if (scan <= 0) { scan = .25; scanStarts(); } const b = PB(), L = BY.player; for (const s of starts) { const d = Math.abs(s.p.y - b.y) < 1.3 ? dist(s.p, b) : 9; if (!s.armed) { if (d > CFG.armR + .5) s.armed = true; } else if (d < CFG.armR && !L.locked && (L.state === 'walk' || L.state === 'vehicle')) { s.armed = false; trigger(s); break; } } return; }
      if (a.phase !== 'run') return; const I = BY.input;
      if (a.scene) { if (I.pressed('interact') || I.pressed('ui_ok') || I.pressed('attack')) a.next = true; if (I.down('interact')) { skipT += dt; if (skipT >= CFG.skipHold) { a.skip = true; a.next = true; } } else skipT = 0; UI.skip(BY.sat((skipT - .15) / (CFG.skipHold - .15))); for (const t of a.timers) if (!t.hid) { t.hid = true; hud('timer', null); } return; }
      skipT = 0; a.t += dt; a.tw += dt; for (const w of a.watch) if (!w.dead) { let r = false; try { r = w.fn(); } catch (e) { G.report('failIf', e); w.dead = true; } if (r) { fail(typeof r === 'string' ? r : w.why); return; } }
      for (let i = a.timers.length - 1; i >= 0; i--) { const t = a.timers[i]; if (t.dead) { a.timers.splice(i, 1); continue; } if (!t.run) continue; const o = Math.ceil(t.left); t.left -= dt; const n = Math.ceil(t.left); if (n !== o || t.hid) { t.hid = false; hud('timer', Math.max(0, t.left), { label: t.o.label || '', warn: t.o.warn || 10 }); } if (t.left <= 0) { t.left = 0; t.run = false; t.end = true; hud('timer', null); if (t.o.fail) { fail(t.o.fail); return; } if (t.o.onEnd) { try { t.o.onEnd(t); } catch (e) { G.report('timer end', e); } } } }
      a.mt = (a.mt || 0) - dt; if (a.mt <= 0) { a.mt = .12; for (const b of a.move) b.up(); }
      /* carried thing: G puts it down, attack throws it, falling or mounting drops it */
      const c = a.carry; if (c && c.state === 'held') { const L = BY.player; if (L.state === 'down' || L.state === 'dead') c.drop('fall', .5); else if (L.state === 'vehicle' && !c.o.vehicle) c.drop('put'); else if (!L.locked && !c.o.locked && G.t - c.t > .3) { if (I.pressed('drop')) c.drop('put'); else if (I.pressed('attack') && L.state === 'walk') c.drop('throw', 3.2); } }
      if (a.want && a.want.hint && a.tw > CFG.hintAfter) { a.tw = -30; hud('help', a.want.hint, 9); }
    }
  });
})();
