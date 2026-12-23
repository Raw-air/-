/* 碧苑 — the people who enforce the rules: 阿傑 (1F), 冠宇 (2F), 子軒 (3F), 舍長老K, 雷教官 and an over-eager volunteer. (owner: law; the rules themselves: law.js)
   BY.law.guards = BY.guards.list = [{ id, name, role, floor, x,y,z,yaw, npc, state, duty, active (hunting you), out (walking about; false = in his office), aware 0..1, sees, cone:{a: half angle rad, r: metres}, torch }]
   BY.guards.get('c1'|'c2'|'c3'|'w'|'o'|'h')
   BY.guards.take(id) -> npc          a mission borrows him: he stops working until BY.guards.release(id)
   BY.guards.route(id, [marks | {x,y,z}…] | null)      fixed round instead of his own
   BY.guards.send(id, {x,y,z}, text)                   go there and have a look
   STATES  office (hidden, in his room)  desk (in his room and you could look in: sits, dozes at night)  patrol  suspect (stops, stares: 「誰在那邊？」)  look (goes and checks)  ask (「收起來」)  warn (walks up to you)  lecture  chase  tired  cut (gets ahead of you, blocks stairs)  grab  search  down  home  roll  inspect  wake (knocks at 217 at 06:00)  script (borrowed)
   Every state is one entry in the table ST: {in(g, arg), tick(g, dt)}. Seeing and hearing: section 3. Who does what in a hunt: section 5 (director). */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, L = BY.law, P = BY.player, B = P.body, PL = BY.PLAN, T = window.THREE;
  const call = (o, f, ...a) => { if (o && typeof o[f] === 'function') { try { return o[f](...a); } catch (e) { G.report('guards > ' + f, e); } } };
  const snd = (n, o) => call(BY.audio, 'play', n, o), hud = (f, ...a) => call(BY.hud, f, ...a), pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), FY = [0, 0, PL.y2, PL.y3, PL.yR];
  const V3 = (x, y, z) => ({ x, y, z }), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yawTo = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));

  /* ================================================================ 1. persons ================================================================
     run: m/s when chasing (you sprint 4.75, walk 2.45) ; wind: seconds he can run ; eyes: range factor ; grip: how hard it is to break free ; home: his room ; den: room number, seat and standing place in it (marks of the area "rooms") */
  const DEF = [
    { id: 'c1', cast: 'jie', name: '阿傑', role: 'captain', floor: 1, seed: 5101, home: 113, den: [113, 'jie_desk', 'jie'], run: 4.2, wind: 11, eyes: 1, grip: 1, kind: 'strict' },
    { id: 'c2', cast: 'guan', name: '冠宇', role: 'captain', floor: 2, seed: 5202, home: 211, den: [211, 'yu', 'yu_stand'], run: 3.85, wind: 6.5, eyes: .82, grip: .85, kind: 'lazy' },
    { id: 'c3', cast: 'zi', name: '子軒', role: 'captain', floor: 3, seed: 5303, home: 311, den: [311, 'xuan', 'xuan_stand'], run: 4.4, wind: 14, eyes: 1.12, grip: 1, kind: 'keen' },
    { id: 'w', cast: 'kay', name: '老K', role: 'warden', floor: 1, seed: 6112, home: 112, den: [112, 'kay', 'kay_stand'], run: 4.25, wind: 12, eyes: 1.05, grip: 1.2, kind: 'calm' },
    { id: 'o', cast: 'lei', name: '雷教官', role: 'officer', floor: 1, seed: 7001, home: '輔導員', den: [111, 'lei', 'lei_stand'], run: 5.0, wind: 10, eyes: 1.1, grip: 1.45, kind: 'loud' },
    { id: 'h', cast: null, name: '熱心同學', role: 'student', floor: 0, seed: 9417, home: null, run: 4.15, wind: 8, eyes: .95, grip: .6, kind: 'eager', helper: true }
  ];
  /* ---- what they say ---- (kind first, else 'all') */
  const SAY = {
    suspect: { all: ['誰在那邊？', '嗯？有人嗎？', '是不是有人？', '那邊的，出來。', '我好像看到什麼…'], lazy: ['誰啦…不要嚇我…', '嗯？…是貓吧？'], keen: ['有動靜。', '站住，哪一寢的？'], loud: ['誰！', '那邊的！出列！'], calm: ['出來吧，我聽到了。'] },
    hear: { all: ['什麼聲音？', '又是哪一寢在吵？', '那邊在搞什麼？', '我去看看。'], lazy: ['厚…又怎麼了…', '可不可以讓我坐一下…'], keen: ['有狀況，我去確認。'], loud: ['是在拆房子嗎！'], calm: ['有意思，去看看。'] },
    nothing: { all: ['奇怪，沒人啊…', '大概是貓。', '是我太累了嗎…', '算了，沒事。'], lazy: ['沒人，太好了。', '回去坐著好了。'], keen: ['先記錄下來。'], loud: ['下次不要讓我遇到！'], calm: ['跑得倒是挺快。'] },
    call: { all: ['學弟，過來一下！', '那位同學，你過來。', '學弟，等一下，別走。'], lazy: ['欸學弟…你自己過來好不好…'], keen: ['同學，請留步！'], loud: ['那個誰！過來！'], calm: ['學弟，來，聊兩句。'] },
    call2: { all: ['叫你咧，過來！', '你耳機拿下來！', '不要裝沒聽到。'], lazy: ['拜託，不要讓我用跑的…'], loud: ['我數到三！'] },
    flee: { all: ['欸！還跑！站住！', '我話還沒講完！給我回來！', '跑？你跑啊！'], lazy: ['厚唷！真的要跑喔…'], keen: ['目標逃跑，開始追擊！'], loud: ['敢跑！！！'], calm: ['跑也沒用，學弟。'] },
    spot: { all: ['在那邊！', '看到你了！站住！', '不要跑！', '給我站住！'], lazy: ['啊…看到了…真倒楣…'], keen: ['發現目標！', '你跑不掉的！'], loud: ['站——住——！！', '217！我認得你！'], calm: ['找到了。左邊包過去。'], eager: ['學長！他在這裡！這裡！', '我看到了！我有拍下來！'] },
    chase: { all: ['站住！', '走廊不能跑！…我除外！', '你哪一寢的！', '現在停下來還來得及！', '不要逼我用力追！', '你明天不用上課嗎！'], lazy: ['等…等一下啦…', '我午餐白吃了…', '學弟…慢一點…打個商量…', '為什麼是我…'], keen: ['我大隊接力跑最後一棒的！', '這個月績效靠你了！', '你的路線我都背起來了！'], loud: ['跑啊！再跑啊！', '全部給我抓起來！', '你爸媽知道你這樣嗎！', '立——正——！'], calm: ['樓梯就那幾座，你能去哪？', '省點力氣吧。', '我當舍長三年，沒有人跑掉過。…兩個。'], eager: ['中隊長我幫你！', '他往那邊跑了！', '我要當下一任中隊長！'] },
    tired: { all: ['呼…呼…等…等一下…', '喘死我了…', '我膝蓋…'], lazy: ['我不行了…真的不行了…', '呼…我要辭職…'], keen: ['呼…配速…沒抓好…'], loud: ['呼…年輕的時候…你跑不掉…'], calm: ['呼…年紀到了…'] },
    lost: { all: ['人咧？', '嘖，跟丟了。', '他往哪邊跑？', '剛剛還在這的！'], lazy: ['不見了？…那就算了吧？'], keen: ['失去目標，擴大搜索。'], loud: ['給我找！每一間都找！'], calm: ['他沒走遠。分頭。'] },
    search: { all: ['出來啦，我看到你的腳了。', '跑哪去了…', '浴室找過了沒？', '不要躲了，躲不了點名的。', '出來，鹹酥雞分你。', '這裡沒有…', '你明天還是要上課的喔。'], lazy: ['你好好躲，不急…', '找五分鐘就好…', '如果我是他，我會睡覺。'], keen: ['地毯式搜索，一間一間來。', '腳印…是濕的。', '呼吸聲…是我自己的。'], loud: ['出——來——！', '自己走出來，算你半價！', '我聞到了！是心虛的味道！'], calm: ['躲得了一時，躲不了期末。', '衣櫃、廁所、曬衣場，你選哪個？'], eager: ['這裡沒有！', '報告！垃圾桶裡也沒有！'] },
    give: { all: ['算了，腿好痠。', '這次先放過你。', '下次不要讓我遇到。', '收隊。'], lazy: ['太好了，回去吹冷氣。', '沒看到，下班。'], keen: ['已記錄特徵，下次一定。'], loud: ['哼！算你跑得快！'], calm: ['好吧，這局算你的。'], eager: ['蛤？不找了喔？'] },
    grab: { all: ['抓到你了！', '還跑啊！', '這下跑不掉了吧！'], lazy: ['抓到了…終於…可以休息了…'], keen: ['目標到手！'], loud: ['逮到了！！'], calm: ['跑完了嗎？'], eager: ['我抱住他了！快來！'] },
    got: { all: ['217，跟我走一趟。', '記一點。走，去輔導員室。', '好了，結束了，學弟。', '走吧，表格你自己填。'], lazy: ['走啦…我累，你也累吧…'], keen: ['任務完成，收隊！'], loud: ['現——行——犯——！'], calm: ['玩夠了？走吧。'], eager: ['我抓到的！是我抓到的！'] },
    slip: { all: ['唉唷！滑掉了！', '這小子力氣好大！', '啊！我的手錶！'], loud: ['你還敢掙扎！！'], calm: ['不錯嘛，有在練。'] },
    down: { all: ['唉唷喂呀…', '我的腰…', '你完蛋了你！'], lazy: ['我就躺一下…躺一下就好…'], keen: ['這…這要寫報告的…'], loud: ['反了！反了反了！'], calm: ['…這筆我記住了。'] },
    slipper: { all: ['吃我藍白拖！', '看拖鞋！', '接招！'], loud: ['手榴——呃，拖鞋！投擲！'] },
    block: { all: ['這邊我守住了！', '這裡過不去的！', '下不去的，死心吧。'], calm: ['我在這等你很久了。'], lazy: ['我站這邊就好…你們跑…'], keen: ['路口已封鎖！'], loud: ['此路不通！！'] },
    unreach: { all: ['給我下來！', '你爬那麼高幹嘛！危險！', '下來！我不罵你！…才怪！'], loud: ['下——來——！！'], lazy: ['你在上面多待一下沒關係…'] },
    knock: { all: ['裡面有人嗎？', '叩叩，查房。', '裡面的同學，哪一寢的？'] }, knockOk: { all: ['…喔，不好意思。', '好，慢慢洗。', '下次記得開燈。'] },
    hello: { all: ['學弟好。', '吃飽沒？', '嗯，有禮貌，不錯。', '走路不要滑手機。'], strict: ['學弟好。鞋帶綁好。', '拖鞋不要拖地，很吵。', '早睡早起，懂嗎。'], lazy: ['喔…你好…今天好累喔。', '幫我看一下，我瞇五分鐘。', '學弟，有沒有吃的？'], keen: ['學弟好！有沒有發現異常？', '我正在規劃新的巡邏路線。', '有考慮加入中隊長的行列嗎？'], calm: ['217 的，住得習慣嗎？', '有事來 112 找我。沒事也可以，但不要空手。'], loud: ['嗯！精神不錯！', '頭髮！…算了，還可以。', '你爸媽把你交給我，我就要負責！'] },
    tip: { all: ['晚上十點半點名，別忘了。', '曬衣場十一點後會響警報，別說我沒講。', '機器卡錢去找秀琴阿姨登記，不要用踹的。'] },
    wake: { all: ['起床囉！', '六點了，起床！'], lazy: ['起床…拜託…我也不想…'], loud: ['起——床——！！'] },
    roll: { all: ['有！', '在！', '有～', '這裡！'] }, badroll: { all: ['217？…217 不在？', '217 又不在！'] }, goodroll: { all: ['217…好，在。', '217，準時，加一分。'] },
    release: { all: ['下次再犯就通知家長！', '寫一千字悔過書，明天交。', '東西沒收，學期末再來拿。'], loud: ['再讓我抓到一次試試看！'] }
  };
  /* the talking-to, by article */
  const LECTURE = {
    ride: [['走廊是給你騎車的嗎？', '撞到人怎麼辦？下來用牽的。'], ['你以為這裡是環法賽喔？', '下車，用牽的。']], kick: [['那台機器十幾萬，你踹壞你賠喔？', '卡錢去找秀琴阿姨登記，她會退你。']], noise: [['小聲一點，隔壁在準備期中考。', '喉嚨留著上課回答問題。']], curfew: [['現在幾點了？還在外面晃？', '上廁所可以，散步不行。回去睡覺。'], ['十一點過後就不要出來了。', '我看你走回寢室，去。']],
    brandish: [['手上那個收起來。', '這裡是宿舍，不是夜市擂台。']], splash: [['地板濕成這樣，有人滑倒你負責？', '拖把在廁所，等一下拖乾。']], foam: [['滅火器一支八百，火災的時候你噴什麼？', '自己掃乾淨。']], trespass: [['這裡是你可以進來的嗎？', '門口的字有學過吧？出去。']], litter: [['垃圾分類很難嗎？', '撿起來，那邊有桶子。']], climb: [['欄杆是給你爬的嗎？', '你掉下去，我要寫三份報告欸。']], roof: [['屋頂上面沒有寶藏。', '下次再上來，我就把你的鞋子留在上面。']],
    vandal: [['公家的東西就可以亂弄喔？', '弄壞照價賠償，懂嗎？']], harass: [['同學有同學的樣子。', '去跟人家道歉。']], drop: [['從樓上丟東西？砸到人怎麼辦？', '下次我站下面，你試試看。']], soap: [['肥皂是洗澡用的。', '撿起來，彎腰小心。']], lights: [['熄燈了還開燈？', '電費你繳喔？']], absent: [['晚點名你人在哪？', '下次提早跟我講，不然我當你失蹤。']], all: [['第幾次了？自己講。', '下不為例，聽到沒有。'], ['生活公約貼在公告欄，去看一下。', '不是貼好看的。']]
  };
  const RADIO = { see: ['{p}發現目標，請支援！', '他在{p}，往{d}跑了！', '目標在{p}，重複，{p}！', '217 那個，現在{p}！'], up: ['目標上樓了！重複，上樓了！', '他往{p}去了，樓上的準備！'], down: ['目標下樓了，一樓注意！', '他往下跑，樓梯口堵住！'], lost: ['跟丟了，最後位置{p}。', '{p}附近，大家找一下。', '他是不是會隱形？完畢。'], idle: ['收到。', '收到，往那邊去。', '誰把頻道轉到點歌節目的？完畢。', '對講機不要拿來聊天！完畢。', '老K呼叫，大門鎖好沒有？', '報告，鎖好了，我自己也出不去。', '那個…有人有帶水嗎？完畢。', '浴室沒有，廁所沒有，良心也沒有。', '他跑得比我們快，教官。', '不要跟我講理由！'], cut: ['我去{p}堵他。', '{p}交給我。', '我繞過去，你們趕他過來。'] };
  let barkT = 0; const line = (g, k) => { const s = SAY[k]; if (!s) return ''; const a = s[g.d.kind]; return pick(a && (!s.all || Math.random() < .7) ? a : s.all || a); };
  /* bark: at most one shout per second in the whole house, unless it matters */
  const say = (g, k, o) => { const n = g.npc; if (!n || !g.out) return; if (!(o && o.must) && (G.t < barkT || n.down)) return; const t = o && o.text || line(g, k); if (!t) return; barkT = G.t + 1.3 + t.length * .09; g.talkT = G.t + 1.1 + t.length * .13; const shout = o && /shout|call|angry/.test(o.mood || ''), quiet = !!(o && o.quiet) || !(o && o.sub) && (n.seen && g.dist(B) < 14 || !!(BY.missions && BY.missions.active) || g.dist(B) > 18); call(n, 'say', t, { sec: 1.1 + t.length * .13, mood: o && o.mood === 'angry' ? 'angry' : null, loud: !!shout, quiet }); };

  /* ================================================================ 2. the guard ================================================================ */
  /* staff open every door, but nobody unlocks an exit while the house is sealed */
  const KEYS = D => !(L.locked && L.exits && L.exits.some(e => e.d === D)) || !L.indoor(B.x, B.y, B.z); const CONE = 55 * Math.PI / 180, BEAM = 17 * Math.PI / 180; const list = [];
  class Guard {
    constructor(d) { Object.assign(this, { d, id: d.id, name: d.name, role: d.role, floor: d.floor || 2, npc: null, out: false, state: 'office', st: 0, duty: null, active: false, aware: 0, calmT: 9, vis: 0, sees: false, seeT: 99, wind: 1, cone: { a: CONE, r: 16 }, torch: false, pt: rnd(0, .12), mv: 0, moving: false, ok: null, goal: V3(0, -99, 0), goT: 0, run: false, blind: 0, slow: 1, route: null, ri: 0, fixed: null, step: 0, throwT: 6, talkT: 0, px: 0, py: 0, pz: 0, grabN: 0, visit: null, taken: false, spot: null, mem: {}, wait: rnd(0, 6), chatT: rnd(10, 30), handT: 0 }); }
    get x() { return this.npc ? this.npc.x : this.px; } get y() { return this.npc ? this.npc.y : this.py; } get z() { return this.npc ? this.npc.z : this.pz; } get yaw() { return this.npc ? this.npc.yaw || 0 : 0; }
    get free() { return this.out && !this.taken && !(this.npc && this.npc.down); }
    to(s, arg) { if (this.taken && s !== 'script') return; const o = ST[this.state]; if (o && o.out) o.out(this, s); this.prev = this.state; this.state = s; this.st = 0; this.step = 0; this.wait = 0; const q = ST[s]; if (q && q.in) q.in(this, arg); }
    /* walk or run; repeated calls for (nearly) the same goal cost nothing */
    go(p, run, r, near, v) {
      const n = this.npc; if (!n) return; const m = Math.hypot(p.x - this.goal.x, p.y - this.goal.y, p.z - this.goal.z); if (this.moving && this.run === !!run && (m < (near || .5) || G.t - this.goT < .17)) return;
      if (!this.moving && this.ok === false && m < 1.2 && G.t - this.goT < 1.5) return; /* there is no way: do not ask again at once (the caller sees ok === false) */ this.goT = G.t; this.goal.x = p.x; this.goal.y = p.y; this.goal.z = p.z; this.run = !!run; this.moving = true; this.ok = null; const k = ++this.mv, q = call(n, 'goto', V3(p.x, p.y, p.z), { run: !!run, r: r || .35, timeout: 45, keys: KEYS, face: false, v: (v || (run ? this.speed() : 0)) * (this.slow || 1) || undefined });
      if (q && q.then) q.then(o => { if (k === this.mv) { this.moving = false; this.ok = o !== false; } }, () => { if (k === this.mv) { this.moving = false; this.ok = false; } }); else { this.moving = false; this.ok = false; }
    }
    hold() { this.mv++; const was = this.moving; this.moving = false; this.ok = null; this.goal.y = -99; if (was || this.npc && this.npc.go) call(this.npc, 'stop'); }
    speed() { return this.d.run * (L.stars >= 4 ? 1.05 : L.stars === 1 ? .95 : 1); }
    face(p) { call(this.npc, 'face', typeof p === 'number' ? p : V3(p.x, p.y || 0, p.z)); }
    look(p) { call(this.npc, 'look', p); }
    dist(p) { return Math.hypot(this.x - p.x, this.y - p.y, this.z - p.z); }
    walk(p) { return walk(this, p); }
  }
  /* metres on foot (fast estimate), without navigation: straight line and a flight of stairs per storey */
  const walk = (a, b) => { if (BY.nav && BY.nav.ready && BY.nav.est) { const e = BY.nav.est(V3(a.x, a.y, a.z), V3(b.x, b.y, b.z)); if (e < 1e8) return e; } return Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 4; };
  const snap = (x, y, z, o) => { const q = BY.nav && BY.nav.ready && BY.nav.nearest(x, y, z, o || { clr: .35 }); return q ? V3(q.x, q.y, q.z) : V3(x, y, z); };
  const get = id => list.find(g => g.id === id) || null;

  /* ---- bodies: created once, parked invisibly in the office ---- */
  const make = function (g) { if (g.npc || !BY.npc || !BY.npc.spawn) return g.npc; const h = g.homeAt(), n = BY.npc.spawn({ id: 'guard_' + g.id, role: g.role, seed: g.d.seed, name: g.name, x: h.x, y: h.y, z: h.z, ry: BY.ryOf(h.yaw || 0), ai: 'guard', hp: 120, persist: true, team: 'guard' }); if (!n) return null; g.npc = n; n.guard = g; n.vRun = g.d.run; n.mute = true; prompt(g); return n; };
  Guard.prototype.homeAt = function () { if (!this.h) this.h = this.d.home ? L.roomDoor(this.d.home) || V3(0, 0, 25) : V3(0, 0, 25); return this.h; };
  const show = (g, on) => { call(g.npc, 'hide', !on); };
  const place = (g, p, yaw) => { if (!g.npc) return; g.mv++; g.moving = false; g.ok = null; g.goal.y = -99; const y = yaw === undefined ? p.yaw : yaw; call(g.npc, 'tp', y === undefined ? V3(p.x, p.y, p.z) : { x: p.x, y: p.y, z: p.z, yaw: y }); };
  const unseen = g => !g.npc || !(g.npc.seen || BY.npc.spotVisible && BY.npc.spotVisible(g.x, g.y, g.z));
  /* his own room, as the level builders furnished it: a seat and a place to stand. He really lives there, but he is only shown while you are near enough to look in */
  const den = g => {
    if (g.den !== undefined || !g.d.den) return g.den || null; if (!BY.nav || !BY.nav.ready) return null; const q = g.d.den, s = BY.rt.mark('rooms_' + q[0] + '_' + q[1]), t = BY.rt.mark('rooms_' + q[0] + '_' + q[2]) || s; if (!s) return g.den = null;
    /* only when he can really walk out of it: a mark behind a closed wall would lock him in */
    const h = g.homeAt(), p = BY.nav.nearest(t.x, t.y, t.z, { max: 1 }), w = p && Math.abs(p.y - h.y) < .7 && BY.nav.path(p, snap(h.x, h.y, h.z), { keys: () => true }); return g.den = w && w.len < 14 ? { seat: s, at: V3(p.x, p.y, p.z) } : null;
  };
  const nearDen = (g, r) => { const h = g.homeAt(); return Math.abs(B.y - h.y) < 1.6 && Math.hypot(B.x - h.x, B.z - h.z) < r && !!den(g); };
  const asleep = g => !L.stars && G.hour >= (g.role === 'captain' ? 1.5 : .3) && G.hour < 5.8;
  /* he comes out of his door (out of his room and through the real door where there is one) */
  const comeOut = function (g) { if (g.out) return true; if (!make(g)) return false; const e = !g.spawnAt && den(g), h = g.spawnAt || (e ? e.at : g.homeAt()); g.spawnAt = null; g.out = true; place(g, h, e ? yawTo(h, g.homeAt()) : h.yaw); show(g, true); g.npc.doze = false; if (!e) { snd('door_wood_open', { x: h.x, y: h.y + 1, z: h.z }); G.after(.9, () => snd('door_wood_close', { x: h.x, y: h.y + 1, z: h.z })); } g.aware = 0; g.wind = 1; return true; };
  const goIn = g => { if (!g.out) return; g.hold(); const e = den(g), h = g.homeAt(); if (!e) snd('door_wood_close', { x: h.x, y: h.y + 1, z: h.z }); g.out = false; g.active = false; g.aware = 0; g.sees = false; g.npc.doze = false; show(g, false); place(g, e ? e.at : V3(h.ix === undefined ? h.x : h.ix, h.y, h.z)); g.px = h.x; g.py = h.y; g.pz = h.z; };

  /* talking to him: greeting is a good deed (once in a while) ; when he calls you it means "I am coming" */
  const prompt = g => { g.npc.onUse = { label: () => g.state === 'warn' || g.state === 'lecture' ? '「學長好…」（乖乖聽訓）' : g.active ? '「我投降…」（罰款打七折）' : '跟' + g.name + '打招呼', get text() { return this.label(); }, can: () => g.free && g.state !== 'grab' && !g.d.helper && !g.npc.doze, use: () => { if (g.state === 'warn') { g.to('lecture'); return; } if (g.state === 'lecture') return; if (g.active) { L.busted({ by: g, reason: '主動投降', mild: .7 }); return; } greet(g); } }; };
  const greet = function (g) { const n = g.npc; g.wait = 3; if (g.state === 'desk') { g.hi = G.t + 30; g.look(V3(B.x, B.y + 1.5, B.z)); G.after(3.5, () => g.look(null)); } else { g.hold(); g.face(B); call(n, 'play', 'wave', { dur: 1.2 }); } const m = L._.day().hello, k = g.id + Math.floor(G.hour); if (!m[k]) { m[k] = 1; L.good('hello', .5); say(g, 'hello', { must: true }); if (Math.random() < .4) G.after(2.6, () => say(g, 'tip', { must: true })); } else say(g, null, { must: true, text: pick(['好啦好啦，去忙你的。', '打過招呼了。', '嗯。']) }); };

  /* ================================================================ 3. eyes and ears ================================================================ */
  const RO = { see: true, ignore: [] }, BARS = c => c.k === 'box' && c.hi - c.lo < 1.45 && (c.tag === 'rail' || Math.min(c.hx, c.hz) < .09) && !c.isDyn;
  /* share of free view along one line: 1 free, .5 through a railing or a fence, 0 wall */
  const view = function (g, x, y, z) {
    let ox = g.x, oy = g.y + (g.npc._seat ? 1.2 : 1.62), oz = g.z, k = 1; const dx = x - ox, dy = y - oy, dz = z - oz, d = Math.hypot(dx, dy, dz) || 1; let s = 0;
    for (let i = 0; i < 3; i++) { const h = BY.phys.ray(ox + dx / d * s, oy + dy / d * s, oz + dz / d * s, dx, dy, dz, d - s - .05, RO); if (!h) { const F = BY.combat && BY.combat.fx; return F && F.view ? k * F.view(ox, oy, oz, x, y, z) : k; } if (!BARS(h.c)) return 0; k *= .55; s += h.t + .22; if (s >= d - .05) return k; } return 0;
  };
  /* brightness at the player 0..1. By day nobody stands in the dark ; at night the light of the renderer decides: dark corners are safe, a lamp gives you away. It is compared with a corridor whose lamps are on */
  let lightT = 0, light = 1, lampRef = .022, refI = 0; const REFP = [[-5.3, 1.1, 14], [5.3, 1.1, 5], [-5.3, 4.3, 14], [5.3, 7.5, 20]];
  const brightness = () => {
    const X = BY.gfx, n = G.night; if (!X || X.preview || !X.lightAt) return 1 - n * (L.lights ? .35 : .86); if (n < .02) return 1;
    if (n > .95 && L.lights) { const q = REFP[refI++ % 4]; lampRef += (BY.clamp(X.lightAt(q[0], q[1], q[2]), .004, .4) - lampRef) * .1; } return 1 - n * (.86 - .58 * BY.smooth(.2 * lampRef, 1.25 * lampRef, X.lightAt(B.x, B.y + 1.1, B.z)));
  };
  const visibility = function (g) {
    if (L.hidden && !L.hidden.known && L.hidden.kind !== 'laundry' && L.hidden.kind !== 'room') return 0; if (P.state === 'dead' || g.blind > 0 || g.npc.doze) return 0;
    const dx = B.x - g.x, dz = B.z - g.z, dy = B.y - g.y, d = Math.hypot(dx, dz), D = Math.hypot(d, dy), torchOn = BY.gfx && BY.gfx.flashlight && BY.gfx.flashlight.on, veh = P.state === 'vehicle';
    const a = g.doorT > G.t ? 0 : Math.abs(BY.wrapPi(Math.atan2(dx, -dz) - g.yaw)); let r = BY.lerp(5.5, 16, light) * g.d.eyes; if (g.torch && a < BEAM * 1.25) r = Math.max(r, 14); if (torchOn || veh) r = Math.max(r, 17); if (L.stars && g.seeT < 3) r *= 1.35; if (P.crouched) r *= .8; g.cone.r = r; if (D > r) return 0;
    let k = a < .66 ? 1 : a < CONE ? .5 : 0; if (!k) { if (d < 1.7 && Math.abs(dy) < 1 && !(P.crouched && P.speed < 1.5)) k = .45; else return 0; }
    const el = Math.atan2(Math.abs(dy), d); if (el > .95 && !(g.active && d < 2.5)) return 0; if (el > .6) k *= g.active ? .8 : .5; const c = P.crouch > .5, vhead = view(g, B.x, B.y + (c ? .95 : veh ? 1.35 : 1.55), B.z), vbody = view(g, B.x, B.y + (c ? .55 : .95), B.z), v = vhead * .65 + vbody * .35; if (v < .05) return 0;
    let s = v * k * Math.pow(1 - D / (r * 1.04), .6); if (c) s *= .6; if (P.speed < .2) s *= .8; else if (P.sprinting) s *= 1.3; if (L.hidden && L.hidden.kind === 'laundry' && !L.hidden.known) s *= D < 2.4 ? .5 : .06; return Math.min(1.3, s);
  };
  const perceive = function (g, dt) {
    if (!g.out || g.taken || g.npc.down || g.state === 'grab') { g.vis = 0; g.sees = false; g.seeT += dt; return; } RO.ignore = L.bodiesOf(g.npc);
    const v = g.vis = visibility(g), wanted = L.stars > 0, sus = !wanted && !L.ctx && (g.state === 'look' || g.state === 'suspect') ? L.suspect() : null, care = L.off || L.scene ? 0 : wanted ? (g.active ? 5 : 3.2) : L.ctx ? L.ctx.rate * (g.state === 'look' || g.state === 'suspect' ? 1.5 : 1) : sus ? 1.6 : 0;
    if (v > .02 && wanted && G.t - L.exposed < 3) g.aware = 1; /* he knew who was behind that door */
    if (v > .02 && care) { g.aware = Math.min(1, g.aware + v * care * dt * (1 - L.karma * .02)); g.calmT = 0; } else { g.calmT += dt; if (g.calmT > .6) g.aware = Math.max(0, g.aware - dt * (wanted ? .22 : .4)); }
    const was = g.sees; g.sees = v > .02 && g.aware >= 1 && care > 0; if (g.sees) g.seeT = 0; else g.seeT += dt;
    if (g.sees) { if (wanted) { L.spotted(g); if (!was) onSpot(g); } else if (sus) { L.apply(sus, 'found', g); } else if (L.ctx) accuse(g, L.ctx); }
    else if (!wanted && care && g.aware > .38 && v > .02 && (g.state === 'patrol' || g.state === 'home')) g.to('suspect', V3(B.x, B.y, B.z));
  };
  const onSpot = g => { if (!g.active) recruit(g); mark(g, '!'); if (L.mercy && L.stars === 1) { g.lastSpot = G.t; return; } if (L.sightAge() > 2.5 || g.lastSpot === undefined || G.t - g.lastSpot > 7) { say(g, 'spot', { must: g.sayFirst !== false }); } g.lastSpot = G.t; };
  const accuse = function (g, c) { if (c.ask && g.state !== 'ask') { if (G.t - (g.mem.ask || -99) > 8) { g.mem.ask = G.t; g.to('ask', c); } return; } if (g.state === 'ask') return; mark(g, '!'); L.crime(c.key, { force: true, eye: g, place: c.place || undefined }); };

  /* noises. r = metres on foot */
  const noise = function (o) {
    if (!list.length) return 0; let k = 0; const loud = o.r || 10; ears.length = 0; for (const g of list) { if (!g.npc && !g.d.home) continue; if (g.taken || (g.npc && g.npc.down) || g.d.helper && !g.out) continue; const at = g.out ? g : g.homeAt(); if (Math.hypot(at.x - o.x, at.z - o.z) > loud || Math.abs(at.y - o.y) > 7) continue; const d = walk(at, o) + (g.out ? 0 : 5); if (d > loud) continue; if (o.by && o.by === g.npc) continue; g.earD = d + (g.out ? 0 : 6) + (g.role === 'officer' ? 9 : 0); ears.push(g); }
    /* in quiet times the two nearest come and look, not the whole staff */ ears.sort(byEar); let go = 0; for (const g of ears) { const hunt = L.stars > 0 && g.active; if (!hunt && go >= 2 && !(g.state === 'look' || g.state === 'suspect')) continue; if (hear(g, o, 1 - (g.earD - (g.out ? 0 : 6)) / loud)) { k++; if (!hunt) go++; } } return k;
  }; const ears = [], byEar = (a, b) => a.earD - b.earD;
  const hear = function (g, o, k) {
    if (L.stars && g.active) { if (g.sees) return true; if (o.by === 'player') L.spotted(g, false); if (g.state === 'search' || g.state === 'cut' || g.state === 'chase') { g.lure = { x: o.x, y: o.y, z: o.z, t: G.t }; if (g.state !== 'chase' || !L.seen) g.to('search', g.lure); } return true; }
    if (L.off && !CLOCK.test(o.kind || '')) return false; if (/^(patrol|home|look|suspect|office|desk)$/.test(g.state) === false) return true;
    /* on his way to it already: a clock goes on ringing, that does not make him start again */ if ((g.state === 'look' || g.state === 'suspect') && g.spot && Math.abs(g.spot.y - o.y) < 2 && flat(g.spot, o) < 4) { g.mem.hear = G.t; if (g.state === 'look' && g.step === 0 && flat(g.spot, o) > 1.4) { g.spot = { x: o.x, y: o.y, z: o.z, noise: true, clock: CLOCK.test(o.kind || '') }; g.go(snap(o.x, o.y, o.z, { max: 2.5, see: true }), false, .8); } return true; }
    if (G.t - (g.mem.hear || -99) < 3) return true; g.mem.hear = G.t;
    if (!g.out || g.state === 'desk') { if (k < (g.npc && g.npc.doze ? .3 : .15) && !CLOCK.test(o.kind || '') && loudEnough(o)) return true; g.mem.woke = G.t; if (!comeOut(g)) return false; } g.to('suspect', { x: o.x, y: o.y, z: o.z, noise: true, go: true, clock: CLOCK.test(o.kind || '') }); return true;
  };
  const loudEnough = o => (o.r || 0) < 15, CLOCK = /alarm|clock/;
  /* he finds the ringing clock and switches it off */
  const clockAt = p => { const F = BY.combat && BY.combat.fx, l = F && F.bodies; if (l) for (const b of l) if (b.type === 'alarm' && !b.dead && b.ring > 0 && b.ring < 1e6 && Math.hypot(b.x - p.x, b.z - p.z) < 3 && Math.abs(b.y - p.y) < 1.6) return b; return null; };
  const hushClock = function (g) { const b = clockAt(g); if (!b) return false; g.face(b); call(g.npc, 'play', 'sweep', { dur: 1 }); say(g, null, { must: true, text: pick(['誰的鬧鐘啦！', '這鬧鐘哪來的？…沒收。', '現在是幾點，鬧什麼鐘！', '好吵！電池我拔了！']) }); G.after(.7, () => { if (b.dead) return; b.ring = 1e9; snd('breaker', { x: b.x, y: b.y, z: b.z, vol: .6 }); }); return true; };
  let stepT = 0; BY.on('step', s => {
    if (s.who !== 'player' || G.state !== 'play' || L.off || L.scene || (!L.stars && !L.curfew)) return; if (G.t < stepT) return; stepT = G.t + .22; const r = (s.crouch ? 1.3 : s.speed > 5 ? 13 : s.speed > 3.3 ? 9.5 : 3.8) * (G.night > .5 ? 1.35 : .75) * (/metal|steel|grate/.test(s.surf || '') ? 1.25 : 1);
    for (const g of list) { if (!g.out || g.taken || g.sees || g.npc.down) continue; const d = Math.hypot(g.x - s.x, g.z - s.z); if (d > r || Math.abs(g.y - s.y) > 3.5 || walk(g, s) > r * 1.15) continue; if (g.npc.doze) { /* tiptoe past a sleeping captain */ if (d < r * .5) { g.mem.woke = g.mem.hear = G.t; g.to('suspect', { x: s.x, y: s.y, z: s.z, noise: true, go: true }); } continue; } if (L.stars) { if (g.active && L.sightAge() > .8) { L.spotted(g, false); if (g.state === 'search' && G.t - (g.mem.step || -9) > 2.5) { g.mem.step = G.t; g.to('search', { x: s.x + rnd(-1, 1), y: s.y, z: s.z + rnd(-1, 1) }); } } } else if (L.ctx && L.ctx.key === 'curfew' && (g.state === 'patrol' || g.state === 'home') && G.t - (g.mem.hear || -99) > 5) { g.mem.hear = G.t; g.aware = Math.min(.75, g.aware + .3); g.to('suspect', { x: s.x, y: s.y, z: s.z, noise: true, go: true }); } }
  });

  /* ================================================================ 4. states ================================================================ */
  const ST = {
    office: {
      in(g) { if (g.out && !(g.hideT > G.t) && nearDen(g, 11) && g.dist(den(g).at) < 4) { g.to('desk'); return; } goIn(g); g.wait = rnd(25, 70); },
      tick(g, dt) {
        if ((g.wait -= dt) <= 0) { g.wait = 6; if (dutyOf(g) !== 'office' && comeOut(g)) { g.to('patrol'); return; } }
        if (g.hideT > G.t || !nearDen(g, 9)) return; const e = den(g); if (BY.npc.spotVisible(e.seat.x, e.at.y, e.seat.z) || !comeOut(g)) return; call(g.npc, 'sit', e.seat, { now: true }); g.to('desk');
      }
    },
    /* at home in his own room */
    desk: {
      in(g) { g.duty = null; g.active = false; g.visit = null; g.look(null); mark(g, null); g.wait = .5; if (!g.npc._seat) call(g.npc, 'sit', den(g).seat); },
      out(g) { if (g.npc) g.npc.doze = false; },
      tick(g, dt) {
        if ((g.wait -= dt) > 0) return; g.wait = .5; if (dutyOf(g) !== 'office') { g.to('patrol'); return; } if (!nearDen(g, 13) && unseen(g)) { goIn(g); g.state = 'office'; g.wait = rnd(10, 40); return; }
        const n = g.npc; if (!n.doze && g.st > 5 && asleep(g) && !(G.t - (g.mem.woke || -99) < 40)) { n.doze = true; g.hi = 0; } if (n.doze) { if (G.t > (g.hi || 0) && g.dist(B) < 8) { g.hi = G.t + 5.5; call(n, 'say', pick(['Zzz…', '…站住…Zzz…', '…點名…呼…', '…217…Zzz…']), { sec: 2.4, quiet: true, mute: true }); call(BY.audio, 'voice', 'snore', { seed: g.d.seed, at: n, vol: .5 }); } return; }
        if (!L.stars && g.vis > .1 && g.dist(B) < 5 && G.t > (g.hi || 0)) { g.hi = G.t + 50; g.look(V3(B.x, B.y + 1.5, B.z)); G.after(3, () => g.look(null)); say(g, null, { must: true, text: pick(g.d.kind === 'loud' ? ['什麼事！', '喊報告！', '門是擺好看的嗎！'] : g.d.kind === 'lazy' ? ['有事嗎…我在休息…', '喔，你喔…門幫我帶上。'] : ['有事嗎？', '要先敲門喔。', '怎麼了，217？']) }); }
      }
    },

    patrol: {
      in(g) { g.act = null; g.wait = 0; g.duty = null; if (!g.route || !g.fixed) g.route = g.fixed || routeFor(g); g.near = nearest(g); g.ri = g.near; },
      tick(g, dt) {
        if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) { g.look(null); g.act = null; } return; }
        if (dutyOf(g) === 'office' && !g.fixed && g.st > 20) { g.to('home'); return; }
        let r = g.route; if (!r || !r.length) { r = g.route = g.fixed || routeFor(g); g.ri = nearest(g); if (!r.length) { g.wait = 4; return; } } const p = r[g.ri % r.length]; if (!g.moving && g.ok === null) { g.go(p, false, .4); return; }
        if ((g.chatT -= dt) < 0) { g.chatT = rnd(14, 40); if (chat(g)) return; }
        if (!g.moving) { const ok = g.ok; g.ok = null; g.ri = (g.ri + (g.dir || 1) + r.length) % r.length; if (ok && p.act) doAct(g, p); else if (ok && p.wait) g.wait = p.wait; if (!ok) g.wait = .5; if (Math.random() < .06 && !g.fixed) { g.dir = -(g.dir || 1); } }
      }
    },
    /* something moved: stop, turn, stare. aware fills up while you stay in view */
    suspect: {
      in(g, p) { g.hold(); g.spot = p || V3(B.x, B.y, B.z); g.face(g.spot); g.look(V3(g.spot.x, g.spot.y + 1.3, g.spot.z)); mark(g, '?'); say(g, g.spot.noise ? 'hear' : 'suspect', { mood: g.spot.hit ? 'angry' : 'ask', must: true, text: g.spot.hit ? pick(['誰丟的！！', '…誰！給我出來！', '是誰！不要躲！']) : undefined }); snd('hmm', { at: g.npc }); call(BY.audio, 'voice', 'hmm', { seed: g.d.seed, at: g.npc }); },
      tick(g) { if (g.vis > .02 && g.aware > .3) { g.spot = V3(B.x, B.y, B.z); g.face(g.spot); g.mem.keep = G.t; } if (g.st > (g.spot.go ? 1.3 : 1.9)) { if (g.spot.go || g.aware > .3 || G.t - (g.mem.keep || -9) < 1.4) g.to('look', g.spot); else { say(g, 'nothing'); g.to('patrol'); g.wait = .8; } } }
    },
    look: {
      in(g, p) { g.spot = p; g.go(snap(p.x, p.y, p.z, { max: 2.5, see: true }), !!p.run, .8); },
      tick(g, dt) {
        if (g.vis > .02 && g.aware > .45 && g.st > 1 && flat(g.spot, B) > 1.2) { g.spot = V3(B.x, B.y, B.z); g.go(g.spot, false, 1.2); }
        if (g.moving) return; if (g.step === 0) { g.step = 1; g.sweep = 0; g.look(null); g.y0 = g.yaw; if (g.spot.clock && hushClock(g)) { g.sweep = -1.6; g.step = 2; } else if (g.spot.fire && L.alarms.fire) { g.sweep = -1.9; g.step = 2; call(g.npc, 'play', 'push', { dur: .9 }); say(g, null, { must: true, mood: 'angry', text: pick(['誰亂按的！！', '沒有火！大家回去！…誰按的！', '又是假警報！哪一個！']) }); G.after(1, () => L.alarmOff('fire')); } } g.sweep += dt; if (g.sweep < 0) return; const s = g.sweep; if (s < 5.2) { sweep(g, s); if (g.step === 1 && s > 2) { g.step = 2; say(g, 'search'); } } else { say(g, 'nothing', { must: true }); mark(g, null); g.to(dutyOf(g) === 'office' ? 'home' : 'patrol'); }
      }
    },
    /* put that away: some seconds to obey */
    ask: {
      in(g, c) { g.hold(); g.face(B); g.key = c.key; mark(g, '!'); call(g.npc, 'play', 'point', { dur: 1.6 }); say(g, null, { must: true, text: c.ask, mood: 'angry' }); },
      tick(g) { g.face(B); if (!L.ctx || L.ctx.key !== g.key) { if (g.st > .8) { say(g, null, { must: true, text: pick(['這樣才對。', '好，去吧。', '嗯，乖。']) }); g.aware = 0; g.to('patrol'); g.wait = 1.5; } return; } if (g.st > 4 && g.vis > .02) { mark(g, '!'); L.crime(g.key, { force: true, eye: g }); } else if (g.st > 5) g.to('look', V3(B.x, B.y, B.z)); }
    },

    /* first offence: he walks over and wants a word */
    warn: {
      in(g) { mark(g, '!'); g.face(B); g.calls = 0; g.far = 0; g.runT = 0; say(g, 'call', { must: true, mood: 'call', text: g.prev === 'desk' ? pick(g.d.kind === 'loud' ? ['誰准你進來的！！', '給我站好！這裡是你家廚房嗎！'] : ['誰准你進來的？', '欸欸欸，你進來幹嘛？', '這是我房間欸，學弟。']) : L.last && L.last.key === 'absent' ? pick(['217！點名你跑去哪了？過來。', '欸 217，剛剛點名你不在喔。來，講清楚。', '找到了，217。過來一下。']) : undefined }); call(g.npc, 'play', 'wave', { dur: .9 }); g.d0 = g.dist(B); },
      tick(g, dt) {
        const d = g.dist(B); if (!L.mercy || L.stars !== 1) { g.to('chase'); return; } if (g.st < .9) return; g.go(B, d > 9, 1.3, 1, d > 9 ? 0 : 2.15);
        /* running away or slipping out of sight = he chases */
        const away = (P.vx * (B.x - g.x) + P.vz * (B.z - g.z)) / (d || 1); if (away > 3.1 && d > 3) g.runT += dt; else if (away > 1.4 && g.calls > 0 && d > 5) g.runT += dt * .4; else g.runT = Math.max(0, g.runT - dt * .5); if (g.seeT > 1.6) g.runT += dt * .8;
        if (g.runT > .9 || d > 22) { L.flee(g); say(g, 'flee', { must: true, mood: 'angry' }); g.to('chase'); return; }
        if (g.st > 4.5 && !g.calls) { g.calls = 1; say(g, 'call2', { must: true, mood: 'call' }); } if (g.ok === false && !g.moving && g.st > 7 && d > 1.9) { /* you sit where he cannot go: his patience ends */ L.mercy = false; g.to('chase'); return; }
        if (d < 1.9 && Math.abs(B.y - g.y) < 1) g.to('lecture'); else if (g.st > 24) { g.to('chase'); L.mercy = false; }
      }
    },
    lecture: {
      in(g) { g.hold(); g.face(B); g.look(null); mark(g, null); const k = L.last && L.last.key, l = LECTURE[k] || LECTURE.all; g.talk = pick(l).slice(); g.talk.push(pick(g.d.kind === 'lazy' ? ['好了，我講完了，好累。', '就這樣，解散。'] : g.d.kind === 'loud' ? ['聽到沒有！回答我！…好，解散！'] : ['好，去吧，下不為例。', '聽懂就好，走吧。'])); g.next = 0; g.li = 0; call(g.npc, 'play', 'argue', { loop: true, dur: 7 }); tip2(); },
      tick(g) {
        const d = g.dist(B); if (!L.mercy) { g.to('chase'); return; } g.face(B); if (d > 3.6 || g.vis < .02 && g.st > .8) { L.flee(g); say(g, 'flee', { must: true, mood: 'angry' }); g.to('chase'); return; }
        if (g.st >= g.next) { if (g.li < g.talk.length) { const t = g.talk[g.li++]; say(g, null, { must: true, text: t, mood: g.li > 2 ? 'talk' : 'angry' }); g.next = g.st + 1 + t.length * .125; } else { call(g.npc, 'stop'); L.warned(g); } }
      }
    },

    chase: {
      in(g) { g.duty = 'chase'; g.shoutT = rnd(2, 4); g.pathT = 0; g.lostT = 0; if (g.mem.whistle === undefined || G.t - g.mem.whistle > 20) { g.mem.whistle = G.t; if (!g.d.helper && g.role !== 'officer' || Math.random() < .4) { call(g.npc, 'play', 'whistle', { dur: .7 }); snd('whistle', { at: g.npc, vol: 1 }); g.holdT = .55; } } },
      tick(g, dt) {
        if (g.holdT > 0) { g.holdT -= dt; g.face(B); return; } const d = g.dist(B), see = g.seeT < 1.4 || L.sightAge() < 1.2; g.wind -= dt / g.d.wind; if (g.wind <= 0 && !(d < 2.2 && see)) { g.to('tired'); return; }
        if (see) { g.lostT = 0; if (upThere(g)) unreachable(g, dt); else { pursue(g, d); if (g.ok === false && !g.moving) unreachable(g, dt); else if (g.moving && g.npc.speed > .5) { g.stuck = 0; g.off = null; } } if (g.seeT < .3) maybeThrow(g, d, dt); }
        else { const k = L.lkp; if (!k) { g.to('home'); return; } g.go(k, true, .8, .8); g.lostT += dt; if ((!g.moving && (g.st > .5 || g.ok === false)) || g.dist(k) < 1.2 || g.lostT > 9) { say(g, 'lost'); g.to('search', { x: k.x + k.vx * 1.6, y: k.y, z: k.z + k.vz * 1.6, first: true }); return; } }
        if ((g.shoutT -= dt) < 0) { g.shoutT = rnd(3.5, 7); say(g, 'chase', { mood: 'shout' }); }
        if (g.st > 24 && L.stars < 3 && g.seeT < 3) { if (L.escalate(g)) L.radio(g.name, pick(['請求支援！他跑太快了！', '誰有空？來幫我堵一下！'])); }
      }
    },
    tired: {
      in(g) { g.hold(); say(g, 'tired', { must: true, mood: 'tired' }); snd('breath', { at: g.npc, vol: .8 }); call(g.npc, 'play', BY.npc.hasAnim && BY.npc.hasAnim('tired') ? 'tired' : 'cower', { dur: 2.6 }); g.rest = rnd(2.8, 4) * (g.d.kind === 'lazy' ? 1.4 : 1); },
      tick(g, dt) { g.wind = Math.min(1, g.wind + dt / 5); if (g.st > g.rest || (g.dist(B) < 1.5 && g.st > 1 && g.sees)) { g.wind = Math.max(g.wind, .55); g.to(L.stars && g.active ? 'chase' : 'home'); } else if (g.st > 1.2 && g.vis > .02) g.face(B); }
    },
    /* get ahead of him: arg {x,y,z,name} */
    cut: {
      in(g, p) { g.duty = 'cut'; g.post = p; g.arr = false; g.shoutT = rnd(2, 5); g.go(p, true, .4); if (L.stars >= 3 && Math.random() < .6) L.radio(g.name, pick(RADIO.cut).replace('{p}', p.name || L.placeName(p.x, p.y, p.z))); },
      tick(g, dt) { g.wind = g.moving ? g.wind - dt / g.d.wind / 1.6 : Math.min(1, g.wind + dt / 6); const d = g.dist(B); if (g.sees && d < 7.5) { g.to('chase'); return; } if (g.moving) return; if (!g.arr) { g.arr = true; g.st = 0; say(g, 'block'); call(g.npc, 'play', 'point', { dur: 1 }); } const k = L.lkp || B; g.face(yawTo(g, k)); if (g.st > 7 && !L.seen) g.to('search'); }
    },
    /* arg: where to begin. Then the likely hiding places around the last known position */
    search: {
      in(g, p) { g.duty = 'search'; g.visit = g.visit || []; g.sweep = -1; const q = p || nextSpot(g); g.first = !!(p && p.first); if (!q) { g.sweep = 0; g.y0 = g.yaw; return; } g.spot = q; g.go(snap(q.x, q.y, q.z, { max: 3, see: true }), g.first || L.stars >= 3 && Math.random() < .5, .6); },
      tick(g, dt) {
        g.wind = Math.min(1, g.wind + dt / 8); if (g.sees) { g.to('chase'); return; } const h = L.hidden; if (h && h.known && g.dist(B) < 2 && h.kind === 'wardrobe') { pullOut(g); return; }
        if (h && h.known && g.sweep < 0 && g.dist(B) < 14 && flat(g.goal, B) > 1.6) g.go(V3(B.x, B.y, B.z), true, 1.2);
        if (g.sweep < 0) { if (!g.moving || g.st > 16) { g.hold(); g.sweep = 0; g.y0 = g.yaw; g.visit.push(g.spot); if (g.visit.length > 9) g.visit.shift(); if (g.spot && g.spot.knock) knock(g); else if (Math.random() < .5) say(g, 'search', { mood: 'search' }); } return; }
        g.sweep += dt; sweep(g, g.sweep); if (g.sweep > g.len()) g.to('search');
      }
    },
    grab: { in(g) { g.duty = 'grab'; g.hold(); g.face(B); mark(g, null); }, tick(g) { g.face(B); if (!L.grabbed || L.grabbed.g !== g) g.to(L.stars ? 'chase' : 'home'); } },
    down: { in(g) { g.mv++; g.moving = false; g.aware = 0; if (L.grabbed && L.grabbed.g === g) endGrab('free'); mark(g, 'stars'); }, tick(g) { if (g.npc.down) return; g.wind = Math.max(g.wind, .7); mark(g, null); say(g, 'down', { must: true, mood: 'angry' }); if (g.d.helper && Math.random() < .7) { g.active = false; g.to('home'); return; } g.to(L.stars && g.active ? (g.dist(B) < 12 ? 'chase' : 'search') : 'home'); } },
    /* back to work */
    home: {
      in(g) { g.duty = null; g.active = false; g.look(null); mark(g, null); g.visit = null; if (g.d.helper) { const p = farDoor(g); g.go(p, false, .5); return; } if (dutyOf(g) === 'office') { const e = den(g); g.go(e ? e.at : g.homeAt(), false, .35); } else { g.to('patrol'); } },
      tick(g) { if (g.moving && g.st < 60) return; if (g.d.helper) { if (g.dist(B) > 8 || g.vis < .02) { goIn(g); g.state = 'gone'; } else if (g.st > 3) { g.st = 0; g.go(farDoor(g), false, .5); } return; } const e = den(g); g.to(g.dist(e ? e.at : g.homeAt()) < 2 ? 'office' : 'patrol'); }
    },
    gone: { tick() { } }, script: { in(g) { g.active = false; mark(g, null); }, tick() { } },

    /* 22:30: along the doors of his floor */
    roll: {
      in(g) { g.hold(); call(g.npc, 'play', 'whistle', { dur: 1 }); snd('whistle_long', { at: g.npc }); g.list = doorsOf(g.d.floor); g.di = 0; g.go(g.list[0], false, .3); },
      tick(g, dt) {
        if (!L.rollcall) { rolled(g); return; } if (g.wait > 0) { g.wait -= dt; return; } if (g.moving && g.st < 14) return; const p = g.list[g.di]; g.st = 0; if (!p) return; g.face(p.yaw + Math.PI); g.wait = .55;
        if (p.no === 217) { const ok = L.rollCheck(g); say(g, ok ? 'goodroll' : 'badroll', { must: true }); g.wait = 1.6; if (ok) call(BY.audio, 'voice', 'hey', { seed: 217 }); } else if (g.dist(B) < 16 && Math.random() < .55) { say(g, null, { text: p.no + '！', quiet: Math.abs(g.y - B.y) > 2 }); const n = BY.npc.near ? BY.npc.near(p.x, p.y, p.z, 2, q => !q.guard && !q.down)[0] : null; if (n) G.after(.6, () => call(n, 'say', pick(SAY.roll.all), { sec: 1, quiet: true })); }
        g.di++; if (g.di < g.list.length) g.go(g.list[g.di], false, .3); else rolled(g);
      }
    },
    inspect: {
      in(g, fn) { g.fn = fn; g.list = doorsOf(2).filter(p => p.side < 0).filter((p, i) => i % 2 === 0 || p.no === 217); g.di = 0; g.go(g.list[0], false, .3); },
      tick(g, dt) { if (g.wait > 0) { g.wait -= dt; return; } if (g.moving && g.st < 25) return; const p = g.list[g.di]; g.st = 0; if (!p) { g.to('patrol'); return; } g.face(p.yaw + Math.PI); if (g.step === 0) { g.step = 1; g.wait = 1.5; snd('door_knock', { x: p.x, y: p.y + 1.3, z: p.z }); call(g.npc, 'play', 'push', { dur: .8 }); say(g, null, { text: pick(['內務檢查！', p.no + '，開門。', '床鋪、地板、垃圾桶，看一下。']) }); return; } g.step = 0; if (p.no === 217 && g.fn) { const f = g.fn; g.fn = null; g.wait = 2.5; f(g); } else g.wait = rnd(.5, 2); g.di++; if (g.di < g.list.length) g.go(g.list[g.di], false, .3); else if (g.fn) { const f = g.fn; g.fn = null; f(g); } }
    }
  };
  /* 06:00: the captain of your floor knocks at 217 */
  ST.wake = {
    in(g) { g.post = L.roomDoor(217); g.go(g.post, false, .3); },
    tick(g, dt) {
      if (g.wait > 0) { g.wait -= dt; return; } if (g.moving && g.st < 40) return; if (g.step === 0) { g.step = 1; g.wait = .9; g.face(g.post.yaw + Math.PI); if (g.dist(g.post) > 3 || L.stars) { g.to('patrol'); return; } call(g.npc, 'play', 'push', { dur: .8 }); snd('door_knock', { x: g.post.x, y: g.post.y + 1.3, z: g.post.z }); }
      else if (g.step === 1) { g.step = 2; g.wait = 2.4; say(g, 'wake', { must: true, mood: 'call' }); } else g.to('patrol');
    }
  };
  /* the roll call of his floor is over. 217 was missing? then he has a look where people like to be */
  const rolled = g => { if (L.off || !(G.t - (g.mem.absent === undefined ? -99 : g.mem.absent) < 75)) { g.to('patrol'); return; } g.mem.absent = -99; const q = pick([[0, -.95], [-3, 30.2], [PL.xCor - .95, 14]]); say(g, null, { must: true, text: pick(['217 跑哪去了…我去找一下。', '點個名也能點到人不見…', '八成在浴室玩手機，我去看看。']) }); g.to('look', snap(q[0], FY[g.d.floor || 2], q[1])); };
  Guard.prototype.len = function () { return this.d.kind === 'lazy' ? 3.4 : this.d.kind === 'keen' ? 2 : 2.6; };
  /* run after him. Close by: aim at a point behind him, otherwise people brake in front of their goal and never reach anybody who walks on */
  const pursue = function (g, d) {
    if (d > 4 || Math.abs(B.y - g.y) > .8) { const k = Math.min(.6, d * .06); g.go(V3(B.x + P.vx * k, B.y, B.z + P.vz * k), true, .4, d > 9 ? 1.2 : .6); return; }
    const l = Math.hypot(B.x - g.x, B.z - g.z) || 1, ux = (B.x - g.x) / l, uz = (B.z - g.z) / l, e = 1.5; let q = snap(B.x + ux * e + P.vx * .3, B.y, B.z + uz * e + P.vz * .3, { max: .8, see: false }); if (Math.abs(q.y - B.y) > .6 || !BY.phys.los(B.x, B.y + 1, B.z, q.x, q.y + 1, q.z, L.bodiesOf(g.npc))) q = V3(B.x, B.y, B.z); g.go(q, true, .2, .45);
  };
  const tip2 = () => L._.tip('lecture', '{b:聽他講完}就沒事。走開的話，他會追過來。', 5);
  /* head and body turn left, right, back */
  const sweep = (g, s) => { const k = Math.floor(s / .85); if (g.sk === k) return; g.sk = k; g.face(g.y0 + [.9, -.9, 2.6, -2.2, 0, 1.4][k % 6]); };

  /* ---- walking the rounds ---- */
  const COR = PL.xCor - .95, doorsOf = f => { const l = PL.rooms.filter(r => r.floor === f && r.side && !(f === 1 && typeof r.no !== 'number')).map(r => { const d = L.roomDoor(r.no); return { x: r.side * (PL.xCor - 1.05), y: d.y, z: d.z, no: r.no, side: r.side, yaw: r.side < 0 ? Math.PI / 2 : -Math.PI / 2 }; }); const w = l.filter(p => p.side < 0).sort((a, b) => b.z - a.z), e = l.filter(p => p.side > 0).sort((a, b) => a.z - b.z); return w.concat(e); };
  const rings = {}; const ring = function (f) {
    if (rings[f]) return rings[f]; const y = FY[f], l = [], add = (x, z, act, yaw) => { const q = snap(x, y, z); if (Math.abs(q.y - y) < .6 && Math.hypot(q.x - x, q.z - z) < 2) l.push(Object.assign(q, { act, yaw })); };
    for (const z of [26.2, 19.2, 12.2, 5.2]) add(-COR, z, z === 12.2 ? 'rail' : 'door', -Math.PI / 2); add(-4.6, -.85, null); add(0, -.95, 'look', 0); add(4.6, -.85, null); for (const z of [5.2, 12.2, 19.2, 26.2]) add(COR, z, z === 19.2 ? 'rail' : 'door', Math.PI / 2); if (f === 1) { add(3.2, 30.2, 'look', Math.PI); add(-3.2, 31, 'front', Math.PI); add(-1, 27, 'look', 0); } else { add(3, 30.2, 'look', 0); add(-3, 30.2, 'rail', 0); }
    if (BY.nav && BY.nav.ready) rings[f] = l; return l;
  };
  const routeFor = g => { if (dutyOf(g) === 'all') { const f = Math.floor(G.hour * 1.7 + g.d.seed) % 3 + 1; return ring(f); } return ring(g.d.floor || 1); };
  const nearest = g => { let b = 0, bd = 1e9; (g.route || []).forEach((p, i) => { const d = Math.hypot(p.x - g.x, p.z - g.z) + Math.abs(p.y - g.y) * 5; if (d < bd) { bd = d; b = i; } }); return b; };
  const doAct = function (g, p) {
    const n = g.npc, near = g.dist(B) < 22; if (p.act === 'door') { g.wait = 1.7; g.face(p.yaw); call(n, 'play', 'push', { dur: .9 }); if (near) snd('door_handle', { x: p.x, y: p.y + 1, z: p.z, vol: .6 }); } else if (p.act === 'rail') { g.wait = rnd(2.5, 5); g.face(p.x < 0 ? Math.PI / 2 : -Math.PI / 2); } else if (p.act === 'look') { g.wait = 2.6; g.face(p.yaw); } else if (p.act === 'front') { g.wait = 3; g.face(p.yaw); if (near && Math.random() < .3) say(g, null, { text: pick(['進出記得刷卡。', '大門十一點關。', '腳踏車停車棚，不要停門口。']) }); } else g.wait = p.wait || .4;
  };
  const chat = function (g) { if (G.night > .8 && L.curfew || !BY.npc.near || g.dist(B) > 20) return false; const n = (BY.npc.near(g.x, g.y, g.z, 2.6, q => !q.guard && !q.down && q.role === 'student' && !q._tell && q.ai !== 'script') || [])[0]; if (!n) return false; g.hold(); g.ok = null; g.face(n); g.wait = 3.6; const c = pick([['垃圾倒了沒？', '等一下就去！'], ['吃飽沒？', '學長要請客喔？'], ['頭髮太長了吧。', '這是造型啦。'], ['期中考準備得怎樣？', '…什麼期中考？'], ['昨天晚上是不是你們寢在吵？', '不是，是隔壁。'], ['走路不要滑手機。', '喔好。（繼續滑）'], ['衣服收了沒？快下雨了。', '啊！慘了，我忘記了！']]); say(g, null, { text: c[0], must: true }); G.after(1.7, () => { if (!n.down && !n._tell) call(n, 'say', c[1], { sec: 1.8 }); }); return true; };
  /* 'office' | 'patrol' | 'all' (one man for the whole house, after 1:30) */
  const dutyOf = function (g) {
    const h = G.hour, d = g.d; if (g.fixed) return 'patrol'; if (d.helper) return 'office'; if (h >= 1.5 && h < 5.8) return (['c1', 'c2', 'c3'][G.day % 3] === g.id) ? 'all' : 'office'; if (d.role === 'captain' && (h >= 21.8 || h < 1.5)) return 'patrol';
    const slots = { c1: [[6, 9], [10, 13], [15, 19], [20, 21.8]], c2: [[7, 8], [11, 13.5], [16, 18], [19.5, 21.8]], c3: [[6, 12], [13, 17], [18, 21.8]], w: [[9.5, 11], [14, 15], [19, 21.5], [22.6, 23.7]], o: [[10, 10.7], [16, 17], [21.5, 22.2]] }[g.id]; for (const s of slots) if (h >= s[0] && h < s[1]) return 'patrol'; return 'office';
  };
  const farDoor = g => { const l = doorsOf(BY.rt.floorOf(g.y) > 3 ? 3 : BY.rt.floorOf(g.y)); let b = l[0], bd = -1; for (const p of l) { const d = Math.min(30, flat(p, B)) - flat(p, g) * .5; if (d > bd) { bd = d; b = p; } } return b; };

  /* ================================================================ 5. the hunt: who does what ================================================================ */
  /* narrow places of the house: stairs, corners, exits. Built from the plan, put on the walkable ground */
  let chokes = null; const buildChokes = function () {
    const l = []; for (let f = 1; f <= 3; f++) { const y = FY[f], add = (x, z, name, w) => { const q = snap(x, y, z); if (Math.abs(q.y - y) < .7) l.push(Object.assign(q, { f, name, w: w || 0 })); }; add(0, -.95, '北側樓梯口', 2); const s = PL.wingXZ(-.6, 2.4); add(s[0], s[1], '東南樓梯口', 2); add(-COR, .1, '西北轉角'); add(COR, .1, '東北轉角'); add(-COR, 28.6, '西南轉角'); add(COR, 28.6, '東南轉角'); add(-COR, 14, '西側走廊'); add(COR, 14, '東側走廊'); if (f === 1) { add(-3.4, 31, '大門口', 1); add(11, -.85, '曬衣場門口', 1); add(0, 16, '中庭'); } } if (BY.nav && BY.nav.ready) chokes = l; return l;
  };
  /* where can g be before the player gets there? */
  const intercept = function (g, used) {
    const l = chokes || buildChokes(), sp = Math.hypot(P.vx, P.vz), hx = sp > .8 ? P.vx / sp : 0, hz = sp > .8 ? P.vz / sp : 0; let b = null, bs = -1e9; const fy = L.seen ? B : L.lkp || B;
    for (const c of l) { if (used.has(c) || Math.abs(c.y - fy.y) > 3.6) continue; const dp = walk(fy, c), dg = walk(g, c); if (dp < 3 || dp > 34 || dg > dp + 2) continue; const h = sp > .8 ? ((c.x - B.x) * hx + (c.z - B.z) * hz) / (flat(c, B) || 1) : 0, s = c.w * 2 + h * 5 - dp * .22 - Math.max(0, dg - dp + 3) * .8 - (Math.abs(c.y - fy.y) > 1 ? 1.5 : 0) - dg * .05; if (s > bs) { bs = s; b = c; } }
    if (b) used.add(b); return b;
  };
  const NEED = [0, 1, 2, 3, 4, 5]; const recruit = g => { if (g.active || g.taken) return; g.active = true; if (g.npc) g.npc.doze = false; g.visit = []; g.mem.whistle = undefined; g.grabN = 0; };
  /* choose the people for n stars: captains first, the one of this floor before the others;老K from three stars, 雷教官 from four, the volunteer from three (sometimes) and five */
  const muster = function (n, again) {
    const at = L.lkp || B, ok = g => !g.taken && !(g.npc && g.npc.down && !g.active), d = g => walk(g.out ? g : g.homeAt(), at) + (g.out ? 0 : 6) - (g.d.floor === BY.rt.floorOf(at.y) ? 6 : 0); const caps = list.filter(g => g.role === 'captain' && ok(g)).sort((a, b) => (b.active - a.active) || d(a) - d(b)); const want = caps.slice(0, n >= 5 ? 3 : Math.min(2, n)); if (n >= 3) want.push(get('w')); if (n >= 4) want.push(get('o'));
    let k = 0; for (const g of want) { if (!g || g.taken || !BY.npc) continue; if (!g.active) { const late = k++ * 1.2; if (!g.out) { G.after(.4 + late, () => { /* he may have sat down at his desk in the meantime, because you are near his room */ if (L.stars && !g.active && !g.taken && comeOut(g)) { if (g.id === 'o') { L.radio('雷教官', '我是雷教官。我親自處理。', 3); call(BY.cam, 'shake', .12, .4); } recruit(g); assignT = 0; } }); } else recruit(g); } }
    const h = get('h'); if (!again && (n >= 5 || (n >= 3 && Math.random() < .45)) && h && !h.out && !h.taken) { const f = Math.min(3, BY.rt.floorOf(B.y)), l = doorsOf(f).filter(p => { const q = flat(p, B); return q > 9 && q < 26 && !BY.phys.los(B.x, B.y + 1.5, B.z, p.x, p.y + 1.5, p.z); }); if (l.length) { const p = pick(l); h.spawnAt = { x: p.x, y: p.y, z: p.z, yaw: p.yaw }; h.h = h.spawnAt; h.d.floor = f; if (comeOut(h)) { h.active = true; h.to('chase'); say(h, 'chase', { must: true }); } } }
  };
  let assignT = 0, chatterT = 6, lastFloor = 0, mustT = 5; const direct = function () {
    const n = L.stars, act = list.filter(g => g.active && g.free && g.state !== 'grab' && g.state !== 'down'); /* somebody is missing (he was busy in a mission, or asleep): call him again now and then */ if (!(L.mercy && n === 1) && (mustT -= .33) <= 0) { mustT = 5; let k = 0; for (const g of list) if (g.active && !g.d.helper) k++; if (k < NEED[n]) muster(n, true); }
    if (!act.length) { if (!list.some(g => g.active)) muster(n, true); return; }
    const at = L.seen ? B : L.lkp || B; for (const g of act) g.dd = walk(g, at); act.sort((a, b) => a.dd - b.dd); /* the nearest one who may arrest you runs after you, however near the volunteer is ; when that one holds you, everybody comes */ const lead = act.find(g => !g.d.helper); const used = new Set(); for (const g of act) if (g.state === 'cut' && g.post) used.add(g.post);
    if (L.mercy && n === 1) { const w = act.find(g => g.state === 'warn' || g.state === 'lecture') || act[0]; for (const g of act) if (g === w) { if (g.state !== 'warn' && g.state !== 'lecture') { if (g.sees) { L.mode = 'warn'; g.to('warn'); } else if (g.state !== 'search' && g.state !== 'suspect' && g.state !== 'chase') g.to('search', L.lkp ? { x: L.lkp.x, y: L.lkp.y, z: L.lkp.z, first: true } : null); } } L.mode = w.state === 'warn' || w.state === 'lecture' ? 'warn' : L.mode; return; }
    if (L.mode === 'warn') L.mode = 'chase';
    act.forEach((g, i) => {
      if (g.state === 'tired') return; const hot = L.sightAge() < 2;
      if (g.sees || (hot && (g === lead || g.d.helper)) || (hot && g.dd < (clung > 0 ? 26 : 9))) { if (g.state !== 'chase') g.to('chase'); return; }
      if (hot) { if (g.state === 'cut' && g.st < 5 && g.post && walk(B, g.post) > 2.5) return; const c = n >= 2 ? intercept(g, used) : null; if (c) { if (g.post !== c || g.state !== 'cut') g.to('cut', c); } else if (g.state !== 'chase') g.to('chase'); return; }
      if (g.state !== 'search' && g.state !== 'chase' && g.state !== 'cut') g.to('search', L.lkp ? { x: L.lkp.x + (i ? rnd(-3, 3) : 0), y: L.lkp.y, z: L.lkp.z + (i ? rnd(-3, 3) : 0), first: true } : null);
    });
  };
  /* likely hiding places: corridor points, corners, cubicles, laundry, wardrobes of open rooms; nearest to where he probably is, not visited yet */
  let spots = null; const buildSpots = function () { const l = []; for (let f = 1; f <= 3; f++) for (const p of ring(f)) l.push({ x: p.x, y: p.y, z: p.z }); for (const u of BY.rt.uses) if (/^(shower|toilet)$/.test(u.type)) { /* in front of the door, not in its way: he must not push it open by walking there */ const fx = Math.sin(u.ry || 0), fz = Math.cos(u.ry || 0), y = Math.max(0, u.y - 1.1), D = BY.rt.doorAt(u.x + fx * 1.1, u.z + fz * 1.1, y, 1.2), k = D ? Math.max(.4, (D.e.x - u.x) * fx + (D.e.z - u.z) * fz) + .85 : 1.3, q = snap(u.x + fx * k, y, u.z + fz * k, { max: 2.5 }); l.push(Object.assign({}, q, { knock: true, u, D })); } else if (/^(clothesline|wardrobe|fridge|washer|tv|vending)$/.test(u.type)) l.push(snap(u.x + Math.sin(u.ry || 0), Math.max(0, u.y - 1), u.z + Math.cos(u.ry || 0), { max: 2.5 })); for (const q of l) q.room = Math.abs(q.x) > PL.xCor + .1 && q.z > 0 && q.z < PL.gz.K; if (BY.nav && BY.nav.ready) spots = l; return l; };
  const nextSpot = function (g) {
    const l = spots || buildSpots(), k = L.lkp || B, t = Math.min(3.5, L.sightAge() * .5), ex = k.x + (k.vx || 0) * t, ez = k.z + (k.vz || 0) * t, R = L.area ? L.area.r + 4 : 14; let b = null, bs = 1e9; const seen = q => { for (const o of list) if (o.active && o.visit) for (const v of o.visit) if (v && Math.hypot(v.x - q.x, v.z - q.z) < 1.8 && Math.abs(v.y - q.y) < 1) return true; return false; };
    for (let i = 0; i < l.length; i++) { const q = l[i], dy = Math.abs(q.y - k.y); if (dy > (R > 16 ? 3.6 : 1.5)) continue; /* bedrooms are only searched when it gets serious, and never yours without a reason */ if (q.room && (L.stars < 3 || L.ownRoom(q.x, q.y, q.z) && !(L.hidden && L.hidden.known))) continue; const d = Math.hypot(q.x - ex, q.z - ez) + dy * 3; if (d > R + 6) continue; let s = d + Math.hypot(q.x - g.x, q.z - g.z) * .55 + Math.random() * 5 + (seen(q) ? 14 : 0); for (const o of list) if (o !== g && o.active && o.spot && flat(o.spot, q) < 3) s += 6; if (s < bs) { bs = s; b = q; } } return b;
  };
  /* he knocks at a cubicle. You may answer 「有人！」 and he goes away */
  let knockAt = null; const knock = g => { const s = g.spot; if (s.D && s.D.isOpen) { say(g, 'search', { mood: 'search' }); return; } if (s.u) g.face(s.u); snd('door_knock', { x: s.x, y: s.y + 1.3, z: s.z }); call(g.npc, 'play', 'push', { dur: .8 }); say(g, 'knock', { must: true, mood: 'ask' }); if (L.hidden && L.hidden.kind === 'cubicle' && !L.hidden.known && g.dist(B) < 3) { knockAt = { g, t: 4 }; hud('help', '{key:interact} 假裝回答「{b:有人！}」', 4); } };
  BY.rt.addFocus(() => knockAt && knockAt.t > 0 && L.hidden && L.hidden.kind === 'cubicle' ? { score: -5, label: '「有人！」', use: () => { const g = knockAt.g; knockAt = null; call(BY.audio, 'say', '有人！', { seed: 217 }); hud('sub', '你', '有人！', 1.4); G.after(1, () => { say(g, 'knockOk', { must: true }); if (g.state === 'search') g.sweep = 9; L.search = Math.min(.98, L.search + .22); G.stat('bluff', 1); }); } } : null);
  const pullOut = g => { if (!L.hidden) return; L.spotted(g); g.aware = 1; g.to('chase'); g.st = 1; };

  /* somebody he cannot reach (on a machine, on the ledge): shout, throw, call for help */
  let upT = 0, upNow = false; const upThere = g => { if (B.y - g.y < .9 || flat(g, B) > 5) return false; if (G.t > upT) { upT = G.t + .3; const q = BY.nav && BY.nav.ready ? BY.nav.nearest(B.x, B.y, B.z, { max: .9 }) : null; upNow = !q || Math.abs(q.y - B.y) > .6; } return upNow; };
  /* a place some steps away from where he sees you */
  const standOff = g => { let b = null, bs = 1e9; for (let i = 0; i < 12; i++) { const a = i * .5236, r = i & 1 ? 3.1 : 3.9, q = BY.nav && BY.nav.ready ? BY.nav.nearest(B.x + Math.sin(a) * r, g.y, B.z + Math.cos(a) * r, { max: .9 }) : null; if (!q || Math.abs(q.y - g.y) > .8 || flat(q, B) < 2.4 || !BY.phys.los(q.x, q.y + 1.6, q.z, B.x, B.y + 1.1, B.z, L.bodiesOf(g.npc))) continue; let s = flat(q, g) + Math.random() * .6; for (const o of list) if (o !== g && o.off && flat(o.off, q) < 1.5) s += 3; if (s < bs) { bs = s; b = q; } } return b; };
  const unreachable = function (g, dt) {
    g.stuck = (g.stuck || 0) + dt; if (g.stuck > .5 && (!g.off || flat(g.off, B) > 4.8 || flat(g.off, B) < 2.2 || Math.abs(g.off.y - g.y) > 1)) { g.off = standOff(g); if (g.off) g.go(g.off, true, .3); } if (!g.moving) g.face(B); g.look(V3(B.x, B.y + 1.4, B.z));
    if (g.stuck > .9 && (g.unT || 0) < G.t) { g.unT = G.t + 4.5; say(g, 'unreach', { must: true, mood: 'shout' }); if (!g.moving) call(g.npc, 'play', 'point', { dur: 1.2 }); } g.throwT -= dt * 1.6; if (g.throwT > 3.2) g.throwT = 3.2; if (g.stuck > 14) L.escalate(g);
  };

  /* ---- the flying slipper: slows you down, knocks you off high places ---- */
  const shots = []; const maybeThrow = function (g, d, dt) { g.throwT -= dt; if (g.throwT > 0 || g.d.helper) return; if ((L.stars < 2 && !(g.stuck > 1)) || d < 2.6 || d > 11 || g.vis < .3) return; g.throwT = rnd(6, 11) / (L.stars > 3 ? 1.5 : 1); const C = BY.combat, N = C && C.npcAttack && C.NPC_ATTACKS || {};
    /* 雷教官 has a voice instead of a slipper: he stops, breathes in (get out of his cone!) and shouts you off your feet */
    if (g.role === 'officer' && N.shout && d < 6.6 && Math.random() < .75) { g.throwT = rnd(8, 12); g.hold(); g.holdT = 1.6; call(C, 'npcAttack', g.npc, 'player', 'shout', { text: pick(['站——住——！！！', '立——正——！！！', '217——！！！', '給我——趴下——！！！']) }); L._.tip('shout', '雷教官深呼吸的時候，{b:快閃到旁邊}或躲到牆後，不然會被吼飛。', 6); return; }
    say(g, 'slipper', { must: true, mood: 'shout' }); if (N.slipper_throw) { g.hold(); g.holdT = .7; /* a free hand for the slipper */ if (g.npc.carried && g.npc.carried.item === 'flashlight') call(g.npc, 'carry', null); const q = call(C, 'npcAttack', g.npc, 'player', 'slipper_throw', { skill: Math.min(.8, .4 + .08 * L.stars) }); if (q && q.then) q.then(r => { if (r && r.hit) struck(g); }); return; }
    call(g.npc, 'play', 'punch', { dur: .5 }); G.after(.22, () => throwSlipper(g)); };
  /* a slipper found you: whoever stands on a machine or a ledge comes down */
  const struck = function (g) { L._.tip('slipper', '被{b:藍白拖}打到會變慢。左右閃、轉彎，他就丟不準；{key:aim} 還可以擋掉。'); if (P.state !== 'walk' || G.state !== 'play') return; if (g.stuck > .5 && B.y > g.y + .4 && Math.abs(B.y - g.y) < 2.6) { const l = flat(g, B) || 1; P.knock((B.x - g.x) / l * .4, (B.z - g.z) / l * .4, 3.2); } };
  const slipperObj = () => { let o = BY.items3d && call(BY.items3d, 'create', 'slipper'); if (!o) { const m = BY.gfx.dynMaterial({ color: '#2b5fa8', rough: .7 }), w = BY.gfx.dynMaterial({ color: '#e8e8e4', rough: .7 }); o = new T.Group(); const a = new T.Mesh(new T.BoxGeometry(.1, .022, .27), w), b = new T.Mesh(new T.BoxGeometry(.105, .03, .07), m); b.position.set(0, .03, -.03); o.add(a, b); } return o; };
  const throwSlipper = function (g) {
    if (!g.out || g.npc.down || !L.stars || shots.length > 3) return; const x = g.x + Math.sin(g.yaw) * .4, y = g.y + 1.5, z = g.z - Math.cos(g.yaw) * .4, d = Math.hypot(B.x - x, B.z - z), v = 11.5, t = d / v, miss = P.sprinting ? .28 : .1, tx = B.x + P.vx * t * .8 + rnd(-miss, miss) * d * .2, tz = B.z + P.vz * t * .8 + rnd(-miss, miss) * d * .2, ty = B.y + (P.crouched ? .7 : 1.15);
    const o = slipperObj(); o.position.set(x, y, z); BY.gfx.scene.add(o); call(BY.gfx, 'track', o, { y: 0 }); shots.push({ o, x, y, z, vx: (tx - x) / t, vy: (ty - y) / t + 4.9 * t, vz: (tz - z) / t, t: 0, g, hit: false }); snd('slipper_throw', { x, y, z });
  };
  const hitBySlipper = s => { const l = Math.hypot(s.vx, s.vz) || 1, i = { dmg: 4, dx: s.vx / l, dz: s.vz / l, force: 1.2, kind: 'slipper', slow: 1.5, by: s.g.npc, x: s.g.x, y: s.y, z: s.g.z }; if (BY.combat && BY.combat.hurt) call(BY.combat, 'hurt', i); else { P.damage(4, i); slowT = 1.5; } };
  const flyShots = function (dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; if (!s.rest) { const px = s.x, py = s.y, pz = s.z; s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const dx = s.x - px, dy = s.y - py, dz = s.z - pz, l = Math.hypot(dx, dy, dz);
        if (!s.hit && Math.hypot(s.x - B.x, s.z - B.z) < .42 && s.y > B.y + .1 && s.y < B.y + (P.crouched ? 1.15 : 1.75) && P.state !== 'dead' && G.state === 'play') { s.hit = true; snd('slipper_hit', { x: s.x, y: s.y, z: s.z }); hitBySlipper(s); const n = BY.phys.groundAt(B.x, B.z, B.y + .1, .2); if (s.g.stuck > .5 || (n && n.y > s.g.y + .5 && Math.abs(B.y - s.g.y) < 2.5)) P.knock(s.vx, s.vz, 3); s.vx *= -.2; s.vz *= -.2; s.vy = 1.5; L._.tip('slipper', '被{b:藍白拖}打到會變慢。左右閃、轉彎，他就丟不準。'); }
        const h = l > 1e-4 && BY.phys.ray(px, py, pz, dx, dy, dz, l + .03, { ignore: L.bodiesOf(s.g.npc) }); if (h) { const q = s.vx * h.nx + s.vy * h.ny + s.vz * h.nz; s.x = h.x + h.nx * .04; s.y = h.y + h.ny * .04; s.z = h.z + h.nz * .04; s.vx = (s.vx - 1.5 * q * h.nx) * .5; s.vy = (s.vy - 1.35 * q * h.ny) * .5; s.vz = (s.vz - 1.5 * q * h.nz) * .5; s.hit = true; if (l > .02) snd('slipper_land', { x: s.x, y: s.y, z: s.z, vol: .6 }); if (h.ny > .6 && Math.hypot(s.vx, s.vy, s.vz) < 1.2) s.rest = true; } s.o.position.set(s.x, s.y, s.z); if (!s.rest) { s.o.rotation.x += dt * 13; s.o.rotation.y += dt * 5; } else { s.o.rotation.x = 0; s.o.position.y = s.y - .02; } }
      if (s.t > 14) { BY.gfx.scene.remove(s.o); call(BY.gfx, 'untrack', s.o); shots.splice(i, 1); }
    }
  };
  let slowT = 0, slowOn = false, clung = 0; const slowTick = dt => { let k = 1; if (slowT > 0) { slowT -= dt; k = .55; } if (clung > 0) clung -= dt;
    /* the volunteer clings to you. Keep moving and he loses his grip after some seconds */
    for (const g of list) if (g.d.helper && g.out && g.active && g.free && !(g.stun > 0) && g.dist(B) < 1 && P.state === 'walk') { k = Math.min(k, .5); if (!(clung > 0)) { say(g, 'grab', { must: true }); L._.tip('helper', '{b:熱心同學}抱住你了，會變慢。{b:一直跑、一直轉}就能甩開他，不然大家就到齊了。', 6); } clung = .5; g.cling = (g.cling || 0) + dt * (P.sprinting ? 1.5 : P.speed > .6 ? 1.1 : .55); if (g.cling > 3) { g.cling = 0; g.stun = 2.6; g.hold(); say(g, 'slip', { must: true }); snd('cloth_shake', { at: g.npc }); if (g.npc.hit) { const l = flat(g, B) || 1; call(g.npc, 'hit', { dmg: 0, dx: (g.x - B.x) / l, dz: (g.z - B.z) / l, force: 2.4, kind: 'struggle', by: 'struggle' }); } } }
    const on = k < 1; if (BY.combat && BY.combat.slow) { if (on) BY.combat.slow(.25, k); slowOn = on; return; } if (on || slowOn) { P.slow = on ? k : 1; slowOn = on; } };

  /* ================================================================ 6. the grab: tap E to break free ================================================================ */
  /* a key that wants to be hammered in the middle of the screen, the ring round it shows how far you are */
  let gu = null; const grabUI = function (k, hit) {
    if (k === null) { if (gu) { const e = gu.e; gu = null; e.style.opacity = 0; setTimeout(() => e.remove(), 220); } return; }
    if (!gu) {
      if (!document.getElementById('law_css')) { const c = document.createElement('style'); c.id = 'law_css'; c.textContent = '#law_grab{position:fixed;left:50%;top:69%;z-index:12;font-size:clamp(11px,2.1vh,24px);width:7.4em;height:7.4em;margin:-3.7em 0 0 -3.7em;pointer-events:none;transition:opacity .16s;font-family:"Microsoft JhengHei UI","Microsoft JhengHei","PingFang TC",sans-serif;color:#fff;text-align:center;filter:drop-shadow(0 .15em .4em rgba(0,0,0,.55))}#law_grab svg{position:absolute;inset:0;width:100%;height:100%}#law_grab .k{font-size:1.9em;margin:0;animation:lawtap .16s infinite alternate ease-in-out}#law_grab .c{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}#law_grab b{position:absolute;left:-4em;right:-4em;bottom:-1.75em;font-size:1.15em;font-weight:900;letter-spacing:.12em;text-shadow:0 0 .3em #000,0 .08em 0 #000}@keyframes lawtap{from{transform:translateY(-.08em)}to{transform:translateY(.14em) scale(.94)}}'; document.head.appendChild(c); }
      const e = document.createElement('div'); e.id = 'law_grab'; e.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" fill="rgba(12,18,24,.62)" stroke="rgba(12,18,24,.85)" stroke-width="11"/><circle cx="50" cy="50" r="43" fill="none" stroke="#ffd23f" stroke-width="7.500" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/></svg><div class="c">' + (BY.uikit && BY.uikit.keycap ? BY.uikit.keycap('interact') : '<span class="k">E</span>') + '</div><b>連按掙脫！</b>'; document.body.appendChild(e); gu = { e, r: e.querySelectorAll('circle')[1], c: e.querySelector('.c'), v: -1, col: '' };
    }
    const v = Math.round(BY.sat(k) * 100), col = k > .66 ? '#6fe08a' : k > .3 ? '#ffd23f' : '#ff5a52'; if (v !== gu.v) { gu.v = v; gu.r.setAttribute('stroke-dasharray', v + ' 100'); } if (col !== gu.col) { gu.col = col; gu.r.setAttribute('stroke', col); }
    if (hit && gu.e.animate) { gu.e.animate([{ transform: 'scale(1.14) rotate(' + rnd(-5, 5).toFixed(1) + 'deg)' }, { transform: 'none' }], { duration: 130 }); }
  };
  let grabCool = 0; const canGrab = g => grabCool <= 0 && g.free && !g.d.helper && L.stars > 0 && !L.scene && !L.grabbed && G.state === 'play' && !P.god && P.state !== 'dead' && P.state !== 'climb' && P.state !== 'script' && !(L.mercy && g.state !== 'chase');
  const reach = function (g, dt) { g.nearT = g.npc.speed < .6 && flat(g, B) < 1.4 ? (g.nearT || 0) + dt : 0; if (!canGrab(g) || g.aware < 1 || (g.state !== 'chase' && g.state !== 'cut') || g.st < .35) return; const v = P.state === 'vehicle', box = L.hidden && L.hidden.known && L.hidden.kind === 'wardrobe', d = flat(g, B), m = v ? 1.75 : box ? 1.7 : g.nearT > .3 ? 1.35 : .95; /* he cannot get any closer (a narrow stall, a door leaf): long arm */ if (d > m || B.y - g.y > 1.05 || g.y - B.y > 1.2) return; if (v && Math.abs((BY.vehicles && BY.vehicles.current || {}).speed || 0) > 2.6) return; if (!box && !BY.phys.los(g.x, g.y + 1.2, g.z, B.x, B.y + 1, B.z, L.bodiesOf(g.npc))) return; startGrab(g); };
  const startGrab = function (g) {
    const pulled = L.hidden && L.hidden.kind === 'wardrobe', box = pulled && L.hidden.label.replace(/裡$/, ''); call(BY.ui, 'closeAll'); const v = BY.vehicles && BY.vehicles.current; if (v && P.state === 'vehicle') { call(v, 'exit', { force: true, now: true }); if (P.state === 'vehicle') P.state = 'walk'; } if (P.state === 'seat') P.stand(); if (G.state !== 'play') return;
    g.grabN++; L.grabs = (L.grabs || 0) + 1; const more = list.filter(q => q !== g && q.active && q.free && q.dist(B) < 2.4).length, down = P.state === 'down'; L.grabbed = { g, by: g.name, k: Math.max(.16, .42 - .06 * (L.grabs - 1)) * (down ? .5 : 1), t: 0, len: 4.2, more, step: .1 / (g.d.grip * (1 + .1 * (L.stars - 1)) * (1 + .22 * more)), drain: .2 + .035 * L.stars };
    P.lock('grab', { look: true }); P.vx = P.vz = 0; P.crouched = false; g.to('grab'); say(g, 'grab', { must: true, mood: 'shout', text: pulled ? pick(['出來吧，' + box + '沒有那麼大。', box + '什麼時候會打噴嚏了？', '找到了。裡面好玩嗎？']) : undefined }); call(g.npc, 'play', 'push', { loop: true, dur: 6 }); snd('struggle', { at: g.npc }); BY.cam.shake(.55, .4); BY.cam.kick(4, (Math.random() - .5) * 8); hud('help', '被抓住了！{b:連按} {key:interact} 掙脫', 4.5); BY.emit('grab', g); g.pull = 0;
  };
  const endGrab = function (how) {
    const q = L.grabbed; if (!q) return; L.grabbed = null; P.unlock('grab'); grabUI(null); hud('help', null); const g = q.g; call(g.npc, 'stop'); BY.emit('grab', null, how);
    if (how === 'free') { grabCool = 2.3; const f = P.fwd(), dx = B.x - g.x, dz = B.z - g.z, l = Math.hypot(dx, dz) || 1; P.vx = dx / l * 4.5 + f[0]; P.vz = dz / l * 4.5 + f[1]; P.sta = Math.max(P.sta, .45); G.stat('broke_free', 1); if (!g.npc.down) { say(g, 'slip', { must: true, mood: 'angry' }); if (g.npc.hit) call(g.npc, 'hit', { dmg: 0, dx: -dx / l, dz: -dz / l, force: 3.2, kind: 'struggle', by: 'struggle' }); g.stun = 1.5; g.hold(); } snd('cloth_shake', { at: g.npc }); BY.cam.shake(.4, .3); call(BY.gfx && BY.gfx.particles, 'burst', 'dust', [B.x, B.y + .9, B.z], [0, .6, 0], 10); L.heat += 4; L.mercy = false; }
  };
  const grabTick = function (dt) {
    const q = L.grabbed; if (!q) return; const g = q.g, I = BY.input; if (L.off || L.scene || !L.stars || !g.npc || !g.out) { endGrab('off'); return; } q.t += dt; const tap = I.pressed('interact') || I.pressed('jump'); if (tap) { q.k += q.step; g.pull = 1; BY.cam.kick((Math.random() - .5) * 2.4, (Math.random() - .5) * 3.4); snd('cloth', { vol: .5, rate: .9 + Math.random() * .3 }); }
    if (q.t > .35) q.k -= q.drain * dt; g.pull = Math.max(0, (g.pull || 0) - dt * 5); if (Math.random() < dt * 5) BY.cam.shake(.22, .25); P.vx = P.vz = 0; grabUI(q.k, tap);
    /* he holds you at arm's length: whoever has room moves */ const dx = B.x - g.x, dz = B.z - g.z, d = Math.hypot(dx, dz) || 1, e = d - .78, m = Math.min(Math.abs(e), dt * 2.2) * Math.sign(e); if (Math.abs(e) > .03) { BY.phys.move(B, -dx / d * m * .5, -dz / d * m * .5, .0001); BY.phys.move(g.npc.body, dx / d * m * .6, dz / d * m * .6, .0001); } const look = BY.wrapPi(yawTo(B, g) - P.yaw); if (Math.abs(look) > .5 && q.t < 1.2) P.yaw = BY.wrapPi(P.yaw + look * Math.min(1, dt * 6));
    if (q.k >= 1) endGrab('free'); else if (q.k <= 0 || q.t > q.len + 1.2) { endGrab('caught'); L.busted({ by: g }); }
  };

  /* ================================================================ 7. what you see of all this: signs over the heads, torch beams, red light ================================================================ */
  const vis = { signs: [], beams: [], red: null }; const tex = {}; const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; };
  /* the real renderer multiplies unlit colours by the exposure of the picture (dark = pale): undone here, so that signs and glows look the same by day and by night */
  let UN = 0, LK = 1; const unlit = () => { const X = BY.gfx, e = X.preview ? 0 : X.stats && X.stats.exposure || 0; UN = e > 0 ? 1 / (.6 * Math.min(1, e / .6) + .4 * e) : 0; /* real lamps: at night the eye is wide open (exposure 15 to 24), at full strength they would burn white holes into the walls */ LK = e > 0 ? BY.clamp(6 / e, .28, 1) : 1; }, lum = (m, k) => { if (UN) m.color.setScalar(k * UN); };
  const flatMat = (map, o) => { const m = new T.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide }, o)); return m; };
  const sticker = (g, s, c, x) => { g.font = '900 104px "Arial Black","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = 'rgba(12,14,20,.92)'; g.strokeText(s, x || 64, 68); g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(s, x || 64, 68); g.fillStyle = c; g.fillText(s, x || 64, 68); };
  const signTex = k => tex[k] || (tex[k] = cv(128, 128, g => { if (k === '?') sticker(g, '?', '#ffb800'); else if (k === '!') sticker(g, '!', '#ff2d2d'); else if (k === 'phone') { g.save(); g.translate(64, 64); g.rotate(-.5); g.lineJoin = 'round'; const q = () => { g.beginPath(); g.moveTo(-34, -22); g.quadraticCurveTo(0, -40, 34, -22); g.lineTo(34, 2); g.lineTo(16, 2); g.lineTo(14, -12); g.quadraticCurveTo(0, -18, -14, -12); g.lineTo(-16, 2); g.lineTo(-34, 2); g.closePath(); }; q(); g.lineWidth = 24; g.strokeStyle = 'rgba(12,14,20,.92)'; g.stroke(); g.lineWidth = 11; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ff7a1a'; g.fill(); g.restore(); } else { for (let i = 0; i < 3; i++) { const a = i * 2.09, x = 64 + Math.cos(a) * 34, y = 64 + Math.sin(a) * 20; g.beginPath(); for (let j = 0; j < 10; j++) { const r = j & 1 ? 8 : 19, b = j * .6283 - 1.57; g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.closePath(); g.lineWidth = 6; g.strokeStyle = 'rgba(12,14,20,.9)'; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); } } }));
  /* sign over a person. kind '?', '!', 'phone', 'stars' or null */
  const signFor = function (n, kind) { let s = n._sign; if (!kind) { if (s) s.off = true; return; } if (!s || s.dead) { const m = new T.Mesh(new T.PlaneGeometry(.34, .34), flatMat(signTex(kind))); m.renderOrder = 30; m.frustumCulled = false; BY.gfx.scene.add(m); s = n._sign = { n, m, t: 0, kind, k: 0, off: false, dead: false }; vis.signs.push(s); } if (s.kind !== kind) { s.kind = kind; s.m.material.map = signTex(kind); s.m.material.needsUpdate = true; s.t = 0; } s.off = false; s.hold = kind === '!' ? 1.6 : kind === '?' ? 3 : 1e9; };
  const mark = (g, k) => { if (!g.npc || g.d.helper && k) return; signFor(g.npc, k); };
  const signTick = function (dt) { const c = BY.gfx.camera; for (let i = vis.signs.length - 1; i >= 0; i--) { const s = vis.signs[i], n = s.n; s.t += dt; if (s.t > s.hold) s.off = true; s.k = BY.damp(s.k, s.off || n.gone || n.removed ? 0 : 1, s.off ? 10 : 16, dt); if (s.off && s.k < .03 || n.gone || n.removed) { BY.gfx.scene.remove(s.m); s.m.material.dispose(); s.m.geometry.dispose(); s.dead = true; n._sign = null; vis.signs.splice(i, 1); continue; } const d = Math.hypot(n.x - c.position.x, n.z - c.position.z), pop = s.k * (1 + .5 * Math.max(0, 1 - s.t * 4)) * Math.min(2.4, Math.max(1, d / 6)) * BY.clamp(d / 3, .4, 1); s.m.visible = s.k > .02 && d < 45 && d > .85; lum(s.m.material, 4); /* beside the head: the speech bubble has the place above it */ const cr = c.matrixWorld.elements, o = .3 + .1 * pop; s.m.position.set(n.x + cr[0] * o, n.y + (n.down ? .7 : 1.83) + Math.sin(s.t * 5) * .015, n.z + cr[2] * o); s.m.scale.setScalar(pop); s.m.quaternion.copy(c.quaternion); if (s.kind === 'stars') s.m.rotateZ(s.t * 3); } };
  /* torch: a real one in his right hand, a soft shaft of light that always turns its flat side to you, a bright spot where it lands and a glare when he shines into your eyes. The renderer lights the scene with the nearest one (BY.gfx.spot) */
  const beamTex = () => tex.beam || (tex.beam = cv(128, 128, (g, w, h) => {
    const d = g.createImageData(w, h); for (let y = 0; y < h; y++) { const t = 1 - (y + .5) / h, hw = .5 * (.05 + .95 * t), f = Math.pow(1 - t, 1.5) / (1 + 5 * t); for (let x = 0; x < w; x++) { const q = Math.abs((x + .5) / w - .5) / hw, i = (y * w + x) * 4; d.data[i] = 255; d.data[i + 1] = 246; d.data[i + 2] = 220; d.data[i + 3] = q < 1 ? 255 * f * (1 - q * q) * (1 - q * q) : 0; } } g.putImageData(d, 0, 0);
  })), poolTex = () => tex.pool || (tex.pool = cv(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(255,248,228,.75)'); q.addColorStop(.55, 'rgba(255,246,220,.42)'); q.addColorStop(.8, 'rgba(255,244,214,.12)'); q.addColorStop(1, 'rgba(255,244,214,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  const glareTex = () => tex.glare || (tex.glare = cv(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,252,240,1)'); q.addColorStop(.14, 'rgba(255,250,232,.9)'); q.addColorStop(.36, 'rgba(255,244,214,.28)'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  const beamGeo = () => { if (tex.geo) return tex.geo; const g = tex.geo = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.3, 0, 0, .3, 0, 0, -.3, 0, -1, .3, 0, -1], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 3, 0, 3, 2]); return g; };
  /* the picture buffer of the real renderer holds encoded colours below 1: adding light there would burst. 'Screen' brightens the dark and leaves bright places alone, with every renderer */
  const GLOW = { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneMinusDstColorFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, premultipliedAlpha: true };
  /* that renderer draws only one of all spots (this is its rule): whoever does not get it has a painted spot on the wall instead */
  let shown = null; const choose = () => { const e = BY.gfx.camera.matrixWorld.elements, r = vis.red && vis.red.s; let b = null, bs = .0008; for (let i = -1; i < list.length; i++) { const s = i < 0 ? r : list[i].beam && list[i].beam.s; if (!s || !s.on || !(s.intensity > 0)) continue; const x = s.pos[0] + s.dir[0] * 3 - e[12], y = s.pos[1] + s.dir[1] * 3 - e[13], z = s.pos[2] + s.dir[2] * 3 - e[14], q = s.intensity / (4 + x * x + 3 * y * y + z * z) * (x * e[8] + y * e[9] + z * e[10] < 4 ? 1 : .2) * (s === shown ? 1.3 : 1); if (q > bs) { bs = q; b = s; } } shown = b; };
  const makeBeam = g => { const c = new T.Mesh(beamGeo(), flatMat(beamTex(), GLOW)), p = new T.Mesh(new T.PlaneGeometry(1, 1), flatMat(poolTex(), GLOW)), f = new T.Mesh(p.geometry, flatMat(glareTex())); c.renderOrder = 20; p.renderOrder = 19; f.renderOrder = 21; c.frustumCulled = p.frustumCulled = f.frustumCulled = false; BY.gfx.scene.add(c, p, f); g.beam = { c, p, f, yaw: 0, pit: -.12, k: 0, arm: 0, po: .1, s: typeof BY.gfx.spot === 'function' ? BY.gfx.spot() : null }; if (g.beam.s) Object.assign(g.beam.s, { on: false, angle: 18, color: [1, .95, .84] }); };
  /* the arm with the torch: forearm forward and down, it follows yaw and pitch of the light. Laid over whatever he does otherwise (tools of humans.js, like the telephone in npc.js) */
  const TQ = [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1]], TD = [0, 0, 0], TP = [0, 0, 0]; const torchPose = g => (Q, h) => {
    const U = BY.humans && BY.humans.tools, b = g.beam, w = b ? b.arm : 0; if (!U || !U.hold || !U.torso || !U.fingers || !(w > .02)) return; const a = Q.a, y = BY.clamp(b.yaw, -.7, .7), f = .84 - b.pit, s = Math.sin(f); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) TQ[i][j] = a[3 + i][j];
    TD[0] = Math.sin(y) * s; TD[1] = Math.cos(f); TD[2] = Math.cos(y) * s; TP[0] = -Math.cos(y); TP[1] = 0; TP[2] = Math.sin(y); U.torso(Q); U.hold(Q, 1, .21 + .06 * y, 1 + .2 * b.pit, .28, TD, TP, 8);
    if (w < .99) for (let i = 0; i < 3; i++) { const p = a[3 + i], o = TQ[i], e = p[0] * o[0] + p[1] * o[1] + p[2] * o[2] + p[3] * o[3] < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { p[j] = o[j] + (p[j] * e - o[j]) * w; l += p[j] * p[j]; } l = 1 / Math.sqrt(l || 1); for (let j = 0; j < 4; j++) p[j] *= l; } if (w > .5) U.fingers(Q, 1, 46, 52, 26, 26);
  };
  const armTorch = function (g, b, on, dt) {
    const n = g.npc; if (!n) return; const h = n.human, mine = n.carried && n.carried.item === 'flashlight'; if (on && !n.carried) call(n, 'carry', 'flashlight'); else if (!on && mine) call(n, 'carry', null);
    b.arm = BY.damp(b.arm, on && mine && !n.act && !n.down && !n._react && !n._seat && g.state !== 'grab' ? 1 : 0, 8, dt); if (!h || h.dummy) return; if (b.arm > .02) { if (!h.hold) h.hold = g.pose || (g.pose = torchPose(g)); } else if (g.pose && h.hold === g.pose) h.hold = null;
  };
  const bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), bm = new T.Matrix4();
  const beamTick = function (dt) {
    if (!BY.gfx.preview) choose(); for (const g of list) {
      const d = g.npc ? g.dist(BY.cam.pos) : 99, on = g.torch = g.out && !g.d.helper && g.state !== 'desk' && !(L.scene && d < 5) && (G.night > .55 && (!L.lights || !L.indoor(g.x, g.y, g.z))); if (!on && !g.beam) continue; if (!g.beam) makeBeam(g); const b = g.beam; b.k = BY.damp(b.k, on && !g.npc.down ? 1 : 0, 9, dt); armTorch(g, b, on, dt); const v = b.k > .02 && d < 40; if (b.s) b.s.on = v; if (!v) { b.c.visible = b.p.visible = b.f.visible = false; continue; }
      const seek = g.sees || g.state === 'suspect' && g.vis > .02, ty = seek ? BY.wrapPi(yawTo(g, B) - g.yaw) : Math.sin(G.t * 1.3 + g.d.seed) * (g.state === 'search' ? .5 : .22), tp = seek ? Math.atan2(B.y + 1.1 - g.y - 1.02, flat(g, B)) : -.17 + Math.sin(G.t * .9 + g.d.seed) * .06; b.yaw = BY.damp(b.yaw, BY.clamp(ty, -1, 1), 6, dt); b.pit = BY.damp(b.pit, BY.clamp(tp, -.7, .6), 6, dt);
      /* where the lamp is: in front of his fist */ const y = g.yaw + b.yaw, cp = Math.cos(b.pit), fx = Math.sin(y) * cp, fy = Math.sin(b.pit), fz = -Math.cos(y) * cp, hu = g.npc.human, hk = hu && hu.k || 1; let ox = g.x + (Math.sin(g.yaw) * .28 + Math.cos(g.yaw) * .21) * hk + fx * .1, oy = g.y + 1.01 * hk + fy * .1, oz = g.z + (-Math.cos(g.yaw) * .28 + Math.sin(g.yaw) * .21) * hk + fz * .1;
      /* while he whistles or knocks the lamp goes where his hand goes */ if (b.arm < .97 && hu && !hu.dummy && hu.handR) { const m = hu.handR.matrixWorld.elements, hx = m[12] + fx * .1, hy = m[13] + fy * .1, hz = m[14] + fz * .1; if (Math.hypot(hx - g.x, hz - g.z) < .95 && hy > g.y && hy < g.y + 2.3) { const w = BY.smooth(0, .97, b.arm); ox = hx + (ox - hx) * w; oy = hy + (oy - hy) * w; oz = hz + (oz - hz) * w; } }
      const h = BY.phys.ray(ox, oy, oz, fx, fy, fz, 14, RAYT), l = h ? h.t : 14, e = Math.min(l, 6.5), C = BY.cam.pos, cx = C.x - ox, cy = C.y - oy, cz = C.z - oz, cl = Math.hypot(cx, cy, cz) || 1, co = (fx * cx + fy * cy + fz * cz) / cl;
      /* the shaft: seen from the side it is there, along its own axis it is not */ const o = b.k * .8 * BY.smooth(.06, .42, Math.sqrt(Math.max(0, 1 - co * co))) * BY.smooth(.3, 1, cl); b.c.visible = o > .01; if (b.c.visible) { bz.set(-fx, -fy, -fz); bx.set(fy * cz - fz * cy, fz * cx - fx * cz, fx * cy - fy * cx).normalize(); by.crossVectors(bz, bx); b.c.quaternion.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); b.c.position.set(ox, oy, oz); b.c.scale.setScalar(e); b.c.material.opacity = o; lum(b.c.material, 1.5); }
      /* the lamp itself, dazzling when it points at you */ const q = b.k * (.16 * BY.smooth(0, .3, co) + .84 * BY.smooth(.93, .997, co)) * BY.clamp(1.25 - cl / 18, .2, 1); b.f.visible = q > .02 && cl > .4; if (b.f.visible) { b.f.position.set(ox + cx / cl * .07, oy + cy / cl * .07, oz + cz / cl * .07); b.f.quaternion.copy(BY.gfx.camera.quaternion); b.f.scale.setScalar((.12 + .85 * q) * (.75 + cl * .06)); b.f.material.opacity = Math.min(1, q * 1.15); lum(b.f.material, 7); }
      b.po = BY.damp(b.po, b.s ? b.s === shown ? .1 : .7 : .9, 8, dt); b.p.visible = !!h; if (h) { lum(b.p.material, 1.4); b.p.position.set(h.x + h.nx * .015, h.y + h.ny * .015, h.z + h.nz * .015); b.p.lookAt(h.x + h.nx, h.y + h.ny, h.z + h.nz); const s = .55 + l * .5; b.p.scale.set(s, h.ny > .5 ? Math.min(6, s / Math.max(.2, -fy)) : s, 1); if (h.ny > .5) { b.p.rotation.set(-Math.PI / 2, 0, -y, 'YXZ'); b.p.rotation.order = 'YXZ'; b.p.rotation.set(-Math.PI / 2, -y, 0); } b.p.material.opacity = b.k * BY.clamp(1.1 - l / 15, .12, .9) * b.po; }
      if (b.s) { b.s.pos[0] = ox; b.s.pos[1] = oy; b.s.pos[2] = oz; b.s.dir[0] = fx; b.s.dir[1] = fy; b.s.dir[2] = fz; b.s.intensity = b.k * LK; }
    }
  }; const RAYT = { see: true };
  /* red light of the alarm: glowing patches at the ceiling around you, turning */
  const redTick = function (dt) {
    const on = L.stars >= 4 || !!L.alarms.fire || !!L.alarms.yard || !!L.alarms.front; let R = vis.red; if (!on && !R) return; if (!R) { R = vis.red = { k: 0, m: [], t: 0, at: 0 }; for (let i = 0; i < 5; i++) { const q = new T.Mesh(new T.PlaneGeometry(1, 1), flatMat(tex.red || (tex.red = cv(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,90,70,1)'); q.addColorStop(.18, 'rgba(255,40,30,.75)'); q.addColorStop(.5, 'rgba(255,20,10,.22)'); q.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), GLOW)); q.renderOrder = 18; q.visible = false; BY.gfx.scene.add(q); R.m.push(q); } }
    /* the real renderer also gets a turning red light that sweeps over the walls */ if (R.s === undefined) { const X = BY.gfx; R.s = !X.preview && typeof X.spot === 'function' ? X.spot() : null; if (R.s) Object.assign(R.s, { on: false, angle: 36, color: [1, .06, .035] }); }
    R.k = BY.damp(R.k, on ? 1 : 0, 5, dt); if (R.k < .01 && !on) { for (const q of R.m) q.visible = false; if (R.s) R.s.on = false; return; } R.t += dt; if (R.s) { const a = R.p && R.p[0], w = R.t * 4.4; R.s.on = !!a; if (a) { /* away from the wall it hangs on */ R.s.pos[0] = a[0] + a[3] * .75; R.s.pos[1] = a[1]; R.s.pos[2] = a[2] + a[4] * .75; R.s.dir[0] = Math.sin(w); R.s.dir[1] = -.3; R.s.dir[2] = Math.cos(w); /* weak: too much of it turns white in the picture instead of red */ R.s.intensity = R.k * .2 * LK; } } if ((R.at -= dt) <= 0) { R.at = .6; R.p = lampsNear(); } const p = R.p || []; for (let i = 0; i < 5; i++) { const q = R.m[i], a = p[i]; if (!a) { q.visible = false; continue; } const f = Math.max(0, Math.sin(R.t * 7.5 + i * 1.7)); q.visible = true; q.position.set(a[0], a[1], a[2]); q.quaternion.copy(BY.gfx.camera.quaternion); q.scale.setScalar(1.1 + f * 1.9); q.material.opacity = R.k * (.12 + f * .75); lum(q.material, 2.2); }
  };
  /* [x, y, z, and the direction away from the wall x, z] */
  const lampsNear = () => { const f = Math.min(3, BY.rt.floorOf(B.y)), y = FY[f] + 2.3, l = []; for (const z of [1.2, 9, 17, 25, 30]) for (const x of [-PL.xCor + .25, PL.xCor - .25]) l.push([x, y, z, x < 0 ? 1 : -1, 0]); l.push([0, y, -1.45, 0, 1], [-3.4, 2.5, 31.7, 0, -1]); const a = L.alarms.yard || L.alarms.front; if (a && a.x !== undefined) { const s = Math.abs(a.x) > 11; l.push([a.x, a.y + 2.4, a.z, s ? -Math.sign(a.x) : 0, s ? 0 : a.z > 15 ? -1 : 1]); } return l.sort((p, q) => Math.hypot(p[0] - B.x, p[2] - B.z) - Math.hypot(q[0] - B.x, q[2] - B.z)).slice(0, 5); };

  /* ================================================================ 8. calls from law.js, system ================================================================ */
  const A = BY.guards = {
    list, get, ST, DEF, walk, sign: signFor, noise,
    /* who sees it? The victim himself knows who struck him, also when he goes down. Hit by something out of a hiding place he only knows where it came from, and goes there */
    witness(c) { let b = null, bd = 1e9; const v = c.victim ? list.find(g => g.npc === c.victim) : null;
      if (v && v.out && !v.taken && (c.key === 'guard' || !v.npc.down)) { const d = v.dist(B); if (d < 3.6 || d < 18 && BY.phys.los(v.x, v.y + 1.6, v.z, B.x, B.y + 1.4, B.z, L.bodiesOf(v.npc))) { v.aware = 1; v.seeT = 0; return v; } c.heard = true; if (!v.npc.down && !v.active && /^(patrol|home|look|suspect|desk)$/.test(v.state)) { v.mem.hear = G.t; v.to('suspect', { x: B.x + rnd(-2.5, 2.5), y: B.y, z: B.z + rnd(-2.5, 2.5), noise: true, go: true, hit: true }); } }
      for (const g of list) { if (!g.out || g.taken || g.npc.down) continue; const d = g.dist(B); if (d > 18) continue; RO.ignore = L.bodiesOf(g.npc); const v = visibility(g); if ((v > .1 || d < 2.4 && Math.abs(g.y - B.y) < 1) && d < bd) { bd = d; b = g; } } if (b) { b.aware = 1; b.seeT = 0; } return b; },
    onCrime(c, how, who) { if (who && who.active === false && list.indexOf(who) >= 0) recruit(who); assignT = 0; },
    onStars(n, old) { if (n > old) { muster(n); assignT = .05; if (n >= 3 && old < 3) L.radio('老K', pick(['我是老K。大家分頭，樓梯先堵起來。', '各樓層注意，目標 217 寢，開始包圍。'])); } },
    onSeen(on) { if (!on) { chatterT = Math.min(chatterT, 1.2); } else assignT = 0; },
    /* cam: direction in which the camera of the scene stands. The picture cuts at this moment, so whoever caught you can take his place beside you: next to you or a step behind, never in front of the lens */
    onBusted(by, cam) { for (const g of list) { g.lastBust = g === by; if (!g.out || g.state === 'desk') continue; g.hold(); g.face(B); mark(g, null); if (g === by) { const d = flat(g, B), a = Math.atan2(g.x - B.x, g.z - B.z), A = []; if (cam !== undefined && cam !== null) { const s = Math.sin(a - cam) >= 0 ? 1 : -1; for (const k of [s, -s]) for (const t of [1.85, 1.55, 2.2, 2.5]) A.push(cam + k * t); } if (d < .75 || d > 1.7 || Math.abs(g.y - B.y) > .7) for (const t of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) A.push(a + t);
      for (const t of A) { const x = B.x + Math.sin(t) * .95, z = B.z + Math.cos(t) * .95, f = BY.phys.groundAt(x, z, B.y + .5, .15), y = f ? f.y : -99; if (Math.abs(y - B.y) > .45 || !BY.phys.free(x, y + .02, z, .2, 1.7) || !BY.phys.los(x, y + 1.2, z, B.x, B.y + 1.2, B.z, L.bodiesOf(g.npc))) continue; const q = V3(x, y, z); place(g, q, yawTo(q, B)); break; } g.face(B); say(g, 'got', { must: true, mood: 'angry', sub: true }); call(g.npc, 'play', 'point', { loop: true, dur: 6 }); } else if (g.dist(B) < 6) call(g.npc, 'play', pick(['argue', 'talk', 'idle2']), { loop: true, dur: 6 }); } },
    /* after the scene: one of them waits outside the office and has the last word */
    atOffice(m) { let g = list.find(q => q.lastBust) || (get('o').active || L.stars > 3 ? get('o') : null) || get('w'); if (!g || g.taken) g = get('c1'); /* the others go back to work ; who sat at his desk stays there */ for (const q of list) if (!q.taken && q.out) { q.active = false; if (q === g || q.state !== 'desk') q.to(q.d.helper ? 'home' : 'patrol'); } if (!g || g.taken || !comeOut(g)) return; const y = m.yaw === undefined ? BY.yawOf(m.ry || 0) : m.yaw, q = snap(m.x + Math.sin(y) * 2.1 - Math.cos(y) * .3, m.y, m.z - Math.cos(y) * 2.1 - Math.sin(y) * .3, { max: 2 }); place(g, q, y + Math.PI); g.state = 'patrol'; g.st = 0; g.wait = 5.5; g.route = routeFor(g); g.ri = 0; g.ok = null; g.face(m); G.after(2, () => { g.face(B); call(g.npc, 'play', 'point', { dur: 1.4 }); say(g, 'release', { must: true, mood: 'angry' }); }); },
    calm(why) { if (L.grabbed) endGrab('off'); L.grabs = 0; let i = 0; for (const g of list) { g.aware = 0; g.sees = false; g.seeT = 99; g.lastSpot = undefined; if (!g.active) { if (/^(warn|lecture|chase|search|cut|tired|ask)$/.test(g.state)) g.to('home'); continue; } g.active = false; if (g.taken || !g.out) continue; if (why === 'escaped' || why === 'warned') { g.hold(); if (g.state !== 'down') { g.state = 'home'; g.st = 0; const q = g; mark(q, null); G.after(why === 'warned' ? .2 : .5 + i++ * 1.1, () => { if (L.stars || q.active) return; if (why === 'escaped') say(q, 'give', { must: true }); G.after(1.4, () => { if (!q.active && q.state === 'home') q.to('home'); }); }); } } else if (g.state !== 'down') g.to('home'); } },
    wakeUp() { const g = get('c2'); if (g && !g.active && !g.taken && comeOut(g)) g.to('wake'); },
    soothe(n) { for (const g of list) g.aware = Math.max(0, g.aware - .2 * n); },
    danger: () => list.some(g => g.out && !g.taken && g.state !== 'desk' && g.dist(B) < 14),
    lookFor() { const g = get('c2'); if (g && g.free && !g.active) g.mem.absent = G.t; },
    rollcall(on) { for (const g of list) { if (g.role !== 'captain' || g.taken) continue; if (on && !g.active) { /* he comes out of his own door, unless you are just looking at him */ const h = g.homeAt(); if (g.out && !unseen(g) || !comeOut(g)) { if (g.out) g.to('roll'); continue; } if (g.dist(h) > 4 && !(den(g) && g.dist(den(g).at) < 3) && !BY.npc.spotVisible(h.x, h.y, h.z)) place(g, h, h.yaw); g.to('roll'); } else if (!on && g.state === 'roll') rolled(g); } },
    inspect(fn) { const g = get('c2'); if (!g || g.active || !comeOut(g)) return false; g.to('inspect', fn); const w = get('w'); if (w && !w.active && comeOut(w)) { w.fixed = null; w.to('patrol'); } return true; },
    take(id) { const g = typeof id === 'string' ? get(id) : id; if (!g) return null; if (!g.taken) { if (!comeOut(g)) return null; g.to('script'); g.taken = true; g.npc.onUse = null; } return g.npc; },
    release(id) { const g = typeof id === 'string' ? get(id) : list.find(q => q.npc === id) || id; if (!g || !g.taken) return; g.taken = false; g.aware = 0; if (g.npc) { prompt(g); call(g.npc, 'calm'); } g.to('home'); },
    route(id, l) { const g = get(id); if (!g) return; g.fixed = l ? l.map(p => typeof p === 'string' ? BY.rt.mark(p) : p).filter(Boolean) : null; g.route = null; if (l && comeOut(g)) g.to('patrol'); },
    send(id, p, text) { const g = get(id); if (!g || !comeOut(g)) return; if (text) say(g, null, { must: true, text }); g.to('look', p); },
    debug: () => list.map(g => ({ id: g.id, st: g.state, duty: g.duty, out: g.out, act: g.active, aw: +g.aware.toFixed(2), vis: +g.vis.toFixed(2), sees: g.sees, wind: +g.wind.toFixed(2), d: +g.dist(B).toFixed(1), at: [g.x, g.y, g.z].map(v => +v.toFixed(1)).join(','), mv: g.moving, ok: g.ok, n: g.npc && g.npc.state, blind: +g.blind.toFixed(1) }))
  };
  /* somebody opens the door of his room: he looks up; asleep he hears it now and then */
  BY.on('door', (D, open, by) => { if (!open || by !== 'player' || L.off) return; for (const g of list) { if (g.state !== 'desk' || g.taken || Math.abs(D.e.y - g.y) > 1 || Math.hypot(D.x - g.homeAt().x, D.z - g.homeAt().z) > 1.9) continue; if (g.npc.doze) { if (Math.random() > (P.crouched ? .06 : .22)) continue; g.npc.doze = false; g.mem.woke = G.t; } g.doorT = G.t + 5; g.hi = Math.min(g.hi || 0, G.t + 1); } });
  /* rooms have a wooden and a screen door in the same opening (e.link). Whoever walks through on his own opens and closes both of them */
  const mid = D => { const e = D.e, w = (D.w || .9) / 2; return [e.x + Math.cos(e.ry) * w, e.z - Math.sin(e.ry) * w]; };
  BY.on('door', (D, open, by) => { const t = D.e.link && by && by.body && by !== P && BY.rt.door(D.e.link); if (!t || t === D || t.isOpen === open || t.locked && open && !by.guard) return; const a = mid(D), b = mid(t); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .5) return; t.byNpc = null; t.set(open, { by, force: true, silent: true }); });
  /* somebody pressed the alarm button: three of them run there, switch it off and want to know who it was */
  BY.on('alarm', (k, on) => {
    const a = L.alarms[k]; if (!on || k !== 'fire' || !a || a.x === undefined || L.off || L.scene || L.stars > 1) return; const l = list.filter(g => g.d.home && !g.taken && !g.active && !(g.npc && g.npc.down)).map(g => [walk(g.out ? g : g.homeAt(), a) + (g.out ? 0 : 5), g]).sort((p, q) => p[0] - q[0]).slice(0, 3);
    l.forEach(([, g], i) => G.after(.8 + i * .9, () => { if (!L.alarms.fire || g.active || g.taken || !comeOut(g)) return; g.mem.woke = G.t; g.to('look', { x: a.x, y: a.y, z: a.z, fire: true, run: true }); if (!i) say(g, null, { must: true, mood: 'shout', text: pick(['哪裡失火！', '警鈴！誰按的！', '全部人不要慌！…是誰！']) }); }));
  });
  /* foam in the face: he sees nothing for a while and gropes about */
  BY.on('npc_blind', (n, sec) => { const g = n && n.guard; if (!g || !g.out) return; g.blind = Math.max(g.blind, sec || 2.5); g.seeT = Math.max(g.seeT, 2); if (/chase|cut|warn|lecture|patrol|look|suspect|search/.test(g.state) && !g.taken) { g.hold(); g.stun = Math.max(g.stun || 0, Math.min(3, sec || 2.5)); say(g, null, { must: true, mood: 'angry', text: pick(['我的眼睛！', '咳、咳！什麼鬼！', '看不到！誰都不准動！']) }); } });
  L.guards = list; A.startGrab = startGrab; A.endGrab = endGrab; A.throwSlipper = throwSlipper;
  const hostAll = () => { if (BY.missions && BY.missions.host) for (const g of list) if (g.d.cast) call(BY.missions, 'host', g.d.cast, () => A.take(g), () => A.release(g)); };
  /* a mission made its own 老K? then ours stays in his office */
  let dupT = 0; const twins = () => { if (!BY.npc || !BY.npc.all) return; for (const g of list) { if (g.taken || g.active || !g.out || g.d.helper) continue; for (const n of BY.npc.all) if (n !== g.npc && n.name === g.name && !n.removed) { g.hideT = G.t + 30; g.to('office'); g.wait = 30; break; } } };
  /* nobody walks while the picture belongs to a cut-scene */
  let frozen = false; const freeze = on => { if (on === frozen) return; frozen = on; for (const g of list) { if (!g.out || g.taken) continue; if (on) { g.hold(); g.look(null); } else { g.ok = null; g.moving = false; g.goal.y = -99; } } };

  const wipe = function () { L.grabbed = null; P.unlock('grab'); grabUI(null); if (slowOn) P.slow = 1; slowT = 0; slowOn = false; for (const s of shots) { BY.gfx.scene.remove(s.o); call(BY.gfx, 'untrack', s.o); } shots.length = 0; for (const s of vis.signs) { BY.gfx.scene.remove(s.m); s.n._sign = null; } vis.signs.length = 0; for (const g of list) if (g.beam) { const b = g.beam; b.c.visible = b.p.visible = b.f.visible = false; b.k = 0; if (b.s) b.s.on = false; armTorch(g, b, false, 1); } knockAt = null; grabCool = clung = 0; mustT = 5; frozen = false; /* time stamps: the clock starts again at 0 */ barkT = stepT = upT = 0; upNow = false; };
  let populated = false; const populate = function () {
    populated = true; for (const g of list) { if (!g.d.home) continue; if (!make(g)) { populated = false; return; } g.taken = false; const d = dutyOf(g); if (d === 'office') { g.out = true; goIn(g); g.state = 'office'; g.wait = rnd(8, 60); } else { const r = (g.route = routeFor(g)), i = r.length ? Math.floor(Math.random() * r.length) : 0, p = r[i] || g.homeAt(); let q = p; for (let k = 0; k < r.length; k++) { const c = r[(i + k) % r.length]; if (Math.hypot(c.x - B.x, c.z - B.z) > 9 || Math.abs(c.y - B.y) > 2) { q = c; break; } } g.out = true; show(g, true); place(g, q, q.yaw || 0); g.to('patrol'); g.wait = rnd(0, 2); } }
  };
  G.system('guards', 46, {
    init() { for (const d of DEF) list.push(new Guard(d)); hostAll(); BY.on('nav_ready', () => { chokes = spots = null; for (const k in rings) delete rings[k]; for (const g of list) g.den = undefined; }); },
    reset() { wipe(); for (const g of list) { const n = g.npc && !g.npc.removed ? g.npc : null, beam = g.beam; Object.assign(g, new Guard(g.d)); g.npc = n; g.beam = beam; g.stun = g.hi = g.unT = g.doorT = g.hideT = g.stuck = g.cling = 0; g.lastSpot = undefined; g.lastBust = false; g.fixed = g.route = g.post = g.lure = g.off = null; if (n) { call(n, 'hide', true); call(n, 'look', null); prompt(g); } if (g.d.helper) { g.state = 'gone'; g.h = null; } } populated = false; },
    save: () => ({}), load() { },
    update(dt) {
      if (!BY.npc || !BY.npc.spawn) return; if (!populated && (!BY.nav || BY.nav.ready !== false) && G.t > .02) { populate(); hostAll(); }
      if (!dt) return; const play = G.state === 'play'; freeze(G.state === 'cutscene' || G.state === 'dead' || G.state === 'busted'); unlit(); signTick(dt); beamTick(dt); redTick(dt); flyShots(dt); if (!play) return;
      if ((lightT -= dt) <= 0) { lightT = .3; light = brightness(); } if (grabCool > 0) grabCool -= dt; if (knockAt && (knockAt.t -= dt) <= 0) knockAt = null; if ((dupT -= dt) <= 0) { dupT = 1.1; twins(); }
      const N = L.notice; let nk = 0, ng = null; grabTick(dt); slowTick(dt);
      for (const g of list) {
        if (!g.npc) continue; g.st += dt; if (g.blind > 0) g.blind -= dt; const stun = g.stun > 0; if (stun) g.stun -= dt;
        if (g.npc.y < -5 && !g.npc.gone) { /* fell out of the world */ const r = ring(g.d.floor || 1), q = r.length ? r[Math.floor(Math.random() * r.length)] : g.homeAt(); place(g, q, q.yaw || 0); g.goT = 0; }
        if (g.npc.down && g.state !== 'down' && !g.taken) g.to('down'); if ((g.pt -= dt) <= 0) { const h = g.out ? (g.active ? .1 : .13) : .5; g.pt = h; perceive(g, h); }
        if (!L.off && g.out && !g.taken && g.vis > .02 && g.aware < 1 && g.aware > nk) { nk = g.aware; ng = g; } if (stun) continue; if (g.active) reach(g, dt); const s = ST[g.state]; if (s && s.tick && !g.taken) { try { s.tick(g, dt); } catch (e) { G.report('guard ' + g.state, e); g.state = 'patrol'; g.wait = 2; } }
      }
      N.k = nk; N.guard = ng; if (ng) { N.x = ng.x; N.y = ng.y; N.z = ng.z; }
      if (L.stars && !L.off) { if ((assignT -= dt) <= 0) { assignT = .33; direct(); } chatter(dt); } else lastFloor = 0;
    }
  });
  /* walkie-talkie talk from three stars on */
  const DIR = () => { const s = Math.hypot(P.vx, P.vz); if (s < 1) return '那邊'; return Math.abs(P.vz) > Math.abs(P.vx) ? (P.vz < 0 ? '北邊' : '大廳') : P.vx < 0 ? '西邊' : '東邊'; };
  const chatter = function (dt) {
    if (L.stars < 3) return; const f = BY.rt.floorOf(B.y), who = () => { const l = list.filter(g => g.active && g.out && !g.d.helper); return l.length ? pick(l) : null; }; if (L.seen && lastFloor && f !== lastFloor) { const g = who(); if (g) L.radio(g.name, pick(f > lastFloor ? RADIO.up : RADIO.down).replace('{p}', L.placeName(B.x, B.y, B.z))); } lastFloor = f; if ((chatterT -= dt) > 0) return; chatterT = rnd(7, 13) / (L.stars > 3 ? 1.4 : 1); const g = who(); if (!g) return; const k = Math.random() < .35 ? RADIO.idle : L.seen ? RADIO.see : RADIO.lost, at = L.lkp || B; L.radio(g.name, pick(k).replace(/\{p\}/g, L.placeName(at.x, at.y, at.z)).replace('{d}', DIR()));
  };
})();
