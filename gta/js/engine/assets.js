/* 碧苑 engine — BY.assets: the only way the game loads files, because it has to run from three places:
     http(s) and the claude.ai artifact sandbox  → fetch()
     file:// (double click on index.html)        → browsers forbid fetch there; the same file exists as <name>.js next to it and contains
                                                   BY.assets.put('<name>', '<base64>')   (written by  tools/pack.ps1 -Offline)
   Names are relative to the web root: 'data/world.bin', 'tex/x.jpg', 'audio/step1.mp3'.

     await BY.assets.bin(name [,onBytes(loaded,total)])  → ArrayBuffer
     await BY.assets.image(name)                         → ImageBitmap (HTMLImageElement in old browsers); never taints a WebGL texture
     await BY.assets.json(name)                          → parsed JSON
     BY.assets.url(name)                                 → address for <img>, <audio> …
     BY.assets.onProgress = (name, loaded, total) => {}  → called while anything loads */
(function () {
  'use strict';
  const BY = window.BY, embedded = {}, waiting = {}; let mode = window.location.protocol === 'file:' ? 'script' : 'fetch';
  const A = BY.assets = { base: '', onProgress: null };

  /* called by the generated <name>.js files */
  A.put = function (name, b64) { embedded[name] = b64; if (waiting[name]) { waiting[name](); delete waiting[name]; } };
  A.has = name => embedded[name] !== undefined;

  const decode = function (b64) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64).buffer;
    const n = b64.length, pad = b64[n - 2] === '=' ? 2 : b64[n - 1] === '=' ? 1 : 0, out = new Uint8Array(n / 4 * 3 - pad), step = 65536; let o = 0;
    for (let i = 0; i < n; i += step) { const s = atob(b64.slice(i, i + step)); for (let j = 0; j < s.length; j++) out[o++] = s.charCodeAt(j); } return out.buffer;
  };
  const viaScript = name => new Promise((ok, no) => {
    if (embedded[name] !== undefined) return ok(); const s = document.createElement('script'); s.src = A.base + name + '.js'; s.onerror = () => no(new Error('asset missing: ' + name + ' (offline copy ' + name + '.js not found)'));
    waiting[name] = () => { s.remove(); ok(); }; s.onload = () => { if (embedded[name] === undefined) no(new Error('asset script without data: ' + name)); }; document.head.appendChild(s);
  });
  const progress = (name, a, b, cb) => { if (cb) cb(a, b); if (A.onProgress) A.onProgress(name, a, b); };

  A.bin = async function (name, onBytes) {
    if (mode === 'fetch' && embedded[name] === undefined) {
      let r = null; try { r = await fetch(A.base + name); } catch (e) { r = null; }
      if (r && r.ok) {
        const total = +r.headers.get('Content-Length') || 0; if (!r.body || !(onBytes || A.onProgress)) return r.arrayBuffer();
        const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const q = await rd.read(); if (q.done) break; parts.push(q.value); n += q.value.length; progress(name, n, Math.max(total, n), onBytes); }
        const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
      }
      if (r && window.location.protocol !== 'file:') { try { await viaScript(name); } catch (e) { throw new Error('asset missing: ' + name + ' (HTTP ' + r.status + ')'); } } else await viaScript(name);
    } else await viaScript(name);
    const b = decode(embedded[name]); embedded[name] = undefined; delete embedded[name]; progress(name, b.byteLength, b.byteLength, onBytes); return b;
  };

  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' };
  /* picture bytes → ImageBitmap. flipY: first row at the bottom (OpenGL). Colours are taken as they are (no colour management, no premultiplied alpha) */
  A.decodeImage = async function (bytes, type, flipY) {
    const blob = new Blob([bytes], { type: type || 'image/webp' });
    if (window.createImageBitmap) { try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flipY ? 'flipY' : 'from-image' }); } catch (e) { /* older browser: options unknown */ } }
    const im = new Image(), u = URL.createObjectURL(blob); im.src = u; await im.decode(); URL.revokeObjectURL(u); return im;
  };
  A.image = async (name, o) => A.decodeImage(await A.bin(name), TYPES[name.split('.').pop().toLowerCase()], o && o.flipY);
  A.json = async name => JSON.parse(new TextDecoder().decode(await A.bin(name)));
  A.url = name => A.base + name;
})();
