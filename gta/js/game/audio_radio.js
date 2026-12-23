/* 碧苑 — audio: the radio. Four stations that never repeat: every song is composed when its turn comes (chords, form, melody with motif and cadence, arrangement), with title and artist. (owner: audio)
   BY.audio.radio  .stations [{id,name,sub,mhz,color}] .play(i|id) .next() .prev() .off() .current .song {title,artist,sec,len}     events 'radio'(station|null) 'radio_song'(song)
   A station goes on while nobody listens: when you come back it is in the middle of something.  It is silent during mission music and stingers and comes back by itself; while a radio is on no chase music starts.
   All names of bands, songs and speakers are invented. */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, A = BY.audio; if (!A || !A.lib) return; const { min, max, abs, floor, random } = Math;
  A.lib(function (S) {
    'use strict';
    /* turning the knob: hiss, whistling carrier, a scrap of something */
    S.def('radio_tune', { n: 4, bus: 'music', db: -20, pr: 60, pre: 2, half: 1, lim: 1, wet: 0 }, r => { const T = .62, o = S.z(T), n = o.length, f0 = r.a(500, 1600), f1 = r.a(300, 2600), w = S.wob(T, 14, r); S.add(o, S.bank(S.white(n, r), [[1500, .6, 1], [3400, .7, .8]]), 0, .5); S.am(o, t => .6 + .4 * w(t)); S.add(o, S.am(S.sine(n, t => Math.abs(f0 + (f1 - f0) * t / T * 1.4 - 420 * Math.sin(t * 21))), t => .35 * Math.sin(Math.PI * t / T)), 0, .5); S.burst(o, .001, { d: .02, f: 900, q: .7, g: 1 }, r); S.burst(o, T - .05, { d: .02, f: 1300, q: .7, g: .8 }, r); return S.fade(o, .003, .04); });
  }, 4); if (!A.Player || !G || !BY.on) return;

  /* ================= 1. composing ================= */
  const NN = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], name = m => NN[m % 12] + (floor(m / 12) - 1), MAJ = [0, 2, 4, 5, 7, 9, 11], PEN = [0, 2, 4, 7, 9], ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const Q = [[/^m7b5/, [0, 3, 6, 10]], [/^maj/, [0, 4, 7, 11, 2]], [/^m/, [0, 3, 7, 10]], [/^7#5/, [0, 4, 8, 10]], [/^(7|9|13)(sus)/, [0, 5, 7, 10, 2]], [/^(7|9|13)/, [0, 4, 7, 10]], [/^6/, [0, 4, 7, 9]], [/^/, [0, 4, 7]]];
  const tones = s => { const m = /^([A-G])(#|b)?(.*)$/.exec(s.split('/')[0]), r = ROOT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0); return Q.find(q => q[0].test(m[3]))[1].map(i => (r + i) % 12); };
  /* a tune over chords (bars 'C|Am7 D7'): bars with the same letter in the form share rhythm and contour, only bent to the harmony; long and strong notes are chord notes; bar 4 asks, bar 8 answers */
  function tune(r, ch, o) {
    const P = []; for (let m = o.lo; m <= o.hi; m++) if (o.sc.includes(m % 12)) P.push(m); const bars = ch.split('|').map(b => b.trim().split(/\s+/)), form = o.form || 'abacabad', cell = {}; let pos = floor(P.length * (o.at || .5)); const out = [];
    bars.forEach((b, i) => {
      const k = form[i % form.length], end = k === 'c' || k === 'd'; let c = cell[k]; if (!c || (end && i > 8)) { c = cell[k] = { r: r.p(end ? o.cad : o.rh), off: [], a: -1 }; let v = 0, last = 0; for (let j = 0; j < c.r.length; j++) { c.off.push(v); let d = r.p([-2, -1, -1, -1, 1, 1, 1, 2, 0, r() < .3 ? 3 : 1]); if (abs(last) > 1) d = -Math.sign(last); if (v + d > 4 || v + d < -4) d = -d; last = d; v += d; } }
      if (c.a < 0) c.a = max(2, min(P.length - 3, pos + r.i(3) - 1)); let t = 0; const w = []; c.r.forEach((d, j) => {
        const l = abs(d); if (d < 0) { w.push('_:' + l); t += l; return; } let x = c.a + c.off[j]; if (x < 0) x = -x; if (x >= P.length) x = 2 * P.length - 2 - x; let m = P[max(0, min(P.length - 1, x))]; const T = tones(b[min(b.length - 1, floor(t / 16 * b.length))]), pc = m % 12, strong = t % 8 === 0 || l >= 4; const lastN = j === c.r.length - 1 || c.r.slice(j + 1).every(q => q < 0);
        const want = end && lastN && k === 'd' ? T.slice(0, 3) : T; if (strong && !want.includes(pc) || !strong && l > 1 && !T.includes(pc) && T.some(q => (q - pc + 12) % 12 === 1 || (pc - q + 12) % 12 === 1)) { for (const q of [-1, 1, -2, 2, -3, 3]) if (want.includes((m + q + 120) % 12) && m + q >= o.lo - 2 && m + q <= o.hi + 2) { m += q; break; } } w.push(name(m) + ':' + l + (l >= 6 && r() < .3 ? '!' : '')); pos = max(0, P.findIndex(q => q >= m)); t += l;
      }); out.push(w.join(' '));
    }); return out.join('|');
  }
  const x16 = 'x---------------';

  const TITLES = {
    lofi: ['泡麵三分鐘', '熄燈以後', '鐵皮屋頂上的雨', '走廊盡頭的販賣機', '凌晨兩點的洗衣機', '曬衣場的風', '未讀訊息', '明天再說', '鐵門沒關好', '第七節下課', '借一支原子筆', '枕頭套', '還有兩章', '窗邊的上舖', '室友睡著了', '檯燈', '期中考前夜', '一人份的宵夜'],
    chip: ['勇者忘了帶鑰匙', '滅火器大冒險', '第八層迷宮', '跳舞的便當', '拖鞋飛行指南', '史萊姆的早八', '請按開始', '隱藏關卡：晒衣場', '最後一枚硬幣', '電梯沒有壞', '像素鳳凰木', '魔王也要點名', '補血飯糰', '存檔失敗'],
    city: ['午夜便利商店', '海風與腳踏車', '霓虹巷口', '夏日停電', '最後一班公車', '汽水色的晚上', '四樓的月亮', '沿著台三線', '玻璃帷幕', '濕頭髮', '冷氣開太強', '塑膠椅', '週末限定', '借我一把傘', '藍色安全帽'],
    campus: ['升旗典禮之後', '福利社進行曲', '掃地時間', '第三節體育課', '紅土跑道', '鐘聲響了']
  }, BANDS = { lofi: ['三樓的燈', '慢半拍樂隊', '烘衣機先生', '貓在桌上', '半杯豆漿', '小夜燈'], chip: ['插卡帶', '十字鍵少年', '連打部', '吹一下卡帶', '三條命'], city: ['夏夜', '汽水三姊妹', '藍色磁帶', '海線列車', '防波堤', '晚風百貨'], campus: ['管樂社', '碧苑口琴隊', '吉他社一年級', '空教室合唱團'] };
  const LOK = { a: { kl: 'X......x..x.....', sl: '....x.......x...', hc: 'x.o.x.ooo.x.o.x.' }, b: { kl: 'X..x......xx....', sl: '....x.......x..,', hc: 'x.oxo.x.o.oxo.x.' }, c: { kl: 'X.....x...x..x..', sl: '....x.......x...', sh: 'o,x,o,x,o,x,o,x,' }, f: { kl: 'X......x........', sl: '....x..,..x.xx.x', hc: 'x.o.x.oo........' }, r: { rm: '....x.......x...', hc: 'o...o...o...o...' } };
  const MAKE = {
    lofi(r) {
      const C = ['Fmaj9|Em7|Dm9|Cmaj9', 'Dm9|G13|Cmaj9|Am9', 'Am9|Dm9|G9sus|Cmaj9', 'Fmaj7|Fm6|Em7|A7b9', 'Cmaj9|Bm7b5 E7#9|Am9|Gm9 C9', 'Dm9|Em7|Fmaj9|Em7 A7#5', 'Fmaj9|G6|Em7|Am9'], c1 = r.p(C), c2 = r.p(C.filter(c => c !== c1)), RH = [[-2, 2, 3, 3, 6], [4, -2, 2, 2, 6], [-4, 2, 2, 3, 5], [3, 3, 2, 8], [-2, 6, 2, 2, 4], [6, 2, -2, 2, 4], [2, 2, 4, -2, 2, 4]], CA = [[10, -6], [6, 10], [-2, 14], [3, 3, 10]];
      const key = r.p(['ep', 'ep', 'pno', 'gtn']), L = r.p(['vib', 'kal', 'flt', 'ep', 'gtc', 'whs'].filter(i => i !== key)), M = r.p(['vib', 'mar', 'flt', 'kal'].filter(i => i !== L)), k = r.p(['a', 'b', 'c']), o = { lo: L === 'whs' ? 74 : 67, hi: L === 'whs' ? 88 : 84, sc: PEN, rh: RH, cad: CA }, cp = r.p(['x-----..x---....', 'x--..x--....x-..', 'x---------..x---', 'x-----x---------']);
      const T1 = tune(r, c1 + '|' + c1, o), T2 = tune(r, c2 + '|' + c2, Object.assign({}, o, { lo: 64, hi: 81, form: 'aabcaabd' })), bs = r.p(['r-----..r--.f-l-', 'r---..r-..o-f---', 'r-------..r-f-l-']), arp = key === 'gtn' || r() < .3;
      return { bpm: 70 + r.i(15), sw: r.a(.22, .36), tr: r.i(9) - 4, sc: .22, dl: 3, tape: 1, wow: r.a(1, 1.8), hum: .012, once: 1, ring: 2.5, part: { dr: { k: 'd', v: .85, rev: .06 }, bf: { i: 'bf', k: 'b', v: .72, lo: 29, lp: 700, rel: .06, sc: 1 }, ky: { i: key, k: arp ? 'a' : 'c', v: arp ? .46 : .42, vo: [54, 72], n: 4, strum: .022, rev: .16, sc: 1, rel: .18, chorus: key === 'ep' ? 1 : 0 }, pd: { i: 'pad', k: 'c', v: .25, vo: [60, 77], n: 3, rev: .3, sc: 1, rel: .5 }, l1: { i: L, k: 'm', v: L === 'whs' || L === 'flt' ? .26 : .4, rev: .3, dl: .3, rel: .2, pan: .12 }, l2: { i: M, k: 'm', v: .34, rev: .35, dl: .3, rel: .2, pan: -.2 }, vc: { i: 'vc', k: 'l', v: 1 } }, kit: LOK, sec: { I: { n: 4, ch: c1, ky: arp ? '0.1.2.3.2.1.2.1.' : cp, vc: 'x', dr: '_*3 r' }, A: { n: 8, ch: c1, dr: k + '*7 f', bf: bs, ky: arp ? '0.1.2.3.2.1.2.1.' : cp, l1: T1 }, a: { n: 8, ch: c1, dr: k + '*7 f', bf: bs, ky: arp ? '0.1.2.3.2.1.2.1.' : cp, pd: x16 }, B: { n: 8, ch: c2, dr: k + '*7 f', bf: bs, ky: arp ? '0.2.1.3.2.3.1.2.' : cp, pd: x16, l2: T2 }, C: { n: 8, ch: c1, dr: 'r*7 f', ky: arp ? '0.1.2.3.2.1.2.1.' : cp, pd: x16, l1: T1 }, O: { n: 4, ch: c1, ky: x16, pd: x16, bf: 'r---------------' } }, form: r.p(['I a A B A C B A O', 'I A B A C A B O', 'I a A A B C A O']) };
    },
    chip(r) {
      const c1 = r.p(['C|G|Am|F', 'Am|F|C|G', 'F|G|Am|Em', 'C|Bb|F|G', 'Am|G|F|E7', 'Am|F|G|Am']), c2 = r.p(['F|G|Em|Am', 'Dm|G|C|Am', 'F|G|C|E7', 'Am|Em|F|G'].filter(c => c !== c1)), o = { lo: 69, hi: 88, sc: MAJ, rh: [[2, 2, 2, 2, 2, 2, 4], [3, 3, 2, 2, 2, 4], [4, 2, 2, 4, 4], [1, 1, 2, 2, 2, 1, 1, 2, 4], [2, 1, 1, 2, 2, 2, 1, 1, 4], [3, 1, 2, 2, 4, 4], [2, 2, -2, 2, 2, 2, 4], [6, 2, 6, 2]], cad: [[12, -4], [8, -8], [4, 4, 8], [2, 2, 12]] };
      const T1 = tune(r, c1 + '|' + c1, o), T2 = tune(r, c2 + '|' + c2, Object.assign({}, o, { lo: 74, hi: 93, form: 'aabcaabd' })), bp = r.p(['r.r.o.r.r.r.o.r.', 'r-r-o-r-f-r-o-r-', 'r.o.r.o.r.o.r.o.', 'r--r--r-o--o--r-']), beat = r.p([{ nk: 'X...X...X...X...', ns: '....x.......x...', nh: '..x...x...x...x.' }, { nk: 'X.....x.x.......', ns: '....x.......x...', nh: 'x.x.x.x.x.x.x.x.' }, { nk: 'X..x..x...x.....', ns: '....x.......x..x', nh: 'x,x,x,x,x,x,x,x,' }]);
      const sec = (c, t, x) => Object.assign({ n: 8, ch: c, dr: 'a*7 f', tb: bp, ar: '0123012301230123', l1: t }, x); return { bpm: 128 + r.i(38), tr: r.i(9) - 4, dl: 3, hum: 0, once: 1, ring: .8, vol: 1, part: { dr: { k: 'd', v: .86 }, tb: { i: 'triangle', k: 'b', v: .98, lo: 36, sus: .9, gate: .85 }, ar: { i: 'p12', k: 'a', v: .5, vo: [60, 76], n: 3, pan: -.35, gate: .7, dec: .04, sus: .3 }, l1: { i: r.p(['p25', 'square', 'p25']), k: 'm', v: .72, dl: .28 }, l2: { i: 'p12', k: 'm', v: .44, oct: -1, pan: .4, dt: 8 } }, kit: { a: beat, f: { nk: 'X...X...X.......', ns: '....x...x.x.xxxx', nh: 'x.x.x.x.........' }, c: { nk: 'X...X...X...X...', nh: '..x...x...x...x.' } }, sec: { I: { n: 4, ch: c1, ar: '0123012301230123', dr: 'c*3 f' }, A: sec(c1, T1), a: sec(c1, T1, { l2: T1 }), B: sec(c2, T2, { l2: T2 }), C: { n: 4, ch: c1, tb: 'r-------f-------', ar: '0.1.2.3.2.1.2.1.', dr: '_*3 f' }, O: { n: 2, ch: r() < .5 ? 'F|C' : 'Dm|C', tb: 'r---------------', ar: '012301230123....|0123............', dr: 'c c' } }, form: r.p(['I A a B A C B a B O', 'I A B a B C A B B O', 'I A a B C B a B O']) };
    },
    city(r) {
      const c1 = r.p(['Fmaj9|E7#9|Am9|Gm9 C9', 'Dm9|Em7|Fmaj7|G9sus', 'Cmaj9|Am9|Dm9|G13', 'Fmaj9|Em7|Dm9|G9sus', 'Am9|D9|Fmaj7|G9sus']), c2 = r.p(['Fmaj7|G6|Em7|Am7|Dm7|G9sus|Cmaj7|C9', 'Fmaj7|G6|Em7|A7|Dm7|Fm6|Em7 A7|Dm7 G13', 'Dm7|G13|Em7|Am9|Fmaj7|G6|Am7|Am7 G6']), o = { lo: 67, hi: 84, sc: PEN, rh: [[3, 3, 2, 4, 4], [2, 2, 2, 2, 4, 4], [-2, 2, 2, 2, 3, 5], [6, 2, 4, 4], [3, 3, 3, 3, 4], [-2, 2, 4, 2, 2, 4], [4, 3, 3, 2, 4], [3, 5, 2, 2, 4]], cad: [[12, -4], [3, 3, 10], [4, 12], [6, 10]] };
      const T1 = tune(r, c1 + '|' + c1, o), T2 = tune(r, c2, Object.assign({}, o, { lo: 71, hi: 88, at: .6, form: 'aabcaabd' })), T3 = tune(r, c1 + '|' + c1, Object.assign({}, o, { lo: 72, hi: 91, sc: PEN, rh: [[2, 1, 1, 2, 2, 2, 2, 4], [3, 1, 2, 2, 1, 1, 2, 4], [1, 1, 2, 4, 1, 1, 2, 4]] })), V = r.p(['flt', 'ep', 'vib', 'M']), W = r.p(['M', 'brs', 'flt']), sax = r.p(['brs', 'gtc', 'M']), mono = { osc: [['sawtooth', -5, .4], ['sawtooth', 6, .4], ['square', -1200, .12]], lp: 2300, fe: 1400, fd: .2, gl: .025, vib: 18, a: .012 }, P = (i, v, x) => Object.assign(i === 'M' ? { k: 'm', v: v * 1.1, mono } : { i, k: 'm', v: i === 'brs' ? v * .9 : v }, x);
      const bs = r.p(['r.r-..o-r.r-..f-', 'r-.r..o-r-.f..o-', 'r--r..o.r--r.oo.', 'r-o-r-o-r-o-r-ol']), gt = r.p(['..x,.xx,..x,.xx,', '.x,x.x,x.x,x.x,x', 'x.,x..x.,.x.x.,.']), ep = r.p(['x--...x-..x---..', '..x-..x-..x-..x-', 'x-----x-----x---']), dr = r.p(['four', 'fun']), S = (c, x) => Object.assign({ n: 8, ch: c, dr: dr + '*7 f', pc: 'pc', bs, gt, ep, pd: x16 }, x);
      return { bpm: 104 + r.i(16), sw: r.a(0, .08), tr: r.i(8) - 4, sc: .3, dl: 3, tape: 14000, wow: .35, once: 1, ring: 2.2, part: { dr: { k: 'd', v: .85, rev: .06 }, pc: { k: 'd', v: .7, rev: .12, pan: .3 }, bs: { i: 'slp', k: 'b', v: .66, lo: 28, rel: .025, gate: .9 }, ep: { i: 'ep', k: 'c', v: .36, vo: [57, 75], n: 4, strum: .01, rev: .2, chorus: 1, rel: .08 }, gt: { i: 'gtm', k: 'c', v: .44, vo: [64, 80], n: 3, pan: -.45, rev: .1, wah: r() < .4 ? 16 : 0 }, pd: { i: 'pad', k: 'c', v: .29, vo: [58, 76], n: 3, rev: .3, sc: 1, rel: .5 }, st: { i: 'str', k: 'c', v: .2, vo: [67, 84], n: 3, rev: .35, rel: .25 }, br: { i: 'brs', k: 'c', v: .32, vo: [60, 78], n: 4, rev: .2, rel: .03, pan: .25 }, l1: P(V, .42, { rev: .25, dl: .22, rel: .08 }), l2: P(W, .46, { rev: .25, dl: .2, rel: .07 }), l3: P(sax, .5, { rev: .25, dl: .25, rel: .07 }) }, kit: { four: { kk: 'X...X...X...X...', s9: '....x.......x...', hc: 'x,.ox,.ox,.ox,.o', ho: '..x...x...x...x.' }, fun: { kk: 'X..x..x...x.....', s9: '....X.......X..,', hc: 'x.oxx.oxx.oxx.o.', ho: '..............x.' }, f: { kk: 'X...X...X.......', s9: '....x..xx.xxX.XX', tm: '..........2.1.0.' }, pc: { tb: '..o...o...o...o.', cg: '......0...13..0.' }, cr: { cr: 'x', kk: 'X...X...X...X...', s9: '....x.......x...', ho: '..x...x...x...x.' } }, sec: { I: S(c1, { n: 4, l1: null, br: '..............x.|................' }), V: S(c1, { l1: T1 }), C: S(c2, { dr: 'cr ' + dr + '*6 f', l2: T2, st: x16, br: '................|......x.x-..x-..' }), S: S(c1, { l3: T3 }), D: S(c2, { tr: 1, dr: 'cr ' + dr + '*6 f', l2: T2, st: x16, br: '......x.x-..x-..' }), B: { n: 4, ch: 'Fmaj7|Em7|Dm7|G9sus', dr: '_*3 f', ep: x16, pd: x16, st: x16 }, O: S(c1, { n: 4, l1: null, pc: '_', br: 'X-..............' }) }, form: r.p(['I V C V C S B D O', 'I V V C S V C D O', 'I V C S B C D O']) };
    },
    campus(r) { const k = r.p(['city', 'lofi', 'chip']), s = MAKE[k](r); s.lv = LV[k]; s.form = r.p(['I A B O', 'I V C O']); if (!s.sec.A) s.form = 'I V C O'; else s.form = 'I A B O'; return s; }
  };
  /* light music under the speakers */
  const bed = r => { const c = r.p(['Fmaj7|Em7|Dm7|Cmaj7', 'Cmaj7|Am7|Dm7|G9sus', 'Am7|D9|Gmaj7|Cmaj7']); return { name: 'bed', bpm: 100 + r.i(16), sw: .12, dl: 3, tape: 7000, wow: .5, vol: .8, part: { dr: { k: 'd', v: .6 }, bf: { i: 'bf', k: 'b', v: .6, lo: 31, rel: .05 }, ky: { i: r.p(['ep', 'gtn', 'mar']), k: 'c', v: .32, vo: [57, 74], n: 4, strum: .012, rev: .15, rel: .1 } }, kit: { a: { rm: '..x..x....x..x..', sh: 'o,o,o,o,o,o,o,o,', kk: 'o.....o.o.....o.' } }, sec: { A: { n: 8, ch: c, dr: 'a', bf: 'r--.f-..r--.f-..', ky: '..x...x..x...x..' } }, form: 'A' }; };
  const jingle = r => { const up = r.p([[67, 72, 76, 79], [72, 74, 79, 84], [64, 67, 72, 76]]); return { name: 'jingle', bpm: 112, once: 1, ring: 1.2, dl: 3, part: { bl: { i: r.p(['vib', 'glk', 'kal']), k: 'm', v: .5, rev: .4, dl: .25, rel: .4 }, st: { i: 'str', k: 'c', v: .22, vo: [60, 78], n: 3, rev: .4, rel: .5 }, dr: { k: 'd', v: .6, rev: .2 } }, kit: { a: { rc: '..o' }, b: { cr: 'o' } }, sec: { A: { ch: 'F G|Cadd9', bl: up.map(m => name(m) + ':3').join(' ') + ' _:4|' + name(up[3] + 5) + ':12 _:4', st: 'x-------x-------|x---------------' } }, form: 'A' }; };

  /* ================= 2. the campus programme ================= */
  const H = { a: { seed: 611, role: 'student', name: '廣播・阿樹' }, y: { seed: 612, role: 'student', sex: 'f', name: '廣播・小葉' } };
  const hour = () => G.hour, greet = () => { const h = hour(); return h < 5 ? '這麼晚還不睡，你明天早八對不對？' : h < 9 ? '早安。沒吃早餐的，現在下樓還來得及。' : h < 12 ? '早上好。第一節已經開始了，你怎麼還在聽廣播？' : h < 14 ? '午安。便當放在販賣機上面，不會自己變熱。' : h < 18 ? '下午好。操場上的球是誰的，請把它帶回家。' : h < 21 ? '晚安。晚餐吃飽了，就輪到洗衣機吃飯了。' : '夜深了。再過不久就要熄燈，牙刷一刷，準備睡覺。'; };
  const cn = n => { const d = '零一二三四五六七八九'; return n < 10 ? d[n] : (n < 20 ? '' : d[floor(n / 10)]) + '十' + (n % 10 ? d[n % 10] : ''); };
  const TALK = {
    joke: [
      [['a', '小葉，妳知道宿舍裡誰最冷靜嗎？'], ['y', '誰？'], ['a', '冰箱。二十四小時都很冷，還會自己關燈。'], ['y', '好，下一則。']],
      [['y', '洗衣機為什麼沒有朋友？'], ['a', '因為它講話一直繞圈子？'], ['y', '因為每次聊到重點，它就脫水了。']],
      [['a', '我昨天跟販賣機吵架。'], ['y', '結果呢？'], ['a', '它不找零，我不找碴，我們扯平。']],
      [['y', '有同學問，為什麼拖鞋最後都只剩一隻？'], ['a', '因為另一隻出門去找它了。'], ['y', '所以它們兩個永遠在擦身而過。'], ['a', '這是今天最悲傷的故事。']],
      [['y', '如果你半夜聽到走廊有腳步聲，不要緊張。'], ['a', '是巡房的隊長嗎？'], ['y', '對。所以要緊張。']],
      [['a', '泡麵只要三分鐘，為什麼我每次都要等半小時？'], ['y', '因為飲水機前面排了二十個人。']],
      [['y', '今天的生活小知識，什麼叫烘乾？'], ['a', '就是放進去三雙襪子，拿出來五隻。']],
      [['a', '我在交誼廳打桌球，打到一半，球不見了。'], ['y', '找到了嗎？'], ['a', '找到了，在隊長手上。']],
      [['y', '滅火器最怕別人問它什麼？'], ['a', '什麼？'], ['y', '你最近是不是火氣很大。']],
      [['a', '小葉，為什麼上舖的人都比較樂觀？'], ['y', '因為離天花板近，凡事看得比較開？'], ['a', '因為掉下來的都是下舖在撿。']],
      [['y', '有一位同學的鬧鐘，連續響了四十分鐘。'], ['a', '他還是沒有起床？'], ['y', '他起床了。他起來把電池拔掉，又回去睡。']]
    ],
    tip: [
      [['y', '宿舍小叮嚀。熄燈的意思，是關燈睡覺。'], ['a', '不是關燈打電動。']],
      [['y', '宿舍小叮嚀。洗衣機不是置物櫃。'], ['a', '衣服放在裡面三天，它們會以為自己被領養了。']],
      [['a', '宿舍小叮嚀。吹風機請不要拿來烤吐司。'], ['y', '這不是開玩笑。上禮拜有人試過，整層樓跳電。']],
      [['y', '宿舍小叮嚀。水槍請在洗衣場玩。'], ['a', '走廊是走路用的，不是游泳池。']],
      [['a', '宿舍小叮嚀。滅火器是救火用的。'], ['y', '不是拿來製造舞台效果的。謝謝三樓樂團的配合。']],
      [['y', '宿舍小叮嚀。腳踏車請停在車棚。'], ['a', '停在三樓走廊的那位，我們很佩服你，但是請牽下來。']]
    ],
    lost: [
      [['y', '失物招領。藍白拖鞋一隻，左腳。'], ['a', '失主請帶著右腳來認領。']],
      [['a', '失物招領。有人在二樓浴室撿到一首歌，只唱到一半。'], ['y', '拜託失主，把副歌唱完。']],
      [['y', '失物招領。鑰匙一串，上面掛著一隻小熊。'], ['a', '小熊很擔心你。']],
      [['a', '失物招領。販賣機底下撿到零錢，一共四十七元。'], ['y', '已經全部投回販賣機了，謝謝它的招待。']]
    ],
    song: [
      [['y', '點歌時間。三樓的同學，點給洗衣場三號機。他說，我等你，等了一整個晚上。']],
      [['a', '點歌時間。匿名同學要點給櫃台阿姨。他說，謝謝妳，沒有問我半夜為什麼穿著雨衣。']],
      [['y', '點歌時間。隔壁寢點給隔壁寢。拜託，打呼小聲一點。']],
      [['a', '點歌時間。一位同學點給自己。他說，再撐一下，明天就放假了。']]
    ],
    hot: [
      [['a', '插播一則消息。巡邏人員正在找一位穿藍白拖鞋的同學。'], ['y', '特徵是，跑得很快。']],
      [['y', '現在走廊好像有一點熱鬧。'], ['a', '聽起來是有人在賽跑。提醒那位同學，走廊不要奔跑。']]
    ]
  }, IDS = { lofi: '晚自習電台，八十八點三。書讀不完沒有關係，先把這首聽完。', chip: '像素電台，九十五點一。請按開始。', city: '霓虹海岸，一百零一點五。今晚的風，有汽水的味道。' };

  /* ================= 3. stations ================= */
  const ST = [
    { id: 'lofi', name: '晚自習電台', sub: 'Lo-fi 節拍・讀不完沒關係', mhz: 88.3, color: '#8f7bd8' }, { id: 'chip', name: '像素電台', sub: '八位元音樂・請按開始', mhz: 95.1, color: '#4fd07a' }, { id: 'city', name: '霓虹海岸', sub: '城市流行・晚風與汽水', mhz: 101.5, color: '#ff6fa5' }, { id: 'campus', name: '碧苑之聲', sub: '校園廣播・阿樹與小葉', mhz: 107.9, color: '#f2b84b' }
  ];
  const R = A.radio = { stations: ST, current: null, song: null }, SEED = floor(random() * 1e6); let cur = null, player = null, item = null, say = null, gap = 0, joined = false, held = false, loadT = 0, bedP = null, resume = null, dk = 1;
  const rng = n => { const f = BY.rng(n); return Object.assign(() => f(), { a: (a, b) => a + (b - a) * f(), i: k => floor(f() * k), p: l => l[floor(f() * l.length)] }); };
  /* what a station sends next */
  const state = {}; const next = s => {
    const q = state[s.id] || (state[s.id] = { n: floor(random() * 5), used: [], since: 0, plan: [] }), n = q.n++, r = rng(SEED + s.id.length * 7717 + s.mhz * 10 + n * 131 | 0);
    const fresh = l => { const c = l.filter(x => !q.used.includes(x)), x = (c.length ? c : l)[floor(random() * (c.length || l.length))]; q.used.push(x); if (q.used.length > min(26, l.length * 2)) q.used.shift(); return x; };
    if (s.id === 'campus' && !q.plan.length) { const h = floor(hour()), m = floor((hour() % 1) * 60); q.plan = [{ t: 'jingle' }, { t: 'talk', l: [['y', '碧苑之聲，校園廣播。我是小葉。'], ['a', '我是阿樹。講給走廊聽，也講給你聽。'], ['y', `現在時間，${cn(h)}點${m ? (m < 10 ? '零' : '') + cn(m) + '分' : '整'}。${greet()}`]] }, { t: 'talk', k: 'joke' }, { t: 'talk', k: 'song' }, { t: 'song' }, { t: 'jingle' }, { t: 'talk', k: 'tip' }, { t: 'talk', k: 'joke' }, { t: 'talk', k: 'lost' }, { t: 'song' }]; }
    if (s.id === 'campus') { const p = q.plan.shift(); if (p.t === 'song') return { t: 'song', song: compose('campus', r, fresh) }; if (p.t === 'jingle') return { t: 'jingle', song: jingle(r) }; return { t: 'talk', l: p.l || fresh((BY.law && BY.law.stars > 0 && random() < .7) ? TALK.hot : TALK[p.k]) }; }
    if (++q.since > 2) { q.since = 0; return { t: 'talk', l: [['y', IDS[s.id]]], short: 1 }; } return { t: 'song', song: compose(s.id, r, fresh) };
  };
  const compose = (id, r, fresh) => { const s = MAKE[id](r); s.name = 'radio_' + id; s.title = fresh(TITLES[id]); s.artist = fresh(BANDS[id]); s.sec_ = A.songSec(s); return s; }; A.composeSong = (id, seed) => { const r = rng(seed); return compose(id, r, l => r.p(l)); }; A.radioBed = seed => bed(rng(seed)); A.radioTalk = TALK;
  /* the jokes can be read as well, except while a mission needs the line */
  let subN = null; const sub = (h, t, sec) => { const D = BY.hud; if (!D || !D.sub || G.state !== 'play' || (BY.missions && BY.missions.active)) return; try { if (subN && subN !== h.name) D.sub(subN, null); D.sub(subN = h.name, t, max(1.6, sec || 0) + .5); } catch (e) { G.report('radio', e); } }, unsub = () => { if (!subN) return; try { BY.hud.sub(subN, null); } catch (e) { } subN = null; };
  const stopAll = f => { unsub(); if (player) { player.end(f); player = null; } if (bedP) { bedP.end(f); bedP = null; } if (say) { say.stop(); say = null; } };
  const announce = () => { if (R.song) BY.emit('radio_song', R.song); };
  const start = (it, fi) => {
    item = it; if (it.t === 'talk') { it.i = 0; it.wait = .3; const b = bed(rng(floor(random() * 1e6))); it.bed = b; for (const i of A.songNeeds(b)) A.need(['i_' + i], 8); return; }
    for (const i of A.songNeeds(it.song)) A.need(['i_' + i], 7); it.fi = fi || 0; it.wait = A.t + 7; it.on = false;
  };
  const play = it => { const s = it.song; player = A.startSong(s, { vol: s.lv || LV[s.name === 'jingle' ? 'jingle' : cur.id], fadeIn: it.fi ? .5 : .03, fi: it.fi }); player.radio = true; it.on = true; if (it.t === 'song') { const f = s.form.split(' '); let skip = 0; for (let i = 0; i < it.fi; i++) skip += A.compileSong(s, f[i]).n; it.off = skip * 240 / s.bpm; R.song = { title: s.title, artist: s.artist, len: Math.round(s.sec_), get sec() { return it.on && player ? it.off + player.time : it.off || 0; } }; announce(); } else R.song = null; };
  /* loudness of the kinds of music made equal (measured: lofi -19.5, chip -17, city -16 LUFS) */
  const LV = { lofi: .95, chip: .64, city: .7, campus: .75, jingle: .7 };
  R.play = function (i, o) { const s = typeof i === 'number' ? ST[((i % ST.length) + ST.length) % ST.length] : ST.find(q => q.id === i || q.name === i) || (i && i.id && ST.find(q => q.id === i.id)); if (!s) return null; if (cur === s && !(o && o.force)) return s; const was = cur; stopAll(.12); cur = R.current = s; R.song = null; item = null; gap = was || !(o && o.quiet) ? .5 : .1; joined = false; held = false; ride = !!(BY.player && BY.player.state === 'vehicle'); if (ride) last = s.id; autoT = 0; A.play('radio_tune', { vol: o && o.quiet ? .4 : .8 }); BY.emit('radio', s); return s; };
  /* switched on while driving: stops when you get off, and is there again when you get on the next time. Switched on with the phone: goes with you */
  let ride = false, last = null, autoT = 0; BY.on('vehicle_exit', () => { autoT = 0; if (cur && ride) { stopAll(.5); cur = R.current = null; R.song = null; item = null; } }); BY.on('vehicle_enter', () => { if (!cur && last) autoT = A.t + 1.1; });
  R.off = function () { autoT = 0; if (ride) last = null; if (!cur) return; stopAll(.25); cur = R.current = null; R.song = null; item = null; A.play('radio_tune', { vol: .4, rate: .8 }); BY.emit('radio', null); };
  R.next = () => { const i = cur ? ST.indexOf(cur) + 1 : 0; if (i >= ST.length) { R.off(); return null; } return R.play(i); }; R.prev = () => { const i = cur ? ST.indexOf(cur) - 1 : ST.length - 1; if (i < 0) { R.off(); return null; } return R.play(i); };
  R.skip = () => { if (cur) { stopAll(.2); item = null; gap = .3; } };
  A.tickers.push((dt, dr) => {
    if (resume && G.state === 'play' && A.ctx) { const id = resume; resume = null; if (!cur) R.play(id, { quiet: true }); } if (autoT && A.t > autoT && !cur) { autoT = 0; if (BY.player && BY.player.state === 'vehicle') R.play(last, { quiet: true }); } if (!cur || !A.ctx) return; const st = G.state, ok = (st === 'play' || st === 'pause' || st === 'cutscene') && !A.wantsMusic();
    if (!ok) { if (!held) { held = true; if (item && item.t === 'song' && player) { item.fi = player.fi; } stopAll(.5); if (item && item.t === 'talk') item = null; } return; } if (held) { held = false; gap = .6; if (item && item.song) { start(item, item.t === 'song' ? item.fi : 0); } }
    const d = A.stingerOn() ? .2 : 1; if (d !== dk) { dk = d; if (player) player.fade(player.gain * d, d < 1 ? .25 : 1.6); } if (st === 'pause' && say) return; gap -= dr; if (gap > 0) return;
    if (!item) { const it = next(cur); let fi = 0; if (!joined && it.t === 'song') { const n = it.song.form.split(' ').length; fi = random() < .75 ? 1 + floor(random() * max(1, n - 3)) : 0; } joined = true; start(it, fi); return; }
    if (item.t === 'talk') {
      if (!bedP && !item.short && (A.songLoaded(item.bed) > .9 || item.i > 0)) bedP = A.startSong(item.bed, { vol: .3, fadeIn: .6 }); if (say && say.playing) return; if (say) { say = null; item.wait = .22 + random() * .25; } item.wait -= dr; if (item.wait > 0) return;
      const l = item.l[item.i++]; if (!l) { if (bedP) { bedP.end(1.2); bedP = null; } item = null; gap = .7; return; } const h = H[l[0]]; say = A.say(l[1], { seed: h.seed, role: h.role, sex: h.sex, mood: item.i === item.l.length ? 'happy' : undefined, main: true, bus: 'music', vol: .95 }); sub(h, l[1], say.sec); return;
    }
    if (!item.on) { if (A.songLoaded(item.song) > .94 || A.t > item.wait) play(item); return; } if (!player || player.dead || player.done) { player = null; item = null; gap = cur.id === 'campus' ? .3 : .9; }
  });
  BY.on('title', () => { stopAll(.4); cur = R.current = null; R.song = null; item = null; });
  (A.onreset = A.onreset || []).push(() => { stopAll(.3); cur = R.current = null; R.song = null; item = null; resume = null; ride = false; last = null; autoT = 0; }); A.onsave = () => ({ radio: cur ? cur.id : null }); A.onload = o => { resume = o.radio || null; };
})();
