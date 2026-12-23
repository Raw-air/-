/* 碧苑 — the daily bill: every morning at seven a note tells the day, what is still missing, and what yesterday cost. (owner: missions)
   BY.side.bills {show(), income:{why:n}, spent:{why:n}} ; flags: bill, billDay, paid (chapter 1 and the counter) */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, SD = BY.side, U = BY.missions.util;

  /* ================= texts ================= */
  const N = { hour: 6.95, wait: 2.5, nag: 900 };
  const money = n => 'NT$' + Math.round(n).toLocaleString('en-US');
  const T = {
    title: d => `第 ${d} 天`, owe: n => `還差 {money:${n}}。`, left: n => n > 1 ? `離繳費期限 ${n} 天。` : n === 1 ? '明天就是第七天。' : '{r:今天是最後一天。}', over: n => `已經超過期限 ${n} 天。`, paid: '繳清了。今天只要好好活著就好。', enough: '身上的錢夠了。去{b:櫃台}，趁你還沒買飲料。',
    line: ['秀琴阿姨沒有在催，她只是在走廊遇到你的時候，會唱一首關於利息的歌。', '泡麵一碗四十，鹹酥雞一份九十，自尊一斤還沒有人報價。', '算過了：每天少喝一瓶飲料，只要四百二十天就存到了。', '阿凱說可以用遊戲幣付。阿姨說她等級比他高。', '大熊的媽媽多寄了一箱橘子。橘子不能抵房租，問過了。', '小安幫你做了還款計畫表，一共十二頁，第一頁是「先不要慌」。', '今天是期限。阿姨把計算機擦得很亮。'],
    late: ['阿姨說不急。她說了三次。', '阿姨今天跟你打招呼的時候，叫的是金額，不是房號。', '帳單在桌上躺了這麼多天，已經有自己的學號了。', '你媽打來問錢夠不夠。你說「夠」，聲音高了八度。'], free: ['沒有帳單的早晨，連飲水機的聲音都變好聽了。', '你發現自己還是七點起床。這就叫長大。', '拖鞋、泡麵、熱水到十點半。人生其實沒有很複雜。'],
    yest: (a, b, w) => `昨天賺 ${money(a)}，花 ${money(b)}` + (w ? `（最多的是${w}）` : '') + '。', none: '昨天一毛都沒賺，但是活得很完整。', tips: ['缺錢的話：手機的{b:碧苑跑腿}隨時有工作。', '走廊上的空瓶罐可以回收，撿到失物送櫃台也有獎金。', '有人會把髒衣服放在門口，洗好送回去就有錢。', '晚上打蟑螂，小安一隻付你十塊，付得很開心。', '騎腳踏車有計時賽，破紀錄有獎金。', '拍到好照片，{b:碧苑寫真集}會付稿費。'], momLate: '兒子，管理員阿姨打來說沒事，只是問我「你們家最近好嗎」。你是不是欠人家什麼？',
    why: { mission: '任務', job: '跑腿', drink: '飲料', food: '吃的', vending: '販賣機' }
  };
  const S = SD.bills = { day: 0, income: {}, spent: {}, nag: 0 }; let t = 0, tip = 0;
  const sum = o => { let n = 0; for (const k in o) n += o[k]; return n; }, top = o => { let b = '', v = 0; for (const k in o) if (o[k] > v) { v = o[k]; b = k; } return T.why[b] || (/[\u4e00-\u9fff]/.test(b) ? b : ''); };
  BY.on('money', (m, n, why) => { if (!n || why === 'retry') return; const o = n > 0 ? S.income : S.spent; o[why || '其他'] = (o[why || '其他'] || 0) + Math.abs(n); });
  S.show = () => {
    const d = G.day, owe = Math.max(0, BY.story.TOTAL - (G.flag('paid') || 0)), miss = Math.max(0, owe - G.money), due = G.flag('billDay') || 7, a = sum(S.income), b = sum(S.spent), l = []; if (owe <= 0) l.push(T.paid, T.free[d % T.free.length]); else { l.push(miss > 0 ? T.owe(miss) : T.enough); l.push(d <= due ? T.left(due - d) : T.over(d - due)); l.push(d > due ? T.late[(d - due - 1) % T.late.length] : T.line[(d - 1) % T.line.length]); }
    if (d > 1) l.push(a ? T.yest(a, b, b > 0 ? top(S.spent) : '') : T.none); if (owe > 0 && miss > 0) l.push(T.tips[tip++ % T.tips.length]); SD.note(T.title(d), l.join('\n'), 'sun', 12); U.aud('stinger', 'newday'); S.income = {}; S.spent = {}; if (owe > 0 && d === due + 2 && BY.phone && BY.phone.message) G.after(9, () => U.phone('message', { from: '媽媽', text: T.momLate }));
  };
  G.system('side_bills', 61, {
    reset() { S.day = 0; S.income = {}; S.spent = {}; t = 0; }, save() { return { day: S.day, income: S.income, spent: S.spent, tip }; }, load(o) { S.day = o.day || 0; S.income = o.income || {}; S.spent = o.spent || {}; tip = o.tip || 0; },
    /* one note per day, at the first quiet moment after seven */
    update(dt) { t += dt; if (t < 1) return; t = 0; if (S.day === G.day || G.hour < N.hour || !G.flag('bill')) return; if (!SD.idle() || BY.law && BY.law.stars) return; const first = S.day === 0; S.day = G.day; if (first && G.day === 1) return; G.after(N.wait, () => { if (G.state === 'play') S.show(); }); }
  });
})();
