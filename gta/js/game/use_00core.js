/* 碧苑 — common ground of everything usable: close-up mode, panels, needs, comments of people, small wrappers round the other modules. (owner: uses)
   BY.uses.energy .clean .wet   0..1 (saved)      .feed(effect)  .addEnergy(k)  .addClean(k)  .addWet(k)  .dry(k)      .buff(name, sec) / .has(name)      .state() -> {energy:'累'|…}
   BY.uses.mode({name, cam, hints, keepPointer, key(action), code(KeyCode) -> bool, down(x,y,button), move(x,y), wheel(d), update(dt), onEnd(why), hurt:false}) -> mode {end(why)} | null      one at a time, ends by itself
        when the player is hit, caught, faints, or a game is loaded.  .act = the running mode
   BY.uses.front(it) -> {x,y,z,ry,w,h,d,c}   front face of the machine an interactable belongs to (x,z = centre of the face on the floor)      .put(obj, front, u, v, out)   u right, v up, out = metres in front of the face
   BY.uses.view(front, {u,v,w,h}, {fov,shift,tilt}) -> camera shot that shows this rectangle      .hit(front, mx, my) -> {u,v}|null  mouse on the face      .toScreen(x,y,z) -> {x,y,front}
   BY.uses.screen(w, h, px, py) -> {mesh, g, up(), free()}   small display (canvas) in the world      .glow(w, h, colour, alpha) -> mesh (additive)
   BY.uses.panel(html, cls) -> element (removed at the end of the mode)      .hints([[action|text, label]…]|null)      .choice(title, [{text,value,disabled,sub}]) -> Promise
   BY.uses.hold(item|null) .anim(name) .snd(name, at, opt) .loop(id, name, at, opt) .help .note .sub .crime .noise .comment(kind) .people(r) .say(npc, text)
   BY.uses.hours() absolute game hours ; .weather() 'sunny'|'overcast'|'rain'      events: 'use_mode' (name|null, old name, why)  'soaked' */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, R = BY.rt, P = BY.phys, T = window.THREE, L = BY.player, DEG = Math.PI / 180, I = BY.input;
  const U = BY.uses = { energy: .85, clean: .8, wet: 0, act: null, buffs: {}, smell: 0 };

  /* ================= wrappers ================= */
  const safe = (o, f, ...a) => { try { return o && typeof o[f] === 'function' ? o[f](...a) : undefined; } catch (e) { G.report('uses ' + f, e); } }; U.safe = safe;
  U.snd = (n, at, o) => { const q = Object.assign({}, o); if (at) { q.x = at.x; q.y = at.y; q.z = at.z; } return safe(BY.audio, 'play', n, q) || { stop() { }, set() { } }; };
  U.ui = n => safe(BY.audio, 'ui', n);
  U.loop = (id, n, at, o) => { const q = Object.assign({}, o); if (at) { q.x = at.x; q.y = at.y; q.z = at.z; } return safe(BY.audio, 'loop', 'use:' + id, n, q); };
  U.help = (t, s) => safe(BY.hud, 'help', t, s); U.note = o => safe(BY.hud, 'note', o); U.toast = (t, s) => { if (BY.hud && BY.hud.toast) safe(BY.hud, 'toast', t, s); else U.help(t, s || 3); }; U.sub = (n, t, s) => safe(BY.hud, 'sub', n, t, s);
  U.crime = (type, it, w) => safe(BY.law, 'crime', type, { x: it.x, y: it.y, z: it.z, weight: w || 1, by: 'player' }); U.noise = (it, r, kind) => { const C = BY.combat; if (C && C.noise) safe(C, 'noise', it.x, it.y, it.z, r, kind || 'use'); else safe(BY.law, 'noise', { x: it.x, y: it.y, z: it.z, r, kind: kind || 'use', by: 'player' }); };
  U.good = (k, n, t) => safe(BY.law, 'good', k, n, t); U.stars = () => BY.law && BY.law.stars || 0; U.wanted = () => U.stars() > 0;
  U.hours = () => (G.day - 1) * 24 + G.hour; U.weather = () => BY.weather && typeof BY.weather === 'object' && BY.weather.now || BY.gfx && BY.gfx.weather || G.flags.weather || 'overcast';
  U.pick = (a, r) => a[Math.floor((r || Math.random)() * a.length)]; U.rnd = (a, b) => a + (b - a) * Math.random();
  const hh = h => { h = ((h % 24) + 24) % 24; const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }; U.clock = hh;
  /* everything shown through text tokens; the plain fallback keeps the page readable without the HUD */
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); U.esc = esc;
  const cap = a => { const K = BY.uikit; if (K && K.keycap) try { return K.keycap(a); } catch (e) { } return '<kbd>' + esc(I.bind[a] ? I.keyName(a) : a) + '</kbd>'; }; U.cap = cap;

  /* ---- things in the hands ---- */
  let fpObj = null, fpT = 0, fpAnim = null, fpAT = 0; const fallback = () => !(BY.combat && BY.combat.hold);
  U.hold = function (n, o) { const C = BY.combat; if (C && C.hold) { safe(C, 'hold', n || null, o || {}); return; } if (fpObj) { fpObj.parent && fpObj.parent.remove(fpObj); fpObj = null; } if (n && BY.items && BY.gfx.fp) { fpObj = BY.items.mesh(n); BY.gfx.fp.scene.add(fpObj); fpT = 0; } U._held = n || null; };
  U.anim = function (n, o) { const C = BY.combat; if (C && C.play) safe(C, 'play', n, o); else { fpAnim = n; fpAT = 0; } };
  const fpTick = dt => { if (!fpObj) return; fpT = Math.min(1, fpT + dt * 4); fpAT += dt; const k = BY.smooth(0, 1, fpT), d = fpAnim === 'drink' || fpAnim === 'eat' ? Math.sin(BY.sat(fpAT / .5) * Math.PI) : 0; fpObj.position.set(BY.lerp(.17, .05, d), BY.lerp(-.42, -.24, k) + d * .1, BY.lerp(-.42, -.3, d)); fpObj.rotation.set(d * .9, -.35 + d * .3, 0); };

  /* ================= style ================= */
  const CSS = `
.bu-root{position:fixed;inset:0;z-index:46;pointer-events:none;font-family:"Microsoft JhengHei UI","Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;font-size:calc(var(--bk,1px)*20);color:#fff;line-height:1.45;user-select:none;-webkit-user-select:none}
.bu-root *{box-sizing:border-box}
.bu-root kbd{display:inline-block;min-width:1.55em;padding:0 .42em;border-radius:.28em;background:#f4f0e4;color:#0e141b;font:700 .82em/1.55em Bahnschrift,"Segoe UI",sans-serif;text-align:center;box-shadow:0 .12em 0 #8c8878;margin:0 .15em}
.bu-hints{position:absolute;right:2.2em;bottom:1.7em;display:flex;gap:1.3em;padding:.45em 1.1em;background:rgba(14,20,27,.82);border-radius:.4em;white-space:nowrap;font-weight:600;text-shadow:0 1px 2px #000}
body.bu-busy .br>.place{display:none!important}body.bu-busy .br{bottom:5.8rem}
.bu-hints span{display:flex;align-items:center;gap:.35em}
.bu-card{position:absolute;pointer-events:auto;background:rgba(14,20,27,.88);border-radius:.5em;padding:1em 1.2em;box-shadow:0 .5em 2em rgba(0,0,0,.45)}
.bu-card h2{margin:0 0 .3em;font-size:1.25em;line-height:1.25;color:#fff}.bu-card h2 small{display:block;font-size:.62em;color:#a9cde3;font-weight:600;letter-spacing:.06em}
.bu-money{font:700 1.5em Bahnschrift,"Segoe UI",sans-serif;color:#7fd07a}
.bu-btn{display:block;width:100%;pointer-events:auto;border:0;border-radius:.35em;padding:.5em .9em;margin:.3em 0;font-family:inherit;font-size:1em;font-weight:600;line-height:1.35;text-align:left;color:#fff;background:rgba(255,255,255,.09);cursor:pointer;transition:background .1s,transform .1s}
.bu-btn small{display:block;font-weight:400;font-size:.8em;opacity:.8}.bu-btn:hover,.bu-btn.on{background:#f8c91a;color:#0e141b}.bu-btn:active{transform:scale(.985)}.bu-btn[disabled]{opacity:.42;pointer-events:none}
.bu-list{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:22em;max-width:34em}
.bu-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(6,10,14,.35),rgba(6,10,14,.78));pointer-events:auto}
@keyframes bu-in{from{opacity:0;translate:0 .6em}to{opacity:1;translate:0 0}}.bu-in{animation:bu-in .18s ease-out both}
@keyframes bu-pop{0%{scale:.8;opacity:0}60%{scale:1.05;opacity:1}100%{scale:1}}.bu-pop{animation:bu-pop .26s ease-out both}
`;
  let root = null; const el = (tag, cls, html, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined && html !== null) e.innerHTML = html; if (par) par.appendChild(e); return e; }; U.el = el;
  U.css = t => { const s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); return s; };
  const scale = () => { if (root) root.style.setProperty('--bk', Math.max(.55, Math.min(innerWidth / 1920, innerHeight / 1080) * (G.settings.uiScale || 1)) + 'px'); };
  const mount = () => { if (root) return root; U.css(CSS); root = el('div', 'bu-root', null, document.body); scale(); addEventListener('resize', scale); BY.on('setting:uiScale', scale); return root; }; U.root = mount;
  let hintEl = null; U.hints = l => { if (hintEl) { hintEl.remove(); hintEl = null; } if (!l) return; hintEl = el('div', 'bu-hints bu-in', l.map(h => '<span>' + [].concat(h[0]).map(cap).join('') + esc(h[1]) + '</span>').join(''), mount()); };

  /* ================= the mode ================= */
  const mouse = { x: -1, y: -1 }; U.mouse = mouse; let M = null, panels = [], oldCap = null;
  U.panel = (html, cls) => { const e = el('div', cls || 'bu-card', html, mount()); panels.push(e); return e; };
  U.canStart = () => !M && G.state === 'play' && L.state !== 'dead' && L.state !== 'down' && L.state !== 'vehicle' && !(BY.law && (BY.law.grabbed || BY.law.scene));
  U.mode = function (o) {
    if (!U.canStart() || (BY.ui.any() && !o.over)) return null; const m = M = U.act = o; m.t = 0; m.ended = false; m.name = o.name || 'use'; mount(); document.body.classList.add('bu-busy'); if (m.cam) BY.cam.shot(Object.assign({ dur: .55, ease: 'io' }, startShot(), { to: m.cam, dur: m.cam.dur || .55 }));
    BY.ui.open('use', { keepPointer: !!m.keepPointer }); if (m.hints) U.hints(m.hints); if (typeof m.cursor === 'string') document.body.style.cursor = m.cursor; oldCap = I.capture; I.capture = (c, e) => M === m && m.code && G.state === 'play' ? m.code(c, e) === true : false;
    m.end = why => { if (m.ended) return; m.ended = true; if (M === m) M = U.act = null; if (m.hid) for (const r of m.hid) r.visible = true; I.capture = oldCap; oldCap = null; if (m.cam && !m.keepCam) BY.cam.release(m.out === undefined ? .4 : m.out); U.hints(null); document.body.style.cursor = ''; document.body.classList.remove('bu-busy'); for (const p of panels) p.remove(); panels = []; if (BY.ui.is('use')) BY.ui.close('use'); if (m.onEnd) { try { m.onEnd(why); } catch (e) { G.report('mode end ' + m.name, e); } } BY.emit('use_mode', null, m.name, why); }; BY.emit('use_mode', m.name); return m;
  };
  /* somebody stands between the close-up camera and the thing: he is not drawn until the mode ends */
  const clearView = m => { const c = m.cam, l = BY.npc && BY.npc.all; if (!c || !l || !c.pos || !c.look) return; const [x, y, z] = c.pos, dx = c.look[0] - x, dy = c.look[1] - y, dz = c.look[2] - z, q = dx * dx + dz * dz || 1e-6; for (const n of l) { const r = n.human && n.human.root; if (!r || !r.visible || Math.abs(n.y + 1 - y) > 1.7) continue; const k = BY.sat(((n.x - x) * dx + (n.z - z) * dz) / q), px = x + dx * k, pz = z + dz * k; if (Math.hypot(n.x - px, n.z - pz) < .46) { r.visible = false; (m.hid || (m.hid = [])).push(r); } } };
  const startShot = () => { const c = BY.cam; return { pos: [c.pos.x, c.pos.y, c.pos.z], yaw: c.yaw / DEG, pitch: c.pitch / DEG, fov: c.fov }; }; U.camNow = startShot;
  U.glide = (to, sec) => BY.cam.shot(Object.assign(startShot(), { to, dur: sec || .5, ease: 'io' }));
  U.end = why => { if (M) M.end(why || 'end'); };
  const KEYS = ['ui_up', 'ui_down', 'ui_left', 'ui_right', 'ui_ok', 'ui_back', 'attack', 'aim', 'reload', 'jump', 'drop'];
  /* while the pause menu lies on top, the mouse belongs to it */ const live = () => M && G.state === 'play'; addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (live() && M.move) M.move(e.clientX, e.clientY, e); }, { passive: true });
  addEventListener('mousedown', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (live() && M.down && !(e.target && e.target.closest && e.target.closest('.bu-card,.bu-btn'))) { if (M.t > .12) M.down(e.clientX, e.clientY, e.button); } });
  addEventListener('mouseup', e => { if (M && M.up) M.up(e.clientX, e.clientY, e.button); }); addEventListener('wheel', e => { if (live() && M.wheel) M.wheel(Math.sign(e.deltaY)); }, { passive: true });
  U.click = (x, y, b) => { mouse.x = x; mouse.y = y; if (M && M.move) M.move(x, y); if (M && M.down) M.down(x, y, b || 0); if (M && M.up) M.up(x, y, b || 0); };
  BY.on('ui', (n, on) => { if (n === 'use' && !on && M) M.end('ui'); }); BY.on('state', s => { if (M && s !== 'play' && s !== 'pause') M.end('state'); }); BY.on('hurt', (n, o) => { if (M && M.hurt !== false && !(o && /scald|self|shock/.test(o.kind || '')) && !(n && /scald|self|shock/.test(n.kind || ''))) M.end('hurt'); }); BY.on('grab', () => { if (M) M.end('grab'); });

  /* a list of answers: the HUD's own when it exists */
  U.choice = function (title, list, o) {
    if (BY.hud && BY.hud.choice) { const p = safe(BY.hud, 'choice', list, Object.assign({ title }, o)); if (p) return p; }
    return new Promise(ok => { let i = Math.max(0, list.findIndex(q => !q.disabled)), res = null; const m = U.mode({ name: 'choice', over: true, hints: [['ui_ok', '選擇'], ['ui_back', '離開']], onEnd: () => ok(res), key(a) { if (a === 'ui_up' || a === 'ui_down') { const n = list.length; let k = i; for (let q = 0; q < n; q++) { k = (k + (a === 'ui_up' ? n - 1 : 1)) % n; if (!list[k].disabled) break; } i = k; paint(); } else if (a === 'ui_ok') take(i); else if (a === 'ui_back') m.end('back'); } }); if (!m) return ok(null); const c = U.panel('<h2>' + esc(title) + '</h2>', 'bu-card bu-list bu-in'), take = k => { if (list[k].disabled) return; res = list[k].value === undefined ? k : list[k].value; m.end('ok'); }; list.forEach((q, k) => { const b = el('button', 'bu-btn', esc(q.text) + (q.sub ? '<small>' + esc(q.sub) + '</small>' : ''), c); if (q.disabled) b.disabled = true; b.onmouseenter = () => { i = k; paint(); }; b.onclick = () => take(k); }); const paint = () => c.querySelectorAll('.bu-btn').forEach((b, k) => b.classList.toggle('on', k === i)); paint(); });
  };

  /* card with a list of actions beside the thing: {name, title, sub, body: html | () => html, list: () => [{t, s, off, fn(mode), icon}], cam, wide, center, update, onEnd, hints}.  fn returning true keeps the card open and redraws it */
  U.css(`.bu-menu{right:6%;top:50%;transform:translateY(-50%);width:21em;max-height:86vh;overflow:hidden auto;scrollbar-width:none}.bu-menu.c{right:auto;left:50%;transform:translate(-50%,-50%);width:26em}.bu-menu.w{width:30em}.bu-body{font-size:.88em;color:#d4dce3;line-height:1.55;margin:.2em 0 .55em}.bu-body b{color:#f8c91a}.bu-menu .bu-btn{display:flex;gap:.7em;align-items:center}.bu-menu .bu-btn img{width:2.3em;height:2.3em;margin:-.3em 0}.bu-menu .bu-btn span{flex:1}.bu-menu .bu-btn i{font:700 1em Bahnschrift,"Segoe UI",sans-serif;color:#f8c91a}.bu-menu .bu-btn.on i{color:#0e141b}`);
  U.menu = function (o) {
    let i = 0, L0 = []; const val = f => typeof f === 'function' ? f() : f; const m = U.mode({ name: o.name || 'menu', cam: o.cam, over: o.over, update: o.update, onEnd: o.onEnd, code: o.code, hurt: o.hurt, hints: o.hints || [['ui_ok', '選擇'], ['ui_back', '離開']], key(a) { if (m.busy) { return; } if (a === 'ui_up' || a === 'ui_down') { const n = L0.length; for (let q = 0; q < n; q++) { i = (i + (a === 'ui_up' ? n - 1 : 1)) % n; if (!L0[i].off) break; } U.ui('move'); mark(); } else if (a === 'ui_ok') take(i); else if (a === 'ui_back') { U.ui('back'); if (o.back && o.back(m) === true) { draw(); return; } m.end('back'); } else if (o.key && o.key(a, m) === true) draw(); } }); if (!m) return null;
    const c = U.panel('', 'bu-card bu-menu bu-in' + (o.center ? ' c' : '') + (o.wide ? ' w' : '')), take = k => { const q = L0[k]; if (!q || q.off || m.busy) { if (q && q.off) U.ui('error'); return; } U.ui('ok'); let r; try { r = q.fn ? q.fn(m) : undefined; } catch (e) { G.report('menu ' + o.name, e); } if (r === true) { if (!m.ended) draw(); } else if (!m.ended && !m.busy) m.end('ok'); };
    const mark = () => c.querySelectorAll('.bu-btn').forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); });
    const draw = m.refresh = () => { if (m.ended) return; L0 = (val(o.list) || []).filter(Boolean); if (!L0[i] || L0[i].off) i = Math.max(0, L0.findIndex(q => !q.off)); c.innerHTML = '<h2>' + (val(o.title) || '') + (o.sub ? '<small>' + val(o.sub) + '</small>' : '') + '</h2>' + (o.body ? '<div class="bu-body">' + val(o.body) + '</div>' : ''); L0.forEach((q, k) => { const b = el('button', 'bu-btn', (q.icon ? '<img src="' + q.icon + '">' : '') + '<span>' + q.t + (q.s ? '<small>' + q.s + '</small>' : '') + '</span>' + (q.r ? '<i>' + q.r + '</i>' : ''), c); if (q.off) b.disabled = true; b.onmouseenter = () => { if (!q.off && k !== i) { i = k; mark(); } }; b.onclick = () => { i = k; take(k); }; }); mark(); };
    m.card = c; m.list = () => L0; m.pick = k => { i = k; mark(); take(k); }; m.hide = on => { c.style.display = on ? 'none' : ''; U.hints(on ? null : o.hints || [['ui_ok', '選擇'], ['ui_back', '離開']]); }; draw(); return m;
  };
  /* moving part of a thing, if the level has one: dyn object named in the interactable or <id>_<name> */
  U.part = (it, n) => { const id = typeof it[n] === 'string' ? it[n] : it.id + '_' + n; return R.dyn && R.dyn.get && R.dyn.get(id) ? id : null; }; U.moved = {}; U.movePart = (it, n, o, sec) => { const id = U.part(it, n); if (!id) return null; U.moved[id] = 1; return R.move(id, o, sec || .5); };
  /* something thrown from the hands to a place of the machine */
  U.toss = (S, obj, to, sec) => S.of(new Promise(ok => { const e = BY.cam.pos, d = L.lookDir({}), a = { x: e.x + d.x * .35, y: e.y - .35, z: e.z + d.z * .35 }; U.scene(obj); const t = G.tween(sec || .5, k => { obj.position.set(BY.lerp(a.x, to.x, k), BY.lerp(a.y, to.y, k) + Math.sin(k * Math.PI) * .22, BY.lerp(a.z, to.z, k)); if (k >= 1) { U.gone(obj); ok(); } }, 'io'); S.onEnd(() => { t.stop(); U.gone(obj); }); }));

  /* ================= places on machines ================= */
  U.front = function (it) {
    if (it._front) return it._front; let b = null, bd = 1e9; const ry = it.ry || 0, nx = Math.sin(ry), nz = Math.cos(ry), y = it.y || 0;
    if (it.type !== 'sink' || true) for (const c of P.query(it.x - 1.2, it.z - 1.2, it.x + 1.2, it.z + 1.2)) {
      if (c.k !== 'box' || c.isDyn || c.hi - c.lo < .35 || c.lo > y + .3 || c.hi < y - .6 || c.hx > 2.2 || c.hz > 2.2) continue; const dx = it.x - c.x, dz = it.z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos, ex = Math.max(0, Math.abs(lx) - c.hx), ez = Math.max(0, Math.abs(lz) - c.hz), d = Math.hypot(ex, ez) + (c.hx * c.hz > 1.2 ? .25 : 0); if (d < bd) { bd = d; b = c; }
    }
    let f; if (b && bd < .9) { /* which side of the box looks our way? */ let best = -2, q = null; for (const [ax, az, hw, hd] of [[b.sin, b.cos, b.hx, b.hz], [-b.sin, -b.cos, b.hx, b.hz], [b.cos, -b.sin, b.hz, b.hx], [-b.cos, b.sin, b.hz, b.hx]]) { const k = ax * nx + az * nz; if (k > best) { best = k; q = [ax, az, hw, hd]; } } f = { x: b.x + q[0] * q[3], y: b.lo < .3 + Math.floor(y) ? b.lo : b.lo, z: b.z + q[1] * q[3], ry: Math.atan2(q[0], q[1]), w: q[2] * 2, d: q[3] * 2, h: b.hi - b.lo, c: b }; const g = P.groundAt(f.x + q[0] * .3, f.z + q[1] * .3, y + .4, .05); if (g && g.y < b.lo + .3) { f.h = b.hi - g.y; f.y = g.y; } }
    else { const g = P.groundAt(it.x + nx * .2, it.z + nz * .2, y + .3, .05); f = { x: it.x, y: g ? g.y : y - 1, z: it.z, ry, w: .8, d: .6, h: 1.8, c: null }; }
    f.nx = Math.sin(f.ry); f.nz = Math.cos(f.ry); return it._front = f;
  };
  U.at = (f, u, v, out) => ({ x: f.x + f.nz * u + f.nx * (out || 0), y: f.y + v, z: f.z - f.nx * u + f.nz * (out || 0) });
  /* how far the player stands in front of a thing (negative: behind it) */ U.side = it => (L.body.x - it.x) * Math.sin(it.ry || 0) + (L.body.z - it.z) * Math.cos(it.ry || 0);
  U.put = (o, f, u, v, out) => { o.position.set(f.x + f.nz * u + f.nx * (out || 0), f.y + v, f.z - f.nx * u + f.nz * (out || 0)); o.rotation.set(0, f.ry, 0); return o; };
  /* camera pose that shows the rectangle (centre u,v ; size w,h) of a face */
  const seen4 = (f, r, p) => { for (let i = 0; i < 4; i++) { const q = U.at(f, r.u + (i & 1 ? .4 : -.4) * r.w, r.v + (i & 2 ? .35 : -.35) * r.h, .04), x = p[0] - q.x, y = p[1] - q.y, z = p[2] - q.z, l = Math.hypot(x, y, z); if (P.ray(q.x, q.y, q.z, x / l, y / l, z / l, l - .03, { ignore: f.c, see: true })) return false; } return true; };
  U.view = function (f, r, o) { const a = view1(f, r, o); if (o && o.free === false || seen4(f, r, a.pos)) return a; /* a pillar or a wall in between: closer, then more from the side */ for (const k of [.85, .7, .58, .48]) for (const s of [0, 14, -14, 28, -28, 40, -40]) { const b = view1(f, r, Object.assign({}, o, { side: (o && o.side || 0) + s, near: k })); if (seen4(f, r, b.pos)) return b; } return a; };
  const view1 = function (f, r, o) {
    o = o || {}; const fov = o.fov || 42, t = Math.tan(fov * DEG / 2), asp = Math.max(1, innerWidth / innerHeight), use = 1 - Math.abs(o.shift || 0) * .9; let d = Math.max(r.h / 2 / t, r.w / 2 / (t * asp * use)) * (o.pad || 1.08); const c = U.at(f, r.u, r.v, .02), tilt = (o.tilt || 0) * DEG, side = (o.side || 0) * DEG; let ax = f.nx * Math.cos(side) + f.nz * Math.sin(side), az = f.nz * Math.cos(side) - f.nx * Math.sin(side); const up = Math.sin(tilt), k = Math.cos(tilt); ax *= k; az *= k; const q = P.ray(c.x, c.y, c.z, ax, up, az, d + .12, { ignore: f.c, see: true }); if (q && q.t < d + .12) d = Math.max(.45, q.t - .12); if (o.near) d *= o.near;
    const s = -(o.shift || 0) * 2 * d * t * asp * .5; /* shift > 0: the thing moves to the left, free place at the right */ const px = f.nz * -s, pz = f.nx * s; return { pos: [c.x + ax * d + px, c.y + up * d, c.z + az * d + pz], look: [c.x + px, c.y, c.z + pz], fov: o.near ? Math.min(76, 2 * Math.atan(t / o.near) / DEG) : d < .5 ? fov * 1.25 : fov };
  };
  /* view ray through a screen point, straight from BY.cam (independent of the renderer) */
  const V = { x: 0, y: 0, z: 0 }; U.ray = function (mx, my) { const c = BY.cam, t = Math.tan(c.fov * DEG / 2), a = innerWidth / innerHeight; let x = (mx / innerWidth * 2 - 1) * t * a, y = (1 - my / innerHeight * 2) * t, z = -1; const r = c.roll || 0, cr = Math.cos(r), sr = Math.sin(r), x1 = x * cr + y * sr, y1 = -x * sr + y * cr, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); V.x = x1 * cy - z2 * sy; V.y = y2; V.z = x1 * sy + z2 * cy; const l = Math.hypot(V.x, V.y, V.z); V.x /= l; V.y /= l; V.z /= l; return V; };
  U.hit = function (f, mx, my, out) { const v = U.ray(mx, my), c = BY.cam.pos, o = out || 0, k = v.x * f.nx + v.z * f.nz; if (k > -1e-4) return null; const t = ((f.x + f.nx * o - c.x) * f.nx + (f.z + f.nz * o - c.z) * f.nz) / k; if (t < 0) return null; const x = c.x + v.x * t - f.x, y = c.y + v.y * t - f.y, z = c.z + v.z * t - f.z; return { u: x * f.nz - z * f.nx, v: y, t }; };
  U.toScreen = function (x, y, z) { const c = BY.cam, dx = x - c.pos.x, dy = y - c.pos.y, dz = z - c.pos.z, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), x1 = dx * cy + dz * sy, z1 = -dx * sy + dz * cy, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), y2 = dy * cp + z1 * sp, z2 = -dy * sp + z1 * cp, r = c.roll || 0, x3 = x1 * Math.cos(r) - y2 * Math.sin(r), y3 = x1 * Math.sin(r) + y2 * Math.cos(r), t = Math.tan(c.fov * DEG / 2); return { front: z2 < -.02, x: (x3 / (-z2 * t * innerWidth / innerHeight) + 1) * innerWidth / 2, y: (1 - y3 / (-z2 * t)) * innerHeight / 2 }; };

  /* ---- small luminous things in the world ---- */
  const quad = new T.PlaneGeometry(1, 1);
  U.screen = function (w, h, px, py, o) { const c = document.createElement('canvas'); c.width = px; c.height = py; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t, transparent: !!(o && o.alpha), toneMapped: false, depthWrite: !(o && o.alpha) }), mesh = new T.Mesh(quad, m); mesh.scale.set(w, h, 1); mesh.name = 'use:screen'; return { mesh, g: c.getContext('2d'), c, up() { t.needsUpdate = true; }, free() { if (mesh.parent) mesh.parent.remove(mesh); t.dispose(); m.dispose(); } }; };
  U.glow = function (w, h, col, a, map) { const m = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: a === undefined ? .5 : a, blending: T.AdditiveBlending, depthWrite: false, map: map || null, toneMapped: false }), o = new T.Mesh(quad, m); o.scale.set(w, h, 1); o.renderOrder = 5; o.name = 'use:glow'; return o; };
  let soft = null; U.softMap = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); soft = new T.CanvasTexture(c); return soft; };
  let frameTex = null; U.frame = function (w, h, col) { if (!frameTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#fff'; g.shadowBlur = 10; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect(12, 12, 104, 104, 12); g.stroke(); g.stroke(); frameTex = new T.CanvasTexture(c); } return U.glow(w * 1.22, h * 1.22, col || 0xffd23c, 1, frameTex); };
  U.scene = o => { BY.gfx.scene.add(o); return o; }; U.gone = o => { if (o && o.parent) o.parent.remove(o); };

  U.steam = () => { const p = BY.gfx.particles; return p ? p.stream((p.types || []).indexOf('steam') >= 0 ? 'steam' : 'smoke') : null; };
  /* ---- small script helpers ---- */
  /* the hand holds the key: runs fn(k 0..1, dt) while the action is pressed ; -> true when sec were reached */
  U.whileHeld = async (S, action, sec, fn) => { let t = 0; await S.until(() => { if (!I.down(action) && !(action === 'interact' && I.down('ui_ok'))) return true; t += G.dt; if (fn) fn(Math.min(1, t / sec), G.dt); return t >= sec; }, sec + 1); return t >= sec; };
  /* black for a moment, fn in the dark (time skips, sleeping) */
  U.dark = async (S, fn, sec) => { const h = BY.hud && BY.hud.fade; S.onEnd(() => { if (h) safe(BY.hud, 'fade', 0, .4); }); if (h) { safe(BY.hud, 'fade', 1, .5); await S.wait(.55); } else if (BY.gfx.fx) { await S.of(new Promise(ok => { const w = G.tween(.5, k => { BY.gfx.fx.fade = k; if (k >= 1) ok(); }); S.onEnd(() => { w.stop(); BY.gfx.fx.fade = 0; }); })); } await fn(); await S.wait(sec || .5); if (h) safe(BY.hud, 'fade', 0, .7); else if (BY.gfx.fx) BY.gfx.fx.fade = 0; await S.wait(.3); };
  U.own = o => !!(BY.law && BY.law.ownRoom ? safe(BY.law, 'ownRoom', o.x, o.y, o.z) : true);
  /* a mission waits for somebody or something else right here: ordinary services step aside */
  U.quest = it => { const w = BY.missions && BY.missions.want; if (!w) return false; const p = w.npc || w.list && w.list[0] || null; return !!p && p !== it && !(w.test && U.safe(w, 'test', it)) && Math.hypot(p.x - it.x, p.z - it.z) < 3 && Math.abs(p.y - it.y) < 2.2; };
  U.once = {}; /* at most one running script per name. Inside a script wait for foreign promises with S.of(...): only then a new or loaded game can break it off */ U.script = (name, fn) => { const o = U.once[name]; if (o && !o.done && !o.cancelled) return null; return U.once[name] = G.run(fn, { name: 'use:' + name }); };
  /* what does not fit into the pockets any more must not hide the tap, the bin or the shelf behind it (only things that can be found again and again: weapons, dropped drinks and litter) */
  const weaponOf = p => { if (p._w !== undefined) return p._w; let b = null; const C = BY.combat, m = /^w_(.+)$/.exec(p.id || ''); if (m && C && C.weapons) for (const n in C.weapons) if (m[1].indexOf(n + '_') === 0 && (!b || n.length > b.length)) b = n; return p._w = b; };
  const full = p => { const w = weaponOf(p), C = BY.combat; if (w) return C.inv && C.inv[w] >= C.weapons[w].max; return /^(litter|vend)\d/.test(p.id || '') && BY.items && BY.items.D[p.item] && BY.items.room(p.item) < 1; };
  BY.use.on('pickup', { can: it => !it.pick || !full(it.pick) ? true : R.near(it.x, it.y, it.z, .7).some(q => q !== it && q.type !== 'pickup' && q.enabled) ? false : '帶不下了' });

  /* ================= people around ================= */
  U.people = (r, f) => { const l = BY.npc && BY.npc.all, b = L.body; if (!l) return []; const o = []; for (const n of l) { if (!n || n.down || n.gone || Math.abs(n.y - b.y) > 1.6) continue; const d = Math.hypot(n.x - b.x, n.z - b.z); if (d < r && (!f || f(n))) o.push([d, n]); } return o.sort((a, c) => a[0] - c[0]).map(q => q[1]); };
  U.say = (n, t, o) => { if (n && n.say) safe(n, 'say', t, Object.assign({ quiet: true, sec: Math.max(2, t.length * .22) }, o)); };
  const LINES = {
    stink: ['呃……什麼味道？', '同學，浴室在一樓後面。', '你是不是三天沒洗澡了……', '我先走了，你自己保重。', '有人的襪子死掉了嗎？', '窗戶開一下好嗎！'],
    fresh: ['哇，好香。哪一牌的？', '剛洗好澡齁。', '洗髮精借我聞一下。', '終於有人洗澡了。'],
    wet: ['你怎麼全身溼的？', '走廊會滑欸，擦一下啦。', '外面下雨喔？', '你掉進水池喔？', '吹風機在浴室旁邊啦。'],
    tired: ['你眼睛快閉上了。', '去睡啦，臉好白。', '熊貓欸。', '昨天又通宵？'],
    burp: ['……真豪邁。', '好聽，再來一首。', '同學！', '我聽到你剛剛喝了什麼。'],
    litter: ['欸，垃圾不要亂丟。', '回收桶就在那邊好嗎。', '阿姨掃地很辛苦欸。'],
    pajamas: ['睡衣很可愛欸。', '你從床上直接出來喔？', '現在幾點了你還穿睡衣。'],
    captain: ['學長好！……咦，你不是中隊長吧？', '那條紅帶子哪來的？', '嗨隊長～（笑）'],
    hawaii: ['度假喔？', '花襯衫！今天有派對？', '海灘在另外一邊。'],
    pe: ['要去打球喔？', '今天體育課？'], uniform: ['穿這麼正式，要面試？', '制服燙過的欸。'], hoodie: ['不熱嗎你？'],
    kick: ['機器跟你有仇喔？', '踹那邊比較有用，左下角。', '小聲一點啦！'], jackpot: ['掉兩罐？！分我一罐！', '你今天去買樂透。'],
    fire: ['哪裡！哪裡失火！', '又是誰按的啦！', '我穿拖鞋怎麼跑！'], noodle: ['好香……是泡麵！', '分我一口湯就好。', '宵夜之王來了。']
  }; U.LINES = LINES;
  let comT = 20; U.comment = function (kind, o) { o = o || {}; if (!o.force && comT > 0) return false; const l = LINES[kind]; if (!l) return false; const n = U.people(o.r || 3.6, q => q.role !== 'captain' && q.role !== 'officer' && !q.busy && q.state !== 'attack' && q.state !== 'flee')[0]; if (!n) return false; comT = o.force ? Math.max(comT, 12) : U.rnd(45, 90); if (n.look) safe(n, 'look', L); U.say(n, U.pick(l)); return true; };

  /* ================= needs ================= */
  const lim = BY.sat; let shown = {}, stT = 0;
  const status = (id, o) => { if (JSON.stringify(shown[id] || null) === JSON.stringify(o || null)) return; shown[id] = o; safe(BY.hud, 'status', id, o); };
  U.addEnergy = k => { const o = U.energy; U.energy = lim(U.energy + k); if (o < .16 && U.energy >= .16) U.toast('精神回來了。'); }; U.addClean = k => { U.clean = lim(U.clean + k); }; /* how wet the player is belongs to combat.js (water guns); without it a simple stand-in counts here */
  const cw = () => BY.combat && BY.combat.wet !== undefined ? BY.combat : null, wetTo = v => { const c = cw(); if (c) c.wet = v; U.wet = v; L.wet = v; };
  U.addWet = k => { const o = U.wet; wetTo(lim((cw() || U).wet + k)); if (o < .5 && U.wet >= .5) BY.emit('soaked'); }; U.dry = k => { const c = cw(); if (c && c.dry) { c.dry(k); wetTo(c.wet); } else wetTo(lim(U.wet - k)); };
  U.feed = E => { if (E.en) U.addEnergy(E.en); if (E.sta) L.sta = 1; if (E.buff) U.buff(E.buff, E.sec || 120); }; U.buff = (n, s) => { U.buffs[n] = Math.max(U.buffs[n] || 0, s); if (n === 'caf') U.toast('精神大好：跑得更久'); }; U.has = n => (U.buffs[n] || 0) > 0;
  const roofed = () => { const e = BY.cam.pos, h = P.ray(e.x, L.body.y + 1.9, e.z, 0, 1, .0001, 30, { noDyn: true }); return !!h; }; U.roofed = roofed;
  let slowT = 0, drip = 0, sneeze = 40, yawn = 60; const fit = () => G.state === 'play';
  /* once per second */
  const slow = function () {
    if (!fit()) return; const b = L.body; if (U.weather() === 'rain' && !roofed()) { if (BY.items && BY.items.has('umbrella')) { if (!U._umb) { U._umb = 1; U.toast('撐起摺疊傘'); } } else U.addWet(.04); } else { U._umb = 0; if (!cw() && U.wet > 0) U.dry(U.weather() === 'sunny' && !roofed() ? .012 : .0042); } if (cw()) { U.wet = cw().wet; L.wet = U.wet; }
    if (L.sprinting) { U.addClean(-.0009); U.addEnergy(-.0004); } U.smell = U.clean < .2 ? (.2 - U.clean) * 5 : 0;
    for (const k in U.buffs) if ((U.buffs[k] -= 1) <= 0) { delete U.buffs[k]; if (k === 'caf') U.toast('咖啡因退了'); }
    /* being clean and awake heals a little further than the general 50 */ if (U.clean > .7 && U.energy > .5 && L.hp > 0 && L.hp < 70 && !U.wanted()) L.heal(.5);
    comT -= 1; if (comT <= 0 && !M && !L.locked) { const o = G.flags.outfit; if (U.wet > .45) U.comment('wet'); else if (U.clean < .18) U.comment('stink'); else if (U.energy < .12) U.comment('tired'); else if (U.has('fresh') && Math.random() < .5) U.comment('fresh'); else if (o && LINES[o] && Math.random() < .25) U.comment(o); else comT = 6; }
    sneeze -= 1; if (sneeze <= 0) { sneeze = U.rnd(35, 80); if (U.wet > .55 && roofed()) { if (BY.audio) safe(BY.audio, 'voice', 'sneeze', {}); BY.cam.kick(-5, 0); L.noise = 1; U.toast('哈啾！頭髮要吹乾。'); } } yawn -= 1; if (yawn <= 0) { yawn = U.rnd(50, 110); if (U.energy < .13) { if (BY.audio) safe(BY.audio, 'voice', 'yawn', {}); if (!G.flags.tip_tired) { G.flags.tip_tired = 1; U.help('你很累，體力回得很慢。去{b:睡覺}，或喝點有咖啡因的。', 7); } } }
    if (!cw()) status('wet', U.wet > .3 ? { icon: 'drop', value: Math.round(U.wet * 10) / 10, color: '#6fc3f0', label: '濕' } : null); status('tired', U.energy < .14 ? { icon: 'moon', value: Math.max(.08, Math.round(U.energy * 20) / 20), color: '#b9a4f0', label: '累' } : null); status('smell', U.clean < .16 ? { icon: 'smell', value: 1 - Math.round(U.clean * 10) / 10, color: '#a8c060', label: '臭' } : null); status('caf', U.has('caf') ? { icon: 'bolt', value: Math.min(1, Math.ceil(U.buffs.caf / 15) * 15 / 150), color: '#f8c91a', label: '提神' } : null);
  };
  BY.on('minute', () => { U.energy = lim(U.energy - 1 / (17 * 60)); U.clean = lim(U.clean - 1 / (34 * 60)); }); BY.on('burp', () => U.comment('burp', { force: true })); BY.on('litter', () => { const n = U.people(5)[0]; if (n) { U.comment('litter', { force: true, r: 5 }); U.crime('litter', L.body, .5); } });
  BY.on('npc_bump', () => { U.addClean(-.002); }); BY.on('player_slip', k => { if (k !== 'soap') U.addWet(.12); U.addClean(-.03); });

  /* ================= system ================= */
  /* three.js leaves UNPACK_FLIP_Y switched on after every canvas picture (displays, televisions, labels); the engine then cannot upload its light volumes and the rooms turn grey. Switched off again once per frame */
  let gl0; G.system('uses_gl', 99, { always: true, update() { if (gl0 === undefined) { const r = BY.gfx && !BY.gfx.preview && BY.gfx.renderer; gl0 = r && r.getContext ? r.getContext() : null; } if (gl0) { gl0.pixelStorei(gl0.UNPACK_FLIP_Y_WEBGL, false); gl0.pixelStorei(gl0.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } } });
  U.busyWith = null; G.system('uses', 55, {
    init() { mount(); },
    reset() { if (M) M.end('reset'); U.energy = .85; U.clean = .8; wetTo(0); U.buffs = {}; U.smell = 0; comT = 25; for (const k in shown) safe(BY.hud, 'status', k, null); shown = {}; if (BY.items) BY.items.busy = false; U.hold(null); for (const it of R.uses) it._front = null; },
    save: () => ({ e: +U.energy.toFixed(3), c: +U.clean.toFixed(3), w: +U.wet.toFixed(3), b: U.buffs }), load(o) { U.energy = o.e === undefined ? .8 : o.e; U.clean = o.c === undefined ? .8 : o.c; wetTo(o.w || 0); U.buffs = o.b || {}; },
    update(dt) {
      if (M) { const m = M; m.t += dt; if (m.cam && (m.cv = (m.cv || 0) - dt) <= 0) { m.cv = .2; clearView(m); } if (m.key) for (const a of KEYS) { if (M !== m) break; if (I.pressed(a) && m.t > .1) { m.key(a); if (a === 'ui_ok') break; } } if (M === m && m.update) { try { m.update(dt); } catch (e) { G.report('mode ' + m.name, e); m.end('error'); } } }
      if (!dt) return; if (fallback()) fpTick(dt); if (U.has('caf') && L.sta < 1 && !L.sprinting) L.sta = Math.min(1, L.sta + dt * .09); else if (U.has('caf') && L.sprinting) L.sta = Math.min(1, L.sta + dt * .035); if (U.energy < .12 && L.sta > .6) L.sta = Math.max(.6, L.sta - dt * .2);
      slowT += dt; if (slowT >= 1) { slowT -= 1; slow(); }
      if (U.wet > .35 && L.body.onGround && G.state === 'play') { drip -= dt * U.wet * (L.speed > .5 ? 2 : 1); if (drip <= 0) { drip = 1.1; const b = L.body; BY.gfx.particles && BY.gfx.particles.burst('water', [b.x + U.rnd(-.15, .15), b.y + .9, b.z + U.rnd(-.15, .15)], [0, -1, 0], 2); if (BY.gfx.decal && Math.random() < .5) BY.gfx.decal({ pos: [b.x, b.y + .004, b.z], normal: [0, 1, 0], size: .16 + Math.random() * .1, life: 25 }); if (Math.random() < .3) U.snd('drip', { x: b.x, y: b.y, z: b.z }, { vol: .25 }); } }
    }
  });
})();
