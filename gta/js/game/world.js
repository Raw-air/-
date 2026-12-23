/* 碧苑 — the living world: doors, things to use, zones, marks, pick-ups. (owner: main; contract in docs/GAME.md)
   BY.rt.init(meta)                         meta = {dyn, colliders, interact, zones, spawns, sounds, marks} of the packed world (or of BY.world in preview mode)
   BY.rt.zoneAt(x,y,z)                      smallest zone containing the point (or null) ; BY.rt.zone = the player's zone ; event 'zone' (zone, old)
   BY.rt.mark(name)                         {x,y,z,ry} or null ; BY.rt.marksLike(/regex/) -> [[name, mark]...]
   BY.rt.door(id)                           {id, isOpen, k (0..1), locked, set(open,{by,silent}), toggle(by), x,y,z (centre of the leaf)} ; BY.rt.doorAt(x,z,y,r) ; events 'door' (door, open, by)
   BY.use.on(type, {label, can, use, hold}) handler for a kind of interactable. label: text | it=>text ; can(it) -> true | false (hidden) | 'reason' (shown greyed) ; hold: seconds the key must be held ; use(it)
   BY.rt.addUse({id,type,x,y,z,r,label,...}) / BY.rt.removeUse(id) / BY.rt.useItem(id)      interactables added at run time (missions)
   BY.rt.addFocus(fn)                       extra provider: fn(eye, dir) -> null | {score (smaller wins, metres-like), label, use(), hold, why}   (NPCs, vehicles)
   BY.rt.focus                              what the player looks at now: {label, why, hold, use} ; drawn by the HUD.  world.js itself reacts to the interact key (E): it calls focus.use() once per press,
                                            or after holding the key for focus.hold seconds (progress in BY.rt.holdK 0..1). Do NOT handle E for focus objects anywhere else. events 'use' (focus)  'use_denied' (focus)
   BY.rt.pickup({id,item,x,y,z,label,take(),auto})  object lying around ; .remove()
   BY.rt.move(id, {x,y,z,rx,ry,rz}, sec, ease)      animate any dyn object relative to its rest pose (washer lids, drawers) -> promise */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, P = BY.phys, R = BY.rt = { zones: [], marks: {}, spawns: [], sounds: [], uses: [], doors: new Map(), dyn: new Map(), picks: [], focus: null, zone: null, range: 2.3 };
  const U = BY.use = { h: {}, on(type, o) { U.h[type] = Object.assign(U.h[type] || {}, o); return o; } };
  const val = (v, it) => typeof v === 'function' ? v(it) : v;

  R.init = function (meta) {
    R.meta = meta; P.load(meta.colliders || []); R.zones = (meta.zones || []).map(z => { const q = Object.assign({}, z); if (q.poly) { q.x0 = Math.min(...q.poly.map(p => p[0])); q.x1 = Math.max(...q.poly.map(p => p[0])); q.z0 = Math.min(...q.poly.map(p => p[1])); q.z1 = Math.max(...q.poly.map(p => p[1])); } q.vol = (q.x1 - q.x0) * (q.y1 - q.y0) * (q.z1 - q.z0); return q; }).sort((a, b) => a.vol - b.vol);
    R.marks = meta.marks || {}; R.spawns = meta.spawns || []; R.sounds = meta.sounds || []; R.uses = []; R.doors.clear(); R.dyn.clear();
    for (const e of meta.dyn || []) { const o = BY.gfx && BY.gfx.dyn ? BY.gfx.dyn(e.id) : null, d = { id: e.id, e, obj: o, rest: { x: e.x, y: e.y, z: e.z, ry: e.ry }, off: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } }; R.dyn.set(e.id, d); if (e.type === 'door') makeDoor(d); }
    for (const it of meta.interact || []) R.addUse(it);
  };
  /* ---- zones ---- */
  const inPoly = (l, x, z) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  R.zoneAt = (x, y, z) => { for (const q of R.zones) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && y >= q.y0 - .3 && y <= q.y1 && (!q.poly || inPoly(q.poly, x, z))) return q; return null; };
  R.mark = n => R.marks[n] || null; R.marksLike = re => Object.keys(R.marks).filter(k => re.test(k)).map(k => [k, R.marks[k]]);
  /* storey of a height: 1..4 (0 = outside level counts as 1), 5 = roof */
  R.floorOf = y => y < 2.6 ? 1 : y < 5.8 ? 2 : y < 9 ? 3 : 4;

  /* ---- movable things ---- */
  const apply = d => { const o = d.obj; if (!o) return; const c = Math.cos(d.rest.ry), s = Math.sin(d.rest.ry), f = d.off; o.position.set(d.rest.x + f.x * c + f.z * s, d.rest.y + f.y, d.rest.z - f.x * s + f.z * c); o.rotation.set(f.rx, d.rest.ry + f.ry, f.rz, 'YXZ'); o.updateMatrixWorld(true); if (BY.gfx.dynMoved) BY.gfx.dynMoved(d.id); };
  R.move = function (id, to, sec, ease) { const d = R.dyn.get(id); if (!d) return Promise.resolve(); const from = Object.assign({}, d.off), D = Math.PI / 180, goal = Object.assign({}, from); for (const k in to) goal[k] = k[0] === 'r' ? to[k] * D : to[k]; if (d.tw) d.tw.stop(); if (!sec) { d.off = goal; apply(d); return Promise.resolve(); } return new Promise(ok => { d.tw = G.tween(sec, k => { for (const q in goal) d.off[q] = BY.lerp(from[q], goal[q], k); apply(d); if (k >= 1) ok(); }, ease || 'io'); }); };

  /* ---- doors ---- */
  function makeDoor(d) {
    const e = d.e, w = e.w || .9, h = e.h || 2.05, slide = e.slide || 0; const D = Object.assign(d, { isOpen: false, k: 0, to: 0, sp: 1 / (e.time || .55), locked: !!e.locked, w, h, closer: e.closer ? (e.closer === true ? 4 : e.closer) : 0, t: 0, maxA: (e.open === undefined ? 88 : e.open) * Math.PI / 180 });
    D.coll = e.solid === false ? null : P.addDyn({ k: 'box', x: 0, y: e.y + h / 2, z: 0, hx: w / 2, hy: h / 2, hz: Math.max(.02, (e.t || .05) / 2), tag: 'door', ref: D, see: !!e.glass, surf: e.glass ? 'glass' : 'door' });
    const pose = k => { const a = e.ry + (slide ? 0 : -D.maxA * k), s = slide ? slide * k : 0, c = Math.cos(a), q = Math.sin(a); const cx = w / 2 + s; D.x = e.x + cx * c; D.z = e.z - cx * q; D.y = e.y + 1.05; return { a, s }; };
    /* + opens towards local +z: leaf runs along +x, rotation.y negative brings its end towards +z */
    D.place = () => { const q = pose(D.k); D.off.ry = slide ? 0 : -D.maxA * D.k; D.off.x = q.s; apply(D); if (D.coll) { D.coll.x = D.x; D.coll.z = D.z; D.coll.ry = q.a; P.touch(D.coll); } };
    D.set = function (open, o) { o = o || {}; if (open && D.locked && !o.force) { BY.emit('door_locked', D, o.by); return false; } if (open === D.isOpen) { D.t = 0; return true; } D.isOpen = open; D.to = open ? 1 : 0; D.t = 0; D.silent = !!o.silent; D.wait = o.wait || 0; D.sp = 1 / ((o.slow ? 1.4 : e.time || .55)); BY.emit('door', D, open, o.by); /* room door + screen door: the other leaf follows by itself, a little later (a locked one stays shut) */ const m = e.link && !o.linked ? R.doors.get(e.link) : null; if (m && m.isOpen !== open) m.set(open, { by: o.by, silent: true, slow: o.slow, linked: true, wait: .16 }); return true; };
    D.toggle = by => D.set(!D.isOpen, { by });
    D.place(); R.doors.set(e.id, D);
  }
  R.door = id => R.doors.get(id) || null;
  R.doorAt = (x, z, y, r) => { let b = null, bd = r || 1; for (const d of R.doors.values()) { if (Math.abs(d.e.y - y) > 1.2) continue; const l = Math.hypot(d.x - x, d.z - z); if (l < bd) { bd = l; b = d; } } return b; };
  const doorTick = dt => { const pl = BY.player; for (const d of R.doors.values()) { if (d.wait > 0) { d.wait -= dt; continue; } if (d.k !== d.to) { const old = d.k; d.k = d.to > d.k ? Math.min(d.to, d.k + dt * d.sp) : Math.max(d.to, d.k - dt * d.sp); d.place(); /* never close through a person: push back a little and wait */ if (d.coll && pl && pl.body && Math.abs(pl.body.y - d.e.y) < 1.5 && !P.free(pl.body.x, pl.body.y, pl.body.z, pl.body.r * .8, 1.2) && touches(d, pl.body)) { d.k = old; d.place(); } if (d.k === d.to) BY.emit('door_end', d, d.isOpen); } else if (d.isOpen && d.closer) { d.t += dt; if (d.t > d.closer) d.set(false, { by: 'closer' }); } } };
  const touches = (d, b) => { const c = d.coll, dx = b.x - c.x, dz = b.z - c.z, k = Math.cos(c.ry), s = Math.sin(c.ry), lx = Math.abs(dx * k - dz * s), lz = Math.abs(dx * s + dz * k); return lx < c.hx + b.r && lz < c.hz + b.r; };

  /* ---- interactables ---- */
  const grid = new Map(), gk = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2);
  R.addUse = function (o) { const it = Object.assign({ r: 1.2, enabled: true }, o); it.i0 = Object.assign({}, o); if (it.id === undefined) it.id = 'use_' + R.uses.length; R.uses.push(it); const k = gk(it.x, it.z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(it); it._k = k; return it; };
  R.removeUse = function (id) { const it = typeof id === 'object' ? id : R.useItem(id); if (!it) return; const i = R.uses.indexOf(it); if (i >= 0) R.uses.splice(i, 1); const a = grid.get(it._k), j = a ? a.indexOf(it) : -1; if (j >= 0) a.splice(j, 1); };
  R.useItem = id => R.uses.find(u => u.id === id) || null; R.usesOf = type => R.uses.filter(u => u.type === type);
  R.near = (x, y, z, r, type) => { const l = []; for (let i = Math.floor((x - r) / 2); i <= Math.floor((x + r) / 2); i++) for (let k = Math.floor((z - r) / 2); k <= Math.floor((z + r) / 2); k++) for (const it of grid.get(i * 4096 + k) || []) if ((!type || it.type === type) && Math.hypot(it.x - x, it.y - y, it.z - z) <= r) l.push(it); return l; };
  const prov = []; R.addFocus = f => { prov.push(f); return f; };
  const SEE = { see: true }, eye = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: 0 };
  const describe = it => { const h = U.h[it.type]; if (!h || !h.use) return null; const can = h.can ? h.can(it) : true; if (can === false) return null; return { it, label: val(it.text || h.label || it.label || '使用', it), why: typeof can === 'string' ? can : null, hold: it.hold || h.hold || 0, use: () => h.use(it) }; };
  R.findFocus = function () {
    const pl = BY.player; if (!pl || !pl.canUse()) return null; pl.eyePos(eye); pl.lookDir(dir); let best = null, bs = 1e9;
    for (const it of R.near(eye.x, eye.y, eye.z, R.range + .6)) {
      if (!it.enabled) continue; const dx = it.x - eye.x, dy = it.y - eye.y, dz = it.z - eye.z, d = Math.hypot(dx, dy, dz), reach = Math.max(1.3, Math.min(R.range, it.r + .9)); if (d > reach) continue; const c = (dx * dir.x + dy * dir.y + dz * dir.z) / (d || 1); if (d > .5 && c < .72) continue;
      const s = d * .5 + (1 - c) * 5 - (it.prio || 0); if (s >= bs) continue; /* free view? traced from the thing back to the eye: colliders that contain the point (its own machine) do not count, a wall in between does; low furniture close to the point is forgiven */ const hit = d > .3 && P.ray(it.x - dx / d * .012, it.y - dy / d * .012, it.z - dz / d * .012, -dx, -dy, -dz, d - .06, SEE); if (hit && !(hit.t < (it.deep || .4) && hit.c.hi - hit.c.lo < 1.5 && !hit.c.isDyn)) continue; const q = describe(it); if (!q) continue; bs = s; best = q; }
    /* door leaf under the crosshair */
    const h = P.ray(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, 2.1, null); if (h && h.c.tag === 'door') { const d = h.c.ref, s = h.t * .5 + .05; if (s < bs && !d.e.noUse) { bs = s; const nm = d.e.label || '門'; best = { door: d, label: (d.isOpen ? '關上' : '打開') + nm, why: null, hold: 0, use: () => { if (!d.toggle('player')) BY.emit('need_key', d); } }; } }
    for (const f of prov) { const q = f(eye, dir, h ? h.t : 9); if (q && q.score < bs) { bs = q.score; best = q; } }
    return best;
  };

  /* ---- things lying around ---- */
  R.pickup = function (o) {
    const p = Object.assign({ r: .5, auto: false }, o); p.obj = o.obj || (BY.items3d && o.item ? BY.items3d.create(o.item) : null); if (p.obj) { p.obj.position.set(p.x, p.y, p.z); p.obj.rotation.y = o.ry || 0; BY.gfx.scene.add(p.obj); if (BY.gfx.track) BY.gfx.track(p.obj, { y: .1 }); if (BY.gfx.shadow) BY.gfx.shadow(p.obj, { r: p.sh || .18, strength: .5 }); }
    p.use = p.auto ? null : R.addUse({ id: 'pick_' + (o.id || Math.floor(Math.random() * 1e9)), type: 'pickup', x: p.x, y: p.y + .1, z: p.z, r: 1.4, label: '撿起' + (o.label || ''), pick: p, prio: .3 });
    p.remove = () => { if (p.gone) return; p.gone = true; if (p.use) R.removeUse(p.use); if (p.obj) { BY.gfx.scene.remove(p.obj); if (BY.gfx.untrack) BY.gfx.untrack(p.obj); } const i = R.picks.indexOf(p); if (i >= 0) R.picks.splice(i, 1); }; R.picks.push(p); return p;
  };
  U.on('pickup', { label: it => it.label, use: it => { const p = it.pick; if (p.take && p.take() === false) return; BY.emit('pickup', p); p.remove(); } });

  R.holdK = 0; let held = null; const fire = f => { BY.emit('use', f); try { const p = f.use(); if (p && p.catch) p.catch(e => G.report('use ' + f.label, e)); } catch (e) { G.report('use ' + f.label, e); } ft = 0; };
  let ft = 0; G.system('world', 20, {
    reset() { for (const p of R.picks.slice()) p.remove(); for (const d of R.doors.values()) { d.isOpen = false; d.wait = 0; d.k = d.to = 0; d.locked = !!d.e.locked; d.place(); } for (const d of R.dyn.values()) if (d.e.type !== 'door') { d.off = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }; apply(d); } for (const it of R.uses) it.enabled = it.i0.enabled !== false; R.zone = null; },
    update(dt) {
      doorTick(dt); const pl = BY.player; if (!pl) return; const b = pl.body; for (const p of R.picks.slice()) if (p.auto && Math.abs(p.y - b.y) < 1.4 && Math.hypot(p.x - b.x, p.z - b.z) < p.r + b.r) { if (!p.take || p.take() !== false) { BY.emit('pickup', p); p.remove(); } }
      ft -= dt; if (ft <= 0) { ft = .08; const z = R.zoneAt(b.x, b.y + .5, b.z); if (z !== R.zone) { const o = R.zone; R.zone = z; BY.emit('zone', z, o); } R.focus = G.state === 'play' ? R.findFocus() : null; }
      /* the interact key */
      const f = R.focus, I = BY.input; if (!f || G.state !== 'play' || !pl.canUse()) { R.holdK = 0; held = null; } else if (f.why) { R.holdK = 0; if (I.pressed('interact')) BY.emit('use_denied', f); }
      else if (!f.hold) { R.holdK = 0; if (I.pressed('interact')) fire(f); }
      else { const id = f.it || f.door || f.label; if (I.pressed('interact')) { held = id; R.holdK = 0; } if (held === id && I.down('interact')) { R.holdK += dt / f.hold; if (R.holdK >= 1) { held = null; R.holdK = 0; fire(f); } } else { held = null; R.holdK = Math.max(0, R.holdK - dt * 4); } }
    }
  });
})();
