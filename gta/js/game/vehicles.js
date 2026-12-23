/* 碧苑 — bicycles, e-scooter and the white van: driving, falling over, parking, riders. (owner: vehicles; contract in docs/GAME.md section 5 ; looks: vehicles_models.js, world/areas/vehicles_dyn.js)
   v = BY.vehicles.spawn({kind:'bike'|'escooter'|'van', design, color, x,y,z,ry|yaw, id, owner, label, lying, can})      owner: null = nobody's, 'player', or {name, id} (taking it is theft)
     v.x .y .z (ground between the axles) .yaw .speed (m/s, negative = backwards) .rider (null | 'player' | npc) .state 'park'|'ride'|'fall'|'lie' .kind .design .label .isVehicle
     v.enter([npc][,{now}]) -> bool    v.exit([{force, now}])    v.place({x,y,z,ry|yaw}) puts it there, standing    v.hit({dx,dz,force,by}) push it (it may fall over)    v.remove()
     v.can = fn(v) -> true | 'reason'     may the player get on?       v.lights = true|false|null (null = by itself at night)
   BY.vehicles.current (ridden by the player) .list .nearest(x,z[,r[,kind]]) .byId(id) .designs(kind)
   events 'vehicle_enter'(v) 'vehicle_exit'(v) 'vehicle_hit'(v, what (npc | vehicle | collider), speed) 'vehicle_crash'(v, info) 'vehicle_fall'(v)
   Keys: F on/off · W pedal · S brake, backwards · A D steer · Shift sprint · Space rear brake (drift) · C hop · H bell/horn · B look back · L lamp */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, P = BY.phys, L = BY.player, I = BY.input, PI = Math.PI, RAD = PI / 180;
  const clamp = BY.clamp, lerp = BY.lerp, sat = BY.sat, damp = BY.damp, smooth = BY.smooth, wrap = BY.wrapPi, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hypot = Math.hypot, sign = Math.sign, rnd = Math.random;
  const V = BY.vehicles = { list: [], current: null, kinds: {}, stats: { ms: 0 }, cfg: {} };
  const X = () => BY.vehModels, GRAV = 13.5;
  let uid = 0;

  /* ================================================================ little helpers ================================================================ */
  const hud = (f, ...a) => { const h = BY.hud; if (h && h[f]) try { return h[f](...a); } catch (e) { G.report('vehicles.hud', e); } };
  /* help text that comes only once per game */
  const once = (key, text, sec) => { const k = 'vh_' + key; if (G.flags[k]) return false; G.flags[k] = 1; hud('help', text, sec || 7); return true; };
  /* sounds: single ones, and running ones that stop by themselves when nobody calls them any more */
  const sO = {}; const snd = (name, v, vol, rate) => { const A = BY.audio; if (!A) return; sO.at = v; sO.vol = vol === undefined ? 1 : vol; sO.rate = rate || 1; try { return A.play(name, { at: v, vol: sO.vol, rate: sO.rate }); } catch (e) { G.report('vehicles.audio', e); } };
  const run = { at: null, vol: 1, rate: 1 }; const hold = (v, slot, name, vol, rate) => { const A = BY.audio; if (!A || !A.hold || vol < .015) return; run.at = v; run.vol = vol; run.rate = rate; try { A.hold(v.sid[slot], name, run); } catch (e) { G.report('vehicles.audio', e); } };
  const burst = (type, x, y, z, n, dx, dy, dz) => { const p = BY.gfx.particles; if (p && p.burst) p.burst(type, [x, y, z], [dx || 0, dy === undefined ? .6 : dy, dz || 0], n); };
  const noise = (x, y, z, r, by, kind) => { const C = BY.combat; if (by && by.npc) by = by.id; if (C && C.noise) C.noise(x, y, z, r, kind || 'crash', by === undefined ? null : by); else if (BY.law && BY.law.noise) try { BY.law.noise({ x, y, z, r, kind: kind || 'crash', by }); } catch (e) { } };

  /* grip of the ground, 1 = tyres stick. */
  const GRIP = { asphalt: .88, concrete: .86, brick: .82, rubber: .9, carpet: .8, tile: .64, vinyl: .66, wood: .62, metal: .5, grass: .56, wet: .3, glass: .4, body: .5 };
  const gripAt = v => {
    let m = GRIP[v.surf] || .76; if (v.outside && BY.gfx.weather === 'rain') m *= .66; const F = BY.combat && BY.combat.fx, s = F && F.slippery ? F.slippery(v.x, v.y, v.z) : null; if (s) m = min(m, s.kind === 'soap' ? .1 : .26); return m;
  };

  /* contact height of a wheel (radius R) at x,z that rolls along f: it climbs edges up to `up` above y. Result in W. Edges are found exactly, so that a kerb lifts the wheel smoothly */
  const W = { y: 0, surf: 'concrete', stairs: false, ramp: 0, none: false }, SMP = [-.82, -.42, 0, .42, .82], hs = new Float64Array(5); const drop = q => (Math.sqrt(max(0, 1 - q * q)) - 1);
  const wheel = (x, z, fx, fz, R, y, up, ig) => {
    let best = -1e9, ramp = false; const lim = y + up;
    for (let i = 0; i < 5; i++) { const s = SMP[i] * R, g = P.groundAt(x + fx * s, z + fz * s, lim, .02, ig), h = g ? g.y : -1e9; hs[i] = h; if (g && g.c.k === 'ramp') ramp = true; if (i === 2) { W.surf = g ? g.surf : 'concrete'; W.stairs = !!(g && g.c.stairs); W.none = !g; } const t = h + drop(SMP[i]) * R; if (t > best) best = t; }
    if (!ramp) for (let i = 0; i < 4; i++) { const d = hs[i + 1] - hs[i]; if (abs(d) < .012) continue; let a = SMP[i], b = SMP[i + 1]; const hi = max(hs[i], hs[i + 1]), up1 = d > 0; for (let k = 0; k < 4; k++) { const m = (a + b) / 2, g = P.groundAt(x + fx * m * R, z + fz * m * R, lim, .02, ig), high = g && g.y > hi - .006; if (high === up1) b = m; else a = m; } const e = up1 ? b : a, t = hi + drop(e) * R; if (t > best) best = t; }
    W.y = best; W.ramp = ramp; return W;
  };

  /* ================================================================ the vehicle ================================================================ */
  const BODY = { x: 0, y: 0, z: 0, r: .2, h: 1, step: .2, vy: 0, onGround: false, ignore: null, hit: null };
  class Vehicle {
    constructor(o) {
      this.isVehicle = true; this.removed = false; this.o = o; this.kind = o.kind || 'bike'; this.id = o.id || 'veh' + (++uid); this.sid = [0, 1, 2, 3, 4, 5].map(i => 'veh_' + this.id + '_' + i); const K = this.K = V.kinds[this.kind];
      this.mode = K.parked ? 'parked' : 'ride'; const M = X(); this.design = o.design && M && M.dims(this.kind, o.design) ? o.design : M ? M.nearest(this.kind, o.color, this.mode) || M.nearest(this.kind, o.color) : null; this.D = M && M.dims(this.kind, this.design) || K.dims; this.R = this.D.wheelR; this.color = o.color || this.D.color || '#888888';
      this.label = o.label || this.D.label || K.label; this.owner = o.owner || null; this.can = o.can || null; this.home = null; this.stolen = false; this.tag = o.tag || null;                      // tag: free for missions
      this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.yaw = o.yaw !== undefined ? o.yaw : BY.yawOf(o.ry || 0); this.pitch = 0; this.lean = 0; this.steer = 0; this.rollF = 0; this.rollR = 0; this.crank = 0;
      this.speed = 0; this.rider = null; this.state = 'park'; this.rig = null; this.coll = null; this.wear = 0; this.lights = null; this.lit = false; this.life = 0;
      /* running values of the physics */
      this.kap = 0; this.dk = 0; this.slip = 0; this.slipT = 0; this.skid = 0; this.yF = this.yR = this.y; this.vF = this.vR = 0; this.air = 0; this.surf = 'concrete'; this.mu = .8; this.muT = 0; this.outside = true; this.wob = 0; this.wobA = 0; this.foot = 1; this.back = 0; this.stP = 0; this.jolt = 0; this.hitT = 0; this.sx = this.sz = this.spin = this.om = 0; this.lieA = 0; this.acc = 0; this.stairs = false;
      /* the audio engine makes the running sounds of tyres, chain, freewheel, brakes and motors out of .speed .rider .pedal .brake .throttle .on */
      this.pedalling = 0; this.throttle = 0; this.braking = 0; this.squeal = 0; this.on = false; this.dark = false; this.darkT = 0;
      if (K.make) K.make(this, o);
    }
    get onGround() { return this.air <= 0; }
    get pedal() { return this.pedalling; }
    get brake() { return this.braking; }

    /* ---- looks: one-piece model while parked, moving parts while ridden ---- */
    wear_(mode) { const M = X(); if (!M) return false; if (this.rig && this.rig.mode === mode) return true; let r = M.take(this.kind, this.design, mode); if (!r && mode === 'ride') { /* a machine that only lies around does not need moving parts */ const w = V.list.find(q => q !== this && !q.rider && q.rig && q.rig.mode === 'ride' && q.design === this.design && q.K.parked && q.wear_('parked')); if (w) r = M.take(this.kind, this.design, mode); } if (!r) return false; if (this.rig) M.give(this.rig); this.rig = r; this.pose(); return true; }
    pose() { if (this.rig) this.rig.pose(this); }
    /* ---- collider for everybody else ---- */
    collide() { const c = this.K.box(this), k = this.coll; if (!k) { this.coll = P.addDyn(Object.assign({ k: 'box', tag: 'vehicle', ref: this, see: this.kind !== 'van', surf: 'metal' }, c)); return; } if (abs(k.x - c.x) + abs(k.z - c.z) + abs(k.y - c.y) < .004 && abs(k.ry - c.ry) < .004 && k.hx === c.hx && k.hy === c.hy) return; Object.assign(k, c); P.touch(k); }
    ground() { this.K.ground(this); }

    place(q) {
      if (this.rider) this.exit({ force: true, now: true }); this.x = q.x; this.y = q.y; this.z = q.z; if (q.yaw !== undefined) this.yaw = q.yaw; else if (q.ry !== undefined) this.yaw = BY.yawOf(q.ry); this.speed = this.kap = this.dk = this.slip = this.skid = this.sx = this.sz = this.om = this.vF = this.vR = this.air = 0; this.ground(); this.stand(q.lying); return this;
    }
    /* park where it is */
    stand(lying) { this.state = lying ? 'lie' : 'park'; this.speed = 0; this.K.stand(this, lying); this.collide(); this.pose(); }
    enter(who, o) { if (who && who.npc) return seatNpc(this, who, o); return mount(this, who && !o ? who : o || {}); }
    exit(o) { if (!this.rider) return false; if (this.rider === 'player') return dismount(this, o || {}); return unseatNpc(this, o || {}); }
    hit(o) { if (!this.removed && this.K.push) this.K.push(this, o || {}); return this; }
    remove() { if (this.removed) return; if (this.rider) this.exit({ force: true, now: true }); this.removed = true; const i = V.list.indexOf(this); if (i >= 0) V.list.splice(i, 1); if (this.coll) { P.removeDyn(this.coll); this.coll = null; } if (this.rig) { X().give(this.rig); this.rig = null; } if (this.K.free) this.K.free(this); }
  }
  V.Vehicle = Vehicle;
  V.spawn = function (o) { o = o || {}; if (!V.kinds[o.kind || 'bike']) return null; const old = o.id && V.byId(o.id); if (old) old.remove(); const v = new Vehicle(o); V.list.push(v); if (!v.wear_(v.mode)) v.wear_('ride'); v.ground(); v.stand(!!o.lying); v.home = { x: v.x, y: v.y, z: v.z, yaw: v.yaw }; return v; };
  V.byId = id => V.list.find(v => v.id === id) || null; V.designs = k => X() ? X().designs(k || 'bike') : [];
  V.nearest = (x, z, r, kind) => { let b = null, bd = r || 1e9; for (const v of V.list) { if (kind && v.kind !== kind) continue; const d = hypot(v.x - x, v.z - z); if (d < bd) { bd = d; b = v; } } return b; };

  /* ================================================================ two wheels: physics ================================================================
     Arcade, but with the feeling of the real thing: the curve is commanded, the machine leans into it, the front wheel first steers the other way; speed is kept by rolling, lost by kerbs and
     brakes; each wheel has its own height. c = controls {pedal 0..1, vmax, acc, brake 0..1, skid bool, steer -1..1, hop bool} */
  const KMAX = 1.0, ALAT = 5.2;                                                    // tightest curve (1/m), sideways acceleration on dry ground
  const stepTwo = function (v, dt, c) {
    const D = v.D, a = -D.rear[2], b = D.front[2], wb = a + b, R = v.R; let s = v.speed; const sp = abs(s), fly = v.air > .02; v.hitT = max(0, v.hitT - dt); v.wobA = max(0, v.wobA - dt * .55);
    /* ---- steering ---- */
    const kMax = min(KMAX, ALAT / max(.01, s * s)), kc = clamp(c.steer, -1, 1) * kMax, w = lerp(13, 8.4, sat(sp / 4.5)); if (!fly) { v.dk += (w * w * (kc - v.kap) - 1.9 * w * v.dk) * dt; v.kap += v.dk * dt; } let kap = v.kap;
    /* ---- along the way ---- */
    const drag = c.drag || .13 + .019 * s * s, slope = -6.4 * sin(v.pitch); let ac = 0; v.pedalling = 0; v.braking = 0;
    if (!fly) {
      if (c.pedal > 0 && s < c.vmax) { ac += c.pedal * (c.acc * (1 - Math.pow(max(0, s) / c.vmax, 1.7)) + (s > .2 ? drag : 0)); v.pedalling = c.pedal; } if (s > 0) ac -= drag; ac += slope;
      if (v.stairs && v.pitch > .2 && s > 0) ac -= 15;                                                              // nobody pedals up a staircase
      if (c.brake > 0 && s > .03) { ac -= min(4.9, v.mu * 6.4) * c.brake; v.braking = c.brake; } if (c.skid && s > .03) { ac -= min(3.2, v.mu * 4.2); v.braking = max(v.braking, .8); }
      if (s <= .04 && c.brake > 0 && !(c.pedal > 0)) { v.back += dt; if (v.back > .2) { s = damp(s, -.85 * c.brake, 5, dt); ac = 0; } } else if (s < 0) { s = min(0, s + (2.6 + (c.pedal > 0 ? 3 : 0)) * dt); if (abs(slope) > 2.6 && !(c.pedal > 0)) s += slope * dt * .6; ac = max(0, ac); } else v.back = 0;
      if (sp < .14 && !(c.pedal > 0) && s >= 0 && abs(slope) < 2.6) { s = 0; ac = 0; }
    } v.acc = ac; const before = s; s += ac * dt; if (before > 0 && s < 0 && abs(slope) < 2.6) s = 0;
    /* ---- grip ---- */
    if ((v.muT -= dt) <= 0) { v.muT = .12; v.mu = gripAt(v); if (((v._o = (v._o || 0) + 1) & 7) === 1) v.outside = P.headroom(v.x, v.z, v.y + .3, .2, 2) > 1e6; }
    const need = s * s * abs(kap), lim = v.mu * 6.15, over = need / lim - 1; if (over > .05 && sp > 1.1 && !fly && !c.skid) { kap *= lim / need; v.slipT += dt * (.3 + over * 1.5); } else v.slipT = max(0, v.slipT - dt * 1.5); if (!fly && v.mu < .42 && sp > 2) v.slipT += dt * (c.brake * .75 + (c.skid ? .5 + abs(c.steer) * 1.6 : 0)) + (v.mu < .15 ? dt * (1.6 + 2.5 * abs(c.steer)) : 0);
    /* rear wheel blocked: it comes round, the way goes on nearly straight */
    const sk = c.skid && sp > .9 && !fly ? 1 : 0; v.skid = damp(v.skid, sk, sk ? 14 : 7, dt); if (sk) { const t = clamp(c.steer, -1, 1) * .7 * sat(sp / 2.4), d = (t - v.slip) * (1 - Math.exp(-4.2 * dt)); v.slip += d; v.yaw += d; } else if (v.slip) { const q = v.slip * Math.exp(-6 * dt); s *= 1 - (1 - cos(v.slip - q)) * .8; v.slip = abs(q) < .002 ? 0 : q; }
    v.squeal = fly ? 0 : max(v.skid * sat(sp / 2) * (v.mu > .4 ? 1 : .25), sat(v.slipT * 2.6));
    /* ---- move: the rear wheel follows its own direction, the front swings round it ---- */
    const ds = s * dt, x0 = v.x, z0 = v.z; { const y0 = v.yaw, t = y0 - v.slip, rx = v.x - sin(y0) * a + sin(t) * ds, rz = v.z + cos(y0) * a - cos(t) * ds; v.yaw = wrap(y0 + ds * kap); v.x = rx + sin(v.yaw) * a; v.z = rz - cos(v.yaw) * a; } v.speed = s;
    if (v.K.bump(v, dt, c)) return;                                                                                // crashed
    /* ---- the wheels find the ground ---- */
    const fx = sin(v.yaw), fz = -cos(v.yaw), up = fly ? .12 : .25; let bang = 0, climb = 0, on = 0;
    for (let i = 0; i < 2; i++) {
      const q = i ? -a : b, Y = i ? v.yR : v.yF; let u = i ? v.vR : v.vF; wheel(v.x + fx * q, v.z + fz * q, fx, fz, R, Y, up, v.coll); let g = W.y; if (i) { if (!W.none) { v.surf = W.surf; } v.stairs = v._st || W.stairs; } else v._st = W.stairs;
      let y = Y; if (u > 0 || g < Y - (.018 + abs(ds) * .8)) { u -= GRAV * dt; y = Y + u * dt; if (y <= g && u <= 0) { bang = max(bang, -u); y = g; u = 0; on++; } } else { const h = g - Y; if (h > .01) climb = max(climb, h); if (u < -.6) bang = max(bang, -u); y = g; u = 0; on++; } if (i) { v.yR = y; v.vR = u; } else { v.yF = y; v.vF = u; }
    }
    /* stairs downwards: every step is a blow */
    if (v.stairs && v.pitch < -.18 && on) { const n0 = Math.floor(v.stP / .27); v.stP += abs(ds); if (Math.floor(v.stP / .27) !== n0) { v.jolt = max(v.jolt, .34 + sp * .1); v.wobA = max(v.wobA, .32); v.K.rattle(v, .5 + sp * .1); } const g = (sp > 5.3 ? 1 : 0) + (sp > 2.4 && abs(v.kap) * sp > .85 ? 1 : 0); if (g && v.life > .4) return v.K.crash(v, { why: 'stairs', vn: sp * .8 }); }
    if (climb > .02) { /* kerb: costs speed ; without any speed the wheel stays in front of it */ if (abs(v.speed) < .8 && !(c.pedal > 0) && climb > .03) { v.x = x0; v.z = z0; v.speed = 0; } else { v.speed -= sign(v.speed) * climb * 4.4; if (s > 0 && v.speed < .55) v.speed = c.pedal > 0 ? .55 : max(0, v.speed); } if (climb > .035) { v.jolt = max(v.jolt, climb * 3.2 * sat(sp / 2)); if (sp > 1.4) v.K.rattle(v, .35 + climb * 2); } }
    if (bang > .8) { v.jolt = max(v.jolt, bang * .16); v.K.rattle(v, min(1, bang * .22)); if (bang > 5.2) return v.K.crash(v, { why: 'land', vn: bang * .8 }); v.speed *= 1 - min(.3, bang * .04); }
    v.air = on ? 0 : v.air + dt; const dh = v.yF - v.yR; if (dh < -.95 && v.air < .02) return v.K.crash(v, { why: 'edge', vn: max(3.4, sp) }); v.pitch = Math.atan2(dh, wb); v.y = v.yR + dh * a / wb; if (v.y < -14) { lost(v); return; }
    if (c.hop && on === 2) { v.vF = 2.5; v.vR = 2.35; v.yF += .02; v.yR += .02; v.air = .03; snd('bike_rattle', v, .5, 1.2); }
    /* ---- attitude ---- */
    const l0 = v.lean, want = fly ? l0 : Math.atan(v.speed * v.speed * kap / 9.81) * 1.12 + v.skid * v.slip * .25; let q = 0; const slow = 1 - sat(abs(v.speed) / 1.5); v.wob += dt * (5.2 + sp * .8); if ((v.pedalling && slow > 0) || v.wobA > 0) q = (sin(v.wob) * .7 + sin(v.wob * 1.73 + 1) * .3) * (slow * .055 * (v.pedalling ? 1 : 0) + v.wobA * .16);
    const rest = v.speed === 0 && !v.pedalling || abs(v.speed) < .3 && !v.pedalling; v.foot = damp(v.foot, rest || v.speed < 0 ? 1 : 0, rest ? 9 : 7, dt); v.lean = damp(l0, want - v.foot * v.K.footLean + q, lerp(7, 10, sat(sp / 3)), dt); v.steer = clamp(Math.atan(wb * v.kap) - (v.lean - l0) / dt * .045 * sat(sp / 2) + q * 1.6 - v.slip * .7, -.85, .85);
    v.rollF += v.speed * dt / R; if (v.skid < .5) v.rollR += v.speed * dt / R; if (v.pedalling && D.gear) v.crank += max(v.speed, .5) * dt / R / D.gear; if (v.slipT > .42) return v.K.crash(v, { why: 'slip', vn: sp * .55 });
  };

  /* circles along the machine against walls, people, other vehicles. The machine is moved and turned out of the way; what is left decides between scraping, bouncing and falling. true = crashed */
  const bumpTwo = function (v, dt, c) {
    let worst = 0, wc = null, wnx = 0, wnz = 0; const vx = sin(v.yaw - v.slip) * v.speed, vz = -cos(v.yaw - v.slip) * v.speed;
    for (let it = 0; it < 3; it++) {
      let any = false; for (const q of v.K.circles(v)) {
        const fx = sin(v.yaw), fz = -cos(v.yaw), b = BODY; b.x = v.x + fx * q[0]; b.z = v.z + fz * q[0]; b.y = v.y + .2 + Math.tan(v.pitch) * q[0]; b.r = q[1]; b.h = q[2]; b.vy = 0; b.onGround = false; b.ignore = v.coll; const px = b.x, pz = b.z; P.move(b, 0, 0, 0); const H = b.hit; if (!H) continue; const dx = b.x - px, dz = b.z - pz; if (abs(dx) + abs(dz) < 1e-5) continue;
        const col = H.c, vn = -(vx * H.nx + vz * H.nz); if (col.tag === 'npc' && col.ref === v.rider) continue; if (col.tag === 'loose' && col.ref && vn > .8) { /* cones fly, a full bin does not give way so easily */ const m = col.ref.T.m; if (m < 2 || vn < 3.4) { PV.x = vx; PV.z = vz; col.ref.hit(PV, H.nx, H.nz, v); if (!it && v.hitT <= 0) { v.hitT = .3; v.speed *= m > 2 ? .55 : .88; v.wobA = max(v.wobA, (m > 2 ? .3 : .14) + vn * .05); v.jolt = max(v.jolt, .1 + vn * .03); } continue; } PV.x = vx; PV.z = vz; col.ref.hit(PV, H.nx, H.nz, v); } any = true; if (vn > worst || !wc) { worst = max(worst, vn); wc = col; wnx = H.nx; wnz = H.nz; }
        const df = dx * fx + dz * fz, dr = -dx * fz + dz * fx, k = abs(q[0]) > .25 ? .5 : 0; v.x += fx * df - fz * dr * (1 - k); v.z += fz * df + fx * dr * (1 - k); if (k) v.yaw = wrap(v.yaw + clamp(dr * k / q[0], -.12, .12));
      } if (!any) break;
    }
    if (!wc) return false; const t = wc.tag, ref = wc.ref;
    if (t === 'npc' && ref) return v.K.person(v, ref, worst, wnx, wnz);
    if (t === 'vehicle' && ref && ref.state !== 'lie') { if (worst > .7 && v.hitT <= 0) { ref.hit({ dx: -wnx, dz: -wnz, force: worst, by: v.rider }); BY.emit('vehicle_hit', v, ref, worst); } }
    else if (t === 'door' && ref && !ref.isOpen && !ref.locked) { ref.set(true, { by: v.rider || 'push' }); if (worst < 3.6) { v.speed *= .55; if (worst > 1) snd('door_pound', v, .6); return false; } }
    /* what is left of the speed: the part along the wall */
    const f = v.K.tough || 1, head = -(sin(v.yaw) * wnx - cos(v.yaw) * wnz) * sign(v.speed || 1);
    if (worst > 3.25 * f && v.hitT <= 0) return v.K.crash(v, { why: 'wall', vn: worst, nx: wnx, nz: wnz, c: wc });
    if (worst > 1.25) { if (v.hitT <= 0) { v.hitT = .3; v.wobA = max(v.wobA, .25 + worst * .16); v.jolt = max(v.jolt, .12 + worst * .13); snd(worst > 2 ? 'crash_light' : 'bike_rattle', v, sat(.3 + worst * .2)); if (t !== 'vehicle') BY.emit('vehicle_hit', v, wc, worst); if (v.rider === 'player') { BY.cam.kick(-worst * .7, wnx * cos(v.yaw) * worst + wnz * sin(v.yaw) * worst); if (worst > 2) hurt((worst - 1.7) * 3, v, wnx, wnz); } noise(v.x, v.y, v.z, 4 + worst * 1.5, v.rider); } v.speed = head > .6 ? -v.speed * .22 : v.speed * (1 - head * .75); v.dk = 0; }
    else if (worst > 0) { v.speed *= 1 - min(.95, head * head) * min(1, dt * 22); v.speed -= sign(v.speed) * min(abs(v.speed), worst * dt * 1.6); if (head > .75 && abs(v.speed) < .5) v.speed = 0; }
    return false;
  };
  const hurt = (n, v, nx, nz) => { L.damage(n, { kind: 'crash', x: v.x - nx, z: v.z - nz, by: v }); };

  /* somebody is in the way */
  const personTwo = function (v, n, vn, nx, nz) {
    const by = v.rider === 'player' ? 'player' : v.rider; if (vn > 1.7 && !(n._vhT > G.t)) {
      n._vhT = G.t + .8; const m = v.kind === 'van' ? 1.5 : 1; try { n.hit({ dmg: clamp((vn - 1.4) * 5 * m, 0, 40), dx: -nx + (rnd() - .5) * .3, dz: -nz + (rnd() - .5) * .3, force: min(9, vn * 1.2 * m), kind: v.kind === 'van' ? 'van' : 'bike', by }); } catch (e) { G.report('npc.hit', e); }
      BY.emit('vehicle_hit', v, n, vn); snd('body_wall', v, .7); if (v.kind !== 'van') { v.speed *= .45; v.wobA = max(v.wobA, .3 + vn * .1); v.jolt = max(v.jolt, .3); if (vn > 4.7 && v.K.crash) return v.K.crash(v, { why: 'person', vn: vn * .8, nx, nz }); } else v.speed *= .8;
    } else if (vn > 0) { v.speed *= 1 - min(1, dt60 * 9); if (n.kx !== undefined && !n.down) { n.kx -= nx * .35; n.kz -= nz * .35; } }
    return false;
  }; let dt60 = 1 / 60;

  /* ================================================================ two wheels: falling, lying, standing ================================================================ */
  const fallTwo = function (v, side, om, sx, sz) { v.state = 'fall'; v.om = side * abs(om); v.sx = sx || 0; v.sz = sz || 0; v.speed = 0; v.kap = v.dk = v.slip = v.skid = 0; v.lieA = v.K.lie(v); v.fallT = 0; if (abs(v.lean) < .02) v.lean = side * .03; BY.emit('vehicle_fall', v); };
  const stepFall = function (v, dt) {
    v.fallT += dt; const s = sign(v.lean) || 1, l0 = v.lean; v.om += 13.5 * sin(v.lean) * dt; v.om *= 1 - .5 * dt; v.lean += v.om * dt; const sp = hypot(v.sx, v.sz); if (sp > .02) { const f = max(0, sp - (abs(v.lean) > .9 ? 5.2 : 2) * dt) / sp; v.sx *= f; v.sz *= f; v.yaw = wrap(v.yaw + v.spin * dt); v.spin *= 1 - 2.4 * dt; const b = BODY; b.x = v.x; b.z = v.z; b.y = v.y + .15; b.r = .34; b.h = .6; b.vy = 0; b.onGround = false; b.ignore = v.coll; P.move(b, v.sx * dt, v.sz * dt, 0); if (b.hit && sp > 1.2) snd('bike_rattle', v, .6); if (b.hit) { v.sx = (b.x - v.x) / dt * .5; v.sz = (b.z - v.z) / dt * .5; } v.x = b.x; v.z = b.z; if (abs(v.lean) > 1 && sp > 1.5 && rnd() < dt * 26) burst('spark', v.x, v.y + .04, v.z, 2, -v.sx * .3, .5, -v.sz * .3); }
    else { v.sx = v.sz = 0; } groundTwo(v, dt);
    /* the stand holds it when it swings back to its side */
    if (v.K.standLean && !v.laid && l0 > -v.K.standLean(v) && v.lean <= -v.K.standLean(v) && abs(v.om) < v.K.standHold && sp < .3) { snd('bike_stand', v, .5); v.stand(false); return; }
    domino(v, s); if (abs(v.lean) >= v.lieA) { v.lean = sign(v.lean) * v.lieA; const o = abs(v.om); if (o > .9) { v.om *= -.2; if (!v.laid || o > 2) { snd(o > 2.6 ? 'bike_fall' : 'bike_rattle', v, sat(.25 + o * .2)); if (o > 2.4) { burst('dust', v.x + cos(v.yaw) * v.lean * .5, v.y + .05, v.z + sin(v.yaw) * v.lean * .5, 5); noise(v.x, v.y, v.z, 7, v.by || null); } } v.laid = true; } else { v.om = 0; if (sp < .06 && v.vF === 0 && v.vR === 0) { v.state = 'lie'; v.laid = false; v.by = null; } } }
    if (v.fallT > 6) { v.state = 'lie'; v.laid = false; v.lean = sign(v.lean) * v.lieA; } v.collide(); v.pose();
  };
  /* simple heights of both wheels for everything without a rider */
  const groundTwo = function (v, dt) {
    const a = -v.D.rear[2], b = v.D.front[2], fx = sin(v.yaw), fz = -cos(v.yaw), f = i => { const q = i ? -a : b, g = P.groundAt(v.x + fx * q, v.z + fz * q, (i ? v.yR : v.yF) + .3, .05, v.coll), Y = i ? v.yR : v.yF; if (!g) return Y - (dt ? min(.4, 5 * dt) : 0); if (!dt) return g.y; let u = i ? v.vR : v.vF; let y = Y; if (g.y >= Y - .02) { y = g.y; u = 0; } else { u -= GRAV * dt; y = max(g.y, Y + u * dt); if (y === g.y) u = 0; } if (i) v.vR = u; else v.vF = u; v.surf = g.surf; return y; };
    if (!dt) { v.yF = v.yR = v.y; v.vF = v.vR = 0; } v.yF = f(0); v.yR = f(1); const dh = clamp(v.yF - v.yR, -.9, .9); v.pitch = Math.atan2(dh, a + b); v.y = v.yR + dh * a / (a + b); if (v.y < -14) lost(v);
  };
  /* a falling machine knocks over what stands beside it */
  const domino = function (v, s) {
    if (abs(v.lean) < .24) return; const rx = cos(v.yaw) * s, rz = sin(v.yaw) * s, H = v.D.height || 1, reach = H * .93 * sin(abs(v.lean)) + .26;
    for (const q of V.list) {
      if (q === v || q.rider || q.state !== 'park' || !q.K.parked) continue; const dx = q.x - v.x, dz = q.z - v.z; if (abs(dx) > 1.5 || abs(dz) > 1.5 || abs(q.y - v.y) > .5) continue; const side = dx * rx + dz * rz, along = abs(dx * -rz + dz * rx); if (side < .08 || along > 1.25) continue; const same = cos(q.yaw - v.yaw), wide = .1 + .24 * abs(same) + .5 * (1 - abs(same)); if (reach + wide < side) continue;
      const o = abs(v.om); if (o < .35) continue; q.by = v.by; const S = same >= 0 ? s : -s; fallTwo(q, S, max(.95, o * .8), 0, 0); q.lean = clamp(q.lean + S * .12, -.6, .6); v.om *= .35; v.lieA = min(v.lieA, Math.acos(clamp(.27 / side, .2, .8))); snd('bike_crash', q, sat(.35 + o * .25), .92 + rnd() * .16); noise(q.x, q.y, q.z, 9, v.by || null);
    }
  };
  const pushTwo = function (v, o) {
    const f = o.force || 2, rx = cos(v.yaw), rz = sin(v.yaw), l = hypot(o.dx || 0, o.dz || 0) || 1, side = ((o.dx || 0) * rx + (o.dz || 0) * rz) / l; v.by = o.by || null;
    if (v.rider) { v.wobA = min(1, v.wobA + f * .14); v.dk += side * f * .5; if (f > 3.4) v.K.crash(v, { why: 'hit', vn: f * .7, nx: (o.dx || 0) / l, nz: (o.dz || 0) / l }); return; }
    if (v.state === 'lie') { v.sx = (o.dx || 0) / l * f * .25; v.sz = (o.dz || 0) / l * f * .25; v.spin = side * f * .3; v.state = 'fall'; v.om = 0; v.fallT = 0; snd('bike_rattle', v, .6); return; } if (v.state === 'fall') { v.om += side * f * .5; return; }
    /* on its stand: leaning to the left; to the right it goes over easily, to the left the stand has to give way */
    const om = (abs(side) * f * .75 + f * .12) * (v.K.light || 1), s = side >= 0 ? 1 : -1; snd('bike_rattle', v, sat(.25 + f * .12)); if (om < (s > 0 ? .5 : .85)) { v.rock = min(1, (v.rock || 0) + om); v.rockP = 0; return; } fallTwo(v, s, max(om, s > 0 ? 1.3 : 1.1), (o.dx || 0) / l * f * .12, (o.dz || 0) / l * f * .12); if (s > 0) v.lean = max(v.lean, -.05);
  };
  /* fell through the world: back to where it stood before */
  const lost = function (v) { const me = v.rider === 'player', h = v.home || BY.rt.mark('start') || { x: 0, y: 0, z: 40 }; if (me) leave(v, null); else if (v.rider) unseatNpc(v, { force: true }); v.x = h.x; v.y = h.y + .1; v.z = h.z; if (h.yaw !== undefined) v.yaw = h.yaw; v.speed = v.vF = v.vR = v.om = v.sx = v.sz = 0; v.ground(); v.stand(); if (me) { L.state = 'walk'; L.teleport({ x: h.x + .6, y: h.y, z: h.z, yaw: v.yaw }); } };

  /* ================================================================ bicycle ================================================================ */
  const PLAIN = { wheelR: .335, rear: [0, .335, -.52], front: [0, .335, .52], steer: { p: [0, .335, .48], dir: [0, .951, -.309] }, seat: [0, .97, -.27], barL: [.27, 1.03, .27], barR: [-.27, 1.03, .27], bb: [0, .28, -.09], crankLen: .165, height: 1.12, length: 1.71, width: .6, gear: 2.4, lean: 6, label: '腳踏車', grip: { off: [0, 0, 0], u: [.99, .01, -.1], n: [.04, .86, -.5] } };
  const crashTwo = function (v, o) {
    const f = v.yaw - v.slip, s = v.speed, dx = sin(f), dz = -cos(f), side = v.lean > .02 ? 1 : v.lean < -.02 ? -1 : rnd() < .5 ? 1 : -1, vn = o.vn, who = v.rider; v.hitT = .5; v.by = who; BY.emit('vehicle_crash', v, o); if (o.c) BY.emit('vehicle_hit', v, o.c, vn);
    snd(vn > 2.2 ? 'bike_crash' : 'bike_fall', v, sat(.5 + vn * .1)); noise(v.x, v.y, v.z, 8 + vn, who); burst('dust', v.x + dx * .7, v.y + .2, v.z + dz * .7, 8);
    /* where the rider flies: against walls back from them, else on along the way */
    let kx = dx, kz = dz, pw = 2.6 + vn * .42; if (o.why === 'wall') { kx = o.nx * .8 + dx * .25; kz = o.nz * .8 + dz * .25; pw = 2.2 + vn * .35; } else if (o.why === 'slip') { kx = dx * .9 + cos(f) * side * .3; kz = dz * .9 + sin(f) * side * .3; pw = max(3.6, abs(s) * .75); } else if (o.why === 'hit') { kx = o.nx; kz = o.nz; } if (vn > 2.6) pw = max(pw, 3.7);
    if (who === 'player') { leave(v, { crash: true }); hurt(clamp((vn - 1.6) * 5.2, 2, 38), v, o.nx || -dx, o.nz || -dz); if (L.state !== 'dead') { L.state = 'walk'; L.knock(kx, kz, min(pw, 6)); } BY.cam.shake(min(1, .4 + vn * .1), .5); }
    else if (who) unseatNpc(v, { crash: true, dx: kx, dz: kz, force: max(5, pw) });
    const c = o.why === 'wall' ? -.12 : .55; fallTwo(v, side, 1.2 + vn * .22, dx * s * c, dz * s * c); v.spin = side * -(.6 + rnd()) * min(2, abs(s) * .5); return true;
  };
  V.kinds.bike = {
    label: '腳踏車', parked: true, dims: PLAIN, footLean: .07, vmax: 5.1, sprint: 7.25, acc: 2.5, step: stepTwo, bump: bumpTwo, person: personTwo, crash: crashTwo, push: pushTwo, ground: v => groundTwo(v, 0),
    make(v) { const D = v.D, e = D.front[2] + v.R; v.CC = [[e - .2, .2, .9], [D.barL[2] - .02, min(.29, max(.24, D.width / 2 - .02)), 1.25], [D.rear[2] - v.R + .2, .2, .9]]; v.EY = [0, max(D.seat[1] + .39, D.barL[1] + .455), D.barL[2] - .74]; },
    circles: v => v.CC, eye: v => v.EY, dynamo: true, lie: v => { const D = v.D; return clamp(Math.atan2(D.bb ? D.bb[1] : .28, .134) + .06, 1.05, 1.25); }, standLean: v => (v.D.lean || 6) * RAD, standHold: 1.5,
    box(v) { const l = v.lean, s = sin(l), H = .5; if (v.state === 'lie' || abs(l) > .8) { const o = sign(l) * .42; return { x: v.x + cos(v.yaw) * o, y: v.y + .11, z: v.z + sin(v.yaw) * o, hx: .42, hy: .11, hz: .8, ry: PI - v.yaw, vx: 0, vz: 0 }; } const r = !!v.rider; return { x: v.x + cos(v.yaw) * s * .5, y: v.y + (r ? .76 : H), z: v.z + sin(v.yaw) * s * .5, hx: r ? .22 : .15, hy: r ? .74 : H, hz: .82, ry: PI - v.yaw, vx: sin(v.yaw) * v.speed, vz: -cos(v.yaw) * v.speed }; },
    stand(v, lying) { v.steer = 0; v.om = 0; v.wobA = 0; v.lean = lying ? (v.lean > 0 ? 1 : -1) * this.lie(v) : -this.standLean(v); },
    rattle(v, k) { snd('bike_rattle', v, sat(k), .9 + rnd() * .25); }, bell(v) { snd('bike_bell', v, 1, .97 + rnd() * .06); }
  };

  /* ================================================================ electric moped ================================================================
     Same physics, but a motor instead of legs: quicker, heavier, no hopping. */
  const PLAINS = { wheelR: .212, rear: [0, .212, -.585], front: [0, .212, .585], steer: { p: [0, .225, .558], dir: [0, .899, -.438] }, seat: [0, .742, -.23], barL: [.275, .946, .14], barR: [-.275, .946, .14], feetL: [.095, .322, .117], feetR: [-.095, .322, .117], height: 1.2, length: 1.66, width: .68, lean: 7, label: '電動車', grip: PLAIN.grip };
  V.kinds.escooter = Object.assign({}, V.kinds.bike, {
    label: '電動車', dims: PLAINS, vmax: 9, sprint: 9, acc: 3.1, throttle: true, hop: false, footLean: .055, dynamo: false, beam: [3.4, 30, .13], light: .62, camLean: .45,
    make(v) { const D = v.D, e = D.front[2] + v.R; v.CC = [[e - .2, .2, .9], [D.barL[2] - .02, .30, 1.2], [D.rear[2] - v.R + .16, .21, .9]]; v.EY = [0, D.barL[1] + .50, D.barL[2] - .68]; },
    lie: () => 1.24, box(v) { const b = V.kinds.bike.box(v); if (v.state !== 'lie' && abs(v.lean) <= .8) { b.hx = v.rider ? .26 : .19; } else b.hy = .15; return b; }, bell(v) { snd('scooter_horn', v, 1); }
  });

  /* ================================================================ white van ================================================================
     The rear axle follows, the front wheels are steered; the tyres hold sideways only up to a limit (hand brake = the tail comes round); the body rolls and dives on springs. Contacts are circles along the
     outline with real impulses (push and turn); people jump aside or are knocked over, bicycles, cones and bins fly away, everything solid leaves dents.
     Extra values: v.sa steering angle, .vl sideways speed of the rear axle, .wk extra turning after a blow, .wz turning speed, .gp .gr slope of the ground, .hv body above its springs, .door 0..1, .dmg {F,B,L,R} */
  const WB = 2.92, VA = 1.46, GEARS = [0, 3.4, 6.6, 10.5, 15, 22], K2 = 2.1, ENTRY = .92;
  const VAND = { wheelR: .327, front: [0, .327, 1.46], rear: [0, .327, -1.46], wheels: [[.795, .327, 1.46], [-.795, .327, 1.46], [.795, .327, -1.46], [-.795, .327, -1.46]], seat: [0, .88, .30], eye: [.40, 1.465, .245], lamp: [0, .74, 2.30], sw: { c: [.40, .968, .900], d: [0, .766, -.643], u: [0, .643, .766], r: .195 }, length: 4.72, width: 1.84, height: 1.93, label: '白色廂型車', color: '#e6e8e6' };
  /* outline: [to the right, to the front, radius] */
  const OUTL = [[-.60, 2.07, .31], [.60, 2.07, .31], [0, 2.07, .31], [-.60, -2.06, .31], [.60, -2.06, .31], [0, -2.06, .31], [-.30, 1.2, .62], [.30, 1.2, .62], [-.30, 0, .62], [.30, 0, .62], [-.30, -1.2, .62], [.30, -1.2, .62]];
  const vanAt = (v, r, f, o) => { o.x = v.x + sin(v.yaw) * f + cos(v.yaw) * r; o.z = v.z - cos(v.yaw) * f + sin(v.yaw) * r; return o; };
  const SAYV = { gate: '柵欄機上貼著紙條：「故障，請洽警衛室」。警衛室的紙條寫：「請洽柵欄機」。', row: '護欄外面就是校外道路了。鑰匙圈上寫著：「限校內使用」。', limit: '再開出去就是校外了。鑰匙圈上寫著：「限校內使用」。', house: '車子開不進宿舍。至少今天不行。' };
  const remark = (v, k) => { if (v.rider !== 'player' || v.sayT > G.t) return; v.sayT = G.t + 9; hud('help', SAYV[k], 5); };

  const stepVan = function (v, dt, c) {
    let s = v.speed, vl = v.vl; const sp = abs(s), y0 = v.yaw, run = v.on && v.onT > .55 && v.stall <= 0; v.hitT = max(0, v.hitT - dt); v.stall = max(0, v.stall - dt);
    if ((v.muT -= dt) <= 0) { v.muT = .15; v.mu = gripAt(v); v.outside = P.headroom(v.x, v.z, v.y + 2, .3, .5) > 1e6; } const grip = v.mu * 9.6;
    /* ---- steering: slower and less at speed, comes back by itself ---- */
    const lim = lerp(.64, .14, Math.pow(sat((sp - 1.2) / 10), .7)), goal = clamp(c.steer, -1, 1) * lim, back = abs(goal) < abs(v.sa) || goal * v.sa < 0, rate = (back ? 2.3 : 1.2) * lerp(1, .7, sat(sp / 9)) * dt; v.sa += clamp(goal - v.sa, -rate, rate);
    /* ---- engine with a gearbox (same steps as the sound), brakes ---- */
    if (s > .1) { while (v.gear < 5 && s > GEARS[v.gear] * .82) { v.gear++; v.shiftT = .34; v.gearT = .8; } while (v.gear > 1 && s < GEARS[v.gear - 1] * .5) v.gear--; } else v.gear = 1; v.shiftT = max(0, v.shiftT - dt); v.gearT = max(0, v.gearT - dt);
    let ac = 0, th = 0; v.braking = 0;
    if (c.pedal > 0) { if (s > -.12) { if (run) { th = c.pedal; ac += c.acc * th * (1 - Math.pow(min(1, max(0, s) / c.vmax), 2)) * (v.shiftT > .06 ? .2 : 1); } } else { v.braking = c.pedal; ac += min(8, grip) * c.pedal; } }
    if (c.brake > 0) { if (s > .12) { v.braking = c.brake; ac -= min(8.4, grip) * c.brake; v.back = 0; } else { v.back += dt; if (run && v.back > .2) { th = c.brake * .7; ac -= 2.7 * c.brake * (1 - sat(-s / 3.7)); } } } else v.back = 0;
    const b0 = s, hill = -8.6 * sin(v.gp), roll = .25 + .012 * s * s + (th > 0 ? 0 : .8 * sat(sp / 2)) + (c.skid ? min(4.8, v.mu * 5.4) : 0) + (v.rider ? 0 : .6); s += (ac + (sp > .06 || th > 0 || abs(hill) > 2.2 ? hill : 0)) * dt;
    if (b0 > 0 && s < 0 && c.brake > 0) s = 0; if (b0 < 0 && s > 0 && c.pedal > 0) s = 0; if (!(th > 0)) s = sign(s) * max(0, abs(s) - roll * dt); else s = sign(s) * max(0, abs(s) - min(roll, .4 * abs(ac)) * dt); v.throttle = th;
    /* ---- turning, sideways grip ---- */
    let wr = s * Math.tan(v.sa) / WB; const need = abs(s * wr), most = grip * .9; let under = 0; if (need > most) { under = need / most - 1; wr *= most / need; } v.hb = damp(v.hb, c.skid && sp > 1.2 ? 1 : 0, c.skid ? 9 : 5, dt); wr *= 1 + v.hb * .9; v.wz = wr + v.wk; const dy = v.wz * dt; v.wk *= Math.exp(-3.6 * dt); if (abs(v.wk) < .003) v.wk = 0;
    v.yaw = wrap(y0 + dy); { const cs = cos(dy), sn = sin(dy), f = s * cs + vl * sn, l = vl * cs - s * sn, keep = grip * (1 - .66 * v.hb) * dt; vl = abs(l) <= keep ? 0 : l - sign(l) * keep; s = f; }
    v.slip = damp(v.slip, min(1, abs(vl) * .7 + min(.7, under * 2) + (v.braking > .8 && sp > 6.5 ? .45 : 0) + (c.skid && sp > 2 ? .55 : 0)) * (v.mu > .45 ? 1 : .25), 14, dt); v.squeal = v.air > 0 ? 0 : v.slip; if (v.slip > .35 && sp > 2 && rnd() < dt * 16) { const q = vanAt(v, rnd() < .5 ? .8 : -.8, -1.5, T1); burst('dust', q.x, v.y + .06, q.z, 2, 0, .4, 0); }
    /* ---- the rear axle moves, the rest swings round it ---- */
    const fx = sin(v.yaw), fz = -cos(v.yaw), rx = v.x - sin(y0) * VA + (fx * s - fz * vl) * dt, rz = v.z + cos(y0) * VA + (fz * s + fx * vl) * dt; v.x = rx + fx * VA; v.z = rz + fz * VA; v.speed = s; v.vl = vl; bumpVan(v, dt);
    /* ---- four wheels on the ground ---- */
    const w4 = v.D.wheels || VAND.wheels, a = v.wy, gx = sin(v.yaw), gz = -cos(v.yaw), ds = abs(v.speed) * dt; let on = 0, bang = 0, climb = 0;
    for (let i = 0; i < 4; i++) { const q = w4[i]; wheel(v.x + gx * q[2] + gz * q[0], v.z + gz * q[2] - gx * q[0], gx, gz, v.R, a[i], .24, v.coll); const g = W.y; if (i === 2 && !W.none) v.surf = W.surf; let y = a[i], u = v.wv[i]; if (u > 0 || g < y - (.02 + ds * .8)) { u -= GRAV * dt; y += u * dt; if (y <= g && u <= 0) { bang = max(bang, -u); y = g; u = 0; on++; } } else { climb = max(climb, g - y); y = g; u = 0; on++; } a[i] = y; v.wv[i] = u; }
    if (climb > .025) { v.speed -= sign(v.speed) * min(abs(v.speed) * .5, climb * 3.4); if (climb > .05 && sp > .8) { v.jolt = max(v.jolt, climb * 1.6 * sat(sp / 3)); v.hh += climb * 6 * sat(sp / 3); snd('table_bump', v, sat(.25 + climb * 2 + sp * .05), .7); } } if (bang > 1.2) { v.jolt = max(v.jolt, bang * .12); snd('table_bump', v, sat(bang * .3), .6); }
    v.air = on ? 0 : v.air + dt; const old = v.y; levelVan(v); if (v.y < -14) { lost(v); return; }
    /* ---- body on its springs ---- */
    v.ax = damp(v.ax, (v.speed - b0) / dt, 9, dt); v.lat = damp(v.lat, v.speed * wr, 9, dt); v.hv -= v.y - old; const live = v.on ? sp : 0; springVan(v, dt, v.gp + clamp(v.ax * .0055, -.05, .035), v.gr - clamp(v.lat * .0072, -.06, .06), live);
    v.rollF += v.speed * dt / v.R; if (v.hb < .5) v.rollR += v.speed * dt / v.R; v.kmh = damp(v.kmh, abs(v.speed) * 3.6, 9, dt); v.rpm = damp(v.rpm, v.on && v.stall <= 0 ? max(.13 + .16 * th * sat(1 - sp), sp / GEARS[v.gear] * .567) - (v.shiftT > 0 ? .08 : 0) : 0, 8, dt);
  }; const T1 = { x: 0, z: 0 };
  /* plane through the four wheels: height, slope, side slope ; what is left over is the travel of each wheel */
  const levelVan = v => { const a = v.wy, F = (a[0] + a[1]) / 2, B = (a[2] + a[3]) / 2, l = (a[0] + a[2]) / 2, r = (a[1] + a[3]) / 2, w = v.D.wheels || VAND.wheels; v.y = (F + B) / 2; v.gp = Math.atan2(F - B, WB); v.gr = Math.atan2(l - r, 1.59); for (let i = 0; i < 4; i++) v.wd[i] = a[i] - (v.y + (F - B) / 2 * sign(w[i][2]) + (l - r) / 2 * sign(w[i][0])); };
  const springVan = (v, dt, tp, tl, live) => { if (live > .5) { v.hh += (rnd() - .5) * live * .010; v.lv += (rnd() - .5) * live * .0022; } v.pv += ((tp - v.pitch) * 92 - v.pv * 8.5) * dt; v.pitch += v.pv * dt; v.lv += ((tl - v.lean) * 78 - v.lv * 7) * dt; v.lean += v.lv * dt; v.hh += (-v.hv * 130 - v.hh * 11) * dt; v.hv = clamp(v.hv + v.hh * dt, -.10, .10); };
  const groundVan = v => { const w = v.D.wheels || VAND.wheels, x = sin(v.yaw), z = -cos(v.yaw); for (let i = 0; i < 4; i++) { const g = P.groundAt(v.x + x * w[i][2] + z * w[i][0], v.z + z * w[i][2] - x * w[i][0], v.y + .5, .05, v.coll); v.wy[i] = g ? g.y : v.y; v.wv[i] = 0; } levelVan(v); v.pitch = v.gp; v.lean = v.gr; v.pv = v.lv = v.hh = v.hv = 0; };

  /* ---- contacts ---- */
  const HOUSE = { tag: 'house', x0: -12.25, z0: -7.8, x1: 12.25, z1: 32.35 }, HC = {};                                   // the van stays outside, whatever door is open
  const bumpVan = function (v, dt) {
    const k = v.coll, so = k ? k.solid : false, c0 = HC; if (k) k.solid = false; c0.vn = 0; c0.c = null; const near_ = !P.free(v.x, v.y - .1, v.z, 2.66, 1.75), house = v.x > HOUSE.x0 - 3 && v.x < HOUSE.x1 + 3 && v.z < HOUSE.z1 + 3 && v.z > HOUSE.z0 - 3;
    if (near_ || house) for (let it = 0; it < 3; it++) {
      let any = false; for (let i = 0; i < OUTL.length; i++) {
        const q = OUTL[i], b = BODY, fx = sin(v.yaw), fz = -cos(v.yaw); let px = v.x + fx * q[1] - fz * q[0], pz = v.z + fz * q[1] + fx * q[0];
        if (house) { const cx = clamp(px, HOUSE.x0, HOUSE.x1), cz = clamp(pz, HOUSE.z0, HOUSE.z1), dx = px - cx, dz = pz - cz, d = hypot(dx, dz); if (d < q[2]) { let nx = dx / (d || 1), nz = dz / (d || 1), dd = q[2] - d; if (d < 1e-4) { const e = [px - HOUSE.x0, HOUSE.x1 - px, HOUSE.z1 - pz]; const m = min(e[0], e[1], e[2]); nx = m === e[0] ? -1 : m === e[1] ? 1 : 0; nz = m === e[2] ? 1 : 0; dd = m + q[2]; } any = solidVan(v, px, pz, q, nx, nz, dd, HOUSE, dt) || any; px = v.x + sin(v.yaw) * q[1] + cos(v.yaw) * q[0]; pz = v.z - cos(v.yaw) * q[1] + sin(v.yaw) * q[0]; } }
        if (!near_) continue; b.x = px; b.z = pz; b.y = v.y + .18; b.r = q[2]; b.h = 1.66; b.vy = 0; b.onGround = false; b.ignore = null; P.move(b, 0, 0, 0); const H = b.hit; if (!H) continue; const dx = b.x - px, dz = b.z - pz, d = hypot(dx, dz); if (d < 1e-5) continue; const c = H.c, t = c.tag, ref = c.ref, nx = dx / d, nz = dz / d;
        if (ref && t === 'npc') { if (it || ref === v.rider || !manVan(v, ref, q, px, pz, nx, nz, d)) continue; } else if (ref && t === 'vehicle' && ref !== v && ref.K && ref.K.parked) { if (!it) bikeVan(v, ref, q, px, pz, nx, nz, d); continue; } else if (ref && t === 'loose') { if (!it) ref.hit(vanVel(v, px - nx * q[2], pz - nz * q[2]), nx, nz, v); continue; }
        any = solidVan(v, px, pz, q, nx, nz, d, c, dt) || any;
      } if (!any) break;
    }
    if (k) k.solid = so; if (!c0.c) return; const vn = c0.vn, c = c0.c, soft = c.tag === 'limit' || c.tag === 'house'; if (c.tag === 'barrier_gate') remark(v, 'gate'); else if (c.tag === 'barrier_row') remark(v, 'row'); else if (soft) remark(v, c.tag);
    if (soft && vn < 3 || v.hitT > 0) return; if (vn < .9) { /* along a wall */ if (vn > .02 && abs(v.speed) > 1.6 && v.scrT < G.t) { v.scrT = G.t + .32; snd('crash_light', v, .22 + abs(v.speed) * .03, 1.25); burst('spark', c0.x, v.y + .7, c0.z, 2, c0.nx * .5, .5, c0.nz * .5); wound(v, c0.nx, c0.nz, 1.75); } return; }
    v.hitT = .3; v.jolt = max(v.jolt, .1 + vn * .1); snd(vn > 3.6 ? 'crash' : 'crash_light', v, sat(.4 + vn * .1), .94 + rnd() * .12); BY.emit('vehicle_hit', v, c, vn); if (vn > 1.6) wound(v, c0.nx, c0.nz, vn); burst(vn > 3 ? 'spark' : 'dust', c0.x, v.y + .6, c0.z, min(14, 3 + vn * 2 | 0), c0.nx, .7, c0.nz); if (vn > 3) burst('dust', c0.x, v.y + .4, c0.z, 10, c0.nx * .6, .5, c0.nz * .6); noise(v.x, v.y, v.z, 8 + vn * 2.4, v.rider || null);
    if (v.rider === 'player') { BY.cam.kick(-vn * .55, (c0.nx * cos(v.yaw) + c0.nz * sin(v.yaw)) * vn * .8); if (vn > 4.6) hurt((vn - 4) * 5, v, c0.nx, c0.nz); if (vn > 5) { v.hazard = 7; BY.emit('vehicle_crash', v, { why: 'wall', vn }); } if (vn > 7) { v.stall = 1.5; snd('van_stop', v, .8); G.after(.9, () => { if (v.rider === 'player') snd('van_start', v, .9); }); } }
  };
  /* speed of a point of the van over the ground */
  const PV = { x: 0, z: 0 }; const vanVel = (v, x, z) => { const fx = sin(v.yaw), fz = -cos(v.yaw), l = v.vl + v.wz * VA; PV.x = fx * v.speed - fz * l - v.wz * (z - v.z); PV.z = fz * v.speed + fx * l + v.wz * (x - v.x); return PV; };
  /* solid thing: push out and impulse. n points away from it */
  const solidVan = function (v, px, pz, q, nx, nz, d, c, dt) {
    const cx = px - nx * q[2] - v.x, cz = pz - nz * q[2] - v.z, a = -cz * nx + cx * nz, m = 1 + a * a / K2, u = vanVel(v, v.x + cx, v.z + cz), vn = -(u.x * nx + u.z * nz), tx = -nz, tz = nx, vt = u.x * tx + u.z * tz, lam = d / m; v.x += nx * lam; v.z += nz * lam; v.yaw = wrap(v.yaw + clamp(lam * a / K2, -.12, .12));
    if (vn > HC.vn || !HC.c) { HC.vn = max(0, vn); HC.c = c; HC.nx = nx; HC.nz = nz; HC.x = v.x + cx; HC.z = v.z + cz; } if (vn <= 0) return true;
    const J = (1 + (vn > 1.5 && c.tag !== 'limit' && c.tag !== 'house' ? .24 : 0)) * vn / m, Jt = -clamp(vt * .5, -.22 * J, .22 * J), fx = sin(v.yaw), fz = -cos(v.yaw), l0 = v.vl + v.wz * VA, VX = fx * v.speed - fz * l0 + nx * J + tx * Jt, VZ = fz * v.speed + fx * l0 + nz * J + tz * Jt, dw = (J * a + Jt * (-cz * tx + cx * tz)) / K2;
    v.wk = clamp(v.wk + dw, -3, 3); v.wz += dw; v.speed = VX * fx + VZ * fz; v.vl = -VX * fz + VZ * fx - v.wz * VA; if (vn < .5 && abs(v.vl) < .6) v.vl *= .5; return true;
  };
  /* people: slow = pushed aside, quick = knocked over. true = cannot get out of the way, the van has to stop */
  const manVan = function (v, n, q, px, pz, nx, nz, d) {
    const u = vanVel(v, px - nx * q[2], pz - nz * q[2]), vn = -(u.x * nx + u.z * nz); if (vn > 1.7 && !n.down) { personTwo(v, n, vn, nx, nz); return false; } if (n.kx === undefined) return false; const w = max(0, vn) + .9 + d * 5, al = -(n.kx * nx + n.kz * nz); if (al < w) { n.kx -= nx * (w - al); n.kz -= nz * (w - al); }
    if (!n.down && !(n._vsT > G.t) && n.say && v.rider === 'player') { n._vsT = G.t + 6; n.say(pick(['欸欸欸！有人！', '開車看路啊！', '你有駕照嗎？']), { mood: 'angry', sec: 2 }); } v.speed *= 1 - min(.5, dt60 * 5); return d > .3 && !n.down;
  };
  /* bicycles and mopeds fly aside; whoever rides one falls */
  const bikeVan = function (v, b, q, px, pz, nx, nz, d) {
    const u = vanVel(v, px - nx * q[2], pz - nz * q[2]), vx = u.x, vz = u.z, vn = -(vx * nx + vz * nz); b.by = v.rider || v.by; b.x -= nx * d; b.z -= nz * d; if (vn < .15) { b.collide(); return; }
    if (b.rider) { const n = b.rider; b.K.crash(b, { why: 'hit', vn: min(7, 1.5 + vn * .6), nx: -nx, nz: -nz }); if (n.npc && vn > 1.7) BY.emit('vehicle_hit', v, n, vn); } else if (b.state === 'park' || b.state === 'lie') { const s = -(nx * cos(b.yaw) + nz * sin(b.yaw)); fallTwo(b, s >= 0 ? 1 : -1, 1.1 + vn * .3, 0, 0); if (vn > 1) b.lean = clamp(b.lean + sign(s || 1) * .1, -.5, .5); }
    if (b.state === 'fall') { b.sx = vx * .85 - nx * (.5 + vn * .25); b.sz = vz * .85 - nz * (.5 + vn * .25); b.spin = (rnd() - .5) * min(7, vn * 1.4); b.fallT = 0; } if (!(b._vhT > G.t)) { b._vhT = G.t + .5; snd(vn > 2 ? 'bike_crash' : 'bike_rattle', b, sat(.35 + vn * .1)); BY.emit('vehicle_hit', v, b, vn); noise(b.x, b.y, b.z, 9 + vn, v.rider || null); if (vn > 3) { v.jolt = max(v.jolt, .12); burst('spark', px, v.y + .4, pz, 4, -nx, .6, -nz); wound(v, nx, nz, 1.9); } v.speed *= .95; } b.collide();
  };
  /* dents: which side, how bad. The patches are parts of the model */
  const wound = (v, nx, nz, vn) => { const f = nx * sin(v.yaw) - nz * cos(v.yaw), r = nx * cos(v.yaw) + nz * sin(v.yaw), s = abs(f) > .62 ? f < 0 ? 'F' : 'B' : r < 0 ? 'R' : 'L'; v.dmg[s] = min(30, v.dmg[s] + max(0, vn - 1.5)); dents(v); };
  const dents = v => { const r = v.rig; if (!r) return; for (const s of 'FBLR') { r.flag('dent' + s, v.dmg[s] > 1.1); r.flag('dent' + s + '2', v.dmg[s] > 5.5); } };
  const hurtSum = v => v.dmg.F + v.dmg.B * .4 + (v.dmg.L + v.dmg.R) * .3;

  /* ---- getting in and out: the head follows a path of points {t, x,y,z, yaw, pitch} (smooth curve through all of them) ---- */
  const PQ = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, PK = ['x', 'y', 'z', 'yaw', 'pitch']; const along = (k, t) => { let i = 0; while (i < k.length - 2 && k[i + 1].t < t) i++; const a = k[i], b = k[i + 1], p = k[i - 1] || a, q = k[i + 2] || b, h = b.t - a.t || 1, u = sat((t - a.t) / h), u2 = u * u, u3 = u2 * u; for (const f of PK) { const m0 = i ? (b[f] - p[f]) / (b.t - p.t) * h : 0, m1 = k[i + 2] ? (q[f] - a[f]) / (q.t - a.t) * h : 0; PQ[f] = (2 * u3 - 3 * u2 + 1) * a[f] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[f] + (u3 - u2) * m1; } return PQ; };
  const pathIn = function (v) {
    const F = R.from, y = v.yaw, k = [{ t: 0, x: F.x, y: F.y, z: F.z, yaw: F.yaw, pitch: F.pitch }], dx = F.x - v.x, dz = F.z - v.z, f0 = dx * sin(y) - dz * cos(y), r0 = dx * cos(y) + dz * sin(y), o = {}; let t = 0, x = F.x, z = F.z, last = F.yaw;
    const turn = a => { last += wrap(a - last); return last; }, walk = (r, f, a) => { vanAt(v, r, f, o); const d = hypot(o.x - x, o.z - z); if (d < .12 && a === undefined) return; t += max(.14, d / 3.5); k.push({ t, x: o.x, y: v.y + 1.62, z: o.z, yaw: turn(a === undefined ? Math.atan2(o.x - x, -(o.z - z)) : a), pitch: a === undefined ? -.12 : -.30 }); x = o.x; z = o.z; };
    R.side = doorFree(v, -1) ? -1 : 1; const S = R.side; if (r0 * S < .95) { /* round the nose or the tail */ const free = s => { vanAt(v, 1.3 * S, s * 2.8, o); const a = P.free(o.x, v.y, o.z, .2, 1.6); vanAt(v, -1.3 * S, s * 2.8, o); return a && (abs(f0) > 2.4 || P.free(o.x, v.y, o.z, .2, 1.6)); }; let s = f0 > -.4 ? 1 : -1; if (!free(s) && free(-s)) s = -s; if (s * f0 < 2.4 && r0 * S < 0) walk(-1.35 * S, s * 2.75); walk(1.35 * S, s * 2.75); }
    walk(1.42 * S, .42, y - 78 * S * RAD); const T0 = t, put = (d, r, h, f, a, p) => { vanAt(v, r, f, o); k.push({ t: T0 + d, x: o.x, y: v.y + h, z: o.z, yaw: turn(y + a * RAD), pitch: p }); }; put(.28, 1.36 * S, 1.60, .46, -68 * S, -.30); put(.60, .86 * S, 1.45, .42, -32 * S, -.28); put(.94, -.40, 1.455, .25, 5, -.20); put(1.22, -.40, 1.465, .245, -5, -.08); put(1.48, -.40, 1.465, .245, 0, 0); R.keys = k; R.T0 = T0; R.len = T0 + 1.48;
  };
  const doorFree = (v, s) => { vanAt(v, 1.32 * s, .42, T1); const c = v.coll, q = c ? c.solid : false; if (c) c.solid = false; const f = P.free(T1.x, v.y, T1.z, .22, 1.6) && P.los(v.x, v.y + 1.2, v.z, T1.x, v.y + 1.2, T1.z, null); if (c) c.solid = q; return f; };
  const insideVan = (v, on) => { const r = v.rig; if (!r || v.inn === on) return; v.inn = on; r.flag('glassO', !on); r.flag('dglassO', !on); r.flag('glassI', on); r.flag('dglassI', on); };
  /* signals: hazard lights blink after a crash, with the alarm, and when the van reverses */
  const signals = v => { const r = v.rig; if (!r) return; const on = v.hazard > 0 || v.alarm > 0; r.flag('blink', on && (G.t * 1.45 % 1) < .55); r.flag('rev', v.on && !!v.rider && (v.speed < -.05 || v.back > .2)); };
  const HD = { x: 0, z: 0, horn: 0, roll: 0 };

  V.kinds.van = {
    label: '白色廂型車', parked: false, throttle: true, hop: false, lateEnter: true, dims: VAND, vmax: 11.2, sprint: 11.2, acc: 3.5, footLean: 0, wide: 1.42, long: 2.45, doorZ: .42, halfW: .92, halfL: 2.33, reach: 1.3, look: 142, inTime: 1.5, outTime: 1.0, beam: [7.5, 42, .10], bodyLamp: true, camSide: 1, camLean: 1,
    step: stepVan, bump: bumpVan, person: personTwo, ground: groundVan, eye: () => EV, fov: v => 5 * sat((abs(v.speed) - 4) / 7),
    make(v) { v.vl = v.wk = v.wz = v.sa = v.gp = v.gr = v.pv = v.lv = v.hh = v.hv = v.kmh = v.rpm = v.door = v.hb = v.shiftT = v.gearT = v.stall = v.hazard = v.alarm = v.alarmT = v.sayT = v.scrT = v.restT = v.onT = v.ax = v.lat = v.fastT = 0; v.gear = 1; v.wy = [v.y, v.y, v.y, v.y]; v.wv = [0, 0, 0, 0]; v.wd = [0, 0, 0, 0]; v.dmg = { F: 0, B: 0, L: 0, R: 0 }; v.inn = false; v.near = []; },
    box: v => ({ x: v.x, y: v.y + .97, z: v.z, hx: .915, hy: .95, hz: 2.34, ry: PI - v.yaw, vx: sin(v.yaw) * v.speed, vz: -cos(v.yaw) * v.speed }), circles: () => OUTL, lie: () => 0,
    stand(v) { v.state = 'park'; v.speed = v.vl = v.wk = v.wz = v.sa = v.hb = v.slip = v.throttle = 0; v.pv = v.lv = v.hh = 0; dents(v); },
    bell(v) { snd('van_horn', v, 1); }, rattle() { }, crash() { return false; }, save(v) { const d = v.dmg, q = x => Math.round(x * 10) / 10; return [q(d.F), q(d.B), q(d.L), q(d.R)]; }, load(v, s) { if (s) { v.dmg = { F: s[0], B: s[1], L: s[2], R: s[3] }; dents(v); } },
    /* a blow against the parked van: it rocks, and it complains */
    push(v, o) { const f = o.force || 2, l = hypot(o.dx || 0, o.dz || 0) || 1, s = ((o.dx || 0) * cos(v.yaw) + (o.dz || 0) * sin(v.yaw)) / l; v.lv += s * min(.6, f * .09); v.hh -= f * .02; v.restT = 2.5; if (!(v._pT > G.t)) { v._pT = G.t + .25; snd('body_wall', v, sat(.3 + f * .12), .8); } if (!v.rider && f > 2.2 && o.by === 'player' && v.alarm <= 0 && G.t > v.alarmT) { v.alarm = 5.6; v.alarmT = G.t + 30; v.hornT = .25; } },
    /* ---- the driver ---- */
    enter(v, o) { v.on = false; v.onT = 0; v.vl = v.wk = v.sa = v.hb = v.stall = 0; v.alarm = 0; HD.x = HD.z = HD.horn = HD.roll = 0; v.step_ = 0; if (o.now) { R.keys = null; v.door = 0; v.on = true; v.onT = 9; v.step_ = 3; insideVan(v, true); return; } pathIn(v); },
    ready: v => doorFree(v, -1) || doorFree(v, 1) ? true : '兩邊的車門都打不開，旁邊太擠了。', exit(v) { v.on = false; v.outS = 0; R.keys = null; return true; },
    leave(v) { v.on = false; v.stall = 0; R.keys = null; insideVan(v, false); v.restT = 3; if (v.rig) { v.rig.flag('rev', false); v.rig.flag('dash', false); v.rig.flag('stop', false); } },
    after(v, o, s) { if (abs(s) > .3 || abs(v.vl) > .3) { v.state = 'fall'; v.fallT = 0; } else { v.speed = v.vl = v.wk = 0; v.state = 'park'; v.collide(); } },
    /* nobody at the wheel, still rolling */
    fall(v, dt) { const c = CV; c.brake = .3; c.skid = true; v.fallT += dt; const n = Math.ceil(dt / .021); for (let i = 0; i < n; i++) stepVan(v, dt / n, c); if (abs(v.speed) < .06 && abs(v.vl) < .06 || v.fallT > 9) { v.speed = v.vl = v.wk = 0; v.state = 'park'; v.restT = 2; } v.collide(); v.pose(); shut(v, dt); signals(v); },
    /* parked: door falls shut, springs come to rest, alarm */
    idle(v, dt) { let q = shut(v, dt); if (v.restT > 0) { v.restT -= dt; springVan(v, dt, v.gp, v.gr, 0); v.rpm = damp(v.rpm, 0, 6, dt); v.kmh = damp(v.kmh, 0, 8, dt); q = true; } if (v.hazard > 0) { v.hazard -= dt; signals(v); } if (v.alarm > 0) { v.alarm -= dt; if ((v.hornT -= dt) <= 0) { v.hornT = .62; snd('van_horn', v, .75); noise(v.x, v.y, v.z, 26, null, 'alarm'); } signals(v); if (v.alarm <= 0) once('alarm', '公務車的防盜器還是好的。整棟樓現在都知道了。', 5); } if (q) v.pose(); },
    effects(v, dt, c) {
      const t = R.t - R.T0; if (v.on) v.onT += dt; if (v.hazard > 0) v.hazard -= dt;
      if (R.m === 'in' && R.keys) { if (t >= 0 && v.step_ < 1) { v.step_ = 1; snd('van_door_open', v, .9); BY.emit('vehicle_enter', v); } v.door = R.side > 0 ? 0 : t < .94 ? smooth(.02, .36, t) : 1 - smooth(.96, 1.18, t); if (t > .62) insideVan(v, true); if (t > .7 && v.step_ < 2) { v.step_ = 2; v.lv -= .10; v.hh -= .10; } if (t > 1.12 && v.step_ < 3) { v.step_ = 3; snd('van_door_close', v, 1); v.lv -= .05; } if (t > 1.2) v.on = true; springVan(v, dt, v.gp, v.gr, 0); }
      else if (R.m === 'out') { if (!v.outS) { v.outS = 1; snd('van_door_open', v, .9); } v.door = R.spot && R.spot.side > 0 ? 0 : smooth(.02, .32, R.t); insideVan(v, R.t < .5); if (!v.on && v.rpm > 0) v.rpm = damp(v.rpm, 0, 6, dt); springVan(v, dt, v.gp, v.gr, 0); } else { v.door = 0; insideVan(v, true); if (!v.on && v.stall <= 0) v.on = true; if (R.keys) R.keys = null; }
      signals(v); if (R.m === 'on') { if (v.life > 2) once('van', '{key:fwd} 油門，{key:back} 煞車、再按倒車，{key:left}{key:right} 方向盤。{key:jump} 手煞車，{key:horn} 喇叭，{key:flash} 大燈，{key:look_back} 回頭看。{key:vehicle} 下車。', 9); if (v.kmh > 24) { v.fastT += dt; if (v.fastT > 1.6 && once('fast', '儀表板上那張貼紙寫著「校內限速 20」。', 5)) v.fastT = 0; } else v.fastT = 0; }
      /* people ahead jump aside */
      if ((v.dodT = (v.dodT || 0) - dt) <= 0) { v.dodT = .12; const N = BY.npc, sp = v.speed, fx = sin(v.yaw), fz = -cos(v.yaw); if (N && N.all && abs(sp) > 2) for (const n of N.all) { if (n.gone || n.down || n._seat || n.d > 14 || n._dgT > G.t || n.kx === undefined) continue; const dx = n.x - v.x, dz = n.z - v.z, f = (dx * fx + dz * fz) * sign(sp), r = -dx * fz + dz * fx; if (f < 1.5 || f > 2.9 + abs(sp) * .75 || abs(r) > 1.35 || abs(n.y - v.y) > 1) continue; n._dgT = G.t + 1.6; if (rnd() < .22) continue; const s = sign(r) || 1, k = (1.75 - abs(r)) * 6.6; n.kx += -fz * s * k; n.kz += fx * s * k; if (n.say) n.say(pick(['哇啊！', '喂！！', '有車！']), { quiet: true, sec: 1.4 }); } }
      /* steam from a battered nose */
      if (v.on && hurtSum(v) > 13 && rnd() < dt * min(9, hurtSum(v) * .3)) { const q = vanAt(v, (rnd() - .5) * .8, 1.95, T1); burst('smoke', q.x, v.y + 1.12, q.z, 1, 0, .7, 0); }
      if (R.m === 'on' && I.down('horn') && R.bell <= 0 && G.state === 'play' && !L.locked) { R.bell = .46; snd('van_horn', v, 1); noise(v.x, v.y, v.z, 22, 'player', 'bell'); }
    },
    lampFx(v, k) { if (v.rig) v.rig.flag('dash', k > .1 && v.on); },
    /* head of the driver: sits in the body, gives way to the forces, looks round */
    cam(v, o, dt) {
      if (R.keys && R.m === 'in') { const q = along(R.keys, R.t), w = R.t < R.T0 ? sat((R.T0 - R.t) * 5) * sat(R.t * 5) : 0; o.x = q.x; o.y = q.y - abs(sin(R.t * 9.5)) * .03 * w; o.z = q.z; o.roll = o.yaw = 0; o.pitch = -.10 * smooth(R.T0 + .9, R.T0 + 1.45, R.t); return; }
      const r = v.rig, E = v.D.eye || VAND.eye, t = T3 || v3(); if (!r) return; HD.x = damp(HD.x, clamp(-v.lat * .009, -.06, .06), 6, dt); HD.z = damp(HD.z, clamp(-v.ax * .009, -.05, .08), 6, dt); HD.roll = damp(HD.roll, clamp(v.lat * .006, -.045, .045), 5, dt); const bk = R.back; r.world([E[0] - HD.x - bk * .25, E[1] + bk * .02, E[2] + HD.z + bk * .06], t.a); const rel = wrap(L.yaw + bk * 2.96 - v.yaw), ck = cos(rel), sk = sin(rel);
      const x = t.a.x, y = t.a.y, z = t.a.z, ro = v.lean * ck + v.pitch * sk + HD.roll, pi = -.10 * (1 - bk) + v.pitch * ck - v.lean * sk;
      if (R.m === 'out') { const k = R.t / R.len, a = smooth(0, .55, k), b = smooth(.45, 1, k), p = R.spot, m = vanAt(v, p.side > 0 ? .86 : -.86, .42, T1); o.x = lerp(lerp(x, m.x, a), p.x, b); o.y = lerp(lerp(y, v.y + 1.46, a), p.y + 1.63, b); o.z = lerp(lerp(z, m.z, a), p.z, b); o.roll = ro * (1 - a); o.pitch = pi * (1 - a) - sin(k * PI) * .16; o.yaw = 0; return; }
      o.x = x; o.y = y; o.z = z; o.roll = ro; o.pitch = pi; o.yaw = bk * 2.96;
    },
    /* hands on the wheel: they follow it, and one after the other takes a new hold. The right hand also shifts gears and sounds the horn */
    hands(v, dt, t) {
      const M = BY.vehModels, Lb = M.limbs, r = v.rig, D = v.D; if (!r || !r.S || R.m !== 'on' && !(R.m === 'in' && R.keys && R.t > R.T0 + 1.15)) { Lb.show(false, false); return; } Lb.show(true, true); const w = D.sw, E = D.eye, th = v.sa * M.STEER / RAD, hk = HD.horn = damp(HD.horn, R.m === 'on' && I.down('horn') && G.state === 'play' ? 1 : 0, 18, dt), gk = v.gearT > 0 ? Math.pow(sin(PI * sat(1 - v.gearT / .8)), .6) : 0, P3_ = H3.p, U3 = H3.u, N3 = H3.n;
      for (let i = 0; i < 2; i++) {
        const lo = i ? -30 : -40, hi = lo + 70, s = i ? 1 : -1; let u = ((th - lo) % 92 + 92) % 92 + lo, lift = 0; if (u > hi) { const k = (u - hi) / 22; lift = sin(k * PI); u = lerp(hi, lo, k * k * (3 - 2 * k)); } const a = (s * 60 + u) * RAD, sa = sin(a), ca = cos(a), rr = w.r + lift * .02, up = .012 + lift * .045;
        for (let j = 0; j < 3; j++) { const e = j ? 0 : 1; P3_[j] = w.c[j] - e * sa * rr + w.u[j] * ca * rr + w.d[j] * up; U3[j] = s * (-e * ca - w.u[j] * sa); N3[j] = (-e * sa + w.u[j] * ca) * .62 + (j === 1 ? .62 : 0) + w.d[j] * .25; }
        if (i && gk > .01) for (let j = 0; j < 3; j++) { P3_[j] = lerp(P3_[j], KN[j], gk) + (j === 1 ? sin(gk * PI) * .03 : 0); U3[j] = lerp(U3[j], KU[j], gk); N3[j] = lerp(N3[j], KM[j], gk); }
        if (i && hk > .01) { for (let j = 0; j < 3; j++) { P3_[j] = lerp(P3_[j], w.c[j] + w.d[j] * .055 + w.u[j] * -.01, hk); U3[j] = lerp(U3[j], BU[j], hk); N3[j] = lerp(N3[j], w.d[j] * .9 + (j === 1 ? .3 : 0), hk); } }
        r.world(P3_, t.a); r.dirW(U3, t.b); r.dirW(N3, t.c); r.world([E[0] - s * .20, E[1] - .285, E[2] - .02], t.d); r.dirW([-s * .85, -.62, -.12], t.f); Lb.arm(i, t.d, t.a, t.b, t.c, t.f);
        /* legs: brake, throttle, rest */
        const br = v.braking > .1 || v.back > .2 && !v.throttle ? 1 : 0; HD.foot = damp(HD.foot || 0, br, 14, dt); r.world([E[0] - s * .10, .905, .33], t.a); if (i) r.world([lerp(.30, .41, HD.foot), .555 - v.throttle * .02, 1.165], t.b); else r.world([.545, .52, 1.10], t.b); r.dirW([-s * .08, .30, .95], t.c); r.dirW([0, .95, -.30], t.d); r.dirW([-s * .22, .85, .3], t.f); Lb.leg(i, t.a, t.b, t.c, t.d, t.f);
      }
    }
  };
  const EV = [-.40, 1.465, .245], KN = [.066, .835, .888], KU = [.35, -.35, -.86], KM = [-.12, .93, -.30], BU = [-.86, -.40, -.30], H3 = { p: [0, 0, 0], u: [0, 0, 0], n: [0, 0, 0] }, CV = { pedal: 0, vmax: 11, acc: 3, brake: 0, skid: false, steer: 0, hop: false, drag: 0 };
  /* the door that was left open falls shut */
  const shut = (v, dt) => { if (!(v.door > 0) || v.rider) return false; v.door = max(0, v.door - dt * 3.1); if (v.door <= 0) { snd('van_door_close', v, .9); v.lv += .05; v.restT = max(v.restT, 1.2); } return true; };

  /* ================================================================ cones and bins ================================================================
     Light things that stand about and fly when something hits them. Models: pool 'loose' in vehicles_dyn.js */
  const LOOSE = V.looseThings = [], LK_ = k => LK[k] || LK.bin, LK = { cone: { r: .165, h: .70, m: 1, lie: 1.78, snd: 'hit_plastic', low: 'hit_plastic' }, bin: { r: .25, h: .98, m: 2.6, lie: 1.57, snd: 'bin_tip', low: 'hit_plastic' } }, LM = () => new window.THREE.Matrix4();
  class Loose {
    constructor(kind, rig, x, y, z, yaw) { this.kind = kind; this.T = LK_(kind); this.rig = rig; this.home = { x, y, z, yaw }; this.M = LM(); this.A = LM(); this.lean = this.pitch = 0; this.back(); }
    back() { const h = this.home; this.x = h.x; this.y = h.y; this.z = h.z; this.yaw = h.yaw; this.vx = this.vy = this.vz = this.tilt = this.tv = this.spin = this.roll = 0; this.dx = 1; this.dz = 0; this.moving = false; this.t = 0; this.solid(); this.pose(); }
    solid() { const T = this.T, up = this.tilt < .3; if (!up) { if (this.coll) { P.removeDyn(this.coll); this.coll = null; } return; } const c = { x: this.x, y: this.y + T.h / 2, z: this.z, r: T.r * (this.kind === 'cone' ? .72 : 1), hy: T.h / 2 }; if (!this.coll) this.coll = P.addDyn(Object.assign({ k: 'cyl', tag: 'loose', ref: this, see: true, surf: 'metal' }, c)); else { Object.assign(this.coll, c); P.touch(this.coll); } }
    /* u = speed of the thing that hits (x, z), n = away from us */
    hit(u, nx, nz, by) { const vn = -((u.x - this.vx) * nx + (u.z - this.vz) * nz); if (vn < .1) return; const T = this.T, k = min(12, vn) * (T.m > 2 ? .95 : 1.12), first = !this.moving; const ux = u.x, uz = u.z; this.vx = ux * .75 - nx * (k * .45 + .3); this.vz = uz * .75 - nz * (k * .45 + .3); if (vn > .9) { this.vy = min(4.6, vn * (T.m > 2 ? .22 : .36)); const l = hypot(this.vx, this.vz) || 1; if (this.tilt < .2) { this.dx = this.vx / l; this.dz = this.vz / l; this.tv = 1.6 + vn * .9; } this.spin = (rnd() - .5) * vn * 2.2; } this.moving = true; this.t = 0; if (first || !(this.sT > G.t)) { this.sT = G.t + .25; snd(vn > 1.4 ? T.snd : T.low, this, sat(.25 + vn * .1), T.m > 2 ? 1 : .55 + rnd() * .1); if (vn > 1.5) noise(this.x, this.y, this.z, 6 + vn, by && by.rider || (by === 'player' ? 'player' : null)); } this.solid(); if (first && vn > .8) { G.stat('knocked', 1); BY.emit('loose_hit', this, by, vn); } }
    step(dt) {
      const T = this.T; this.t += dt; const b = BODY; b.x = this.x; b.z = this.z; b.y = this.y; b.r = T.r * .8; b.h = .4; b.vy = 0; b.onGround = false; b.ignore = this.coll; const x0 = b.x, z0 = b.z; P.move(b, this.vx * dt, this.vz * dt, 0); if (b.hit && b.hit.c.tag !== 'vehicle') { const H = b.hit, q = this.vx * H.nx + this.vz * H.nz; if (q < 0) { this.vx -= 1.45 * q * H.nx; this.vz -= 1.45 * q * H.nz; if (q < -1) snd(T.low, this, sat(-q * .15), .8); } } this.x = b.x; this.z = b.z;
      this.vy -= GRAV * dt; this.y += this.vy * dt; const g = P.groundAt(this.x, this.z, this.y + .35, .06, this.coll), gy = g ? g.y : -99; let on = false; if (this.y <= gy) { this.y = gy; if (this.vy < -1.2) { snd(T.low, this, sat(-this.vy * .09), .75 + rnd() * .2); this.vy *= -.32; this.spin *= .7; } else { this.vy = 0; on = true; } }
      const sp = hypot(this.vx, this.vz), lying = this.tilt > 1.2, fr = on ? lying ? 1.7 : 4.6 : 0; if (sp > 0 && fr) { const k = max(0, sp - fr * dt) / sp; this.vx *= k; this.vz *= k; } this.yaw += this.spin * dt; if (on) this.spin *= Math.exp(-3 * dt); if (lying) this.roll += (this.vx * -this.dz + this.vz * this.dx) / T.r * dt;
      /* over the edge it falls, before that it comes back */ if (this.tilt > 0 || this.tv > 0) { this.tv += (this.tilt > T.r * 1.7 / T.h ? 1 : -1) * 11 * dt * (on ? 1 : .15); this.tilt += this.tv * dt; if (this.tilt <= 0) { this.tilt = 0; this.tv = 0; } if (this.tilt >= T.lie) { this.tilt = T.lie; if (this.tv > 2) snd(T.low, this, sat(this.tv * .08), .7); this.tv = this.tv > 1.2 ? -this.tv * .22 : 0; } }
      if (this.y < -12) { this.back(); return; } if (on && sp < .05 && abs(this.tv) < .3 && (this.tilt === 0 || this.tilt > T.lie - .06) && this.t > .3) { this.moving = false; this.vx = this.vz = this.spin = this.tv = 0; this.t = 0; } this.solid(); this.pose();
    }
    pose() { const r = this.rig; if (!r) return; const X_ = X(), T = this.T, s = sin(this.tilt), c = cos(this.tilt), e = this.M; /* axis across the direction of the fall, foot edge on the ground */ X_.rotAxis(e, [0, 0, 0], [this.dz, 0, -this.dx], this.tilt); this.A.makeRotationY(PI - this.yaw + this.roll * (this.tilt > 1.2 ? 1 : 0)); e.multiply(this.A); e.setPosition(this.x + this.dx * T.r * (1 - c), this.y + T.r * s, this.z + this.dz * T.r * (1 - c)); r.pose(this); }
  }
  V.placeLoose = function () { for (const o of LOOSE) { if (o.coll) P.removeDyn(o.coll); if (o.rig) X().give(o.rig); } LOOSE.length = 0; const M = X(); if (!M || !M.designs('loose').length) return; const put = (k, x, z, a) => { const g = P.groundAt(x, z, .8, .06); if (!g || g.y < -.6 || !P.free(x, g.y, z, LK_(k).r + .04, .8)) return; const r = M.left('loose', k, 'parked') > 0 ? M.take('loose', k, 'parked') : null; if (r) LOOSE.push(new Loose(k, r, x, g.y, z, BY.yawOf(a))); }; for (const [n, m] of BY.rt.marksLike(/^loose_(cone|bing?)/)) put(/^loose_(cone|bing?)/.exec(n)[1], m.x, m.z, m.ry || 0); };
  V.loose = function (dt) {
    for (let i = 0; i < LOOSE.length; i++) { const o = LOOSE[i]; if (o.moving) { const n = Math.ceil(dt / .025); for (let k = 0; k < n && o.moving; k++) o.step(dt / n); } else if (o.tilt > 0 && (o.t += dt) > 50) { /* somebody puts it up again while nobody looks */ o.t = 40; const b = L.body; if (hypot(b.x - o.x, b.z - o.z) > 22 && hypot(b.x - o.home.x, b.z - o.home.z) > 22) o.back(); } }
    /* a walking player kicks it away */ const h = L.body.hit; if (L.state === 'walk' && h && h.c && h.c.tag === 'loose' && h.c.ref && !h.c.ref.moving) { const k = L.sprinting ? 1.25 : .8; PV.x = L.vx * k; PV.z = L.vz * k; const q = -(PV.x * h.nx + PV.z * h.nz); if (q > .4) h.c.ref.hit(PV, h.nx, h.nz, 'player'); }
  };

  /* where the van stands: the mark left by the prop 'van_white', else marks of a van, else a free place on the road in front */
  V.placeVan = function () {
    const M = X(), t = [], add = (m, k) => { if (m) t.push([m.x, m.y, m.z, m.yaw !== undefined ? m.yaw : BY.yawOf(m.ry || 0), k]); }; for (const e of BY.rt.marksLike(/^ride_van_/)) add(e[1], 1); for (const e of BY.rt.marksLike(/^(?!ride_).*(^|_)van(_|$)/i)) add(e[1]); add(BY.rt.mark('front_parking_1')); add(BY.rt.mark('front_parking_2')); add({ x: -9.5, y: -.1, z: 45, ry: PI / 2 });
    const ok = (x, y, z, a) => { for (const f of [-1.6, -.55, .55, 1.6]) { const px = x + sin(a) * f, pz = z - cos(a) * f, g = P.groundAt(px, pz, y + .5, .1); if (!g || abs(g.y - y) > .3 || !P.free(px, g.y - .1, pz, .93, 1.9)) return false; } return true; }; let b = null; for (const q of t) { for (const d of q[4] ? [0] : [0, 3, -3, 6, -6]) { const x = q[0] + sin(q[3]) * d, z = q[2] - cos(q[3]) * d; if (q[4] || ok(x, q[1], z, q[3])) { b = [x, q[1], z, q[3]]; break; } } if (b) break; } if (!b) return null;
    const g = P.groundAt(b[0], b[2], b[1] + .6, .1), v = V.spawn({ kind: 'van', id: 'van_1', design: 'white', x: b[0], y: g ? g.y : b[1], z: b[2], yaw: b[3], label: '公務廂型車' }); if (v) v.stock = true; return v;
  };

  /* ================================================================ the player gets on and off ================================================================ */
  const R = { m: null, t: 0, len: 1, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, to: null, lift: 0, still: 9, back: 0, bob: 0, hv: 0, ey: null, fov: 0, ph: 0, bell: 0, v: null, yaw0: 0, pi: 0, spot: null, quit: false };   // m: 'in' | 'on' | 'out'
  const EYE = { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0 }; V.ride = R;
  const why = v => { if (v.can) { const r = v.can(v); if (r !== true && r !== undefined) return r || '現在不行'; } return true; };
  const mount = function (v, o) {
    if (v.removed || v.rider || V.current || L.state === 'dead') return false; if (!o.now && !o.force && !(L.canUse() && L.state !== 'seat')) return false; if (!o.force) { const w = why(v); if (w !== true) { hud('help', w, 3); return false; } } if (v.K.ready && !o.now) { const w = v.K.ready(v); if (w !== true) { hud('help', w, 3); return false; } } if (!v.wear_('ride')) { hud('help', '這台現在騎不了。', 2.5); return false; }
    if (L.state === 'seat' && L.stand) L.stand(); const c = BY.cam.pos, lie = v.state === 'lie' || v.state === 'fall'; v.rider = 'player'; V.current = v; v.state = 'ride'; v.life = 0; v.speed = v.kap = v.dk = v.slip = v.skid = v.om = v.sx = v.sz = v.vF = v.vR = v.air = v.wobA = v.slipT = v.back = 0; v.foot = 1; v.laid = false; v.by = null;
    Object.assign(R, { m: 'in', t: 0, lift: lie && v.K.parked ? .5 : 0, still: 9, back: 0, hv: 0, v: null, pi: 0, ey: null, fov: 0, spot: null, quit: false, lean0: v.lean, keys: null, T0: 0 }); R.len = (v.K.inTime || .62) + R.lift; Object.assign(R.from, { x: c.x, y: c.y, z: c.z, yaw: L.yaw, pitch: L.pitch }); L.state = 'vehicle'; L.vx = L.vz = 0; L.crouched = false; L.crouch = 0; L.vehCam = camera; if (o.now) { R.t = R.len; L.yaw = v.yaw; L.pitch = 0; }
    v.on = !!v.K.throttle; if (v.K.enter) v.K.enter(v, o); else { if (lie) snd('bike_rattle', v, .7); if (!o.now) G.after(R.lift + .12, () => { if (v.rider === 'player') snd('bike_stand', v, .8); }); }
    if (BY.vehModels) dress(); G.stat('rides', 1); if (!v.K.lateEnter || o.now) BY.emit('vehicle_enter', v); if (!o.now) own(v); return true;
  };
  /* what happens with things that belong to somebody */
  const own = function (v) {
    if (!v.owner || v.owner === 'player' || v.stolen) return; v.stolen = true; v.takenT = G.t; v.told = false; const L_ = BY.law, n = ownerOf(v); if (L_ && L_.crime) try { L_.crime('biketheft', { x: v.x, y: v.y, z: v.z, victim: n, by: 'player' }); } catch (e) { G.report('law.crime', e); } G.stat('bikes_taken', 1);
    if (n && !n.gone && !n.down && BY.npc.sees && BY.npc.sees(n, v.x, v.y + .8, v.z, 22)) { if (n.glance) n.glance(L, 4); n.say(pick(SAY.stolen), { mood: 'angry', sec: 2.6 }); } once('own', '這台不是你的。被看到就算{b:偷車}，騎完最好停回原位。', 7);
  };
  const dress = () => { const C = BY.combat, o = L.outfit || {}, c = {}; if (o.sleeve) c.sleeve = o.sleeve; if (o.trousers) c.trousers = o.trousers; if (o.skin) c.skin = o.skin; if (C && C.shoes !== undefined && L.shoe !== 'trainer') { c.shoe = o.shoe || '#2f6fb7'; } BY.vehModels.limbs.colors(c); };
  /* free place beside the machine for a person: left, right, behind, in front */
  const spotFor = function (v) {
    const w = v.K.wide || .55, l = (v.K.long || .95) + .3, rx = cos(v.yaw), rz = sin(v.yaw), fx = sin(v.yaw), fz = -cos(v.yaw), z = v.K.doorZ || -.1, T = [[-w, z], [w, z], [-w, z - .5], [w, z - .5], [-w, z + .5], [w, z + .5], [0, -l], [0, l], [-w - .35, z], [w + .35, z]];
    for (const q of T) { const x = v.x + rx * q[0] + fx * q[1], zz = v.z + rz * q[0] + fz * q[1], g = P.groundAt(x, zz, v.y + .45, .2, v.coll); if (!g || g.y < v.y - .5) continue; const y = g.y; if (!freeFor(x, y, zz, v)) continue; if (!P.los(v.x, v.y + .8, v.z, x, y + .8, zz, v.coll)) continue; return { x, y, z: zz, side: sign(q[0]) || -1 }; }
    return null;
  };
  const freeFor = (x, y, z, v) => { const s = v.coll ? v.coll.solid : false; if (v.coll) v.coll.solid = false; const r = P.free(x, y, z, .24, 1.7); if (v.coll) v.coll.solid = s; if (!r) return false; const c = v.coll; if (!c) return true; const dx = x - c.x, dz = z - c.z, lx = abs(dx * c.cos - dz * c.sin), lz = abs(dx * c.sin + dz * c.cos); return lx > c.hx + .2 || lz > c.hz + .2; };
  const dismount = function (v, o) {
    if (v.rider !== 'player') return false; if (o.now || o.force) { leave(v, { now: true }); return true; } if (R.m === 'out') return true; if (v.air > .1) return false;
    const s = max(abs(v.speed), abs(v.vl || 0)); if (s > 2.4 && v.K.parked) { /* jump off, the machine rolls on alone */ leave(v, { jump: true }); return true; } if (s > .35) { R.quit = !R.quit; return true; }
    const p = spotFor(v); if (!p) { hud('help', '這裡太擠，下不了車。', 2.5); return false; } if (v.K.exit && v.K.exit(v, o) === false) return false; R.m = 'out'; R.t = 0; R.len = v.K.outTime || .5; R.spot = p; R.y0 = L.yaw; return true;
  };
  /* end of the ride: back to a walking person. o: null (already somewhere else), {now}, {jump}, {crash} */
  const leave = function (v, o) {
    const s = v.speed, was = R.m; v.rider = null; v.on = false; v.pedalling = v.throttle = v.braking = 0; V.current = null; R.m = null; L.vehCam = null; BY.cam.fovAdd = 0; lampOff(v); if (BY.vehModels) BY.vehModels.limbs.show(false, false); if (v.K.leave) v.K.leave(v, o); const b = L.body;
    if (o) {
      let p = o.crash ? null : R.spot && o.done ? R.spot : spotFor(v); if (!p) { /* no room beside it: on top of the machine's place, pushed out by the walls */ p = { x: v.x - sin(v.yaw) * .2, y: v.y, z: v.z + cos(v.yaw) * .2 }; }
      if (v.coll) v.coll.solid = false; b.x = p.x; b.y = p.y + (o.crash ? .12 : .02); b.z = p.z; b.vy = 0; b.onGround = !o.crash; b.ignore = null; P.move(b, 0, 0, 0); if (v.coll) v.coll.solid = true; L.vx = L.vz = 0; if (L.state === 'vehicle') L.state = 'walk'; L.speed = 0;
      if (o.jump) { const k = sin(v.yaw), q = -cos(v.yaw); L.vx = k * s * .8; L.vz = q * s * .8; L.sta = max(0, L.sta - .06); BY.cam.shake(.3, .3); snd('bike_freewheel', v, .5); }
    } else if (L.state === 'vehicle') L.state = 'walk';
    if (v.K.after) v.K.after(v, o, s); else if (!o || !o.crash) { const steep = abs(v.pitch) > .2 || v.stairs; if (o && o.jump) { fallTwo(v, rnd() < .5 ? 1 : -1, .25, sin(v.yaw) * s, -cos(v.yaw) * s); v.lean = sign(v.om) * .05; } else if (steep || v.air > 0) fallTwo(v, 1, .9, 0, 0); else { v.ground(); v.stand(); if (was === 'out') snd('bike_stand', v, .9); } }
    if (v.stolen && v.home && !(o && o.crash) && hypot(v.x - v.home.x, v.z - v.home.z) < 4) { v.stolen = false; if (G.t - (v.takenT || 0) > 20) once('back', '停回原位了，就當作是借的。', 5); } BY.emit('vehicle_exit', v); return true;
  };

  /* ---- the ride itself: keys -> controls ---- */
  const CT = { pedal: 0, vmax: 5, acc: 2.5, brake: 0, skid: false, steer: 0, hop: false, drag: 0 }; let tired = 0;
  const axis = a => I.down(a) ? 1 : 0;
  const drive = function (v, dt) {
    const free = G.state === 'play' && !L.locked && R.m === 'on', K = v.K, pad = I.pad && I.usingPad ? I.pad : null, c = CT; c.steer = free ? clamp(pad ? I.axis.x * 1.2 : axis('right') - axis('left'), -1, 1) : 0; let go = free ? axis('fwd') : 0, br = free ? axis('back') : R.m === 'on' && !free ? .7 : 0; if (pad && free) { const b = pad.buttons; go = max(go, sat(I.axis.y * 1.2), b[7] ? b[7].value : 0); br = max(br, sat(-I.axis.y * 1.2), b[6] ? b[6].value : 0); }
    if (R.m === 'out' || R.quit) { br = v.speed > .02 ? 1 : 0; go = 0; } c.brake = br; c.skid = free && I.down('jump'); c.hop = free && I.pressed('crouch') && K.hop !== false; tired = max(0, tired - dt); const sprint = free && I.down('sprint') && go > .2 && !tired && L.sta > .01;
    if (K.throttle) { c.pedal = go; c.vmax = K.vmax; c.acc = K.acc; v.throttle = go; L.sprinting = false; L.sta = min(1, L.sta + dt / 6); }
    else { c.pedal = br > .1 ? 0 : go; c.vmax = tired ? K.vmax * .78 : sprint ? K.sprint : K.vmax; c.acc = K.acc * (sprint ? 1.2 : 1); L.sprinting = sprint; if (sprint) { L.sta -= dt / (11 * (G.flags.fit ? 1.35 : 1)); if (L.sta <= 0) { L.sta = 0; tired = 2.2; BY.emit('exhausted'); } } else L.sta = min(1, L.sta + dt / (go > .1 ? 12 : 7)); }
    return c;
  };
  const tick = function (v, dt) {
    dt60 = dt; const b = L.body, D = v.D; R.t += dt; v.life += dt; if (R.m === 'in') { const k = R.t / R.len; if (v.K.parked) { const u = R.lift ? smooth(0, R.lift, R.t) : 1; v.lean = R.lift && u < 1 ? lerp(R.lean0, -v.K.standLean(v), u) : lerp(R.lift ? -v.K.standLean(v) : R.lean0, -.07, smooth(R.lift, R.len, R.t)); } if (k >= 1) { R.m = 'on'; if (v.kind === 'bike') once('bike', '{key:fwd} 踩踏板，{key:back} 煞車，{key:left}{key:right} 轉彎。按住 {key:sprint} 站起來衝，{key:jump} 鎖後輪甩尾，{key:horn} 按鈴。{key:vehicle} 下車。', 9); if (v.kind === 'escooter') once('escooter', '{key:fwd} 油門，{key:back} 煞車，{key:jump} 鎖後輪甩尾，{key:horn} 喇叭，{key:flash} 大燈。電動的，跑起來沒什麼聲音。', 8); } }
    const c = drive(v, dt); if (R.m === 'on' || abs(v.speed) > .01 || abs(v.vl || 0) > .01) { const n = Math.ceil(dt / .021); for (let i = 0; i < n && v.rider === 'player'; i++) { v.K.step(v, dt / n, c); c.hop = false; } } if (v.rider !== 'player') return;
    if (R.m === 'on' && I.pressed('horn') && G.state === 'play' && !L.locked && R.bell <= 0) { R.bell = v.kind === 'van' ? .46 : .16; v.K.bell(v); noise(v.x, v.y, v.z, v.kind === 'bike' ? 7 : v.kind === 'van' ? 22 : 12, 'player', 'bell'); BY.emit('vehicle_bell', v); } R.bell -= dt; if (R.m === 'on' && I.pressed('flash') && G.state === 'play' && !L.locked && !v.K.noLamp) { v.lights = !v.lit; BY.audio && BY.audio.play('switch_on', { vol: .5 }); }
    /* the person: where others see him */
    const s = v.speed, z = D.seat ? D.seat[2] : 0; b.x = v.x + sin(v.yaw) * z; b.z = v.z - cos(v.yaw) * z; b.y = v.y; b.vy = 0; b.onGround = true; b.surf = v.surf; L.speed = abs(s); L.vx = sin(v.yaw) * s; L.vz = -cos(v.yaw) * s; L.noise = clamp(.12 + abs(s) * .09 + v.jolt * .5, 0, 1); G.stat('ride_m', abs(s) * dt); L.crouched = false;
    if (v.K.effects) v.K.effects(v, dt, c); v.collide(); v.pose(); view(v, dt); lamp(v, dt); limbs(v, dt); running(v, dt);
    if (R.quit && R.m === 'on' && max(abs(v.speed), abs(v.vl || 0)) < .35) { R.quit = false; dismount(v, {}); } else if (R.m === 'out' && R.t >= R.len) leave(v, { done: true });
  };

  /* ================================================================ camera, arms and legs ================================================================ */
  const U = { p: { x: 0, y: 0, z: 0 } }; let T3 = null; const v3 = () => { const T = window.THREE; T3 = { a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3(), e: new T.Vector3(), f: new T.Vector3(), g: new T.Vector3(), h: new T.Vector3(), sh: [new T.Vector3(), new T.Vector3()] }; return T3; };
  /* point of the machine for the camera: less lean and less pitch than the machine itself */
  const camPoint = function (v, lx, h, z, lean, pitch, o) { const cy = cos(v.yaw), sy = sin(v.yaw), cp = cos(pitch), sp = sin(pitch), cl = cos(lean), sl = sin(lean), f = z * cp - h * cl * sp, u = z * sp + h * cl * cp, r = h * sl + lx * cl; o.x = v.x + sy * f + cy * r; o.y = v.y + u; o.z = v.z - cy * f + sy * r; return o; };
  /* looking round (order 30, before the camera reads yaw and pitch): the view turns with the machine and comes back to the front by itself */
  const view = function (v, dt) {
    const K = v.K, s = abs(v.speed), on = R.m === 'on', mx = abs(I.look.x) + abs(I.look.y); if (R.v !== v) { R.yaw0 = v.yaw; R.v = v; } const dy = wrap(v.yaw - R.yaw0); R.yaw0 = v.yaw; R.still = mx > .0006 ? 0 : R.still + dt;
    if (R.m === 'in' && R.keys) { const q = along(R.keys, R.t); L.yaw = wrap(q.yaw); L.pitch = q.pitch; }
    else if (R.m === 'in') { const F = R.from, k = smooth(0, .85, R.t / R.len); L.yaw = wrap(F.yaw + wrap(v.yaw - F.yaw) * k); L.pitch = F.pitch * (1 - k); }
    else {
      L.yaw = wrap(L.yaw + dy); let rel = wrap(L.yaw - v.yaw); const lim = (K.look || 150) * RAD; if (abs(rel) > lim) { rel = sign(rel) * lim; L.yaw = wrap(v.yaw + rel); }
      const home = v.speed < -.3 || !on ? 0 : sat((R.still - .9) / .8) * sat((s - .8) / 1.6); if (home > 0) { L.yaw = wrap(v.yaw + rel * Math.exp(-3.2 * home * dt)); L.pitch *= Math.exp(-2.6 * home * dt); }
    }
    R.back = damp(R.back, on && I.down('look_back') && G.state === 'play' ? 1 : 0, 13, dt); R.ph += dt * (v.pedalling ? max(s, .8) / v.R / (v.D.gear || 2.4) : 0); R.bob = damp(R.bob, v.pedalling && !K.throttle ? (L.sprinting ? 1 : .42) : 0, 5, dt);
  };
  const camera = function (dt) {
    const v = V.current, o = EYE; if (!v) { o.x = BY.cam.pos.x; o.y = BY.cam.pos.y; o.z = BY.cam.pos.z; o.roll = o.pitch = o.yaw = 0; return o; } const K = v.K, s = abs(v.speed), hb = G.settings.headbob === undefined ? 1 : G.settings.headbob;
    /* head on a spring: kerbs, stairs, landings */
    const tilt = clamp(v.pitch, -.7, .7); R.pi = damp(R.pi || 0, tilt, 8, dt); const lean = v.lean * (K.camLean || .42), E = K.eye(v), bx = sin(R.ph) * .022 * R.bob * hb, by = -abs(cos(R.ph)) * .03 * R.bob * hb; camPoint(v, E[0] + bx + R.back * .1, E[1] + by, E[2] - R.back * .03, v.lean * (K.camSide || .84), R.pi * .75, U.p);
    if (R.ey === null) { R.ey = U.p.y; R.hv = 0; } const n = max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { R.hv += ((U.p.y - R.ey) * (K.spring || 210) - R.hv * (K.damping || 19)) * h; R.ey += R.hv * h; } R.ey = clamp(R.ey, U.p.y - .13, U.p.y + .16);
    if (v.jolt > .01) { BY.cam.shake(min(.75, v.jolt), .22); v.jolt = 0; } const look = R.back * 2.75; o.x = U.p.x; o.y = R.ey; o.z = U.p.z; o.roll = lean * (1 - R.back * 1.6) + bx * 1.1; o.pitch = (K.base === undefined ? -.12 : K.base) * (1 - R.back * .7) + R.pi * .55 * (1 - R.back * 1.6) + (R.ey - U.p.y) * .35; o.yaw = look - v.slip * .25;
    if (R.m === 'in') { const k = smooth(0, 1, R.t / R.len), F = R.from; o.x = lerp(F.x, o.x, k); o.y = lerp(F.y, o.y, k) + sin(k * PI) * (R.lift ? -.22 : .06); o.z = lerp(F.z, o.z, k); o.roll *= k; o.pitch = o.pitch * k - sin(k * PI) * .2; }
    else if (R.m === 'out') { const k = smooth(0, 1, R.t / R.len), p = R.spot; o.x = lerp(o.x, p.x, k); o.y = lerp(o.y, p.y + 1.63, k) + sin(k * PI) * .05; o.z = lerp(o.z, p.z, k); o.roll *= 1 - k; o.pitch *= 1 - k; }
    const want = K.fov ? K.fov(v) : (L.sprinting ? 3 : 0) + 6 * sat((s - 3) / 4.5); BY.cam.fovAdd = R.fov = damp(R.fov, want, 4, dt); if (K.cam) K.cam(v, o, dt); return o;
  };
  /* arms to the grips, feet on the pedals (or on the ground) */
  const mirror = (p, s) => [p[0] * s, p[1], p[2]];
  const limbs = function (v, dt) {
    const M = BY.vehModels; if (!M || !v.rig) return; const Lb = M.limbs, K = v.K; if (K.limbs === false) return; const t = T3 || v3(); if (K.hands) { K.hands(v, dt, t); return; } const k = R.m === 'in' ? R.t / R.len : R.m === 'out' ? 1 - R.t / R.len : 1; Lb.show(k > .55, k > .5); if (k <= .5) return;
    const D = v.D, r = v.rig, g = D.grip, e = EYE, cy = cos(v.yaw), sy = sin(v.yaw), reach = smooth(.55, 1, k), tq = R.bob;
    /* shoulders: under the head, leaning with the machine */
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, bar = i ? D.barR : D.barL; t.a.set(bar[0] + g.off[0] * s, bar[1] + g.off[1], bar[2] + g.off[2]).applyMatrix4(r.F); t.b.set(g.u[0] * s, g.u[1], g.u[2]).transformDirection(r.F); t.c.set(g.n[0] * s, g.n[1], g.n[2]).transformDirection(r.F);
      const E = K.eye(v), sb = sin(R.ph + (i ? PI : 0)) * .012 * tq; camPoint(v, -s * .205, E[1] - .255 + sb, E[2] + .055, v.lean * .9, R.pi * .8, t.d); if (reach < 1) { t.a.lerp(t.e.set(e.x + sy * .3 - cy * s * .22, e.y - .5, e.z - cy * .3 - sy * s * .22), 1 - reach); } r.dirW([s * .75, -.75, -.15], t.f); Lb.arm(i, t.d, t.a, t.b, t.c, t.f);
    }
    if (!D.bb && !D.feetL) return; const fg = v.foot; for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1; r.world([s * .092, D.seat[1] - .03, D.seat[2] + .07], t.a); if (D.bb) { const p = M.pedalAt(D, v.crank, s, tmp), a = sin(v.crank) * s; r.world([s * .125, p[1] + .016, p[2] + .012], t.b); r.dirW([0, .10 - a * .14, 1], t.c); r.dirW([0, 1, -.12 + a * .14], t.d); } else { const p = i ? D.feetR : D.feetL; r.world([p[0], p[1], p[2] + .02], t.b); r.dirW([s * .12, .02, 1], t.c); r.dirW([0, 1, 0], t.d); }
      if (i === 0 && fg > .01) { /* standing: the left foot is on the ground */ const q = smooth(0, 1, fg), gx = v.x - cy * .27 + sy * .0, gz = v.z - sy * .27 - cy * .0; t.b.lerp(t.e.set(gx + sy * -.06, v.y + .004, gz + cy * .06), q); t.b.y += sin(q * PI) * .1; t.c.lerp(t.e.set(sy, 0, -cy), q); t.d.lerp(t.e.set(0, 1, 0), q); }
      r.dirW([s * .22, .35, 1], t.f); Lb.leg(i, t.a, t.b, t.c, t.d, t.f);
    }
  }; const tmp = [0, 0, 0];

  /* ================================================================ lamp and running sounds ================================================================ */
  let spot = null, torch = null; const lampOff = v => { if (v) { v.lit = false; glow(v, 0); } if (spot) { spot.on = false; } if (torch) { Object.assign(BY.gfx.flashlight, torch); torch = null; } };
  /* is it dark where the machine is? (asked now and then) */
  const darkAt = v => { if ((v.darkT -= dt60) > 0) return v.dark; v.darkT = .35 + rnd() * .2; const f = BY.gfx.lightAt; if (f) { const l = f(v.x, v.y + .9, v.z); v.dark = l < (v.dark ? .10 : .065); } else v.dark = G.night > .35; return v.dark; };
  /* lit lamp glasses. k = brightness of the front lamp */
  const glow = (v, k) => { const r = v.rig; if (!r || r.mode !== 'ride') return; r.flag('glow', k > .12); r.flag('tail', !!v.lit && !v.K.dynamo); r.flag('stop', v.braking > .1 && !!v.rider && !v.K.dynamo); };
  const lamp = function (v, dt) {
    const K = v.K, want = v.lights === null ? darkAt(v) : v.lights, lp = v.D.lamp, k = !want ? 0 : K.dynamo ? sat(abs(v.speed) / 1.6) : 1; v.lit = want; glow(v, k); if (K.lampFx) K.lampFx(v, k, dt); if (k < .03) { if (spot) spot.on = false; if (torch) { Object.assign(BY.gfx.flashlight, torch); torch = null; } return; }
    const q = K.beam || [2.2, 26, .10], t = T3 || v3(), p = lp || [0, .8, .55], F = v.rig ? v.rig.F : null; if (F && !K.bodyLamp) { t.a.set(p[0], p[1], p[2]).applyMatrix4(F); t.b.set(0, -q[2], 1).transformDirection(F); } else if (v.rig) { v.rig.world(p, t.a); v.rig.dirW([0, -q[2], 1], t.b); } else return; const fl = K.dynamo ? 1 - .12 * sat(1 - abs(v.speed) / 3) * (.5 + .5 * sin(v.rollF * 6)) : 1;
    if (BY.gfx.spot) { if (!spot) spot = BY.gfx.spot(); spot.on = true; spot.pos[0] = t.a.x; spot.pos[1] = t.a.y; spot.pos[2] = t.a.z; spot.dir[0] = t.b.x; spot.dir[1] = t.b.y; spot.dir[2] = t.b.z; spot.angle = q[1]; spot.intensity = q[0] * k * fl; } else { const f = BY.gfx.flashlight; if (!torch) torch = { on: f.on, intensity: f.intensity, angle: f.angle }; f.on = true; f.intensity = .8 * k * fl; f.angle = q[1]; }
  };
  /* sliding tyres ; everything else that runs is made by the audio engine */
  const running = function (v) { const s = abs(v.speed); if (v.air <= 0 && v.squeal > .15 && s > .5) hold(v, 0, 'tyre_squeal', v.squeal * .8, 1.1 + s * .03); };
  /* ================================================================ which machine is meant ================================================================ */
  const reachOf = v => v.K.reach || 1.25;
  /* nearest point of the machine to x,z */
  const near = { x: 0, z: 0, d: 0 }; const nearPoint = (v, x, z) => { const fx = sin(v.yaw), fz = -cos(v.yaw), dx = x - v.x, dz = z - v.z, w = v.K.halfW || .1, l = v.K.halfL || .7, f = clamp(dx * fx + dz * fz, -l, l), r = clamp(dx * -fz + dz * fx, -w, w), o = v.state === 'lie' ? sign(v.lean) * .4 : 0; near.x = v.x + fx * f - fz * (r + o); near.z = v.z + fz * f + fx * (r + o); near.d = hypot(x - near.x, z - near.z); return near; };
  const usable = v => !v.removed && !v.rider && v.state !== 'ride';
  const nameOf = v => v.owner && v.owner !== 'player' && v.owner.name ? v.owner.name : '';
  const labelOf = v => { if (v.kind === 'van') return '開' + v.label; const up = v.state === 'lie' ? '扶起來騎' : '騎'; if (v.owner === 'player') return up + (v.kind === 'bike' ? '我的腳踏車' : '我的' + v.K.label); return v.owner ? (up === '騎' ? '騎走' : up) + (nameOf(v) ? nameOf(v) + '的' : '別人的') + v.label : up + v.label; }; V.labelOf = labelOf;
  if (BY.rt && BY.rt.addFocus) BY.rt.addFocus((eye, dir) => {
    if (V.current || L.state !== 'walk') return null; let b = null, bs = 1e9; const dl = hypot(dir.x, dir.z) || 1; for (const v of V.list) {
      if (!usable(v) || abs(v.x - eye.x) > 5 || abs(v.z - eye.z) > 5 || abs(v.y + 1.63 - eye.y) > 1.2) continue; const n = nearPoint(v, eye.x, eye.z), y = v.y + (v.state === 'lie' ? .2 : v.kind === 'van' ? 1 : .75); if (n.d > reachOf(v) + .25) continue; /* the point under the view line: along the machine */ const px = lerp(n.x, v.x, .35), pz = lerp(n.z, v.z, .35), dx = px - eye.x, dz = pz - eye.z, h = hypot(dx, dz) || 1, c = (dx * dir.x + dz * dir.z) / (h * dl), va = Math.atan2(y - eye.y, h) - Math.asin(clamp(dir.y, -1, 1)); if (c < (n.d < .5 ? .5 : .8) || abs(va) > .85) continue;
      const s = n.d * .5 + (1 - c) * 4 + abs(va) * .35 + .1; if (s >= bs || !P.los(eye.x, eye.y, eye.z, px, y, pz, v.coll)) continue; bs = s; b = v;
    } if (!b) return null; const w = b.can ? b.can(b) : true; if (w === false) return null; return { score: bs, vehicle: b, label: labelOf(b), hold: b.state === 'lie' ? .35 : 0, why: typeof w === 'string' ? w : null, use: () => mount(b, {}) };
  });
  const toMount = function () { let b = null, bs = 1e9; const e = L.body; for (const v of V.list) { if (!usable(v) || abs(v.y - e.y) > 1) continue; const n = nearPoint(v, e.x, e.z); if (n.d > reachOf(v) + .6) continue; const a = abs(wrap(Math.atan2(n.x - e.x, -(n.z - e.z)) - L.yaw)), s = n.d + a * .55 + (v.owner && v.owner !== 'player' ? .25 : 0); if (s < bs && P.los(e.x, e.y + 1, e.z, lerp(n.x, v.x, .3), v.y + .7, lerp(n.z, v.z, .3), v.coll)) { bs = s; b = v; } } return b; };

  /* ================================================================ routes ================================================================
     A smoothed line on the ground: a point every half metre with direction, free width on both sides and a speed limit for the curves. s = metres along the line */
  const RH = .5, ROUTES = {}, NR = { s: 0, d: 0, side: 0 };
  const clearAt = (x, y, z) => { const N = BY.nav; if (N && N.ready) return N.clear(x, y, z); return P.groundAt(x, z, y + .4, .05) && P.free(x, y, z, .45, 1.5) ? .7 : -1; };
  const resample = (l, closed, h) => { const q = closed ? l.concat([l[0]]) : l, c = [0]; for (let i = 1; i < q.length; i++) c.push(c[i - 1] + hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z)); const len = c[c.length - 1], n = max(closed ? 6 : 2, Math.round(len / h)), out = []; let i = 0; for (let k = 0; k < (closed ? n : n + 1); k++) { const s = len * k / n; while (i < c.length - 2 && c[i + 1] < s) i++; const t = sat((s - c[i]) / (c[i + 1] - c[i] || 1)), a = q[i], b = q[i + 1]; out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }); } return out; };
  class Route {
    constructor(l, closed, name) {
      this.name = name || ''; this.closed = !!closed; l = resample(l, this.closed, RH); const m = l.length, first = this.closed ? 0 : 1, last = this.closed ? m : m - 1;
      /* round the corners, keep away from walls */
      for (let it = 0; it < 28; it++) for (let i = first; i < last; i++) {
        const p = l[i], a = l[(i + m - 1) % m], b = l[(i + 1) % m]; let x = lerp(p.x, (a.x + b.x) / 2, .5), z = lerp(p.z, (a.z + b.z) / 2, .5); const c = clearAt(p.x, p.y, p.z);
        if (c < .95) { const tx = b.x - a.x, tz = b.z - a.z, t = hypot(tx, tz) || 1, nx = -tz / t, nz = tx / t, r = clearAt(p.x + nx * .3, p.y, p.z + nz * .3), q = clearAt(p.x - nx * .3, p.y, p.z - nz * .3); if (r > c + .05 && r >= q) { x += nx * .11; z += nz * .11; } else if (q > c + .05) { x -= nx * .11; z -= nz * .11; } }
        if (clearAt(x, p.y, z) < min(.6, c)) continue; p.x = x; p.z = z;
      }
      l = resample(l, this.closed, RH); const n = this.n = l.length, F = () => new Float32Array(n); this.X = F(); this.Y = F(); this.Z = F(); this.DX = F(); this.DZ = F(); this.V = F(); this.K = F(); this.wl = F(); this.wr = F(); let len = 0;
      for (let i = 0; i < n; i++) { const p = l[i], g = P.groundAt(p.x, p.z, p.y + .5, .08); this.X[i] = p.x; this.Z[i] = p.z; this.Y[i] = g && g.y > p.y - 1.2 ? g.y : p.y; const q = l[(i + 1) % n]; if (this.closed || i < n - 1) len += hypot(q.x - p.x, q.z - p.z); } this.len = len; this.h = len / (this.closed ? n : n - 1);
      const id = i => this.closed ? (i + n) % n : clamp(i, 0, n - 1); for (let i = 0; i < n; i++) { const a = id(i - 1), b = id(i + 1), dx = this.X[b] - this.X[a], dz = this.Z[b] - this.Z[a], q = hypot(dx, dz) || 1; this.DX[i] = dx / q; this.DZ[i] = dz / q; }
      for (let i = 0; i < n; i++) { const a = id(i - 2), b = id(i + 2), t = wrap(Math.atan2(this.DX[b], -this.DZ[b]) - Math.atan2(this.DX[a], -this.DZ[a])), k = t / (this.h * 4); this.K[i] = k; this.V[i] = min(9.5, Math.sqrt(3.7 / max(.02, abs(k)))); for (const s of [1, -1]) { let w = 0; while (w < 1.8 && clearAt(this.X[i] - this.DZ[i] * s * (w + .3), this.Y[i], this.Z[i] + this.DX[i] * s * (w + .3)) > .4) w += .3; (s > 0 ? this.wr : this.wl)[i] = w; } }
      for (let q = 0; q < (this.closed ? 2 : 1); q++) for (let i = n - 1; i >= 0; i--) { if (!this.closed && i === n - 1) continue; const j = id(i + 1); this.V[i] = min(this.V[i], Math.sqrt(this.V[j] * this.V[j] + 2 * 3 * this.h)); }
    }
    mod(s) { return this.closed ? ((s % this.len) + this.len) % this.len : clamp(s, 0, this.len); }
    /* point at s -> {x,y,z, dx,dz (direction), v (speed limit), k (curvature), wl, wr (free width left, right), yaw} */
    at(s, o) { o = o || {}; const n = this.n, f = this.mod(s) / this.h; let i = Math.floor(f), t = f - i; if (i >= n) { i = n - 1; t = 0; } const j = this.closed ? (i + 1) % n : min(n - 1, i + 1); o.x = lerp(this.X[i], this.X[j], t); o.y = lerp(this.Y[i], this.Y[j], t); o.z = lerp(this.Z[i], this.Z[j], t); o.dx = lerp(this.DX[i], this.DX[j], t); o.dz = lerp(this.DZ[i], this.DZ[j], t); o.v = min(this.V[i], this.V[j]); o.k = lerp(this.K[i], this.K[j], t); o.wl = min(this.wl[i], this.wl[j]); o.wr = min(this.wr[i], this.wr[j]); o.yaw = Math.atan2(o.dx, -o.dz); return o; }
    /* nearest place on the line (shared object {s, d, side}). s0, win: look only +-win metres around s0 */
    near(x, z, s0, win) {
      const n = this.n; let i0 = 0, m = n, b = -1, bd = 1e18; if (s0 !== undefined && s0 !== null) { const w = Math.ceil((win || 8) / this.h); i0 = Math.round(s0 / this.h) - w; m = min(n, w * 2 + 1); }
      for (let k = 0; k < m; k++) { let i = i0 + k; if (this.closed) i = ((i % n) + n) % n; else if (i < 0 || i >= n) continue; const dx = x - this.X[i], dz = z - this.Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } } if (b < 0) b = clamp(i0, 0, n - 1);
      const dx = x - this.X[b], dz = z - this.Z[b]; NR.s = this.mod(b * this.h + clamp(dx * this.DX[b] + dz * this.DZ[b], -this.h, this.h)); NR.d = Math.sqrt(bd); NR.side = -dx * this.DZ[b] + dz * this.DX[b]; return NR;
    }
    /* way along the line from a to b, the shorter way round */
    diff(a, b) { let d = b - a; if (this.closed) { d = ((d % this.len) + this.len) % this.len; if (d > this.len / 2) d -= this.len; } return d; }
  }
  const P3 = q => typeof q === 'string' ? BY.rt.mark(q) : Array.isArray(q) ? { x: q[0], y: q.length > 2 ? q[1] : 0, z: q[q.length - 1] } : q && q.body ? q.body : q;
  /* the ring round the building: found on a grid of the open air (time-sliced, or at once when somebody asks for it) */
  const ringJob = function* () {
    const st = .5, x0 = -26, z0 = -22, nx = 116, nz = 150, N = BY.nav, C = new Float32Array(nx * nz).fill(-1), Y = new Float32Array(nx * nz); let k = 0, some = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if ((++k & 127) === 0) yield; const x = x0 + i * st, z = z0 + j * st; if (abs(x) < 12.25 && z > -7.75 && z < 32.45) continue; const g = P.groundAt(x, z, 1, .05); if (!g || abs(g.y) > .7) continue; const y = g.y, grass = g.surf === 'grass' || g.surf === 'soil', c = clearAt(x, y, z); if (c < .5) continue;
      if (N && N.ready && N.doorOf && N.doorOf(N.at(x, y, z))) continue; const sky = P.headroom(x, z, y + .3, .1, 2) > 1e6; C[j * nx + i] = 1 + 2.4 * max(0, 1.2 - c) + (sky ? 0 : 2.6) + (grass ? .7 : 0); Y[j * nx + i] = y; some++;
    }
    if (some < 200) return null;
    const best = f => { let b = -1, bs = 1e9; for (let c = 0; c < C.length; c++) if (C[c] > 0) { const s = f(x0 + (c % nx) * st, z0 + Math.floor(c / nx) * st); if (s !== null && s + C[c] < bs) { bs = s + C[c]; b = c; } } return b; };
    const W4 = [best((x, z) => abs(x) < 4 && z < -7.7 ? abs(z + 9.6) * .4 : null), best((x, z) => x > 12.2 && abs(z - 11) < 4 ? abs(x - 13.1) * .3 : null), best((x, z) => abs(x + 5) < 4 && z > 34.8 ? abs(z - 38.5) * .3 : null), best((x, z) => x < -12.2 && abs(z - 11) < 4 ? abs(x + 13.4) * .3 : null)]; if (W4.some(c => c < 0)) return null; yield;
    const leg = function* (a, b) { /* cheapest way from cell a to b */
      const D = new Float32Array(C.length).fill(1e9), F = new Int32Array(C.length).fill(-1), H = [[0, a]]; D[a] = 0; let q = 0; const push = e => { let i = H.length; H.push(e); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
      while (H.length) { if ((++q & 255) === 0) yield; const [d, c] = pop(); if (c === b) break; if (d > D[c] + 1e-6) continue; const i = c % nx, j = (c - i) / nx; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) { if (!u && !w) continue; const i1 = i + u, j1 = j + w; if (i1 < 0 || j1 < 0 || i1 >= nx || j1 >= nz) continue; const e = j1 * nx + i1; if (C[e] < 0 || abs(Y[e] - Y[c]) > .22 || (u && w && (C[j * nx + i1] < 0 || C[j1 * nx + i] < 0))) continue; const v = d + (u && w ? .707 : .5) * (C[c] + C[e]) / 2; if (v < D[e]) { D[e] = v; F[e] = c; push([v, e]); } } }
      if (F[b] < 0) return null; const l = []; for (let c = b; c >= 0; c = F[c]) l.push({ x: x0 + (c % nx) * st, y: Y[c], z: z0 + Math.floor(c / nx) * st }); return l.reverse();
    };
    let l = []; for (let i = 0; i < 4; i++) { const p = yield* leg(W4[i], W4[(i + 1) % 4]); if (!p) return null; l = l.concat(p.slice(0, -1)); } yield; return new Route(l, true, 'ring');
  };
  let job = null, ringT = 0; const ringStep = ms => { /* works for ms milliseconds, null = until finished */ if (!job) job = ringJob(); const t = performance.now(); for (;;) { const r = job.next(); if (r.done) { job = null; ROUTES.ring = r.value || null; return true; } if (ms !== null && performance.now() - t > ms) return false; } };
  /* route by name ('ring', or the first part of marks name_1, name_2 …) or from a list of points, marks, [x,z]. o {closed, name, straight: no way finding between far points} */
  V.route = function (q, o) {
    if (!q || q instanceof Route) return q || null; o = o || {}; if (typeof q === 'string') {
      if (ROUTES[q]) return ROUTES[q]; if (q === 'ring') { if (G.t < ringT) return null; ringStep(null); if (!ROUTES.ring) ringT = G.t + 45; return ROUTES.ring; }
      const m = BY.rt.marksLike(new RegExp('^' + q + '_?\\d+$')).map(e => [+/(\d+)$/.exec(e[0])[1], e[1]]).sort((a, b) => a[0] - b[0]); if (m.length < 2) return null; const r = V.route(m.map(e => e[1]), Object.assign({ closed: m.length > 2, name: q }, o)); if (r) ROUTES[q] = r; return r;
    }
    const l = q.map(P3).filter(Boolean).map(p => ({ x: p.x, y: p.y || 0, z: p.z })); if (l.length < 2) return null; let closed = o.closed; if (closed === undefined) closed = l.length > 3 && hypot(l[0].x - l[l.length - 1].x, l[0].z - l[l.length - 1].z) < 3; let w = l; const N = BY.nav;
    if (!o.straight && N && N.ready) { w = []; const m = closed ? l.length : l.length - 1; for (let i = 0; i < m; i++) { const a = l[i], b = l[(i + 1) % l.length], p = hypot(a.x - b.x, a.z - b.z) > 3 ? N.path(a, b) : null; w = w.concat(p ? p.slice(0, -1).map(e => ({ x: e.x, y: e.y, z: e.z })) : [a]); } if (!closed) w.push(l[l.length - 1]); } return new Route(w, closed, o.name);
  };
  V.Route = Route;

  /* ================================================================ people on machines ================================================================ */
  const pick = a => a[Math.floor(rnd() * a.length)], RIDES = V.rides = []; let S_ = { x: 0, y: 0, z: 0 };
  const seatAt = v => { const z = (v.D.seat ? v.D.seat[2] : 0) + (v.K.rootZ || 0), s = sin(v.yaw), c = cos(v.yaw), p = Math.tan(v.pitch); S_.x = v.x + s * z; S_.y = v.y + z * p; S_.z = v.z - c * z; return S_; };
  const seatNpc = function (v, n, o) {
    o = o || {}; if (!n || n.removed || n.down || v.rider || v.removed || !v.K.parked || !v.wear_('ride')) return false; if (!n.claimed) { n.claim('ride'); v.claims = n; }
    if (v.state === 'lie' || v.state === 'fall') v.lean = -v.K.standLean(v); v.rider = n; v.state = 'ride'; v.life = 0; v.speed = v.kap = v.dk = v.slip = v.skid = v.om = v.sx = v.sz = v.vF = v.vR = v.air = v.wobA = v.slipT = v.back = 0; v.foot = 1; v.on = !!v.K.throttle; v.by = null; v.blend = o.now ? 1 : 0; v.bx = n.body.x; v.bz = n.body.z; v.by0 = n.body.y; if (n.tp && n._upT) n.tp(n.body);
    const s = seatAt(v); n.sit({ x: s.x, y: s.y, z: s.z, yaw: v.yaw }, { now: true, anim: v.kind === 'bike' ? 'ride_bike' : v.K.anim || 'ride_bike' }); if (!n._seat) { v.rider = null; v.state = 'park'; return false; } holdRider(v, 0); v.collide(); if (v.K.dynamo) snd('bike_stand', v, .6); BY.emit('vehicle_enter', v); return true;
  };
  /* once per frame: the person stays on the saddle, leans with the machine. false = he is no longer there */
  const holdRider = function (v, dt) {
    const n = v.rider, q = n._seat; if (!q || n.removed || n.gone || n.down) return false; const s = seatAt(v), b = n.body; let k = 1; if (v.blend < 1) { v.blend = min(1, v.blend + dt / .5); k = smooth(0, 1, v.blend); }
    b.x = lerp(v.bx, s.x, k); b.y = lerp(v.by0 === undefined ? s.y : v.by0, s.y, k); b.z = lerp(v.bz, s.z, k); b.vy = 0; n._y = b.y; n.yaw = v.yaw; q.x = b.x; q.y = v.y; q.z = b.z; q.yaw = v.yaw; q.fx = v.x - cos(v.yaw) * .62; q.fz = v.z - sin(v.yaw) * .62; if (n.coll) n.coll.solid = false; if (n._place) n._place();
    const h = n.human; if (h && h.root) { const r = h.root.rotation; if (r.order !== 'YXZ') r.order = 'YXZ'; r.x = -v.pitch * k; r.z = v.lean * k; if (h.ride) h.ride({ crank: v.crank, steer: v.steer, foot: v.foot, speed: v.speed }); } return true;
  };
  const unseatNpc = function (v, o) {
    const n = v.rider; o = o || {}; v.rider = null; v.pedalling = v.throttle = v.braking = 0; v.on = false; v.lit = false; glow(v, 0); if (!n || !n.npc) return true; if (n.human && n.human.root) { const r = n.human.root.rotation; r.x = r.z = 0; } if (n.coll) n.coll.solid = true; const s = v.speed;
    if (!n.removed && !n.gone) { if (!o.off) { const p = spotFor(v) || { x: v.x, y: v.y, z: v.z }; n.tp({ x: p.x, y: p.y, z: p.z, yaw: v.yaw }); } if (o.crash && !n.down) n.hit({ dmg: 6, dx: o.dx || 0, dz: o.dz || 0, force: max(5.2, o.force || 0), kind: 'fall', by: v.by === n ? null : v.by }); } if (v.claims) { const c = v.claims; v.claims = null; if (!RIDES.some(r => r.n === c && !r.done) && !c.removed) c.release(); }
    if (!o.crash) { if (o.off) { fallTwo(v, v.lean > 0 ? 1 : -1, .9, sin(v.yaw) * s * .5, -cos(v.yaw) * s * .5); } else { v.ground(); v.stand(); } } BY.emit('vehicle_exit', v); return true;
  };

  /* ---- somebody rides along a route: the same physics as the player while he can be seen, else he glides along the line ---- */
  const CN = { pedal: 0, vmax: 5, acc: 2.5, brake: 0, skid: false, steer: 0, hop: false, drag: 0 }, A1 = {}, A2 = {}, SAY = {
    way: ['借過借過～', '欸，小心後面！', '左邊過喔！'], hit: ['你撞我幹嘛啦！', '騎車看路好嗎！', '欸！很痛欸！'], fall: ['哎唷……我的車！', '嘶……膝蓋……', '沒事沒事，沒人看到。'], again: ['……繼續。', '還能騎，還能騎。', '再來！'], stolen: ['欸！那是我的車！', '同學！車還我！', '喂！停下來！'], lost: ['算了，我去跟舍監說。', '我的腳踏車……', '等我告訴秀琴阿姨。']
  };
  class Ride {
    constructor(n, v, route, o) {
      this.n = n; this.v = v; this.route = route; this.o = o; this.speed = o.speed || 4.3; this.boost = 1; this.skill = o.skill === undefined ? .6 : o.skill; this.laps = o.laps || 0; this.lap = 0; this.dist = 0; this.base = o.offset || 0; this.off = this.offT = this.base; this.mode = 'mount'; this.t = 0; this.hold = !!o.hold; this.done = false; this.falls = 0; this.tries = 0; this.lookT = rnd() * .1; this.full = true; this.slow = 99; this.stuckT = 0; this.revT = 0; this.bellT = 0; this.busy = false; this.wait = 0; this.end_ = null; this.finished = new Promise(r => { this.end_ = r; });
      const q = o.from !== undefined ? null : route.near(v.x, v.z); this.s = q ? q.s : route.mod(o.from); if (!n.claimed) { n.claim('ride'); this.claims = true; } if (o.now && v.rider !== n) seatNpc(v, n, { now: true }); if (v.rider === n) this.mode = 'ride'; RIDES.push(this);
    }
    /* gets off and stays beside the machine */
    stop() { this.end('stop'); if (this.v.rider === this.n) this.v.exit({ now: true }); return this; }
    end(why) { if (this.done) return; this.done = true; this.why = why; const i = RIDES.indexOf(this); if (i >= 0) RIDES.splice(i, 1); if (this.claims && !this.n.removed) { if (this.v.rider === this.n) this.v.claims = this.n; else this.n.release(); } if (this.o.onEnd) try { this.o.onEnd(this, why); } catch (e) { G.report('ride.onEnd', e); } this.end_(why); }
    say(k, c) { if (rnd() < (c === undefined ? 1 : c) && !this.n.gone && this.n.d < 16 && this.n.say) this.n.say(pick(SAY[k]), { quiet: true, sec: 2.2, mood: k === 'hit' || k === 'stolen' ? 'angry' : undefined }); }
    /* walks to the machine, picks it up and gets on */
    mount(dt) {
      const v = this.v, n = this.n; if (v.rider === n) { this.mode = 'ride'; return; } if (v.rider) { /* somebody took it */ if (!this.wait) this.say('stolen'); this.wait += dt; if (this.o.race ? this.wait > 90 : this.wait > 14) { this.say('lost'); this.end('stolen'); } return; } this.wait = 0; if (n.down || this.busy) return;
      const unseen = !n.seen && n.d > 12; if (unseen && this.t > 2) { this.snap(); return; } this.busy = true; const p = spotFor(v), q = p || { x: v.x, y: v.y, z: v.z }; n.goto(q, { r: .45, run: !!this.o.race || this.falls > 0 && this.skill > .5, timeout: 14, face: false }).then(ok => { this.busy = false; if (this.done || v.removed || v.rider || n.down || n.removed) return; const d = hypot(n.x - v.x, n.z - v.z); if (d < 1.5 || ++this.tries > 2) { if (seatNpc(v, n, { now: d > 2 })) { this.mode = 'ride'; this.tries = 0; if (this.falls && rnd() < .5) this.say('again'); } } });
    }
    /* back onto the line, only when nobody sees it */
    snap() { const v = this.v, p = this.route.at(this.s, A1); v.x = p.x - p.dz * this.off; v.z = p.z + p.dx * this.off; v.y = p.y; v.yaw = p.yaw; v.lean = 0; v.speed = 0; v.ground(); if (v.rider !== this.n) { if (v.rider) return; seatNpc(v, this.n, { now: true }); } this.mode = 'ride'; this.stuckT = 0; }
    /* what is in the way? a few times a second */
    scan() {
      const v = this.v, r = this.route, n = this.n, b = L.body, fx = sin(v.yaw), fz = -cos(v.yaw), sp = max(1.2, abs(v.speed)), far = 1.6 + sp * 1.25; this.full = n.d < 15 || n.seen || !BY.npc; let bd = far, bl = 0, bw = 0, bs = 0, who = null;
      const see = (x, y, z, vx, vz, w, q) => { const dx = x - v.x, dz = z - v.z, f = dx * fx + dz * fz; if (f < .2 || f > bd || abs(y - v.y) > 1) return; const c = sp - (vx * fx + vz * fz); if (c < .15) return; const t = f / c, l = -dx * fz + dz * fx + (-vx * fz + vz * fx) * min(t, 1.2); if (abs(l) > w + .36) return; bd = f; bl = l; bw = w; bs = vx * fx + vz * fz; who = q; };
      if (this.full) { if (V.current !== v && L.state !== 'vehicle') see(b.x, b.y, b.z, L.vx, L.vz, .28, L); for (const q of V.list) if (q !== v) { const lie = q.state === 'lie' || q.state === 'fall'; see(q.x, q.y, q.z, q.rider ? sin(q.yaw) * q.speed : 0, q.rider ? -cos(q.yaw) * q.speed : 0, q.kind === 'van' ? 1.3 : lie ? .75 : abs(sin(q.yaw - v.yaw)) * .7 + .3, q); } if (BY.npc) for (const q of BY.npc.all) if (q !== n && !q.gone && !(q._seat && q.claimed === 'ride')) see(q.body.x, q.body.y, q.body.z, q.vx || 0, q.vz || 0, .26, q); }
      this.slow = 99; if (who) { const p = r.at(this.s + bd, A2), now = this.off, need = bw + .42, a = now + bl - need, c = now + bl + need, okL = -a <= p.wl + .1, okR = c <= p.wr + .1; let side = 0; if (okL && okR) side = abs(a - now) < abs(c - now) ? -1 : 1; else if (okL) side = -1; else if (okR) side = 1; if (side) this.offT = side < 0 ? a : c; if (!side || bd < .8 + sp * .28 && abs(this.off - this.offT) > .35) this.slow = max(bs, bd < 1.3 ? 0 : (bd - .9) * 1.1); this.hold1 = 1; if (who === L && this.bellT <= 0 && bd < 7 && sp > 1.5) { this.bellT = 3.5; v.K.bell(v); this.say('way', .5); } } else if (this.hold1 > 0) this.hold1 -= .12; else this.offT = this.base; const p = r.at(this.s, A2); this.offT = clamp(this.offT, -p.wl, p.wr);
    }
    update(dt) {
      const v = this.v, n = this.n; this.t += dt; this.bellT -= dt; if (n.removed || v.removed) { this.end('lost'); return; }
      if (this.mode === 'ride' && v.rider !== n) { this.mode = 'down'; this.falls++; this.wait = 0; this.t = 0; if (this.o.onFall) this.o.onFall(this); }
      if (this.mode === 'down') { if (n.down) return; if (!this.wait) { this.wait = .01; this.say(v.by === 'player' ? 'hit' : 'fall', .8); } this.wait += dt; if (this.wait > (this.o.race ? .5 : 1.4)) { this.wait = 0; this.mode = 'mount'; } return; } if (this.mode === 'mount') { this.mount(dt); return; }
      if ((this.lookT -= dt) <= 0) { this.lookT = .12; this.scan(); } const r = this.route, q = r.near(v.x, v.z, this.s, 7), ds = r.diff(this.s, q.s), away = q.d; this.s = q.s; this.dist += ds; this.away = away; const lp = Math.floor(this.dist / r.len); if (r.closed && lp > this.lap) { this.lap = lp; if (this.o.onLap) this.o.onLap(this, lp); if (this.laps && lp >= this.laps) { this.stop(); return; } } else if (!r.closed && this.s > r.len - 1.2) { if (this.o.loop) { this.s = 0; if (!this.full) this.snap(); } else { this.stop(); return; } }
      this.off += clamp(this.offT - this.off, -1.5 * dt, 1.5 * dt); if (!this.full) { this.rail(dt); return; } const K = v.K, c = CN, sp = abs(v.speed), p = r.at(this.s + 1.15 + sp * .52, A1), lim = r.at(this.s + sp * .3, A2).v * (.82 + .26 * this.skill), tx = p.x - p.dz * this.off - v.x, tz = p.z + p.dx * this.off - v.z, e = wrap(Math.atan2(tx, -tz) - v.yaw), d = hypot(tx, tz); let want = this.hold ? 0 : min(this.speed * this.boost, lim, this.slow); if (abs(e) > .9) want = min(want, 1.6);
      const km = min(KMAX, ALAT / max(.01, sp * sp)); c.steer = clamp(2 * sin(e) / max(.7, d) / km, -1, 1); c.vmax = max(.6, want + .25); c.acc = K.acc * (.85 + .4 * this.skill); c.pedal = want > sp - .1 && want > .2 ? sat((want - sp) * 2 + .3) : 0; c.brake = sp > want + .45 ? sat((sp - want - .2) / 1.6) : 0; if (sp < .08) c.brake = 0; c.skid = false;
      /* stuck: back a little, then try the other side */
      if (this.revT > 0) { this.revT -= dt; c.pedal = 0; c.brake = 1; c.steer = -c.steer; } else if (want > .8 && sp < .4) { this.stuckT += dt; if (this.stuckT > 1.5) { this.stuckT = 0; this.tries++; this.revT = 1.1; if (this.tries > 2 && !n.seen) { this.tries = 0; this.s = r.mod(this.s + 1.5); this.snap(); } } } else { this.stuckT = max(0, this.stuckT - dt); if (sp > 2) this.tries = 0; } if (away > 9 && !n.seen) this.snap();
      const m = Math.ceil(dt / .034); for (let i = 0; i < m && v.rider === n; i++) K.step(v, dt / m, c); v.throttle = K.throttle ? c.pedal : 0;
    }
    /* nobody is looking: along the line without physics */
    rail(dt) { const v = this.v, r = this.route, l = r.at(this.s, A1), want = this.hold ? 0 : min(this.speed * this.boost, l.v); v.speed = damp(v.speed, want, 1.6, dt); const d = v.speed * dt; this.s = r.mod(this.s + d); this.dist += d; const p = r.at(this.s, A1); v.x = p.x - p.dz * this.off; v.z = p.z + p.dx * this.off; v.y = v.yF = v.yR = p.y; v.yaw = p.yaw; v.kap = p.k; v.pitch = 0; v.vF = v.vR = v.air = v.slip = v.skid = 0; v.lean = Math.atan(v.speed * v.speed * p.k / 9.81); v.pedalling = want > .3 ? .6 : 0; v.foot = v.speed < .3 ? 1 : 0; }
  }
  /* n rides v along a route. route: name, Route or list of points ; o {speed 4.3 m/s, laps 0 = for ever, skill 0..1, offset metres to the right of the line, now: sits at once, hold: waits until ride.hold = false, from: s, race, loop, onLap(ride,lap), onFall(ride), onEnd(ride,why)}
     -> ride {n, v, s, dist, lap, speed, boost, hold, done, finished: Promise, stop()} | null */
  V.npcRide = function (n, v, route, o) { o = o || {}; const r = V.route(route || 'ring', { closed: o.closed }); if (!n || !v || !r || v.removed || !v.K.parked) return null; for (const q of RIDES.slice()) if (q.n === n || q.v === v) q.end('replaced'); return new Ride(n, v, r, o); };

  /* ================================================================ races and time trials ================================================================
     race = BY.vehicles.race({route:'ring', laps:3, racers:[{n, v, speed, skill, name}], player:true, start: s of the line, checkpoints: number | [marks/points], r: 3.4, rubber:.6, ghost: true, key:'ring_bike', hud:true,
                              onLap(lap, sec), onCheckpoint(i), onPlace(place), onWrong(bool), onFinish(result)})
       race.grid(i) -> {x,y,z,yaw,ry} place i on the starting grid     race.line() puts everybody there (the player's machine at the end)     await race.start(3) = countdown, then go
       race.table (sorted: {who:'player'|npc, name, place, lap, dist, time}) .place .lap .time .best .laps .running .next (checkpoint)     race.result -> Promise {place, time, best, laps[], win, record}      race.stop()
     Short cuts are allowed as long as no checkpoint is missed. The best run of a key is saved and can be raced against as a machine without a rider (ghost). */
  V.best = {}; let RACE = null;
  const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }; V.timeText = fmt;
  class Race {
    constructor(o) {
      this.o = o; this.route = V.route(o.route || 'ring'); this.len = this.route.len; this.s0 = o.start || 0; this.laps = o.laps || 1; this.running = false; this.done = false; this.t = 0; this.time = 0; this.place = 1; this.lap = 0; this.lapT = []; this.best = null; this.wrong = false; this.wT = 0; this.table = []; this.key = o.key || (this.route.name || 'x') + '_' + this.laps; this.result = new Promise(r => { this.res = r; }); this.rec = []; this.recT = 0;
      this.R = (o.racers || []).map((q, i) => ({ who: q.n, name: q.name || q.n.name, n: q.n, v: q.v, speed: q.speed || 4.6 - i * .15, skill: q.skill === undefined ? .75 - i * .1 : q.skill, ride: null, dist: 0, d0: 0, done: false, time: 0, place: i + 1 })); if (o.player !== false) { this.me = { who: 'player', name: '你', dist: 0, done: false, time: 0, next: 0, s: 0, place: this.R.length + 1 }; this.R.push(this.me); }
      const c = o.checkpoints, r = o.r || 3.4; this.cps = []; const at = (s, p) => { const q = this.route.at(s); this.cps.push({ s, rel: this.rel(s), x: p ? p.x : q.x, y: q.y, z: p ? p.z : q.z, r: p && p.r || r }); }; if (Array.isArray(c)) for (const q of c) { const p = P3(q); if (p) at(this.route.near(p.x, p.z).s, p); } else { /* evenly, but none behind the house: the way through the ground-floor corridor stays a legal short cut */ const m = c || 6, q = {}; for (let i = 1; i <= m; i++) { const s = this.route.mod(this.s0 + this.len * i / (m + 1)); this.route.at(s, q); if (this.route.name === 'ring' && q.z < -.2) continue; at(s); } } this.cps.sort((a, b) => a.rel - b.rel); at(this.s0); this.cps[this.cps.length - 1].rel = this.len; this.cps[this.cps.length - 1].line = true;
    }
    rel(s) { const d = (s - this.s0) % this.len; return d < 0 ? d + this.len : d; }
    get next() { return this.me ? this.cps[this.me.next] : null; }
    grid(i) { const s = this.s0 - 1.1 - Math.floor(i / 2) * 1.95 - (i & 1) * .35, p = this.route.at(s, {}), w = min(.62, (p.wl + p.wr) / 2 + .1), o = i & 1 ? w : -w, m = (p.wr - p.wl) / 2, k = clamp(o + m * .4, -p.wl, max(p.wr, .01)); return { x: p.x - p.dz * k, y: p.y, z: p.z + p.dx * k, yaw: p.yaw, ry: BY.ryOf(p.yaw), s, off: k }; }
    line() { this.R.forEach((q, i) => { const g = this.grid(i); q.d0 = this.route.diff(this.s0, g.s); q.dist = q.d0; if (q.n) { if (q.ride) q.ride.end('restart'); if (q.v.rider) q.v.exit({ force: true, now: true }); q.v.place(g); q.ride = V.npcRide(q.n, q.v, this.route, { speed: q.speed, skill: q.skill, offset: (i % 3 - 1) * .34, now: true, hold: true, race: true, from: g.s }); if (q.ride) q.ride.off = q.ride.offT = g.off; } else { q.s = g.s; q.next = 0; q.slot = g; const v = V.current; if (v) { V.moving = true; v.x = g.x; v.y = g.y; v.z = g.z; v.yaw = g.yaw; v.speed = v.kap = v.dk = 0; v.yF = v.yR = g.y; L.yaw = g.yaw; R.v = null; R.ey = null; V.moving = false; } } }); return this; }
    async start(n) {
      if (RACE && RACE !== this) RACE.stop(); RACE = this; quietNow(); for (const q of this.R) if (q.n && !q.ride) { const near = this.route.near(q.v.x, q.v.z).s; q.d0 = this.route.diff(this.s0, near); q.ride = V.npcRide(q.n, q.v, this.route, { speed: q.speed, skill: q.skill, now: true, hold: true, race: true }); } if (this.me && this.me.slot === undefined) { const b = L.body, s = this.route.near(b.x, b.z).s; this.me.s = s; this.me.d0 = this.me.dist = this.route.diff(this.s0, s); this.me.slot = null; }
      this.counting = n > 0; for (let i = n || 0; i > 0; i--) { hud('toast', String(i), 1); if (BY.audio) BY.audio.play('beep', { vol: .7 }); await new Promise(ok => G.after(1, ok)); if (this.done) return this; } if (n) { hud('toast', '出發！', 1.2); if (BY.audio) BY.audio.play('whistle', { vol: .6 }); } this.counting = false; this.running = true; for (const q of this.R) if (q.ride) { q.ride.hold = false; q.ride.s0 = q.ride.dist; } if (this.o.ghost) this.ghostOn(); if (this.o.hud !== false) { hud('timer', 0, { up: true, label: '時間' }); this.show(); } return this;
    }
    show() { if (this.o.hud === false || !this.me) return; const n = this.next; if (n) { hud('marker', 'race_cp', { x: n.x, y: n.y, z: n.z, r: min(1.7, n.r * .5), color: n.line ? 'white' : 'yellow' }); hud('blip', 'race_cp', { x: n.x, y: n.y, z: n.z, color: 'yellow', label: n.line ? '起終點' : '檢查點', icon: n.line ? 'flag' : undefined }); } hud('counter', 'race_lap', min(this.lap + 1, this.laps) + ' / ' + this.laps, { label: '圈數' }); if (this.R.length > 1) hud('counter', 'race_pos', this.place + ' / ' + this.R.length, { label: '名次' }); }
    ghostOn() { const g = V.best[this.key] && V.best[this.key].g, M = X(); if (!g || g.length < 12 || !M) return; const d = ['lime', 'pinktape', 'blue', 'red', 'fold', 'share'].find(k => M.left('bike', k, 'ride') > 0); this.gh = d ? M.take('bike', d, 'ride') : null; if (this.gh) { this.g = g; this.gv = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, lean: 0, steer: 0, rollF: 0, rollR: 0, crank: 0 }; once('ghost', '沒有人騎的那台，是你自己的最佳紀錄。', 5); } }
    tick(dt) {
      if (this.done) return; this.t += dt; if (!this.running) return; this.time += dt; const r = this.route;
      for (const q of this.R) if (q.n && !q.done) { if (q.ride) { q.dist = q.d0 + q.ride.dist - (q.ride.s0 || 0); if (q.ride.done && q.ride.why !== 'replaced') { q.out = true; } } const me = this.me; if (q.ride && me) { const d = q.dist - me.dist; q.ride.boost = damp(q.ride.boost, 1 + clamp(-d / 45, -.13, .17) * (this.o.rubber === undefined ? .7 : this.o.rubber), 1.2, dt); } if (q.dist >= this.laps * this.len) { q.done = true; q.time = this.time; q.fin = ++this.fin_ || (this.fin_ = 1); if (q.ride) { q.ride.speed = 2.2; q.ride.boost = 1; const rd = q.ride; G.after(5 + rnd() * 2, () => { if (!rd.done) rd.stop(); }); } } }
      const m = this.me; if (m && !m.done) this.mine(m, dt); /* order */ this.R.sort((a, b) => (a.done && b.done ? a.fin - b.fin : a.done ? -1 : b.done ? 1 : b.dist - a.dist)); this.R.forEach((q, i) => { q.place = i + 1; q.lap = clamp(Math.floor(q.dist / this.len), 0, this.laps); }); this.table = this.R; if (m && m.place !== this.place && !m.done) { const was = this.place; this.place = m.place; if (this.o.onPlace) this.o.onPlace(this.place, was); this.show(); }
      if (this.gh) this.ghost(dt); else if (!m && this.R.every(q => q.done || q.out)) this.finish();
    }
    mine(m, dt) {
      const r = this.route, v = V.current, b = v || L.body, q = r.near(b.x, b.z, m.s, 10), d = r.diff(m.s, q.s), c = this.cps[m.next], lim = this.lap * this.len + c.rel; if (q.d < 5.5) { m.s = q.s; m.dist = min(m.dist + d, lim - .2); m.offT = 0; } else if ((m.offT = (m.offT || 0) + dt) > .7) { /* came back to the line somewhere else (short cut) */ m.offT = .4; const e = r.near(b.x, b.z), k = this.rel(e.s); if (e.d < 2.5 && k < c.rel + .1) { m.s = e.s; m.dist = min(this.lap * this.len + k, lim - .2); m.offT = 0; } }
      const vx = v ? sin(v.yaw) * v.speed : L.vx, vz = v ? -cos(v.yaw) * v.speed : L.vz, i = min(r.n - 1, Math.floor(m.s / r.h)), w = q.d < 5 && vx * r.DX[i] + vz * r.DZ[i] < -1.2; this.wT = w ? this.wT + dt : max(0, this.wT - dt * 3); const wr = this.wrong ? this.wT > .1 : this.wT > 1.3; if (wr !== this.wrong) { this.wrong = wr; if (wr) hud('toast', '方向反了！', 1.6); if (this.o.onWrong) this.o.onWrong(wr); }
      if ((this.recT -= dt) <= 0 && v) { this.recT += .2; if (this.rec.length < 9000) this.rec.push(Math.round(v.x * 50), Math.round(v.y * 50), Math.round(v.z * 50), Math.round(v.yaw * 100), Math.round(v.lean * 100)); }
      if (abs(b.y - c.y) < 2 && hypot(b.x - c.x, b.z - c.z) < c.r) { m.s = c.s; m.dist = lim; m.next++; if (BY.audio) BY.audio.play('beep', { vol: .5, rate: c.line ? 1.5 : 1.15 }); if (c.line) { m.next = 0; this.lap++; const t = this.time - (this.lapS || 0); this.lapS = this.time; this.lapT.push(t); if (this.best === null || t < this.best) this.best = t; if (this.o.onLap) this.o.onLap(this.lap, t); BY.emit('race_lap', this, this.lap, t); if (this.lap >= this.laps) { m.done = true; m.time = this.time; m.fin = ++this.fin_ || (this.fin_ = 1); this.finish(); return; } if (this.lap === this.laps - 1 && this.laps > 1) hud('toast', '最後一圈！', 1.8); } else if (this.o.onCheckpoint) this.o.onCheckpoint(m.next - 1); this.show(); }
    }
    ghost() { const g = this.g, f = this.time / .2, i = Math.floor(f), t = f - i, a = i * 5, b = a + 5, o = this.gv; if (b + 4 >= g.length) { this.gh.show(false); return; } const x = lerp(g[a], g[b], t) / 50, z = lerp(g[a + 2], g[b + 2], t) / 50; o.rollF = o.rollR += hypot(x - o.x, z - o.z) / .335 % 6; o.crank = o.rollF / 2.4; o.x = x; o.y = lerp(g[a + 1], g[b + 1], t) / 50; o.z = z; o.yaw = g[a + 3] / 100 + wrap((g[b + 3] - g[a + 3]) / 100) * t; o.lean = lerp(g[a + 4], g[b + 4], t) / 100; this.gh.pose(o); }
    finish() { if (this.done) return; this.done = true; this.running = false; const m = this.me, k = this.key, old = V.best[k]; let record = false; if (m && m.done && V.current && (!old || m.time < old.t)) { record = true; V.best[k] = { t: Math.round(m.time * 100) / 100, lap: this.best, g: this.rec.slice() }; } const place = m ? this.R.filter(q => q.done && q !== m && q.fin < m.fin).length + 1 : 0, res = { place, time: m ? m.time : this.time, best: this.best, laps: this.lapT.slice(), win: place === 1, record, before: old ? old.t : null, table: this.R.map(q => ({ name: q.name, who: q.who, time: q.time, done: q.done })) }; this.clean(); if (this.o.onFinish) try { this.o.onFinish(res); } catch (e) { G.report('race.onFinish', e); } BY.emit('race_finish', this, res); this.res(res); }
    clean() { if (this.gh) { X().give(this.gh); this.gh = null; } if (this.o.hud !== false) { hud('timer', null); hud('marker', 'race_cp', null); hud('blip', 'race_cp', null); hud('counter', 'race_lap', null); hud('counter', 'race_pos', null); } if (RACE === this) RACE = null; }
    stop() { if (this.done) return; this.done = true; this.running = false; for (const q of this.R) if (q.ride && !q.ride.done) q.ride.stop(); this.clean(); this.res(null); }
  }
  V.race = o => { o = o || {}; if (!V.route(o.route || 'ring')) return null; return new Race(o); };
  Object.defineProperty(V, 'racing', { get: () => RACE });

  /* ================================================================ students who ride round the building ================================================================ */
  const AMB = []; let ambT = 14; const NAMES = ['阿輪', '鐵馬哥', '小米', '環宿社長'];
  const ambOff = a => { const i = AMB.indexOf(a); if (i >= 0) AMB.splice(i, 1); if (!a.r.done) a.r.end('off'); if (a.v.rider === a.n) a.v.exit({ force: true, now: true }); if (a.v.rider !== 'player') a.v.remove(); else a.v.tag = null; if (!a.n.removed) a.n.remove(); };
  const quietNow = () => { for (const a of AMB.slice()) if (!a.n.seen || a.n.d > 25) ambOff(a); else a.r.laps = a.r.lap + 1; };
  const ambient = function (dt) {
    if ((ambT -= dt) > 0) return; ambT = 1.5; const N = BY.npc; if (!N || !N.spawn || G.state !== 'play') return; const h = G.hour, wet = BY.gfx.weather === 'rain' || BY.gfx.weather === 'storm', want = RACE || V.quiet || BY.q.get('crowd') === '0' || N.density < .15 || wet || (BY.law && BY.law.stars > 1) ? 0 : h > 6.6 && h < 21.6 ? h > 16.3 && h < 18.6 ? 2 : 1 : 0;
    for (const a of AMB.slice()) { const far = !a.n.seen && a.n.d > 16; if (a.n.removed) { ambOff(a); continue; } if (a.r.done || AMB.length > want) { a.t += 1.5; if (far || a.t > 120) ambOff(a); else if (a.r.done && !a.gone) { a.gone = true; const e = BY.rt.mark('start') || { x: -3.4, y: 0, z: 36 }; if (a.v.rider !== a.n) a.n.goto(e, { timeout: 60 }); } } }
    if (AMB.length >= want || !BY.nav || !BY.nav.ready) return; if (ROUTES.ring === undefined || ROUTES.ring === null && G.t > ringT) { if (ringStep(1.2)) { if (!ROUTES.ring) ringT = G.t + 60; } else ambT = 0; return; } const r = ROUTES.ring; if (!r) { ambT = 20; return; }
    const M = X(); if (!M) return; const d = ['blue', 'red', 'lime', 'pinktape'].filter(k => M.left('bike', k, 'ride') > (k === 'lime' || k === 'blue' ? 1 : 0)); if (!d.length) return; for (let t = 0; t < 8; t++) { const s = rnd() * r.len, p = r.at(s, {}), b = L.body; if (hypot(p.x - b.x, p.z - b.z) < 22 || N.spotVisible(p.x, p.y, p.z, 90)) continue; const i = [0, 1, 2, 3].find(k => !AMB.some(a => a.i === k)), v = V.spawn({ kind: 'bike', design: pick(d), id: 'ring' + i, x: p.x, y: p.y, z: p.z, yaw: p.yaw }); if (!v) return; const n = N.spawn({ id: 'cyclist' + i, role: 'student', name: NAMES[i], seed: 9100 + i * 7 + (G.day || 1), x: p.x, y: p.y, z: p.z, ai: 'script' }); if (!n) { v.remove(); return; } v.owner = { name: NAMES[i], id: n.id, npc: n }; v.tag = 'ring'; const ride = V.npcRide(n, v, r, { speed: 3.2 + rnd() * 1.1, laps: 2 + Math.floor(rnd() * 4), now: true, offset: .3, skill: .4 + rnd() * .3, from: s }); if (!ride) { v.remove(); n.remove(); return; } AMB.push({ i, n, v, r: ride, t: 0, gone: false }); ambT = 6; return; } ambT = 4;
  };

  /* ================================================================ the machines of the place: where they stand, whom they belong to ================================================================ */
  const STOCK = [['share', null], ['lime', '小高'], ['red', '胖達'], ['blue', '阿翔'], ['pinktape', '大頭'], ['fold', '眼鏡'], ['share', null], ['red', '麵包'], ['blue', '阿堯'], ['lime', '學霸']], AUNT = '秀琴阿姨', MOST = 9;
  let metT = 1; const ownerOf = v => { const o = v.owner, N = BY.npc; if (!o || o === 'player' || !N) return null; if (o.npc && !o.npc.removed) return o.npc; const c = BY.crowd && BY.crowd.residents, r = c && c.find(q => q.name === o.name), n = r && r.n || N.all.find(q => q.name === o.name) || null; if (n) o.id = n.id; return n; }; V.ownerOf = ownerOf;
  /* is there room for a machine? three circles along it */
  const roomFor = (x, y, z, yaw, r, h) => { for (const v of V.list) if (hypot(v.x - x, v.z - z) < (v.kind === 'van' ? 2.6 : v.state === 'lie' ? .75 : .42) && abs(v.y - y) < 1) return false; for (const f of [-.55, 0, .55]) { const px = x + sin(yaw) * f, pz = z - cos(yaw) * f, g = P.groundAt(px, pz, y + .35, .05); if (!g || abs(g.y - y) > .16 || !P.free(px, g.y, pz, r || .14, h || 1)) return false; } return true; };
  const settle = p => { const g = P.groundAt(p.x, p.z, p.y + .6, .1); return g && abs(g.y - p.y) < .8 ? { x: p.x, y: g.y, z: p.z, yaw: p.yaw !== undefined ? p.yaw : BY.yawOf(p.ry || 0) } : null; };
  /* places for bicycles: marks *_bike_*, else free places beside the interactables of type 'bike' */
  const bikePlaces = function () {
    const out = [], put = q => { const p = settle(q); if (!p || out.some(o => hypot(o.x - p.x, o.z - p.z) < .42) || !roomFor(p.x, p.y, p.z, p.yaw)) return; out.push(p); }; for (const [n, m] of BY.rt.marksLike(/^(?!ride_).*(bike|bicycle)/i).sort((a, b) => a[0] < b[0] ? -1 : 1)) if (!/scoot|moped|race|start|locked|bikes$|center/i.test(n)) put(m);
    if (out.length < 7) for (const u of BY.rt.uses) if (u.type === 'bike') for (const d of [.62, -.62, 1.2, -1.2]) { const yaw = BY.yawOf(u.ry || 0); put({ x: u.x + cos(yaw) * d, y: (P.groundAt(u.x, u.z, u.y + .3, .05) || u).y, z: u.z + sin(yaw) * d, yaw }); if (out.length > 9) break; } return out;
  };
  V.populate = function () {
    const M = X(); if (!M || !M.ready) return; const st = STOCK.slice(), add = (kind, design, id, p, who) => { const v = V.spawn({ kind, design, id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, owner: who ? { name: who, id: null } : null }); if (v) v.stock = true; return v; }; let n = 0, moped = 0;
    /* the machines of the video, exactly where they stand there (marks of world/areas/vehicles_dyn.js) */
    for (const [name, m] of BY.rt.marksLike(/^ride_(bike|escooter)_/)) { const [, kind, d] = /^ride_([a-z]+)_([a-z]+)/.exec(name), p = settle(m); if (!p || !M.left(kind, d, 'parked')) continue; if (kind === 'escooter') { add(kind, d, 'escooter_' + (++moped), p, moped > 1 ? '社長' : AUNT); continue; } const i = st.findIndex(q => q[0] === d), who = i < 0 ? null : st.splice(i, 1)[0][1]; add(kind, d, name.slice(5), p, who); n++; }
    /* more on the free places */
    let k = 0; for (const p of bikePlaces()) { if (n >= MOST) break; const i = st.findIndex(q => M.left('bike', q[0], 'parked') > 0); if (i < 0) break; const [d, who] = st.splice(i, 1)[0]; add('bike', d, 'bike_' + (++k), p, who); n++; }
    for (const e of BY.rt.marksLike(/^(?!ride_).*(scoot|moped)/i)) { if (moped > 1) break; const p = settle(e[1]); if (p && roomFor(p.x, p.y, p.z, p.yaw, .2, 1.1)) add('escooter', moped ? 'cream' : 'teal', 'escooter_' + (++moped), p, moped > 1 ? '社長' : AUNT); }
    V.placeVan(); V.placeLoose(); if (G.flags.own_bike) V.giveBike();
  };
  /* the player's own bicycle (after the race mission: BY.game.flag('own_bike', true) or BY.vehicles.giveBike({at, design})) */
  V.giveBike = function (o) { o = o || {}; let v = V.byId('mybike'); if (v) return v; if (!G.flags.own_bike) G.flags.own_bike = true; const M = X(), l = o.at ? [settle(P3(o.at))] : bikePlaces(), p = l.filter(Boolean)[0] || settle(BY.rt.mark('start') || L.body); if (!p) return null; const d = o.design || ['pinktape', 'lime', 'blue', 'red'].find(k => M && M.left('bike', k, 'parked') > 0) || 'lime'; v = V.spawn({ kind: 'bike', design: d, id: 'mybike', x: p.x, y: p.y, z: p.z, yaw: p.yaw, owner: 'player' }); if (v) { v.stock = true; blipOwn(v); } return v; };
  const blipOwn = v => hud('blip', 'mybike', v ? { follow: v, x: v.x, y: v.y, z: v.z, icon: 'bike', color: 'blue', label: '我的腳踏車' } : null);
  BY.on('flag:own_bike', on => { if (on && !V.byId('mybike')) V.giveBike(); });

  /* everything that is not driven by the player, once per frame */
  const others = function (dt) {
    for (let i = RIDES.length - 1; i >= 0; i--) { const r = RIDES[i]; if (r) r.update(dt); }
    for (const v of V.list) { const n = v.rider; if (!n || n === 'player') continue; v.life += dt; if (!holdRider(v, dt)) { unseatNpc(v, { off: true }); continue; } v.collide(); if (n.seen || n.d < 14 || n.d === undefined) { v.pose(); if (v.squeal > .3) running(v); const k = darkAt(v); v.lit = k; glow(v, k ? sat(abs(v.speed) / 1.6) : 0); } }
    if (RACE) RACE.tick(dt); ambient(dt); if (V.loose) V.loose(dt);
    /* the owner meets the player on his machine */
    if ((metT -= dt) <= 0) { metT = 1; const v = V.current; if (v && v.stolen && !v.told && v.life > 6) { const n = ownerOf(v); if (n && !n.gone && !n.down && n.d < 11 && n !== L && BY.npc.sees(n, L.body.x, L.body.y + 1.2, L.body.z, 11)) { v.told = true; if (n.glance) n.glance(L, 4); n.say(pick(SAY.stolen), { mood: 'angry', sec: 2.8 }); if (BY.law && BY.law.crime) try { BY.law.crime('biketheft', { x: v.x, y: v.y, z: v.z, victim: n, by: 'player' }); } catch (e) { G.report('law.crime', e); } } } }
  };


  /* ================================================================ system ================================================================ */
  let lockT = 0; const bumped = function (dt) {
    /* running into a parked bicycle knocks it over */ const h = L.body.hit; if (L.state !== 'walk' || !h || !h.c || h.c.tag !== 'vehicle') return; const v = h.c.ref; if (!v || v.rider || v.state !== 'park' || !v.K.push || v._bT > G.t) return; const s = -(L.vx * h.nx + L.vz * h.nz), q = max(s, L.sprinting ? L.speed * .8 : 0); v._bT = G.t + .5; if (q > 1.2 || L.sprinting) v.hit({ dx: -h.nx, dz: -h.nz, force: L.sprinting ? 2.6 : .5, by: 'player' });
  };
  BY.on('noise', o => { /* blows of the player: combat tells where they landed */ if (o.kind !== 'hit' || o.by !== 'player') return; for (const v of V.list) { const R_ = v.kind === 'van' ? 2.8 : 1.4; if (v.rider || !v.K.push || abs(v.x - o.x) > R_ || abs(v.z - o.z) > R_ || o.y < v.y - .1 || o.y > v.y + 1.95) continue; const n = nearPoint(v, o.x, o.z); if (n.d < .34) { v.hit({ dx: sin(L.yaw), dz: -cos(L.yaw), force: 2.9, by: 'player' }); return; } } for (const q of LOOSE) if (abs(q.x - o.x) < .5 && abs(q.z - o.z) < .5 && o.y > q.y - .1 && o.y < q.y + 1.2) { PV.x = sin(L.yaw) * 2.8; PV.z = -cos(L.yaw) * 2.8; q.hit(PV, -sin(L.yaw), cos(L.yaw), 'player'); return; } });
  BY.on('teleport', () => { const v = V.current; if (v && !V.moving) leave(v, null); });

  G.system('vehicles', 30, {
    init() { if (BY.vehModels) BY.vehModels.init(); V.populate(); },
    reset() {
      if (RACE) RACE.stop(); for (const r of RIDES.slice()) r.end('reset'); AMB.length = 0; ambT = 14; for (const v of V.list.slice()) v.remove(); V.current = null; R.m = null; tired = 0; V.quiet = false; V.best = {}; lampOff(null); if (X()) X().limbs.show(false, false); L.vehCam = null; blipOwn(null); V.populate();
    },
    save() { const q = x => Math.round(x * 100) / 100; return { l: V.list.filter(v => v.stock && !(v.rider && v.rider !== 'player')).map(v => ({ i: v.id, k: v.kind, d: v.design, p: [q(v.x), q(v.y), q(v.z), q(v.yaw)], f: v.state === 'lie' || v.state === 'fall' ? sign(v.lean) || 1 : 0, o: v.owner === 'player' ? 'player' : v.owner ? v.owner.name : null, h: v.home ? [q(v.home.x), q(v.home.y), q(v.home.z), q(v.home.yaw || 0)] : null, t: v.stolen ? 1 : 0, s: v.K.save ? v.K.save(v) : undefined })), c: V.current && V.current.stock ? V.current.id : null, b: V.best }; },
    load(o) {
      for (const e of o.l || []) {
        let v = V.byId(e.i); if (v && (v.kind !== e.k || v.design !== e.d)) { v.remove(); v = null; } const p = e.p, h = e.h; if (!v) v = V.spawn({ kind: e.k, design: e.d, id: e.i, x: p[0], y: p[1], z: p[2], yaw: p[3] }); if (!v) continue; v.stock = true; v.owner = e.o === 'player' ? 'player' : e.o ? { name: e.o, id: null } : null; v.lean = e.f || 0; v.place({ x: p[0], y: p[1], z: p[2], yaw: p[3], lying: !!e.f }); if (h) v.home = { x: h[0], y: h[1], z: h[2], yaw: h[3] }; v.stolen = !!e.t; if (v.K.load) v.K.load(v, e.s); if (v.id === 'mybike') blipOwn(v);
      }
      V.best = o.b || {}; if (o.c) { const v = V.byId(o.c); if (v) mount(v, { now: true, force: true }); }
    },
    update(dt) {
      const t0 = performance.now(); if (!dt) { if (V.current && L.state !== 'vehicle') leave(V.current, null); return; } dt60 = dt; let v = V.current;
      if (v && (L.state !== 'vehicle' || v.removed)) { leave(v, null); v = null; }
      if (v && (G.state === 'busted' || G.state === 'dead')) { leave(v, { now: true }); v = null; }
      if (G.state === 'play' && I.pressed('vehicle') && !L.locked) { if (v) { if (R.m === 'on') v.exit(); } else if (L.canUse() && L.state === 'walk') { const q = toMount(); if (q) mount(q, {}); else { const b = L.body, m = lockT < G.t && BY.rt.marksLike(/^bike_locked/).find(e => hypot(e[1].x - b.x, e[1].z - b.z) < 1.25 && abs(e[1].y - b.y) < .6); if (m) { lockT = G.t + 1.2; snd('bike_lock', { x: m[1].x, y: m[1].y + .4, z: m[1].z }, .7); hud('help', pick(['上鎖了。車主很謹慎。', '鎖得很緊，座墊上還有一層灰。', '大鎖加小鎖。看來以前被騎走過。']), 2.6); } } } }
      if (V.current) tick(V.current, dt); else bumped(dt);
      for (let i = V.list.length - 1; i >= 0; i--) { const q = V.list[i]; if (!q) continue; if (q.state === 'fall') { q.K.fall ? q.K.fall(q, dt) : stepFall(q, dt); } else if (q.K.idle) { if (!q.rider) q.K.idle(q, dt); } else if (q.rock > .001) { /* pushed, but it stays on its stand */ q.rockP += dt * 13; q.rock = damp(q.rock, 0, 4, dt); q.lean = -q.K.standLean(q) + max(0, sin(q.rockP)) * q.rock * .09; if (q.rock < .01) { q.rock = 0; q.lean = -q.K.standLean(q); } q.pose(); } }
      others(dt); V.stats.ms = V.stats.ms * .95 + (performance.now() - t0) * .05;
    }
  });
  V._ = { stepTwo, bumpTwo, fallTwo, stepFall, groundTwo, leave, mount, spotFor, wheel, W, R, snd, hold, hud, once, noise, burst, camPoint, CT, EYE, U, near: nearPoint, ringStep, Ride, Race, RIDES, AMB, X, stepVan, bumpVan, wound, dents, LOOSE, Loose, HD, pathIn, along };
})();
