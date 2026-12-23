/* 碧苑 — keyboard, mouse, gamepad. Game code asks for actions, never for keys.
   BY.input.down('sprint')  held      .pressed('interact')  went down this frame      .released(...)      .axis {x,y} movement -1..1      .look {x,y} radians this frame      .wheel
   BY.input.capture = fn(code) -> true : a menu/phone swallows key presses.   .mode 'game' | 'ui'   .lock() / .unlock() pointer lock   .locked */
(function () {
  'use strict';
  const BY = window.BY, I = BY.input = { axis: { x: 0, y: 0 }, look: { x: 0, y: 0 }, wheel: 0, mode: 'ui', locked: false, capture: null, sens: 1, invertY: false, pad: null, usingPad: false, stick: { x: 0, y: 0 } };
  /* phones and tablets: js/game/touch.js draws the buttons ; ?touch=1 | 0 forces it */
  I.touch = (t => t !== null ? t !== '0' : (navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer: coarse)').matches)(new URLSearchParams(location.search).get('touch')); I.addLook = (x, y) => { mx += x; my += y; };
  const D = I.defaults = {
    fwd: ['KeyW'], back: ['KeyS'], left: ['KeyA'], right: ['KeyD'], jump: ['Space'], sprint: ['ShiftLeft', 'ShiftRight'], crouch: ['KeyC', 'ControlLeft'], interact: ['KeyE'], vehicle: ['KeyF'], attack: ['Mouse0'], aim: ['Mouse2'],
    reload: ['KeyR'], wheel: ['Tab', 'KeyQ'], phone: ['ArrowUp', 'KeyT'], flash: ['KeyL'], horn: ['KeyH'], map: ['KeyM'], pause: ['Escape', 'KeyP'], look_back: ['KeyB'], drop: ['KeyG'], whistle: ['KeyV'], camera: ['F2'],
    w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], w4: ['Digit4'], w5: ['Digit5'], w6: ['Digit6'], w7: ['Digit7'], w8: ['Digit8'], w9: ['Digit9'], ui_up: ['ArrowUp', 'KeyW'], ui_down: ['ArrowDown', 'KeyS'], ui_left: ['ArrowLeft', 'KeyA'], ui_right: ['ArrowRight', 'KeyD'], ui_ok: ['Enter', 'Space', 'KeyE'], ui_back: ['Escape', 'Backspace']
  };
  const PAD = { jump: 0, crouch: 1, interact: 2, vehicle: 3, wheel: 4, look_back: 5, aim: 6, attack: 7, map: 8, pause: 9, sprint: 10, flash: 11, phone: 12, horn: 13, w1: 14, w2: 15, ui_ok: 0, ui_back: 1, ui_up: 12, ui_down: 13, ui_left: 14, ui_right: 15 };
  I.bind = JSON.parse(JSON.stringify(D)); const held = {}, hit = {}, rel = {}; let padNow = [], padOld = []; let mx = 0, my = 0, wh = 0, el = null;
  const press = c => { if (!held[c]) hit[c] = 1; held[c] = 1; }, release = c => { if (held[c]) rel[c] = 1; held[c] = 0; };
  I.init = function (canvas) {
    el = canvas;
    addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'F2' || (e.code === 'KeyF' && !e.ctrlKey)) e.preventDefault(); if (e.repeat) return; I.usingPad = false; if (I.capture && I.capture(e.code, e)) return; press(e.code); });
    addEventListener('keyup', e => release(e.code)); addEventListener('blur', () => { for (const k in held) release(k); });
    addEventListener('mousedown', e => { if (I.locked || I.mode === 'game') press('Mouse' + e.button); }); addEventListener('mouseup', e => release('Mouse' + e.button)); addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('mousemove', e => { if (!I.locked && !I.free) return; const x = e.movementX || 0, y = e.movementY || 0; if (Math.abs(x) > 400 || Math.abs(y) > 400) return; mx += x; my += y; });
    addEventListener('wheel', e => { wh += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === el; if (was && !I.locked) BY.emit('pointer_unlocked'); if (I.locked) BY.emit('pointer_locked'); });
    document.addEventListener('pointerlockerror', () => { I.free = true; BY.emit('pointer_error'); });
  };
  I.lock = function () { if (!el || I.locked) return; if (I.touch) { I.free = true; return; } try { const p = el.requestPointerLock({ unadjustedMovement: false }); if (p && p.catch) p.catch(() => { I.free = true; }); } catch (e) { I.free = true; } };
  I.unlock = function () { try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { } };
  const any = (m, a) => { const l = I.bind[a]; if (l) for (const c of l) if (m[c]) return true; return false; };
  I.down = a => any(held, a) || !!(padNow[PAD[a]]); I.pressed = a => any(hit, a) || !!(padNow[PAD[a]] && !padOld[PAD[a]]); I.released = a => any(rel, a) || !!(!padNow[PAD[a]] && padOld[PAD[a]]);
  /* call once at the start of every frame, end() at its end */
  I.poll = function (dt) {
    padOld = padNow; padNow = []; let gx = 0, gy = 0, rx = 0, ry = 0; let g = null; try { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of l) if (p && p.connected && p.mapping === 'standard') { g = p; break; } } catch (e) { }
    I.pad = g; if (g) { const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; gx = dz(g.axes[0]); gy = -dz(g.axes[1]); rx = dz(g.axes[2]); ry = dz(g.axes[3]); padNow = g.buttons.map(b => b.pressed || b.value > .4); if (gx || gy || rx || ry || padNow.some(v => v)) I.usingPad = true; }
    let x = (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0) + gx + I.stick.x, y = (I.down('fwd') ? 1 : 0) - (I.down('back') ? 1 : 0) + gy + I.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.axis.x = x; I.axis.y = y;
    const s = .0021 * I.sens; I.look.x = mx * s + rx * Math.abs(rx) * 2.8 * dt * I.sens; I.look.y = (my * s + ry * Math.abs(ry) * 2.0 * dt * I.sens) * (I.invertY ? -1 : 1); I.wheel = wh; mx = my = wh = 0;
  };
  I.end = function () { for (const k in hit) delete hit[k]; for (const k in rel) delete rel[k]; };
  I.clear = function () { for (const k in held) held[k] = 0; I.end(); mx = my = wh = 0; };
  /* tests: BY.input.sim('fwd', true) */
  I.sim = (a, on) => { const c = I.bind[a][0]; if (on) press(c); else release(c); };
  I.keyName = a => { const c = (I.bind[a] || [''])[0]; return { Mouse0: '左鍵', Mouse2: '右鍵', Space: '空白鍵', ShiftLeft: 'Shift', Tab: 'Tab', ArrowUp: '↑', Escape: 'Esc', ControlLeft: 'Ctrl', Enter: 'Enter' }[c] || c.replace(/^Key|^Digit/, ''); };
})();
