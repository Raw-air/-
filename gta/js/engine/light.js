/* 碧苑 engine 3/10 — light state: hour and weather → weights of the three baked layers, lamp switches per zone, probe grid on the CPU.
   All numbers are radiances relative to the sky at overcast noon (= 1).
   Probe light is kept in "irradiance form": light on a surface with normal n = w + x·n.x + y·n.y + z·n.z, per colour channel → 12 floats [rx,ry,rz,rw, gx,…, bx,…]. */
(function () {
  'use strict';
  const BY = window.BY;

  /* hour, sky layer rgb, sun layer rgb, automatic lamps 0..1. Between the rows: smooth interpolation */
  const DAY = [
    [0.0, .0045, .0060, .0105, .0040, .0052, .0085, 1],
    [4.9, .0045, .0060, .0105, .0040, .0052, .0085, 1],
    [5.5, .030, .036, .060, 0, 0, 0, 1],
    [6.1, .16, .155, .19, .10, .045, .02, 1],
    [6.7, .42, .40, .43, .42, .25, .13, .3],
    [8.0, .82, .82, .84, .85, .72, .55, 0],
    [10., 1.0, 1.0, 1.0, 1.0, .96, .90, 0],
    [14., 1.0, 1.0, 1.0, 1.0, .96, .90, 0],
    [16., .86, .84, .83, .92, .80, .62, 0],
    [17.1, .52, .47, .46, .62, .38, .19, .2],
    [17.8, .22, .185, .215, .22, .09, .035, 1],
    [18.5, .055, .054, .088, 0, 0, 0, 1],
    [19.3, .0070, .0088, .0155, 0, 0, 0, 1],
    [20.5, .0045, .0060, .0105, .0040, .0052, .0085, 1],
    [24., .0045, .0060, .0105, .0040, .0052, .0085, 1]
  ];
  /* weather: factors for sky and sun layer, haze density per metre, wetness of the ground, amount of rain, share of the clear-sky picture */
  const WEATHER = {
    overcast: { sky: [1, 1, 1], sun: .22, haze: .0022, wet: 0, rain: 0, clear: 0 },            // the day of the video: white sky, the sun comes through now and then
    sunny: { sky: [.66, .76, .94], sun: 1, haze: .0014, wet: 0, rain: 0, clear: 1 },
    rain: { sky: [.56, .585, .62], sun: 0, haze: .0042, wet: 1, rain: 1, clear: 0 },
    storm: { sky: [.30, .325, .37], sun: 0, haze: .0065, wet: 1, rain: 1.7, clear: 0 }
  }, ALIAS = { cloudy: 'overcast', clear: 'sunny', fine: 'sunny', drizzle: 'rain', thunder: 'storm' };
  /* places whose lamps are on in the video although it is noon */
  const DAY_LAMPS = /lounge|bath|shower|wash|laundry|toilet|wc|rooms_|交誼|浴|洗|廁|寢室/i;       // dorm rooms too: with one window at the end nobody sits there without the lamp

  BY.GfxLight = function (G, W) {
    const gl = G.gl, L = { hour: 12, weather: 'overcast', sky: [1, 1, 1], sun: [.22, .212, .2], lamp: 1, clear: 0, wet: 0, rain: 0, haze: .0022, night: 0, version: 1, dayLamps: DAY_LAMPS };
    const pg = W.grid, [nx, ny, nz] = pg.dim, np = nx * ny * nz, o = pg.origin, st = pg.step, src = W.probes, link = W.probeLink;

    /* ---------- probes: radiance SH → irradiance form, per layer ---------- */
    const sh = new Float32Array(np * 36), k0 = .282095, k1 = .488603 * 2 / 3; for (let i = 0; i < np; i++) for (let l = 0; l < 3; l++) for (let c = 0; c < 3; c++) { const s = i * 36 + l * 12, d = s + c * 4; sh[d] = src[s + 9 + c] * k1; sh[d + 1] = src[s + 3 + c] * k1; sh[d + 2] = src[s + 6 + c] * k1; sh[d + 3] = src[s + c] * k0; }
    const cur = new Float32Array(np * 12); L.cur = cur;                          // current mix of the layers
    const tex = new Float32Array(np * 4), lampCell = new Float32Array(np).fill(1), lampTex = new Uint8Array(np).fill(255);
    const tProbe = G.texture({ w: nx, h: ny, d: nz, t3: 1, fmt: 'rgba16f' }), tLamp = G.texture({ w: nx, h: ny, d: nz, t3: 1, fmt: 'r8' }); L.tProbe = tProbe; L.tLamp = tLamp;
    L.gridS = [1 / (st[0] * nx), 1 / (st[1] * ny), 1 / (st[2] * nz)]; L.gridO = [0, 1, 2].map(i => (.5 - o[i] / st[i]) / pg.dim[i]);

    /* ---------- zones: which zone does a grid cell belong to (smallest box wins) ---------- */
    const zones = (W.meta.zones || []).map(z => { const xs = z.poly ? z.poly.map(p => p[0]) : [z.x0, z.x1], zs = z.poly ? z.poly.map(p => p[1]) : [z.z0, z.z1], y0 = z.y0 === undefined ? 0 : z.y0, y1 = z.y1 === undefined ? 3 : z.y1; return { name: z.name, label: z.label, b: [Math.min(...xs), Math.min(y0, y1), Math.min(...zs), Math.max(...xs), Math.max(y0, y1), Math.max(...zs)], lamp: null, always: DAY_LAMPS.test(z.name || '') || z.lamps === 'on' }; });
    zones.forEach(z => z.v = (z.b[3] - z.b[0]) * (z.b[4] - z.b[1]) * (z.b[5] - z.b[2])); L.zones = zones;
    const cellZone = new Int16Array(np).fill(-1); for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { const x = o[0] + i * st[0], y = o[1] + j * st[1], z = o[2] + k * st[2]; let best = -1, bv = 1e9; for (let n = 0; n < zones.length; n++) { const b = zones[n].b; if (x > b[0] - st[0] * .5 && x < b[3] + st[0] * .5 && y > b[1] - st[1] * .5 && y < b[4] + st[1] * .5 && z > b[2] - st[2] * .5 && z < b[5] + st[2] * .5 && zones[n].v < bv) { bv = zones[n].v; best = n; } } cellZone[q] = best; }
    L.zoneAt = (x, y, z) => { let best = null, bv = 1e9; for (const q of zones) { const b = q.b; if (x >= b[0] && x <= b[3] && y >= b[1] - .3 && y <= b[4] && z >= b[2] && z <= b[5] && q.v < bv) { bv = q.v; best = q; } } return best; };

    /* ---------- state ---------- */
    let globalLamp = null, autoLamp = 0, dirty = true, sent = [], want = { sky: [1, 1, 1], sun: [0, 0, 0] };
    const row = h => { h = ((h % 24) + 24) % 24; let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= h) i++; const a = DAY[i], b = DAY[i + 1], t = BY.smooth(a[0], b[0], h), r = []; for (let k = 1; k < 8; k++) r.push(k < 7 ? Math.exp(BY.lerp(Math.log(a[k] + 1e-4), Math.log(b[k] + 1e-4), t)) - 1e-4 : BY.lerp(a[k], b[k], t)); return r; };
    let wx = Object.assign({}, WEATHER.overcast, { sky: [1, 1, 1] }), wxTo = WEATHER.overcast;
    const mix = () => { const r = row(L.hour); for (let c = 0; c < 3; c++) { want.sky[c] = r[c] * wx.sky[c]; want.sun[c] = Math.max(0, r[3 + c] * wx.sun); } L.sky = want.sky; L.sun = want.sun; L.clear = wx.clear; L.rain = wx.rain; L.haze = wx.haze; L.night = 1 - BY.smooth(.02, .5, r[1]); if (r[6] !== autoLamp) { autoLamp = r[6]; lampsDirty = true; } };
    let lampsDirty = true;
    L.setHour = h => { L.hour = h; };
    L.setWeather = (n, now) => { n = ALIAS[n] || n; if (!WEATHER[n]) { console.warn('setWeather: ' + n + ' unknown, there are ' + Object.keys(WEATHER).join(' | ')); return; } L.weather = n; wxTo = WEATHER[n]; if (now) { wx = Object.assign({}, wxTo, { sky: wxTo.sky.slice() }); L.wet = wxTo.wet; } };
    /* v 0..1; null = automatic (by hour). Without zone: everything that has no switch position of its own */
    L.setLamps = (v, zone) => { if (zone === undefined || zone === null) { globalLamp = v === undefined ? null : v; if (v === null) zones.forEach(z => z.lamp = null); } else { let n = 0; for (const z of zones) if (z.name === zone) { z.lamp = v; n++; } if (!n) console.warn('setLamps: unknown zone ' + zone); } lampsDirty = true; };
    const lampOf = z => { if (z && z.lamp !== null) return z.lamp; if (globalLamp !== null) return globalLamp; return z && z.always ? 1 : autoLamp; };
    L.lampAt = (x, y, z) => lampOf(L.zoneAt(x, y, z));

    /* ---------- once per frame: weather fades, probe grid follows (at most 5× per second) ---------- */
    let tick = 0; L.update = function (dt, force) {
      const k = force ? 1 : 1 - Math.exp(-dt * .35); for (let c = 0; c < 3; c++) wx.sky[c] += (wxTo.sky[c] - wx.sky[c]) * k; for (const n of ['sun', 'haze', 'rain', 'clear']) wx[n] += (wxTo[n] - wx[n]) * k; L.wet += (wxTo.wet - L.wet) * (force ? 1 : 1 - Math.exp(-dt * (wxTo.wet > L.wet ? .09 : .011))); mix();      // the ground gets wet within half a minute and dries slowly
      if (lampsDirty) { lampsDirty = false; const v = zones.map(lampOf), d = lampOf(null); let ch = false; for (let i = 0; i < np; i++) { const x = cellZone[i] < 0 ? d : v[cellZone[i]]; if (lampCell[i] !== x) { lampCell[i] = x; lampTex[i] = Math.round(BY.sat(x) * 255); ch = true; } } if (ch) { G.bind('tLampZ', gl.TEXTURE_3D, tLamp.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, nx, ny, nz, gl.RED, gl.UNSIGNED_BYTE, lampTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); dirty = true; } }
      const w = [...L.sky, ...L.sun]; if (!dirty) for (let i = 0; i < 6; i++) if (Math.abs(w[i] - sent[i]) > .012 * (sent[i] + .002)) dirty = true;
      tick += dt; if (dirty && (force || tick > .2)) { tick = 0; dirty = false; sent = w; L.mixProbes(); L.version++; }
    };
    L.mixProbes = function () {
      const s = L.sky, u = L.sun; for (let i = 0; i < np; i++) { const a = i * 36, b = i * 12, m = lampCell[i]; for (let c = 0; c < 3; c++) { const q = a + c * 4, d = b + c * 4, ws = s[c], wu = u[c]; cur[d] = sh[q] * ws + sh[q + 12] * wu + sh[q + 24] * m; cur[d + 1] = sh[q + 1] * ws + sh[q + 13] * wu + sh[q + 25] * m; cur[d + 2] = sh[q + 2] * ws + sh[q + 14] * wu + sh[q + 26] * m; cur[d + 3] = sh[q + 3] * ws + sh[q + 15] * wu + sh[q + 27] * m; } const t = i * 4; for (let k = 0; k < 4; k++) tex[t + k] = cur[b + k] * .2126 + cur[b + 4 + k] * .7152 + cur[b + 8 + k] * .0722; }
      G.bind('tProbe', gl.TEXTURE_3D, tProbe.t); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, nx, ny, nz, gl.RGBA, gl.FLOAT, tex);
    };

    /* ---------- light at a point ----------
       Interpolates between the 8 surrounding probes, but only between those that can see each other (link bits), so that light does not leak through walls.
       anchor: {i: probe index} remembered by moving objects; keeps them on their side of a wall. out: Float32Array(12) */
    const w8 = new Float32Array(8), q8 = new Int32Array(8), DX = [1, 0, 1, 0, 1, 0, 1, 0]; void DX;
    const open = (a, b, axis) => (link[Math.min(a, b)] >> axis) & 1;
    L.probe = function (x, y, z, out, anchor) {
      out = out || new Float32Array(12); let fx = (x - o[0]) / st[0], fy = (y - o[1]) / st[1], fz = (z - o[2]) / st[2]; fx = BY.clamp(fx, 0, nx - 1.001); fy = BY.clamp(fy, 0, ny - 1.001); fz = BY.clamp(fz, 0, nz - 1.001); const i = fx | 0, j = fy | 0, k = fz | 0; fx -= i; fy -= j; fz -= k; const base = i + nx * (j + ny * k); let start = -1, sw = -1;
      for (let c = 0; c < 8; c++) { const q = q8[c] = base + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? nx * ny : 0); w8[c] = (c & 1 ? fx : 1 - fx) * (c & 2 ? fy : 1 - fy) * (c & 4 ? fz : 1 - fz); if (!(link[q] & 8)) continue; let s = w8[c] + .02; if (anchor && anchor.i >= 0) { if (q === anchor.i) s += .55; else { const d = Math.abs(q - anchor.i), ax = d === 1 ? 0 : d === nx ? 1 : d === nx * ny ? 2 : -1; if (ax >= 0 && !open(q, anchor.i, ax)) s *= .1; } } if (s > sw) { sw = s; start = c; } }
      out.fill(0); if (start < 0) { /* inside something solid: nearest valid probe */ let bd = 1e9, bi = -1; for (let r = 1; r < 6 && bi < 0; r++) for (let c = Math.max(0, k - r); c <= Math.min(nz - 1, k + r); c++) for (let b = Math.max(0, j - r); b <= Math.min(ny - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(nx - 1, i + r); a++) { const q = a + nx * (b + ny * c); if (!(link[q] & 8)) continue; const d = (a - i - fx) ** 2 + (b - j - fy) ** 2 * 2 + (c - k - fz) ** 2; if (d < bd) { bd = d; bi = q; } } if (bi < 0) { out[3] = out[7] = out[11] = .1; return out; } for (let n = 0; n < 12; n++) out[n] = cur[bi * 12 + n]; if (anchor) anchor.i = bi; return out; }
      /* flood from the start corner along open cube edges */
      let seen = 1 << start, grow = true; while (grow) { grow = false; for (let c = 0; c < 8; c++) if (seen >> c & 1) for (let ax = 0; ax < 3; ax++) { const d = c ^ (1 << ax); if (seen >> d & 1 || !(link[q8[d]] & 8)) continue; if (open(q8[c], q8[d], ax)) { seen |= 1 << d; grow = true; } } }
      let sum = 0; for (let c = 0; c < 8; c++) if (seen >> c & 1) sum += w8[c] + 1e-4; for (let c = 0; c < 8; c++) if (seen >> c & 1) { const f = (w8[c] + 1e-4) / sum, b = q8[c] * 12; for (let n = 0; n < 12; n++) out[n] += cur[b + n] * f; } if (anchor) anchor.i = q8[start]; return out;
    };
    const lumOf = a => a[3] * .2126 + a[7] * .7152 + a[11] * .0722, tmp = new Float32Array(12); L.lumAt = (x, y, z) => lumOf(L.probe(x, y, z, tmp)); L.lumOf = lumOf;

    L.free = () => { G.free(tProbe); G.free(tLamp); }; mix(); return L;
  };
})();
