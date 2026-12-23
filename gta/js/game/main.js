/* 碧苑 — boot and main loop. (owner: main)
   URL parameters for development: gfx=preview  start=1 (skip title)  at=<mark>|x,y,z[,yawDeg]  hour=22.5  mission=<id>  money=5000  god=1  crowd=0  clock=0 (time stands still)  mute=1
   BY.ui.open(name) / .close(name)   a panel that needs the mouse (phone, menus, dialogue choices): releases the pointer, locks the player ; .is(name) .any()
   events: 'ready' (everything loaded), 'start' (a game begins), 'pause' (bool) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, q = BY.q; let running = false, canvas, err = 0;
  /* ---- panels that take the mouse ---- */
  const open = new Set(); BY.ui = {
    open(n, o) { if (open.has(n)) return; open.add(n); BY.input.clear(); BY.player.lock('ui:' + n, { look: false }); if (!(o && o.keepPointer)) { BY.input.mode = 'ui'; BY.input.unlock(); } BY.emit('ui', n, true); },
    close(n) { if (!open.delete(n)) return; BY.player.unlock('ui:' + n); BY.input.clear(); if (!open.size && G.state !== 'title') { BY.input.mode = 'game'; BY.input.lock(); } BY.emit('ui', n, false); },
    is: n => open.has(n), any: () => open.size > 0, closeAll() { for (const n of [...open]) BY.ui.close(n); }
  };
  /* ---- pause ---- */
  let before = 'play'; G.pause = on => { if (on && (G.state === 'play' || G.state === 'cutscene')) { before = G.state; G.setState('pause'); BY.input.mode = 'ui'; BY.input.unlock(); BY.emit('pause', true); } else if (!on && G.state === 'pause') { G.setState(before); BY.input.clear(); if (!open.size) { BY.input.mode = 'game'; BY.input.lock(); } BY.emit('pause', false); } };
  /* ---- start / continue ---- */
  BY.startGame = function (slot) { BY.ui.closeAll(); let ok = false; if (slot) ok = G.load(slot); if (!ok) G.reset(); G.setState('play'); BY.input.mode = 'game'; BY.input.clear(); BY.input.lock(); BY.emit('start', ok ? slot : null); return ok; };
  BY.toTitle = function () { G.cancelAll(); BY.ui.closeAll(); G.setState('title'); BY.input.mode = 'ui'; BY.input.unlock(); BY.emit('title'); };

  let last = 0; const frame = now => {
    if (!running) return; requestAnimationFrame(frame); const dt = Math.min(.1, Math.max(.0005, (now - last) / 1000)); last = now;
    try { BY.input.poll(dt); if (G.state === 'play' && BY.input.pressed('pause') && !open.size) G.pause(true); G.update(dt); BY.gfx.setHour(G.hour); BY.gfx.render(dt); BY.input.end(); } catch (e) { if (err++ < 5) console.error('[loop] ' + (e.stack || e)); }
  };
  /* fixed-step driver for tests: BY.step(seconds[, dt]) runs the game without waiting for the display; render once at the end */
  BY.step = function (sec, dt) { dt = dt || 1 / 60; for (let t = 0; t < sec - 1e-6; t += dt) { BY.input.poll(dt); G.update(dt); BY.input.end(); } BY.gfx.setHour(G.hour); BY.gfx.render(dt); return Promise.resolve(); };
  /* scripts inside the game continue in microtasks: stepAsync lets them run between frames */
  BY.stepAsync = async function (sec, dt) { dt = dt || 1 / 30; let n = 0; for (let t = 0; t < sec - 1e-6; t += dt) { BY.input.poll(dt); G.update(dt); BY.input.end(); await null; await null; await null; if (++n % 40 === 0) await new Promise(k => setTimeout(k, 0)); } BY.gfx.setHour(G.hour); BY.gfx.render(dt); };

  BY.boot = async function (o) {
    o = o || {}; const say = (k, t) => { BY.emit('loading', k, t); }; canvas = document.getElementById('c'); if (q.get('gfx') === 'preview' || !BY.gfx) BY.gfx = BY.gfxPreview;
    try {
      say(0, '啟動繪圖引擎'); await BY.gfx.init(canvas, { quality: q.get('quality') || (BY.input.touch && G.settings.quality === 'auto' ? 'low' : G.settings.quality) }); addEventListener('resize', () => BY.gfx.resize()); BY.input.init(canvas); BY.input.sens = G.settings.sens; BY.input.invertY = G.settings.invertY;
      await BY.gfx.loadWorld((k, t) => say(.05 + k * .8, t)); { const M = BY.gfx.meta || {}; if (!BY.SHELL && M.shell) BY.SHELL = M.shell; if (M.openRooms) BY.OPEN_ROOMS = Object.assign(BY.OPEN_ROOMS || {}, M.openRooms); } say(.86, '安排住宿生'); BY.rt.init(BY.gfx.meta); await G.init((k, n) => say(.86 + k * .13, n)); say(1, '完成');
    } catch (e) { console.error(e.stack || e); window.__fail = String(e); BY.emit('load_failed', e); return; }
    BY.on('setting', (k, v) => { if (k === 'sens') BY.input.sens = v; if (k === 'invertY') BY.input.invertY = v; if (k === 'quality') BY.gfx.setQuality(v); });
    BY.on('pointer_unlocked', () => { if (G.state === 'play' && !open.size && !o.noAutoPause && q.get('start') === null) G.pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && q.get('start') === null) G.pause(true); });
    canvas.addEventListener('click', () => { if (G.state === 'play' && !open.size) BY.input.lock(); });
    G.setState('title'); G.reset(); BY.emit('ready');
    if (q.get('start') !== null) { BY.startGame(null); dev(); } else BY.emit('title');
    running = true; last = performance.now(); if (q.get('loop') !== '0') requestAnimationFrame(frame); else { await BY.step(.05); } window.__ready = true;
  };
  function dev() { const at = q.get('at'); if (q.get('hour')) G.setHour(+q.get('hour')); if (q.get('clock') === '0') G.clockStop = 1; if (q.get('money')) G.money = +q.get('money'); if (q.get('god')) BY.player.god = true; if (at) { const m = BY.rt.mark(at); if (m) BY.player.teleport(m); else { const a = at.split(',').map(Number); if (a.length >= 3) BY.player.teleport({ x: a[0], y: a[1], z: a[2], yaw: (a[3] || 0) * Math.PI / 180 }); } if (q.get('pitch')) BY.player.pitch = +q.get('pitch') * Math.PI / 180; } if (q.get('mission')) BY.emit('dev_mission', q.get('mission')); }
})();
