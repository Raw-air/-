/* 碧苑 — 碧苑跑腿: odd jobs from the phone, made up on the spot. Nine kinds, each with a little game of its own; the customers give stars, the stars make the tips. (owner: missions)
   BY.side.errands {list: offers, n: jobs done, avg: stars, make(kind) -> job, KINDS}     a job is plain data: {id, k, who, seed, room, title, text, pay, from, to, limit, …} and runs as mission 'errand' */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util, ST = () => BY.story, pick = U.pick, rnd = (a, b) => a + Math.random() * (b - a), rint = (a, b) => Math.floor(rnd(a, b + 1));

  /* ================= numbers ================= */
  /* max offers ; first: at the beginning ; every: seconds until the next one ; life: hours an offer stays ; grace: seconds after the limit before the customer gives up ; tip by stars */
  const N = { max: 5, first: 3, every: [55, 120], life: [4, 9], speed: 2.5, base: 24, grace: 55, tip: [0, 0, 0, 8, 20, 40], spill: { run: .078, walk: .004, air: .16, turn: .02, drop: .45 }, fall: { n: 10, gap: [2.7, 1.5], v: [1.9, 2.9], r: 1.0 }, queue: 4, cuts: 3 };
  /* kind: [weight, hours from, to, pay] */
  const KINDS = { drink: [3, 0, 24, 55], parcel: [2.4, 8, 22.5, 85], soup: [2, 11, 23, 95], queue: [1.6, 7, 23, 80], wake: [1.4, 6, 14, 75], words: [2, 8, 23.5, 60], back: [1.5, 9, 22, 65], catch: [1.6, 7, 18.2, 100], bike: [1.6, 7, 22, 95] };

  /* ================= texts ================= */
  const T = {
    who: ['懶得下樓的同學', '打報告的人', '失戀的學長', '正在敷面膜的同學', '遊戲不能暫停的人', '腳扭到的（自稱）', '跟媽媽視訊的學弟', '不想穿褲子的同學', '在等熱水的人', '考前一天的學長', '怕黑的大一生', '懶人代表', '剛洗完頭的同學', '把鑰匙反鎖在裡面的人'],
    late: '客人開始唱歌了，唱的是催促的歌。', gone: '客人等到睡著，醒來以後自己下樓了', patience: '客人的耐心', knock: '敲門', to: n => `送到 {b:${n} 寢}`,
    stars: (s, a) => '★★★★★☆☆☆☆☆'.slice(5 - s, 10 - s) + '　平均 ' + a.toFixed(1),
    review: { 5: ['比我爸還可靠。', '可以包月嗎？', '快到我還沒想好要不要後悔。', '第六顆星放在我心裡。', '他敲門的節奏很有禮貌。'], 4: ['不錯，就是有點喘。', '扣一顆，因為他沒有笑。', '人很有禮貌，一直在流汗。', '本來五顆，我手滑。'], 3: ['有送到。就是有送到。', '時間過去了，青春也過去了。', '跟我的成績一樣，及格。'], 2: ['我看著時鐘，時鐘看著我。', '他說路上塞車。這裡是走廊。', '勇氣給兩顆。'], 1: ['我自己去可能比較快，而且我腳扭到。', '我是誰？我在哪？我的東西呢？', '一顆星給他的拖鞋，跑起來很好聽。'] },
    /* after so many jobs: [n, title, text, bonus] */
    mile: [[3, '見習跑腿', '公司發給你一件制服。公司是你，制服是你身上這件。', 50], [8, '正式跑腿', '三樓的人聽到你的腳步聲會先把零錢準備好。', 150], [15, '金牌跑腿', '有人在碧苑靠北說你比電梯好。本來就沒有電梯。', 300], [30, '碧苑物流中心', '校門口的外送員問你有沒有缺人。', 800]],
    drink: { title: (n, k) => `${n}${k > 1 ? ' ×' + k : ''}，送上門`, text: ['販賣機就在樓下。樓下很遠。', '電梯壞了。對，我們沒有電梯，所以一直都是壞的。', '我剛洗完澡，下去會流汗，流汗又要洗澡，這樣沒完沒了。', '我的腳睡著了，我不想吵醒它。', '我在排隊等復活，走不開。'], buy: (n, k, m) => `買 {b:${n}}${k > 1 ? ' ×' + k : ''}${m ? '（' + m + '）' : ''}`, hint: '販賣機在中庭北邊，走到機器前面按 {key:interact}。', none: ['飲料呢？你嘴巴旁邊那個是什麼？', '你空著手來敲我的門，好有勇氣。'], ok: ['冰的！還是冰的！你是用飛的嗎？', '放門口就好。……不要看我的房間。', '謝謝！錢從門縫塞給你，自己抽。'] },
    parcel: { title: '代領包裹', text: ['去櫃台幫我領。上面寫「三樓最帥的」，阿姨知道是誰。', '很重。所以才找你。', '我媽寄的，我猜是橘子。每次都是橘子。', '賣家說小心輕放。請小心，請輕，請放。'], fetch: '去{b:櫃台}領包裹', use: '領包裹', aunt: ['又是代領？本人呢？……喔，那個，他上次也腳扭到。', '簽名。不要畫笑臉，上次有人畫笑臉。', '這箱會響，你走路的時候不要搖。'], ok: ['終於！我等它等到換季了。', '你沒有搖吧？……你有搖。我聽到了。', '放門口。不要問裡面是什麼。'], bad: ['為什麼箱子會有腳印？', '它出門的時候是正方形的。'] },
    box: [{ t: '一箱橘子', slow: .3, s: [.42, .28, .32] }, { t: '啞鈴（二十公斤）', slow: .46, s: [.4, .16, .24] }, { t: '玻璃杯組（小心輕放）', slow: .16, s: [.34, .3, .34], frag: true }, { t: '一箱泡麵', slow: .16, s: [.46, .3, .34] }, { t: '貼滿「不是你想的那樣」的箱子', slow: .2, s: [.3, .36, .26] }],
    soup: { title: '湯麵外送（大碗加湯）', text: ['外送員不上樓，我不下樓，我們僵在這裡了。', '我選了「加湯」。我現在有點後悔。', '湯要是滿的。用走的，不要用跑的，它會想家。'], fetch: '去門口找{b:外送員}拿湯麵', use: '拿湯麵', guy: ['217？……不是？代拿喔？好，這碗很滿，我騎車的時候它一直在跟我講話。', '小心燙，小心滿，小心階梯。我只能祝福到這裡。'], help: '跑步、跳躍、急轉彎，湯都會灑出來。{key:drop} 可以先放下。', bar: '湯還有', ok: ['滿的！你有學過武功嗎？', '湯還在！麵也在！我哭了。', '好燙！好滿！好幸福！'], mid: ['湯……呢？喔，在你褲子上。', '這樣也好，醫生叫我少喝湯。'], bad: ['這是乾麵。我點的是湯麵。', '碗很漂亮。謝謝你送來一個碗。'], gone: '湯：再見。' },
    queue: { title: '代客排隊（販賣機）', text: ['幫我排一下販賣機，我去上廁所。……我已經在廁所了。', '排到了叫我，我在三樓，會用跑的。', '我有排隊恐懼症，前面的人一回頭我就會跟他聊天。'], go: '到{b:隊伍最後面}排好', step: '隊伍前進了，{b:跟上}', stay: '排隊中。不要離開黃圈', front: ['投幣。退幣。投幣。退幣。……投幣。', '冰紅茶還是綠茶？紅茶……綠茶……還是水？', '我只有一百塊，它不吃一百塊。你有沒有零錢？', '它剛剛是不是對我笑了一下？', '等一下，我在跟我室友確認他要什麼。他說隨便。', '我在找一塊錢。我明明有一塊錢。', '這瓶的熱量是……哇。……沒關係。'], cut: ['借過，我只買一瓶。', '同學不好意思，我朋友在前面。……沒有，前面沒有人是我朋友。', '這裡沒有人排吧？'], back: ['欸，前面的，往前啦！', '後面排到樓梯了喔！', '你有要買嗎？你沒有要買我要買喔！'], lost: '隊伍已經忘記你了', done: ['到了到了！換我！謝謝！……幾號是可樂？', '借過！那個位子是我的！他是我的替身！'] },
    wake: { title: '叫人起床', text: '我室友早上有課，我人在外面。拜託，用什麼方法都可以。', p: { food: '他睡著的時候，只聽得到「吃」。', lei: '他上學期被雷教官抓過，到現在聽到大聲公還會抖。', mom: '他天不怕地不怕，只怕他媽。', game: '他昨天說，限時活動今天早上結束。', roll: '他這門課去年就被當過一次。' }, way: { food: '「早餐店要關了！剩一份蛋餅！」', lei: '「雷教官上樓了！」', mom: '「你媽在樓下！她問你房間整理了沒！」', game: '「活動剩三分鐘！」', roll: '「老師今天要點名！」' }, mash: '用力敲門', sleep: ['……嗯……再五分鐘……', '……不要關我的火……我在煮……', '……我有起來……我站著……你看不到而已……', '……學長好……學長再見……'], ask: '要喊什麼？', yes: { food: '蛋餅！！！我的！！！', lei: '有！報告！我沒有！不是我！', mom: '媽！！不要上來！！五分鐘！！', game: '什麼！！我的稀有寶箱！！', roll: '不可以！！這次不可以！！' }, no: { food: '……我不餓……幫我吃掉……', lei: '……教官也要睡覺……', mom: '……她昨天就在樓下了……', game: '……幫我按領取……', roll: '……點名……幫我喊……' }, all: '隔壁三間都醒了，就他沒有。最後是隔壁進去把他搖醒的。', go: n => `去 {b:${n} 寢}叫人起床` },
    /* 傳話: said once, chosen later. ok = right one, no = what happens to messages on the way */
    words: { title: '代客傳話', text: '我們在冷戰，不能直接講話。你幫我講，一個字都不要錯。', hear: n => `去 {b:${n} 寢}聽他要說什麼`, tell: n => `把話傳到 {b:${n} 寢}`, ask: '他剛剛說的是……', note: '一個字都不能錯。你最好現在就開始默念。' },
    msg: [
      { a: '跟他說：晚餐不用等我，飲料幫我留，吸管要粗的。', ok: '「晚餐不用等，飲料幫他留，吸管要粗的。」', no: ['「晚餐要等他，飲料不用留，人要粗的。」', '「飲料不用等，晚餐幫他留，吸管要出的。」'], y: '……好啦，粗的就粗的。跟他說他的珍珠我有留。', n: '「人要粗的」？他在外面交了什麼朋友？' },
      { a: '跟他說：我沒有在生氣，但是那雙襪子不是我的，請他自己拿走。', ok: '「他沒有生氣，但那雙襪子不是他的，請你拿走。」', no: ['「他很生氣，因為那雙襪子是你的，請你穿走。」', '「他沒有襪子，但是他很生氣，請你走。」'], y: '……那襪子也不是我的。那是誰的？……它在我們房間多久了？', n: '叫我走？！這也是我的房間欸？！' },
      { a: '跟他說：報告我寫了三頁，後面兩頁給他，結論不可以寫「謝謝大家」。', ok: '「報告寫了三頁，剩兩頁給你，結論不能寫謝謝大家。」', no: ['「報告寫了兩頁，剩三頁給你，結論要謝謝大家。」', '「結論寫了三頁，謝謝大家，剩下兩頁不用寫。」'], y: '不能寫「謝謝大家」？那我要寫什麼？「再見大家」？', n: '不用寫？！他終於懂我了！' },
      { a: '跟他說：電風扇轉三號，窗戶開一半，他打呼的時候我有錄音。', ok: '「電扇開三號，窗戶開一半，你打呼他有錄音。」', no: ['「電扇開一半，窗戶轉三號，你錄音的時候他打呼。」', '「窗戶全開，電扇關掉，你打呼很好聽。」'], y: '他有錄音？！……好聽嗎？', n: '窗戶……轉三號？他是不是發燒了？' },
      { a: '跟他說：那五十塊不用還了，但是電動間的位子這個月都是我的。', ok: '「五十塊不用還，但是電動的位子這個月是他的。」', no: ['「五十個位子不用還，電動這個月要五十塊。」', '「那個月要還他五十塊，位子你可以坐。」'], y: '成交。五十塊換一個月安靜，便宜。', n: '還要我還五十？我本來都要原諒他了！' },
      { a: '跟他說：我把他的仙人掌澆水了，它看起來不太好，我們要不要談一談。', ok: '「他幫你的仙人掌澆水了，它不太好，他想談一談。」', no: ['「仙人掌幫他澆水了，他不太好，他想談一談。」', '「他坐到你的仙人掌，不太好，需要談一談。」'], y: '……他澆了多少？……一整瓶？……好，我們談一談。', n: '坐到？！他現在人在哪裡？！在保健室嗎？！' }
    ],
    back: { title: n => `幫我還${n}`, text: (n, d) => `我跟人家借${n}，借了一年，不敢自己還。他人在中庭附近，特徵是：{b:${d}}。`, obj: (n, d) => `把{b:${n}}還給「${d}」的同學`, use: '「這是你的嗎？」', no: ['不是我。我連自己都不太確定是不是我的。', '不是喔。但如果沒有人要，我可以要。', '我看起來像會借人東西的人嗎？'], ok: ['喔喔喔！！它還活著！！', '一年了……它有沒有提到我？', '我以為它跟我前女友一起走了。'], item: ['雨傘', '充電線', '吹風機', '微積分課本', '指甲剪', '三號電池兩顆'] },
    /* three people, one is right: [place, animation, description] */
    look: [['atrium_watch_w', 'idle2', '靠在牆邊發呆'], ['atrium_talk_a', 'phone', '一直低頭滑手機'], ['atrium_water_e', 'idle', '站在飲水機旁邊思考人生'], ['atrium_entry_w', 'wave', '看到誰都揮手'], ['atrium_umpire', 'point', '對著空氣當裁判'], ['atrium_bread', 'lean', '盯著麵包看很久']],
    catch: { title: '接衣服（真的用接的）', text: '我在三樓晾衣服，風很大，我的衣服現在每一件都想自由。你站中庭幫我接，掉地上要重洗。', go: '去{b:中庭}中間站好', call: ['樓下那個！準備好了嗎？風要來了！', '接住啊！那件是我面試要穿的！'], cry: ['左邊！你的左邊！不是我的左邊！', '那件是我阿嬤織的！', '襪子也要！襪子也是生命！', '漂亮！你有沒有考慮打籃球？', '那是我室友的，掉了沒關係。……接一下好了。'], n: (a, b) => `接到 ${a}　掉了 ${b}`, end: a => a >= 9 ? '你是人形曬衣架！我要跟全三樓介紹你！' : a >= 6 ? '大部分都回來了。剩下的……是它們自己的選擇。' : '……沒關係，我本來就想重洗。全部。', got: '接到了' },
    bike: { title: '講義急件（三個地方）', text: '三份講義，三個地方，全部在外面。騎腳踏車去，車棚很多台，挑一台沒人騎的。……我是說「借」。', get: '找一台{b:腳踏車}騎上去', go: (n, i) => `把講義送到 {b:${n}}（${i}/3）`, hint: '沒有車嗎？車棚在房子東邊，停車場也有。{key:vehicle} 上下車。', drop: ['丟得好準。講義落地的聲音很有學問。', '收到。他說他早就畢業了，不過還是謝謝。', '放在信箱上。信箱看起來很感動。'], P: { shed: '東邊車棚', north: '屋後水塔', west: '西側小路', race: '大門旁的草地', plaza: '大門口', wallgap: '圍牆缺口' } }
  };

  /* ================= state and offers ================= */
  const E = SD.errands = { list: [], n: 0, sum: 0, KINDS, T, get avg() { return E.n ? E.sum / E.n : 5; } }; let next = 4, uid = 1, first = true, lastK = '', lastM = -1;
  const label = n => { const d = BY.items && BY.items.D && BY.items.D[n]; return d ? d.label : n; }, price = n => { const l = BY.vending && BY.vending.find ? BY.vending.find(n) : []; return l.length ? l[0].price : 25; };
  const doorOf = no => { const p = U.room(no), sx = Math.abs(p.door.x - p.x) > Math.abs(p.door.z - p.z); return { x: p.x + (sx ? Math.sign(p.door.x - p.x) * .4 : 0), y: p.y, z: p.z + (sx ? 0 : Math.sign(p.door.z - p.z) * .4), ry: p.ry, no }; };
  const time = (...q) => { let s = N.base; for (let i = 1; i < q.length; i++) s += SD.path(q[i - 1], q[i]) / N.speed; return Math.round(s / 5) * 5; };
  /* what a kind needs; returns null when it is not possible now */
  const GEN = {
    drink(j) { const l = []; if (!BY.vending || !BY.vending.list) return null; for (const m of BY.vending.list()) { const s = BY.vending.machine(m.id), v = BY.vending.VM[m.brand]; if (!s || !v || !v.slots) continue; v.slots.forEach((q, i) => { if (s.stock[i] >= 2 && !/noodle|manhan|yidu|weili|bread|sci_|chips|bar$/.test(q.item)) l.push([q.item, q.price, m.name]); }); } if (!l.length) return null; const q = pick(l); j.item = q[0]; j.cost = q[1]; j.cnt = Math.random() < .25 ? 2 : 1; j.title = T.drink.title(label(q[0]), j.cnt); j.text = pick(T.drink.text) + `　（飲料錢 NT$${q[1] * j.cnt} 另外算給你。）`; j.from = q[2].replace(/（.*/, ''); j.limit = time('vending', j.room) + 45; },
    parcel(j) { j.i = rint(0, T.box.length - 1); j.title = T.parcel.title + '：' + T.box[j.i].t; j.text = pick(T.parcel.text); j.from = '櫃台'; j.limit = Math.round((time('counter', j.room) + 30) * (1 + T.box[j.i].slow)); },
    soup(j) { j.title = T.soup.title; j.text = pick(T.soup.text); j.from = '大門口'; j.limit = time('plaza', j.room) + 34; },
    queue(j) { j.title = T.queue.title; j.text = pick(T.queue.text); j.from = '中庭'; j.to = '販賣機'; j.limit = 0; if (!BY.rt.usesOf('vending').length) return null; },
    wake(j) { const k = Object.keys(T.wake.p); j.p = pick(k); j.title = T.wake.title; j.text = T.wake.text + T.wake.p[j.p]; j.limit = 100; },
    words(j) { let i; do i = rint(0, T.msg.length - 1); while (i === lastM); lastM = i; j.i = i; do j.b = SD.room(); while (j.b === j.room); j.title = T.words.title; j.text = T.words.text; j.from = j.room + ' 寢'; j.to = j.b + ' 寢'; j.limit = time(j.room, j.b) + 60; },
    back(j) { const n = T.look.length, a = [...Array(n).keys()].sort(() => Math.random() - .5).slice(0, 3); j.l = a; j.g = pick(a); j.item = pick(T.back.item); j.title = T.back.title(j.item); j.text = T.back.text(j.item, T.look[j.g][2]); j.from = '你手上'; j.to = '中庭附近'; j.limit = 170; },
    catch(j) { j.title = T.catch.title; j.text = T.catch.text; j.from = '三樓'; j.to = '中庭'; j.limit = 0; if (BY.gfx.weather === 'rain') return null; },
    bike(j) { const k = Object.keys(T.bike.P); j.pts = k.sort(() => Math.random() - .5).slice(0, 3); j.title = T.bike.title; j.text = T.bike.text; j.from = '大門口'; j.to = j.pts.map(q => T.bike.P[q]).join('、'); j.limit = 150; if (!BY.vehicles || !BY.vehicles.spawn) return null; }
  };
  E.make = k => { const j = { id: 'err' + (uid++), k, who: pick(T.who), seed: rint(100, 9000), room: SD.room(null, Math.random() < .75 ? [2, 3] : null), pay: Math.round(KINDS[k][3] * rnd(.85, 1.25) * (.7 + E.avg * .07) / 5) * 5, born: G.day * 24 + G.hour, life: rnd(...N.life) }; j.to = j.room + ' 寢'; j.icon = 'parcel'; if (GEN[k](j) === null) return null; j.start = () => begin(j); return j; };
  const begin = j => { if (BY.missions.busy) return false; if (BY.law && BY.law.stars > 0) { U.hud('help', BY.missions.cfg ? '先甩掉中隊長，客人不想被牽連。' : '', 4); return false; } const d = {}; for (const k in j) if (typeof j[k] !== 'function') d[k] = j[k]; if (!BY.missions.start('errand', { data: d })) return false; const i = E.list.indexOf(j); if (i >= 0) E.list.splice(i, 1); return true; };
  const offer = tell => { const h = G.hour, l = Object.keys(KINDS).filter(k => h >= KINDS[k][1] && h < KINDS[k][2] && !E.list.some(j => j.k === k) && k !== lastK); let s = 0; for (const k of l) s += KINDS[k][0]; let v = Math.random() * s, k = l[0]; for (const q of l) { v -= KINDS[q][0]; if (v < 0) { k = q; break; } } if (!k) return; const j = E.make(k); if (!j) return; lastK = k; E.list.push(j); if (tell && Math.random() < .5 && SD.idle() && !(BY.law && BY.law.stars)) SD.note('碧苑跑腿', `${j.title}　{money:${j.pay}}`, 'parcel', 5); };

  /* ================= the jobs ================= */
  const door = (M, q, name, seed, text, o) => { ST().tell({ x: q.x + Math.sin(q.ry || 0) * -.8, y: q.y, z: q.z + Math.cos(q.ry || 0) * -.8 }, name, text, null, Object.assign({ seed }, o)); return M.wait(U.lineSec(text) + .15); };
  const knock = async (M, no, text, use, o) => { const q = doorOf(no); await M.interact(q, Object.assign({ text, label: use || T.knock, r: 1.5, y: 1.15 }, o)); M.sfx('door_knock', q); await M.wait(.75); return q; };
  const clock = (M, d) => { d.late = 0; if (!d.limit) return; M.timer(d.limit, { label: T.patience, warn: 15, onEnd() { d.late = 1; U.hud('toast', T.late, 3); M.timer(N.grace, { label: T.patience, fail: T.gone }); } }); };
  const RUN = {
    async drink(M, d) {
      const nm = label(d.item); clock(M, d); for (;;) {
        if (M.count(d.item) < d.cnt) { const ids = {}, l = (BY.vending ? BY.vending.find(d.item) : []).filter(q => !ids[q.id] && (ids[q.id] = 1)), b = l.map(q => BY.rt.useItem(q.id)).filter(Boolean).map((u, i) => M.blip(null, u, { color: 'yellow', label: nm, route: !i })); M.objective(T.drink.buy(nm, d.cnt, l[0] && l[0].name)); M.want({ kind: 'task', hint: T.drink.hint, solve() { BY.items.add(d.item, d.cnt, { quiet: true }); } }); await M.until(() => M.count(d.item) >= d.cnt); M.A.want = null; b.forEach(q => q.remove()); }
        const q = await knock(M, d.room, T.to(d.room)); if (M.count(d.item) >= d.cnt) { M.take(d.item, d.cnt); M.sfx('box_put', q); await door(M, q, d.who, d.seed, pick(T.drink.ok)); d.back = d.cost * d.cnt; return 5; } await door(M, q, d.who, d.seed, pick(T.drink.none));
      }
    },
    async parcel(M, d) {
      const p = T.box[d.i]; clock(M, d); await M.interact('counter', { text: T.parcel.fetch, label: T.parcel.use, hold: .5 }); ST().tell(U.place('counter_in'), '秀琴阿姨', pick(T.parcel.aunt), null, { seed: 4409, role: 'staff' }); const c = M.carry('carton', { label: p.t, slow: p.slow, make: () => ST().mesh.carton(...p.s), onDrop: k => { if (k !== 'put' && p.frag) M.sfx('glass_break', null, { vol: .6 }); } });
      const q = await knock(M, d.room, T.to(d.room), T.knock, { can: () => c.state === 'held' }); c.put(); M.sfx('box_put', q); const s = 5 - Math.round(c.bash * (p.frag ? 1.6 : 1)); await door(M, q, d.who, d.seed, pick(s >= 4 ? T.parcel.ok : T.parcel.bad)); return s;
    },
    async soup(M, d) {
      const n = M.spawn({ name: '外送員', role: 'staff', seed: 611, at: 'plaza' }); await M.meet(n, { text: T.soup.fetch, label: T.soup.use }); ST().tell(n, n.name, pick(T.soup.guy)); clock(M, d); M.help(T.soup.help, 8); let v = 1, yaw = BY.player.yaw, low = false; const bowl = () => { const m = BY.items && BY.items.mesh && BY.items.mesh('e_bowl'); return m || ST().mesh.bento(); };
      const c = M.carry('bowl', { label: '湯麵', slow: .1, make: bowl, quiet: true, onDrop: k => { if (k !== 'put') { v = Math.max(0, v - N.spill.drop); splash(M); } } });
      M.tick(dt => { if (c.state !== 'held') return; const L = BY.player, sp = L.speed, w = Math.abs(BY.wrapPi(L.yaw - yaw)); yaw = L.yaw; const S = N.spill, was = v; v -= (sp > 3.1 ? S.run : sp > 1 ? S.walk : 0) * dt + (L.body.onGround ? 0 : S.air * dt) + (sp > 1 ? w * S.turn : 0); v = Math.max(0, v); if (Math.floor(was * 12) !== Math.floor(v * 12)) splash(M); if (v < .01 && !low) { low = true; U.hud('toast', T.soup.gone, 2.5); } M.bar('soup', { label: T.soup.bar, value: v, color: v > .6 ? 'green' : v > .3 ? 'yellow' : 'red' }); });
      const q = await knock(M, d.room, T.to(d.room), T.knock, { can: () => c.state === 'held' }); c.put(); M.bar('soup', null); const s = v > .82 ? 5 : v > .6 ? 4 : v > .35 ? 3 : v > .05 ? 2 : 1; await door(M, q, d.who, d.seed, pick(s >= 4 ? T.soup.ok : s >= 2 ? T.soup.mid : T.soup.bad)); return s;
    },
    async queue(M, d) {
      const it = pick(BY.rt.usesOf('vending')), line = i => BY.places.stand(Object.assign(U.inFront(it, .95 + i * .82), { y: it.y - (it.y > 1 ? 1.1 : .9) })), spot = i => { const p = line(i), g = BY.phys.groundAt(p.x, p.z, p.y + 1, .1); if (g) p.y = g.y; return p; }, q = [], add = (at, i) => { const n = M.spawn({ name: '排隊的同學', role: 'student', seed: rint(100, 9000), at }); if (i !== undefined) go(n, i); q.push(n); return n; }, go = (n, i) => { const p = spot(i); Promise.resolve(n.goto(p, { r: .22, timeout: 9 })).then(() => { if (n.face && !n.gone) n.face(BY.yawOf(p.ry)); }); };
      for (let i = 0; i < N.queue; i++) add(spot(i)); let me = N.queue, cuts = 0; await M.go(spot(me), { r: .7, text: T.queue.go, still: true });
      while (me > 0) {
        M.objective(T.queue.stay); const f = q[0]; if (f.play) f.play('point', { dur: 1.4 }); ST().tell(f, f.name, pick(T.queue.front)); await M.wait(rnd(2.8, 4.2)); M.sfx('coins', it); await M.wait(.7); M.sfx('can_drop', it); await M.wait(.5); q.shift(); M.drop(f); q.forEach((n, i) => { G.after(.25 + i * .35, () => { if (!n.gone) go(n, i); }); }); me--;
        if (!await M.go(spot(me), { r: .72, text: T.queue.step, timeout: 6.5, route: false })) { if (++cuts >= N.cuts) M.fail(T.queue.lost); const n = add(spot(me + 2), me); ST().tell(n, n.name, pick(T.queue.cut)); me++; await M.wait(1.4); if (Math.random() < .6) ST().tell(spot(me + 2), '後面的同學', pick(T.queue.back)); await M.go(spot(me), { r: .8, text: T.queue.go }); }
      }
      const n = M.spawn({ name: d.who, role: 'student', seed: d.seed, at: 'atrium_entry_w' }); await M.walk(n, spot(1), { run: true, sec: 8 }); await M.say(n, pick(T.queue.done)); return 5 - cuts;
    },
    async wake(M, d) {
      const W = T.wake; clock(M, d); let wrong = 0, left = Object.keys(W.way).sort(() => Math.random() - .5).slice(0, 4); if (left.indexOf(d.p) < 0) left[rint(0, 3)] = d.p; const q = await knock(M, d.room, W.go(d.room)); await door(M, q, d.room + ' 寢', d.seed, pick(W.sleep), { vol: .6 });
      for (;;) {
        await ST().mash(M, { text: W.mash, sec: 5, fill: true, start: .3, gain: .1, loss: .26, sound: 'door_knock' }); const c = await M.choice(left.map(k => ({ text: W.way[k], value: k })), { title: W.ask }); M.sfx('door_knock', q); if (c === d.p) { await door(M, q, d.room + ' 寢', d.seed, W.yes[c], { mood: 'scared' }); M.sfx('body_fall', q); return 5 - wrong; }
        wrong++; left = left.filter(k => k !== c); await door(M, q, d.room + ' 寢', d.seed, W.no[c] || pick(W.sleep), { vol: .6 }); if (wrong >= 3) { SD.say('', W.all); await M.wait(3); return 2; }
      }
    },
    async words(M, d) {
      const m = T.msg[d.i]; const a = await knock(M, d.room, T.words.hear(d.room)); await door(M, a, d.who, d.seed, m.a); clock(M, d); M.help(T.words.note, 6); const b = await knock(M, d.b, T.words.tell(d.b)); const l = [{ text: m.ok, value: 1 }].concat(m.no.map(t => ({ text: t, value: 0 }))).sort(() => Math.random() - .5), c = await M.choice(l, { title: T.words.ask }); await door(M, b, d.b + ' 寢', d.seed + 31, c ? m.y : m.n, { mood: c ? null : 'angry' }); return c ? 5 : 2;
    },
    async back(M, d) {
      clock(M, d); let asked = 0; const list = d.l.map(i => { const q = T.look[i], p = BY.rt.mark(q[0]) ? U.place(q[0]) : BY.places.stand({ x: U.place('court').x + (i - 2.5) * 1.4, y: U.place('court').y, z: U.place('court').z + (i % 3 - 1) * 3 }), n = M.spawn({ name: '同學', role: 'student', seed: d.seed + i * 17, at: p }); if (n.play) n.play(q[1], { loop: true }); return { n, use: T.back.use, label: '？', async run(m, e) { asked++; if (i === d.g) { await m.say(n, pick(T.back.ok)); return; } await m.say(n, T.back.no[asked % T.back.no.length]); e.done = false; } }; });
      /* the right one first in the list: that is the one the automatic test walks to */
      list.sort((a, b) => (b.n.seed === d.seed + d.g * 17) - (a.n.seed === d.seed + d.g * 17)); await M.visit(list, { text: T.back.obj(d.item, T.look[d.g][2]), min: 1 }); return Math.max(3, 6 - asked);
    },
    async catch(M, d) {
      const C = T.catch, F = N.fall, S = ST(), c = U.place('court'), top = { x: -4.4, y: 6.4, z: c.z }; await M.go('court', { text: C.go, r: 2.6 }); S.tell(top, d.who, C.call[0], null, { seed: d.seed, pa: true }); await M.wait(2.6); const kinds = ['jersey', 'towel', 'tee', 'sock', 'boxers', 'towel', 'jersey2', 'sock', 'tee', 'towel'], fl = []; let got = 0, lost = 0, made = 0, t = 0, cry = 3; M.objective(C.title);
      const show = () => M.counter('cloth', C.n(got, lost), { icon: 'drop' }); show(); M.want({ kind: 'task', every: .1, after: .2, solve() { const f = fl.slice().sort((a, b) => a.y - b.y)[0], b = BY.player.body; if (f) { b.x = f.x; b.z = f.z; } } });
      await M._wait(dt => {
        t -= dt; cry -= dt; const k = made / F.n; if (t <= 0 && made < F.n) { t = F.gap[0] + (F.gap[1] - F.gap[0]) * k; const b = BY.player.body, a = rnd(0, 6.28), r = rnd(1.8, 4.4), x = BY.clamp(b.x + Math.sin(a) * r, -3.5, 3.5), z = BY.clamp(b.z + Math.cos(a) * r, 6, 18.4), o = S.cloth(kinds[made % kinds.length]); S.addObj(o, x, 7.3, z, a, { shadow: false }); M.onEnd(() => S.delObj(o)); const id = 'cl' + made; fl.push({ o, x, z, x0: x, z0: z, y: 7.3, v: F.v[0] + (F.v[1] - F.v[0]) * k, p: a, b: M.blip(id, { x, y: c.y, z }, { color: 'green', marker: .75, route: false }) }); made++; M.sfx('cloth', { x, y: 6, z }); if (cry <= 0) { cry = 6; S.tell(top, d.who, pick(C.cry), 2, { seed: d.seed, pa: true }); } }
        for (let i = fl.length - 1; i >= 0; i--) { const f = fl[i], b = BY.player.body; f.p += dt; f.y -= f.v * dt; f.x = f.x0 + Math.sin(f.p * 1.7) * .3; f.z = f.z0 + Math.cos(f.p * 1.3) * .3; f.o.position.set(f.x, f.y, f.z); f.o.rotation.set(Math.sin(f.p * 2.1) * .5, f.p * .8, Math.sin(f.p * 1.6) * .6); f.o.sway(G.t, .7); const hit = f.y < c.y + 2 && f.y > c.y + .15 && Math.hypot(f.x - b.x, f.z - b.z) < F.r; if (!hit && f.y > c.y + .1) continue; if (hit) { got++; M.sfx('cloth', b); U.uis('marker'); U.hud('toast', C.got, .7); } else { lost++; M.sfx('body_fall', f, { vol: .25 }); } S.delObj(f.o); f.b.remove(); fl.splice(i, 1); show(); }
        return made >= F.n && !fl.length;
      });
      M.A.want = null; M.counter('cloth', null); S.tell(top, d.who, C.end(got), null, { seed: d.seed, pa: true }); await M.wait(2.8); return got >= 9 ? 5 : got >= 7 ? 4 : got >= 5 ? 3 : got >= 3 ? 2 : 1;
    },
    async bike(M, d) {
      const L = BY.player, B = T.bike, V = BY.vehicles; if (L.state !== 'vehicle') { const free = () => { let b = null, m = 1e9; for (const v of V.list) { if (v.kind !== 'bike' || v.rider || v.removed) continue; const q = Math.hypot(v.x - L.body.x, v.z - L.body.z) + (v.owner && v.owner !== 'player' ? 18 : 0); if (q < m) { m = q; b = v; } } return b; }; if (!free()) M.vehicle({ kind: 'bike', design: 'share', at: 'plaza' }); const v = free(), b = v && M.blip(null, { x: v.x, y: v.y, z: v.z }, { color: 'green', label: '腳踏車', route: true }); M.objective(B.get); M.want({ kind: 'task', hint: B.hint, solve() { const q = free(); if (q) { L.teleport({ x: q.x + .7, y: q.y, z: q.z }); q.enter({ now: true, force: true }); } } }); await M.until(() => L.state === 'vehicle'); M.A.want = null; if (b) b.remove(); }
      clock(M, d); for (let i = 0; i < d.pts.length; i++) { await M.go(d.pts[i], { vehicle: 'only', r: 2.7, text: B.go(B.P[d.pts[i]], i + 1), hint: B.hint, dy: 2.4 }); M.sfx('paper', d.pts[i]); SD.say('', B.drop[i], 2.4); } return 5;
    }
  };
  const splash = M => { const b = BY.player.body, f = BY.player.fwd(); M.sfx('drip', b, { vol: .6 }); if (BY.gfx.particles) BY.gfx.particles.burst('water', [b.x + f[0] * .4, b.y + 1, b.z + f[1] * .4], [f[0] * .4, .6, f[1] * .4], 5); };

  BY.missions.def({
    id: 'errand', kind: 'side', hidden: true, no: 90, title: '碧苑跑腿', brief: T.drink.text[0], stages: [{ name: 'job', run: async (M, d) => {
      if (!d.k || !RUN[d.k]) { const j = E.make('words'); for (const k in j) if (typeof j[k] !== 'function') d[k] = j[k]; }       // started without data (menu, tests)
      M.note(d.title, d.text, 'parcel', 8); let s = await RUN[d.k](M, d); if (d.late) s = Math.min(s, 3) - 1; s = BY.clamp(Math.round(s), 1, 5); E.n++; E.sum += s; const tip = N.tip[s]; M.reward(Math.round(d.pay * (s < 2 ? .5 : s < 3 ? .8 : 1)) + tip + (d.back || 0)); G.stat('errands', 1); const rev = pick(T.review[s]); G.after(.5, () => SD.note(T.stars(s, E.avg), '「' + rev + '」　—— ' + d.who, 'star', 6)); U.uis(s >= 4 ? 'achievement' : 'checkpoint'); const m = T.mile.find(q => q[0] === E.n); if (m) SD.queue(() => { G.earn(m[3], '跑腿獎金'); SD.note(m[1], m[2], 'star', 7); }, 6);
    } }]
  });

  let reg = false; G.system('side_errands', 61, {
    reset() { E.list.length = 0; E.n = E.sum = 0; next = 4; first = true; lastK = ''; }, save() { return { n: E.n, sum: E.sum, uid, list: E.list.map(j => { const q = {}; for (const k in j) if (typeof j[k] !== 'function') q[k] = j[k]; return q; }) }; },
    load(o) { E.n = o.n || 0; E.sum = o.sum || 0; uid = Math.max(uid, o.uid || 1); E.list.length = 0; first = false; for (const q of o.list || []) if (RUN[q.k]) { q.start = () => begin(q); E.list.push(q); } },
    update(dt) {
      if (!reg && BY.phone && BY.phone.jobSource) { reg = true; BY.phone.jobSource(() => E.list); } next -= dt; if (next > 0 || G.state !== 'play') return; if (!G.flag('bill')) { next = 5; return; } next = rnd(...N.every); const t = G.day * 24 + G.hour; for (let i = E.list.length - 1; i >= 0; i--) if (t > E.list[i].born + E.list[i].life) E.list.splice(i, 1);
      if (first) { first = false; for (let i = 0; i < N.first; i++) offer(false); return; } if (E.list.length < N.max) offer(true);
    }
  });
})();
