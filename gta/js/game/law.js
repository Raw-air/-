/* 碧苑 — house rules and wanted stars: crimes, witnesses, search, hiding, alarms, curfew, timetable, 被記點 / 昏倒. (owner: law; contract in docs/GAME.md)   The people who enforce them: guards.js
   STATE
   BY.law.stars 0..5   .seen  a guard has you in sight   .search 0..1  (0 = seen or no stars … 1 = shaken off, the stars go out)   .searchLeft  seconds until then
         .mode   'calm' | 'warn' (a captain wants a word with you: stand still or walk to him) | 'chase' | 'search'
         .lkp    null | {x,y,z,t} last place where they know you were      .area null | {x,y,z,r} the circle they search (map)
         .hidden null | {kind:'wardrobe'|'cubicle'|'laundry'|'bed'|'room', label, known}      .grabbed null | {k:0..1, by}      .scene null | 'busted' | 'wasted'
         .notice {k:0..1, x,y,z, guard}  the most attentive guard who has not recognised you yet (stealth eye)
         .last   null | {key, no, name, how, t}  the last article you broke      .heat  points behind the stars
         .karma  -10..10 reputation      .demerits 記點      .curfew  true 23:00-06:00      .rollcall null | {t, len, checked, ok}      .lights bool (house lights)      .locked  exits sealed (4 stars)      .exits [{d: door, kind: 'front'|'yard'|'side'}]
         .guards [...]  see guards.js      .rules [{no, text}]  碧苑生活公約 for boards and the phone      .off = true  the whole law sleeps (missions); guards only walk their rounds
   CALLS
   BY.law.crime(type, {x,y,z, weight:1, victim:npc, by:npc|'player', force:true}) -> {key,name,seen,heard,told} | null
         type: a key of RULES below; other words are matched ('steal_bike', 'kick_machine', 'assault_guard' …). It counts when a guard sees it (at once), when a student tells (after some seconds), or when a guard
         hears it, comes and finds you there. force = counts in any case
   BY.law.noise({x,y,z, r:metres, kind, by})     something loud: guards in earshot come and look (alarm clock, can, bell …)
   BY.law.set(n[, why])  .add(n[, why])  .clear([why])      .busted({by, reason})  .wasted({reason})      .good(kind[, n[, text]])  a good deed: reputation up, suspicion down
   BY.law.alarm(kind[, {x,y,z,sec, by}])  'yard' | 'front' | 'fire'   ('fire' with by:'player' is also a crime)      .alarmOff(kind)      .hideIn(useItem)  climb into a wardrobe
   BY.law.allow(key|'all', true | seconds | false)   an exception for one article (permits, missions). A shorter time never cuts a longer one, false ends it. Time limits are saved ; 'curfew' for more than 400 s lasts until 06:00      .allowed(key)      .forbid(key, {x0,y0,z0,x1,y1,z1,name} | null)   an extra forbidden place
   BY.law.placeName(x,y,z)  「二樓西側走廊」      .indoor(x,y,z)      .ownRoom(x,y,z)      .setLights(on[, now])      .pa(text)  loudspeakers      .radio(name, text)  walkie-talkie subtitle
   EVENTS  'stars'(now, old, last)  'crime'({key,name,x,y,z,seen,heard,told})  'seen'(bool)  'escaped'(stars)  'warned'(guard)  'grab'(guard|null, result)  'busted'(info)  'busted_end'(info)  'wasted'(info)  'wasted_end'(info)
           'alarm'(kind, on)  'lights'(on)  'rollcall'(phase, result)  'curfew'(on)  'karma'(now, diff, why)  'hide'(hidden|null)  'inspection'(phase, result)
           info = {stars, fine, taken:[names], reason, by, count}.  'busted' / 'wasted' come at the beginning of the scene (fail missions there), '…_end' when the player is on his feet again */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, PL = BY.PLAN, P = BY.player, B = P.body, D2R = Math.PI / 180;
  const call = (o, f, ...a) => { if (o && typeof o[f] === 'function') { try { return o[f](...a); } catch (e) { G.report('law > ' + f, e); } } };
  const snd = (n, o) => call(BY.audio, 'play', n, o), pick = a => a[Math.floor(Math.random() * a.length)], hud = (f, ...a) => call(BY.hud, f, ...a), g2 = (f, ...a) => call(BY.guards, f, ...a);

  /* ================================================================ 碧苑生活公約 ================================================================
     no: article ; heat: points (see STEP) ; min: at least so many stars ; cap: this article alone never leads above that ; loud: metres on foot it is heard ; warn: a first offender is only told off ;
     tell: how likely a student who sees it reports it ; cool: seconds before the same thing counts again */
  const RULES = {
    absent: { no: 1, name: '晚點名未到', heat: 6, cap: 1, warn: 1, cool: 60 },
    curfew: { no: 2, name: '熄燈後遊蕩', heat: 10, cap: 2, warn: 1, tell: .06, cool: 25 },
    noise: { no: 3, name: '大聲喧嘩', night: '夜間喧嘩', heat: 9, cap: 2, loud: 17, warn: 1, tell: .15, cool: 8 },
    ride: { no: 4, name: '室內騎車', heat: 12, cap: 3, warn: 1, tell: .25, cool: 18 },
    kick: { no: 5, name: '腳踹公家機器', heat: 12, cap: 3, loud: 21, warn: 1, tell: .35, cool: 4 },
    vandal: { no: 5, name: '破壞公物', heat: 15, cap: 4, loud: 16, warn: 1, tell: .5, cool: 3 },
    theft: { no: 6, name: '順手牽羊', heat: 18, cap: 4, tell: .7, cool: 2 },
    biketheft: { no: 6, name: '亂騎別人的車', heat: 16, cap: 3, tell: .55, cool: 12 },
    brandish: { no: 7, name: '揮舞危險物品', heat: 10, cap: 2, warn: 1, tell: .12, cool: 20 },
    assault: { no: 8, name: '打架鬧事', heat: 17, cap: 4, loud: 9, tell: .75, cool: .9 },
    guard: { no: 9, name: '毆打幹部', heat: 30, min: 2, cap: 5, loud: 12, tell: .9, cool: 1.2 },
    resist: { no: 9, name: '拒絕配合落跑', heat: 9, cap: 3, cool: 6 },
    trespass: { no: 10, name: '擅闖管制區域', heat: 16, cap: 3, warn: 1, tell: .3, cool: 20 },
    yard: { no: 11, name: '深夜擅開曬衣場門', heat: 14, cap: 3, cool: 20 },
    front: { no: 12, name: '深夜擅開大門', heat: 14, cap: 3, cool: 20 },
    fire: { no: 13, name: '亂按火警警鈴', heat: 58, min: 2, cap: 4, tell: 1, cool: 30 },
    foam: { no: 13, name: '亂噴滅火器', heat: 14, cap: 3, loud: 12, warn: 1, tell: .4, cool: 6 },
    roof: { no: 14, name: '擅上屋頂', heat: 10, cap: 2, warn: 1, tell: .1, cool: 25 },
    climb: { no: 14, name: '攀爬欄杆', heat: 7, cap: 1, warn: 1, tell: .06, cool: 12 },
    contraband: { no: 15, name: '持有違禁品', heat: 14, cap: 3, tell: .15, cool: 20 },
    litter: { no: 16, name: '亂丟垃圾', heat: 5, cap: 1, warn: 1, tell: .05, cool: 12 },
    splash: { no: 17, name: '走廊潑水', heat: 8, cap: 3, warn: 1, tell: .25, cool: 5 },
    soap: { no: 17, name: '亂丟肥皂', heat: 8, cap: 2, warn: 1, tell: .2, cool: 6 },
    van: { no: 18, name: '擅開公務車', heat: 18, cap: 4, tell: .4, cool: 25 },
    hitrun: { no: 19, name: '騎車撞人', heat: 14, cap: 4, loud: 9, tell: .6, cool: 2 },
    harass: { no: 19, name: '騷擾同學', heat: 8, cap: 2, warn: 1, tell: .25, cool: 5 },
    drop: { no: 20, name: '高空拋物', heat: 11, cap: 3, loud: 10, warn: 1, tell: .3, cool: 6 },
    lights: { no: 21, name: '熄燈後開燈', heat: 6, cap: 1, warn: 1, cool: 30 }
  };
  for (const k in RULES) RULES[k].key = k;
  const TABLE = [[1, '晚點名（22:30）請在寢室門口站好，無故未到者登記。'], [2, '23:00 熄燈就寢，至隔日 06:00 前不得在寢室外逗留。上廁所、裝水除外，不要裝。'], [3, '保持安寧。唱歌請去交誼廳，唱不好請去更遠的地方。'], [4, '走廊、樓梯間及中庭嚴禁騎乘腳踏車與電動滑板車，請下車牽行。'], [5, '愛護公物。機器吃錢請登記退費，腳踹不會比較快。'], [6, '他人物品（含腳踏車）未經同意不得取用。'], [7, '不得揮舞掃把、水槍、滅火器等危險物品。'], [8, '嚴禁打架鬧事。有話好好講。'], [9, '請配合值勤幹部，叫你過來就過來。'], [10, '管理室、舍長室、中隊長室、輔導員室，非請勿入。'], [11, '曬衣場開放時間 06:00–23:00，其餘時間開門會觸動警報。'], [12, '大門門禁 23:00–06:00。逾時請自行面對教官。'], [13, '非火警不得按警鈴，滅火器不是玩具。'], [14, '屋頂、欄杆、車棚頂禁止攀爬。'], [15, '寢室禁用電鍋、電湯匙等高功率電器，亦不得飼養寵物（貓也是）。'], [16, '垃圾不落地，寶特瓶請踩扁。'], [17, '走廊不得潑水、丟肥皂。'], [18, '公務車未經核准不得駕駛。'], [19, '不得騷擾、衝撞同學。'], [20, '嚴禁自高樓拋擲物品，水球也算。'], [21, '熄燈後不得自行開燈。']].map(a => ({ no: a[0], text: a[1] }));
  /* words other modules use -> article */
  const WORDS = [[/guard|captain|officer|warden|幹部|教官/, 'guard'], [/fire_?(alarm|bell)|bell_?alarm|^fire$/, 'fire'], [/foam|exting/, 'foam'], [/bike.*(steal|theft|stole)|(steal|theft|stole).*(bike|vehicle|scooter)/, 'biketheft'], [/steal|theft|thief|rob|snatch|pickpocket/, 'theft'], [/hit_?and|hit_?run|run_?over|ram|collision/, 'hitrun'], [/assault|fight|punch|slap|beat|attack|brawl|hit|hurt/, 'assault'],
    [/ride|riding|indoor/, 'ride'], [/kick|machine|vending/, 'kick'], [/vandal|break|broke|smash|damage|crack|destroy|spray_?paint/, 'vandal'], [/brandish|weapon|arm/, 'brandish'], [/tres|intru|office|forbid/, 'trespass'], [/yard|laundry_?door|dry/, 'yard'], [/front|gate|main_?door|exit/, 'front'], [/roof/, 'roof'], [/climb|rail/, 'climb'], [/contra|cook|cat|pet|power/, 'contraband'], [/litter|trash|garbage/, 'litter'], [/soap|slip/, 'soap'], [/splash|water|wet|balloon/, 'splash'],
    [/van|car|truck/, 'van'], [/light|lamp|switch/, 'lights'], [/curfew|night|late/, 'curfew'], [/absent|roll/, 'absent'], [/drop|throw|height/, 'drop'], [/resist|flee|escape/, 'resist'], [/harass|bother|bump|shove|push|annoy|gross|dirty/, 'harass'], [/noise|loud|shout|horn|bell|whistle|music|scream/, 'noise']];
  const lastHit = { n: null, kind: '', t: -9 }; const strange = {}; const ruleOf = t => { t = String(t || 'noise').toLowerCase(); if (RULES[t]) return RULES[t]; for (const [re, k] of WORDS) if (re.test(t)) return RULES[k]; if (!strange[t]) { strange[t] = 1; console.warn('law: unknown crime "' + t + '" counts as noise'); } return RULES.noise; };

  const STEP = [0, 1, 26, 56, 96, 150], COOL = [0, 13, 21, 31, 43, 58];        // heat needed for n stars ; seconds out of sight until they give up
  const L = BY.law = { stars: 0, seen: false, search: 0, searchLeft: 0, heat: 0, mode: 'calm', off: false, mercy: false, lkp: null, area: null, hidden: null, notice: { k: 0, x: 0, y: 0, z: 0, guard: null }, grabbed: null, scene: null, guards: [], karma: 0, demerits: 0, curfew: false, rollcall: null, lights: true, last: null, ctx: null, rules: TABLE, RULES, STEP, COOL };

  /* ================================================================ places ================================================================ */
  const roomOf = no => PL.rooms.find(r => r.no === no || r.name === no) || null, FY = f => [0, 0, PL.y2, PL.y3, PL.yR][f];
  L.roomDoor = no => { const r = roomOf(no); if (!r) return null; if (r.side) return { x: r.side * (PL.xCor - .85), y: FY(r.floor), z: r.z0 + PL.doorOff, yaw: r.side < 0 ? Math.PI / 2 : -Math.PI / 2, side: r.side, floor: r.floor, ix: r.side * (PL.xCor + 1.3) }; return { x: (r.x0 + r.x1) / 2, y: FY(r.floor), z: -.95, yaw: Math.PI, side: 0, floor: r.floor }; };
  const OWN = roomOf(217), wing = (x, z) => { const w = PL.wing, dx = x - w.x0, dz = z - w.z0, u = dx * w.U[0] + dz * w.U[1], v = dx * w.V[0] + dz * w.V[1]; return u > -.2 && u < w.len + .1 && v > -.1 && v < w.width + .1; };
  const inMain = (x, z) => Math.abs(x) < PL.xExt + .05 && z > PL.gz.A && z < PL.gz.K; const onRoof = (x, y, z) => y > 9 && inMain(x, z) && !wing(x, z);
  L.indoor = (x, y, z) => y < 9.1 && inMain(x, z) || wing(x, z);
  L.ownRoom = (x, y, z) => { const r = OWN; if (Math.abs(y - FY(r.floor)) > 1.6) return false; if (x < -PL.xCor + .1 && x > -PL.xExt && z > r.z0 && z < r.z1) return true; return Math.hypot(x + PL.xCor - .3, z - r.z0 - PL.doorOff) < 1.15; };
  const FN = ['', '一樓', '二樓', '三樓', '四樓'];
  L.placeName = function (x, y, z) {
    const q = BY.rt.zoneAt(x, y + .5, z), f = BY.rt.floorOf(y), l = q && q.label; if (onRoof(x, y, z)) return '屋頂';
    if (l && !/碧苑|^室內|^戶外/.test(l)) return /[一二三四頂1-4][樓F]|樓梯下/.test(l) || f === 1 && !/走廊|樓梯|廁/.test(l) || !L.indoor(x, y, z) ? l : FN[f] + l;
    if (wing(x, z)) return FN[f] + '東南樓梯'; if (!inMain(x, z)) return z > PL.gz.K ? '大門口' : x > 0 ? '車棚那側' : '西側巷道';
    if (z < -1.7) return FN[f] + '浴廁'; if (z < .2) return FN[f] + '北側走廊'; if (Math.abs(x) < 1.6 && z < 3.3) return '北側樓梯'; if (z > 28) return f === 1 ? '大廳' : FN[f] + '交誼廳'; if (Math.abs(x) < 4.3) return z > 20.7 ? '交誼廳' : '中庭'; return FN[f] + (x < 0 ? '西側走廊' : '東側走廊');
  };
  /* forbidden rooms: zones of the staff + places missions add */
  const extra = new Map(), OFFICE = /管理室|舍長室|中隊長室|輔導員室|教官室|office|manager|warden|captain/i, NOTOFFICE = /counter|櫃[台檯]|corridor|hall|走廊|大廳/i;
  L.forbid = (k, o) => { if (o) extra.set(k, o); else extra.delete(k); };
  const forbidden = () => { for (const o of extra.values()) if (B.x > o.x0 && B.x < o.x1 && B.z > o.z0 && B.z < o.z1 && B.y > o.y0 - .5 && B.y < o.y1) return o.name || '管制區'; const z = BY.rt.zone; if (z && OFFICE.test((z.name || '') + ' ' + (z.label || '')) && !NOTOFFICE.test((z.name || '') + ' ' + (z.label || ''))) return z.label || '管理室'; return null; };

  /* ================================================================ exceptions, reputation, tips ================================================================ */
  let pass = {}, tips = {}, day = null, cool = {}, recent = [], tells = [];
  const freshDay = () => ({ n: G.day, warns: 0, count: {}, hello: {} });
  L.allow = (k, v) => { k = k === 'all' ? k : ruleOf(k).key; /* a long permit for the night (外出假單) is meant 'until morning' */ if (k === 'curfew' && v > 400 && v < Infinity) v = Math.max(v, (G.hour >= 6 ? 30 - G.hour : 6 - G.hour) * 120); if (v === false || v === undefined) { delete pass[k]; return; } /* a short grace never cuts a longer permit */ const t = v === true ? Infinity : G.t + v; if (!(pass[k] >= t)) pass[k] = t; };
  L.allowed = k => { const f = q => pass[q] !== undefined && (pass[q] > G.t || (delete pass[q], false)); return f('all') || f(ruleOf(k).key); };
  const tip = (k, text, sec) => { if (tips[k]) return; tips[k] = 1; hud('help', text, sec || 7); };
  L.good = function (kind, n, text) { n = n === undefined ? 1 : n; const o = L.karma; L.karma = BY.clamp(L.karma + n, -10, 10); G.stat('good', 1); if (L.karma !== o) BY.emit('karma', L.karma, L.karma - o, kind); g2('soothe', n); if (text) hud('note', { title: '好寶寶', text, icon: 'heart', sec: 3.5 }); };
  const bad = n => { const o = L.karma; L.karma = BY.clamp(L.karma - n, -10, 10); if (o !== L.karma) BY.emit('karma', L.karma, L.karma - o, 'crime'); };

  /* ================================================================ crimes ================================================================ */
  const levelOf = h => { let n = 0; for (let i = 1; i < 6; i++) if (h >= STEP[i]) n = i; return n; };
  const nameOf = (r, o) => r.key === 'noise' && (G.hour >= 22.5 || G.hour < 6.5) ? r.night : r.key === 'trespass' && o && o.place ? '擅闖' + o.place : r.name;
  L.crime = function (type, o) {
    o = o || {}; let r = ruleOf(type), w = o.weight === undefined ? 1 : o.weight; /* the volunteer is a student like you */ if (r.key === 'guard' && o.victim && o.victim.guard && o.victim.guard.d && o.victim.guard.d.helper) r = RULES.assault; if (o.victim && (r.key === 'assault' || r.key === 'guard') && lastHit.n === o.victim && G.t - lastHit.t < .3) { const k = lastHit.kind, own = r.key === 'guard'; if (/water|balloon/.test(k)) { r = RULES.splash; w = own ? 1.7 : 1; } else if (/foam/.test(k)) { r = RULES.foam; w = own ? 1.3 : .8; } else if (/wind/.test(k)) { r = RULES.harass; w = own ? 1.3 : .5; } else if (/slip|soap/.test(k)) { r = RULES.soap; w = own ? 1.6 : 1; } else if (/push|shove/.test(k) && !own) { r = RULES.harass; w = 1; } if (own && r !== RULES.guard) o = Object.assign({}, o, { rude: true }); }
    if (L.off || L.scene || G.state !== 'play' || P.state === 'dead' || P.god === 'law') return null;
    const x = o.x === undefined ? B.x : o.x, y = o.y === undefined ? B.y : o.y, z = o.z === undefined ? B.z : o.z;
    /* somebody else did it: only the noise counts */
    if (o.by && o.by !== 'player' && o.by !== P) { if (r.loud) L.noise({ x, y, z, r: r.loud, kind: r.key, by: o.by }); return null; }
    if (L.allowed(r.key) && !o.force) return null;
    const c = { key: r.key, rule: r, name: nameOf(r, o), x, y, z, t: G.t, weight: w, rude: !!o.rude, victim: o.victim || null, seen: false, heard: false, told: false, place: o.place };
    if (r.key === 'fire' && !alarms.fire) L.alarm('fire', c);
    const again = cool[r.key] !== undefined && G.t - cool[r.key] < r.cool && !o.force; if (!again) { G.stat('crimes', 1); day.count[r.key] = (day.count[r.key] || 0) + 1; }
    const eye = o.force ? o.eye || true : g2('witness', c);
    if (eye) { c.seen = true; if (again && L.stars) { L.spotted(); return c; } cool[r.key] = G.t; apply(c, 'seen', eye === true ? null : eye); BY.emit('crime', c); return c; }
    if (again) return null; cool[r.key] = G.t;
    const loud = (o.loud === undefined ? r.loud || 0 : o.loud) * (G.night > .5 ? 1.3 : 1); if (loud) c.heard = !!L.noise({ x, y, z, r: loud, kind: r.key, by: 'player', crime: c }) || c.heard;
    /* the bell is heard by everybody: do not stand beside it when they come */ if (r.key === 'fire') c.heard = true; if (r.tell) c.told = students(c); recent.push(c); if (recent.length > 6) recent.shift(); BY.emit('crime', c); return c;
  };
  /* c counts. how: 'seen' | 'told' | 'found' (heard, then found at the place) | 'alarm' ; who: guard or npc */
  const apply = L.apply = function (c, how, who) {
    if (L.off || L.scene) return; const r = c.rule, old = L.stars, k = (day.count[r.key] || 1) > 2 ? 1.2 : 1; c.done = true; L.heat += r.heat * c.weight * k * (how === 'told' ? .85 : 1); bad(r.heat >= 14 ? 1 : .5);
    let n = Math.max(levelOf(L.heat), r.min || 1, old); n = Math.min(n, Math.max(old, r.cap)); if (n < 5) L.heat = Math.min(L.heat, STEP[n + 1] - 1); L.heat = Math.max(L.heat, STEP[n]);
    L.last = { key: r.key, no: r.no, name: c.name, how, t: G.t, by: who && who.name || null };
    if (r.key === 'absent') absentT = 0; if (!old) L.mercy = !!r.warn && !c.rude && day.warns < 3 && how !== 'alarm'; else if (r.key !== 'curfew') L.mercy = false; if (n > 1) L.mercy = false;
    const at = how === 'seen' || how === 'found' ? B : c; mark(at.x, at.y, at.z); if (how === 'seen' || how === 'found') { sightT = 0; L.arrived = true; } else { sightT = 9; L.arrived = false; }
    G.stat('broke_' + r.key, 1); hud('note', { title: '違反生活公約第 ' + r.no + ' 條', text: c.name + (how === 'told' ? '（有人檢舉）' : how === 'alarm' ? '（警報）' : ''), icon: 'star', sec: 4.5 });
    setStars(n, how); g2('onCrime', c, how, who);
    if (n === 1 && !old) { if (L.mercy && how === 'seen') tip('warn', '中隊長要找你談談。{b:站著別動}或自己走過去，聽完訓就沒事；{b:落跑}就變成追逐戰。', 9); else tip('star', '你被{b:記上一顆星}了。離開他們的視線、等星星閃完就沒事，也可以躲進衣櫃或淋浴間。', 9); }
  };
  L.last = null;

  const setStars = function (n, how) {
    n = BY.clamp(Math.round(n), 0, 5); const old = L.stars; if (n === old) return; L.stars = n; if (n > old) { G.stat('stars', n - old); if (n > G.stat('max_stars')) G.stat('max_stars', n - G.stat('max_stars')); L.search = 0; upT = 0; }
    lockdown(n >= 4 && (L.locked || L.indoor(B.x, B.y, B.z))); if (n >= 5) { if (!alarms.bell) L.alarm('bell', { sec: 1e9 }); } else if (alarms.bell) L.alarmOff('bell'); if (!n) { L.mode = 'calm'; L.heat = 0; L.search = 0; L.searchLeft = 0; L.seen = false; L.mercy = false; L.lkp = L.area = null; }
    if (n === 2 && old < 2) tip('two', '兩顆星：別層的{b:中隊長}也來了。他們會累，跑樓梯甩掉他們。'); if (n === 3 && old < 3) tip('three', '三顆星：{b:舍長老K}出動，他們會分頭{b:堵樓梯}。'); if (n === 4 && old < 4) tip('four', '四顆星：{b:雷教官}來了，大門全部上鎖。找地方躲！');
    BY.emit('stars', n, old, L.last); g2('onStars', n, old, how);
  };
  L.set = (n, why) => { if (L.scene || (L.off && n > 0)) return; if (!n) return L.clear(why || 'mission'); L.heat = Math.max(STEP[n], Math.min(L.heat, (STEP[n + 1] || 1e9) - 1)); L.mercy = false; L.last = { key: 'set', no: 0, name: typeof why === 'string' ? why : '被盯上了', how: 'set', t: G.t }; mark(B.x, B.y, B.z); sightT = 0; L.arrived = true; setStars(n, 'set'); };
  L.add = (n, why) => L.set(BY.clamp(L.stars + n, 0, 5), why);
  /* why: 'escaped' | 'warned' | 'busted' | 'wasted' | 'mission' */
  L.clear = function (why) { const n = L.stars; for (const t of tells) endTell(t); tells = []; recent = []; L.hidden && (L.hidden.known = false); if (n) setStars(0, why); L.heat = 0; L.mode = 'calm'; g2('calm', why || 'clear'); if (alarms.fire && why === 'busted') L.alarmOff('fire'); return n; };

  /* ---- what they know about you ---- */
  let sightT = 99, upT = 0, lastV = [0, 0];
  const mark = (x, y, z) => { const k = L.lkp || (L.lkp = { x, y, z, t: 0, vx: 0, vz: 0 }); k.x = x; k.y = y; k.z = z; k.t = G.t; k.vx = lastV[0]; k.vz = lastV[1]; };
  /* a guard sees and knows you (called by guards.js while it lasts), or hears you while they hunt you: exact = false */
  L.spotted = function (g, exact) { if (!L.stars) return; if (exact === false) { mark(B.x + (Math.random() - .5) * 3, B.y, B.z + (Math.random() - .5) * 3); return; } sightT = 0; L.arrived = true; mark(B.x, B.y, B.z); if (L.hidden && g) L.hidden.known = true; };
  L.sightAge = () => sightT;
  /* the player runs away from a captain who only wanted to talk */
  L.flee = function (g) { if (!L.mercy) return; L.mercy = false; L.heat += 5; L.last = { key: 'resist', no: 9, name: RULES.resist.name, how: 'seen', t: G.t, by: g && g.name }; hud('note', { title: '違反生活公約第 9 條', text: RULES.resist.name, icon: 'star', sec: 3.5 }); };
  /* he stayed and listened */
  const GRACE = { trespass: 10, roof: 25, ride: 6, brandish: 6 }; /* seconds to do what you were told: get out, come down, get off, put it away */
  L.warned = function (g) { day.warns++; G.stat('warned', 1); const n = day.warns, third = n >= 3; let fine = 0; if (third) { fine = Math.min(50, G.money); if (fine) G.spend(fine, '違規罰單'); } hud('note', { title: third ? (fine ? '罰單 NT$' + fine : '罰單（先欠著）') : '口頭警告（' + n + '/3）', text: third ? '今天不會再警告了，下次直接追。' : (L.last ? L.last.name : '') + '，下不為例。', icon: 'warn', sec: 4.5 }); L.allow('curfew', 75); if (L.last && L.last.key === 'curfew') tip('goback', '他給你{b:一分鐘}走回 217。拖太久會再被攔一次。', 6); if (L.last && GRACE[L.last.key]) L.allow(L.last.key, GRACE[L.last.key]); L.clear('warned'); BY.emit('warned', g); };
  /* chases that drag on: the captain calls for help by radio (at most three stars that way) */
  L.escalate = function (g) { if (L.stars < 1 || L.stars > 2 || upT < 26) return false; upT = 0; const n = L.stars + 1; L.heat = Math.max(L.heat, STEP[n]); L.last = { key: 'resist', no: 9, name: '追不到，呼叫支援', how: 'seen', t: G.t, by: g && g.name }; setStars(n, 'radio'); return true; };

  let lastNoise = null; BY.on('noise', o => { lastNoise = o; }); L.noise = function (o) { if (o !== lastNoise) BY.emit('noise', o); lastNoise = null; return L.off ? 0 : g2('noise', o) || 0; };

  /* ================================================================ students who tell ================================================================ */
  const FRIEND = /阿凱|大熊|小安|秀琴/; const tattle = n => { if (n._tattle === undefined) { const r = BY.rng((n.seed || 7) * 31 + 5); n._tattle = r(); } return n._tattle; };
  const sees = (n, x, y, z, lim) => { const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz); if (d > (lim || 12) || Math.abs(y - n.y) > 2.6) return false; if (d > 2.2 && Math.cos(Math.atan2(dx, -dz) - n.yaw) < .1) return false; return BY.phys.los(n.x, n.y + 1.5, n.z, x, y + 1.2, z, bodiesOf(n)); };
  const ig = []; const bodiesOf = n => { ig.length = 0; const c = n && (n.coll || n.col || n.collider); if (c) ig.push(c); const p = P.coll || P.collider; if (p) ig.push(p); /* people look through the windows of the van you sit in */ const v = P.state === 'vehicle' && BY.vehicles && BY.vehicles.current; if (v && v.coll) ig.push(v.coll); return ig; }; L.bodiesOf = bodiesOf;
  function students(c) {
    if (!BY.npc || !BY.npc.near || tells.length > 1) return false; const l = BY.npc.near(c.x, c.y, c.z, 12, n => (n.role === 'student' || n.role === 'staff') && !n.down && !n.guard && n.ai !== 'script' && n.ai !== 'rival' && n.ai !== 'guard' && n.team !== 'player' && n.team !== 'slipper' && !(n.resident && n.resident.char === 'gang')) || [];
    l.sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)); let k = 0;
    for (const n of l) { if (FRIEND.test(n.name || '') || n._tell || k > 2) continue; if (n !== c.victim && !sees(n, B.x, B.y, B.z)) continue; k++; const p = c.rule.tell * (.45 + tattle(n) * 1.1) * (n === c.victim ? 1.3 : 1) * (1 - L.karma * .03) * (L.stars ? .5 : 1) * (n.resident ? BY.clamp(1 - (n.resident.friend || 0) * .2 + (n.resident.grudge || 0) * .12, .1, 1.6) : 1); if (Math.random() < p) { startTell(n, c); return true; } }
    return false;
  }
  const TELL1 = ['欸！你在幹嘛啦！', '太扯了吧，我要跟中隊長講！', '喂！我看到了喔！', '這個我一定要檢舉。', '傻眼…我打給中隊長。', '你完了，我要去講。'], TELL2 = ['喂？中隊長喔？{p}這邊有人{c}啦！', '中隊長！{p}有人{c}，快來！', '我要檢舉，{p}，有人{c}。對，現在。'];
  const startTell = (n, c) => { const t = { n, c, t: 0, len: 6 + Math.random() * 2.5, step: 0, use: n.onUse }; n._tell = t; tells.push(t); call(n, 'stop'); call(n, 'face', { x: B.x, y: B.y, z: B.z }); call(n, 'say', pick(TELL1), { sec: 2, mood: 'angry' }); n.onUse = { label: '拜託別講（NT$30 請你喝飲料）', use: () => { if (!n._tell) return; if (G.spend(30, '封口費')) { call(n, 'say', pick(['…好啦，我什麼都沒看到。', '下不為例喔。', '麥香奶茶，謝謝。']), { sec: 2.5 }); endTell(t); } else call(n, 'say', '沒錢還敢鬧喔？', { sec: 2 }); } }; g2('sign', n, 'phone'); tip('tell', '有同學要去{b:檢舉}你！走過去拜託他、讓他坐下冷靜，或趕快離開現場。', 8); };
  const endTell = t => { const n = t.n; t.dead = true; if (n && n._tell === t) { n._tell = null; n.onUse = t.use || null; g2('sign', n, null); if (!n.down) call(n, 'calm'); } };
  const tellTick = dt => {
    for (let i = tells.length - 1; i >= 0; i--) {
      const t = tells[i], n = t.n; if (t.dead) { tells.splice(i, 1); continue; } if (n.down || n.gone || n.removed || n.hp <= 0 || L.off) { endTell(t); tells.splice(i, 1); continue; } t.t += dt;
      if (t.step === 0 && t.t > 1.5) { t.step = 1; call(n, 'play', 'phone', { loop: true, dur: t.len }); snd('phone_dial', { at: n, vol: .5 }); }
      if (t.step === 1 && t.t > t.len * .55) { t.step = 2; call(n, 'say', pick(TELL2).replace('{p}', L.placeName(t.c.x, t.c.y, t.c.z)).replace('{c}', t.c.name.replace(/^擅/, '')), { sec: 2.6, mood: 'talk' }); }
      if (t.t >= t.len) { const v = sees(n, B.x, B.y, B.z, 14), c = t.c; endTell(t); tells.splice(i, 1); if (v) { c.x = B.x; c.y = B.y; c.z = B.z; } if (!c.done) { c.told = true; apply(c, 'told', n); } }
    }
  };

  /* ================================================================ suspicious conduct: what would a guard object to if he looked now? ================================================================ */
  const ARMS = { broom: 1, watergun: 1, balloon: 1, extinguisher: 1 }; let ctxT = 0; const CTX = { key: '', rate: 1, place: null, ask: null };
  const setCtx = (k, rate, ask, place) => { if (L.allowed(k)) return null; CTX.key = k; CTX.rate = rate; CTX.ask = ask || null; CTX.place = place || null; return CTX; };
  L.excuse = () => { const z = BY.rt.zone, s = z ? (z.name || '') + (z.label || '') : ''; return /toilet|廁|wc|dispenser|飲水/i.test(s); };
  let absentT = 0; const conduct = function () {
    if (L.off || L.scene || P.state === 'dead') return null; const v = BY.vehicles && BY.vehicles.current, in_ = L.indoor(B.x, B.y, B.z);
    if (v && P.state === 'vehicle') { if (v.kind === 'van') { const c = setCtx('van', 1.4); if (c) return c; } else if (in_ && Math.abs(v.speed || 0) > .6) { const c = setCtx('ride', 2.4); if (c) return c; } }
    const f = forbidden(); if (f) { const c = setCtx('trespass', 2, null, f); if (c) return c; } if (onRoof(B.x, B.y, B.z)) { const c = setCtx('roof', 1.3); if (c) return c; }
    if (L.contraband) { const c = setCtx('contraband', 1.1); if (c) return c; }
    const w = BY.combat && BY.combat.current; if (w && ARMS[w] && !BY.combat.held) { const c = setCtx('brandish', .9, '手上那個給我收起來。'); if (c) return c; }
    if (L.curfew && !L.ownRoom(B.x, B.y, B.z) && !(L.excuse() && !P.sprinting)) { const c = setCtx('curfew', P.sprinting ? 1.8 : 1); if (c) return c; }
    /* not at the door during the roll call: until curfew they want to know why */ if (G.t < absentT && !L.atOwnDoor()) return setCtx('absent', .8); return null;
  };

  /* ================================================================ hiding ================================================================
     wardrobe: a place to climb into (offered while they look for you) ; cubicle: any small closed space ; laundry: crouched behind hanging clothes ; bed: pretending to sleep ; room: own room with the door shut.
     A hiding place works unless somebody saw you go in (known). */
  L.exposed = -99; let hideT = 0, veil = null; const DOORCELL = [0, 45, 90, 135, 180, 225, 270, 315].map(a => [Math.sin(a * D2R), Math.cos(a * D2R)]), NOSEE = { see: false };
  const boxed = () => { let far = 0, door = false; for (const d of DOORCELL) { const h = BY.phys.ray(B.x, B.y + 1.2, B.z, d[0], 0, d[1], 1.75, NOSEE); if (!h) { if (++far > 1) return false; } else if (h.c.tag === 'door') door = true; } return door || far === 0; };
  const setHidden = h => { const o = L.hidden; if (o === h || (o && h && o.kind === h.kind)) return; L.hidden = h; if (!h && o.known) L.exposed = G.t; if (h) { h.known = !!L.stars && (sightT < 1.3 || G.t - L.exposed < 5); h.t = G.t; if (L.stars && !h.known) tip('hidden', '躲好了。{b:別亂動}，沒人看到你進來就不會被發現。'); } BY.emit('hide', h); };
  const hideTick = function () {
    const h = L.hidden; if (h && h.kind === 'wardrobe') return; if (!L.stars && !L.curfew) { if (h) setHidden(null); return; }
    if (P.state === 'seat' && P.seatInfo && P.seatInfo.lie) return setHidden({ kind: 'bed', label: '裝睡' }); if (P.state !== 'walk') return setHidden(null);
    if (P.crouched && BY.rt.near(B.x, B.y + 1, B.z, 1.7, 'clothesline').length) return setHidden({ kind: 'laundry', label: '衣服後面' });
    if (L.indoor(B.x, B.y, B.z) && B.onGround) { if (B.x < -PL.xCor && L.ownRoom(B.x, B.y, B.z)) { const d = BY.rt.doors.get('door_217') || BY.rt.doorAt(-PL.xCor, OWN.z0 + PL.doorOff, FY(2), 1.2); return setHidden(d && d.isOpen ? null : { kind: 'room', label: '自己寢室' }); } if (boxed()) return setHidden({ kind: 'cubicle', label: '隔間裡' }); } setHidden(null);
  };
  const slit = on => { if (on && !veil) { veil = document.createElement('div'); veil.id = 'law_veil'; veil.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .35s;background:repeating-linear-gradient(180deg,rgba(18,11,7,.97) 0,rgba(30,19,12,.96) 4.5vh,rgba(8,5,3,.9) 4.9vh,rgba(8,5,3,.1) 5.3vh,rgba(8,5,3,.04) 7.5vh,rgba(8,5,3,.8) 7.9vh,rgba(18,11,7,.97) 8.2vh),radial-gradient(ellipse at 50% 45%,transparent 30%,rgba(0,0,0,.75) 85%)'; document.body.appendChild(veil); requestAnimationFrame(() => { if (veil) veil.style.opacity = 1; }); } else if (!on && veil) { const v = veil; veil = null; v.style.opacity = 0; setTimeout(() => v.remove(), 400); } };
  const boxName = it => it.label && it.label.length < 6 ? it.label.replace(/^(打開|檢查|搜索)/, '') : '衣櫃';
  L.hideIn = function (it) {
    const a = it.ry || 0, fx = Math.sin(a), fz = Math.cos(a); snd('closet_open', it); setTimeout(() => snd('closet_close', it), 420);
    P.sit({ x: it.x - fx * .22, y: B.y, z: it.z - fz * .22, ry: a, eye: 1.42, limit: 32, onLeave: () => { slit(false); call(BY.audio, 'filter', 'wardrobe', 0); snd('closet_open', it); L.hidden = null; BY.emit('hide', null); } });
    slit(true); call(BY.audio, 'filter', 'wardrobe', .6); setHidden({ kind: 'wardrobe', label: boxName(it) + '裡', it }); G.stat('hidden', 1); tip('wardrobe', '從縫隙看外面。{b:移動鍵}爬出來。', 6);
  };
  BY.rt.addFocus((eye, dir) => {
    if (P.state !== 'walk' || !(L.stars || L.notice.k > .3 || (L.curfew && !L.off && g2('danger')))) return null; let b = null, bs = 9;
    for (const it of BY.rt.near(eye.x, eye.y, eye.z, 2.2, 'wardrobe')) { const dx = it.x - eye.x, dy = it.y - eye.y, dz = it.z - eye.z, d = Math.hypot(dx, dy, dz), c = (dx * dir.x + dy * dir.y + dz * dir.z) / (d || 1); if (d > .6 && c < .6) continue; const s = d * .3 + (1 - c) * 3 - .6; if (s < bs) { bs = s; b = it; } }
    return b && { score: bs, label: '躲進' + boxName(b), hold: 0, use: () => L.hideIn(b) };
  });

  /* ================================================================ doors and alarms ================================================================ */
  let exits = []; const alarms = {}; L.alarms = alarms;
  const doorKind = D => { const e = D.e, s = D.id + ' ' + (e.label || ''), ax = Math.abs(e.x); if (e.exit) return e.exit; if (e.y > 1) return null; if (/曬衣|yard|drying/i.test(s)) return 'yard'; if (/正門|大門|front|main_?door/i.test(s) && e.z > 30) return 'front'; if (ax > 11.3 && ax < 12.8 && e.z > -2 && e.z < .4) return e.x > 0 ? 'yard' : 'side'; return null; };
  const lockdown = function (on) {
    if (on === L.locked) return; L.locked = on; let n = 0; for (const e of exits) { const d = e.d; if (on) { e.was = d.locked; e.mine = true; if (d.isOpen) d.set(false, { by: 'law' }); d.locked = true; n++; } else if (e.mine) { e.mine = false; d.locked = e.was; } }
    if (on) { L.pa('全體注意，大門即刻封鎖。217 號同學，立刻到大廳報到！'); if (n) snd('bolt_close', { x: -3.4, y: 1, z: 31.8, vol: 1 }); }
  }; L.locked = false;
  const AL = { yard: ['door_alarm', 'siren_horn', '曬衣場門警報', 26], front: ['door_alarm', 'siren_horn', '大門警報', 26], fire: ['alarm_bell', 'alarm_bell', '火警警鈴', 34], bell: ['alarm_bell', 'alarm_bell', '警鈴', 1e9] };
  L.alarm = function (kind, o) {
    o = o || {}; const q = AL[kind] || AL.yard; if (alarms[kind]) { alarms[kind].t = o.sec || q[3]; return alarms[kind]; } const a = alarms[kind] = { kind, t: o.sec || q[3], x: o.x, y: o.y, z: o.z, h: [] };
    const at = o.x === undefined ? BELLS : [[o.x, (o.y || 0) + 2.3, o.z]].concat(kind === 'fire' ? BELLS : []); for (const p of at.slice(0, 4)) { const h = snd(call(BY.audio, 'has', q[0]) ? q[0] : q[1], { x: p[0], y: p[1], z: p[2], loop: true, vol: kind === 'bell' ? .55 : .9 }); if (h) a.h.push(h); }
    if (kind !== 'bell') hud('note', { title: q[2] + '響了！', text: kind === 'fire' ? '全體往中庭集合？沒有火啊？' : '整棟都聽到了。', icon: 'alarm', sec: 4 }); BY.emit('alarm', kind, true); if (kind === 'fire' && o.by === 'player' && !o.key) L.crime('fire', { x: o.x, y: o.y, z: o.z }); return a;
  };
  /* a sealed or locked way out: say so (at most every four seconds) */
  let sealT = -9; BY.on('need_key', d => { const e = exits.find(q => q.d === d); if (!e || G.t - sealT < 4) return; sealT = G.t; hud('help', L.locked ? '{b:出口全部封鎖了。}躲起來，或甩掉他們，門才會再打開。' : '鎖住了。', 4); });
  /* the emergency button at the front door */
  BY.use.on('law_button', { label: '按下緊急求助鈕（長按）', hold: .7, can: () => L.off || L.scene ? false : alarms.fire ? '已經在響了' : true, use(it) { snd('switch_on', it); L.crime('fire', { x: it.x, y: B.y, z: it.z }); if (!alarms.fire) L.alarm('fire', { x: it.x, y: B.y, z: it.z }); } });
  L.alarmOff = kind => { const a = alarms[kind]; if (!a) return; for (const h of a.h) call(h, 'stop', .15); delete alarms[kind]; BY.emit('alarm', kind, false); };
  const BELLS = [[0, 2.3, -.9], [0, 5.5, -.9], [0, 2.4, 29], [0, 5.6, 29]];
  BY.on('door', (d, open, by) => { if (!open || by !== 'player' || !L.curfew || L.off || L.scene || G.state !== 'play') return; const e = exits.find(q => q.d === d); if (!e || e.kind === 'side' || L.allowed(e.kind)) return; const k = e.kind, at = { x: d.x, y: d.e.y, z: d.z }; L.alarm(k, at); const r = RULES[k]; if (cool[k] !== undefined && G.t - cool[k] < r.cool) return; cool[k] = G.t; day.count[k] = (day.count[k] || 0) + 1; apply({ key: k, rule: r, name: r.name, x: at.x, y: at.y, z: at.z, weight: 1, t: G.t }, 'alarm', null); });

  /* loudspeakers and walkie-talkies */
  let radioT = 0; L.pa = function (text, sec) { snd('pa_gong', { vol: .7 }); if (!L.scene) hud('sub', '宿舍廣播', text, sec || Math.max(3, text.length * .17)); call(BY.audio, 'say', text, { pa: true, role: 'officer', seed: 1505 }); };
  L.radio = function (who, text, sec) { if (L.scene || G.real < radioT) return false; radioT = G.real + Math.max(3.4, text.length * .19); snd('squelch', { vol: .5 }); hud('sub', '對講機・' + who, text, sec || Math.max(2.6, text.length * .16)); return true; };

  /* ================================================================ lights ================================================================ */
  let lightQ = []; const NIGHTLAMP = z => { const s = (z.name || '') + (z.label || ''); return /bath|toilet|shower|浴|廁/i.test(s) ? .7 : /stair|樓梯|lobby|大廳|office|manager|管理室|隊長室|舍長室|輔導員室|front|門/i.test(s) ? .45 : /corr|走廊|gallery|hall/i.test(s) ? .16 : 0; };
  const OUT = z => /site|shed|yard|plaza|park|lot|street|車棚|曬衣|廣場|停車|戶外/i.test((z.name || '') + (z.label || ''));
  L.setLights = function (on, now) {
    const was = L.lights; L.lights = on; for (const t of lightQ) t.stop(); lightQ = []; const X = BY.gfx; if (!X || !X.setLamps) return; const zs = BY.rt.zones.filter(z => z.name && !OUT(z)), one = z => { try { X.setLamps(on ? null : NIGHTLAMP(z), z.name); } catch (e) { G.report('setLamps', e); } };
    if (now || !zs.length) { if (!zs.length) call(X, 'setLamps', on ? null : .15); else for (const z of zs) one(z); } else { /* one zone after the other, from the far end to the office: clack, clack, clack */ const seen = {}, l = zs.filter(z => !seen[z.name] && (seen[z.name] = 1)).sort((a, b) => (a.z0 + a.z1) - (b.z0 + b.z1)); l.forEach((z, i) => lightQ.push(G.after(i * Math.min(.32, 7 / l.length) + .01, () => { one(z); const x = (z.x0 + z.x1) / 2, y = z.y0 + 2, q = (z.z0 + z.z1) / 2; if (Math.hypot(x - B.x, q - B.z) < 26 && Math.abs(y - B.y) < 5) snd(on ? 'lamp_start' : 'breaker', { x, y, z: q, vol: .6 }); }))); }
    if (was !== on) BY.emit('lights', on);
  };

  L.lamps = true; BY.on('lamps_reset', z => { const q = z && BY.rt.zones.find(o => o.name === z); try { if (z) BY.gfx.setLamps(L.lights || (q && OUT(q)) ? null : q ? NIGHTLAMP(q) : 0, z); else L.setLights(L.lights, true); } catch (e) { G.report('lamps_reset', e); } });

  /* ================================================================ timetable ================================================================ */
  const weekday = () => (G.day - 1) % 7; L.weekday = weekday; const busy = () => BY.missions && BY.missions.active, quiet = () => L.off || L.scene || G.state !== 'play';
  const ownDoor = () => L.roomDoor(217);
  /* after every jump of the clock (sleeping, waiting, the two scenes): the minutes in between were never announced */
  const sync = () => { const h = G.hour, c = h >= 23 || h < 6; if (c !== L.curfew) { L.curfew = c; BY.emit('curfew', c); } if (L.lights === c) L.setLights(!c, true); if (h >= 6 && G.day > day.n) day = freshDay(); if (roll && (h < 22.4 || h > 23.1)) { if (!roll.checked && !quiet() && L.atOwnDoor()) L.rollCheck(null); rollEnd('skip'); } };
  const TT = {
    '6:0': () => { L.curfew = false; BY.emit('curfew', false); day = freshDay(); L.setLights(true); morning(); },
    '22:20': () => { if (quiet()) return; L.pa('各寢同學注意，十分鐘後晚點名，請在寢室門口站好。'); if (!busy()) hud('help', '{b:22:30 晚點名}：在 217 門口站好會加分，缺席會被登記。', 7); },
    '22:30': () => rollStart(),
    '22:52': () => { if (!quiet()) L.pa('還有八分鐘熄燈，還在洗澡的同學動作快。'); },
    '23:0': () => { L.curfew = true; BY.emit('curfew', true); L.setLights(false); if (quiet()) return; L.pa('熄燈時間到，請各寢就寢。現在還在走廊的，不要讓我看到。'); if (!busy()) hud('help', '{b:門禁時間 23:00–06:00}：在寢室外被看到會有麻煩。中隊長會拿手電筒巡邏。', 8); },
    '19:30': () => { if (weekday() === 2) inspection(); }, '17:0': () => { if (weekday() === 2 && !quiet()) L.pa('今天星期三，晚上七點半內務檢查，請各寢整理環境。違禁品請自己處理掉。'); }
  };
  BY.on('minute', (h, m) => { const f = TT[h + ':' + m]; if (f) f(); }); BY.on('clock_set', () => { if (day) sync(); });

  /* ---- morning exercise: music from the loudspeakers in the court ---- */
  function morning() {
    if (quiet()) return; L.pa('起床，起床。國民健康操，預備——起！'); if (!busy() && !L.stars && L.ownRoom(B.x, B.y, B.z)) g2('wakeUp'); const at = { x: 0, y: 5.6, z: 18 }; let on = !busy() && !L.stars; if (on) call(BY.audio, 'music', 'comedy', { at, fade: 1 }); let k = 0, n = 0; const off = () => { if (on && !busy()) call(BY.audio, 'music', null, { fade: 1.5 }); on = false; }; G.run(async S => {
      S.onEnd(off); const t0 = G.t; while (G.t - t0 < 42) { await S.wait(1); /* a chase brings its own music */ if (L.stars) off(); if (Math.abs(B.x) < 4.4 && B.z > 3 && B.z < 20.6 && B.y < .5) { if (++k === 3 && !busy()) hud('help', '在中庭跟著跳健康操：{b:動一動}就會被記嘉獎。', 5); if (P.speed > .3 || !B.onGround) n++; } if (n === 9) { n++; L.good('exercise', 2, '早操全勤，中隊長很欣慰'); } }
    }, { name: 'morning' });
  }

  /* ---- roll call: the captain walks past the doors of his floor. You have to stand at 217 (or be inside) when he comes by ---- */
  let roll = null; function rollStart() {
    if (quiet() || roll) return; roll = L.rollcall = { t: 0, len: 56, checked: false, ok: null }; const d = ownDoor(); snd('whistle_long', { x: d.x, y: d.y + 1.6, z: d.z + 6 }); BY.emit('rollcall', 'start'); g2('rollcall', true);
    if (!busy()) { hud('objective', '晚點名：回到 {b:217} 門口站好'); hud('blip', 'rollcall', { x: d.x, y: d.y, z: d.z, color: '#ffd23f', icon: 'flag', label: '晚點名', route: true }); hud('marker', 'rollcall', { x: d.x, y: d.y, z: d.z, r: .9, color: '#ffd23f' }); roll.hud = true; }
  }
  L.atOwnDoor = () => { const d = ownDoor(); return L.ownRoom(B.x, B.y, B.z) || (Math.abs(B.y - d.y) < 1 && Math.hypot(B.x - d.x, B.z - d.z) < 2.6); };
  /* called by the captain when he stands in front of 217, or by the clock when nobody came */
  L.rollCheck = function (g) { if (!roll || roll.checked) return null; roll.checked = true; const ok = roll.ok = L.atOwnDoor(); if (ok) { G.stat('rollcall_ok', 1); L.good('rollcall', 2, '晚點名準時到'); } else { G.stat('rollcall_miss', 1); bad(1); const m = !!busy(); /* no trouble in the middle of a mission: nobody told you about it there */ if (!m) absentT = G.t + 58; hud('note', { title: '晚點名未到', text: '中隊長在本子上畫了一個叉' + (m ? '。' : '，等一下會來找你。'), icon: 'warn', sec: 4.5 }); if (BY.phone && !busy()) G.after(6, () => call(BY.phone, 'message', { from: '小安', text: pick(['欸 217，剛剛點名你不在，中隊長記在本子上了…', '你去哪了啦，點名我幫你喊「有」結果破音被抓包。', '冠宇學長問你是不是失蹤了，我說你在廁所。快回來。']) })); g2('lookFor'); } BY.emit('rollcall', 'checked', ok); rollHud(); return ok; };
  const rollHud = () => { if (roll && roll.hud) { roll.hud = false; hud('objective', null); hud('blip', 'rollcall', null); hud('marker', 'rollcall', null); } };
  BY.on('mission_start', () => { if (roll && roll.hud) { roll.hud = false; hud('blip', 'rollcall', null); hud('marker', 'rollcall', null); } });
  const rollEnd = why => { if (!roll) return; if (!roll.checked && why === 'time') L.rollCheck(null); rollHud(); roll = L.rollcall = null; g2('rollcall', false); BY.emit('rollcall', 'end'); };

  /* ---- Wednesday: room inspection on the 2nd floor ---- */
  function inspection() {
    if (quiet()) return; BY.emit('inspection', 'start'); L.pa('內務檢查開始，請各寢留人。'); if (g2('inspect', result) !== true) G.after(35, () => result(null));
  }
  const BANNED = q => q.kind !== 'food' && q.kind !== 'drink' && q.kind !== 'key' && (/^(rice_?cooker|cooker|kettle|heater|immersion|hot_?plate|power_?bank|cat)(_|$)/i.test(q.name || '') || /電鍋|電湯匙|快煮壺|電磁爐|違禁/.test(q.label || ''));
  const result = L.inspected = function (g) {
    if (quiet()) return; const home = L.ownRoom(B.x, B.y, B.z), inv = call(BY.items, 'list') || [], ban = inv.filter(BANNED); let s = 82 + L.karma * 2 - L.demerits * 3 + (home ? 6 : -4) + (G.flag('room_clean') ? 8 : 0) - ban.length * 25 + Math.round(Math.random() * 8 - 4);
    for (const q of ban) call(BY.items, 'remove', q.name, q.n || q.count || 1); s = BY.clamp(Math.round(s), 0, 100); const w = s >= 90 ? '特優' : s >= 80 ? '甲等' : s >= 70 ? '乙等' : '丙等', pay = s >= 90 ? 80 : s >= 80 ? 40 : 0; if (pay) G.earn(pay, '內務競賽獎金'); if (s < 70) bad(1); else L.good('inspection', 1);
    hud('note', { title: '217 內務檢查：' + w, text: ban.length ? '沒收 ' + ban.map(q => q.label || q.name).join('、') : pay ? '獎金 NT$' + pay : s < 70 ? '床底下的襪子已經自己站起來了。' : '棉被折得像麻糬，勉強過關。', icon: 'clipboard', sec: 5.5 }); BY.emit('inspection', 'result', { score: s, grade: w, pay, taken: ban.map(q => q.name) });
  };

  /* ================================================================ 被記點 / 昏倒 ================================================================
     Both work from any situation (riding, sitting, in a wardrobe, with an open phone, in a mission). The script undoes everything it changed, also when it is cancelled. */
  const real = (S, sec) => { const t = G.real + sec; return S.until(() => G.real >= t); };
  let av = null; const dropAv = () => { if (!av) return; const a = av; av = null; if (a.npc) { call(a.npc, 'remove'); return; } call(BY.gfx, 'untrack', a.root); call(BY.gfx, 'unshadow', a.root); if (a.root.parent) a.root.parent.remove(a.root); };
  /* your own body. Dressing somebody takes some frames, therefore it is made as soon as things get serious and kept for the next time */
  let me = null, meKey = ''; const myBody = () => { if (!BY.humans || !BY.humans.create) return null; const k = (P.seed || 217) + '|' + (P.outfit ? JSON.stringify(P.outfit) : ''); if (me && meKey === k) return me; if (me) { if (av === me) dropAv(); call(me, 'dispose'); } me = null; meKey = k; try { me = BY.humans.create({ seed: P.seed || 217, role: 'student', outfit: P.outfit, player: true }); call(BY.gfx, 'untrack', me.root); } catch (e) { G.report('law avatar', e); } return me; };
  const makeAv = pose => { dropAv(); if (!BY.humans) { /* no body module: the simple figure of npc.js plays you */ const n = call(BY.npc, 'spawn', { id: 'law_double', name: '你', role: 'student', seed: P.seed || 217, outfit: P.outfit, ai: 'script', god: true, x: B.x, y: B.y, z: B.z, ry: BY.ryOf(P.yaw) }); if (n) { n.isDouble = n.god = true; if (pose === 'fall_back') call(n, 'fall', { sec: 15 }); else call(n, 'play', pose, { loop: true, dur: 15 }); av = { npc: n }; } return; } try { av = myBody(); if (!av) return; av.root.position.set(B.x, B.y, B.z); av.root.rotation.y = BY.ryOf(P.yaw); BY.gfx.scene.add(av.root); call(BY.gfx, 'track', av.root, { y: 1 }); call(BY.gfx, 'shadow', av.root, { r: .34, strength: .6 }); av.play(pose, { fade: 0, restart: true }); call(av, 'setLook', null); av.root.updateMatrixWorld(true); } catch (e) { av = null; G.report('law avatar', e); } };
  /* camera: along the direction with the most room, slowly swinging round the body */
  const orbit = function (o) {
    /* back: he lies behind his feet */ const c = [B.x - Math.sin(P.yaw) * (o.back || 0), B.y + (o.h || 1), B.z + Math.cos(P.yaw) * (o.back || 0)], N = 24, fr = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, h = BY.phys.ray(c[0], c[1] + .35, c[2], Math.sin(a), .12, Math.cos(a), 5.5, { ignore: bodiesOf(null) }); fr.push(h ? h.t : 5.5); /* somebody lying on the floor: no bench or low wall between him and the lens */ if (o.back) { const q = BY.phys.ray(c[0], B.y + .3, c[2], Math.sin(a), .27, Math.cos(a), 3.4, { ignore: bodiesOf(null) }); if (q) fr[i] = Math.min(fr[i], q.t); } }
    const by = o.by || null; /* people stand in the picture, not in front of the lens (whoever caught you gets his place afterwards) */ const ppl = BY.npc && BY.npc.near ? BY.npc.near(c[0], B.y, c[2], 4, n => !n.gone && !n.isDouble && !(by && n === by.npc)) : []; for (const n of ppl) { const dx = n.x - c[0], dz = n.z - c[2], d = Math.hypot(dx, dz), an = Math.atan2(dx, dz); for (let i = 0; i < N; i++) if (Math.abs(BY.wrapPi(i / N * 6.2832 - an)) < Math.min(1.2, .35 + .35 / Math.max(.3, d))) fr[i] = Math.min(fr[i], Math.max(.4, d - .55)); }
    let bi = 0, bv = -1; for (let i = 0; i < N; i++) { let v = 9; for (let k = -2; k <= 2; k++) v = Math.min(v, fr[(i + k + N) % N] + Math.abs(k) * .12); const f = Math.cos(i / N * 6.2832 - BY.ryOf(P.yaw)); v += f * (o.back ? 1.3 : .35); /* he falls away from the lens */ if (v > bv) { bv = v; bi = i; } }
    const a0 = bi / N * 6.2832, t0 = G.real; let r = Math.min(o.r || 3, Math.max(1.1, fr[bi] - .3)), R = r * 1.18; const low = o.back && !(av && av.npc) ? c.slice() : null, g0 = G.t, high = o.back ? Math.max(0, 2 - r) * .5 : 0; /* narrow: from higher up */
    const n0 = av && av.npc, off = n0 ? [c[0] - n0.x, c[2] - n0.z] : null; BY.cam.follow(q => { if (off && !n0.removed) { c[0] = BY.damp(c[0], n0.x + off[0], 5, .016); c[2] = BY.damp(c[2], n0.z + off[1], 5, .016); } if (low) { /* the eye follows him down */ const u = BY.smooth(.06, .6, G.t - g0); c[0] = BY.lerp(B.x, low[0], u); c[1] = BY.lerp(B.y + 1.05, low[1], u); c[2] = BY.lerp(B.z, low[2], u); } const t = G.real - t0, k = BY.smooth(0, o.sec || 4, t), a = a0 + (k - .5) * (o.sweep || .75), up = high + BY.lerp(o.y0 === undefined ? .9 : o.y0, o.y1 === undefined ? .35 : o.y1, k), want = r * (1.12 - .24 * k), dx = Math.sin(a), dz = Math.cos(a), m = Math.hypot(want, up), h = BY.phys.ray(c[0], c[1] + .1, c[2], dx * want / m, up / m, dz * want / m, m + .25, { ignore: bodiesOf(null) }); const d = h ? Math.max(.7, h.t - .2) : m; R = d < R ? d : BY.damp(R, d, 4, .016); const x = c[0] + dx * want / m * R, y = c[1] + .1 + up / m * R, z = c[2] + dz * want / m * R; q.fov = BY.lerp(52, o.fov || 42, k); let mx = c[0], mz = c[2], hy = o.head || 0; if (by && by.npc && Math.hypot(by.x - B.x, by.z - B.z) < 2) { mx += (by.x - B.x) * .42; mz += (by.z - B.z) * .42; hy += .33; }
      /* head: the faces stay above the lettering, however near the camera is */ const lx = mx - x, lz = mz - z, l = Math.hypot(lx, lz), ly = (hy ? B.y + hy - .64 * l * Math.tan(q.fov * .00873) : c[1] - .15) - y; q.x = x; q.y = y; q.z = z; q.yaw = Math.atan2(lx, -lz); q.pitch = Math.atan2(ly, l); q.roll = (o.roll || 0) * (1 - k); });
    return a0;
  };
  /* time passes while you are away (also over midnight) */
  const later = h => { const c = L.curfew; G.hour += h; if (G.hour >= 24) { G.hour -= 24; G.day++; BY.emit('day', G.day); } sync(); if (L.curfew && !c) G.after(7, () => { if (!quiet() && L.curfew) hud('help', '{b:已經熄燈了。}直接回 217，路上別被看到。', 6); }); };
  /* leave everything the player may be doing */
  const letGo = function () { /* somebody was holding you when the lights went out */ g2('endGrab', 'off'); call(BY.ui, 'closeAll'); const v = BY.vehicles && BY.vehicles.current; if (v) call(v, 'exit', { force: true, now: true }); if (P.state === 'vehicle') P.state = 'walk'; if (P.state === 'seat') P.stand(); slit(false); L.hidden = null; call(BY.combat, 'hold', null); P.carry = null; P.crouched = false; P.vx = P.vz = 0; BY.input.clear(); };
  const wake = q => { P.state = 'walk'; P.vx = P.vz = 0; P.teleport(q); P.pitch = 0; P.sta = 1; call(BY.gfx, 'cut'); };
  const scene = function (name, fn) {
    L.scene = name; const X = BY.gfx, fp = X.fp && X.fp.scene; G.run(async S => {
      P.lock('law'); if (fp) fp.visible = false; S.onEnd(() => { L.scene = null; P.unlock('law'); if (fp) fp.visible = true; G.slowmo = 1; if (X.fx) { X.fx.gray = 0; X.fx.blur = 0; } BY.cam.follow(null); BY.cam.release(); hud('letterbox', false); dropAv(); fade(0, .01); if (P.state === 'dead' || P.state === 'script') { P.state = 'walk'; P.hp = Math.max(30, P.hp); } if (G.state === 'busted' || G.state === 'dead') G.setState('play'); BY.input.clear(); });
      await fn(S);
    }, { name });
  };
  const fade = (to, sec) => { if (BY.hud && BY.hud.fade) { hud('fade', to, sec); } else if (BY.gfx.fx) { const a = BY.gfx.fx.fade || 0; if (sec < .05) BY.gfx.fx.fade = to; else G.tween(sec, k => { BY.gfx.fx.fade = BY.lerp(a, to, k); }); } };
  const markLike = (...res) => { for (const re of res) { const l = BY.rt.marksLike(re); if (l.length) return l[0][1]; } return null; };
  /* colour of the two scenes: layers between the picture and the lettering (HUD: z-index 10), work with every renderer. Each one lies directly in the page, otherwise it cannot blend with the canvas */
  let toneEl = []; const tint = function (kind) {
    for (const e of toneEl) e.remove(); toneEl = []; if (!kind) return; const q = (css, to) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .8s;' + css; document.body.appendChild(d); toneEl.push(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = to; })); };
    if (kind === 'busted') { q('background:#2b5fc4;mix-blend-mode:color', .5); q('background:linear-gradient(180deg,#4a63a6 0,#a9bdf0 50%,#47609f 100%);mix-blend-mode:multiply', .9); } q('background:radial-gradient(ellipse at 50% 48%,transparent 45%,rgba(3,8,20,.72) 100%)', 1);
  };
  const shutUp = () => { hud('help', null); hud('sub', null, null); };

  const missionId = () => { const a = BY.missions && BY.missions.active; return a && (a.id || a) || null; };
  L.busted = function (o) {
    if (L.scene || G.state !== 'play' || P.state === 'dead') return false; o = o || {}; const n = Math.max(1, L.stars), by = o.by || null, fine = Math.min(Math.round(100 * n * (o.mild || 1) * (1 - Math.max(0, L.karma) * .03) / 10) * 10, Math.floor(G.money / 3)), reason = o.reason || (L.last ? L.last.name : '違反生活公約');
    const info = { stars: n, fine, taken: [], reason, by: by && by.name || '中隊長', count: L.demerits + 1, mission: missionId() }; L.demerits++; G.stat('busted', 1); G.stat('demerits', 1); G.stat('fines', fine);
    scene('busted', async S => {
      taken = null; letGo(); shutUp(); G.setState('busted'); BY.emit('busted', info); makeAv('cower'); G.slowmo = .32; hud('letterbox', true); g2('onBusted', by, orbit({ r: 2.9, sec: 4.6, sweep: .5, y0: .75, y1: .25, head: 1.36, fov: 46, by })); snd('whistle_long', { vol: .7 }); BY.cam.shake(.5, .5);
      const X = BY.gfx.fx, t0 = G.real; tint('busted'); const tone = G.every(.001, () => { const k = BY.smooth(0, 1.1, G.real - t0); if (X) X.gray = k * .55; }); S.onEnd(() => { tone.stop(); tint(null); });
      await real(S, .95); hud('big', { title: '被記點', sub: reason + '　第 ' + L.demerits + ' 次記點', kind: 'busted', sec: 3.6 }); if (!BY.hud) snd('busted'); await skippable(S, 3.5); fade(1, .8); await real(S, .95);
      /* outside the counsellor's office */
      tone.stop(); tint(null); dropAv(); G.slowmo = 1; if (X) X.gray = 0; BY.cam.follow(null); L.clear('busted'); if (fine) G.spend(fine, '違規罰款'); info.taken = confiscate(); later(.4); const d = L.roomDoor('輔導員'), l = markLike(/counsel|fudao|輔導|office_111/i), k = l && Math.hypot(l.x - d.x, l.z - d.z) < 1.8 && Math.abs(l.y - d.y) < 1 ? l : d, m = { x: k.x, y: k.y, z: k.z, yaw: 0 }; /* you look along the corridor */ wake(m); P.hp = Math.max(P.hp, 60); L.allow('curfew', 100); L.allow('trespass', 12); L.allow('brandish', 12); g2('atOffice', m);
      hud('letterbox', false); await real(S, .35); G.setState('play'); fade(0, 1.1); await real(S, .5); P.unlock('law');
      hud('note', { title: '違規紀錄　第 ' + L.demerits + ' 次', text: fine ? '罰款 NT$' + fine + (o.mild ? '（自首打七折）' : '') : '口袋空空，罰款先欠著。', icon: 'clipboard', sec: 6.5 }); /* combat.js shows the slip with the confiscated things on 'busted_end' */ if (L.demerits % 3 === 0) G.after(3, () => hud('help', pick(['記滿三點：愛校服務一次。明天早上把中庭掃一掃，還可以加分。', '第 ' + L.demerits + ' 點了。教官說他已經背得出你的學號。', '再這樣下去，你的名字會被貼在公告欄的正中間。']), 7)); BY.emit('busted_end', info);
    }); return true;
  };
  let taken = null; BY.on('confiscated', l => { taken = l; });
  const confiscate = () => { const C = BY.combat, l = []; if (C && C.confiscate) { call(C, 'confiscate'); return taken || l; } if (!C || !C.weapons) return l; for (const n in C.weapons) if (!/fist|camera|phone/.test(n) && call(C, 'has', n)) { l.push(n); call(C, 'take', n); } call(C, 'select', null); return l; };
  /* hurry up with the interact key after the lettering has been read */
  const skippable = (S, sec) => { const t0 = G.real; return S.until(() => G.real - t0 > sec || (G.real - t0 > 1.4 && (BY.input.pressed('interact') || BY.input.pressed('jump')))); };

  L.wasted = function (o) {
    if (L.scene) return false; o = o || {}; const fee = Math.min(80, G.money), info = { stars: L.stars, fine: fee, taken: [], reason: o.reason || ({ fall: '摔下來了', water: '濕透了', vehicle: '被撞飛', van: '被撞飛' })[o.kind] || '體力不支', by: o.by && o.by.name || null, count: G.stat('wasted', 1), mission: missionId() };
    scene('wasted', async S => {
      letGo(); shutUp(); P.state = 'dead'; G.setState('dead'); BY.emit('wasted', info); makeAv('fall_back'); G.slowmo = .3; hud('letterbox', true); orbit({ h: .5, back: .75, r: 2.7, sec: 5, sweep: 1.1, y0: .5, y1: 1.7, roll: .12 });
      const X = BY.gfx.fx, t0 = G.real; tint('wasted'); const tone = G.every(.001, () => { const k = BY.smooth(0, 1.3, G.real - t0); if (X) { X.gray = k * .9; X.blur = k * .12; } }); S.onEnd(() => { tone.stop(); tint(null); });
      await real(S, .9); hud('big', { title: '昏倒', sub: info.reason, kind: 'wasted', sec: 3.6 }); await skippable(S, 3.5); fade(1, .9); await real(S, 1.05);
      tone.stop(); tint(null); dropAv(); G.slowmo = 1; if (X) X.gray = X.blur = 0; BY.cam.follow(null); L.clear('wasted'); if (fee) G.spend(fee, '醫藥費'); P.hp = P.maxHp; later(.75); L.allow('curfew', 110);
      const seat = loungeSeat(); if (seat) { wake({ x: seat.fx, y: seat.y, z: seat.fz, ry: seat.ry }); P.lie({ x: seat.x, y: seat.y, z: seat.z, ry: seat.ry, eye: .82, limit: 85 }); } else wake(markLike(/lounge.*(sofa|bench|booth|seat)/i, /lounge/i) || { x: 0, y: 0, z: 25, yaw: 0 });
      hud('letterbox', false); await real(S, .4); G.setState('play'); fade(0, 1.6); await real(S, .7); P.unlock('law'); hud('note', { title: '在交誼廳醒來', text: fee ? '有人幫你冰敷。醫藥費 NT$' + fee : '有人幫你冰敷。看你口袋空空，沒跟你收錢。', icon: 'heart', sec: 6 }); hud('sub', pick(['路過同學', '秀琴阿姨']), pick(['同學，你還好嗎？躺在走廊會擋到人欸。', '醒了喔？那個冰敷袋是我的飲料，記得還我。', '年輕人，跌倒了就再躺一下。']), 4.5); if (seat) tip('getup', '{b:移動鍵}起身。', 4); BY.emit('wasted_end', info);
    }); return true;
  };
  /* a free bench in the lounge: x,z of the seat and a place to stand in front of it */
  const loungeSeat = () => { let b = null, bs = 1e9; for (const u of BY.rt.uses) { if (u.type !== 'sit' || u.y > 1.6 || Math.abs(u.x) > 4.4 || u.z < 21 || u.z > 28) continue; const fx = u.x + Math.sin(u.ry || 0) * .75, fz = u.z + Math.cos(u.ry || 0) * .75, s = (/booth|bench|sofa/i.test(u.id + (u.label || '')) ? 0 : 5) + (BY.phys.free(fx, 0, fz, .25, 1.7) ? 0 : 9) + (BY.npc && BY.npc.crowded && BY.npc.crowded(u.x, 0, u.z, null, .6) ? 20 : 0) + Math.random(); if (s < bs) { bs = s; b = { x: u.x, y: 0, z: u.z, ry: u.ry || 0, fx, fz }; } } return b; };
  BY.on('player_dead', o => L.wasted(o || {}));

  /* ================================================================ things that happen elsewhere ================================================================ */
  BY.on('npc_hit', (n, i) => { if (!i || !(i.by === 'player' || i.by === P) || !n) return; lastHit.n = n; lastHit.kind = i.kind || ''; lastHit.t = G.t; if (n._tell && !/wind/.test(i.kind || '')) { const t = n._tell; endTell(t); } if (i.weapon !== undefined || (BY.combat && BY.combat.damage && !/bike|scooter|van|cart|vehicle/.test(i.kind || ''))) return; const own = !!n.guard, veh = /bike|scooter|van|cart|vehicle/.test(i.kind || ''); if (n.ai !== 'rival' || veh) L.crime(own ? 'guard' : veh ? 'hitrun' : 'assault', { x: n.x, y: n.y, z: n.z, victim: n }); });
  BY.on('climb', c => { if (c && c.y0 > 2.4 && L.indoor(B.x, B.y, B.z)) L.crime('climb'); });
  BY.on('vehicle_hit', (v, w, s) => { if (v && v.rider && v.rider !== P && v.rider !== 'player') return; const n = w && (w.npc || w); if (n && n.role && s > 2 && !(lastHit.n === n && G.t - lastHit.t < .5)) L.crime(n.guard ? 'guard' : 'hitrun', { victim: n }); });

  /* ================================================================ save, reset, update ================================================================ */
  const wipe = function () { for (const k in alarms) L.alarmOff(k); lockdown(false); for (const t of tells) endTell(t); tells = []; recent = []; cool = {}; pass = {}; L.stars = L.heat = L.search = L.searchLeft = 0; L.seen = false; L.mercy = false; L.mode = 'calm'; L.lkp = L.area = L.hidden = L.grabbed = L.last = L.ctx = L.contraband = null; L.notice.k = 0; L.off = false; slit(false); extra.clear(); sightT = 99; /* the clock starts again at 0 */ L.exposed = -99; sealT = lastHit.t = -9; lastHit.n = null; absentT = 0; roll = L.rollcall = null; for (const t of lightQ) t.stop(); lightQ = []; dropAv(); };
  let ct = 0, wasOff = false, vT = 0;
  G.system('law', 45, {
    init() { exits = []; for (const d of BY.rt.doors.values()) { const k = doorKind(d); if (k) exits.push({ d, kind: k, was: false, mine: false }); } L.exits = exits; const b = BY.rt.sounds.concat(BY.rt.uses).filter(q => /alarm|siren|bell/i.test((q.kind || '') + (q.type || '') + (q.id || ''))); const k = BY.rt.useItem('front_alarm'); if (k) k.type = 'law_button'; if (b.length > 2) { BELLS.length = 0; for (const q of b.slice(0, 6)) BELLS.push([q.x, q.y, q.z]); } },
    reset() { wipe(); L.scene = null; L.karma = 0; L.demerits = 0; tips = {}; day = freshDay(); L.curfew = G.hour >= 23 || G.hour < 6; L.lights = !L.curfew; L.setLights(L.lights, true); },
    save() { const p = {}; for (const k in pass) if (pass[k] > G.t && pass[k] < Infinity) p[k] = pass[k]; /* permits with a time limit stay valid */ return { karma: L.karma, demerits: L.demerits, tips, day, pass: p, lights: L.lights }; },
    load(o) { L.karma = o.karma || 0; L.demerits = o.demerits || 0; tips = o.tips || {}; day = Object.assign(freshDay(), o.day); pass = Object.assign({}, o.pass); L.curfew = G.hour >= 23 || G.hour < 6; L.setLights(!L.curfew, true); },
    update(dt) {
      if (av && av.update) av.update(dt); if (!dt) return; /* bells also run down in cut-scenes and while the law sleeps */ for (const k in alarms) { const a = alarms[k]; if ((a.t -= dt) <= 0) L.alarmOff(k); }
      if (G.state !== 'play') return; if (!day) day = freshDay();
      if (L.off) { if (!wasOff) { wasOff = true; if (L.stars) L.clear('mission'); rollEnd('off'); L.notice.k = 0; if (L.hidden && L.hidden.kind !== 'wardrobe') setHidden(null); } L.ctx = null; return; } wasOff = false;
      sightT += dt; upT += dt; tellTick(dt); if ((vT -= dt) <= 0) { vT = .25; lastV[0] = P.vx; lastV[1] = P.vz; /* for a moment they can still tell which way you turned */ if (L.stars && sightT < 1.7 && !L.hidden) mark(B.x, B.y, B.z); }
      if (roll) { roll.t += dt; if (!roll.checked && roll.t > roll.len) L.rollCheck(null); if (roll.t > roll.len + 6) rollEnd('time'); }
      if ((ct -= dt) <= 0) { ct = .2; L.ctx = conduct(); }
      if ((hideT -= dt) <= 0) { hideT = .3; hideTick(); if (!me && (L.stars || P.hp < 70)) myBody(); if (L.stars >= 4 && !L.locked && L.indoor(B.x, B.y, B.z)) lockdown(true); }
      if (!L.stars) return;
      /* out of sight long enough? */
      const T = COOL[L.stars], seen = sightT < 1.1 || L.mode === 'warn' || !!L.grabbed;
      if (seen !== L.seen) { L.seen = seen; if (seen) L.search = 0; BY.emit('seen', seen); g2('onSeen', seen); if (!seen) tip('blink', '他們看不到你了！星星在閃的時候{b:保持低調}，閃完就沒事。'); }
      if (seen) { L.search = 0; L.searchLeft = T; if (L.mode !== 'warn') L.mode = 'chase'; if (L.lkp) { const a = L.area || (L.area = { x: 0, y: 0, z: 0, r: 5 }); a.x = B.x; a.y = B.y; a.z = B.z; a.r = 5; } return; }
      L.mode = 'search'; let v = 1; if (!L.arrived && sightT < 24) v = .35; if (L.hidden && !L.hidden.known) v *= 1.6; if (L.lkp && Math.abs(L.lkp.y - B.y) > 2) v *= 1.25; if (P.noise > .9) v *= .6; L.search += v * dt / T; L.searchLeft = Math.max(0, (1 - L.search) * T);
      if (L.lkp) { const a = L.area || (L.area = { x: 0, y: 0, z: 0, r: 5 }); a.x = L.lkp.x; a.y = L.lkp.y; a.z = L.lkp.z; a.r = Math.min(26, 5 + sightT * 1.1); }
      if (L.search >= 1) { const n = L.stars; G.stat('escaped', 1); G.stat('escaped_' + n, 1); L.clear('escaped'); hud('note', { title: '甩掉了！', text: pick(['他們放棄了。', '中隊長回去寫報告了。', '低調一點，至少五分鐘。']), icon: 'check', sec: 3.5 }); BY.emit('escaped', n); }
    }
  });
  /* the crimes nobody saw but somebody heard: when a guard comes and finds you there, he puts two and two together */
  L.suspect = function () { for (let i = recent.length - 1; i >= 0; i--) { const c = recent[i]; if (!c.done && c.heard && G.t - c.t < (c.key === 'fire' ? 32 : 20) && Math.abs(c.y - B.y) < 1.5 && Math.hypot(c.x - B.x, c.z - B.z) < 8) return c; } return null; };
  L.debug = () => ({ stars: L.stars, heat: Math.round(L.heat), mode: L.mode, seen: L.seen, search: +L.search.toFixed(2), left: +L.searchLeft.toFixed(1), hidden: L.hidden && L.hidden.kind, ctx: L.ctx && L.ctx.key, karma: L.karma, dem: L.demerits, scene: L.scene, mercy: L.mercy, sight: +sightT.toFixed(1), tells: tells.length, state: G.state, notice: +L.notice.k.toFixed(2) });
  L._ = { tip, day: () => day, exits: () => exits, makeAv, dropAv };
})();
