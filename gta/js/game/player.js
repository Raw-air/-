/* 碧苑 — the first-person player and the camera. (owner: main; contract in docs/GAME.md)
   BY.player.body {x,y,z,r,h,onGround,surf,...}   feet position    .yaw .pitch radians (yaw 0 = north/-z, 90 deg = east/+x)    BY.yawOf(ry) turns a mark/object ry into a yaw
     .hp .sta (0..1) .state 'walk'|'seat'|'lie'|'vehicle'|'climb'|'down'|'dead'|'script'    .speed (m/s now) .crouched .sprinting .noise (0..1, how loud) .aim (0..1)
     .lock(reason) .unlock(reason) .locked         no walking, no using, no attacking while any reason is set (dialogue, menus, cut-scenes). lock(reason,{look:true}) still allows looking round
     .teleport({x,y,z,ry}|{x,y,z,yaw}[, keepPitch])  .damage(n,{x,z,kind,by}) .heal(n) .knock(dx,dz,power)  .sit({x,y,z,ry,eye,limit,onLeave}) .lie({...}) .stand()
     .eyePos(o) .lookDir(o) .fwd() -> [x,z]        .carry = null|{name, slow:0..1}  .slow (extra speed factor)  .canUse()
   events: 'step' {x,y,z,surf,speed,who}  'jump'  'land' (speed)  'hurt' (n, info)  'player_dead' (info)  'climb'  'sit' 'stand'
   BY.cam.shake(amount, sec)  .kick(pitchDeg, yawDeg)  .fovAdd  .roll
     .shot({pos,look|yaw,pitch,roll,fov, to:{pos,look,...}, dur, ease, hold}) -> promise   cut-scene camera; .release([sec]) gives the view back     .follow(fn(cam, dt))  full control */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, P = BY.phys, I = BY.input, D = Math.PI / 180;
  BY.yawOf = ry => BY.wrapPi(Math.PI - ry); BY.ryOf = yaw => BY.wrapPi(Math.PI - yaw);
  const SP = { walk: 2.45, sprint: 4.75, crouch: 1.25, aim: 1.7 }, EYE = 1.63, EYEC = .98, H = 1.76, HC = 1.16, JUMP = 4.55;
  const L = BY.player = { body: { x: 0, y: 0, z: 30, r: .25, h: H, step: .34, vy: 0, onGround: true, surf: 'vinyl' }, vx: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, maxHp: 100, sta: 1, state: 'walk', crouched: false, crouch: 0, sprinting: false, noise: 0, speed: 0, aim: 0, slow: 1, carry: null, locks: new Map(), seatInfo: null, inv: {} };
  let bobP = 0, bobA = 0, stepY = 0, coyote = 0, jumpBuf = 0, jumpHeld = 0, sinceHurt = 99, exhausted = 0, landK = 0, climb = null, down = null, lastFoot = 0, strafe = 0;

  L.lock = (r, o) => { L.locks.set(r || 'x', o || {}); }; L.unlock = r => { L.locks.delete(r || 'x'); };
  Object.defineProperty(L, 'locked', { get: () => L.locks.size > 0 }); const lookOk = () => { for (const o of L.locks.values()) if (!o.look) return false; return true; };
  L.canUse = () => !L.locked && (L.state === 'walk' || L.state === 'seat') && !climb;
  L.eyePos = o => { const c = BY.cam.pos; o.x = c.x; o.y = c.y; o.z = c.z; return o; }; L.lookDir = o => { const c = Math.cos(L.pitch); o.x = Math.sin(L.yaw) * c; o.y = Math.sin(L.pitch); o.z = -Math.cos(L.yaw) * c; return o; };
  L.fwd = () => [Math.sin(L.yaw), -Math.cos(L.yaw)];
  L.teleport = function (q, keep) { const b = L.body; if (L.state !== 'dead') L.state = 'walk'; climb = down = null; L.seatInfo = null; b.x = q.x; b.y = q.y; b.z = q.z; b.vy = 0; b.onGround = true; L.vx = L.vz = 0; stepY = 0; if (q.yaw !== undefined) L.yaw = q.yaw; else if (q.ry !== undefined) L.yaw = BY.yawOf(q.ry); if (!keep) L.pitch = 0; const g = P.groundAt(b.x, b.z, b.y + .6, b.r); if (g) { b.y = g.y; b.surf = g.surf; } BY.emit('teleport'); };

  /* ---- health ---- */
  L.heal = n => { L.hp = Math.min(L.maxHp, L.hp + n); };
  L.damage = function (n, o) { if (L.state === 'dead' || L.god || G.state !== 'play') return; o = o || {}; L.hp -= n; sinceHurt = 0; G.stat('hurt', n); BY.cam.shake(Math.min(1, .15 + n / 45), .35); if (o.x !== undefined) { const a = Math.atan2(o.x - L.body.x, -(o.z - L.body.z)) - L.yaw; BY.cam.kick(-n * .08, Math.sin(a) * n * .12); o.angle = a; } BY.emit('hurt', n, o); if (L.hp <= 0) { L.hp = 0; L.state = 'dead'; BY.emit('player_dead', o); } };
  L.knock = function (dx, dz, pw) { if (L.state === 'dead' || L.state === 'vehicle') return; const l = Math.hypot(dx, dz) || 1; L.vx = dx / l * pw; L.vz = dz / l * pw; L.body.vy = 2.2 + pw * .25; L.body.onGround = false; if (pw > 3.5) { L.state = 'down'; down = { t: 0, len: 1.5, side: Math.random() < .5 ? -1 : 1 }; L.seatInfo = null; } BY.cam.shake(.7, .5); };
  /* ---- sitting, lying ---- */
  L.sit = function (o) { L.state = 'seat'; L.seatInfo = Object.assign({ eye: 1.13, limit: 115 }, o, { from: { x: L.body.x, y: L.body.y, z: L.body.z }, yaw0: BY.yawOf(o.ry || 0), k: 0, p0: Object.assign({}, BY.cam.pos), y0: L.yaw }); L.vx = L.vz = 0; L.crouched = false; BY.emit('sit', o); };
  L.lie = o => L.sit(Object.assign({ eye: .32, limit: 80, lie: true }, o));
  L.stand = function () { const s = L.seatInfo; if (!s) return; L.seatInfo = null; L.state = 'walk'; const b = L.body; /* first free place: where we came from, then in front, then the sides */ const f = [Math.sin(s.yaw0), -Math.cos(s.yaw0)], c = [[s.from.x, s.from.z], [s.x + f[0] * .6, s.z + f[1] * .6], [s.x - f[1] * .6, s.z + f[0] * .6], [s.x + f[1] * .6, s.z - f[0] * .6], [s.x - f[0] * .7, s.z - f[1] * .7]]; const y = s.from.y; for (const q of c) if (P.free(q[0], y, q[1], b.r, H)) { b.x = q[0]; b.z = q[1]; break; } b.y = y; b.vy = 0; b.onGround = true; stepY = 0; if (s.onLeave) s.onLeave(); BY.emit('stand'); };

  /* ---- climbing over railings and onto things (up to 1.5 m) ---- */
  const tryClimb = function (held) {
    const b = L.body, f = L.fwd(), top = P.ray(b.x, b.y + .35, b.z, f[0], 0, f[1], .75, null) || P.ray(b.x, b.y + .8, b.z, f[0], 0, f[1], .75, null) || P.ray(b.x, b.y + 1.05, b.z, f[0], 0, f[1], .75, null); if (!top || Math.abs(top.ny) > .5 || top.c.tag === 'door' || top.c.ref && top.c.ref.npc) return false; const dist = top.t;
    let h = 0; for (const e of [.02, .06, .12]) { const g = P.groundAt(b.x + f[0] * (dist + e), b.z + f[1] * (dist + e), b.y + 1.62, .03); if (g) h = Math.max(h, g.y - b.y); } if (h < .42 || h > 1.55) return false; const ledge = b.y + h;
    /* stand on top? */
    const tx = b.x + f[0] * (dist + b.r + .1), tz = b.z + f[1] * (dist + b.r + .1), gt = P.groundAt(tx, tz, ledge + .1, .08); if (gt && Math.abs(gt.y - ledge) < .12 && P.free(tx, ledge, tz, b.r * .9, HC)) { start(tx, ledge, tz, ledge, h); return true; }
    /* thin rail: go over it */
    for (const e of [.75, 1.0, 1.3]) { const ox = b.x + f[0] * (dist + e * .5 + .12), oz = b.z + f[1] * (dist + e * .5 + .12); if (P.ray(b.x, ledge + .25, b.z, f[0], 0, f[1], dist + e * .5 + .2, null)) return false; if (!P.free(ox, ledge + .02, oz, b.r * .8, HC)) continue; const gd = P.groundAt(ox, oz, ledge + .1, b.r * .5), drop = gd ? ledge - gd.y : 99; if (drop > 3.1 && !held) { BY.emit('climb_hold'); return 'hold'; } start(ox, gd && drop < 1.3 ? gd.y : ledge - .25, oz, ledge, h, drop > 1.3); return true; }
    return false;
  };
  const start = (x, y, z, ledge, h, fall) => { climb = { t: 0, len: .34 + h * .26, x0: L.body.x, y0: L.body.y, z0: L.body.z, x, y, z, ledge, fall }; L.state = 'climb'; L.vx = L.vz = 0; L.sta = Math.max(0, L.sta - .08); BY.emit('climb', climb); };

  const stepSound = v => BY.emit('step', { x: L.body.x, y: L.body.y, z: L.body.z, surf: L.body.surf, speed: v, who: 'player', crouch: L.crouched });

  G.system('player', 10, {
    reset() { Object.assign(L, { hp: 100, sta: 1, state: 'walk', crouched: false, crouch: 0, carry: null, slow: 1, inv: {}, vx: 0, vz: 0, pitch: 0, god: false }); L.locks.clear(); climb = down = null; L.seatInfo = null; sinceHurt = 99; const m = BY.rt.mark('start') || BY.rt.mark('front_start') || { x: -3.4, y: 0, z: 40, ry: Math.PI }; L.teleport(m); },
    save: () => ({ x: L.body.x, y: L.body.y, z: L.body.z, yaw: L.yaw, hp: L.hp, inv: L.inv }), load(o) { L.teleport(o); L.hp = o.hp || 100; L.inv = o.inv || {}; },
    update(dt) {
      if (!dt) return; const b = L.body; sinceHurt += dt;
      if (lookOk() && (L.state !== 'dead')) { const k = BY.cam.fovK; L.yaw = BY.wrapPi(L.yaw + I.look.x * k); L.pitch = BY.clamp(L.pitch - I.look.y * k, -86 * D, 86 * D); }
      if (sinceHurt > 6 && L.hp < 50 && L.hp > 0) L.hp = Math.min(50, L.hp + 4 * dt);
      const free = !L.locked; let ax = free ? I.axis.x : 0, ay = free ? I.axis.y : 0; const mv = Math.hypot(ax, ay);
      if (L.state === 'seat') { const s = L.seatInfo; s.k = Math.min(1, s.k + dt / .55); b.x = s.x; b.z = s.z; b.y = s.y; const lim = s.limit * D, d = BY.wrapPi(L.yaw - s.yaw0); if (Math.abs(d) > lim && s.k >= 1) L.yaw = BY.wrapPi(s.yaw0 + Math.sign(d) * lim); L.speed = 0; L.noise = .02; L.sta = Math.min(1, L.sta + dt * .3); if (free && s.k >= 1 && !s.hold && (mv > .4 || I.pressed('jump') || (I.pressed('interact') && !BY.rt.focus))) L.stand(); return; }
      if (L.state === 'vehicle' || L.state === 'script') { L.speed = 0; return; }
      if (climb) { climb.t += dt; const k = BY.sat(climb.t / climb.len), up = BY.smooth(0, .62, k), fw = BY.smooth(.38, 1, k), peak = Math.max(climb.y, climb.ledge); b.y = climb.y0 + (peak - climb.y0) * up + (climb.y - peak) * BY.smooth(.8, 1, k); b.x = BY.lerp(climb.x0, climb.x, fw); b.z = BY.lerp(climb.z0, climb.z, fw); L.crouch = Math.max(L.crouch, Math.sin(k * 3.14) * .75); if (k >= 1) { b.vy = 0; b.onGround = !climb.fall; L.state = 'walk'; climb = null; } return; }
      if (L.state === 'down' || L.state === 'dead') { if (down) down.t += dt; const f = Math.exp(-(b.onGround ? 5 : .4) * dt); L.vx *= f; L.vz *= f; P.move(b, L.vx * dt, L.vz * dt, dt); if (b.landed > 7.4) fallHurt(b.landed); if (L.state === 'down' && down.t > down.len && b.onGround) { L.state = 'walk'; down = null; } return; }

      /* crouch: hold or toggle */
      if (free && I.pressed('crouch')) L.crouched = !L.crouched; if (L.crouched && free && (I.pressed('jump') || I.pressed('sprint'))) L.crouched = false;
      const wantC = L.crouched ? 1 : 0; if (wantC < L.crouch && P.headroom(b.x, b.z, b.y, b.r, HC) < b.y + H) { /* no room to stand up */ L.crouched = true; } else L.crouch = BY.damp(L.crouch, wantC, 11, dt); b.h = BY.lerp(H, HC, L.crouch);
      /* speed */
      const heavy = L.carry ? 1 - (L.carry.slow === undefined ? .3 : L.carry.slow) : 1; exhausted = Math.max(0, exhausted - dt); L.sprinting = free && I.down('sprint') && ay > .3 && !L.crouched && L.aim < .5 && L.sta > .01 && !exhausted && b.onGround !== undefined; if (L.sprinting && mv > .1) { L.sta -= dt / (9 * (BY.game.flags.fit ? 1.35 : 1)) * (1.4 - .4 * heavy); if (L.sta <= 0) { L.sta = 0; exhausted = 1.6; BY.emit('exhausted'); } } else L.sta = Math.min(1, L.sta + dt / (mv > .1 ? 9 : 5.5));
      let v = (L.crouched ? SP.crouch : L.sprinting ? SP.sprint : SP.walk) * heavy * L.slow; v = BY.lerp(v, Math.min(v, SP.aim), L.aim); if (ay < -.1) v *= .82; if (b.slope && b.onGround && Math.abs(b.slope) > .2) v *= .86;
      const s = Math.sin(L.yaw), c = Math.cos(L.yaw), tx = (s * ay + c * ax) * v, tz = (-c * ay + s * ax) * v, acc = b.onGround ? (mv > .1 ? 11 : 13) : 1.6; L.vx = BY.damp(L.vx, tx, acc, dt); L.vz = BY.damp(L.vz, tz, acc, dt); strafe = BY.damp(strafe, ax, 7, dt);
      /* jump and climb */
      coyote = b.onGround ? .1 : coyote - dt; jumpBuf = free && I.pressed('jump') ? .13 : jumpBuf - dt; jumpHeld = free && I.down('jump') ? jumpHeld + dt : 0;
      if (jumpBuf > 0 || (jumpHeld > .3 && jumpHeld < .36)) { const r = tryClimb(jumpHeld > .3); if (r === true) { jumpBuf = 0; return; } if (r === 'hold') jumpBuf = 0; else if (jumpBuf > 0 && coyote > 0 && L.sta > .04) { b.vy = JUMP * (L.carry ? .85 : 1); b.onGround = false; coyote = 0; jumpBuf = 0; L.sta = Math.max(0, L.sta - .05); BY.emit('jump', b.surf); } }
      const y0 = b.y, x0 = b.x, z0 = b.z, was = b.onGround; P.move(b, L.vx * dt, L.vz * dt, dt); if (b.fell) { b.fell = false; L.teleport(BY.rt.mark('start') || { x: -3.4, y: 0, z: 30 }); }
      const dx = (b.x - x0) / dt, dz = (b.z - z0) / dt, rs = Math.hypot(dx, dz); if (b.hit) { L.vx = dx; L.vz = dz; } L.speed = BY.damp(L.speed, rs, 14, dt);
      if (was && b.onGround) { const dy = b.y - y0; if (Math.abs(dy) > .012 && Math.abs(dy) < .4) stepY = BY.clamp(stepY + y0 - b.y, -.42, .42); }
      if (b.landed > 1.5) { landK = Math.min(1, b.landed / 9); stepSound(3 + b.landed); BY.emit('land', b.landed, b.surf); if (b.landed > 7.4) fallHurt(b.landed); }
      /* gait */
      if (b.onGround && rs > .25) { const len = L.sprinting ? 1.12 : L.crouched ? .6 : .76; bobP += rs * dt / (len * 2); bobA = BY.damp(bobA, L.sprinting ? 1.5 : L.crouched ? .7 : 1, 6, dt); const f = Math.floor(bobP * 2); if (f !== lastFoot) { lastFoot = f; stepSound(rs); G.stat('steps', 1); G.stat('metres', len); } } else bobA = BY.damp(bobA, 0, 7, dt);
      L.noise = b.onGround ? (rs < .3 ? .03 : L.crouched ? .1 : L.sprinting ? 1 : .42) : .2;
    }
  });
  const fallHurt = v => { L.damage((v - 7.4) * 8.2, { kind: 'fall' }); if (v > 9 && L.state === 'walk') { L.state = 'down'; down = { t: .4, len: 1.3, side: 1 }; } };

  /* ================= camera ================= */
  const C = BY.cam = { pos: { x: 0, y: 1.6, z: 0 }, yaw: 0, pitch: 0, roll: 0, fov: 60, fovAdd: 0, fovK: 1, shotOn: false }; let tr = 0, trT = .3, kp = 0, ky = 0, seed = 0, shot = null, custom = null, rel = null;
  const vf = h => 2 * Math.atan(Math.tan(BY.clamp(h, 60, 120) * D / 2) * 9 / 16) / D;
  C.shake = (a, s) => { tr = Math.max(tr, a); trT = s || .3; }; C.kick = (p, y) => { kp += (p || 0) * D; ky += (y || 0) * D; };
  const norm = (q, base) => { const o = { pos: (q.pos || base && base.pos).slice(), fov: q.fov || (base && base.fov) || 45, roll: q.roll || 0 }; if (q.look) { const dx = q.look[0] - o.pos[0], dy = q.look[1] - o.pos[1], dz = q.look[2] - o.pos[2]; o.yaw = Math.atan2(dx, -dz); o.pitch = Math.atan2(dy, Math.hypot(dx, dz)); } else { o.yaw = q.yaw !== undefined ? q.yaw * D : base ? base.yaw : 0; o.pitch = q.pitch !== undefined ? q.pitch * D : base ? base.pitch : 0; } return o; };
  C.shot = q => new Promise(ok => { const a = norm(q, shot && shot.now), b = q.to ? norm(Object.assign({}, q.to), a) : a; b.yaw = a.yaw + BY.wrapPi(b.yaw - a.yaw); shot = { a, b, t: 0, dur: q.dur || 0, hold: q.hold || 0, ease: G.ease[q.ease || 'io'], ok, now: a, track: q.track }; rel = null; C.shotOn = true; if (!q.dur && !q.hold) ok(); });
  C.release = sec => { if (!shot && !custom) return; if (sec && shot) rel = { t: 0, len: sec, from: Object.assign({}, shot.now) }; if (shot && shot.ok) shot.ok(); shot = null; custom = null; C.shotOn = false; };
  C.follow = fn => { custom = fn; C.shotOn = !!fn; };
  const n1 = t => BY.noise2(t, seed, 0, 3) * 2 - 1;
  G.system('camera', 90, {
    always: true, reset() { shot = custom = rel = null; C.shotOn = false; tr = kp = ky = 0; C.fovAdd = 0; },
    update(dt, dr) {
      const b = L.body, S = G.settings, hb = S.headbob; stepY = BY.damp(stepY, 0, 13, dt); landK = BY.damp(landK, 0, 7, dt); let x = b.x, y = b.y + stepY + BY.lerp(EYE, EYEC, L.crouch), z = b.z, yaw = L.yaw, pitch = L.pitch, roll = 0, fov = vf(S.fov) + C.fovAdd;
      const st = Math.sin(bobP * 6.2832), up = Math.abs(Math.cos(bobP * 3.1416 * 2)), rx = Math.cos(L.yaw), rz = Math.sin(L.yaw), A = bobA * hb;
      if (L.state === 'seat' && L.seatInfo) { const s = L.seatInfo, k = BY.smooth(0, 1, s.k); x = BY.lerp(s.p0.x, s.x, k); y = BY.lerp(s.p0.y, s.y + s.eye, k); z = BY.lerp(s.p0.z, s.z, k); if (s.lie) { roll = k * .12; pitch += k * .5; } }
      else if (L.state === 'vehicle' && L.vehCam) { const q = L.vehCam(dt); x = q.x; y = q.y; z = q.z; roll = q.roll || 0; pitch += q.pitch || 0; yaw += q.yaw || 0; }
      else { y += (up - .5) * .034 * A - landK * .16; x += rx * st * .016 * A; z += rz * st * .016 * A; roll += st * .0035 * A - strafe * .009 * hb; }
      if (down || L.state === 'dead') { const k = down ? BY.smooth(0, .35, down.t) * (1 - BY.smooth(down.len - .55, down.len, down.t)) : 1; y = BY.lerp(y, b.y + .28, k); roll += k * 1.15 * (down ? down.side : 1); pitch = BY.lerp(pitch, .15, k * .7); }
      fov += (L.sprinting ? 5 * BY.sat((L.speed - 2.6) / 2) : 0) - L.aim * 11; C._f = C._f === undefined ? fov : BY.damp(C._f, fov, 9, dr); fov = C._f; C.fovK = fov / vf(S.fov);
      if (shot) { const s = shot; s.t += dt; const k = s.dur ? s.ease(BY.sat(s.t / s.dur)) : 1, a = s.a, e = s.b; if (s.track) { const q = s.track(), t = norm({ pos: a.pos, look: q }); a.yaw = e.yaw = t.yaw; a.pitch = e.pitch = t.pitch; } s.now = { pos: a.pos.map((v, i) => BY.lerp(v, e.pos[i], k)), yaw: BY.lerp(a.yaw, e.yaw, k), pitch: BY.lerp(a.pitch, e.pitch, k), fov: BY.lerp(a.fov, e.fov, k), roll: BY.lerp(a.roll, e.roll, k) }; [x, y, z] = s.now.pos; yaw = s.now.yaw; pitch = s.now.pitch; fov = s.now.fov; roll = s.now.roll; if (s.ok && s.t >= s.dur + s.hold) { const f = s.ok; s.ok = null; f(); } }
      else if (rel) { rel.t += dr; const k = BY.smooth(0, 1, rel.t / rel.len), f = rel.from; x = BY.lerp(f.pos[0], x, k); y = BY.lerp(f.pos[1], y, k); z = BY.lerp(f.pos[2], z, k); yaw = f.yaw + BY.wrapPi(yaw - f.yaw) * k; pitch = BY.lerp(f.pitch, pitch, k); fov = BY.lerp(f.fov, fov, k); if (k >= 1) rel = null; }
      if (custom) { const q = { x, y, z, yaw, pitch, roll, fov }; custom(q, dt); x = q.x; y = q.y; z = q.z; yaw = q.yaw; pitch = q.pitch; roll = q.roll; fov = q.fov; }
      if (tr > .001) { const t = G.real * 24, a = tr * tr; seed = 1.7; yaw += n1(t) * .05 * a; pitch += n1(t + 40) * .05 * a; roll += n1(t + 90) * .07 * a; tr = Math.max(0, tr - dr / trT * .6); }
      kp = BY.damp(kp, 0, 9, dr); ky = BY.damp(ky, 0, 9, dr); pitch += kp; yaw += ky;
      C.pos.x = x; C.pos.y = y; C.pos.z = z; C.yaw = yaw; C.pitch = pitch; C.roll = roll + (C.rollAdd || 0); C.fov = fov;
      const cam = BY.gfx && BY.gfx.camera; if (cam) { cam.position.set(x, y, z); cam.rotation.set(pitch, -yaw, -C.roll, 'YXZ'); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); }
    }
  });
})();
