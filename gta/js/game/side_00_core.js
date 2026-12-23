/* 碧苑 — helpers shared by the side activities. (owner: missions)
   BY.side.seen(x,y,z[,r])            could the player see something there right now?
          .ground(x,y,z[,r])          height of the floor there, or null when nothing can lie there
          .spots()                    plausible places for small things on the floor: [{x,y,z,w: weight, near: name of the mark}], made once from the marks of the level builders
          .pickSpot({r0,r1,dy,test}) -> spot | null      a random free one between r0 and r1 metres from the player that he cannot see
          .thing({id,item,label,x,y,z,ry,lie,obj,take}) -> pickup     thing lying around (model of BY.items unless obj is given)
          .spot({id,x,y,z,label|text2(it),r,hold,can,go}) -> interactable with .off()      .sign(colour, lines) -> Object3D      .off(object)
          .idle()                     free roaming: no mission, no scene, nothing open
          .say(name, text[, sec])     subtitle      .note(title, text[, icon, sec])      .queue(fn, gap)  one after another
          .room(rnd[, floors]) -> number of an ordinary dormitory room      .path(a,b) -> metres on foot (roughly) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, T = window.THREE, SD = BY.side = {}, Q = () => BY.missions && BY.missions.util;

  /* ================= tables ================= */
  /* marks where people stand, drink and forget things: [names, weight, places per mark, distance from the mark] */
  const NEAR = [[/^atrium_(vending|queue|bread)/, 3, 2, .35, .85], [/^atrium_(talk|watch|entry|umpire|lounge_front)/, 1, 2, .3, .9], [/^atrium_rail_/, 2, 1, .25, .55], [/^atrium_stair_/, 1, 1, .3, .6], [/^lounge_(talk|window|reading|aisle|sofa|entry|film)/, 1.4, 1, .3, .7], [/^corridors_(talk|table|hall_talk|window|walk|board|chief)/, 1, 1, .3, .8], [/^corridors_water_queue/, 2, 1, .3, .7], [/^wing_(talk|window|table_sit|landing|stairfoot|stairhead|sit|study|lockers)/, 1, 1, .3, .7], [/^front_(bench|talk|parking|tree|hedge|road|drive|queue|letters)/, 1.4, 2, .3, 1.1], [/^lobby_(talk|queue|news|wait|sit|sweep)/, .8, 1, .3, .7], [/^site_/, 1, 2, .3, 1.2], [/^bath_(washwait|center|west|east|aisle)/, .7, 1, .3, .7]];
  const EXTRA = ['yard', 'shed', 'lot', 'street', 'west', 'east', 'north', 'race', 'corW1', 'corE1', 'corW3', 'corE3'];        // places of the missions that have no marks of their own
  const SPECIAL = new Set([111, 112, 113, 211, 216, 217, 311, 316]);

  /* ================= where ================= */
  SD.seen = (x, y, z, r) => { const c = BY.cam && BY.cam.pos; if (!c) return false; const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > (r || 40) || Math.abs(y - c.y) > 7) return false; if (d < 1.2) return true; if (Math.abs(BY.wrapPi(Math.atan2(dx, -dz) - BY.cam.yaw)) > 1.05) return false; return BY.phys.los(c.x, c.y, c.z, x, y + .15, z, null); };
  SD.ground = (x, y, z, r) => { const g = BY.phys.groundAt(x, z, y + .5, .05); return g && Math.abs(g.y - y) < .32 && BY.phys.free(x, g.y + .01, z, r || .07, .25) ? g.y : null; };
  let list = null; SD.reset = () => { list = null; };
  SD.spots = () => {
    if (list) return list; list = []; const r = BY.rng(4711), add = (m, w, n, a, b, name) => { for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const an = r() * 6.283, d = a + r() * (b - a), x = m.x + Math.sin(an) * d, z = m.z + Math.cos(an) * d, y = SD.ground(x, m.y, z); if (y === null) continue; const q = BY.phys.ray(m.x, m.y + .5, m.z, x - m.x, 0, z - m.z, d, null); if (q) continue; list.push({ x, y, z, w, near: name }); break; } };
    for (const [re, w, n, a, b] of NEAR) for (const [k, m] of BY.rt.marksLike(re)) add(m, w, n, a, b, k); const U = Q(); if (U) for (const k of EXTRA) { const p = U.place(k); if (p) add(p, 1, 3, .4, 2.4, k); } return list;
  };
  SD.pickSpot = o => {
    const b = BY.player.body, l = SD.spots(), r0 = o.r0 || 6, r1 = o.r1 || 32; let sum = 0; const c = []; for (const s of l) { const d = Math.hypot(s.x - b.x, s.z - b.z); if (d < r0 || d > r1 || Math.abs(s.y - b.y) > (o.dy === undefined ? 9 : o.dy) || o.test && !o.test(s)) continue; sum += s.w; c.push(s); }
    for (let t = 0; t < 6 && c.length; t++) { let k = Math.random() * sum, i = 0; while (i < c.length - 1 && (k -= c[i].w) > 0) i++; const s = c[i]; if (!SD.seen(s.x, s.y, s.z)) return s; } return null;
  };

  /* ================= things ================= */
  SD.thing = o => {
    let m = o.obj || null; if (!m && BY.items && BY.items.mesh) { try { m = BY.items.mesh(o.item); } catch (e) { G.report('side.thing ' + o.item, e); } } const g = new T.Group(); const d = m && !o.obj && BY.items.D && BY.items.D[o.item]; if (m) { if (d && !d.model && !d.spec && d.form !== 'bread' && d.form !== 'bag' && m.children[0]) { m.children[0].rotation.x = -Math.PI / 2; m.children[0].position.set(0, .008, .075); } else if (o.lie) { m.rotation.z = Math.PI / 2; m.position.y = .033; m.position.x = .06; } g.add(m); }            // things that are only a picture lie flat on the ground
    const p = BY.rt.pickup({ id: o.id, item: o.item, label: o.label || '', x: o.x, y: o.y, z: o.z, ry: o.ry === undefined ? Math.random() * 6.28 : o.ry, obj: g, sh: o.sh || .08, take: o.take }); p.model = g; return p;
  };
  /* something to do at a place outside of the missions: {id, x,y,z, label | text(), r, hold, prio, can(it), go(it)} -> interactable, .off() takes it away */
  BY.use.on('side', { label: it => it.text2 ? it.text2(it) : it.label, can: it => { if (BY.missions.busy) return false; return it.can ? it.can(it) : true; }, use: it => it.go(it) });
  SD.spot = o => { const it = BY.rt.addUse(Object.assign({ type: 'side', r: 1.4, prio: .5, deep: 9 }, o, { id: 'side_' + o.id })); it.off = () => { if (it.gone) return; it.gone = true; BY.rt.removeUse(it); }; return it; };
  /* folding sign that stands on the floor. lines [[text, size, colour]…] on 256 x 384 pixels */
  SD.sign = (bg, lines) => { const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 384); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.strokeRect(12, 12, 232, 360); g.textAlign = 'center'; g.textBaseline = 'middle'; let y = 30; for (const [t, s, col] of lines) { g.font = `900 ${s}px "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif`; const w = g.measureText(t).width, k = Math.min(1, 214 / w); y += s * .75; g.save(); g.translate(128, y); g.scale(k, 1); g.fillStyle = col || '#fff'; g.fillText(t, 0, 0); g.restore(); y += s * .62; } const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const m = BY.gfx.dynMaterial({ map: tx, rough: .6 }), b = BY.gfx.dynMaterial({ color: 0x23272c, rough: .7 }), q = new T.Group(), w = .44, h = .66, a = .2;            // two boards that lean against each other
    for (const s of [0, Math.PI]) { const leaf = new T.Group(), p = new T.Mesh(new T.PlaneGeometry(w, h), m), k = new T.Mesh(new T.BoxGeometry(w + .024, h + .024, .014), b); p.position.z = .0085; leaf.add(p, k); leaf.position.set(Math.sin(s) * Math.sin(a) * h / 2, Math.cos(a) * h / 2 + .018, Math.cos(s) * Math.sin(a) * h / 2); leaf.rotation.set(-a, s, 0, 'YXZ'); q.add(leaf); } q.userData.own = true; return q; };
  SD.off = o => { if (!o) return; if (o.userData.own) o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); if (m.material.dispose) m.material.dispose(); } }); if (o.parent) o.parent.remove(o); if (BY.gfx.untrack) BY.gfx.untrack(o); if (BY.gfx.unshadow) BY.gfx.unshadow(o); };
  SD.idle = () => G.state === 'play' && !BY.missions.busy && !BY.player.locked && !(BY.ui && BY.ui.any && BY.ui.any());
  SD.say = (n, t, s) => { const U = Q(); U.hud('sub', n, t, s || U.lineSec(t)); }; SD.note = (title, text, icon, sec) => Q().hud('note', { title, text, icon, sec: sec || 6 });
  const wait = []; let busy = 0; SD.queue = (fn, gap) => { wait.push([fn, gap || 4]); };
  SD.room = (rnd, floors) => { const l = BY.PLAN.rooms.filter(r => r.side && r.no >= 100 && !SPECIAL.has(r.no) && (!floors || floors.indexOf(r.floor) >= 0)); return l[Math.floor((rnd || Math.random)() * l.length)].no; };
  SD.path = (a, b) => { const U = Q(), p = U.pos(a), q = U.pos(b), dy = Math.abs(p.y - q.y); return Math.abs(p.x - q.x) + Math.abs(p.z - q.z) + (dy > 1.5 ? 14 + dy * 3.4 : 0); };

  G.system('side_core', 60.5, { reset() { wait.length = 0; busy = 0; list = null; }, update(dt) { if (busy > 0) { busy -= dt; return; } if (wait.length && G.state === 'play') { const w = wait.shift(); busy = w[1]; try { w[0](); } catch (e) { G.report('side.queue', e); } } } });
})();
