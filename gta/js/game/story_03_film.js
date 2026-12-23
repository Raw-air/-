/* 碧苑 — chapter 3: 宿舍介紹影片 (fifteen shots like in the real house video, viewfinder, rating, premiere). (owner: missions)
   BY.story.film.POSES[key] = {name, pos:[x,y,z], yaw, pitch}    camera poses (degrees, yaw 0 = north) ; solved poses of the real video, others from the plan
   BY.story.film.pose(key) -> {x,y,z (floor), eye, yaw, pitch (radians), name}      .rate(pose, {x,y,z (eye), yaw, pitch, shake}) -> {score 0..100, rank 'S'|'A'|'B'|'C', d (m), a (deg)}
   BY.story.film.grab(w, h) -> canvas  cut-out of the current picture      .finder(M, pose, o) -> Promise<{score,rank,img}>   the phone with frame, target and record button */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, U = BY.missions.util, ST = BY.story, UI = BY.missions.ui, RAD = Math.PI / 180;

  /* ================= numbers and texts ================= */
  const N = { reward: 300, pay: { S: 40, A: 30, B: 20, C: 10 }, rank: [['S', 86], ['A', 68], ['B', 45], ['C', 0]], posFull: .5, posMax: 1.5, dirFull: 4, dirMax: 20, rec: 1.7, ring: 1.5, time: 780, eye: 1.62 };
  /* pos/yaw/pitch: camera of the real video (docs/cams) ; at: place of the table in missions.js, the camera stands there and looks at the thing (back = metres further away, up = eye height, turn/tilt in degrees) ; near: the real camera was held low, this far from its subject: a standing player has to look further down */
  const POSES = {
    gate: { name: '正門口', pos: [-11.03, 1.70, 45.66], yaw: 45, pitch: 9.6 },
    reader: { name: '刷卡機', at: 'reader', back: .35, up: 1.5, tilt: -8 },
    counter: { name: '櫃台', pos: [-3.90, 1.55, 31.11], yaw: -70, pitch: -12.2 },
    board: { name: '公告欄', pos: [-3.60, 1.56, 31.05], yaw: 8, pitch: -10.4 },
    lounge: { name: '交誼廳', pos: [.52, 1.55, 27.17], yaw: -38.8, pitch: -9.9 },
    vending: { name: '販賣機', at: 'vending', back: 1.2, up: 1.45, tilt: -3 },
    captain: { name: '中隊長室', at: 'room:113', back: .5, up: 1.55, tilt: 6 },
    warden: { name: '舍長室', pos: [3.36, 1.42, 31.50], yaw: 70.9, pitch: 1.5 },
    yard: { name: '曬衣場', pos: [12.24, 1.57, -.79], yaw: 165.9, pitch: -9.1 },
    water: { name: '飲水機', pos: [1.52, 1.43, -.71], yaw: 142.5, pitch: -29.3, near: 1.1 },
    dryer: { name: '烘衣機', at: 'dryer1', back: .5, up: 1.5, tilt: -6 },
    washer: { name: '洗衣機', at: 'washer1', back: .5, up: 1.5, tilt: -14 },
    bath: { name: '浴室', pos: [-5.06, 1.41, -2.06], yaw: 69.9, pitch: -11.8 },
    blowers: { name: '吹風機', pos: [.27, 1.10, -2.20], yaw: -121.4, pitch: -20.7, near: 1.2 },
    court: { name: '中庭', pos: [2.53, 1.36, 5.17], yaw: -160, pitch: 7.5 }
  };
  const ACTS = [['gate', 'reader', 'counter', 'board', 'lounge'], ['vending', 'captain', 'warden', 'yard', 'water'], ['dryer', 'washer', 'bath', 'blowers', 'court']];
  const T = {
    title: '宿舍介紹影片', brief: '舍長老K要拍宿舍介紹影片。十五個地方，一支手機，零預算。',
    call: ['我是老K。你手機有鏡頭嗎？', ['me', '有……大家的手機都有。'], '很好。你被錄取了。來一樓舍長室，不用試鏡。'],
    intro: [
      ['kay', '217？手穩不穩？'], ['me', '還可以。'], ['kay', '寢室不夠的時候學校問我們要什麼，我說要新冷氣。他們說好，給我們一支{b:宿舍介紹影片}。', { mood: 'angry' }], ['me', '……那是同一筆預算嗎？'], ['kay', '預算是我。演員是我。攝影是你。'],
      ['kay', '十五個地方，直的拍，手不要抖。地上我貼了標記，站上去，對準方框，按住錄影。'], ['me', '有酬勞嗎？'], ['kay', '拍得好一顆四十，拍得差一顆十塊。拍到自己的拇指，倒扣。'], ['kay', '我在監視器前面看。我什麼都看得到。……除了我自己老了這件事。']
    ],
    act: ['第一幕：門面', '第二幕：靈魂', '第三幕：真相'], actSay: ['先從門面開始。人家看的是大門，住的是裡面。', '很好，進入靈魂。一棟宿舍的靈魂就是販賣機。', '最後一幕，有水的地方。人在有水的地方最真實。'],
    go: (n, l) => `拍攝場景 {b:${n}/5}：${l}`, shootHelp: '走到地上的黃圈。拿起手機後：對準{b:虛線框}，按住 {key:attack} 錄影，不要晃。{key:aim} 放下手機。',
    rec: '錄影中', hold: '按住錄影', align: '對準方框', close: '再站準一點', steady: '不要晃！', again: '重拍？', keep: '收工，下一顆', redo: '重拍一次', rankT: { S: '神之手', A: '很可以', B: '勉強', C: '這是什麼' },
    say: {
      gate: ['我要大門，不是要天空。……不過天空拍得不錯。', '可以。有學校的感覺，也有貸款的感覺。', '漂亮。我第一次覺得這棟樓有打扮過。'],
      reader: ['我看到一面牆。它很白，謝謝。', '感應鈕，再刷卡。順序都拍進去了，好。', '這顆可以當教材。以後有人刷不進來，我就放給他看。'],
      counter: ['秀琴阿姨被你切掉半個頭。她會知道的。', '櫃台有了，阿姨也有了，連她在看的八點檔都有了。', '阿姨說這顆把她拍瘦了，叫你去領糖果。'],
      board: ['公告看不到字。……沒關係，本來也沒有人在看。', '清楚。連去年的迎新海報都很清楚。', '這是史上第一次有人認真看公告欄。'],
      lounge: ['沙發呢？我只看到地板。地板也不夠亮。', '交誼廳拍出來好像有人在交誼。', '看起來好舒服。可惜你不能住這裡。……真的不能，已經有人睡在那邊了。'],
      vending: ['四台只拍到一台半。它們會吵架。', '四台都有，公平。', '它們看起來像一個樂團。左邊那台是主唱。'],
      captain: ['中隊長室的門牌歪了。是牌歪還是你歪？', '有威嚴。敲門之前會先想一下的那種。', '看完這顆，全棟會自動把音樂關小聲。'],
      warden: ['這是我的門。你把它拍得好像倉庫。', '嗯，我的門。它比我上鏡。', '……我可以把這顆傳給我媽嗎？'],
      yard: ['有人的內褲在正中間。重點不是它。', '光線好。衣服好像在開運動會。', '這顆好美。有風、有光、有不知道是誰的浴巾。'],
      water: ['飲水機在哭。你把它拍得好難過。', '紅色燙、藍色冰，一看就懂。', '看完好渴。這就叫廣告。'],
      dryer: ['烘衣機後面那個人影是誰？……是你的倒影。', '有拍到「故障」那張紙，很誠實。', '轉起來了！好像太空站！'],
      washer: ['洗衣機蓋子開著，看起來很驚訝。', '四台洗衣機，三台沒有人來收。寫實。', '好乾淨的一顆。比洗出來的衣服乾淨。'],
      bath: ['起霧了，我只看得到一團白色。……也好。', '通風、明亮、沒有拍到人。完美的浴室鏡頭。', '二十九間，一望無際。壯觀。'],
      blowers: ['吹風機沒有開，可是你的手在抖。', '公用吹風機，免自備。這句我要念在旁白裡。', '這角度，像髮廊。碧苑沙龍。'],
      court: ['中庭拍一半。另外一半是你的拇指。', '籃框、樓梯、三層走廊，這就是碧苑。', '……好，這顆放最後。我需要去洗個臉。']
    },
    leiIn: ['lei', '在——拍——什——麼——！'], leiQ: '雷教官走進畫面了', leiA: [['請教官離開畫面', 'out'], ['教官，請入鏡！', 'in']], leiOut: [['me', '報告教官，在拍宿舍介紹影片，可以請您……'], ['lei', '可以。我很低調。你就當我是一面牆。']], leiKeep: [['me', '教官，您站這裡剛剛好。'], ['lei', '喔？那我要做什麼表情？'], ['me', '平常的就好。'], ['lei', '這就是平常的！'], ['kay', '……留著。有他，招生就穩了。沒有人敢不看完。']],
    bathObj: '進浴室前，先喊一聲「{b:攝影！}」', bathUse: '大喊「攝影！」', bathMe: '攝——影——喔——！', bathAns: ['等一下！毛巾！我的毛巾！', '不要拍我！我只洗了一半！', '拍我右臉！右臉！'], bathOk: '裡面安靜了。聽起來像二十九個人同時憋氣。', bathNo: ['嘩——！（一塊肥皂飛出來。）', '喊一聲「攝影」啦！'],
    home: '回{b:舍長室}找老K，錄最後一句旁白', last: [['kay', '畫面都有了。最後一句旁白，你來念。'], ['me', '為什麼是我？'], ['kay', '我念過了。聽起來像恐嚇。你唸：「你要不要住碧苑？」']], lastQ: '用什麼口氣唸？', lastA: [['熱血：「你！要不要！住碧苑！」', 'hot'], ['溫柔：「你……要不要住碧苑？」', 'soft'], ['平淡：「你要不要住碧苑。」', 'flat']],
    lastR: { hot: ['像在賣夜市的菜刀。……我買了。', '你！要不要！住碧苑！'], soft: ['像前女友半夜傳訊息。危險，可是有用。', '你……要不要住碧苑？'], flat: ['像在問人家要不要加蔥。很好，這就是宿舍。', '你要不要住碧苑。'] },
    show: '首映會', showBy: '導演：老K　攝影：217　主演：這棟樓', danmu: ['217 拍的？', '前方教官注意', '這是我家！！', '我的浴巾在 0:42', '阿姨好', '那台會吃錢', '為什麼有點好哭', '雷教官入鏡 wwwwww', '拇指 +1', '招生組給過', '冷氣呢？', '原來有公告欄', '這運鏡可以', '阿凱的泡麵牆呢', '住四年的我也沒看過這裡', '我住這邊我怎麼不知道這麼美', '左腳拖鞋出現了', '安靜，要開始了', '這棟樓瘦了'],
    end: [['kay', '嗯。'], ['me', '……「嗯」是好還是不好？'], ['kay', '我上一次說「嗯」，是我畢業那天。'], ['kay', '錢拿去。以後有事，來敲舍長室。敲三下，敲兩下的是教官。']],
    post: '宿舍介紹影片出來了。看了三遍，第一次發現我們有公告欄。', payNote: (r, n) => `${r} 級　NT$${n}`
  };

  /* ================= poses and rating ================= */
  const F = ST.film = { POSES, ACTS }, cache = {};
  BY.on('ready', () => { for (const k in cache) delete cache[k]; });
  F.pose = key => {
    if (cache[key]) return cache[key]; const e = POSES[key]; let q; if (e.pos) { const g = BY.phys.groundAt(e.pos[0], e.pos[2], e.pos[1] - .4, .15), y = g && e.pos[1] - g.y < 2.6 ? g.y : e.pos[1] - 1.55; q = { x: e.pos[0], y, z: e.pos[2], eye: e.pos[1], yaw: e.yaw * RAD, pitch: e.pitch * RAD }; if (e.near) { q.eye = y + N.eye; q.pitch = Math.atan2(e.pos[1] + Math.tan(e.pitch * RAD) * e.near - q.eye, e.near); } }
    else { const p = U.place(e.at), yaw = BY.yawOf(p.ry || 0) + (e.turn || 0) * RAD, b = e.back || 0; let x = p.x, z = p.z; const s = BY.places.stand({ x: p.x - Math.sin(BY.yawOf(p.ry || 0)) * b, y: p.y, z: p.z + Math.cos(BY.yawOf(p.ry || 0)) * b, ry: p.ry }); if (BY.phys.los(p.x, p.y + 1.4, p.z, s.x, s.y + 1.4, s.z)) { x = s.x; z = s.z; } q = { x, y: p.y, z, eye: p.y + (e.up || 1.55), yaw, pitch: (e.tilt || 0) * RAD }; }
    F.stand(q); q.key = key; q.name = e.name; return cache[key] = q;
  };
  /* the video was also filmed from places where nobody can stand (in the leaf of a door, over a bench): then the nearest free place, forwards rather than backwards */
  F.stand = q => {
    const free = (x, z) => { const g = BY.phys.groundAt(x, z, q.y + .5, .1); return g && Math.abs(g.y - q.y) < .35 && BY.phys.free(x, g.y + .02, z, .27, 1.6) ? g.y : null; }; if (free(q.x, q.z) !== null) return q; let b = null, bs = 1e9; for (let i = 1; i < 76; i++) { const a = i * 2.4, r = Math.sqrt(i) * .13, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, y = free(x, z); if (y === null) continue; const s = r - ((x - q.x) * Math.sin(q.yaw) - (z - q.z) * Math.cos(q.yaw)) * .3; if (s < bs) { bs = s; b = { x, y, z }; } }
    if (b) { q.eye += b.y - q.y; q.x = b.x; q.y = b.y; q.z = b.z; } return q;
  };
  F.rate = (p, c) => { const d = Math.hypot(c.x - p.x, c.z - p.z), a = Math.hypot(BY.wrapPi(c.yaw - p.yaw), c.pitch - p.pitch) / RAD, lin = (v, f, m) => v <= f ? 1 : v >= m ? 0 : 1 - (v - f) / (m - f), s = lin(d, N.posFull, N.posMax) * 40 + lin(a, N.dirFull, N.dirMax) * 40 + (1 - BY.sat(c.shake || 0)) * 20 * (a < N.dirMax ? 1 : 0), score = Math.round(d > N.posMax * 1.6 || a > N.dirMax * 1.8 ? Math.min(s, 20) : s); return { score, rank: N.rank.find(r => score >= r[1])[0], d, a }; };
  /* the current picture, cut to w x h: rendered once more so that the buffer is surely filled */
  F.grab = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; try { const s = document.getElementById('c'), fp = BY.gfx.fp, was = fp && fp.hidden; if (fp) fp.hidden = true; BY.gfx.render(0); if (fp) fp.hidden = was; const k = Math.max(w / s.width, h / s.height), sw = w / k, sh = h / k; c.getContext('2d').drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, 0, 0, w, h); } catch (e) { G.report('film.grab', e); } return c; };

  /* ================= the viewfinder ================= */
  UI.style(`.fv{position:absolute;inset:0}.fv .fvs{position:absolute;top:0;bottom:0;background:rgba(8,10,14,.62)}.fv .fr{position:absolute;left:50%;top:50%;height:90vh;width:50.6vh;transform:translate(-50%,-50%);border-radius:2.6vh;box-shadow:0 0 0 .9vh #15171b,0 0 0 1.1vh #3b3f46}.fv .gr{position:absolute;inset:0;background:linear-gradient(90deg,transparent 33.2%,rgba(255,255,255,.22) 33.2% 33.4%,transparent 33.4% 66.5%,rgba(255,255,255,.22) 66.5% 66.7%,transparent 66.7%),linear-gradient(transparent 33.2%,rgba(255,255,255,.22) 33.2% 33.35%,transparent 33.35% 66.5%,rgba(255,255,255,.22) 66.5% 66.65%,transparent 66.65%)}
.fv .tg{position:absolute;left:50%;top:50%;width:38vh;height:67vh;margin:-33.5vh 0 0 -19vh;border:.35vh dashed rgba(255,255,255,.85);border-radius:1.4vh;transition:border-color .2s,box-shadow .2s}.fv .tg.ok{border:.45vh solid #ffd23c;box-shadow:0 0 3vh rgba(255,210,60,.55)}.fv .ar{position:absolute;font-size:6vh;color:#ffd23c;text-shadow:0 0 1vh #000;opacity:0}.fv .tp{position:absolute;left:0;right:0;top:1.6vh;text-align:center;font-size:2.1vh;font-weight:700;text-shadow:0 1px 4px #000}.fv .tp b{color:#ff4b43}.fv .bt{position:absolute;left:50%;bottom:2.6vh;width:8.4vh;height:8.4vh;margin-left:-4.2vh;border-radius:50%;border:.5vh solid #fff;background:conic-gradient(#ff3b30 var(--p,0%),rgba(255,255,255,.14) 0)}.fv .bt i{position:absolute;inset:1vh;border-radius:50%;background:#ff3b30;transition:.15s}.fv.rec .bt i{inset:2.4vh;border-radius:.6vh}.fv .hn{position:absolute;left:0;right:0;bottom:12vh;text-align:center;font-size:2.2vh;text-shadow:0 1px 4px #000}.fv .fl{position:absolute;inset:0;background:#fff;opacity:0}
.fr-res{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%) rotate(-3deg);background:#f7f4ea;color:#1b2027;padding:1.4vh 1.4vh 1vh;box-shadow:0 2vh 6vh rgba(0,0,0,.5);text-align:center;animation:frin .35s cubic-bezier(.2,1.5,.4,1) both}.fr-res canvas{display:block;height:44vh}.fr-res .rk{position:absolute;right:-3vh;top:-3.4vh;font:900 9vh "Arial Black",sans-serif;color:#ff4b43;-webkit-text-stroke:.35vh #fff;transform:rotate(9deg)}.fr-res p{margin:1vh 0 0;font-size:2.1vh;font-weight:700}@keyframes frin{from{opacity:0;transform:translate(-50%,-30%) rotate(8deg) scale(.7)}to{opacity:1}}
.fshow{position:absolute;inset:0;background:#07080a;overflow:hidden}.fshow .sc{position:absolute;left:50%;top:48%;height:80vh;width:45vh;transform:translate(-50%,-50%);background:#000;box-shadow:0 0 9vh rgba(170,200,255,.28);overflow:hidden;display:flex;align-items:center;justify-content:center;text-align:center;font-size:3vh;font-weight:700}.fshow .sc canvas{position:absolute;inset:0;width:100%;height:100%;animation:fsz 2.2s linear both}@keyframes fsz{from{transform:scale(1.02)}to{transform:scale(1.13)}}.fshow .sc span{position:absolute;left:0;right:0;bottom:5vh;font-size:3.4vh;text-shadow:0 2px 6px #000}.fshow .dm{position:absolute;white-space:nowrap;font-size:2.9vh;font-weight:700;text-shadow:0 0 .5vh #000,0 0 .3vh #000;will-change:transform}`);

  F.finder = async function (M, p, o) {
    o = o || {}; const L = BY.player, el = UI.el('<div class="fvs" style="left:0;width:calc(50% - 25.3vh)"></div><div class="fvs" style="right:0;width:calc(50% - 25.3vh)"></div><div class="fr"><div class="gr"></div><div class="tp"></div><div class="tg"></div><div class="hn"></div><div class="bt"><i></i></div><div class="fl"></div></div><div class="ar">➤</div>', 'fv'), q = s => el.querySelector(s), tg = q('.tg'), ar = q('.ar'), bt = q('.bt'), hn = q('.hn'), tp = q('.tp'); let rec = 0, shake = 0, out = null, away = false, ly = L.yaw, lp = L.pitch, last = ''; U.hud('hide', true, 'finder'); U.combat('hold', 'phone'); el.style.opacity = 0; let auto = false, t0 = 0, hid = false;
    const close = () => { if (!el.parentNode) return; el.remove(); U.hud('hide', false, 'finder'); if (hid && BY.combat) BY.combat.hidden = false; if (BY.combat && BY.combat.held === 'phone') U.combat('hold', null); }; M.stepEnd(close); if (o.title) tp.textContent = o.title; M.want({ kind: 'task', every: .1, hint: T.shootHelp, solve() { L.yaw = p.yaw; L.pitch = p.pitch; auto = true; } });
    await M._wait(dt => {
      /* the phone comes up, then we look through it */ if (t0 < .5) { t0 += dt; el.style.opacity = BY.sat((t0 - .16) / .2).toFixed(2); if (!hid && t0 > .34 && BY.combat) { hid = true; BY.combat.hidden = true; } }
      const E = BY.cam, dy = BY.wrapPi(p.yaw - L.yaw), dp = p.pitch - L.pitch, a = Math.hypot(dy, dp) / RAD, d = Math.hypot(L.body.x - p.x, L.body.z - p.z), ok = a < 7, H = innerHeight, k = H / 2 / Math.tan((E.fov || 60) * RAD / 2); const vis = Math.abs(dy) < 1.2; tg.style.display = vis ? '' : 'none'; if (vis) tg.style.transform = `translate(${(Math.tan(dy) * k).toFixed(1)}px,${(-Math.tan(dp) * k).toFixed(1)}px)`; if (tg.ok !== ok) { tg.ok = ok; tg.classList.toggle('ok', ok); if (ok) U.uis('move'); }
      const off = a > 20; ar.style.opacity = off ? 1 : 0; if (off) { const an = Math.atan2(-dp, dy); ar.style.left = innerWidth / 2 + Math.cos(an) * H * .2 + 'px'; ar.style.top = H / 2 + Math.sin(an) * H * .2 + 'px'; ar.style.transform = `translate(-50%,-50%) rotate(${an.toFixed(2)}rad)`; }
      if (BY.input.pressed('aim') || d > N.ring * 1.9 || L.state !== 'walk') { away = true; return true; } const hold = auto || BY.input.down('attack'); shake = Math.max(0, shake - dt * .25); if (rec > 0) shake = Math.min(1, shake + (Math.abs(BY.wrapPi(L.yaw - ly)) + Math.abs(L.pitch - lp)) * 2.4 + (L.speed > .4 ? dt * 1.4 : 0)); ly = L.yaw; lp = L.pitch;
      if (hold && !L.locked) { if (!rec) { U.sfx('camera_focus'); el.classList.add('rec'); shake = 0; if (o.onRec) o.onRec(); } rec += dt; } else if (rec) { rec = 0; el.classList.remove('rec'); } const pr = Math.min(1, rec / N.rec); bt.style.setProperty('--p', (pr * 100).toFixed(0) + '%'); const t = rec ? (shake > .45 ? T.steady : T.rec) : a > 9 ? T.align : d > N.posFull + .25 ? T.close : T.hold; if (t !== last) { last = t; hn.textContent = t; } return rec >= N.rec;
    });
    M.A.want = null; if (away) { close(); return null; } const e = BY.cam.pos, r = F.rate(p, { x: e.x, y: e.y, z: e.z, yaw: L.yaw, pitch: L.pitch, shake }); r.img = F.grab(270, 480); q('.fl').style.opacity = .9; U.sfx('camera_shutter'); await M.wait(.07); q('.fl').style.transition = 'opacity .3s'; q('.fl').style.opacity = 0; await M.wait(.2); close();
    const c = UI.el('<div class="fr-res"><div class="rk">' + r.rank + '</div><p>' + p.name + '　' + T.rankT[r.rank] + '</p></div>'), box = c.firstChild; box.insertBefore(r.img, box.firstChild); M.stepEnd(() => c.remove()); U.uis(r.rank === 'S' ? 'medal' : r.rank === 'C' ? 'bad' : 'cp'); setTimeout(() => c.remove(), 2300); return r;
  };

  /* ================= the mission ================= */
  const say = (M, l, o) => M.say(l[0], l[1], Object.assign({ quiet: l[0] === 'kay' && !M.actorOf('kay') ? false : undefined }, o));
  const act = i => async function (M, d) {
    d.shots = d.shots || {}; const keys = ACTS[i], left = () => keys.filter(k => !d.shots[k]); if (left().length === 5) { U.hud('note', { title: T.act[i], text: T.actSay[i], icon: '老K', sec: 6 }); U.aud('say', T.actSay[i], { seed: 6112, role: 'warden' }); if (!i) M.help(T.shootHelp, 14); }
    const list = keys.map(k => { const p = F.pose(k); return { key: k, p, at: { x: p.x, y: p.y, z: p.z }, r: N.ring }; }), say5 = () => M.objective(T.go(5 - left().length, left().map(k => POSES[k].name).join('、'))); let bl = {}; for (const e of list) if (!d.shots[e.key]) bl[e.key] = M.blip('film_' + e.key, e.at, { color: 'yellow', label: e.p.name, marker: .8, route: false }); say5();
    while (left().length) {
      const L = BY.player, open = () => list.find(e => !d.shots[e.key] && U.near(e.at, .85, 1.2)); M.want({ kind: 'go', to: list.find(e => !d.shots[e.key]).at, r: .8, hint: T.shootHelp }); await M.until(() => L.state === 'walk' && open()); const e = open(); if (!e) continue; M.A.want = null;
      if (e.key === 'bath' && !M.o.warned) await warn(M);
      const lei = i === 1 && !d.lei && Object.keys(d.shots).length === 7, r = await F.finder(M, e.p, { title: e.p.name }); if (!r) { M.objective(T.go(5 - left().length, left().map(k => POSES[k].name).join('、'))); await M.until(() => !U.near(e.at, 1.2, 1.4), 30); continue; }
      if (lei) { const q = await bomb(M, e); d.lei = q.c; if (q.c === 'in') { r.rank = 'S'; r.score = 100; if (q.img) r.img = q.img; } else { await M.wait(.4); continue; } }
      await M.wait(.9); const lv = r.rank === 'S' ? 2 : r.rank === 'C' ? 0 : r.rank === 'B' ? 0 : 1, l = T.say[e.key][lv]; say(M, ['kay', l]).catch(() => { }); let ok = true; if (r.rank === 'C' || r.rank === 'B') ok = await M.choice([{ text: T.redo, value: 0 }, { text: T.keep + `（${T.payNote(r.rank, N.pay[r.rank])}）`, value: 1 }], { title: T.again }) !== 0;
      if (!ok) { await M.wait(.3); continue; } d.shots[e.key] = r.rank; F.reel = F.reel || {}; F.reel[e.key] = r.img; d.sum = (d.sum || 0) + N.pay[r.rank]; G.earn(N.pay[r.rank], 'film'); if (bl[e.key]) bl[e.key].remove(); G.flag('film_' + e.key, r.rank); if (BY.side && BY.side.photos) BY.side.photos.put(e.key, r.rank, r.img); say5(); await M.wait(.6);
    }
  };
  async function warn(M) {
    const p = U.place('bath'), out = M.o; let hit = false; M.objective(T.bathObj); const L = BY.player, s = M.spot({ x: L.body.x + Math.sin(L.yaw) * .8, y: L.body.y, z: L.body.z - Math.cos(L.yaw) * .8 }, { label: T.bathUse, blip: false, r: 3, prio: 3, fn: () => { hit = true; } }); M.want({ kind: 'use', test: it => it === s.it, list: [s.it] }); let t = 0; await M.until(() => { t += G.dt; return hit || t > 14; }); s.remove(); M.A.want = null; out.warned = true;
    if (hit) { U.hud('sub', '你', T.bathMe, 2); U.aud('say', T.bathMe, { seed: 217, role: 'student', vol: 1 }); await M.wait(1.6); for (let i = 0; i < 3; i++) { U.hud('sub', '（隔間裡）', T.bathAns[i], 2.2); U.aud('say', T.bathAns[i], { x: p.x + i * 2.2 - 2, y: 1.4, z: p.z - 1.6, seed: 40 + i * 7, role: 'student', mood: 'scared' }); await M.wait(1.7); } U.hud('toast', T.bathOk, 3); } else { U.hud('sub', '（隔間裡）', T.bathNo[1], 3); U.hud('toast', T.bathNo[0], 3); M.sfx('slap', L); L.damage && !L.god && L.damage(4, 'soap'); BY.cam.shake(.3, .3); await M.wait(1); }
  }
  /* 雷教官 walks into the picture */
  async function bomb(M, e) {
    const p = e.p, f = BY.places.stand({ x: p.x + Math.sin(p.yaw) * 1.7, y: p.y, z: p.z - Math.cos(p.yaw) * 1.7, ry: BY.ryOf(p.yaw) + Math.PI }), from = BY.places.stand({ x: f.x + Math.cos(p.yaw) * 2.6, y: p.y, z: f.z + Math.sin(p.yaw) * 2.6 }), lei = M.actor('lei', from, { put: 1 }); lei.face(BY.player); await M.walk(lei, f, { sec: 3.5, force: true }); lei.face(BY.player); await M.say(...T.leiIn, { mood: 'angry' });
    const c = await M.choice(T.leiA.map(q => ({ text: q[0], value: q[1] })), { title: T.leiQ, look: lei }) || 'out'; for (const l of c === 'in' ? T.leiKeep : T.leiOut) await M.say(...l); let img = null; if (c === 'in') { if (lei.play) lei.play('point', { dur: 2.4 }); await M.wait(.7); const v = BY.cam.pos; if (F.rate(p, { x: v.x, y: v.y, z: v.z, yaw: BY.player.yaw, pitch: BY.player.pitch }).score >= 45) { img = F.grab(270, 480); U.sfx('camera_shutter'); } } M.drop('lei'); return { c, img };       // the premiere shows him, unless the player has turned away
  }
  async function premiere(M, d) {
    const el = UI.el('<div class="sc"><div>' + T.show + '<br><small style="font-size:1.9vh;font-weight:400">' + T.showBy + '</small></div></div>', 'fshow'), sc = el.firstChild; M.stepEnd(() => el.remove()); let di = 0, dt0 = 0; const l = BY.shuffle ? BY.shuffle(T.danmu.slice()) : T.danmu.slice().sort(() => Math.random() - .5), fly = [];
    const step = dt => { dt0 -= dt; if (dt0 <= 0 && di < l.length) { dt0 = .42 + Math.random() * .5; const s = document.createElement('div'); s.className = 'dm'; s.textContent = l[di++]; s.style.top = 4 + (di * 7 % 11) * 7.6 + 'vh'; s.style.color = ['#fff', '#ffd23c', '#9fe8ff', '#ffb3c8', '#b7f07c'][di % 5]; el.appendChild(s); fly.push({ s, x: innerWidth, v: innerWidth * (.16 + Math.random() * .09) }); } for (const f of fly) { f.x -= f.v * dt; f.s.style.transform = `translateX(${f.x.toFixed(0)}px)`; } return false; };
    const run = async sec => { let t = sec; await M._wait(dt => { step(dt); return M.skipping || (t -= dt) <= 0; }); }; M.sfx('projector'); await run(2.2); const keys = [].concat(...ACTS); for (const k of keys) { sc.innerHTML = '<span>' + POSES[k].name + '</span>'; const im = F.reel && F.reel[k]; if (im) sc.insertBefore(im, sc.firstChild); await run(1.15); if (M.skipping) break; } sc.innerHTML = '<div>「' + T.lastR[d.tone || 'flat'][1] + '」</div>'; U.aud('say', T.lastR[d.tone || 'flat'][1], { seed: 217, role: 'student', mood: d.tone === 'hot' ? 'angry' : null }); await run(3); M.sfx('crowd_cheer', BY.player); await run(1.6); el.remove();
  }

  BY.missions.def({
    id: 'm03', no: 3, title: T.title, brief: T.brief, giver: 'kay', start: 'room:112', after: ['m02'], hours: [8, 17.5], reward: N.reward, call: { after: 14, lines: T.call }, post: { text: T.post, by: '招生組小編', likes: 311 },
    medals: { time: N.time, clean: { t: '至少十顆鏡頭拿到 A 以上', f: A => Object.values(A.d.shots || {}).filter(r => r === 'S' || r === 'A').length >= 10 } },
    stages: [{
      name: '導演', cp: false, async run(M) { const p = U.place('room:112'), a = p.ry || Math.PI / 2, kay = M.actor('kay', BY.places.stand({ x: p.x - Math.cos(a) * .9, y: p.y, z: p.z + Math.sin(a) * .9, ry: Math.atan2(Math.cos(a), -Math.sin(a)) }), { put: 1 }); await M.scene(async S => { kay.face(M.A.double || BY.player); for (const l of T.intro) await S.say(...l); }, { at: BY.places.stand({ x: p.x + Math.cos(a) * .7, y: p.y, z: p.z - Math.sin(a) * .7, ry: a }), fade: true }); M.drop('kay'); }
    }, { name: T.act[0], pos: 'lobby', run: act(0) }, { name: T.act[1], pos: 'vending', run: act(1) }, { name: T.act[2], pos: 'bath_door', run: act(2) }, {
      name: '首映會', pos: 'lobby', async run(M, d) {
        await M.go('room:112', { text: T.home, r: 1.8 }); const p = U.place('room:112'), a = p.ry || Math.PI / 2, kay = M.actor('kay', BY.places.stand({ x: p.x - Math.cos(a) * .9, y: p.y, z: p.z + Math.sin(a) * .9, ry: a }), { put: 1 }), at = BY.places.stand({ x: p.x + Math.cos(a) * .7, y: p.y, z: p.z - Math.sin(a) * .7, ry: a });
        await M.scene(async S => { kay.face(M.A.double || BY.player); for (const l of T.last) await S.say(...l); S.frameShot('close', kay, M.A.double, { dist: 1.45 }); const c = d.tone = await S.choice(T.lastA.map(q => ({ text: q[0], value: q[1] })), { title: T.lastQ }) || 'flat'; G.flag('film_tone', c); await S.say('me', T.lastR[c][1], { shot: 'close', mood: c === 'hot' ? 'angry' : null }); await S.say('kay', T.lastR[c][0]); S.fade(1, .4); await S.wait(.5); await premiere(M, d); S.fade(0, .5); for (const l of T.end) await S.say(...l); }, { at, fade: true });
      }
    }]
  });
})();
