/* 碧苑 engine 7/10 — particles, rain and decals. All drawn into the linear HDR buffer after the solid scene (soft edges through the depth texture).
     BY.gfx.particles.burst(type, [x,y,z], [dx,dy,dz], n [, {speed, spread, size, color:[r,g,b], life}])
     s = BY.gfx.particles.stream(type) ; s.set(pos, dir, ratePerSecond [, opts]) every frame or once ; s.stop()
       types: dust water foam smoke steam spark paper leaf star bubble
     d = BY.gfx.decal({pos:[x,y,z], normal:[x,y,z], size:.3 | [w,h], tex:'water'|'foam'|'crack'|'foot'|'dirt'|'soap'|'blot'|THREE.Texture|canvas, life: seconds, color:[r,g,b], rot, alpha}) ; d.remove() */
(function () {
  'use strict';
  const BY = window.BY, R = Math.random;
  /* size m, growth m/s, life s, gravity m/s², drag 1/s, albedo, opacity, shape, stretch s (streak = speed × stretch), glow = own light, spread m/s, flutter */
  const TYPES = {
    dust: { size: [.03, .09], grow: .16, life: [.5, 1.3], g: -.12, drag: 2.4, col: [.55, .51, .44], a: .26, shape: 0, spread: .45 },
    water: { size: [.006, .016], grow: 0, life: [.35, .8], g: 9.8, drag: .25, col: [.75, .85, .95], a: .75, shape: 1, stretch: .018, spread: .9, hit: 'drop' },
    foam: { size: [.05, .13], grow: .34, life: [.9, 2.2], g: .8, drag: 3.4, col: [.9, .91, .92], a: .7, shape: 0, spread: .8, hit: 'stay' },
    smoke: { size: [.08, .18], grow: .3, life: [1.1, 2.6], g: -.35, drag: 1.5, col: [.5, .5, .5], a: .2, shape: 0, spread: .3 },
    steam: { size: [.06, .14], grow: .26, life: [.8, 2], g: -.5, drag: 1.6, col: [.9, .92, .94], a: .12, shape: 0, spread: .22 },
    spark: { size: [.004, .008], grow: 0, life: [.2, .6], g: 9.8, drag: .5, col: [9, 5, 1.6], a: 1, shape: 2, stretch: .03, glow: 1, spread: 1.8, hit: 'bounce' },
    paper: { size: [.05, .1], grow: 0, life: [2.5, 4.5], g: 2.2, drag: 2.2, col: [.8, .79, .75], a: 1, shape: 3, spread: .9, flutter: 1, hit: 'stay' },
    leaf: { size: [.025, .05], grow: 0, life: [3, 6], g: 1.5, drag: 2.4, col: [.34, .16, .06], a: 1, shape: 4, spread: .6, flutter: 1, hit: 'stay' },
    star: { size: [.03, .05], grow: 0, life: [.6, 1.1], g: 0, drag: 1.2, col: [2.6, 1.9, .35], a: 1, shape: 5, glow: 1, spread: .5 },
    bubble: { size: [.012, .035], grow: 0, life: [1.2, 3], g: -.18, drag: 1.2, col: [.8, .85, .9], a: .5, shape: 6, spread: .25 }
  };
  const MAX = 1400, F = 16;
  const VS = `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; uniform vec3 uRt, uUp; out vec2 vQ; out vec4 vC; flat out vec4 vP; out float vZ;
void main() { vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.; vec3 P = a0.xyz, r, u; float c = cos(a3.x), s = sin(a3.x);
  if (a2.w > 0.) { vec3 v = a2.xyz * a2.w; float l = length(v) + 1e-5; u = v / l * (l + a0.w); r = normalize(cross(v, uCam.xyz - P)) * a0.w; } else { r = (uRt * c + uUp * s) * a0.w; u = (uUp * c - uRt * s) * a0.w; if (a3.y > 2.5 && a3.y < 4.5) { /* tumbling sheet */ float k = a3.z; r = vec3(cos(k), .3 * s, sin(k)) * a0.w; u = normalize(vec3(-sin(k) * c, s, cos(k) * c) + 1e-4) * a0.w * (a3.y < 3.5 ? 1.35 : 1.7); } }
  P += r * q.x + u * q.y; gl_Position = uVP * vec4(P, 1.); vQ = q; vC = a1; if (a3.w < .5) vC.rgb += torchAt(P, vec3(0.)) * .55; vP = vec4(a3.y, a3.w, a0.w, a3.z); vZ = gl_Position.w; }`;
  const SOFT = `uniform sampler2D tC; float sceneZ() { float d = textureLod(tC, gl_FragCoord.xy * uScreen.xy, 0.).r; return uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z)); }`;
  const FS = `in vec2 vQ; in vec4 vC; flat in vec4 vP; in float vZ; out vec4 o; ` + SOFT + `
void main() { float dz = sceneZ() - vZ; if (dz < 0.) discard; float r = length(vQ), a, g = 1.; int k = int(vP.x + .5);
  if (k == 0) { float n = vnoise(vQ * 2.2 + vP.w * 37.) * .65 + vnoise(vQ * 5. + vP.w * 91.) * .35; a = smoothstep(1., .15, r + (n - .5) * .75); g = .8 + .35 * vQ.y; }
  else if (k == 1) { a = smoothstep(1., .55, r); g = .7 + 1.6 * smoothstep(.45, .1, length(vQ - vec2(-.3, .35))); }
  else if (k == 2) a = smoothstep(1., 0., r);
  else if (k == 3) { a = 1.; g = .85 + .15 * step(.2, fract(vQ.y * 4.)); }
  else if (k == 4) { a = step(abs(vQ.x), .62 * (1. - vQ.y * vQ.y)); g = .75 + .5 * smoothstep(.09, .02, abs(vQ.x)); }
  else if (k == 5) { float t = atan(vQ.x, vQ.y), m = .62 + .38 * cos(5. * t); a = smoothstep(.03, -.03, r - mix(.42, 1., m * m)); g = 1.2 - .5 * r; }
  else { a = smoothstep(1., .93, r) * (.12 + .88 * smoothstep(.6, .98, r)); g = 1. + 3. * smoothstep(.16, .05, length(vQ - vec2(-.45, .45))); }
  a *= vC.a; if (k != 3 && k != 4) a *= clamp(dz / max(vP.z * 1.2, .01), 0., 1.) * smoothstep(.08, .3, vZ); if (a < .003) discard; vec3 c = vC.rgb * g * uExpo.x; o = vec4(c * a, vP.y > .5 ? 0. : a); }`;

  /* rain: the drops are functions of time, only their number is known to the CPU. tD = height of the highest surface at a place */
  const RAIN_VS = `uniform sampler2D tD; uniform vec4 uRo; uniform vec4 uRa; out vec2 vQ; out float vA; out float vZ; float h(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() { float id = float(gl_InstanceID); vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.; vec3 P; vQ = q;
#ifdef SPLASH
  float ph = h(id + .31), t = uCam.w * 3.2 + ph, n = floor(t), f = t - n; vec2 b = vec2(h(id + n * 1.7), h(id * 1.3 + n * 2.9)); float k = h(id * 2.1 + n * .7); P.xz = uCam.xz + (b - .5) * uRa.x * .8; float y = textureLod(tD, P.xz * uRo.zw + uRo.xy, 0.).r; P.y = y + .012; float s = (.004 + .045 * f) * (.35 + .9 * k * k); P.xz += q * s; vA = (1. - f) * (1. - f) * step(y, uCam.y + 1.) * uRa.z;
  gl_Position = uVP * vec4(P, 1.); if (y > uCam.y + .5) gl_Position = vec4(2., 2., 2., 1.);
#else
  float sp = 7.5 + 2.5 * h(id + .7); vec3 B = vec3(uRa.x, uRa.y, uRa.x), v = vec3(.9, -sp, .35); P = vec3(h(id), h(id + .17), h(id + .59)) * B + v * uCam.w; P = uCam.xyz + (fract((P - uCam.xyz) / B + .5) - .5) * B + vec3(0., 1.5, 0.);
  float y = textureLod(tD, P.xz * uRo.zw + uRo.xy, 0.).r; vec3 u = normalize(v) * .16, r = normalize(cross(u, uCam.xyz - P)) * .0022; vA = uRa.z; P += r * q.x + u * q.y; gl_Position = uVP * vec4(P, 1.); if (P.y < y + .1) gl_Position = vec4(2., 2., 2., 1.);
#endif
  vZ = gl_Position.w; }`;
  const RAIN_FS = `in vec2 vQ; in float vA; in float vZ; out vec4 o; ` + SOFT + ` void main() { if (sceneZ() < vZ) discard;
#ifdef SPLASH
  float r = length(vQ), a = smoothstep(1., .9, r) * smoothstep(.6, .92, r) * vA * .34;
#else
  float a = (1. - vQ.x * vQ.x) * (1. - vQ.y * vQ.y) * vA * .42 * smoothstep(.3, 1.2, vZ) / (1. + vZ * .12);
#endif
  o = vec4(uSky.rgb * .75 * uExpo.x * a, a); }`;

  const DEC_VS = `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; out vec2 vQ; out vec4 vC; flat out vec4 vP; out vec3 vT; void main() { vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.; vec3 P = a0.xyz + a1.xyz * q.x + a2.xyz * q.y, n = normalize(cross(a1.xyz, a2.xyz)); P += (uCam.xyz - P) * .0016; gl_Position = uVP * vec4(P, 1.); vQ = q; vC = a3; vP = vec4(a0.w, a1.w, a2.w, dot(normalize(uCam.xyz - P), n)); vT = torchAt(P, n) * (a0.w < .5 ? .02 : a0.w < 2.5 ? .8 : a0.w < 4.5 ? .1 : .8); }`;
  const DEC_FS = `in vec2 vQ; in vec4 vC; flat in vec4 vP; in vec3 vT; out vec4 o; uniform sampler2D tA; void main() { float r = length(vQ), a = 1., k = vP.x, n = vnoise(vQ * 2.5 + vP.y * 53.) * .6 + vnoise(vQ * 6. + vP.y * 17.) * .4; vec3 c = vC.rgb + vT; float al = vC.a;
#ifdef TEXD
  vec4 t = texture(tA, vQ * .5 + .5); c *= t.rgb; a = t.a;
#else
  if (k < .5) { a = smoothstep(.95, .7, r + (n - .5) * .7) * .42; c = c * .02 + vec3(vP.z) * (.05 + .75 * pow(1. - clamp(vP.w, 0., 1.), 4.)) / max(a, .05); }           // water: dark, reflecting
  else if (k < 1.5) a = smoothstep(.9, .5, r + (n - .5) * .9);                                                                       // foam, soap
  else if (k < 2.5) { float t = atan(vQ.y, vQ.x) * 1.9 + vP.y * 9., w = abs(fract(t + n * .5) - .5) * r, u = abs(fract(r * 3.2 + n * .4) - .5); a = max(smoothstep(.03, .006, w), smoothstep(.05, .01, u) * step(.55, fract(floor(t) * .37 + floor(r * 3.2) * .61))) * smoothstep(1., .5, r); }  // crack
  else if (k < 3.5) { vec2 q = vQ * vec2(2.4, 1.05); float s = smoothstep(.98, .9, length(q - vec2(0., .28) * vec2(1., 1.)) / .78), h = smoothstep(.36, .3, length((q - vec2(0., -.72)) * vec2(.62, 1.))); a = max(s, h) * (.55 + .45 * step(.35, fract(vQ.y * 9.))) * (.35 + .65 * n); }  // shoe print
  else a = smoothstep(1., .2, r + (n - .5) * .8);                                                                                      // dirt, blot
#endif
  a *= al; if (a < .004) discard; o = vec4(c * a * uExpo.x, a); }`;
  const DEC = { water: 0, foam: 1, soap: 1, crack: 2, foot: 3, dirt: 4, blot: 4 }, DCOL = { water: [.5, .5, .5], foam: [.85, .86, .88], soap: [.75, .82, .85], crack: [.85, .88, .9], foot: [.09, .08, .07], dirt: [.13, .11, .09], blot: [.12, .13, .16] };

  BY.GfxParticles = function (G, W, L, E) {
    const gl = G.gl, P = { count: 0, streams: new Set() }; let prog, pRain, pSplash, pDec, pDecT; const data = new Float32Array(MAX * F), sh = new Float32Array(12);
    /* state: position 0-2, velocity 3-5, life 6, total 7, size 8, grow 9, rot 10, spin 11, colour 12-14, ground 15 */
    const N = 16, st = new Float32Array(MAX * N), ty = new Array(MAX); let n = 0; const mk = () => { const b = gl.createBuffer(), v = gl.createVertexArray(); return { b, v }; }; let A = null, B = null;
    const setup = (o, bytes) => { gl.bindVertexArray(o.v); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); };
    P.compile = () => { const H = BY.SH.FRAME, C = BY.SH.FRAME + BY.SH.COMMON; prog = G.program('particles', H + BY.SH.TORCH + VS, C + FS); pRain = G.program('rain', H + RAIN_VS, C + RAIN_FS); pSplash = G.program('splash', H + RAIN_VS, C + RAIN_FS, { SPLASH: true }); pDec = G.program('decals', H + BY.SH.TORCH + DEC_VS, C + DEC_FS); pDecT = G.program('decals tex', H + BY.SH.TORCH + DEC_VS, C + DEC_FS, { TEXD: true }); A = mk(); setup(A, MAX * 64); B = mk(); setup(B, 128 * 64); };

    const ground = (x, y, z) => { const g = BY.phys && BY.phys.groundAt ? BY.phys.groundAt(x, z, y + .1, .02) : null; return g ? g.y : -99; };
    const spawn = function (T, p, d, o, gy) {
      let i = n; if (n >= MAX) i = (R() * MAX) | 0; else n++; const s = i * N, sp = o && o.speed !== undefined ? o.speed : 1, spr = (o && o.spread !== undefined ? o.spread : 1) * T.spread, z = (o && o.size || 1) * (T.size[0] + (T.size[1] - T.size[0]) * R()), life = (o && o.life || 1) * (T.life[0] + (T.life[1] - T.life[0]) * R()), c = o && o.color || T.col, v = .82 + .36 * R(); ty[i] = T; let a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u) * spr * (.4 + .6 * R()), f = sp * (.65 + .7 * R());
      st[s] = p[0]; st[s + 1] = p[1]; st[s + 2] = p[2]; st[s + 3] = d[0] * f + Math.cos(a) * q; st[s + 4] = d[1] * f + u * spr; st[s + 5] = d[2] * f + Math.sin(a) * q; st[s + 6] = life; st[s + 7] = life; st[s + 8] = z; st[s + 9] = T.grow; st[s + 10] = R() * 6.283; st[s + 11] = (R() - .5) * (T.flutter ? 9 : 2);
      for (let k = 0; k < 3; k++) st[s + 12 + k] = c[k] * (T.glow ? 1 : v * (sh[k * 4 + 3] + .3 * Math.max(0, sh[k * 4 + 1]))); st[s + 15] = gy;
    };
    const DOWN = [0, 0, 0]; P.burst = function (type, p, d, cnt, o) { const T = TYPES[type] || TYPES.dust; L.probe(p[0], p[1] + .1, p[2], sh); const gy = T.hit ? ground(p[0], p[1], p[2]) : -99; cnt = Math.min(160, Math.ceil((cnt || 12) * (P.density || 1))); for (let i = 0; i < cnt; i++) spawn(T, p, d || DOWN, o, gy); };
    P.stream = function (type) { const T = TYPES[type] || TYPES.dust, s = { p: [0, 0, 0], d: [0, 0, 0], rate: 0, acc: 0, o: null, gy: -99, T, set(p, d, rate, o) { if (p) for (let i = 0; i < 3; i++) s.p[i] = p[i]; if (d) for (let i = 0; i < 3; i++) s.d[i] = d[i]; if (rate !== undefined) s.rate = rate; else if (!s.rate) s.rate = 40; if (o) s.o = o; P.streams.add(s); return s; }, stop() { P.streams.delete(s); s.acc = 0; } }; return s; };
    P.types = Object.keys(TYPES);

    P.update = function (dt) {
      for (const s of P.streams) { s.acc += s.rate * dt * (P.density || 1); if (s.acc < 1) continue; L.probe(s.p[0], s.p[1] + .1, s.p[2], sh); if (s.T.hit) s.gy = ground(s.p[0], s.p[1], s.p[2]); let k = Math.min(60, s.acc | 0); s.acc -= s.acc | 0; while (k--) spawn(s.T, s.p, s.d, s.o, s.gy); }
      let w = 0; for (let i = 0; i < n; i++) {
        const s = i * N, T = ty[i]; if ((st[s + 6] -= dt) <= 0) { n--; if (i < n) { st.copyWithin(s, n * N, n * N + N); ty[i] = ty[n]; i--; } continue; } const rest = st[s + 11] === 0 && T.hit === 'stay';
        if (!rest) { const k = Math.exp(-T.drag * dt); st[s + 3] *= k; st[s + 5] *= k; st[s + 4] = st[s + 4] * k - T.g * dt * (k + 1) / 2; if (T.flutter) { st[s + 3] += Math.sin(st[s + 10] * 1.3) * dt * 2.4; st[s + 5] += Math.cos(st[s + 10] * 1.7) * dt * 2.4; } for (let c = 0; c < 3; c++) st[s + c] += st[s + 3 + c] * dt; st[s + 10] += st[s + 11] * dt; st[s + 8] += st[s + 9] * dt;
          if (T.hit && st[s + 1] < st[s + 15] + .006) { if (T.hit === 'drop') { st[s + 6] = 0; continue; } if (T.hit === 'bounce') { st[s + 1] = st[s + 15] + .006; st[s + 4] *= -.4; } else { st[s + 1] = st[s + 15] + .008 + R() * .004; st[s + 3] = st[s + 4] = st[s + 5] = 0; st[s + 11] = 0; st[s + 9] = 0; } } }
        const o = w++ * F, l = st[s + 6] / st[s + 7]; data[o] = st[s]; data[o + 1] = st[s + 1]; data[o + 2] = st[s + 2]; data[o + 3] = st[s + 8]; data[o + 4] = st[s + 12]; data[o + 5] = st[s + 13]; data[o + 6] = st[s + 14]; data[o + 7] = T.a * (T.shape >= 3 ? Math.min(1, l * 5) : Math.min(1, l * 1.8) * Math.min(1, (1 - l) * 9)); data[o + 8] = st[s + 3]; data[o + 9] = st[s + 4]; data[o + 10] = st[s + 5]; data[o + 11] = T.stretch || 0; data[o + 12] = st[s + 10]; data[o + 13] = T.shape; data[o + 14] = rest ? 1.5708 : st[s + 10] * .7; data[o + 15] = T.glow || 0;
      } P.count = w;
    };

    /* height map of everything that stops rain (from the packer) */
    let roof = null; P.setRoof = function (a, m) { if (!a) return; const f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 100; const t = G.texture({ w: m.nx, h: m.nz, fmt: 'r32f', min: gl.NEAREST, mag: gl.NEAREST }); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, m.nx, m.nz, gl.RED, gl.FLOAT, f); roof = { t, m, f }; P.roof = roof; };
    P.roofAt = (x, z) => { if (!roof) return -99; const m = roof.m, i = Math.floor((x - m.x0) / m.step), k = Math.floor((z - m.z0) / m.step); return i < 0 || k < 0 || i >= m.nx || k >= m.nz ? -99 : roof.f[k * m.nx + i]; };

    P.draw = function (depth, right, up) {
      if (P.count) { const u = G.use(prog); gl.bindVertexArray(A.v); gl.bindBuffer(gl.ARRAY_BUFFER, A.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, P.count * F); G.b2('tC', depth); gl.uniform3f(u.uRt, right[0], right[1], right[2]); gl.uniform3f(u.uUp, up[0], up[1], up[2]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.count); W.calls++; }
      const wet = L.rain; if (wet > .02 && roof) { const m = roof.m; G.b2('tD', roof.t.t); G.b2('tC', depth); for (const s of [pRain, pSplash]) { const u = G.use(s), c = Math.round((s === pRain ? 2600 : 420) * wet * (P.density || 1)); gl.uniform4f(u.uRo, -m.x0 / (m.step * m.nx), -m.z0 / (m.step * m.nz), 1 / (m.step * m.nx), 1 / (m.step * m.nz)); gl.uniform4f(u.uRa, 18, 11, .8, 0); G.quads(c); W.calls++; } }
      gl.bindVertexArray(null);
    };

    /* ---------------- decals ---------------- */
    const list = [], dd = new Float32Array(128 * F); let ver = -1; const light = d => { L.probe(d.p[0] + d.n[0] * .12, d.p[1] + d.n[1] * .12, d.p[2] + d.n[2] * .12, sh); for (let k = 0; k < 3; k++) d.l[k] = Math.max(0, sh[k * 4 + 3] + sh[k * 4] * d.n[0] + sh[k * 4 + 1] * d.n[1] + sh[k * 4 + 2] * d.n[2]); d.e = sh[7] - .3 * sh[5]; };
    P.decal = function (o) {
      const v = a => Array.isArray(a) ? a : [a.x, a.y, a.z], nn = v(o.normal || [0, 1, 0]), l = 1 / (Math.hypot(...nn) || 1), nv = nn.map(q => q * l), s = Array.isArray(o.size) ? o.size : [o.size || .3, o.size || .3], name = typeof o.tex === 'string' ? o.tex : o.tex ? null : 'water', a = o.rot === undefined ? R() * 6.283 : o.rot; let t = Math.abs(nv[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let r = [t[1] * nv[2] - t[2] * nv[1], t[2] * nv[0] - t[0] * nv[2], t[0] * nv[1] - t[1] * nv[0]]; const m = 1 / Math.hypot(...r); r = r.map(q => q * m); const up = [nv[1] * r[2] - nv[2] * r[1], nv[2] * r[0] - nv[0] * r[2], nv[0] * r[1] - nv[1] * r[0]], c = Math.cos(a), sn = Math.sin(a);
      const d = { p: v(o.pos).map((q, i) => q + nv[i] * .004), n: nv, r: r.map((q, i) => (q * c + up[i] * sn) * s[0] / 2), u: up.map((q, i) => (q * c - r[i] * sn) * s[1] / 2), k: name ? (DEC[name] === undefined ? 4 : DEC[name]) : 9, tex: name ? null : o.tex, c: o.color ? (Array.isArray(o.color) ? o.color : BY.lin(o.color)) : (name && DCOL[name]) || [1, 1, 1], a: o.alpha === undefined ? 1 : o.alpha, life: o.life || 30, t: 0, seed: R(), l: [1, 1, 1], e: 1, gl: null }; light(d); list.push(d); if (list.length > 120) kill(list[0]); d.remove = () => kill(d); return d;
    };
    const kill = d => { const i = list.indexOf(d); if (i >= 0) list.splice(i, 1); if (d.gl) { gl.deleteTexture(d.gl); d.gl = null; } };
    P.drawDecals = function (dt, planes) {
      if (!list.length) return; if (ver !== L.version) { ver = L.version; list.forEach(light); } let m = 0; const cust = [];
      for (let i = list.length - 1; i >= 0; i--) { const d = list[i]; d.t += dt; if (d.t > d.life) { kill(d); continue; } let out = false; for (let k = 0; k < 24; k += 4) if (planes[k] * d.p[0] + planes[k + 1] * d.p[1] + planes[k + 2] * d.p[2] + planes[k + 3] < -1.5) { out = true; break; } if (out) continue; if (d.tex) { cust.push(d); continue; } put(d, m++); }
      const nStd = m; for (const d of cust) put(d, m++); if (!m) return; gl.bindVertexArray(B.v); gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dd, 0, m * F); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16);
      if (nStd) { G.use(pDec); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nStd); W.calls++; }
      cust.forEach((d, i) => { const im = d.tex.image || d.tex; if (!d.gl) { d.gl = gl.createTexture(); G.b2('tA', d.gl); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); G.params(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); } G.b2('tA', d.gl); G.use(pDecT); for (let k = 0; k < 4; k++) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 64, (nStd + i) * 64 + k * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); W.calls++; }); gl.bindVertexArray(null);
    };
    const put = (d, i) => { const o = i * F, f = Math.min(1, (d.life - d.t) / Math.min(2, d.life * .3)) * Math.min(1, d.t * 8 + .2); dd.set(d.p, o); dd[o + 3] = d.k; dd.set(d.r, o + 4); dd[o + 7] = d.seed; dd.set(d.u, o + 8); dd[o + 11] = d.e; for (let k = 0; k < 3; k++) dd[o + 12 + k] = d.c[k] * d.l[k]; dd[o + 15] = d.a * f; };
    P.clear = () => { n = 0; P.count = 0; P.streams.clear(); while (list.length) kill(list[0]); };
    P.free = () => { P.clear(); if (roof) G.free(roof.t); }; return P;
  };
})();
