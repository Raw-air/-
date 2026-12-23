/* 碧苑 — fingers instead of keyboard and mouse. (owner: main)
   Works by itself on phones and tablets ; ?touch=1 / ?touch=0 forces it. BY.input.touch = true while it is in use.
   Left half: a stick that appears under the thumb (pushed to its rim = run). Right half: look around. Buttons send the keys of BY.input.bind, so the rest of the game knows nothing of all this.
   In panels, phone and cut-scenes a cross with 確定 and 返回 takes the place of the stick ; panels can be tapped directly as well.
   ?app=1 (opened from the dormitory app): the title and the pause menu get a way back. */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, I = BY.input, q = BY.q, mm = s => { try { return matchMedia(s).matches; } catch (e) { return false; } };
  const app = q.get('app') !== null; if (!I.touch && !app) return;
  const css = `
#tc{position:fixed;inset:0;z-index:60;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif;--g:max(12px,env(safe-area-inset-right));--l:max(12px,env(safe-area-inset-left));--d:max(12px,env(safe-area-inset-bottom))}
#tc .z{position:absolute;inset:0;touch-action:none}#tc.play .z{pointer-events:auto}
#tc button{position:absolute;box-sizing:border-box;width:52px;height:52px;margin:0;padding:0;border:1.5px solid rgba(244,240,228,.5);border-radius:50%;background:rgba(14,20,27,.42);color:#f4f0e4;font:700 14px/1.1 inherit;font-family:inherit;text-shadow:0 1px 2px #000;touch-action:none;display:none;-webkit-tap-highlight-color:transparent}
#tc button.on{background:rgba(248,201,26,.85);color:#0e141b;text-shadow:none}#tc button.hot{border-color:#f8c91a;box-shadow:0 0 0 3px rgba(248,201,26,.35)}
#tc.play .p,#tc.nav .n,#tc.cut .k{display:block;pointer-events:auto}#tc.play:not(.car) .c,#tc.play.car .w{display:none}
#tc .st{position:absolute;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;border:2px solid rgba(244,240,228,.35);background:rgba(14,20,27,.25);display:none}#tc .st i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:rgba(244,240,228,.55)}#tc .st.run i{background:#f8c91a}
#tc .back{display:none;right:var(--g);bottom:var(--d);width:auto;height:40px;padding:0 16px;border-radius:20px;background:rgba(14,20,27,.75);pointer-events:auto}#tc.home .back{display:block}
#tc .turn{position:absolute;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);padding:9px 16px;border-radius:19px;background:#f8c91a;color:#0e141b;font-weight:700;font-size:14px;white-space:nowrap;display:none}
@media (orientation:portrait){#tc.touch .turn{display:block}#tc.touch.home .turn{top:34%}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'tc'; if (I.touch) root.classList.add('touch'); const add = (tag, cls, txt, par) => { const e = document.createElement(tag); e.className = cls || ''; if (txt) e.textContent = txt; (par || root).appendChild(e); return e; };
  if (app) { const b = add('button', 'back', '‹ 回碧苑宿舍'); b.type = 'button'; b.onclick = () => { location.href = '../'; }; }
  document.body.appendChild(root);
  const homeTick = () => { const v = BY.menu && BY.menu.view, h = app && (v === 'gate' || v === 'title' || v === 'pause' || !!window.__fail); root.classList.toggle('home', h); };
  if (!I.touch) { setInterval(homeTick, 300); return; }

  add('div', 'turn', '手機轉橫的比較好玩'); const zone = add('div', 'z'), stick = add('div', 'st'), knob = add('i', '', '', stick);
  const key = (code, on) => document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true }));
  const mouse = (b, on) => document.body.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2 }));
  const send = (c, on) => { const m = /^Mouse(\d)$/.exec(c); if (m) mouse(+m[1], on); else key(c, on); };
  const held = new Map();          /* code -> how many fingers hold it */ const hold = (c, on) => { const n = held.get(c) || 0; if (on) { held.set(c, n + 1); if (!n) send(c, true); } else if (n) { held.set(c, n - 1); if (n === 1) send(c, false); } };
  const LOOK = 2.7, btns = []; let hot = null;
  /* o.toggle: a tap switches it on, the next one off.  o.look: the finger may wander and turns the head meanwhile */
  const btn = (cls, txt, act, pos, o) => {
    o = o || {}; const b = add('button', cls, txt); b.type = 'button'; b.style.cssText = pos; let id = null, x = 0, y = 0, code = null; const B = { b, off() { if (code) { hold(code, false); code = null; } id = null; b.classList.remove('on'); } }; btns.push(B);
    const codes = () => /^(Key|Arrow|Enter|Escape|Mouse|Back)/.test(act) ? act : (I.bind[act] || [''])[0];
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; if (o.toggle && code) { B.off(); return; } id = e.pointerId; x = e.clientX; y = e.clientY; try { b.setPointerCapture(id); } catch (er) { } code = codes(); hold(code, true); b.classList.add('on'); });
    b.addEventListener('pointermove', e => { if (e.pointerId !== id || !o.look) return; I.addLook((e.clientX - x) * LOOK, (e.clientY - y) * LOOK); x = e.clientX; y = e.clientY; });
    const up = e => { if (e.pointerId !== id) return; id = null; if (!o.toggle) B.off(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); return b;
  };
  const R = (r, b) => `right:calc(var(--g) + ${r}px);bottom:calc(var(--d) + ${b}px)`, T = r => `right:calc(var(--g) + ${r + 118}px);top:max(12px,env(safe-area-inset-top))`, S = 'width:44px;height:44px;font-size:12px;', L = (l, b) => `left:calc(var(--l) + ${l}px);bottom:calc(var(--d) + ${b}px)`;
  btn('p w', '打', 'attack', R(8, 74) + ';width:68px;height:68px;font-size:18px', { look: true }); btn('p w', '跳', 'jump', R(8, 8)); const use = btn('p', '互動', 'interact', R(88, 66) + ';width:62px;height:62px', { look: true });
  btn('p w', '蹲', 'crouch', R(70, 0), { toggle: true }); btn('p w', '瞄準', 'aim', R(8, 152), { toggle: true }); btn('p', '上車', 'vehicle', R(132, 6)); btn('p w', '道具', 'wheel', R(72, 140), { look: true });
  btn('p c', '煞車', 'jump', R(8, 74) + ';width:68px;height:68px'); btn('p c', '喇叭', 'horn', R(8, 8));
  btn('p', '選單', 'pause', S + T(0)); btn('p', '手機', 'KeyT', S + T(52)); btn('p', '地圖', 'map', S + T(104)); btn('p', '手電', 'flash', S + T(156));
  btn('k', '下一句', 'KeyE', R(8, 40) + ';width:76px;height:76px;font-size:15px'); btn('n', '▲', 'ArrowUp', L(54, 108)); btn('n', '▼', 'ArrowDown', L(54, 0)); btn('n', '◀', 'ArrowLeft', L(0, 54)); btn('n', '▶', 'ArrowRight', L(108, 54)); btn('n', '確定', 'Enter', L(54, 54)); btn('n', '返回', 'Escape', L(172, 0)); btn('n', '互動', 'KeyE', L(172, 60));

  /* ---- stick and look ---- */
  let sid = null, sx = 0, sy = 0, run = false; const looks = new Map(); const rest = () => { sid = null; I.stick.x = I.stick.y = 0; if (run) { hold('ShiftLeft', false); run = false; } stick.style.display = 'none'; stick.classList.remove('run'); };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch (er) { } if (sid === null && e.clientX < innerWidth * .42) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.cssText = `display:block;left:${sx}px;top:${sy}px`; knob.style.transform = ''; } else looks.set(e.pointerId, [e.clientX, e.clientY]); });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId === sid) { let x = e.clientX - sx, y = e.clientY - sy; const l = Math.hypot(x, y), m = 48; if (l > m) { x *= m / l; y *= m / l; } knob.style.transform = `translate(${x}px,${y}px)`; const k = l < 7 ? 0 : 1 / m; I.stick.x = x * k; I.stick.y = -y * k; const r = l > 62 && y < 0; if (r !== run) { run = r; hold('ShiftLeft', r); stick.classList.toggle('run', r); } return; }
    const p = looks.get(e.pointerId); if (!p) return; I.addLook((e.clientX - p[0]) * LOOK, (e.clientY - p[1]) * LOOK); p[0] = e.clientX; p[1] = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel']) zone.addEventListener(n, e => { if (e.pointerId === sid) rest(); looks.delete(e.pointerId); });
  /* no zooming, no bounce, no selection */ for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('.bu-card,.scr,[data-scroll]')) && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  /* a finger drawn over a panel counts as a moving mouse */ document.addEventListener('touchmove', e => { if (root.contains(e.target)) return; const t = e.touches[0]; if (t) document.body.dispatchEvent(new MouseEvent('mousemove', { clientX: t.clientX, clientY: t.clientY, bubbles: true })); }, { passive: true });

  /* ---- which set of buttons ---- */
  let was = ''; const tick = () => {
    homeTick(); const phone = BY.phone && (BY.phone.isOpen || (BY.uikit && BY.uikit.phoneBusy)), s = G.state, set = s === 'play' && !BY.ui.any() && !phone ? 'play' : s === 'cutscene' && !BY.ui.any() && !phone ? 'cut' : s === 'play' || s === 'cutscene' ? 'nav' : '';
    if (set !== was) { was = set; for (const b of btns) b.off(); rest(); looks.clear(); root.classList.toggle('play', set === 'play'); root.classList.toggle('nav', set === 'nav'); root.classList.toggle('cut', set === 'cut'); }
    root.classList.toggle('car', !!(BY.player && BY.player.state === 'vehicle')); const h = !!(BY.rt && BY.rt.focus); if (h !== hot) { hot = h; use.classList.toggle('hot', h); }
  }; setInterval(tick, 100);
  /* full screen and landscape need a tap ; browsers that cannot do it say no quietly */
  BY.on('start', () => { try { const d = document.documentElement, f = document.fullscreenElement ? null : d.requestFullscreen && d.requestFullscreen({ navigationUI: 'hide' }), turn = () => { try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => { }); } catch (e) { } }; if (f && f.then) f.then(turn, turn); else turn(); } catch (e) { } });
})();
