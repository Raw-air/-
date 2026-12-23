/* 碧苑 — audio engine. Everything you hear is synthesised (WebAudio), no files. Nothing sounds before the first click or key. (owner: audio; contract in docs/GAME.md)

   h = BY.audio.play(name, {x,y,z, at, vol:1, rate:1, loop, delay:0, fade:0, lp:Hz, pan})   sound in the world. Without a position it plays "in the head" (own hands and body)
         at: anything with x,y,z (npc, vehicle, mark) or a three.js Object3D — the sound follows it (dy: metres above it).   names marked * are made for running on: with loop:true until you stop them, without it they fade away by themselves after a few seconds (sec: how long). All others play once (loop:true repeats them)
         h.stop(fadeSec)  h.set({x,y,z,vol,rate,lp})  h.playing
   BY.audio.hold(id, name, {...})        call it every frame while something goes on (spray, sweeping, sliding, pushing): starts, follows, and stops by itself 0.15 s after the last call
   BY.audio.loop(id, name|null, {...})   exactly one running loop per id (washer 3, engine, …); null stops it. Calling again only updates position / vol / rate.  Loops out of earshot sleep and cost nothing
   BY.audio.ui(name)                     interface sound:  move ok back error open close tab slider type tick help note message objective checkpoint money_up money_down count star star_lost marker item get save photo lap
                                         countdown go timer timer_low wheel_open wheel_tick wheel_close hit_marker achievement   (with or without the prefix ui_)
   BY.audio.music(track|null, {fade:1.2, intensity:0..1, at:{x,y,z}})    title chase stealth tension race waterfight party ending comedy sad minigame ;  at = comes out of a loudspeaker standing there.  Chase music starts and follows the stars by itself
   BY.audio.intensity(0..1)              for tension / race / waterfight / party
   BY.audio.stinger(name)                passed failed busted wasted escaped newday win lose secret       (BY.hud.big({kind}) triggers them by itself)
   BY.audio.say(text, {x,y,z | at, seed, role, mood, pa:true, vol}) -> {stop(), done:Promise, sec}         spoken line (local zh-TW voice or babble).  pa = through the loudspeakers of the house
   BY.audio.babble(sec, {x,y,z | at, seed, mood})   unintelligible talk ;  BY.audio.voice(kind, {seed, x,y,z | at})   kind: hurt effort laugh gasp scream cough sneeze yawn hey hmm sigh cheer snore ouch angry
   BY.audio.radio.stations [{id,name,sub,mhz,color}] .play(i|id) .next() .prev() .off() .current .song {title,artist,sec,len}          events 'radio'(station|null) 'radio_song'(song)
   BY.audio.duck(on[, reason])           music and ambience step back (dialogue).   BY.audio.filter(id, 0..1)  muffles the world: 'water', 'dizzy', 'wardrobe', 'phones' …
   BY.audio.step({x,y,z,surf,speed,shoe,who})   footstep (done by itself for the events 'step' and 'land')      BY.player.shoe = 'slipper' | 'trainer' | 'bare'
   BY.audio.has(name)  .names()          unknown names are matched to the nearest known one, never an error
   BY.audio.unlock()                     what the first click does (tests)     .now() list of what sounds at the moment     .ready  true once sound is running
   settings: master sfx music voice (0..1), optional amb ui (0..1), hrtf (true = headphones)       URL: mute=1 no sound, noworker=1 render on the main thread

   These happen by themselves from bus events: steps, jumping, landing, climbing, sitting, falling, being hurt; doors (open, close, locked, need_key); money, item, stars, busted, dead, npc_hit, attack, weapon,
   vehicle_enter/exit/hit; the running sounds of everything in BY.vehicles.list; ui panels, pause; zones, hours, rain; BY.rt.sounds; machines that only hum.

   NAMES
   doors      door_wood_open door_wood_close door_alu_open door_alu_close door_steel_open door_steel_close door_slide_open door_slide_close door_cubicle_open door_cubicle_close door_slam door_creak door_handle door_locked
              door_knock door_pound door_kick bolt_open bolt_close lock_open lock_close keys keys_drop closet_open closet_close drawer_open drawer_close locker_open locker_close window_open window_close curtain gate_rattle gate_motor*
   electric   card_button card_ok card_fail card_lock keypad switch_on switch_off lamp_start lamp_buzz* breaker pc_key pc_click pc_on tv_on tv_off tv_static* remote camera_shutter camera_focus camera_zoom alarm_clock* alarm_bell* camera_rec keyboard
              siren_horn* door_alarm* megaphone spark pa_gong pa_on pa_off squelch phone_ring* phone_buzz phone_msg phone_tap phone_open phone_close phone_dial phone_pick phone_hang deskphone_ring* doorbell school_bell
   vending    coin_insert coin_drop coin_return coin_pick coins cash cash_count vend_button vend_motor vend_can vend_bottle vend_carton vend_empty vend_stuck vend_flap vend_kick vend_hum* compressor_on compressor_off
   food       can_open bottle_open straw_pop drink gulp slurp burp can_crush can_drop can_roll bottle_drop bottle_roll glass_roll glass_clink eat_crunch eat_slurp chew wrapper bag stomach
   water      tap_on tap_off tap_run* pour_cup pour* shower_on shower_off shower_run* flush drain* drip splash splash_big squish jet* jet_start jet_stop jet_hit gun_pump gun_empty gun_fill* balloon_fill balloon_burst bucket_splash mop
   laundry    washer_lid_open washer_lid_close washer_start washer_fill* washer_wash* washer_drain* washer_spin* washer_done coin_slide dryer_open dryer_close dryer_start dryer_tumble* dryer_done cloth cloth_shake hanger clothes_pin basket
   machines   fridge_hum* fan_ceiling* fan_wall* fan_exhaust* fan_box* ac_out* ac_in* hairdryer* hairdryer_on hairdryer_off light_hum* pipes projector* water_cooler* pc_fan* transformer* boil* sizzle*
   fight      whoosh whoosh_heavy punch punch_heavy kick slap slipper_slap slipper_throw slipper_fly* slipper_hit slipper_land broom_swing broom_hit broom_sweep* broom_break block shove body_fall body_wall trip dizzy* spray* spray_pin
              spray_empty foam_hit soap_drop soap_slip weapon_out weapon_away struggle
   breakage   glass_crack glass_break glass_shard cloth_rip bottle_break ceramic_break wood_crack metal_crash sign_fall bin_tip junk_fall board_wobble
   things     chair_scrape table_bump bed_creak bed_sit sofa_sit book_drop page stamp pen paper paper_tear paper_stick tape_rip cardboard box_pick box_put pick drop throw trash broom_pick zipper backpack bell_desk rail_hit ball_bounce
              ball_rim shuttle_hit shuttle_smash shoe_squeak hit_metal hit_wood hit_glass hit_wall hit_plastic hit_tile hit_soft ladder plug scissors scissors_cut iron wash_hands brush_teeth* knock_glass
              suitcase_roll cart_roll rope_creak marker_pen music_box* mahjong mahjong_tile dice card_shuffle
   people     clap applause* crowd_murmur* crowd_cheer crowd_laugh crowd_gasp crowd_boo crowd_aww whistle whistle_short whistle_long breath* breath_out heartbeat* snore*   (laugh, gasp, scream, cough, sneeze, yawn …: BY.audio.voice)
   vehicles   bike_freewheel* bike_chain* bike_tyre* bike_brake* bike_bell bike_stand bike_crash bike_fall bike_rattle bike_lock scooter_hum* scooter_start scooter_horn scooter_beep van_start van_stop van_idle* van_run* van_door_open van_door_close
              van_horn van_gear van_reverse* tyre_squeal* crash crash_light handbrake
   outside    birds* bird cicada* crickets* gecko nightjar dove night_heron frogs* dog cat cat_meow cat_purr cat_hiss traffic* moped_pass wind* wind_roof* rain_steel* rain_plastic* rain_ground* thunder roof_tick basketball pingpong guitar_far tv_far game_far garbage_truck plane
   house      dorm_murmur* tv_talk* air_tone*
   music      radio_tune stinger_drama

   Files: audio.js engine · audio_events.js what sounds by itself, ambience, vehicles · audio_synth.js sample mathematics, impulse responses, render farm · audio_foley/_machines/_people/_extra.js recipes · audio_songs.js the music as data · audio_music.js, audio_radio.js · audio_voice.js */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game || null, AC = window.AudioContext || window.webkitAudioContext, { min, max, abs, pow, hypot, sin, cos, atan2, random, PI } = Math;
  const sat = BY.sat, smooth = BY.smooth, db = d => pow(10, d / 20), fin = v => typeof v === 'number' && v === v && v < 1e6 && v > -1e6;
  const NUL = { stop() { }, set() { return this; }, playing: false, done: Promise.resolve(), sec: 0 };
  const A = BY.audio = { ready: false, ctx: null, libs: [], S: null, farm: null, NUL, t: 0, mute: !!(BY.q && BY.q.get('mute') !== null && BY.q.get('mute') !== '0'), stats: { ms: 0, max: 0, voices: 0, sounding: 0, played: 0, unknown: {} }, onready: [] };
  A.lib = (fn, order) => { A.libs.push([fn, order || 0]); };
  const DEF = { master: .9, sfx: 1, music: .7, voice: .9 }, setting = k => { const s = G && G.settings; const v = s && s[k] !== undefined ? +s[k] : DEF[k] === undefined ? 1 : DEF[k]; return v === v ? pow(sat(v), 1.6) : 1; };

  /* ================= 1. sample bank: buffers arrive from the render farm in the background ================= */
  const bank = new Map(), found = new Map(); let ALIAS = {};
  const entry = name => { let e = bank.get(name); if (!e) { const d = A.S && A.S.defs && A.S.defs[name]; if (!d) return null; bank.set(name, e = { d, name, b: [], ask: 0, last: -1, n: 0, t: -1, v: null, g: db(d.db) }); } return e; };
  const want = (e, v, pri) => { if (e.b[v]) return; e.ask |= 1 << v; A.farm.want(e.name, v, pri); };
  /* another variation every time */
  const pickB = e => { const n = e.d.n; let k = -1, c = 0; for (let i = 0; i < n; i++) if (e.b[i] && (i !== e.last || e.n === 1) && random() * ++c < 1) k = i; if (k < 0) return null; e.last = k; e.used = A.t; return e.b[k]; };
  A.alias = o => { ALIAS = Object.assign(ALIAS, o); found.clear(); };
  /* unknown names: table first, then the known name that shares most words */
  const find = name => {
    let e = found.get(name); if (e !== undefined) return e; if (!A.S || !A.S.defs) return null; e = entry(name) || (ALIAS[name] ? entry(ALIAS[name]) : null) || entry('ui_' + name);
    if (!e && typeof name === 'string') { const w = name.toLowerCase().split(/[_\-\s]+/); let b = null, bs = 0; for (const k in A.S.defs) { if (/^(ir_|i_|ui_|mus_)/.test(k)) continue; const q = k.split('_'); let s = 0; w.forEach((x, i) => { const j = q.indexOf(x); if (j >= 0) s += (i === 0 ? 2 : 1.4) + (j === i ? .3 : 0); }); s -= q.length * .1; if (s > bs) { bs = s; b = k; } } if (bs > 1.2) e = entry(b); A.stats.unknown[name] = e ? e.name : null; }
    found.set(name, e || null); return e || null;
  };
  A.has = name => !!(A.S && A.S.defs && (A.S.defs[name] || ALIAS[name])); A.names = () => A.S && A.S.defs ? Object.keys(A.S.defs).filter(k => !/^(ir_|i_|mus_)/.test(k)) : [];
  /* raw access for the music and the voices */
  A.buffer = (name, v) => { const e = entry(name); if (!e) return null; e.used = A.t; if (e.b[v || 0]) return e.b[v || 0]; want(e, v || 0, 40); return null; };
  A.need = (names, pri) => { for (const n of names) { const e = entry(n); if (e) for (let v = 0; v < e.d.n; v++) want(e, v, pri || 60); } };
  /* rare sounds are thrown away again when much memory is in use (they can be made anew at any time) */
  A.keep = names => { for (const n of names) { const e = entry(n); if (e) e.keep = true; } };
  const sweep = () => { let mb = 0; const l = []; for (const e of bank.values()) { let b = 0; for (const x of e.b) if (x) b += x.length * x.numberOfChannels; if (!b) continue; b /= 262144; mb += b; if (e.d.pre === 2 && !e.keep && A.t - (e.used || 0) > 200 && !voices.some(v => v.e === e)) l.push([e.used || 0, b, e]); } if (mb > 150) { l.sort((a, b) => a[0] - b[0]); for (const [, b, e] of l) { if (mb < 125) break; e.b = []; e.n = e.ask = 0; mb -= b; } } A.stats.mb = Math.round(mb); };
  const arrive = (j, m) => { if (m.err) return; const e = entry(j.name), b = new AudioBuffer({ length: max(1, m.ch[0].length), numberOfChannels: m.ch.length, sampleRate: m.sr }); m.ch.forEach((c, i) => b.copyToChannel(c, i)); e.b[j.v] = b; e.n++; for (const v of voices) if (v.st === 0 && v.e === e) v.begin(); if (j.name.startsWith('ir_')) roomCheck(); };

  /* ================= 2. mixer ================= */
  const N = A.nodes = {}, B = A.bus = {}; const duck = new Set(), filt = new Map();
  /* volume change of the compressor itself (make-up gain) is taken out again: LIM */
  const LIM = .6578, MAKE = 4.6;
  function graph(c) {
    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; }, lpf = f => { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; q.Q.value = -3; return q; }; N.gain = gain; N.lpf = lpf;
    N.master = gain(0); N.lim = c.createDynamicsCompressor(); const L = N.lim; L.threshold.value = -9; L.knee.value = 7; L.ratio.value = 14; L.attack.value = .002; L.release.value = .17; N.post = gain(LIM * .5); N.clip = c.createWaveShaper(); const cv = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = abs(x); cv[i] = (x < 0 ? -1 : 1) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } N.clip.curve = cv; N.master.connect(L); L.connect(N.post); N.post.connect(N.clip); N.clip.connect(c.destination);
    N.world = gain(1); N.f1 = lpf(20000); N.f2 = lpf(20000); N.world.connect(N.f1); N.f1.connect(N.f2); N.f2.connect(N.master); N.rin = gain(1); N.rev = gain(1); N.rev.connect(N.world);
    for (const k of ['sfx', 'amb', 'voice']) { B[k] = { dry: gain(1), wet: gain(1) }; B[k].dry.connect(N.world); B[k].wet.connect(N.rin); }
    B.ui = { dry: gain(1), wet: gain(0) }; B.ui.dry.connect(N.master); N.mf = lpf(20000); N.md = gain(1); B.music = { dry: gain(1), wet: gain(0) }; B.music.dry.connect(N.mf); N.mf.connect(N.md); N.md.connect(N.master);
    /* one signal bends the pitch of everything in the world (slow motion, dizziness) */
    N.bend = c.createConstantSource(); N.bend.offset.value = 0; N.bend.start(); N.mbend = c.createConstantSource(); N.mbend.offset.value = 0; N.mbend.start(); volumes(true);
  }
  const to = (p, v, tau) => { p.setTargetAtTime(v, A.ctx.currentTime, tau || .05); };
  function volumes(first) { if (!A.ctx) return; const s = setting('sfx'), V = { sfx: s, amb: s * setting('amb'), voice: setting('voice'), ui: min(1, .25 + s) * (s > 0 ? 1 : 0) * setting('ui') * 1.05, music: setting('music') * .58 }; /* game music about -19 LUFS at the default settings, steps and blows stand above it */ for (const k in V) { if (first) { B[k].dry.gain.value = V[k]; B[k].wet.gain.value = V[k]; } else { to(B[k].dry.gain, V[k]); to(B[k].wet.gain, V[k]); } } to(N.master.gain, setting('master') * MAKE, first ? .25 : .05); }
  A.duck = (on, why) => { if (on) duck.add(why || 'talk'); else duck.delete(why || 'talk'); };
  A.filter = (id, k) => { k = sat(+k || 0); if (k > .003) filt.set(id, k); else filt.delete(id); };

  /* ---- reverb: one convolver per kind of place, cross-faded ---- */
  const ROOMS = { bath: [.8, .8], corridor: [.5, .55], atrium: [.55, .75], hall: [.36, .9], room: [.24, 1], stair: [.66, .6], outdoor: [.2, 1.1], shed: [.3, 1], dead: [.2, 1] }, conv = {}; let room = 'hall', roomT = 0;
  const KIND = [[/bath|shower|toilet|wash|laundry|tile|浴|廁|洗/i, 'bath'], [/stair|樓梯/i, 'stair'], [/atrium|void|中庭|天井/i, 'atrium'], [/shed|canopy|carport|車棚|雨棚|porch/i, 'shed'], [/corr|gallery|走廊|梯廳/i, 'corridor'], [/lobby|lounge|hall|foyer|玄關|大廳|交誼|門廳|會客/i, 'hall'], [/room|office|store|寢|房|室|值班|倉/i, 'room'], [/out|street|road|garden|front|site|yard|park|roof|open|門口|馬路|戶外|庭園|停車|前|頂/i, 'outdoor']];
  A.roomOf = (z, x, y, w) => { if (z) for (const s of [z.reverb, z.name, z.label]) if (typeof s === 'string') { if (ROOMS[s]) return s; for (const [re, k] of KIND) if (re.test(s)) return k; } const P = BY.phys; if (P && P.ray) { try { const h = P.ray(x, y, w, 0, 1, 0, 14, null); if (!h) return 'outdoor'; if (h.t > 5) return 'atrium'; let s = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = P.ray(x, y, w, a, 0, b, 9, null); s += q ? q.t : 9; } return s < 9 ? 'room' : 'hall'; } catch (e) { } } return 'hall'; };
  const convolver = (k, b) => { const c = A.ctx, q = c.createConvolver(); q.normalize = false; q.buffer = b.sampleRate === c.sampleRate ? b : resamp(b, c.sampleRate); const g = N.gain(0); g.connect(q); q.connect(N.rev); conv[k] = { q, g, on: false, off: 0 }; };
  function roomCheck() { if (!A.ctx) return; const c = A.ctx; for (const k in ROOMS) { const b = bank.get('ir_' + k); if (!conv[k] && k === room && b && b.b[0]) convolver(k, b.b[0]); const r = conv[k]; if (!r) continue; if (k === room) { if (!r.on) { r.on = true; N.rin.connect(r.g); } r.off = 0; to(r.g.gain, ROOMS[k][0], .22); } else if (r.on && !r.off) { to(r.g.gain, 0, .3); r.off = A.t + 2.2; } } }
  const resamp = (b, sr) => { const n = Math.floor(b.duration * sr), o = new AudioBuffer({ length: n, numberOfChannels: b.numberOfChannels, sampleRate: sr }); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c), k = b.sampleRate / sr; for (let i = 0; i < n; i++) { const p = i * k, j = p | 0; y[i] = (x[j] || 0) + ((x[j + 1] || 0) - (x[j] || 0)) * (p - j); } } return o; };
  /* loading an impulse response costs some milliseconds: all of them are prepared one after another in the first seconds, not when somebody opens a door */
  let warmT = 0; const warm = dr => { if ((warmT -= dr) > 0) return; warmT = .35; for (const k in ROOMS) if (!conv[k]) { const b = bank.get('ir_' + k); if (b && b.b[0]) { convolver(k, b.b[0]); return; } } if (Object.keys(conv).length === Object.keys(ROOMS).length) warmT = 1e9; };
  A.resamp = resamp; const setRoom = k => { if (k === room) return; room = k; A.room = k; roomCheck(); }; A.room = room;

  /* ================= 3. sound in space ================= */
  const L = A.ear = { x: 0, y: 1.6, z: 0, yaw: 0, sn: 0, cs: 1 }, IG = [], RO = { ignore: IG }, DOORS = []; let rays = 0;
  const free = (ax, ay, az, bx, by, bz, ig) => { const dx = bx - ax, dy = by - ay, dz = bz - az, d = hypot(dx, dy, dz); if (d < .2) return true; rays++; IG.length = 0; if (ig) IG.push(ig); return !BY.phys.ray(ax, ay, az, dx / d, dy / d, dz / d, d - .12, RO); };
  /* how much is in the way, 0 free … 1 behind walls: up to three obstacles in a row, by thickness and material */
  const blocked = (x, y, z) => {
    let dx = x - L.x, dy = y - L.y, dz = z - L.z; const d = hypot(dx, dy, dz); if (d < .5) return 0; dx /= d; dy /= d; dz /= d; let ox = L.x, oy = L.y, oz = L.z, left = d - .18, open = 1; IG.length = 0;
    for (let k = 0; k < 3; k++) { rays++; const h = BY.phys.ray(ox, oy, oz, dx, dy, dz, left, RO); if (!h) break; const c = h.c, t = h.t; let l; if (c.tag === 'door') l = c.surf === 'glass' ? .45 : .55; else if (h.surf === 'glass') l = .5; else if (c.ref && c.ref.npc) l = .04; else if (abs(h.ny) > .7 && c.k !== 'cyl') l = .96; else { const H = c.hi !== undefined && c.lo !== undefined ? c.hi - c.lo : 3; l = H < 1.35 ? .14 : H < 2.1 ? .5 : c.k === 'cyl' ? .12 : .88; } open *= 1 - l; if (open < .06) break; IG.push(c); ox += dx * t; oy += dy * t; oz += dz * t; left -= t; if (left < .1) break; }
    return 1 - open;
  };
  /* the way round: through the void of the atrium between storeys, or through an open door. Then the sound seems to come from there */
  const wayRound = v => {
    const S = BY.SHELL, dy = v.y - L.y; v.via = 0; if (abs(dy) > 1.7 && abs(v.x) < 7 && abs(L.x) < 7 && v.z > -1 && v.z < 29 && L.z > -1 && L.z < 29 && L.y > -.5) { const X = (S && S.hAtr || 4.35) - .25, cz = z => min(27.4, max(.6, z)), ax = min(X, max(-X, L.x)), az = cz(L.z), bx = min(X, max(-X, v.x)), bz = cz(v.z); if (free(L.x, L.y, L.z, ax, L.y + .25, az) && free(bx, v.y + .25, bz, v.x, v.y, v.z)) { v.via = 1; v.vx = ax; v.vy = L.y + (dy > 0 ? .9 : -.6); v.vz = az; v.path = hypot(ax - L.x, az - L.z) + hypot(bx - ax, dy, bz - az) + hypot(v.x - bx, v.z - bz); return .2; } }
    if (!DOORS.length) return 1; let b1 = null, d1 = 1e9, b2 = null, d2 = 1e9; for (const o of DOORS) { if (abs(o.y - v.y) > 2.2 || abs(o.y - L.y) > 2.2) continue; const p = hypot(o.x - L.x, o.z - L.z) + hypot(o.x - v.x, o.z - v.z); if (p < d1) { b2 = b1; d2 = d1; b1 = o; d1 = p; } else if (p < d2) { b2 = o; d2 = p; } }
    for (const [o, p] of [[b1, d1], [b2, d2]]) if (o && p < v.dist * 2.2 + 5 && free(L.x, L.y, L.z, o.x, o.y, o.z, o.c) && free(o.x, o.y, o.z, v.x, v.y, v.z, o.c)) { v.via = 1; v.vx = o.x; v.vy = o.y; v.vz = o.z; v.path = p; return .16; } return 1;
  };
  const occlude = v => { if (!BY.phys || !BY.phys.ray) return 0; try { const o = blocked(v.x, v.y, v.z); if (o < .3) { v.via = 0; return o; } const w = wayRound(v); if (w >= o) { v.via = 0; return o; } return w; } catch (e) { return 0; } };
  const doorScan = () => { DOORS.length = 0; const R = BY.rt; if (!R || !R.doors) return; for (const d of R.doors.values()) if (d.k > .25 && abs(d.e.y - L.y) < 4.5 && abs(d.x - L.x) < 16 && abs(d.z - L.z) < 16) { const w = d.w / 2; DOORS.push({ x: d.e.x + cos(d.e.ry) * w, y: d.e.y + 1.3, z: d.e.z - sin(d.e.ry) * w, c: d.coll }); } };

  /* ================= 4. voices ================= */
  const voices = [], VMAX = 46; let seq = 0;
  const place = v => { const a = v.at; if (!a) return; let x, y, z; if (a.isObject3D) { const m = a.matrixWorld.elements; x = m[12]; y = m[13]; z = m[14]; } else { const q = a.x === undefined && a.body ? a.body : a; x = q.x; y = q.y; z = q.z; } if (fin(x) && fin(z)) { v.x = x; v.y = (fin(y) ? y : L.y) + v.dy; v.z = z; } };
  class Voice {
    constructor(e, o, loop) {
      const d = this.d = e.d; this.e = e; this.name = e.name; this.loop = loop; this.st = 0; this.id = null; this.n = ++seq; this.t0 = A.t; this.vol = o.vol === undefined ? 1 : max(0, +o.vol || 0); this.rate = o.rate > 0 ? +o.rate : 1; this.lp = o.lp || 0; this.pan = o.pan || 0; this.delay = o.delay || 0; this.fade = o.fade || 0; this.bus = o.bus || d.bus || 'sfx';
      const me = BY.player; this.at = o.at && o.at !== me && !(me && o.at === me.body) ? o.at : null; this.dy = o.dy !== undefined ? o.dy : this.at && (this.at.seed !== undefined || this.at.npc) ? 1.1 : 0; this.head = !(this.at || (o.x !== undefined && !(o.at && !this.at))); this.x = fin(o.x) ? o.x : L.x; this.y = fin(o.y) ? o.y : L.y; this.z = fin(o.z) ? o.z : L.z; place(this);
      this.jit = loop ? 1 : pow(2, (random() * 2 - 1) * (d.pr === undefined ? 60 : d.pr) / 1200); this.g0 = e.g * (loop ? 1 : db((random() * 2 - 1) * (d.vr === undefined ? 1.4 : d.vr))); this.fk = this.fade > 0 ? 0 : 1; this.occ = 0; this.occT = 0; this.occAt = 0; this.via = 0; this.path = 0; this.dist = 0; this._g = this._w = this._p = this._f = -1; this.wait = loop ? 1e18 : A.t + .28; this.until = 0; this.refK = o.ref; this.maxK = o.max;
    }
    get playing() { return this.st !== 2; }
    set(o) { if (!o) return this; if (o.at !== undefined && o.at !== this.at) this.at = o.at; if (fin(o.x)) { this.x = o.x; this.head = false; } if (fin(o.y)) this.y = o.y; if (fin(o.z)) this.z = o.z; if (fin(o.vol)) this.vol = max(0, o.vol); if (fin(o.rate) && o.rate > 0 && abs(o.rate - this.rate) > .001) { this.rate = o.rate; if (this.src) to(this.src.playbackRate, min(8, this.rate * this.jit), .04); } if (o.lp !== undefined) this.lp = o.lp || 0; return this; }
    /* loudness and direction now; writes _t* targets */
    calc() {
      let g = this.vol * this.g0 * this.fk, pan = this.pan, w = g * (this.d.wet === undefined ? .3 : this.d.wet), f = this.lp || 20000;
      if (!this.head) {
        place(this); let dx = this.x - L.x, dy = this.y - L.y, dz = this.z - L.z, d = hypot(dx, dy, dz); this.dist = d; let path = d; if (this.via) { dx = this.vx - L.x; dy = this.vy - L.y; dz = this.vz - L.z; path = max(d, this.path); }
        const ref = this.refK || this.d.ref || 1.5, mx = this.maxK || this.d.max || 25, r = ROOMS[room][1], o = this.occ, far = 1 - smooth(mx * .55, mx, path), h = hypot(dx, dz), a = atan2(dx, -dz) - L.yaw, cs = cos(a), k = ref / (ref + r * max(0, path - ref)) * far, kw = ref / (ref + .35 * r * max(0, path - ref)) * far;
        const e = h / (hypot(h, dy) || 1), oc = db(-15 * o); g *= k * oc; w *= kw * db(-9 * o) * 1.7; pan = sin(a) * e * sat(h / .8) * .93; f = min(f, o > .02 ? 17000 * pow(.021, o) : 20000, 20000 / (1 + path / 45)); if (cs < 0 && h > .4) { f = min(f, 20000 * (1 + cs * .74 * e)); g *= 1 + cs * .14 * e; } this.aud = g * (.3 + this.fk);
      } else this.aud = g * 2;
      this.tg = g; this.tw = w; this.tp = pan; this.tf = f;
    }
    begin() {
      if (this.st === 1 || this.st === 2 || !A.ctx) return false; if (!this.head && this.loop) { place(this); const d = hypot(this.x - L.x, this.y - L.y, this.z - L.z); this.dist = d; if (d > (this.maxK || this.d.max || 25) * (this.st === 3 ? .96 : 1.04)) { this.st = 3; return true; } }
      const b = pickB(this.e); if (!b) { for (let v = 0; v < min(this.d.n, 2); v++) want(this.e, v, 0); return false; }
      if (this.e.n < this.d.n) for (let v = 0; v < this.d.n; v++) want(this.e, v, 30); if (!room4(this)) { if (!this.loop) this.st = 2; return !this.loop; }
      const c = A.ctx, s = this.src = c.createBufferSource(), f = this.nf = c.createBiquadFilter(), g = this.ng = c.createGain(), w = this.nw = c.createGain(), bus = B[this.bus] || B.sfx; s.buffer = b; s.loop = this.loop; s.playbackRate.value = min(8, this.rate * this.jit); if (s.detune && this.bus !== 'ui' && this.bus !== 'music') N.bend.connect(s.detune); /* Safari has no detune here: then slow motion only sounds dull */ f.type = 'lowpass'; f.Q.value = -3;
      if (!this.head) { this.occ = this.occT = this.d.far ? 0 : occlude(this); this.occAt = A.t + .2 + random() * .15; } if (this.loop && this.fade <= 0) { this.fade = .06; this.fk = 0; } if (this.st === 3) this.fk = 0; this.calc(); const p = this.np = G && G.settings && G.settings.hrtf && !this.head && this.d.ch !== 2 && b.numberOfChannels === 1 ? c.createPanner() : c.createStereoPanner(); if (p.pan) p.pan.value = this.tp; else { p.panningModel = 'HRTF'; p.rolloffFactor = 0; this.hr(p, true); }
      g.gain.value = this._g = this.tg; w.gain.value = this._w = this.tw; f.frequency.value = this._f = this.tf; this._p = this.tp; s.connect(f); f.connect(g); g.connect(p); p.connect(bus.dry); f.connect(w); w.connect(bus.wet); s.onended = () => this.free(s, f, g, w, p); const t = c.currentTime + this.delay; s.start(t, this.loop && !this.z ? random() * b.duration * .98 : 0); this.st = 1; this.len = b.duration / (this.rate * this.jit); this.fix = !this.loop && this.len < .45 && !this.at; A.stats.played++; return true;
    }
    hr(p, first) { const a = atan2((this.via ? this.vx : this.x) - L.x, -((this.via ? this.vz : this.z) - L.z)) - L.yaw, dy = (this.via ? this.vy : this.y) - L.y, h = max(.6, this.dist), y = max(-1, min(1, dy / h)), c = Math.sqrt(1 - y * y), X = sin(a) * c, Y = y, Z = -cos(a) * c; if (first) { p.positionX.value = X; p.positionY.value = Y; p.positionZ.value = Z; } else { to(p.positionX, X, .03); to(p.positionY, Y, .03); to(p.positionZ, Z, .03); } }
    free(s, f, g, w, p) { for (const n of [s, f, g, w, p]) { try { n.disconnect(); } catch (e) { } } try { N.bend.disconnect(s.detune); } catch (e) { } if (this.src === s) { this.src = null; if (this.st === 1) { this.st = 2; if (this.ok) this.ok(); } } }
    /* let go of the nodes (fade seconds); the voice itself may live on as a sleeping loop */
    drop(fade) { const s = this.src; if (!s) return; const t = A.ctx.currentTime; fade = max(.012, fade || 0); this.src = null; for (const q of [this.ng.gain, this.nw.gain]) { q.cancelScheduledValues(t); q.setTargetAtTime(0, t, fade / 4); } try { s.stop(t + fade * 1.25 + .02); } catch (e) { } }
    stop(fade) { if (this.st === 2) return; this.drop(fade === undefined ? .06 : fade); this.st = 2; if (this.id !== null && loops.get(this.id) === this) loops.delete(this.id); if (this.ok) this.ok(); }
    get done() { return this.st === 2 ? Promise.resolve() : this._d || (this._d = new Promise(k => { this.ok = k; })); }
    get sec() { return this.len || 0; }
    tick(now) {
      if (this.fk < 1) this.fk = this.fade > 0 ? min(1, this.fk + A.dt * (this.half ? 2 : 1) / this.fade) : 1; if (!this.head && !this.d.far && A.t > this.occAt && rays < 14) { this.occT = occlude(this); this.occAt = A.t + (this.loop ? .3 : .16) + this.dist * .012; } this.occ += (this.occT - this.occ) * .3; this.calc();
      if (this.loop && !this.head && this.dist > (this.maxK || this.d.max || 25) * 1.06) { this.drop(.2); this.st = 3; this.occAt = 0; return; }
      const g = this.tg, w = this.tw; if (abs(g - this._g) > this._g * .025 + 1e-5) { this.ng.gain.setTargetAtTime(this._g = g, now, .028); } if (abs(w - this._w) > this._w * .04 + 1e-5) { this.nw.gain.setTargetAtTime(this._w = w, now, .05); } if (abs(this.tf - this._f) > this._f * .04) { this.nf.frequency.setTargetAtTime(this._f = this.tf, now, .05); }
      if (abs(this.tp - this._p) > .012) { this._p = this.tp; if (this.np.pan) this.np.pan.setTargetAtTime(this.tp, now, .025); else this.hr(this.np, false); }
    }
  }
  /* limits: per name and in total; the least important voice gives way */
  const room4 = v => {
    let n = 0, own = 0, old = null, low = null, ls = 1e9; for (const q of voices) { if (q.st !== 1 || q === v || !q.src) continue; n++; if (q.e === v.e) { own++; if (!old || q.n < old.n) old = q; } const s = (q.d.pri === undefined ? 4 : q.d.pri) * .06 + min(.5, q.aud || 0) + (q.loop ? .05 : 0) + (q.head ? .15 : 0); if (s < ls) { ls = s; low = q; } }
    const lim = v.d.lim || (v.loop ? 5 : 5); if (own >= lim && old) { if (v.loop && !old.loop) return true; if (v.loop) return false; old.stop(.03); n--; } if (n >= VMAX) { v.calc(); const s = (v.d.pri === undefined ? 4 : v.d.pri) * .06 + min(.5, v.aud || 0) + (v.loop ? .05 : 0) + (v.head ? .15 : 0); if (!low || s < ls) return false; if (low.loop) { low.drop(.05); low.st = 3; } else low.stop(.04); } return true;
  };
  /* sounds that go on for ever, played without loop:true: once() seconds, then they fade away */
  const ONCE = { pour: 1.6, pour_cup: 1.3, spray: .7, jet: .7, projector: 4.5, applause: 5, drain: 3, gun_fill: 1.5, bike_freewheel: 1.1, breath: 3.4, snore: 3.8, deskphone_ring: 2.6, phone_ring: 4, alarm_clock: 4, alarm_bell: 5, siren_horn: 3.6, door_alarm: 4, wind: 4, wind_roof: 4, brush_teeth: 3, broom_sweep: 1.6, tap_run: 3, shower_run: 4, hairdryer: 2.5, dizzy: 2.4, crowd_murmur: 6, heartbeat: 4, lamp_buzz: 1.2, slipper_fly: .6, tyre_squeal: .8, bike_brake: .7, bike_chain: 1.2, scooter_hum: 1.6, gate_motor: 5 };
  A.play = function (name, o) {
    o = o || {}; if (A.mute) return NUL; const e = find(name); if (!e) return NUL; const loop = !!(o.loop || e.d.loop); if (!A.ctx && !loop) return NUL;
    if (!loop) { if (A.asleep) return NUL; const l = e.v; if (l && !o.delay && e.t > A.ctx.currentTime - .036 && l.st !== 2 && l.delay === 0 && (o.x === undefined || (abs(l.x - o.x) < 1 && abs(l.z - o.z) < 1))) { if (o.vol > l.vol) l.set({ vol: o.vol }); return l; } }
    const v = new Voice(e, o, loop); if (loop && !o.loop) { v.until = A.t + (o.sec || ONCE[e.name] || 4) + (o.delay || 0); v.tail = .45; v.z = 1; } if (!loop) { e.t = A.ctx.currentTime; e.v = v; if (!v.head) { const d = hypot(v.x - L.x, v.y - L.y, v.z - L.z); if (d > (v.maxK || e.d.max || 25)) return NUL; } } v.begin(); if (v.st !== 2) voices.push(v); return v;
  };
  /* a finished AudioBuffer (spoken lines) as a sound in the world; d like the options of S.def */
  A.playBuffer = (b, o, d) => { if (!A.ctx || A.asleep || A.mute) return NUL; d = Object.assign({ n: 1, db: -8, pr: 0, vr: 0 }, d); const v = new Voice({ d, name: d.name || 'speech', b: [b], ask: 1, last: -1, n: 1, t: -1, v: null, g: db(d.db) }, o || {}, !!d.loop); v.begin(); if (v.st !== 2) voices.push(v); return v; }; A.setting = setting;
  /* a place without a sample: distance, direction and walls for the loudspeakers of the music. .sense(sec) -> .tg level .tw reverb .tp pan .tf low-pass */
  A.spot = (d, o) => { const v = new Voice({ d: Object.assign({ n: 1, db: 0, pr: 0, vr: 0 }, d), name: 'spot', b: [], n: 0, g: 1 }, o, true); v.fk = 1; v.sense = dt => { A.dt = A.dt || .016; if (A.t > v.occAt) { v.occT = occlude(v); v.occAt = A.t + .3; } v.occ += (v.occT - v.occ) * min(1, dt * 8); v.calc(); return v; }; return v; };
  const loops = new Map(), RUN = { tv_far: 'tv_talk', cat: 'cat_purr' };      // a single event far away -> the same thing running on, near
  A.loop = function (id, name, o) { let v = loops.get(id); if (!name) { if (v) v.stop(o && o.fade !== undefined ? o.fade : .18); return NUL; } if (A.mute) return NUL; const e = find(RUN[name] || name); if (!e) return NUL; if (v && v.st !== 2 && v.e === e) return v.set(o); if (v) v.stop(.18); v = new Voice(e, Object.assign({ fade: .14 }, o), true); v.id = id; loops.set(id, v); v.begin(); if (v.st !== 2) voices.push(v); return v; };
  A.hold = function (id, name, o) { const v = A.loop('hold:' + id, name, name ? Object.assign({ fade: .05 }, o) : o); if (v !== NUL) v.until = A.t + .16; return v; };
  A.ui = (name, o) => { if (typeof name !== 'string') return NUL; return A.play(name.startsWith('ui_') ? name : 'ui_' + name, o); };
  A.loops = loops; A.voices = voices;
  A.now = () => voices.filter(v => v.st === 1).map(v => v.name + (v.id ? ' [' + v.id + ']' : '') + (v.head ? '' : ' ' + v.dist.toFixed(1) + 'm') + ' ' + (20 * Math.log10((v._g || 0) + 1e-9)).toFixed(0) + 'dB' + (v.occ > .05 ? ' occ' + v.occ.toFixed(2) + (v.via ? '*' : '') : ''));

  /* ---- footsteps ---- */
  const SURF = { vinyl: 'vinyl', tile: 'tile', wet: 'wet', concrete: 'concrete', asphalt: 'asphalt', metal: 'metal', grass: 'grass', wood: 'wood', gravel: 'gravel', carpet: 'carpet', wall: 'concrete', glass: 'tile', rubber: 'vinyl', door: 'wood', dirt: 'grass', soil: 'grass', mud: 'wet', plastic: 'vinyl', stone: 'concrete', steel: 'metal', bed: 'carpet', cloth: 'carpet', mat: 'carpet', card: 'carpet', paint: 'concrete' };
  let foot = 1; A.step = function (o) {
    if (!A.ctx) return NUL; const me = o.who === 'player' || o.who === undefined && o.x === undefined, P = BY.player, sf = SURF[o.surf] || 'vinyl', sp = o.speed || 2.4, land = !!o.land, sh = o.shoe || (me ? P && P.shoe || 'slipper' : null) || 'trainer', n = 'step_' + sf + '_' + (sh === 'trainer' || sh === 'slipper' || sh === 'bare' ? sh : 'trainer') + '_' + (land ? 'l' : sp > 3.4 ? 'r' : 'w'); foot = -foot;
    const vol = (land ? .55 + .5 * sat((o.land - 1.5) / 6) : o.crouch || sp < 1.6 ? .3 + .1 * sp : sp > 3.4 ? 1 : .72) * (o.vol === undefined ? 1 : o.vol); return me ? A.play(n, { vol, pan: foot * .13 }) : A.play(n, { x: o.x, y: o.y + .05, z: o.z, vol });
  };

  /* ================= 5. start, every frame ================= */
  A.unlock = function () {
    if (A.mute || !AC) return false; if (A.ctx) { if (A.ctx.state !== 'running' && A.ctx.state !== 'closed' && !document.hidden) A.ctx.resume(); return true; /* also 'interrupted' (telephone call on iOS) */ } let c; try { c = new AC({ latencyHint: 'interactive', sampleRate: 44100 }); } catch (e) { try { c = new AC(); } catch (q) { A.mute = true; return false; } }
    A.ctx = c; graph(c); A.ready = true; if (c.state === 'suspended') c.resume(); ears(); roomCheck(); for (const v of voices) if (v.st === 0) v.begin(); for (const f of A.onready.splice(0)) { try { f(c); } catch (e) { console.error('[audio]', e); } } return true;
  };
  const ears = () => { const C = BY.cam; if (!C || !C.pos) return; L.x = C.pos.x; L.y = C.pos.y; L.z = C.pos.z; L.yaw = C.yaw || 0; };
  let memT = 20, _wf = 20000, _wg = 1, _mf = 20000, _md = 1, _b = 0, _mb = 0, scanT = 0, odd = 0; const mixTo = (cur, v, p, tau, rel) => { if (abs(v - cur) <= abs(cur) * (rel || .02) + 1e-4) return cur; to(p, v, tau); return v; };
  function mix(dr) {
    const s = G ? G.state : 'play'; let k = 0, dz = 0; for (const [id, v] of filt) { if (v > k) k = v; if (id === 'dizzy') dz = v; } let g = 1 - .45 * k, mk = k * .5, mg = 1, slow = G ? sat((G.slowmo || 1) * (G.timeScale || 1)) || 1 : 1; if (slow < .98 && s !== 'pause') { k = max(k, .42 * (1 - slow) + .08); mk = max(mk, .3 * (1 - slow)); }
    if (s === 'pause') { k = max(k, .62); g *= .16; mk = max(mk, .42); mg = .6; } else if (s === 'title' || s === 'boot') g *= .3; else if (s === 'dead' || s === 'busted') { k = max(k, .5); g *= .55; }
    if (duck.size) { mg *= .42; } A.duckAmb = duck.size ? .7 : 1; const wob = dz ? sin(A.t * 2.1) * dz : 0;
    _wf = mixTo(_wf, min(20000, 20000 * pow(.02, k) * (1 + .3 * wob)), N.f1.frequency, .09); if (N._f2 !== _wf) { N._f2 = _wf; to(N.f2.frequency, min(20000, _wf * 1.3), .09); } _wg = mixTo(_wg, g, N.world.gain, .1); _mf = mixTo(_mf, 20000 * pow(.02, mk), N.mf.frequency, .12); _md = mixTo(_md, mg, N.md.gain, .16);
    _b = mixTo(_b, (slow < .98 && s !== 'pause' ? max(-1700, 1200 * Math.log2(max(.05, slow)) * .5) : 0) + wob * 70, N.bend.offset, .06, .01); _mb = mixTo(_mb, slow < .98 && s !== 'pause' ? max(-700, 1200 * Math.log2(max(.05, slow)) * .16) : wob * 25, N.mbend.offset, .1, .01);
  }
  A.tickers = [];     // other audio files: fn(dt, dtReal)
  let SYS = null; if (G && G.system) SYS = G.system('audio', 80, {
    always: true,
    init() {
      const F = A.farm; if (!F) return; A.libs.sort((a, b) => a[1] - b[1]); F.cb = arrive; const cores = navigator.hardwareConcurrency || 4; F.start(A.libs.map(l => l[0]), cores > 5 ? 2 : 1); if (A.mute) return; let i = 0;
      for (const p of [0, 1]) for (const k in A.S.defs) { const d = A.S.defs[k]; if ((d.pre === undefined ? 1 : d.pre) !== p) continue; const e = entry(k); for (let v = 0; v < d.n; v++) want(e, v, 100 + p * 1000 + v * 300 + i++ * .1); }
      for (const f of A.oninit || []) f();
    },
    reset() { for (const v of voices.slice()) if (!(v.id && /^(amb|w):/.test(v.id))) v.stop(.12); duck.clear(); filt.clear(); for (const f of A.onreset || []) { try { f(); } catch (e) { console.error('[audio] reset', e); } } },
    save: () => A.onsave ? A.onsave() : {}, load(o) { if (A.onload) A.onload(o || {}); },
    update(dt, dr) {
      const t0 = performance.now(); A.dt = dr; A.t += dr; if (A.farm) A.farm.tick(G.state === 'play' ? 2.5 : 7); for (const f of A.tickers) { try { f(dt, dr); } catch (e) { G.report('audio tick', e); } } if (!A.ctx) return;
      ears(); warm(dr); rays = 0; scanT -= dr; if (scanT <= 0) { scanT = .3; doorScan(); const z = BY.rt && BY.rt.zoneAt ? BY.rt.zoneAt(L.x, L.y - .4, L.z) : null; setRoom(filt.has('wardrobe') ? 'dead' : A.roomOf(z, L.x, L.y, L.z)); for (const k in conv) { const r = conv[k]; if (r.off && A.t > r.off) { r.off = 0; r.on = false; try { N.rin.disconnect(r.g); } catch (e) { } } } }
      if ((memT -= dr) < 0) { memT = 25; sweep(); } mix(dr); const now = A.ctx.currentTime; odd ^= 1; let n = 0;
      for (let i = voices.length - 1; i >= 0; i--) { const v = voices[i]; if (v.until && A.t > v.until && v.st !== 2) v.stop(v.tail || .09); if (v.st === 2) { voices[i] = voices[voices.length - 1]; voices.pop(); continue; } if (v.st === 0) { if (A.t > v.wait) v.st = 2; continue; } if (v.st === 3) { if ((v.n + G.frame) % 12 === 0) v.begin(); continue; } n++; if (v.fix || (v.n & 1) !== odd) { v.half = 1; continue; } v.tick(now); }
      const q = performance.now() - t0, S = A.stats; S.voices = voices.length; S.sounding = n; S.ms += (q - S.ms) * .05; if (q > S.max) S.max = q;
    }
  });
  if (BY.on) BY.on('setting', k => { if (/^(master|sfx|music|voice|amb|ui)$/.test(k)) volumes(); });
  if (typeof window.addEventListener === 'function') { for (const e of ['pointerdown', 'mousedown', 'keydown', 'touchend']) window.addEventListener(e, () => A.unlock(), { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { A.asleep = document.hidden; if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); }); }

  /* the other files replace these */
  A.music = () => { }; A.intensity = () => { }; A.stinger = () => NUL; A.say = t => ({ stop() { }, done: Promise.resolve(), sec: max(1, String(t || '').length * .2) }); A.babble = () => NUL; A.voice = () => NUL;
  A.radio = { stations: [], current: null, song: null, play() { }, next() { }, prev() { }, off() { } }; void SYS;
})();
