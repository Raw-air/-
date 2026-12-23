/* 碧苑 — daily life: the residents, what they do at what hour, what they say, how they react to the player. (owner: npc; contract in docs/GAME.md. Bodies and movement: npc.js)
   BY.crowd.residents       [{name, no (room), char, hobby, friend 0..5, grudge 0..6, met, in (his room), away (hour he comes back), n (the npc), brain}]      chars: friendly shy hot joker tidy sleepy gang      n.resident = this object
   BY.crowd.line(kind)      a text of the table TX (never the same twice in a row)      .bark(n, kind[, {direct, force, loud, mood, chance}])   n says it above his head
   BY.crowd.talk(n)         what E on a person does      .conv(a, b, lines)   two people talk to each other, line by line (overheard)
   BY.crowd.mem             what the player did lately: {busted fight bike foam splash fire wasted kick mission roof gang escaped: {n, t, told}}, source of the gossip
   BY.crowd.scan()          look for places again (interactables changed)      .settle()   everybody where he belongs at this hour      .target()   how many people should be outside their rooms now
   BY.crowd.order(n, activity[, place])   let a resident do something now: keys of ACT ('vend','laundry','lounge','rail','sweep','home' ...)
   BY.npc.person(name)      the one person with this name: residents, 拖鞋哥 and his gang, 秀琴阿姨, room-mates, guards. May be .gone (in his room): use .tp(pos) and .hide(false), .claim('why') … .release()
   events                   'npc_use'(n, interactable, 'start'|'end')   'npc_film'(n)  somebody films the scene with his phone

   Everybody has a brain (class Brain) that runs one activity after the other as an async function. An activity ends at once when somebody else gives the npc an order, when he is hit, or when the fire bell rings. */
(function () {
  'use strict';
  const BY = window.BY, G = BY.game, M = BY.npc, P = BY.phys, PL = BY.PLAN; if (!M) return;
  const PI = Math.PI, clamp = BY.clamp, rnd = Math.random, R2 = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)], hyp = Math.hypot, yawTo = (dx, dz) => Math.atan2(dx, -dz), B = () => BY.player.body;
  const C = BY.crowd = { residents: [], ready: false, need: true, alarm: null, roll: false, over: 0, mem: {}, stats: {} };

  /* ================================================================ 1. words. {n} name, {r} room */
  const TX = {
    /* what you say first */
    oAm: ['早欸。', '早安。', '你也早八喔？'], oNoon: ['吃飽沒？', '欸，吃午餐沒？', '哈囉。'], oPm: ['嗨。', '欸，同學。', '在幹嘛？'], oEve: ['下課囉？', '吃晚餐沒？', '嘿。'], oLate: ['還沒睡喔？', '這麼晚欸。', '（小聲）嘿。'], oSorry: ['歹勢啦，剛剛不是故意的。', '對不起啦，手滑。', '剛剛我不對，抱歉。'],
    /* answers by time */
    am: ['早。我還沒開機，等一下再跟我說話。', '早八的人請舉手…我舉不起來。', '早餐店阿姨今天叫我帥哥，我直接加點一份。', '昨天三點睡，現在的我是一個鬼。', '早安，你看起來比我還像學生。', '快遲到了快遲到了，但我還是要慢慢走。'],
    noon: ['吃飽沒？我在想要吃什麼，已經想了四十分鐘。', '學餐今天有炸雞腿，去晚了只剩骨頭。', '太陽好大，我決定回去躺平。', '便當又漲五塊，我的薪水沒有漲。喔對，我沒有薪水。', '一起吃飯嗎？喔你吃過了。好，我自己吃。'],
    pm: ['下午的課我用心靈出席。', '好想睡，可是一躺下去就會到晚上。', '你有沒有覺得下午三點特別長？', '等一下要去打球，如果我爬得起來的話。', '天氣悶悶的，衣服曬三天都不會乾。'],
    eve: ['晚餐吃什麼？這是每天最難的一題。', '洗澡要快喔，晚一點熱水就沒了。', '今天走廊特別吵，大家都回來了。', '我等一下要洗衣服。真的，這次是真的。', '晚上的交誼廳是兵家必爭之地。', '報告明天要交，所以我現在在這裡跟你聊天。'],
    late: ['噓，小聲一點，中隊長的耳朵比狗還靈。', '你也睡不著喔？', '我只是出來上廁所，順便思考人生。', '這個時間在走廊遇到你，我有點怕。', '被抓到的話，我們不認識喔。', '我夢到我在睡覺，結果醒來就睡不著了。'],
    /* answers by character */
    friendly: ['有缺什麼就來敲門，我那邊衛生紙超多。', '你是 217 的新生吧？有問題可以問我。', '適應得怎樣？第一個禮拜最想家啦。', '我家寄水果來，等一下拿幾顆給你。', '這棟雖然舊，但是人都不錯。…大部分啦。', '晚上肚子餓就來找我，我有泡麵。', '你走路好快喔，是在趕什麼啦。', '要不要一起打羽球？我們永遠缺一個。', '欸，多笑一點啦，你笑起來比較像活人。', '有空來我們寢坐坐，椅子是有一張的。'],
    shy: ['呃…嗨。', '那個…你找我有事嗎？', '不好意思，我、我等一下還有事。', '你…你跟我說話喔？', '（點頭）', '我在想事情…沒有，沒想什麼。', '你可以…小聲一點嗎？大家在看。', '我室友今天也沒跟我講話。…這樣很好。', '啊，那個，天氣…很天氣。', '其實…我耳機裡面沒有在放音樂。'],
    hot: ['看什麼看？…喔，是你喔。', '是誰把我的洗衣機停掉的？出來面對！', '我今天心情很差，不要惹我。', '熱水又沒了！我洗到一半欸！', '誰再把腳踏車停在走廊，我就把它吊起來。', '我沒有生氣！我講話就是這麼大聲！', '那台販賣機再吃我的錢，我就跟它單挑。', '你很閒齁？', '我數到三，隔壁再不把音樂關掉我就衝過去。', '深呼吸…教官說要深呼吸…沒用啊！'],
    joker: ['你知道這棟為什麼叫碧苑嗎？因為「畢」不了業的都住這裡。', '我昨天夢到我考一百分，然後就笑醒了。', '我的錢包跟洋蔥一樣，打開就想哭。', '我不是胖，我是離你比較近。', '我們寢很乾淨，因為東西都在別人那裡。', '你猜我今天穿幾雙襪子？答案是兩隻不一樣的。', '我在減肥，已經成功減掉三天了。', '我是單身貴族，貴在那個「族」。', '笑一個嘛，你的臉跟點名簿一樣硬。', '我會讀心。你現在在想…「這個人好怪」。對吧？'],
    tidy: ['地板我早上才拖過，麻煩走旁邊，謝謝。', '寶特瓶要踩扁，瓶蓋要分開喔。', '你的鞋帶兩邊長度不一樣，我看得很難過。', '垃圾車七點二十分到，我都七點十五分下去。', '這張公告貼歪了三度。三度！', '毛巾要曬，掛在床頭會發霉。', '請問走廊那個泡麵碗是你的嗎？', '我的衣服是照彩虹排的。', '這裡有頭髮…這裡也有…為什麼到處都有頭髮。', '洗手要洗二十秒。我剛剛有幫你數，八秒。'],
    sleepy: ['蛤？…喔…你說什麼？', '我站著也可以睡喔，你看…（呼）', '不要叫我，我在省電模式。', '現在幾點？…哪一天的？', '我剛剛是不是有跟你講話？', '咖啡對我沒用，它是我的晚安曲。', '我的枕頭在等我，我不能讓它失望。', '（打哈欠）…傳染給你。', '我昨天睡了十四個小時，今天好累。', '上課睡覺會落枕，所以我選擇回來睡。'],
    /* answers by hobby */
    game: ['「再一場就好」…這句話我昨天講了九次。', '網路又斷了，我的隊友以為我死了。', '我的段位比我的成績好看多了。', '你玩什麼？…沒關係，我也很爛。'], sport: ['晚上不要拍球，樓上會丟拖鞋。', '昨天練腿，我現在下樓梯要用手。', '羽球下午五點最多人，要先去佔場。', '跑步記得收操，不然明天你會變機器人。'], food: ['鹹酥雞那攤，甜不辣要講「炸老一點」。', '第二台販賣機有時候會掉兩罐，不要跟別人講。', '學餐阿姨認識我，飯都多給一勺。', '泡麵加蛋，是對泡麵的基本尊重。'],
    study: ['期中考範圍是「全部」，老師很大方。', '圖書館的冷氣比較強，但是椅子比較硬。', '我的筆記可以借你…你看得懂的話。', '讀書的訣竅就是，把手機交給別人。'], music: ['我在練吉他，隔壁說我可以不用練。', '交誼廳的電視，聲音開 18 最剛好。', '我們社團成發在下個月，拜託來當人頭。', '浴室的回音超棒，我在裡面是歌神。'], night: ['晚上的中庭很漂亮，只是中隊長比較多。', '聽說四樓沒有寢室…那昨天是誰在上面跑步？', '半夜的飲水機會自己咕嚕咕嚕，習慣就好。', '月亮大的時候，曬衣場的衣服看起來像一排人。'],
    /* useful things for a beginner */
    hint: ['熱水只到十點半，洗澡要算好時間。', '第三台販賣機會吃錢，踹它一腳…欸，不是我教的。', '門禁是十一點。十一點零一分，中隊長就會站在那裡。', '被追的時候跑樓梯，冠宇學長最怕爬樓梯。', '衣櫃跟淋浴間都可以躲，但是不能讓人看到你進去。', '曬衣場的門晚上會叫，叫得比我媽還大聲。', '缺錢的話，空瓶可以賣，手機裡也有人在徵跑腿。', '飲水機可以裝水，水槍也可以裝水…我只是說說。', '滅火器不要亂噴，教官會從那片白色裡面走出來。', '腳踏車不要騎進來。用牽的就沒關係，我也不懂為什麼。', '秀琴阿姨什麼都知道，嘴巴甜一點就對了。', '晚上走路蹲低一點，拖鞋的聲音傳很遠。', '十點半點名，站在自己門口喊「有」就好。', '三樓那群藍白拖的，拖鞋是武器，真的。', '洗好的衣服要趕快收，不然會有人「幫」你收。', '星期三晚上檢查內務，電鍋要藏好。', '大門要先按感應鈕再刷卡，大家第一天都卡在那裡。', '拿掃把沒人會懷疑你…除非你開始揮。'],
    intro: ['對了，我叫{n}，住 {r}。', '我是{n}，{r} 的，有事敲門。', '叫我{n}就好，我在 {r}。', '你 217 的對吧？我 {r}，{n}。'], again: ['你今天話很多欸。', '我們剛剛講過了吧？', '好好好，下次再聊。', '你是不是沒有別的朋友？…開玩笑的啦。', '我等一下真的有事。'], hello: ['嘿，217 的。', '又是你喔，嗨。', '欸，剛好，陪我講話。', '你來啦。'],
    /* what they notice about you */
    stars: ['不要站我旁邊啦，他們會以為我們同一國。', '中隊長剛剛往那邊跑欸…他是在找你喔？', '哇，你的名字現在全宿舍都知道了。', '躲衣櫃啦！電影都這樣演！', '你快跑啦，還有空跟我聊天？', '（小聲）他們從樓梯上來了。'], wet: ['你是去游泳喔？', '你在滴水欸，秀琴阿姨會唸你。', '外面沒下雨啊…你怎麼了？', '先去吹乾啦，會感冒。'], smell: ['欸…你今天洗澡了嗎？', '那個味道…是你喔？我以為是垃圾車。', '站那邊講就好，那邊通風。', '我不是嫌你，我是關心浴室有沒有壞掉。'], fresh: ['你好香喔，剛洗好齁？', '洗香香的人來了，借過借過。'],
    broom: ['要掃地喔？我們寢順便。', '你拿掃把的姿勢…不像要掃地。'], watergun: ['欸欸欸不要對著我！我手機沒有防水！', '水槍喔？中庭開戰記得叫我。'], balloon: ['你手上那個…不會是要丟我吧？', '水球？你幾歲啦。…分我一顆。'], extinguisher: ['哪裡失火？…沒有失火你拿那個幹嘛？', '放回去啦，那個很貴。'], slipper: ['把拖鞋穿回腳上，我們好好講。', '你這樣很像我媽。'], hairdryer: ['吹風機是公用的，要還回去喔。'], soap: ['肥皂不要掉地上，會滑倒啦。'], clock: ['你抱著鬧鐘幹嘛？現在又不是早上。'],
    busted: ['聽說你被記點了？歡迎加入。', '你被抓的時候喊得好大聲，我在三樓都聽到。', '記滿三點要愛校服務，你加油。'], wasted: ['你上次躺在交誼廳，我們有幫你蓋外套。', '聽說你昏倒了？要多喝水。'], hurt: ['你臉色好差，先坐一下吧。', '你這個瘀青…是跌倒，還是「跌倒」？'], carry: ['哇，包裹喔？家裡寄的？', '那個看起來好重，要不要我幫你…加油？'],
    grudge: ['你剛剛對我做的事，我還記得喔。', '我不想跟打人的人講話。', '幹嘛，又想打架？', '（退後兩步）'], sorry: ['…好啦，請我喝飲料就算了。', '哼。下次先道歉再打。', '好啦，原諒你，但是我的手臂還在痛。', '你最好是手滑啦。…算了。'], race: ['你那天騎車超快，差點撞到我的晚餐。'], party: ['屋頂那天晚上…你就是那個跳舞的喔？'],
    /* being bumped, hit, splashed */
    bump: ['欸，看路啦！', '哎唷！', '走路不要滑手機啦！', '小心一點好不好。', '喔！我的奶茶差點灑出來。', '同學，我是人，不是門。', '你可以繞一下嗎？', '哇靠，保險桿呢？', '借過也不是這樣借的。'], bumpHot: ['你故意的吧？', '再撞一次試試看！', '走廊你家開的喔？'], bumpShy: ['對、對不起…', '啊…不好意思…', '是我擋到你了…'], text: ['啊！對不起，我在回訊息。', '我沒在看路，抱歉抱歉。', '等等，我差點就破關了！', '啊，我的手機！…還好還好。', '低頭族是我，對不起。'],
    hit: ['欸！你幹嘛啦！', '很痛欸！', '你瘋了喔！', '為什麼打我！', '我做錯什麼了！'], hitHot: ['好，你死定了！', '敢打我？來啊！', '這是你自找的！'], hitShy: ['不要打我！我什麼都給你！', '救命啊！', '嗚…我要跟中隊長講…'], hitJoker: ['裁判！他犯規！', '不要打臉！我靠這個吃飯的！'], down: ['天花板…在轉…', '我看到星星了…好漂亮…', '叫我媽來接我…', '我的拖鞋呢…'], up: ['你給我記住…', '我沒事…我是自己想躺的。', '地板好冰…', '我明天要去跟教官講。', '哎唷…我的腰…'], won: ['下次不要這樣。', '知道怕了吧。', '好了好了，扯平。'],
    water: ['我剛洗好澡欸！', '哇啊！好冰！', '我的手機！我的手機！', '水費你要出喔！', '欸！不要噴了啦！', '你給我等著，我去拿臉盆！'], foam: ['咳咳咳！我看不到了！', '這什麼啦！刮鬍泡喔！', '我的眼睛！', '我變成雪人了啦！'], wind: ['我的髮型！', '欸，風好大…欸？是你！'], slip: ['哇啊啊——！', '地板怎麼這麼滑！', '誰丟的肥皂啦！'],
    /* watching */
    fight: ['打架了打架了！', '欸欸欸不要打了！', '哇，真的打下去了！', '冷靜啦兩位！', '這比連續劇還好看。', '有人要叫中隊長嗎？'], film: ['等一下，我開個錄影。', '這個一定會紅。', '不要晃不要晃…好，拍到了。', '標題就叫「碧苑之亂」。', '快拍快拍！'], scared: ['我什麼都沒看到！', '快走快走。', '不要過來喔！'], crime: ['我什麼都沒看到…', '哇，他真的做了。', '這樣可以嗎…？', '那是公物欸…'],
    run: ['走廊不要跑啦！', '趕什麼趕，廁所又不會跑。', '小心，地板剛拖好！', '是在追公車喔？', '慢一點！'], noise: ['很吵欸！', '小聲一點好不好！', '哪一寢在裝潢啦？', '明天有人要考試欸！', '那邊是發生什麼事？'], noiseN: ['幾點了啊！睡覺啦！', '安靜一點啦！', '我明天早八欸！'], machine: ['踹它右邊，右邊比較有用。', '它又吃你的錢喔？', '小心中隊長聽到。', '那台比我還固執。'], bike: ['欸！這裡是走廊欸！', '騎車進來？你是認真的嗎？', '按鈴也沒用，用牽的啦！', '哇！差點被撞！', '你等著被中隊長追吧。', '帥喔！…不對，危險啦！'],
    follow: ['你…是在跟著我嗎？', '你也要去那邊喔？好巧…第三次了。', '再跟我就收費了。', '我沒有欠你錢吧？'], follow2: ['不要再跟了啦！', '我要叫中隊長了喔！'], stare: ['我臉上有東西嗎？', '幹嘛這樣看我，我會害羞。', '你是在發呆還是在看我？', '三、二、一…好，你贏了。'], photo: ['等等，我的頭髮！', '耶～', '拍我要收費喔。', '不要拍啦，我素顏。', '這張要傳給我。', '可以拍，但是要把我拍瘦一點。'], armed: ['欸…你把那個放下，我們好好講。', '好好好，你最大。', '你這樣走在走廊很嚇人欸。', '不要瞄我，不要瞄我。'],
    wanted: ['就是他！', '中隊長在找的就是他吧？', '快，假裝沒看到。', '他往這邊跑了！', '追起來了追起來了！', '加油！我賭你跑得掉！'], fire: ['失火了嗎？', '又是誰亂按啦！', '我的作業還在裡面！…算了，讓它燒。', '大家快出去！', '我還沒穿褲子！…喔，有穿。', '排隊！不要推！'], fireEnd: ['又是假的喔…', '害我洗髮精都沒沖。', '好，回去睡。', '下次先看一下有沒有煙好不好。'], dark: ['啊，關燈了。', '完了，還沒刷牙。', '快回去快回去！', '手電筒咧？'], rain: ['下雨了！衣服！', '我的棉被還在外面！', '快收衣服！', '又下雨，這什麼天氣。'], roll: ['有！', '右！…我是說，有！', '到！', '有～（打哈欠）', '這邊！'],
    /* talking to themselves while they do something */
    queue: ['前面的快一點啦…', '還有幾個人啊？', '每次都排最慢的那一排。', '我只是要買個水…'], queueP: ['同學，你好了嗎？', '那個…後面有人在排喔。', '你要買嗎？不買的話借過一下。'], vend: ['奶茶還是紅茶…嗯，奶茶。', '冰的冰的冰的。', '今天喝健康一點…喝綠茶好了。', '又漲價了喔？', '零錢零錢…有了。'], stuck: ['吃我的錢！', '吐出來！你吐出來！', '…我的二十塊。', '卡住了！你給我掉下來！'], drink: ['哈——爽快。', '好冰！', '嗯，有活過來的感覺。'], water2: ['好燙！…又按到熱水。', '多喝水沒事，沒事多喝水。', '怎麼又是溫的。'], wash: ['有沒有人可以解釋一下這些按鈕？', '白的跟黑的一起洗…應該沒差吧。', '四十分鐘…好，我四小時後再來。', '洗衣粉一匙…還是三匙？'], washed: ['怎麼多一隻襪子？', '怎麼少一隻襪子？', '香香的。', '誰的衣服還在裡面啦！'], dryer: ['烘乾機比我的前途還溫暖。', '再烘十分鐘好了。'], hang: ['拜託今天不要下雨。', '夾子又不夠。', '這件是誰的？算了，先掛著。'], sink: ['（咕嚕咕嚕）', '牙膏又被擠光了。', '鏡子裡那個人好累。', '水好冰！'], hair: ['吹乾才不會頭痛。', '造型要八分乾，懂嗎。'], shower: ['♪啦啦啦～', '熱水！今天有熱水！', '誰把我的毛巾拿走了？', '冷的！冷的！冷的！'], board: ['徵室友，不打呼…難喔。', '這張公告過期三個月了。', '失物招領：右腳拖鞋一隻…', '打工…時薪…嗯…算了。'], rail: ['好想放假。', '風好舒服。', '從這邊看下去，每個人都好小。', '下面那個人在幹嘛？', '欸，下面的，你鞋帶掉了！'], keys: ['鑰匙咧…鑰匙…', '欸，幫我開門！…沒人在喔。', '又忘記帶鑰匙了。', '室友咧？'], phone: ['哈哈哈這什麼啦。', '已讀不回…', '電量剩 3%…', '這個影片我看過了。'], sweep: ['掃這邊，髒那邊，人生啊。', '腳抬一下，謝謝。', '今天輪到我值日…昨天也是。'], late2: ['要遲到了要遲到了！', '早八是誰發明的…', '老師拜託今天不要點名。'], back: ['終於回來了。', '累死，先躺再說。', '今天學餐好多人。'], occupied: ['有人喔？', '好了沒啦…', '算了，我等下一間。'], tv: ['這集我看過了，兇手是管家。', '轉台啦，廣告好久。', '誰拿走遙控器？', '這節目從我國小播到現在。', '聲音開大一點啦，聽不到。'], window: ['那台車停在那邊三天了。', '今天風好大。', '天空好藍，可是我有報告。', '對面那隻狗又在看我。'], seat: ['這椅子比我的床舒服。', '不想動…', '腳好痠。', '五分鐘，再坐五分鐘就好。'],
    zzz: ['Zzz…', '…Zzz…老師我有來…', 'Zzz…不要收我的雞腿…', 'Zzz…（磨牙）'], woke: ['我沒睡！我在聽！', '…蛤？到站了？', '誰！…喔，沒事。', '剛剛夢到我考過了欸…'], drill: ['一、二、三、四…', '五、六、七、八…', '我的靈魂還在床上。', '早操是誰發明的…', '轉腰，轉腰…喀。…我的腰！', '教官，我手舉不起來。'],
    mineGone: ['我的衣服咧？', '是誰把我的衣服拿出來啦！', '欸！怎麼少一籃！'], waitWash: ['這誰的？洗好都不收。', '全部都在轉…好吧，我等。', '等一台洗衣機，比等公車還久。'],
    stall: ['有人啦！', '裡面有人！…而且沒穿！', '等一下啦，泡泡還沒沖！', '不要敲了，門又不會自己開。', '隔壁那間空的啦！'], runover: ['你騎車不看路喔！', '我的腳！我的腳！', '這裡是走廊，不是自行車道！', '煞車！你有煞車吧！'], cheer: ['你怎麼甩掉他的！', '厲害喔，我以為你死定了。', '我賭贏了！謝啦！', '偶像，簽名！'],
    letOut: ['借過，我要出去。', '同學，你擋在門口了。', '讓一下，裡面好熱。'],
    pass: ['欸～', '嘿。', '又是你。', '去哪？', '回來啦？', '等一下訊息你。', '借過借過。'], greetC: ['學長好！', '中隊長好！', '學長辛苦了～', '（立正）學長好！'], greetO: ['教官好！', '教官…好！（站直）', '教官，我等一下就去剪頭髮。'], greetW: ['舍長好。', 'K 哥，熱水什麼時候修好？', '舍長辛苦了。'],
    crouch: ['你蹲在那邊幹嘛？', '腰閃到喔？', '我看得到你喔。', '躲誰？…喔，我沒看到你，我沒看到你。', '在找隱形眼鏡嗎？'], laugh: ['哈哈哈哈幹嘛啦！', '滑得好！十分！', '有人錄到嗎？', '地板贏了。', '你跟地板很熟喔？'],
    caught: ['被抓了被抓了！', '（舉手機）這個一定要拍。', '節哀。', '我就說那邊有人嘛。', '保重啊，兄弟。', '反省的椅子很硬，忍一下。'], fallen: ['欸欸，他倒了！', '同學？同學！你還好嗎？', '誰去叫一下保健室！', '別拍了啦，先扶他！'],
    warn: ['小心，{g}在{w}！', '欸，{g}在{w}，你走另一邊。', '快閃，我剛看到{g}在{w}。', '（小聲）{g}在{w}。你沒聽我說過。'], loan: ['你口袋是不是空的？拿去，二十塊，記得還。', '沒錢買飲料喔？我請你，下次換你。', '拿去啦，你看著販賣機都快哭了。'],
    remember: ['又是你！', '上次的帳還沒算！', '我記得你這雙拖鞋！', '來得正好！'], shyaway: ['（低頭快走）', '我、我先走了！', '拜託不要過來…'], good: ['你就是那個會幫忙的 217？', '阿姨昨天一直誇你，我耳朵都痛了。', '聽說你很乖欸，怎麼辦到的？'], bad: ['你是那個…217？（退一步）', '我什麼都沒有，真的。', '櫃台的公告好像在講你欸。'],
    dryerGone: ['吹風機又不見了！', '誰把吹風機拿走啦！', '頭髮濕的，吹風機沒了，這就是人生。'],
    dodge: ['喔喔喔！', '看路啦！', '騎那麼快趕投胎喔！', '欸欸欸！煞車！', '差點！差一點點！', '按個鈴很難嗎！'],
    den: ['誰准你進來的！', '這裡是總部。脫鞋！…不對，不准脫！', '217 的？膽子不小嘛。', '門口的腳踏墊寫「歡迎」是寫好看的！'], den2: ['給你三秒。三…二…', '還不走？兄弟們！', '好，是你自己要留下來的。'],
    intrude: ['欸…你走錯間了吧？', '喔！嚇我一跳！…你誰啊？', '進來不會敲門喔？', '外送嗎？…不是喔。', '217 在另外一間啦。'], intrude2: ['…你還要待多久？', '你是要借什麼嗎？', '沒事的話，門幫我帶上，謝謝。'], curfew: ['中隊長來了，快跑！', '手電筒！散開！', '（氣音）快回去快回去！'],
    revenge: ['還你！', '來而不往非禮也！', '吃我一顆！', '以水還水！'], haha: ['哈哈哈哈！', '中了中了！', '扯平！快跑！'],
    /* 秀琴阿姨 */
    auntHi: ['欸，217 的，吃飽沒？', '鞋子髒髒的不要踩進來喔。', '回來啦？', '走慢一點，地板剛拖。', '你今天臉色不錯喔。', '有你的信…喔，不是，是廣告。'], aunt: ['有什麼事慢慢講，阿姨在這裡。', '你昨天兩點多才睡喔？不用問我怎麼知道。', '吃飽沒？沒吃要講。講了我也沒有，但是要講。', '這棟樓幾塊磁磚、誰跟誰在冷戰，我都知道。'],
    /* 藍白拖幫 */
    gang: ['欸，217 的，看到大哥不會打招呼喔？', '這邊三樓，過路要小聲一點。', '你那雙什麼鞋？不是藍白的，不行。', '拖鞋哥在想事情，不要吵。', '新來的齁？腳很乾淨嘛。', '我們不是混混，我們是拖鞋愛好者。', '你剛剛踩到我的影子了。', '看什麼？沒看過這麼藍的拖鞋喔？'], boss: ['年輕人，拖鞋穿久了，腳就自由了。', '這層樓的風，是往我這邊吹的。', '你走路聲音太大。穿藍白的，就沒有聲音。', '想加入？先把襪子脫掉。', '我以前也是穿布鞋的。…那是一段黑暗的日子。'], gangHit: ['敢動我們的人！', '兄弟，脫鞋！', '三樓的，出來！', '你惹錯拖鞋了！']
  };
  /* two people: A, B, A, B … */
  const DUO = [
    ['期中考你讀到哪？', '讀到封面。', '那不錯，我還沒買課本。'], ['我的襪子又少一隻。', '洗衣機要收過路費啊。', '它都收左腳的。'], ['昨天晚上誰在打呼？', '你啊。', '不可能，我醒著聽到的。', '醒著打呼，更厲害。'], ['熱水還有嗎？', '你猜。', '…我用毛巾擦一擦好了。'], ['你有沒有聽過浴室第三間的故事？', '沒有，不要講。', '半夜會有水聲…', '那是水管！那是水管對不對！'],
    ['借我一百。', '你上禮拜才借一百。', '對啊，所以我們有交易紀錄了。'], ['欸，販賣機掉兩罐！', '真的假的？哪一台？', '不告訴你。…第二台。'], ['我決定從明天開始早起。', '你上禮拜也這樣講。', '那時候的明天，跟這個明天不一樣。'], ['你的鬧鐘響了四十分鐘。', '對，我設的。', '那你怎麼不起來？', '我是設給室友的。'], ['教官今天看我一眼。', '然後呢？', '我就自己去把頭髮剪了。'],
    ['晚餐吃什麼？', '隨便。', '吃麵？', '不要。', '你不是說隨便！'], ['分組報告，誰做簡報？', '我負責結尾。', '結尾是什麼？', '「謝謝大家」。'], ['三樓那群藍白拖又在吵。', '他們上次拖鞋丟到中庭。', '丟到誰？', '丟到教官。', '…難怪最近很安靜。'], ['我的腳踏車不見了！', '你停哪？', '車棚。', '你昨天是走路回來的。', '…喔。'], ['今天學餐有什麼？', '雞腿、排骨，還有昨天的雞腿。'],
    ['你有聞到嗎？', '有，誰在煮火鍋？', '不能煮吧？', '不能，所以我們要趕快去。'], ['我媽寄了一箱柚子。', '幾顆？', '十六顆。', '我們寢四個人。', '所以一人四顆，今天吃完。'], ['老師說出席率很重要。', '所以你有去？', '我有去想這件事。'], ['我瘦了兩公斤。', '真的？怎麼瘦的？', '我剪頭髮。'], ['欸你看，那朵雲好像雞排。', '你餓了吧。', '旁邊那朵像珍奶。', '走啦，去吃飯。'],
    ['聽說有人養貓。', '哪一寢？', '不知道，但是教官的褲子上有毛。'], ['網路好慢喔。', '因為你在下載整個網路。', '才三部電影而已。'], ['你打工找到了嗎？', '找到了，發傳單。', '一張多少？', '一張…紙。'], ['秀琴阿姨剛剛問我幾點回來。', '你怎麼說？', '我說十點，她說十點十七分。', '…她真的什麼都知道。'], ['今天輪到誰倒垃圾？', '昨天不是我。', '前天也不是我。', '那垃圾是自己長大的喔。'],
    ['你這件衣服好好看。', '這是你的。', '…難怪。'], ['明天體能測驗三千公尺。', '我請假。', '什麼假？', '腳說它要請假。'], ['有人說屋頂可以看到海。', '真的嗎？', '看到「海」報。', '…我為什麼要聽你講話。'], ['我寫了一首歌。', '唱來聽聽。', '還沒寫詞，也還沒寫曲。', '那你寫了什麼？', '歌名。'], ['幾點了？', '你手上不是有手機？', '對喔。…三點。', '你手機是壞的吧。'],
    ['冷氣卡剩多少？', '十二塊。', '那只能涼到八點。', '先把窗戶打開好了。'], ['你相信有外星人嗎？', '相信，就住我上鋪。'], ['欸，那台洗衣機好了。', '不是我的。', '也不是我的。', '…那已經放三天了。'], ['你欠我的五十塊咧？', '我用友情還你。', '友情我還有很多，我要五十塊。'], ['社團要不要一起參加？', '哪一個？', '有免費便當的那個。', '走。'],
    ['你知道宿舍最貴的是什麼嗎？', '冷氣？', '安靜。'], ['我覺得我快感冒了。', '多喝熱水。', '你跟我媽說的一樣。', '那我也幫你跟她要錢？'], ['下禮拜要換床位欸。', '我要下鋪。', '你有懼高症？', '我有懶高症。'], ['這題你會嗎？', '會。', '教我。', '我是說，我會放棄。'], ['你昨天是不是在夢裡唱歌？', '…有唱完嗎？', '有，還有安可。']
  ];
  /* a hot-headed one is among them */
  const QUARREL = [
    ['你是不是動我的衣服？', '沒有，它自己走出去的。', '衣服會走路？', '你的會，它很臭。'], ['誰把我的布丁吃掉了！', '上面有寫名字嗎？', '有！寫超大！', '…喔，我以為那是牌子。'], ['你昨天遊戲開喇叭開到三點！', '不可能，我兩點半就輸光了。', '那還有半小時是什麼聲音？', '我在哭。'], ['你的鞋子放在我的床上！', '那是你的床？', '不然咧！', '難怪我昨天睡得那麼好。'], ['說好的，地板一人掃一天！', '對啊，今天是你。', '昨天也是我！', '所以你已經很熟了。']
  ];
  /* gossip about what the player really did: key of C.mem */
  const RUMOR = {
    busted: ['聽說 217 那個被記點了。', '真的假的？做什麼？', '不知道，反正教官的聲音我在浴室都聽到。'], escaped: ['剛剛中隊長追人你有看到嗎？', '有，那個人跑超快。', '田徑隊的吧？', '不是，是 217。'], fight: ['今天有人在走廊打架欸。', '誰贏？', '地板贏。'], bike: ['有人把腳踏車騎上走廊。', '…有比較快嗎？', '被追的時候比較快。'], foam: ['走廊怎麼白白的？', '滅火器。', '哪裡失火？', '沒有失火，只有人火大。'], splash: ['你怎麼濕濕的？', '不要問。遇到 217 的。'], fire: ['剛剛警鈴是誰按的？', '查不到，但是教官在查。', '…不是你吧？', '當然不是！…大概不是。'], wasted: ['有人昏倒，被抬到交誼廳。', '沒事吧？', '醒來第一句話問販賣機在哪。'], kick: ['一樓那台販賣機又被踹了。', '它還好嗎？', '它還是不退錢。'], mission: ['217 那個新生好像很忙欸。', '忙什麼？', '幫每個人跑腿，除了他自己。'], roof: ['昨天屋頂好像有人。', '貓吧？', '貓不會開手電筒。'], gang: ['有人去三樓惹藍白拖幫。', '哇，拖鞋印很痛的。', '聽說他還手了。', '…誰啊，勇者喔？']
  };
  const AUNT = [['阿姨，我的包裹到了嗎？', '昨天就到了，你也昨天就該來。', '對不起阿姨。'], ['阿姨，我鑰匙又不見了。', '這個月第三次。', '第四次…', '阿姨是給你面子。'], ['阿姨，可以借衛生紙嗎？', '一包十塊，哭的話免費。'], ['阿姨，今天有我的信嗎？', '有，電信公司很想你。'], ['阿姨早！', '不早了，你同學都下課了。'], ['阿姨，燈壞了要跟誰講？', '跟我講，我跟師傅講，師傅跟燈講。'], ['阿姨，教官在嗎？', '你有做什麼嗎？', '沒有啊。', '那你在怕什麼。']];
  const GANG = [['哥，我的右腳不見了。', '先冷靜，是拖鞋還是腳？', '拖鞋。', '那沒事，先用左腳走。'], ['今天要幹嘛？', '守護三樓。', '昨天也是守護三樓。', '守護是每天的事。'], ['誰把我的拖鞋洗了？', '我洗的，哥。', '…味道不見了，就沒有靈魂了。'], ['哥，我們到底是什麼幫？', '藍白拖幫。', '那平常要做什麼？', '穿拖鞋。'], ['哥，下雨天拖鞋會滑。', '不是拖鞋滑，是你的心不夠穩。'], ['那個 217 的很囂張。', '多囂張？', '他穿布鞋上三樓。', '…讓他走，他還年輕。']];
  const CALL = [['喂？媽，我有吃飯。', '有，有蔬菜。…泡麵裡面有蔥。', '錢夠啦。…可以再多一點。', '好啦，掛囉，好，好，掰掰。'], ['喂？喔，組長喔。', '報告？有啊，我在做了。', '我現在就坐在電腦前面。…那個回音？那是電腦的風扇。', '好，明天給你。明天早上。…晚上。'], ['你好，我要訂便當，三個。', '男生宿舍，對，藍色那棟。', '可以送到三樓嗎？…不行喔。', '那放一樓，我下去拿。'], ['你在哪？我在樓梯間啊。', '哪個樓梯？有回音的那個。', '不是，你說的是另一個樓梯。', '好，你不要動，我過去。…你不要動喔！'], ['喂，你先不要生氣。', '我是真的睡著了，不是不接。', '對，睡十一個小時。…正常啊。', '下次我設三個鬧鐘，好不好？'], ['客服你好，我的網路不能用。', '重開機？重開過了，三次。', '…喔。線沒有插。', '沒事，謝謝你，祝你有美好的一天。'], ['爸，腳踏車被移走了。', '不是偷，是「移走」。', '在拖吊區，要兩百。', '…好，我用走的，健康。'], ['阿嬤，我在宿舍啦，宿舍！', '沒有，沒有變瘦！', '好，雞湯寄來，謝謝阿嬤。', '…不用寄整隻啦！']];
  C.TX = TX; C.DUO = DUO; C.count = () => { let n = 0; for (const k in TX) n += TX[k].length; for (const l of [DUO, QUARREL, AUNT, GANG, CALL]) for (const q of l) n += q.length; for (const k in RUMOR) n += RUMOR[k].length; return n; };
  const used = {}; C.line = function (k) { const l = TX[k]; if (!l) return ''; const u = used[k] || (used[k] = []); let i; for (let t = 0; t < 12; t++) { i = Math.floor(rnd() * l.length); if (u.indexOf(i) < 0) break; } u.push(i); if (u.length > l.length * .6) u.shift(); return l[i]; };

  /* ================================================================ 2. people */
  /* floor: name, character, hobby. The rooms are given out at the start: first the rooms with a real door */
  const PEOPLE = {
    1: ['阿福 friendly food', '黑輪 joker food', '小高 shy study', '阿谷 tidy study', '大頭 hot sport', '竹竿 sleepy game'],
    2: ['阿哲 friendly sport', '胖達 joker food', '眼鏡 shy game', '阿豪 hot game', '小馬 tidy music', '豆漿 sleepy night', '阿霖 friendly music', '布丁 joker night', '阿翔 hot sport', '小凡 shy music', '麵包 sleepy food'],
    3: ['阿德 friendly study', '蛋餅 joker food', '阿賢 shy night', '阿堯 hot sport', '阿星 tidy game', '阿樂 friendly game', '捲毛 joker music', '學霸 shy study', '肉圓 friendly food', '阿彬 hot music', '阿修 sleepy study', '阿尼 joker game', '阿川 sleepy sport']
  };
  const GANGS = [['拖鞋哥', 8316], ['小藍', 8401], ['小白', 8402], ['阿拖', 8403], ['夾腳', 8404]];
  /* what makes them easy to recognise ; the rest comes from the seed */
  const LOOK = { 胖達: { build: 'big' }, 肉圓: { build: 'big', height: 1.67 }, 麵包: { build: 'big' }, 竹竿: { build: 'thin', height: 1.86 }, 小高: { height: 1.63 }, 阿堯: { height: 1.8 }, 大頭: { build: 'big', height: 1.76 }, 小凡: { build: 'thin' } }, GFIT = [{ top: 'shirt:3', bottom: 'shorts:2', shoes: 'slipper' }, { top: 'tshirt:3', bottom: 'shorts:1', shoes: 'slipper' }, { top: 'tshirt:0', bottom: 'shorts:0', shoes: 'slipper' }, { top: 'tshirt:7', bottom: 'shorts:2', shoes: 'slipper' }, { top: 'tshirt:5', bottom: 'shorts:1', shoes: 'slipper' }];
  /* people of the story who normally belong to other modules (story_00_cast.js, guards.js); made here only when those are missing */
  const STORY = {
    '阿凱': { id: 'res_akai', seed: 1103, role: 'student', team: 'friend', no: 217 }, '大熊': { id: 'res_bear', seed: 2207, role: 'student', team: 'friend', no: 217 }, '小安': { id: 'res_an', seed: 3305, role: 'student', team: 'friend', glasses: true, no: 217 },
    '阿傑': { id: 'guard_c1', seed: 5101, role: 'captain', no: 113, guard: 1 }, '冠宇': { id: 'guard_c2', seed: 5202, role: 'captain', no: 211, guard: 1 }, '子軒': { id: 'guard_c3', seed: 5303, role: 'captain', no: 311, guard: 1 }, '老K': { id: 'guard_w', seed: 6112, role: 'warden', no: 112, guard: 1 }, '雷教官': { id: 'guard_o', seed: 7001, role: 'officer', no: 111, guard: 1 }
  };
  C.cast = STORY; const aunt = { name: '秀琴阿姨', seed: 4409, n: null, t: 6 };

  /* ================================================================ 3. places */
  const W = C.W = { by: {}, doors: new Map(), rails: [], calls: [], talks: [], exits: [], court: [], stalls: [], home: new Map(), meet: null, n: 0 };
  const nav = () => BY.nav, FY = f => [0, 0, PL.y2, PL.y3, PL.yR || 9.6][f] || 0, L_ = l => l || [], near = (p, d, dy) => { const b = B(); return Math.abs(b.y - p.y) < (dy || 1.4) && hyp(b.x - p.x, b.z - p.z) < d; };
  const playerAt = p => BY.player.state !== 'script' && near(p, .55, 1);
  const wx = () => { try { return BY.uses && BY.uses.weather ? BY.uses.weather() : BY.gfx.weather || 'overcast'; } catch (e) { return 'overcast'; } }, indoor = (x, y, z) => BY.law && BY.law.indoor ? BY.law.indoor(x, y, z) : Math.abs(x) < 12.1 && z > -7.5 && z < 32.2;
  /* where to stand to use a thing, and where to queue behind that: {p:[spot, 2nd, 3rd ...]} ; every point looks at the one before */
  const SP = new WeakMap();
  function places(u) {
    let s = SP.get(u); if (s !== undefined) return s; const N = nav(), ry = u.ry || 0; s = null; let bs = 9; const g = P.groundAt(u.x + Math.sin(ry) * .65, u.z + Math.cos(ry) * .65, u.y + .25, .05), y = g ? g.y : u.y - 1;
    for (const o of [0, .5, -.5, 1, -1, 1.57, -1.57, 2.2, -2.2, PI]) for (const d of [.62, .85, 1.1]) { const a = ry + o, x = u.x + Math.sin(a) * d, z = u.z + Math.cos(a) * d, q = N.nearest(x, y, z, { max: .35 }); if (!q || Math.abs(q.y - y) > .5) continue; const c = Math.abs(o) * 1.1 + Math.abs(d - .62) + hyp(q.x - x, q.z - z); if (c < bs && (!o || P.los(q.x, q.y + 1.3, q.z, u.x, Math.max(u.y, q.y + .9), u.z, null) || Math.abs(o) < .6)) { bs = c; s = { p: [{ x: q.x, y: q.y, z: q.z, yaw: yawTo(u.x - q.x, u.z - q.z) }] }; } }
    if (s) { let a = Math.atan2(s.p[0].x - u.x, s.p[0].z - u.z), c = s.p[0]; for (let k = 0; k < 4; k++) { let f = null; for (const o of [0, .8, -.8, 1.57, -1.57]) { const b = a + o, i = N.at(c.x + Math.sin(b) * .74, c.y, c.z + Math.cos(b) * .74); if (i < 0) continue; const q = N.pos(i); if (Math.abs(q.y - c.y) > .3 || N.doorOf && N.doorOf(i) || s.p.some(e => hyp(e.x - q.x, e.z - q.z) < .58) || !P.los(c.x, c.y + 1, c.z, q.x, q.y + 1, q.z, null)) continue; f = q; a = b; break; } if (!f) break; s.p.push(c = { x: f.x, y: f.y, z: f.z, yaw: yawTo(c.x - f.x, c.z - f.z) }); } }
    SP.set(u, s); return s;
  }
  C.places = places;
  /* a cubicle with a door that shuts: {D, in, out}. null = no door, nobody undresses there */
  const SL = new WeakMap(); function stall(u) {
    let s = SL.get(u); if (s !== undefined) return s; s = null; const N = nav(), ry = u.ry || 0, fx = Math.sin(ry), fz = Math.cos(ry);
    for (const D of BY.rt.doors.values()) {
      const e = D.e, dx = e.x + Math.cos(e.ry) * D.w / 2 - u.x, dz = e.z - Math.sin(e.ry) * D.w / 2 - u.z, f = dx * fx + dz * fz; if (f < .25 || f > 1.7 || Math.abs(dx * fz - dz * fx) > .42 || Math.abs(e.y - u.y) > 1.6) continue;
      const at = d => N.nearest(u.x + fx * d, e.y, u.z + fz * d, { max: .45 }), i = at(f - .45), o = at(f + .62); if (i && o && N.dist(o, i) < 6) { s = { D, in: { x: i.x, y: i.y, z: i.z, yaw: yawTo(fx, fz) }, out: { x: o.x, y: o.y, z: o.z, yaw: yawTo(-fx, -fz) } }; break; }
    } SL.set(u, s); if (s) W.stalls.push(s); return s;
  }
  C.stall = stall;
  /* a place where he is in nobody's way: not before a machine, not in a doorway, not on the stairs */
  const PRIV = /office|duty|store|roof|counter_in/, zone = (x, y, z) => { const q = BY.rt.zoneAt(x, y + .5, z); return q ? q.name : ''; };
  const BUSY = ['vending', 'water', 'washer', 'dryer', 'sink', 'hairdryer', 'counter'], quiet = (x, y, z) => { for (const t of BUSY) for (const u of L_(W.by[t])) if (Math.abs(u.y - 1 - y) < 1.4 && hyp(u.x - x, u.z - z) < 1.3) return false; for (const d of BY.rt.doors.values()) if (Math.abs(d.e.y - y) < 1 && hyp(d.x - x, d.z - z) < 1) return false; const q = zone(x, y, z); return !/stair|porch/.test(q) && !PRIV.test(q); };
  const spot = (n, x, y, z, r, clr) => { const N = nav(); for (let i = 0; i < 12; i++) { const q = N.random(x, y, z, r); if (q && N.clear(q.x, q.y, q.z) > (clr || .22) && quiet(q.x, q.y, q.z) && !M.crowded(q.x, q.y, q.z, n, .75)) return q; } return null; };
  /* the door of a room: out = in the corridor, in = inside (rooms with an opening door), D = the door */
  function doorOf(no) {
    let d = W.doors.get(no); if (d !== undefined) return d; d = null; const r = PL.rooms.find(q => q.no === no), N = nav(); if (r) {
      const s = r.side, y = FY(r.floor), dx = s ? s * PL.xCor : (r.x0 + r.x1) / 2, dz = s ? r.z0 + PL.doorOff : PL.zNorthCor, ix = s, iz = s ? 0 : -1, o = N.nearest(dx - ix * .72, y, dz - iz * .72, { max: 1 }); if (o) { d = { no, floor: r.floor, x: dx, z: dz, y: o.y, out: { x: o.x, y: o.y, z: o.z, yaw: yawTo(ix, iz) }, D: null, in: null }; const D = BY.rt.doors.get('door_' + no) || BY.rt.doorAt(dx, dz, y, .8), i = D && N.nearest(dx + ix * 1.1, y, dz + iz * 1.1, { max: .7 }), w = i && N.path(o, i, { keys: () => true, maxCost: 30 }); if (w && w.len < 8) { d.D = D; d.in = { x: i.x, y: i.y, z: i.z, yaw: yawTo(-ix, -iz) }; } }
    } W.doors.set(no, d); return d;
  }
  C.scan = function () {
    const N = nav(); if (!N || !N.ready) return; W.by = {}; W.doors.clear(); W.home.clear();
    for (const u of BY.rt.uses) { /* what is inside a room belongs to the people of that room ; offices are for the staff */ const r = PL.rooms.find(q => inRoom(q, u)); if (r) { if (u.type === 'sit') W.home.set(r.no, (W.home.get(r.no) || []).concat(u)); } else if (!PRIV.test(zone(u.x, u.y - .5, u.z)) && !PRIV.test(u.id || '')) (W.by[u.type] || (W.by[u.type] = [])).push(u); }
    /* the railings of the galleries, on both long sides and at the ends */
    W.rails = []; for (const f of [2, 3]) for (const s of [-1, 1]) for (let z = 1.4; z < 27.5; z += 1.15) {
      const q = N.nearest(s * 4.6, FY(f), z, { max: .4 }), h = q && Math.abs(q.y - FY(f)) < .3 && Math.abs(q.x) < 4.95 ? P.ray(q.x, q.y + .5, q.z, -s, 0, 0, .85) : null; if (!h || P.ray(q.x, q.y + 1.5, q.z, -s, 0, 0, 2.2)) continue;
      /* its height, for the elbows ; px = the side towards the corridor */ let a = .6, b = 1.5; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (P.ray(h.x + s * .2, q.y + m, q.z, -s, 0, 0, .4)) a = m; else b = m; } W.rails.push({ x: q.x, y: q.y, z: q.z, yaw: -s * PI / 2, id: 'rail' + W.rails.length, px: h.x, s, top: b });
    }
    for (const [k, m] of BY.rt.marksLike(/_window_/i)) { const q = N.nearest(m.x, m.y, m.z, { max: .8 }); if (q) W.rails.push({ x: q.x, y: q.y, z: q.z, yaw: BY.yawOf(m.ry || 0), id: k, win: true }); }
    /* pairs of places for a chat */
    W.talks = []; const tk = BY.rt.marksLike(/_talk/i).map(e => N.nearest(e[1].x, e[1].y, e[1].z, { max: .8 })).filter(Boolean); for (let i = 0; i < tk.length; i++) for (let j = i + 1; j < tk.length; j++) { const a = tk[i], c = tk[j], d = hyp(a.x - c.x, a.z - c.z); if (d > .55 && d < 1.7 && Math.abs(a.y - c.y) < .5) W.talks.push({ x: a.x, y: a.y, z: a.z, b: { x: c.x, y: c.y, z: c.z } }); }
    /* quiet corners in the staircases for phone calls */
    W.calls = []; for (const [, m] of BY.rt.marksLike(/landing|stair.*(land|mid|phone|call)|phone_(spot|call)/i)) { const q = N.nearest(m.x, m.y, m.z, { max: 1 }); if (q) W.calls.push({ x: q.x, y: q.y, z: q.z, yaw: m.ry === undefined ? 0 : BY.yawOf(m.ry) }); } for (const y of [1.6, 4.8]) for (const s of [-1, 1]) { const q = N.nearest(s * 1.15, y, 2.75, { max: .6 }); if (q && Math.abs(q.y - y) < .4) W.calls.push({ x: q.x, y: q.y, z: q.z, yaw: s < 0 ? PI * .75 : -PI * .75 }); }
    /* where one leaves the site: a mark of the outdoor builders, else the farthest reachable places of the yard */
    W.exits = []; const gate = N.nearest(-3.2, 0, 34.5, { max: 5 }); for (const [, m] of BY.rt.marksLike(/^(site|front)_.*(exit|gate|road|street|out)|^exit|^gate/i)) { const q = N.nearest(m.x, m.y, m.z, { max: 2 }); if (q && gate && hyp(q.x - gate.x, q.z - gate.z) > 9 && N.est(gate, q) < 1e6) W.exits.push(q); }
    if (gate && W.exits.length < 2) { const l = []; for (let i = 0; i < 60; i++) { const q = N.random(0, 0, 40, 34, false); if (!q || Math.abs(q.y) > .6 || indoor(q.x, q.y, q.z)) continue; l.push([hyp(q.x - gate.x, q.z - gate.z), q]); } l.sort((a, b) => b[0] - a[0]); for (const [d, q] of l) if (d > 12 && W.exits.length < 4 && !W.exits.some(e => hyp(e.x - q.x, e.z - q.z) < 6)) W.exits.push(q); }
    W.court = []; for (let i = 0; i < 40; i++) { const q = N.random(0, -.12, 12, 7); if (q && Math.abs(q.x) < 3.6 && q.y < .3 && q.z > 4 && q.z < 20.5 && !W.court.some(e => hyp(e.x - q.x, e.z - q.z) < .9)) W.court.push(q); }
    C.stats.places = Object.keys(W.by).map(k => k + ':' + W.by[k].length).join(' '); C.stats.rails = W.rails.length; W.n = BY.rt.uses.length;
  };
  /* take one of the places: not too far, few people, rather where the player can see some life */
  function choose(l, n, o) { let b = null, bs = 1e9; const pl = B(); for (const u of L_(l)) { if (u.enabled === false || u.gone || u._who || (u._q ? u._q.length : 0) > (o.q || 0) || (o.ok && !o.ok(u))) continue; const d = n.gone ? 0 : hyp(u.x - n.x, u.z - n.z) + Math.abs(u.y - n.y) * 5, v = hyp(u.x - pl.x, u.z - pl.z) + Math.abs(u.y - pl.y) * 5, s = d * .7 + clamp(v, 5, 34) * (o.far ? 0 : .9) + (u._q ? u._q.length : 0) * 8 + rnd() * 18; if (s < bs && !(o.max && d > o.max)) { bs = s; b = u; } } return b; }

  /* ================================================================ 4. brains */
  const STOP = { stop: 1 }, snd = (n, at, o) => { if (BY.audio && near(at, 22, 5)) return BY.audio.play(n, Object.assign({ x: at.x, y: at.y + (at.type ? 0 : 1), z: at.z }, o)); return null; };
  const seen = p => M.spotVisible(p.x, p.y, p.z);
  /* An activity is an async function that uses the helpers of its brain: go, wait, sit, lean, queue … Every helper throws STOP when the activity was cancelled meanwhile (token tok), so nothing
     runs on after an interruption; what has to be undone (reserved places, sounds, bolted doors) is in the list rel. */
  class Brain {
    constructor(r) { this.r = r; this.n = r.n; this.tok = 0; this.w = null; this.act = null; this.rel = []; this.left = 2; this.warp = false; this.last = ''; this.sh = null; }
    /* four times a second, while nobody else is in charge */
    think(dt) {
      const n = this.n, w = this.w; if (n.foe || n.fleeing || n.down || n._tell) return;
      if (this.sh) { if ((this.sh.t -= dt) > 0) return; const f = this.sh.f; this.sh = null; f(); return; }
      if (w && (w.t -= dt) <= 0 && !(n.conv && w.x++ < 50)) { this.w = null; w.ok(true); return; }
      if (!this.act && !(n.holdT > 0) && !(n.blind > G.t)) this.next();
    }
    leave() { this.stop(); } resume() { this.left = Math.max(this.left, 1); }
    stop() { this.tok++; const w = this.w; this.w = null; this.clean(); this.act = null; this.warp = false; if (w) w.ok(false); const n = this.n; if (n.carried) n.carry(null); n.idleAnim = null; n.texting = false; }
    clean() { for (const f of this.rel.splice(0)) { try { f(); } catch (e) { G.report('crowd clean', e); } } }
    /* starts at once, so that a place is taken before the next one chooses */
    run(name, f, ...a) {
      this.tok++; const w = this.w; this.w = null; this.clean(); if (w) w.ok(false); const tok = this.tok; this.act = name; this.t0 = M.t;
      f.call(ACTS, this, ...a).catch(e => { if (e !== STOP) G.report('crowd ' + name, e); }).then(() => { if (this.tok === tok) { this.clean(); this.act = null; this.last = name; this.warp = false; } });
    }
    /* something happened: drop everything, do f a moment later */
    shock(t, f) { this.stop(); this.n._stop(); this.sh = { t, f }; this.n.extT = 0; }
    chk(t) { if (t !== this.tok || this.n.removed) throw STOP; }
    /* warp: placed directly at the goal (after a jump of the clock), but never in front of the player's eyes */
    jump(p) { if (!this.warp) return false; this.warp = false; if (near(p, 3) || seen(p)) { this.tok++; this.clean(); this.act = null; this.r.in = true; this.r.rest = M.t + R2(2, 12); throw STOP; } return true; }

    /* on longer ways many look at their telephones, and get slower */
    async go(p, o) {
      const t = this.tok, n = this.n, r = this.r; if (this.jump(p)) { n.tp(p); n.hide(false); return true; } n.texting = !(o && o.run) && !n.carried && r.char !== 'gang' && !C.roll && !C.alarm && hyp(p.x - n.x, p.z - n.z) + Math.abs(p.y - n.y) * 3 > 5 && rnd() < ({ tidy: .06, hot: .2, sleepy: .4, shy: .42 }[r.char] || .27);
      const ok = await n._go(p, Object.assign({ timeout: 110, v: n.texting ? n.vWalk * .82 : 0 }, o)); n.texting = false; this.chk(t); return ok;
    }
    async wait(s) { const t = this.tok, ok = await new Promise(f => { this.w = { t: s, ok: f, x: 0 }; }); this.chk(t); if (!ok) throw STOP; }
    async sit(u, anim) { const t = this.tok, n = this.n; this.take(u); this.rel.push(() => { if (n._seat) n._up(); }); if (this.jump(u)) { await n._sit(u, { now: true, anim }); n.hide(false); return true; } const ok = await n._sit(u, { anim, timeout: 90, free: () => !playerAt(u) }); this.chk(t); return ok; }
    /* forearms on the railing and look down, or the back against it ; at a window just stand */
    async lean(u) {
      const t = this.tok, n = this.n, back = !u.win && !n.carried && rnd() < .36, e = u.px !== undefined; this.take(u); this.rel.push(() => { n.leaning = null; }); if (this.jump(u)) { n.tp(u); n.hide(false); }
      const ok = await n._lean({ x: e ? u.px + u.s * (back ? .17 : .255) : u.x, y: u.y, z: u.z, ry: BY.ryOf(back ? u.yaw + PI : u.yaw) }, { timeout: 90, anim: u.win ? pick(['idle', 'idle2']) : back ? 'lean' : 'rail', top: u.top, snap: e }); this.chk(t); return ok;
    }
    /* this place is mine until clean() */
    take(u) { const n = this.n; u._who = n; this.rel.push(() => { if (u._who === n) u._who = null; }); }
    use(u) { const n = this.n; BY.emit('npc_use', n, u, 'start'); this.rel.push(() => BY.emit('npc_use', n, u, 'end')); }
    loop(name, at, o) { const h = near(at, 20, 4) ? snd(name, at, Object.assign({ loop: true, vol: .7 }, o)) : null; if (h) this.rel.push(() => h.stop(.15)); return h; }
    hold(item) { this.n.carry(item); }
    bark(k, ch) { if (rnd() < (ch === undefined ? .5 : ch)) bark(this.n, k); }
    /* stand in line at a thing until it is one's turn. false = too long, too many people */
    async queue(u) {
      const n = this.n, S = places(u), q = u._q || (u._q = []); if (!S || q.length >= S.p.length) return false; q.push(n); this.rel.push(() => { const i = q.indexOf(n); if (i >= 0) q.splice(i, 1); }); let at = -1, said = false, bad = 0; const t0 = M.t;
      for (; ;) {
        const me = playerAt(S.p[0]) || playerUses(u) ? 1 : 0, k = Math.min(S.p.length - 1, q.indexOf(n) + me);
        if (k !== at) { const ok = await this.go(S.p[k], { r: k ? .24 : .14 }); if (!ok) { if (++bad > 2) return false; await this.wait(1.2); continue; } at = k; n._face({ x: u.x, y: u.y, z: u.z }); continue; }
        if (!k && !me) return true; await this.wait(.5); const t = M.t - t0; if (t > 50) return false; if (k && !n.act && !n.conv && !n.carried && rnd() < .1) hand(n, 'phone', R2(4, 11), { loop: true });
        if (!said && t > (me ? 7 : 12)) { said = true; if (me && near(n, 4)) { bark(n, 'queueP', { direct: true }); n.glance(BY.player, 3); } else this.bark('queue', .6); }
      }
    }
    /* clear of the thing just used, so that the next one can come */
    async aside(r) { const n = this.n, q = spot(n, n.x, n.y, n.z, r || 3) || spot(n, n.x, n.y, n.z, 9); this.clean(); if (q) await this.go(q, { r: .4 }); }
    next() {
      const r = this.r, n = this.n, h = G.hour; if (C.alarm) return this.run('fire', ACTS.fire); if (r.wash && r.wash.t < M.t && !n.gone) return this.run('unload', ACTS.unload); if (C.roll && r.char !== 'gang') return this.run('roll', ACTS.roll);
      if (n.gone) return; if (this.left <= 0 || C.over > 0 || (late(h) && !r.owl)) { if (C.over > 0) C.over--; return this.run('home', ACTS.home, late(h)); } this.left--; const k = pickAct(r.char === 'gang' ? GACT : ACT, h, r); if (k) this.run(k[0], ACTS[k[0]], k[1]); else this.run('stroll', ACTS.stroll);
    }
  }
  /* what he wears at this hour: gymnastics at six and sport in the afternoon, pyjamas in the evening */
  const dress = (r, o) => { if (r.char === 'gang' || !BY.humans || !BY.humans.outfits) return; const h = G.hour, q = r.seed % 97; r.n.wear(o || ((h > 21 || h < 5.8 || r.char === 'sleepy' && (h > 20 || h < 8)) && q < 62 ? 'pajamas' : h < 6.6 && q < 80 || h > 15.8 && h < 18.4 && r.hobby === 'sport' ? 'pe' : null)); };
  const late = h => h >= 23 || h < 5.9, playerUses = u => { const a = BY.uses && BY.uses.act; return !!(a && a.it === u) || BY.player.state === 'script' && near(u, 1.5, 2); };
  /* one of the activities of a table, by weight, and the place for it. o.unseen: only things whose place the player does not see now (warp) */
  function pickAct(T, h, r, unseen) {
    const l = []; let sum = 0; for (const k in T) { if (unseen && /leave|stroll|chat/.test(k)) continue; const a = T[k], w = a.if && !a.if(r) ? 0 : a.w(h) * (a.c && a.c[r.char] !== undefined ? a.c[r.char] : 1) * (k === r.brain.last ? .2 : 1); if (w > 0) { l.push([k, w]); sum += w; } }
    for (let t = 0; t < 7 && l.length; t++) { let x = rnd() * sum, i = 0; while (i < l.length - 1 && (x -= l[i][1]) > 0) i++; const [k, w] = l.splice(i, 1)[0]; sum -= w; const a = T[k]; if (!a.l) return [k]; const u = choose(a.l(), r.n, unseen ? Object.assign({}, a, { q: 1, ok: q => (!a.ok || a.ok(q)) && !seen(q) }) : a); if (u) return [k, u]; } return null;
  }
  C.order = (n, k, u) => { const r = n.resident; if (!r || !ACTS[k]) return false; if (n.gone && !comeOut(r)) return false; n.extT = 0; const a = ACT[k] || {}; r.brain.run(k, ACTS[k], u || (a.l ? choose(a.l(), n, a) : undefined)); return true; };

  /* ================================================================ 5. activities */
  /* 'hour:value hour:value …' -> value that is valid at an hour */
  const tab = s => { const l = s.split(' ').map(q => q.split(':').map(Number)); return h => { let v = l[l.length - 1][1]; for (const e of l) { if (h >= e[0]) v = e[1]; else break; } return v; }; };
  const TARGET = tab('0:3 1:2 5:3 5.9:15 6.45:9 6.8:21 8.4:13 9.5:10 11.4:19 13.2:12 14:10 16:15 17:23 19:24 21:27 22.5:25 22.9:14 23:3');
  C.target = () => Math.round(TARGET(G.hour) * clamp(M.density, 0, 1.4) * (C.max === undefined ? 1 : C.max));
  const by = t => () => W.by[t], calm = () => wx() !== 'rain';
  /* only machines that are free: the laundry module knows them */
  const machOk = u => { const L = BY.laundry; try { return !(L && L.free) || L.free(u.type).indexOf(u) >= 0; } catch (e) { return true; } };
  function seatOk(u) { return !playerAt(u) && u.y < 11.4 && !/toilet|bed|van|bike|desk/.test(u.id || '') && u !== aunt.seat; }
  /* w how attractive at this hour ; c factor for a character ; l list of places ; q how many may queue ; ok(place) ; if(resident) */
  const ACT = {
    vend: { w: tab('6:1 7:2.4 9:1.2 11.5:3.4 13.5:1.5 17:3 19:3.2 22.5:1 23:.6'), l: by('vending'), q: 3, c: { shy: .8 } },
    water: { w: tab('6:1.4 9:1 12:1.4 17:1.6 21:2 23:.8'), l: by('water'), q: 2 },
    sink: { w: tab('6:4 8.5:.6 17:1 20:1.6 21.5:4 23:.4'), l: by('sink'), q: 1, c: { tidy: 1.6 } },
    toilet: { w: tab('0:1'), l: by('toilet'), q: 0, ok: u => !!stall(u) },
    shower: { w: tab('6:.7 8:.1 16:1.4 19:2.4 21:5 22.5:.6 23:0'), l: by('shower'), q: 0, ok: u => !!stall(u) && !playerAt(u), if: r => !(M.t - r.clean < 900) },
    dry: { w: tab('6:.2 17:.5 20:.9 21:1.4 22.7:.4 23:0'), l: by('hairdryer'), q: 1 },
    laundry: { w: () => 0, l: by('washer'), q: 1, ok: machOk },
    lounge: { w: tab('6:.4 8:1.2 11:2.2 14:1.6 17:2.4 19:4 22:2 22.6:.4 23:0'), l: by('sit'), ok: seatOk, c: { sleepy: 1.7, shy: .8 } },
    rail: { w: tab('6:.8 8:.9 12:1.2 16:2.2 19:2.4 21:2.2 22.6:.3 23:0'), l: () => W.rails, c: { friendly: 1.3 } },
    chat: { w: tab('7:1.2 9:1 12:2.4 14:1.4 17:3 19:3.2 22:1.6 22.7:0 23:0'), c: { friendly: 1.5, joker: 1.5, shy: .35 } },
    board: { w: tab('7:.7 23:0'), l: () => L_(W.by.board).concat(L_(W.by.read)), q: 1 },
    counter: { w: tab('8:1.2 12:1.4 17:1.4 20:.5 22:0'), l: by('counter'), q: 2 },
    sweep: { w: tab('7:.5 10:.3 16:.6 20:.2 22:0'), c: { tidy: 9, sleepy: 0, hot: .5 } },
    call: { w: tab('9:.6 18:1.5 21:1.7 22.7:.2 23:.3'), l: () => W.calls },
    drill: { w: tab('0:0 5.95:30 6.4:0'), l: () => W.court, if: calm },
    court: { w: tab('6:.5 8:.3 16:1.4 18:1 21:.3 22:0'), l: () => W.court, c: { sleepy: .4 }, if: calm },
    leave: { w: tab('6:0 7:7 8.6:1.2 9.6:.3 12.8:4 14:.4 17:.5 18:.8 19:0'), if: () => W.exits.length > 0 },
    stroll: { w: tab('6:.6 22.7:.2') }
  };
  const GACT = { gang: { w: tab('9:7 22.7:0 23:0') }, vend: { w: tab('10:1 22:0'), l: by('vending'), q: 1 }, rail: { w: tab('9:2 22.7:0'), l: () => W.rails, ok: u => u.y > 5 && u.y < 9 } };
  const DRINKS = () => { const l = BY.items && BY.items.all ? BY.items.all('drink').filter(d => !/^e_|water$/.test(d.id || d)) : null, d = l && l.length ? pick(l) : 'can'; return d.id || d; };
  /* lid of a washer, door of a dryer: moves when the level has it as a moving part */
  const lid = (u, on) => { const w = u.type === 'washer', U = BY.uses; snd(w ? on ? 'washer_lid_open' : 'washer_lid_close' : on ? 'dryer_open' : 'dryer_close', u); if (U && U.movePart) try { U.movePart(u, w ? 'lid' : 'door', w ? { rx: on ? -82 : 0 } : { ry: on ? -115 : 0 }, .45); } catch (e) { G.report('crowd lid', e); } };
  const hand = (n, a, s, o) => { if (!n._seat) n._play(M.hasAnim(a) ? a : { film: 'phone', laugh: 'idle2', cheer: 'wave', stretch: 'idle2', drill: 'dance' }[a] || a, Object.assign({ dur: s }, o)); };      // gestures only while standing

  const ACTS = {
    /* ---- machines ---- */
    async vend(b, u) {
      const n = b.n; if (!await b.queue(u)) return b.aside(5); b.use(u);
      await b.wait(R2(.8, 2.6)); b.bark('vend', .45); hand(n, 'point', 1.2); snd('coin_insert', u); await b.wait(1); snd('vend_button', u); await b.wait(.4); snd('vend_motor', u); await b.wait(1.5);
      if (rnd() < .14) {                                                       /* it keeps the money, like the real one */
        bark(n, 'stuck', { mood: 'angry' }); await b.wait(1.4);
        if (b.r.char === 'hot' || rnd() < .4) { hand(n, 'push', .8); await b.wait(.25); snd('vend_kick', u); if (BY.law && BY.law.noise) BY.law.noise({ x: u.x, y: u.y, z: u.z, r: 12, kind: 'kick', by: n }); await b.wait(.9); }
        if (rnd() < .35) return b.aside(4);
      }
      snd('vend_can', u); await b.wait(.5); snd('vend_flap', u, { vol: .7 }); hand(n, 'point', .7); await b.wait(.5); b.hold(DRINKS()); await ACTS.drink(b);
    },
    /* a can in the hand: sit down with it, lean on the railing or just stand ; then to the bin */
    async drink(b) {
      const n = b.n, s = rnd() < .4 ? choose(W.by.sit, n, { ok: seatOk, max: 14, far: true }) : null, l = !s && rnd() < .5 ? choose(W.rails, n, { max: 12, far: true }) : null; b.clean();
      if (s) { if (!await b.sit(s, 'sit')) return; } else if (l) { if (!await b.lean(l)) return; } else await b.aside(5);
      snd('can_open', n, { vol: .6 }); for (let i = 0; i < 3; i++) { await b.wait(R2(1.5, 5)); n.gesture('drink'); await b.wait(.9); snd('gulp', n, { vol: .4 }); await b.wait(1.5); if (!i) b.bark('drink', .35); }
      const t = choose(W.by.trash, n, { max: 22, far: true, q: 2 }), p = t && places(t); if (n._seat) n._up(); b.clean(); await b.wait(.6);
      if (p && await b.go(p.p[0], { r: .35 })) { n._face(t); hand(n, 'point', .7); await b.wait(.35); snd('bottle_drop', t, { vol: .5 }); b.hold(null); await b.wait(.5); }
    },
    async water(b, u) {
      const n = b.n; b.hold('cup'); if (!await b.queue(u)) return b.aside(4); b.use(u); await b.wait(.6); hand(n, 'wash', 3.4, { loop: true }); snd('pour_cup', u); await b.wait(3.4); b.bark('water2', .3); await b.wait(.5);
      if (rnd() < .6) await b.aside(4); else b.clean(); await b.wait(.4); for (let i = 0; i < 2; i++) { n.gesture('drink'); await b.wait(.9); snd('gulp', n, { vol: .4 }); await b.wait(R2(1.6, 3)); }
    },
    async sink(b, u) {
      const n = b.n, teeth = G.hour < 9 || G.hour > 21; if (!await b.queue(u)) return; b.use(u); b.loop('tap_run', u, { vol: .4 }); if (teeth) b.loop('brush_teeth', n, { vol: .5 });
      const t = R2(6, 13); hand(n, 'wash', t, { loop: true }); await b.wait(t * .5); b.bark('sink', .35); await b.wait(t * .5); await b.aside(3);
    },
    async toilet(b, u) { return ACTS.cubicle(b, u, R2(9, 25)); },
    async shower(b, u) { b.r.clean = M.t; return ACTS.cubicle(b, u, R2(25, 55), true); },
    /* in, door shut and bolted ; from then on he is only heard (and steams) ; out again. S.D.inside tells who is in there */
    async cubicle(b, u, sec, wash) {
      const n = b.n, S = stall(u), D = S && S.D; if (!S) return; u._who = n; const free = () => { if (D.inside === n) { D.inside = null; D.locked = !!D.e.locked; } }; b.rel.push(() => { if (u._who === n) u._who = null; free(); });
      const full = () => near(S.in, .8, 1.3) || D.isOpen && near(S.out, .7, 1.3); if (b.warp) { b.warp = false; if (full() || seen(S.in)) return; n.tp(S.in); n.hide(false); } else {
        if (!await b.go(S.out, { r: .25 })) return; n._face(u); for (let i = 0; full(); i++) { if (i > 7) return b.aside(6); if (i === 2) bark(n, 'occupied', { direct: true }); await b.wait(1); } if (!await b.go(S.in, { r: .16 })) return;
      }
      n._face(S.out); for (let i = 0; i < 9 && D.k > .02; i++) { if (D.isOpen) D.set(false, { by: n }); await b.wait(.3); } if (D.k > .05) return b.aside(5);
      D.inside = n; D.locked = true; b.use(u); await b.wait(.4); snd('lock_close', u, { vol: .5 }); await b.wait(.8); const h = wash ? b.loop('shower_run', u, { vol: .5 }) : null;
      const st = wash && BY.gfx.particles && BY.gfx.particles.stream && near(u, 14, 3) ? BY.gfx.particles.stream('smoke') : null, off = () => { if (st) st.stop(); }; if (st) { st.set([u.x, u.y + 1.1, u.z], [0, .35, 0], 5); b.rel.push(off); }
      hand(n, 'wash', sec, { loop: true }); await b.wait(sec * .5); if (wash && near(u, 9)) M.speak(n, C.line('shower'), 2.6, { quiet: true, wall: true }); await b.wait(sec * .5); if (h) h.stop(.2); off(); snd(wash ? 'shower_off' : 'flush', u, { vol: .7 }); await b.wait(wash ? 2.5 : 1.2); snd('lock_open', u, { vol: .5 }); free();
      if (wash) { n.wet = .35; dress(b.r, G.hour > 17 && b.r.seed % 97 < 75 ? 'pajamas' : null); } for (let i = 0; i < 7; i++) { if (await b.go(S.out, { r: .3, timeout: 9 })) break; bark(n, 'letOut', { direct: true, chance: .7 }); await b.wait(2.5); }
      b.clean(); const d = wash && rnd() < .65 ? choose(W.by.hairdryer, n, { q: 1, max: 40 }) : null; if (d) return ACTS.dry(b, d); await b.aside(4); if (wash && L_(W.by.hairdryer).some(q => q.gone)) b.bark('dryerGone', .6);
    },
    async dry(b, u) {
      const n = b.n, t = R2(8, 16); if (!await b.queue(u)) return b.aside(3); b.use(u); b.hold('hairdryer'); snd('hairdryer_on', u); b.loop('hairdryer', n, { vol: .5 }); hand(n, 'phone', t, { loop: true }); await b.wait(t * .5); b.bark('hair', .3); await b.wait(t * .5); snd('hairdryer_off', u); n.wet = 0; b.hold(null); await b.aside(3);
    },
    /* with the basket from the room to a washer ; the laundry is fetched when the machine is done (brain.next -> unload) */
    async laundry(b, u) {
      const n = b.n, L = BY.laundry; b.hold('basket'); if (!u || !await b.queue(u)) return ACTS.home(b);
      for (let i = 0; !machOk(u); i++) { if (!i) b.bark('waitWash', .8); if (i > 4) { b.clean(); const v = choose(W.by.washer, n, { q: 0, ok: machOk }); return v ? ACTS.laundry(b, v) : ACTS.home(b); } await b.wait(4); }
      b.use(u); lid(u, true); n.carry(null); hand(n, 'wash', 3.4, { loop: true }); await b.wait(1.2); snd('cloth', u); await b.wait(1.6); b.bark('wash', .5); await b.wait(.9); lid(u, false); await b.wait(.6); hand(n, 'point', .8); snd('coin_insert', u); await b.wait(.8);
      if (L && L.load) { try { L.load(u, 'npc', 30); } catch (e) { G.report('laundry.load', e); } } else snd('washer_start', u); b.r.wash = { u, t: M.t + 62 + R2(2, 30) }; b.left = Math.max(b.left, 3); await b.aside(4);
    },
    async unload(b) {
      const n = b.n, u = b.r.wash.u, L = BY.laundry, s = L && L.state ? L.state(u) : null; b.r.wash = null; if (!await b.queue(u)) return ACTS.home(b);
      for (let i = 0; s && s.who === 'npc' && s.st === 'run' && i < 12; i++) await b.wait(2); const mine = !s || s.who === 'npc' && s.st === 'done', pile = s && s.pile === 'npc';
      if (mine) { b.use(u); lid(u, true); hand(n, 'wash', 3, { loop: true }); await b.wait(1); snd('cloth', u); b.bark('washed', .5); await b.wait(2); lid(u, false); if (s) { s.st = 'idle'; s.who = null; BY.emit('laundry', { id: u.id, type: u.type, state: 'taken', who: 'npc' }); } }
      else { bark(n, 'mineGone', { mood: b.r.char === 'hot' ? 'angry' : null }); await b.wait(1.4); if (pile) { s.pile = null; snd('cloth', u); } }
      b.hold('basket'); b.clean(); await b.wait(.4); const line = calm() && G.hour > 6 && G.hour < 22.6 ? choose(W.by.clothesline, n, { q: 0, far: true }) : null; if (line) await ACTS.hang(b, line);
      else { const d = choose(W.by.dryer, n, { q: 1, far: true, ok: machOk }); if (d && await b.queue(d) && machOk(d)) { b.use(d); lid(d, true); n.carry(null); hand(n, 'wash', 3, { loop: true }); await b.wait(1.5); b.bark('dryer', .4); await b.wait(1.5); lid(d, false); await b.wait(.4); snd('coin_insert', d); await b.wait(.5); if (L && L.load) L.load(d, 'npc', 45); else snd('dryer_start', d); } }
      b.clean(); b.hold(null); await b.wait(.3); if (rnd() < .6) return ACTS.home(b);
    },
    async hang(b, u) {
      const n = b.n, S = places(u); if (!S) return; b.take(u); if (!await b.go(S.p[0], { r: .3 })) return; n.carry(null); n._face(u); b.bark('hang', .5);
      for (let i = 0; i < 3; i++) { hand(n, 'hang_clothes', 3.4); await b.wait(1.4); snd('cloth_shake', n, { vol: .6 }); await b.wait(1.2); snd('clothes_pin', n, { vol: .5 }); await b.wait(.9); } b.r.hung = u;
    },
    async board(b, u) { const n = b.n; if (!await b.queue(u)) return; await b.wait(R2(2, 6)); b.bark('board', .5); if (rnd() < .4) hand(n, 'point', 1.4); await b.wait(R2(2, 6)); await b.aside(3); },
    async counter(b, u) { const n = b.n, a = aunt.n; if (!await b.queue(u)) return; if (a && !a.claimed && !a.conv && hyp(a.x - n.x, a.z - n.z) < 3.4) { C.conv(n, a, pick(AUNT)); await b.wait(2); while (n.conv) await b.wait(1); } else await b.wait(R2(3, 7)); await b.aside(3); },

    /* ---- just being there ---- */
    async lounge(b, u) {
      const n = b.n, r = b.r, nap = r.char === 'sleepy' && rnd() < .55, ph = !nap && rnd() < .6, tv = L_(W.by.tv).some(q => Math.abs(q.y - u.y) < 2.4 && hyp(q.x - u.x, q.z - u.z) < 9); if (!await b.sit(u, ph ? 'sit_phone' : 'sit')) return;
      if (nap) { n.doze = true; b.rel.push(() => { n.doze = false; }); for (let i = 3 + Math.floor(rnd() * 5); i > 0; i--) { await b.wait(R2(4, 8)); if (near(n, 10) && !n.conv && !(n.talkT > 0)) { n._say(C.line('zzz'), { quiet: true, sec: 2.6, mute: true }); if (BY.audio) BY.audio.voice('snore', { at: n, vol: .5 }); } } }
      else { const t = R2(18, 60); await b.wait(t * .5); b.bark(tv && rnd() < .6 ? 'tv' : ph ? 'phone' : 'seat', .3); await b.wait(t * .5); } if (n._seat) n._up(); await b.wait(.7); if (nap) await ACTS.stretch(b);
    },
    async rail(b, u) { if (!await b.lean(u)) return; const n = b.n, t = R2(12, 34); await b.wait(t * .5); b.bark(u.win ? 'window' : n.leaning && n.leaning.a === 'lean' ? 'seat' : 'rail', .35); await b.wait(t * .5); },
    async court(b, u) { const n = b.n; b.take(u); if (!await b.go(u, { r: .4 })) return; n._face({ x: 0, y: 0, z: u.z > 12 ? 5 : 20 }); hand(n, pick(['idle2', 'phone', 'wave', 'idle2']), R2(6, 14), { loop: true }); await b.wait(R2(8, 16)); },
    /* six in the morning: everybody in rows, in time with the loudspeaker */
    async drill(b, u) {
      const n = b.n; b.take(u); if (!await b.go(u, { r: .3, run: near(n, 30) && rnd() < .4, timeout: 60 })) return; n._face(PI); await b.wait(1); while (G.hour > 5.9 && G.hour < 6.42) { if (b.r.char !== 'sleepy') hand(n, 'drill', 7, { loop: true }); else if (rnd() < .4) hand(n, 'stretch', 4.2); else hand(n, 'idle2', 6, { loop: true }); await b.wait(R2(4.4, 6)); b.bark('drill', .2); } b.left = Math.min(b.left, 1);
    },
    /* a big yawn before the day begins */
    async stretch(b) { const n = b.n; await b.wait(.3); hand(n, 'stretch', 4.2); if (near(n, 12) && BY.audio) BY.audio.voice('yawn', { at: n, seed: n.seed }); await b.wait(4.3); },
    async stroll(b) { const n = b.n, me = rnd() < .5 ? B() : n, q = spot(n, me.x, me.y, me.z, 14); if (q && (calm() || indoor(q.x, q.y, q.z)) && await b.go(q, { r: .5 })) await b.wait(R2(1, 5)); else await b.wait(2); },
    async sweep(b) {
      const n = b.n, me = rnd() < .5 ? B() : n, a = spot(n, me.x, me.y, me.z, 9, .3); b.hold('broom'); if (!a || !await b.go(a, { r: .4 })) return; const dir = rnd() < .5 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        const h = b.loop('broom_sweep', n, { vol: .45 }); hand(n, 'sweep', 4.5, { loop: true }); await b.wait(2); if (i === 1) b.bark('sweep', .5); await b.wait(2.4); if (h) h.stop(.1);
        const side = Math.abs(n.x) > 4.2, q = nav().nearest(n.x + (side ? R2(-.2, .2) : R2(-1, 1)), n.y, n.z + (side ? 1.2 * dir : R2(-1, 1)), { max: .6 }); if (!q) break; await b.go(q, { r: .25 });
      } b.hold(null);
    },
    async call(b, u) {
      const n = b.n; b.take(u); if (!await b.go(u, { r: .2 })) return; snd('phone_dial', n, { vol: .3 }); hand(n, 'phone', 60, { loop: true }); await b.wait(1.4);
      for (const t of pick(CALL)) { if (near(n, 13, 3)) n._say(t, { quiet: true }); await b.wait(2.2 + t.length * .17); } snd('phone_tap', n, { vol: .5 }); if (n.act) n._endAct(true); await b.wait(.6);
    },
    /* the first one waits, the next one who wants company joins him. Pairs of marks (…_talk_a, …_talk_b) are used first */
    async chat(b) {
      const n = b.n, w = W.meet; if (w && w.b !== b && w.b.n.meet === w && !w.b.n.gone && M.t - w.t < 60 && Math.abs(w.p.y - n.y) < 4) {
        W.meet = null; w.full = true; const o = w.b.n, q = w.p.b || M.freeSpot(o.x + Math.sin(o.yaw) * .95, o.y, o.z - Math.cos(o.yaw) * .95, n, .7) || o; if (!await b.go({ x: q.x, y: q.y, z: q.z }, { r: .3 }) || o.gone || hyp(o.x - n.x, o.z - n.z) > 2.6) return;
        n._face(o); o._face(n); w.b.got = true; const first = rnd() < .5; C.conv(first ? n : o, first ? o : n, pickDuo(n, o)); await b.wait(1); while (n.conv) await b.wait(1); await b.wait(.5); return b.aside(5);
      }
      const pl = B(), t = rnd() < .6 ? choose(W.talks, n, { ok: q => !M.crowded(q.x, q.y, q.z, n, .9) && !M.crowded(q.b.x, q.b.y, q.b.z, n, .9) }) : null; let p = t; if (t) b.take(t);
      for (let i = 0; i < 3 && !p; i++) { const me = i < 2 ? pl : n, q = spot(n, me.x, me.y, me.z, 13, .3); if (q && (calm() || indoor(q.x, q.y, q.z)) && hyp(q.x - pl.x, q.z - pl.z) > 2.4 && nav().dist(n, q) < 60) p = q; } if (!p) return ACTS.stroll(b);
      if (!await b.go({ x: p.x, y: p.y, z: p.z }, { r: .3 })) return; if (p.b) n._face(p.b); const m = W.meet = n.meet = { b, p, t: M.t }; b.got = false; b.rel.push(() => { n.meet = null; if (W.meet === m) W.meet = null; });
      hand(n, 'phone', 4, { loop: true }); for (let i = 0; i < 26 && !b.got; i++) await b.wait(1); while (b.got && n.conv) await b.wait(1); await b.wait(.4); await b.aside(5);
    },
    /* somebody beats somebody else: stand there, shout, film */
    async watch(b, n, film, key) {
      const o = b.n; key = key || (film ? 'film' : 'fight'); if (hyp(o.x - n.x, o.z - n.z) < 2) { const q = M.freeSpot(o.x + (o.x - n.x) * .9, o.y, o.z + (o.z - n.z) * .9, o); if (q) await b.go(q, { r: .3, face: false }); }
      o._face(n); bark(o, key, { chance: .75, loud: !film }); if (film) { BY.emit('npc_film', o); hand(o, 'film', 6, { loop: true }); snd('phone_tap', o, { vol: .4 }); } else if (rnd() < .5) hand(o, 'point', 1.6);
      for (let i = 0; i < 6; i++) { o._face(n); o.glance(n, 1.5); await b.wait(1); if (i === 3) b.bark(key, .25); }
    },
    /* he who throws water gets water */
    async revenge(b) {
      const n = b.n, A = BY.combat; bark(n, 'revenge', { direct: true, force: true }); n._face(BY.player); await b.wait(.35); const p = A.npcAttack(n, 'player', 'balloon', { skill: .5, dmg: 4 }), t = b.tok; n.extT = 0; const r = await p; n.extT = 0; b.chk(t);
      if (r && r.hit) { bark(n, 'haha', { direct: true, force: true }); if (BY.audio) BY.audio.voice('laugh', { at: n, seed: n.seed }); hand(n, 'laugh', 1.3, { loop: true }); await b.wait(.8); } b.r.grudge = Math.max(0, b.r.grudge - .4); await b.wait(.5); n.flee(BY.player, 3.5); n.extT = 0;
    },

    /* ---- going out, going home ---- */
    /* to class: out of the door, over the plaza, away. He comes back at noon or in the evening */
    async leave(b) {
      const n = b.n, r = b.r, far = p => hyp(p.x - n.x, p.z - n.z) * .3 + rnd() * 30, e = W.exits.map(p => [far(p), p]).sort((p, q) => p[0] - q[0]).map(p => p[1]), hurry = G.hour > 7.7 && G.hour < 8.6; b.bark('late2', .3);
      for (const p of e) { if (!await b.go({ x: p.x, y: p.y, z: p.z }, { r: .8, run: hurry && near(n, 40) && rnd() < .6, timeout: 160 })) continue; for (let i = 0; i < 4 && seen(n); i++) await b.wait(1); if (seen(n) || near(n, 6)) continue; r.away = G.hour < 11 ? R2(11.4, 13) : R2(16.4, 18.6); if (r.away < G.hour + .7) r.away = (G.hour + 1.5) % 24; r.in = true; r.rest = M.t; n.hide(true); return; }
    },
    /* rooms with a real door: open, in, shut. All others: he vanishes at the door as soon as nobody sees it, until then he looks for his key */
    async home(b, hurry) {
      const n = b.n, r = b.r, d = doorOf(r.no), gone = () => { b.clean(); r.in = true; r.rest = M.t + R2(20, 95); n.carry(null); n.hide(true); }; if (!d || b.warp) { b.warp = false; return gone(); }
      for (let k = 0; k < 4; k++) {
        if (!await b.go(d.out, { r: .3, run: hurry && near(n, 30) && rnd() < .7 })) { await b.wait(1.5); if (k > 1 && !seen(n) && !near(n, 5)) return gone(); continue; } n._face({ x: d.x, y: d.y, z: d.z });
        if (d.D) {
          snd('keys', n, { vol: .5 }); await b.wait(.5); if (!await b.go(d.in, { r: .3 })) continue;
          for (let i = 0; i < 6 && d.D.isOpen; i++) { if (!M.all.some(o => o !== n && Math.abs(o.y - d.y) < 1 && hyp(o.x - d.x, o.z - d.z) < .8) && !near(d, .9)) d.D.set(false, { by: n }); await b.wait(.4); } await b.wait(.6); if (!seen(n)) return gone(); return ACTS.atHome(b, homeSpot(r.no, n));
        }
        for (let i = 0; i < 12; i++) { if (!seen(n) && !near(n, 2.6)) { snd('door_wood_close', d, { vol: .6 }); return gone(); } if (i === 0) { hand(n, 'wash', 1.4, { loop: true }); snd('keys', n, { vol: .6 }); } if (i === 2) b.bark('keys', .5); if (i === 3) hand(n, 'phone', 6, { loop: true }); await b.wait(1); }
        if (hurry) { const q = nav().random(n.x, n.y, n.z, 16, false); if (q) await b.go(q, { r: .6, run: true }); } else await b.aside(9);
      }
    },
    /* in his own room while the player is there too ; vanishes when nobody looks any more. The gang throws visitors out */
    async atHome(b, s) {
      const n = b.n, r = b.r, rm = room(r.no), g = r.char === 'gang'; let t = 0, v = 0; if (s && s.u && !n._seat) await b.sit(s.u, g ? 'sit' : 'sit_phone'); else if (s && s.q && hyp(s.q.x - n.x, s.q.z - n.z) > .5) await b.go(s.q, { r: .3 }); if (!n._seat) hand(n, pick(['phone', 'idle2', 'wash']), R2(5, 12), { loop: true });
      for (; ;) {
        await b.wait(1); const me = near(n, 6.5, 1.6), inn = inRoom(rm, B()); t = me || seen(n) ? 0 : t + 1; if (t > 3) { r.in = true; r.rest = M.t + R2(10, 60); n.hide(true); return; } if (!(me && (r.guest || inn))) continue; v++; n.glance(BY.player, 1.4); if (!n._seat && v < 4) n._face(BY.player);
        if (g) { if (v === 1 && s && s.first) bark(n, 'den', { direct: true, force: true, mood: 'angry' }); if (v === 7 && inn && s && s.first) bark(n, 'den2', { direct: true, force: true, mood: 'angry' }); if (v === 9 && inn) return gangUp(n); } else if (v === 1 || v === 24) bark(n, v > 1 ? 'intrude2' : 'intrude', { direct: true, force: true });
      }
    },
    async roll(b) {
      const n = b.n, d = doorOf(b.r.no); if (!d) return; const p = nav().nearest(d.out.x, d.out.y, d.out.z + (b.r.k & 1 ? .62 : -.62), { max: .6 }) || d.out; if (!await b.go({ x: p.x, y: p.y, z: p.z }, { r: .2, run: near(n, 40) && nav().dist(n, p) > 14 })) return;
      n._face({ x: d.x > 0 ? d.x - 3 : d.x < 0 ? d.x + 3 : 0, y: d.y, z: d.z + (Math.abs(d.x) < 1 ? 3 : 0) }); while (C.roll) await b.wait(1.5); await b.wait(R2(.3, 2.5)); return ACTS.home(b);
    },
    async fire(b) {
      const n = b.n, l = L_(W.court), p = l.length && rnd() < .75 ? pick(l) : nav().random(-3, 0, 37, 7) || pick(l.length ? l : [n]); b.bark('fire', .6); await b.go({ x: p.x, y: p.y, z: p.z }, { r: .6, run: true, timeout: 60 }); n._face({ x: 0, y: 0, z: 12 });
      for (let i = 0; C.alarm && i < 80; i++) { await b.wait(1); if (i % 9 === 4) b.bark('fire', .25); } await b.wait(R2(.5, 4)); b.bark('fireEnd', .4);
    },
    /* rain on the clothes line */
    async rescue(b) { const n = b.n, u = b.r.hung, S = u && places(u); b.r.hung = null; bark(n, 'rain', { loud: true }); if (S && await b.go(S.p[0], { r: .4, run: true })) { hand(n, 'hang_clothes', 2); snd('cloth_shake', n); await b.wait(2); } return ACTS.home(b, true); },
    /* 藍白拖幫: five people who guard the third floor */
    async gang(b) {
      const n = b.n, d = doorOf(b.r.no) || { out: { x: 5.3, y: PL.y3, z: 20 } }, c = d.out, i = b.r.k, s = Math.sign(c.x) || 1;
      if (!i) { const u = choose(W.rails, n, { ok: q => q.y > 5 && q.y < 9 && q.x * s > 0 && Math.abs(q.z - c.z) < 3, far: true }); if (u) { if (!await b.lean(u)) return; await b.wait(R2(20, 45)); return; } }
      const q = M.freeSpot(c.x - s * .1 + (i & 1 ? .3 : -.35) * s, c.y, c.z + (i - 2) * .95, n, .6); if (!q || !await b.go(q, { r: .25 })) return b.wait(2); n._face({ x: c.x - s * .5, y: c.y, z: c.z }); n.idleAnim = rnd() < .5 ? 'idle2' : null; await b.wait(R2(15, 40)); n.idleAnim = null;
    }
  };
  C.ACT = ACT; C.ACTS = ACTS;

  /* ---- people at home: whoever opens a stranger's door finds somebody at his desk ---- */
  const inRoom = (r, p) => Math.abs(p.y - FY(r.floor) - .5) < 1.5 && (r.side ? p.x * r.side > PL.xCor && p.z > r.z0 && p.z < r.z1 : p.z < PL.zNorthCor && p.x > r.x0 && p.x < r.x1), room = no => PL.rooms.find(q => q.no === no);
  /* a seat {u} or a place to stand {q} in a room ; the throne is for the boss */
  function homeSpot(no, n) {
    const r = room(no), d = doorOf(no), g = n.resident && n.resident.char === 'gang', l = L_(W.home.get(no)).filter(u => !u._who && !playerAt(u) && (!g || !n.resident.k)); if (!r || !d || !d.in) return null; if (l.length && (g || rnd() < .8)) return { u: pick(l) };
    for (let i = 0; i < 14; i++) { const q = nav().random(d.in.x + r.side * 1.5, d.in.y, d.in.z, 3); if (q && inRoom(r, q) && hyp(q.x - d.in.x, q.z - d.in.z) > .9 && !M.crowded(q.x, q.y, q.z, n, .6) && !near(q, .8)) return { q }; } return { q: d.in };
  }
  BY.on('door', (D, open, who) => {
    const m = /^door_(\d{3})$/.exec(D.id); if (!m || !open || D.k > .05 || !C.ready || !(who === 'player' || who === 'push')) return; const no = +m[1], rm = room(no); if (no === 217 || !rm || inRoom(rm, B())) return;
    const l = C.residents.filter(q => q.no === no && q.in && !q.away && !q.n.claimed && q.n.gone), h = G.hour, g = l.length && l[0].char === 'gang'; if (!l.length || M.all.some(n => inRoom(rm, n)) || BY.missions && BY.missions.active || !g && h > 8.5 && h < 11.4 && rnd() < .5) return;
    l.slice(0, g ? 5 : 1).forEach((r, i) => {
      const n = r.n, s = homeSpot(no, n); if (!s) return; s.first = !i; r.in = false; r.brain.stop(); if (s.u) n._sit(s.u, { now: true, anim: g ? 'sit' : 'sit_phone' }); else { n.tp(s.q); n.yaw = yawTo(rm.side, 0) + R2(-.6, .6); } n.hide(false); r.guest = true; r.brain.run('atHome', ACTS.atHome, s); r.brain.rel.push(() => { r.guest = false; });
    });
  });

  /* ================================================================ 6. out of the rooms, back into the rooms */
  function comeOut(r) {
    const n = r.n, d = doorOf(r.no); if (!d || n.claimed) return false; let back = false; if (r.away && !W.exits.length) r.away = 0;
    if (r.away) { const e = W.exits.filter(p => !seen(p) && !near(p, 8)); if (!e.length) return false; const p = pick(e); r.away = 0; n.tp({ x: p.x, y: p.y, z: p.z }); back = true; }
    else if (d.D) { if (inRoom(room(r.no), B()) || seen(d.in) && d.D.k > .03) return false; n.tp(d.in); }
    else { if (seen(d.out) || near(d.out, 3.2) || M.crowded(d.out.x, d.out.y, d.out.z, n, .6)) return false; n.tp({ x: d.out.x, y: d.out.y, z: d.out.z, yaw: d.out.yaw + PI }); snd('door_wood_open', d, { vol: .5 }); }
    r.in = false; dress(r); n.hide(false); r.brain.left = back ? 0 : 1 + Math.floor(rnd() * 3.4); if (back) bark(n, 'back', { chance: .3 }); else if ((G.hour > 5.8 && G.hour < 9 || r.char === 'sleepy') && r.char !== 'gang' && !C.roll && !C.alarm && near(n, 26, 7) && rnd() < .3) r.brain.run('stretch', ACTS.stretch); return true;
  }
  C.comeOut = comeOut; C.doorOf = doorOf;
  const home = (r, h) => r.char === 'gang' && (h < 9 || h > 22.6);
  /* once a second: enough people outside? */
  function balance() {
    const h = G.hour, want = C.target(), idle = []; let out = 0; if (!busyTalk()) for (const s of W.stalls) if (s.D.locked && !s.D.inside && !s.D.e.locked) s.D.locked = false;      /* a bolt that somebody forgot */
    for (const r of C.residents) { if (!r.in && r.n.gone && !r.brain.act && !r.n.claimed) r.in = true; if (!r.in) out++; else if (!r.n.claimed && !r.brain.act && r.rest < M.t && !(r.away && (h < r.away || h > r.away + 6))) idle.push(r); } C.stats.out = out; C.stats.want = want;
    if (C.roll || C.alarm) { let k = 0; for (const r of idle) if (r.char !== 'gang' && !r.away && k < 4 && out + k < (C.roll ? 40 : 30) && comeOut(r)) { k++; r.brain.next(); } return; }
    C.over = out > want + 2 ? Math.min(3, out - want - 2) : 0; if (out >= want || !idle.length) return;
    for (let t = 0; t < 4 && idle.length; t++) {                               /* rather somebody who lives near the player */
      const b = B(); let r = null, bs = 1e9; for (const q of idle) { const d = doorOf(q.no), s = rnd() * 22 + (d ? Math.abs(d.y - b.y) * 2.2 + clamp(hyp(d.x - b.x, d.z - b.z), 4, 30) * .3 : 30) + (home(q, h) ? 90 : 0) + (q.tried || 0) * 6; if (s < bs) { bs = s; r = q; } }
      idle.splice(idle.indexOf(r), 1); if (bs > 85 || !comeOut(r)) { r.tried = (r.tried || 0) + 1; continue; } r.tried = 0;
      if (r.brain.left && r.char !== 'gang' && h > 8.5 && h < 21.6 && !r.wash && rnd() < .3) { const u = choose(W.by.washer, r.n, ACT.laundry); if (u) r.brain.run('laundry', ACTS.laundry, u); } return;
    }
  }
  /* everybody where he belongs at this hour: at the start and after a jump of the clock. People the player looks at just go on */
  C.settle = function () {
    if (!C.ready) return; if (W.n !== BY.rt.uses.length) C.scan(); const h = G.hour, l = [], cls = h > 8.3 && h < 11.4 || h > 13.4 && h < 16.4; let out = 0; C.over = 0; C.alarm = BY.law && BY.law.alarms && BY.law.alarms.fire ? { t: M.t } : null; C.roll = false;
    for (const r of C.residents) {
      const n = r.n; if (n.claimed || n.foe || n.down || n._tell) { out++; continue; } if (!r.in && (seen(n) || near(n, 4))) { out++; r.wash = null; continue; }
      r.brain.stop(); r.brain.sh = null; n._stop(); n.calm(); r.in = true; if (!n.gone) n.hide(true); r.wash = r.hung = null; r.rest = M.t + R2(0, 40); r.tried = 0; r.away = W.exits.length && cls && r.char !== 'gang' && rnd() < .3 ? h < 12 ? R2(11.4, 13) : R2(16.4, 18.6) : 0; l.push([rnd() - (h > 9 && h < 22.5 && r.char === 'gang' ? 2 : 0), r]);
    }
    const want = C.target(); l.sort((a, b) => a[0] - b[0]); for (const [, r] of l) {
      if (out >= want) break; if (r.away || late(h) && !r.owl) continue; const k = pickAct(r.char === 'gang' ? GACT : ACT, h, r, true); if (!k) continue; r.in = false; dress(r); r.brain.left = 1 + Math.floor(rnd() * 3); r.brain.warp = true; r.brain.run(k[0], ACTS[k[0]], k[1]); out++;
    }
  };

  /* ================================================================ 7. talking */
  let barkT = 0; const busyTalk = () => !!(BY.missions && BY.missions.active), okTalk = n => !(n.removed || n.gone || n.down || n.foe || n.fleeing || n._tell || n.claimed && n !== aunt.n);
  /* n says a line of a kind. direct: said to the player -> subtitle, so that he also notices it when it comes from behind ; force: also while something else is said ; wall: can be read through a door */
  const bark = C.bark = function (n, k, o) {
    o = o || {}; if (!n || n.gone || n.removed || o.chance !== undefined && rnd() > o.chance) return false; const d = hyp(n.x - B().x, n.z - B().z); if (d > 24 || Math.abs(n.y - B().y) > 8) return false;
    if (!o.force && (n.talkT > 0 || (n._bk || 0) > M.t || barkT > M.t || n.down && k !== 'down' || n.conv && !o.direct)) return false; let t = C.line(k); if (!t) return false; if (o.fill) t = o.fill(t); if (n.conv && o.direct) endConv(n.conv);
    n.doze = false; n._bk = M.t + (o.direct ? 2.2 : 7); barkT = M.t + (o.direct ? .3 : 1.6); n._say(t, { quiet: !o.direct || busyTalk() || d > 9, mood: o.mood, loud: o.loud, wall: o.wall }); return true;
  };
  /* ---- overheard conversations: {a, b, l lines, i, t} ---- */
  const convs = [], endConv = c => { c.a.conv = c.b.conv = null; c.a.cvT = c.b.cvT = M.t + R2(20, 55); const i = convs.indexOf(c); if (i >= 0) convs.splice(i, 1); };
  C.conv = function (a, b, l) { if (!a || !b || a === b || a.conv || b.conv || !okTalk(a) || !okTalk(b)) return null; const c = { a, b, l, i: 0, t: .2 }; a.conv = b.conv = c; convs.push(c); return c; };
  function convTick(dt) {
    for (let i = convs.length - 1; i >= 0; i--) {
      const c = convs[i]; if ((c.t -= dt) > 0) continue; if (c.i >= c.l.length || !okTalk(c.a) || !okTalk(c.b) || hyp(c.a.x - c.b.x, c.a.z - c.b.z) > 3.8 || c.a.holdT > 0 && c.i) { endConv(c); continue; }
      const s = c.i & 1 ? c.b : c.a, o = c.i & 1 ? c.a : c.b, t = c.l[c.i++], sec = clamp(1.1 + t.length * .16, 1.5, 6); if (near(s, 15, 4)) s._say(t, { quiet: true, sec, mood: c.l.mood && s === c.a ? 'angry' : null });
      s.glance(o, sec + .8); o.glance(s, sec + .5); if (!s._seat && !s.leaning) s._face(o); if (!o._seat && !o.leaning && !o.go) o._face(s); c.t = sec + .3;
    }
  }
  for (const l of QUARREL) l.mood = 1;
  const usedDuo = []; function pickDuo(p, q) {
    const hot = n => n && n.resident && n.resident.char === 'hot'; if ((hot(p) || hot(q)) && rnd() < .35) return pick(QUARREL);
    const m = C.mem, l = Object.keys(RUMOR).filter(k => m[k] && !m[k].told && M.t - m[k].t > 20 && M.t - m[k].t < 900); if (l.length && rnd() < .55) { const k = pick(l); m[k].told = true; return RUMOR[k]; }
    let i = 0; for (let t = 0; t < 14; t++) { i = Math.floor(rnd() * DUO.length); if (usedDuo.indexOf(i) < 0) break; } usedDuo.push(i); if (usedDuo.length > DUO.length * .7) usedDuo.shift(); return DUO[i];
  }
  /* neighbours near the player start to chat by themselves: in the queue, on the benches, at the railing */
  function smallTalk() {
    const b = B(); if (convs.length > 2 || BY.law && BY.law.curfew) return; const l = M.near(b.x, b.y, b.z, 14, n => n.resident && !n.conv && !n.doze && !(n.cvT > M.t) && n.speed < .2 && !n.go && okTalk(n) && !(n.talkT > 0) && !n.resident.brain.sh && (!n.act || n.act.loop && !/phone|sweep/.test(n.act.a)));
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = l[i], q = l[j]; if (hyp(p.x - q.x, p.z - q.z) > 1.9 || Math.abs(p.y - q.y) > .6) continue; const g = p.resident.char === 'gang' && q.resident.char === 'gang'; if (rnd() < .5) { if (g) C.conv(p.resident.k ? p : q, p.resident.k ? q : p, pick(GANG)); else C.conv(p, q, pickDuo(p, q)); return; } }
  }
  /* people who meet in the corridor nod to each other ; captains and officers are greeted ; at night everybody runs from their torches */
  function manners() {
    const b = B(), l = M.near(b.x, b.y, b.z, 9, n => n.resident && n.go && n.speed > .5 && !n.conv && okTalk(n)); for (const p of l) for (const q of l) if (p !== q && !(p.paT > M.t) && !(q.paT > M.t) && hyp(p.x - q.x, p.z - q.z) < 1.8 && Math.cos(p.yaw - q.yaw) < -.3) { p.paT = q.paT = M.t + 60; p.glance(q, 1.4); q.glance(p, 1.4); bark(p, 'pass', { chance: .4 }); }
    const g = BY.guards && BY.guards.list; if (!g || stars()) return; for (const e of g) {
      const q = e.npc; if (!q || q.gone || q.removed || q.foe || q.down || !near(q, 22, 3.5)) continue; if (BY.law && BY.law.curfew) { for (const n of M.near(q.x, q.y, q.z, 9, o => o.resident && okTalk(o) && o.resident.brain.act !== 'home')) if (M.sees(q, n.x, n.y + 1.3, n.z, 9)) { bark(n, 'curfew', { chance: .6 }); n.resident.brain.run('home', ACTS.home, true); } continue; }
      const n = M.near(q.x, q.y, q.z, 2.5, o => o.resident && okTalk(o) && !o.conv && !o.doze && !(o.grT > M.t) && o.resident.char !== 'gang')[0]; if (n) { n.grT = M.t + 180; n.glance(q, 2); bark(n, q.role === 'officer' ? 'greetO' : q.role === 'warden' ? 'greetW' : 'greetC', { chance: .6 }); }
    }
  }

  /* ---- E on a person ---- */
  const W_KEYS = { broom: 'broom', watergun: 'watergun', water_gun: 'watergun', balloon: 'balloon', water_balloon: 'balloon', extinguisher: 'extinguisher', slipper: 'slipper', hairdryer: 'hairdryer', hair_dryer: 'hairdryer', soap: 'soap', clock: 'clock', alarm: 'clock', alarmclock: 'clock' };
  const stars = () => BY.law && BY.law.stars || 0, wetP = () => Math.max(BY.player.wet || 0, BY.combat && BY.combat.wet || 0, BY.uses && BY.uses.wet || 0), part = () => { const h = G.hour; return h >= 22.8 || h < 5.5 ? 'late' : h < 11 ? 'am' : h < 13.5 ? 'noon' : h < 17 ? 'pm' : 'eve'; };
  const OPEN = { late: 'oLate', am: 'oAm', noon: 'oNoon', pm: 'oPm', eve: 'oEve' }, fillIn = (t, r) => t.replace('{n}', r.name).replace('{r}', r.no), done = id => !!(BY.missions && BY.missions.done && BY.missions.done(id)), DOING = { vend: 'vend', water: 'water2', laundry: 'wash', unload: 'washed', sink: 'sink', dry: 'hair', board: 'board', rail: 'rail', sweep: 'sweep', leave: 'late2', drill: 'drill' };
  /* -> [kind of line, mood, finished text] : first what one cannot overlook, then what he does, then time of day, character, hobby and useful hints */
  function answer(n, r) {
    const w = BY.combat && BY.combat.current, held = BY.combat && BY.combat.held, u = BY.uses, m = C.mem, A = r.asked || (r.asked = {}), once = (k, c) => c && !(A[k] > M.t) && (A[k] = M.t + 240, true), lately = k => m[k] && M.t - m[k].t < 700, fit = G.flags && G.flags.outfit;
    if (r.grudge >= 1) return ['grudge', 'angry']; if (once('stars', stars())) return ['stars']; if (w && !held && W_KEYS[w] && once('w' + w, true)) return [W_KEYS[w]]; if (once('wet', wetP() > .4)) return ['wet']; if (once('smell', u && u.smell > .15)) return ['smell']; if (once('hurt', BY.player.hp < 45)) return ['hurt']; if (r.friend >= 2 && G.money < 15 && C.loan !== G.day) { C.loan = G.day; return ['loan', null, null, () => { G.earn(20, r.name + '借你的'); snd('coin_drop', n); }]; } if (once('carry', held && /parcel|box|carton|basket/.test(String(held)))) return ['carry'];
    if (once('busted', lately('busted'))) return ['busted']; if (once('wasted', lately('wasted'))) return ['wasted']; if (once('fresh', u && u.has && u.has('fresh'))) return ['fresh']; if (fit && u && u.LINES && u.LINES[fit] && once('fit' + fit, rnd() < .7)) return [null, null, pick(u.LINES[fit])]; if (r.n_ > 3) return ['again']; const ka = BY.law && BY.law.karma || 0; if (once('karma', ka >= 5 || ka <= -4)) return [ka > 0 ? 'good' : 'bad']; if (once('race', done('m06'))) return ['race']; if (once('party', done('m12'))) return ['party'];
    const k = DOING[r.brain.act]; if (k && rnd() < .3) return [k]; const x = rnd(); return x < .3 ? [part()] : x < .62 ? [r.char] : x < .82 || r.char === 'shy' ? [r.hobby] : ['hint'];
  }
  C.talk = function (n) {
    const r = n.resident, L = BY.player; if (n === aunt.n) { n.pause(3, L); if (BY.story && BY.story.chat) BY.story.chat('aunt', n); else n._say(C.line('aunt'), {}); return; } if (!r) { n.pause(3, L); n.glance(L, 3); n._say(C.line('friendly'), {}); return; } if (n._ta) return;
    const first = !r.met, dz = n.doze; if (!(r.nT > M.t)) r.n_ = 0; r.n_++; r.nT = M.t + 70; if (n.conv) endConv(n.conv); n.doze = false; n.pause(5.5, L); n.glance(L, 5); if (!n._seat && !n.leaning && !n.go && !(n.act && !n.act.loop)) n._face(L); G.stat('chats', 1);
    if (r.char === 'gang') { n._say(C.line(r.k ? 'gang' : 'boss'), { mood: r.grudge ? 'angry' : null }); return; }
    /* the second press on somebody who is angry is an apology */
    const sorry = r.grudge >= 1 && r.said, a = sorry ? ['sorry'] : dz ? ['woke'] : answer(n, r), quick = r.n_ > 1 && !sorry; r.said = !sorry && r.grudge >= 1; if (sorry) { r.grudge = 0; r.friend = Math.min(5, r.friend + .5); } else if (r.grudge < 1 && r.n_ < 3) r.friend = Math.min(5, r.friend + .4);
    n._ta = true; if (!quick && BY.hud && BY.hud.sub) { BY.hud.sub('你', C.line(sorry ? 'oSorry' : OPEN[part()]), 1.2); if (BY.audio && BY.audio.voice) BY.audio.voice('hey', { seed: L.seed || 217, vol: .5 }); }
    G.after(quick ? .12 : .95, () => {
      n._ta = false; const off = () => n.gone || n.removed || n.down || n.foe || n.fleeing; if (off()) return; const t = fillIn(a[2] || C.line(a[0]) || C.line('friendly'), r), sec = clamp(1.3 + t.length * .15, 1.8, 6.5); n.pause(sec + 1, L); n._say(t, { mood: a[1] || null, sec }); if (a[3]) a[3](); if (!first || r.grudge >= 1) return;
      r.met = true; G.stat('friends', 1); G.after(sec + .25, () => { n.title = r.name; if (off() || !near(n, 5)) return; n.pause(3, L); n._say(fillIn(C.line('intro'), r), {}); if (rnd() < .5 && !n._seat) n._play('wave', { dur: 1.3, move: true }); });
    });
  };
  M.onTalk = C.talk; M.talkLabel = n => { const r = n.resident, t = n.title || n.name; return n === aunt.n ? '跟秀琴阿姨聊天' : !r ? '跟' + t + '聊聊' : r.grudge >= 1 && r.said ? '跟' + t + '道歉' : r.met ? '跟' + r.name + '聊聊' : r.char === 'gang' ? '跟穿藍白拖的人搭話' : '跟這位同學搭話'; };

  /* ================================================================ 8. reactions */
  const mem = k => { const m = C.mem[k] || (C.mem[k] = { n: 0 }); m.n++; m.t = M.t; m.told = false; return m; }, mine = q => q === 'player' || M.isPlayer(q), others = (n, r, f) => M.near(n.x, n.y, n.z, r, o => o !== n && o.resident && okTalk(o) && (!f || f(o)));
  /* orders given by the brain itself do not suspend it */
  const strike = (n, o) => { n.attack(BY.player, o); n.extT = 0; }, runFrom = (n, q, sec) => { n.flee(q, sec); n.extT = 0; };
  /* people around see a fight: they shout, film, run */
  let showT = 0; function audience(n) {
    if (showT > M.t) return; showT = M.t + 3.5; let k = 0; for (const o of others(n, 9, q => q.resident.char !== 'gang' && !q._seat && M.sees(q, n.x, n.y + 1, n.z, 10))) {
      const b = o.resident.brain, c = o.resident.char, x = rnd(); if (++k > 5) break; if (b.act === 'home' && rnd() < .4) continue; b.shock(R2(.25, .9), () => { if (x < (c === 'shy' ? .75 : .22)) { bark(o, 'scared', { chance: .6 }); runFrom(o, n, 6); } else b.run('watch', ACTS.watch, n, x > .6 || c === 'joker'); });
    }
  }
  const KIND = [[/foam/, 'foam', 'foam'], [/water|balloon/, 'water', 'splash'], [/wind/, 'wind', null], [/bike|scooter|van|vehicle/, 'runover', 'bike']], BRAVE = { hot: .9, friendly: .25, joker: .25, shy: 0 };
  BY.on('npc_hit', (n, i) => {
    const r = n.resident, kind = i.kind || '', K = KIND.find(q => q[0].test(kind)), soft = !!K && K[1] !== 'runover', me = mine(i.by); if (me) { mem(K ? K[2] || 'x' : 'fight'); if (r && r.char === 'gang') mem('gang'); } if (!r) { if (!soft && me) audience(n); return; }
    if (n.conv) endConv(n.conv); if (me) r.grudge = Math.min(6, r.grudge + (soft ? .25 : 1.2)); if (!soft) audience(n); const b = r.brain, c = r.char; if (n.down) { b.stop(); return; } if (n.claimed) return;
    const key = K ? K[1] : c === 'hot' ? 'hitHot' : c === 'shy' ? 'hitShy' : c === 'joker' && rnd() < .6 ? 'hitJoker' : 'hit'; if (n.foe) { bark(n, key, { direct: me, chance: .3 }); return; }
    b.shock(soft ? .15 : .4, () => {
      if (n._tell) return; if (c === 'gang') return gangUp(n); const g = r.grudge, wetOne = soft && kind !== 'foam' && kind !== 'wind' && BY.combat && BY.combat.npcAttack && near(n, 9, 1.5);
      if (me && wetOne && c !== 'shy' && !(r.rvT > M.t) && rnd() < (c === 'joker' ? .55 : c === 'hot' ? .6 : .3)) { r.rvT = M.t + 25; b.run('revenge', ACTS.revenge); return; }
      bark(n, key, { direct: me, chance: soft ? .55 : 1, mood: 'angry', force: !soft }); if (!me) return runFrom(n, { x: n.x - (i.dx || 0) * 2, y: n.y, z: n.z - (i.dz || 0) * 2 }, 4);
      if (soft ? c === 'hot' && g > 2.2 : rnd() < (BRAVE[c] === undefined ? .15 : BRAVE[c])) strike(n, { sec: 13 }); else if (!soft || g > .6 || rnd() < .5) runFrom(n, BY.player, soft ? 4 : 8); else { n._face(BY.player); b.sh = { t: 2, f() { } }; }
    });
  });
  /* one for all, all for one */
  let gangT = 0; function gangUp(n) { if (gangT < M.t) { gangT = M.t + 12; bark(n, 'gangHit', { direct: true, force: true, mood: 'angry', loud: true }); } for (const o of [n].concat(others(n, 14, q => q.resident.char === 'gang'))) if (!o.foe && !o.down) { o.resident.brain.stop(); strike(o, { sec: 22 }); } }
  BY.on('npc_down', n => {
    if (n.lastHit && /slip|soap|trip/.test(n.lastHit.kind) && M.t - n.lastHit.t < .5) { const o = others(n, 7, q => !q.doze && q.resident.char !== 'shy' && M.sees(q, n.x, n.y + .8, n.z, 8))[0]; if (o) G.after(.9, () => { o.glance(n, 3); if (bark(o, 'laugh', { force: true }) && BY.audio) BY.audio.voice('laugh', { at: o, seed: o.seed }); if (!o.go && !o._seat && !o.leaning && !o.act && okTalk(o)) { o._face(n); hand(o, 'laugh', 2.6, { loop: true }); } }); }
    const r = n.resident; if (!r) return; r.brain.stop(); r.brain.sh = null; G.after(1.4, () => { if (n.down) bark(n, 'down', { force: true, chance: .8 }); }); });
  BY.on('npc_up', n => {
    const r = n.resident; if (!r || n.claimed) return; r.brain.shock(.6, () => { if (n._tell) return; bark(n, 'up', { force: true, direct: near(n, 6) }); if (r.char === 'gang') return gangUp(n); r.brain.left = 0; if (r.char === 'hot' && r.grudge < 4 && near(n, 6)) strike(n, { sec: 10 }); else if (near(n, 7) && r.grudge > .5) runFrom(n, BY.player, 6); });
  });
  BY.on('npc_calm', n => { const r = n.resident; if (!r || n.claimed) return; n.extT = 0; if (BY.player.state === 'down' && near(n, 6)) bark(n, 'won', { direct: true, chance: .7 }); });
  BY.on('npc_bump', (n, sp) => {
    const r = n.resident; if (n === aunt.n || !r) { if (n.role === 'student') bark(n, 'bump', { direct: true, chance: .6 }); return; } r.bumps = (r.bT > M.t ? r.bumps : 0) + 1; r.bT = M.t + 9; n.glance(BY.player, 2); if (sp > 3) r.grudge = Math.min(6, r.grudge + .15); const hot = r.char === 'hot';
    if (hot && r.bumps > 2 && sp > 1 && !n.claimed) { bark(n, 'bumpHot', { direct: true, force: true, mood: 'angry' }); r.brain.stop(); strike(n, { sec: 4, dmg: 3 }); r.bumps = 0; return; } bark(n, n.doze ? 'woke' : hot ? 'bumpHot' : n.texting ? 'text' : r.char === 'shy' ? 'bumpShy' : 'bump', { direct: true, chance: sp > 3 ? 1 : .55, mood: hot ? 'angry' : null });
  });
  BY.on('npc_dodge', (n, v) => { const r = n.resident; if (r && okTalk(n)) bark(n, indoor(n.x, n.y, n.z) ? 'bike' : 'dodge', { direct: v.rider === 'player', chance: .55, mood: r.char === 'hot' ? 'angry' : null }); });
  /* somebody rattles at the door of a cubicle that is taken */
  BY.on('door_locked', (D, who) => { const n = D && D.inside; if (n && n.resident && mine(who)) { if (BY.audio) BY.audio.play('door_knock', { x: D.x, y: D.y, z: D.z, vol: .6 }); G.after(.45, () => { if (D.inside === n) bark(n, 'stall', { direct: true, force: true, wall: true }); }); } });
  /* loud things: heads turn ; sleepers wake up ; at night they shout */
  BY.on('noise', o => {
    if (!o || o.x === undefined) return; const night = G.hour >= 22.8 || G.hour < 6, me = mine(o.by), k = o.kind || ''; let said = false; for (const n of M.near(o.x, o.y, o.z, Math.min(14, o.r || 10), q => q.resident && okTalk(q))) {
      n.glance({ x: o.x, y: o.y + .8, z: o.z, eye: 0 }, R2(1.2, 2.4)); if (said) continue; if (n.doze && (o.r || 0) > 5) said = bark(n, 'woke', { direct: me, force: true }); else if (me) said = bark(n, night ? 'noiseN' : /kick|machine/.test(k) ? 'machine' : /ride|bell/.test(k) ? 'bike' : 'noise', { chance: .4 });
    }
  });
  BY.on('crime', c => {
    if (!c) return; mem({ ride: 'bike', kick: 'kick', roof: 'roof', foam: 'foam', splash: 'splash' }[c.key] || 'x'); if (/assault|guard|noise|curfew|absent/.test(c.key)) return; for (const n of M.near(c.x, c.y, c.z, 8, q => q.resident && okTalk(q))) if (M.sees(n, c.x, c.y + 1, c.z, 9)) { n.glance(BY.player, 2.5); bark(n, 'crime', { chance: .45 }); }
  });
  /* the player is arrested or lies on the floor: everybody comes to look */
  const gather = (key, film) => { const b = B(); let k = 0; for (const n of M.near(b.x, b.y, b.z, 9, q => q.resident && okTalk(q) && !q.doze && q.resident.char !== 'gang')) { if (k > 3) break; if (!M.sees(n, b.x, b.y + 1, b.z, 10)) continue; const f = film && k & 1; n.resident.brain.shock(.1 + k * .3, () => { n.resident.brain.run('watch', ACTS.watch, b, f, key); }); k++; } };
  BY.on('busted', () => { mem('busted'); gather('caught', true); }); BY.on('wasted', () => { mem('wasted'); gather('fallen', false); }); BY.on('mission_pass', () => mem('mission')); BY.on('escaped', k => { if (!(k > 1)) return; mem('escaped'); const b = B(), n = M.near(b.x, b.y, b.z, 8, q => q.resident && okTalk(q))[0]; if (n) { n.glance(BY.player, 3); bark(n, 'cheer', { direct: true }); if (!n.go && !n._seat && !n.leaning && !n.act) { n._face(BY.player); hand(n, 'cheer', 1.7); if (BY.audio) BY.audio.voice('cheer', { at: n, seed: n.seed, vol: .6 }); } } });
  BY.on('photo', () => { const b = B(), y = BY.player.yaw; for (const n of M.near(b.x, b.y, b.z, 7, q => q.resident && okTalk(q))) if (Math.cos(yawTo(n.x - b.x, n.z - b.z) - y) > .86) { n.pause(2.5, BY.player); n.glance(BY.player, 2.5); if (!n._seat && !n.act) n._play(rnd() < .6 ? 'wave' : 'point', { dur: 1.6, move: true }); if (bark(n, 'photo', { direct: true })) break; } });
  const outside = f => { for (const r of C.residents) if (!r.in && !r.n.claimed && okTalk(r.n) && (!f || f(r))) r.brain.stop(); };
  BY.on('alarm', (k, on) => { if (k !== 'fire') return; if (!on) { C.alarm = null; return; } mem('fire'); C.alarm = { t: M.t }; for (const r of C.residents) if (!r.in && !r.n.claimed && okTalk(r.n)) { r.brain.stop(); r.brain.sh = { t: R2(.2, 2.6), f() { } }; } });
  BY.on('lights', on => { if (on || !C.ready) return; const b = B(); M.near(b.x, b.y, b.z, 15, q => q.resident && okTalk(q)).slice(0, 2).forEach(n => G.after(R2(.5, 3), () => bark(n, 'dark', { force: true }))); outside(r => { if (r.owl || r.brain.act === 'home') return false; r.brain.left = 0; return true; }); });
  BY.on('rollcall', p => { C.roll = p === 'start' || p !== 'end' && C.roll; if (p === 'start') outside(r => r.char !== 'gang'); }); BY.on('minute', (h, m) => { if (h === 22 && m === 22) for (const r of C.residents) if (!r.in && r.char !== 'gang') r.brain.left = 0; if (h === 6 && m === 0) outside(r => rnd() < .7); });
  BY.on('clock_set', () => { C.need = true; }); BY.on('restored', () => { C.need = true; });

  /* the guard who is nearest to the player -> [how one calls him, where he is as the player sees it] */
  function danger(b) {
    let q = null, bd = 28; for (const g of L_(BY.guards && BY.guards.list)) { const n = g.npc; if (!n || n.gone || n.removed || n.down) continue; const d = hyp(n.x - b.x, n.z - b.z) + Math.abs(n.y - b.y) * 2; if (d < bd && d > 5) { bd = d; q = g; } } if (!q) return null;
    const n = q.npc, dy = n.y - b.y, a = BY.wrapPi(yawTo(n.x - b.x, n.z - b.z) - BY.player.yaw), s = Math.abs(a); return [n.role === 'officer' ? '教官' : n.role === 'warden' ? '舍長' : q.name || n.name, dy > 2 ? '樓上' : dy < -2 ? '樓下' : s > 2.2 ? '你後面' : s < .7 ? '前面' : a > 0 ? '右邊' : '左邊'];
  }
  /* four times a second: what the player does right in front of people. {t: next time} per person and kind: *T fields of the resident */
  let lastWx = ''; const again = (r, k, sec) => !(r[k] > M.t) && (r[k] = M.t + sec, true);
  function watch(dt) {
    const L = BY.player, b = L.body, v = BY.vehicles && BY.vehicles.current, K = BY.combat, w = K && K.current, armed = w && w !== 'fist' && W_KEYS[w] && !K.held, sp = v ? Math.abs(v.speed || 0) : L.speed || 0, st = stars(), inn = v && v.kind !== 'van' && indoor(b.x, b.y, b.z), fx = Math.sin(L.yaw), fz = -Math.cos(L.yaw), open = L.state === 'walk' && !L.locked && !busyTalk();
    for (const n of M.all) {
      const r = n.resident; if (!r) continue; if (n.d > 9 || Math.abs(n.y - b.y) > 1.6 || !okTalk(n)) { r.tail = r.stare = 0; continue; } const dx = n.x - b.x, dz = n.z - b.z, d = hyp(dx, dz) || .1, front = (dx * fx + dz * fz) / d; if (r.grudge > 0 && r.grudge < 1) r.grudge = Math.max(0, r.grudge - dt * .01); if (n.doze) continue;
      if (inn && sp > 1.4 && d < 5 && front > .3) { n.glance(L, 2); bark(n, 'bike', { chance: .3 }); if (d < 2.6 && !n._seat) n._giveWay({ x: b.x, z: b.z, vx: fx * sp, vz: fz * sp, body: b }); continue; }
      if (sp > 4 && !v && d < 2.4 && front > .2 && again(r, 'runT', 30)) { n.glance(L, 1.6); bark(n, st ? 'wanted' : 'run', { chance: st ? .6 : .3, direct: true }); continue; }
      if (st && d < 7) { if (r.friend > 1.1 && !(C.wT > M.t) && again(r, 'waT', 45)) { const g = danger(b); if (g) { C.wT = M.t + 15; n.glance(L, 2.5); bark(n, 'warn', { direct: true, force: true, fill: t => t.replace('{g}', g[0]).replace('{w}', g[1]) }); continue; } } if (again(r, 'stT', 26) && M.sees(n, b.x, b.y + 1.4, b.z, 8)) { n.glance(L, 2.5); bark(n, 'wanted', { chance: .3 }); } continue; }
      if (armed && d < 3.4 && front > .93 && (K.aiming || w !== 'broom') && r.char !== 'gang' && again(r, 'arT', 22)) { n.glance(L, 3); if (bark(n, 'armed', { direct: true, chance: .7 }) && !n._seat) { if (r.char === 'shy') { r.brain.stop(); runFrom(n, L, 4); } else n.pause(1.6, L); } continue; }
      /* old scores: the hot-headed one starts again, the shy one gets away */
      if (r.grudge > 2 && r.char === 'hot' && open && d < 2.6 && !n._seat && M.sees(n, b.x, b.y + 1.4, b.z, 4) && again(r, 'reT', 75)) { r.grudge -= .8; bark(n, 'remember', { direct: true, force: true, mood: 'angry' }); r.brain.stop(); strike(n, { sec: 6, dmg: 4 }); continue; }
      if (r.grudge > 1 && r.char === 'shy' && open && d < 3 && front > .3 && !n._seat && again(r, 'awT', 40)) { bark(n, 'shyaway', { direct: true }); r.brain.stop(); runFrom(n, L, 3.5); continue; }
      if (L.crouched && d < 3.2 && front > .2 && sp < .6 && !st && again(r, 'crT', 90) && M.sees(n, b.x, b.y + 1, b.z, 4)) { n.glance(L, 3); bark(n, 'crouch', { direct: true, chance: .6 }); continue; }
      /* somebody walks right behind him, or stands there and stares */
      if (d < 2.3 && sp > .4 && n.speed > .5 && front > .5 && Math.cos(n.yaw - L.yaw) > .5) { r.tail = (r.tail || 0) + dt; if (r.tail > 7 && !r.t1) { r.t1 = 1; n.pause(2.2, L); bark(n, 'follow', { direct: true, force: true }); } else if (r.tail > 15 && r.t1 === 1) { r.t1 = 2; bark(n, 'follow2', { direct: true, force: true, mood: 'angry' }); r.brain.stop(); runFrom(n, L, 5); } } else if (r.tail > 0) { r.tail = Math.max(0, r.tail - dt * .5); if (!r.tail) r.t1 = 0; }
      if (d < 1.7 && sp < .1 && front > .94 && L.state === 'walk' && !(n.talkT > 0) && !n._ta && !(K && K.aiming)) { r.stare = (r.stare || 0) + dt; if (r.stare > 7 && again(r, 'srT', 60)) { r.stare = 0; n.glance(L, 3); bark(n, 'stare', { direct: true }); } } else r.stare = 0;
      if (r.char === 'gang') { if (d < 3.2 && !(C.gT > M.t) && M.sees(n, b.x, b.y + 1.4, b.z, 5) && again(r, 'gT', 60)) { C.gT = M.t + 14; n.glance(L, 3); bark(n, r.k ? 'gang' : 'boss', { direct: true, chance: .8 }); } }
      else if (r.met && r.friend > 1 && d < 2.6 && front > .4 && r.grudge < .5 && sp < 3 && !n.conv && again(r, 'hiT', 150) && rnd() < .5) { n.glance(L, 2.5); if (bark(n, 'hello', { direct: true }) && !n._seat && !n.act) n._play('wave', { dur: 1.2, move: true }); }
    }
    /* rain: laundry in, people under the roof */
    const x = wx(); if (x === lastWx) return; if (x === 'rain' && lastWx) for (const r of C.residents) { if (r.in || r.n.claimed || !okTalk(r.n)) continue; if (r.hung) r.brain.run('rescue', ACTS.rescue); else if (!indoor(r.n.x, r.n.y, r.n.z) && r.brain.act !== 'leave') { r.brain.left = 0; r.brain.stop(); } } lastWx = x;
  }

  /* ================================================================ 9. 秀琴阿姨 behind her counter, from six in the morning to half past eleven at night */
  function auntTick() {
    let n = aunt.n; const h = G.hour, off = h > 23.5 || h < 6;
    if (!n || n.removed) {
      let p = null; for (const k of ['lobby_desk_lady', 'desk_lady', 'counter_in', 'lobby_clerk']) p = p || BY.rt.mark(k); if (!p && BY.places) p = BY.places.get('counter_in'); if (!p) return;
      n = aunt.n = M.spawn({ id: 'aunt', name: aunt.name, role: 'staff', seed: aunt.seed, team: 'staff', persist: true, ai: 'idle', x: p.x, y: p.y, z: p.z, ry: p.ry || 0 }); n.stay = true; aunt.p = p; aunt.yaw = n.yaw; const s = BY.rt.near(p.x, p.y + .5, p.z, 1.3, 'sit')[0]; if (s) { n._sit(s, { now: true, anim: 'sit' }); aunt.seat = s; } return;
    }
    if (n.claimed || n.extT > 0 || n.down || n.foe || n.fleeing) return; if (off !== n.gone && !seen(n) && !near(n, 5)) { n.hide(off); if (!off) n.tp(aunt.p); } if (n.gone) return;
    if (!n._seat && !n.go) { if (hyp(n.x - aunt.p.x, n.z - aunt.p.z) > .5) n._go({ x: aunt.p.x, y: aunt.p.y, z: aunt.p.z }, { r: .15 }); else if (!n.conv && !(n.holdT > 0)) n.aim = { yaw: aunt.yaw }; } if ((aunt.t -= 1) > 0) return; aunt.t = R2(5, 9); const b = B();
    if (near(n, 4.2, 1) && M.sees(n, b.x, b.y + 1.4, b.z, 6) && !(aunt.hi > M.t) && !busyTalk()) { aunt.hi = M.t + 140; n.glance(BY.player, 4); bark(n, 'auntHi', { direct: true }); } else if (!n.act && !n.conv && !n._seat && rnd() < .5) n._play(pick(['phone', 'idle2', 'wash']), { loop: true, dur: R2(3, 7) });
  }

  /* ================================================================ 10. one person by name */
  const names = new Map(); M.person = function (name) {
    const r = names.get(name); if (r) return r.n; if (name === aunt.name) { if (!aunt.n || aunt.n.removed) auntTick(); return aunt.n; } for (const n of M.all) if (n.name === name && !n.isDouble && !n.removed) return n; const g = BY.guards && BY.guards.list && BY.guards.list.find(q => q.name === name); if (g) return g.npc || null;
    const s = STORY[name]; if (!s || (s.guard ? BY.guards : BY.story && BY.story.residents) || !BY.nav || !BY.nav.ready) return null; const d = doorOf(s.no), q = d ? d.out : B(); return M.spawn(Object.assign({ name, persist: true, ai: 'idle' }, s, { x: q.x, y: q.y, z: q.z, ry: BY.ryOf((q.yaw || 0) + PI) }));
  };

  /* ================================================================ 11. system */
  const add = r => { Object.assign(r, { friend: 0, grudge: 0, met: false, in: true, rest: 0, away: 0, wash: null, hung: null, n_: 0, owl: r.hobby === 'night' && r.char !== 'gang' || r.char === 'sleepy' && r.k % 3 === 0 }); C.residents.push(r); names.set(r.name, r); };
  function init() {
    C.ready = true; C.scan(); const real = q => BY.rt.doors.has('door_' + q.no) ? 0 : 1, taken = { 217: 1, 111: 1, 112: 1, 113: 1, 211: 1, 311: 1, 316: 1 }; let id = 0;
    for (const f of [1, 2, 3]) {                                                /* two to a room ; rooms that can be entered first */
      const l = PL.rooms.filter(q => q.floor === f && !taken[q.no] && !q.name && !q.accessible).sort((a, b) => real(a) - real(b) || (a.no * 7919 % 101) - (b.no * 7919 % 101)), m = l.filter(q => !real(q)).length; if (!l.length) continue;
      PEOPLE[f].forEach((s, i) => { const [name, char, hobby] = s.split(' '), q = i < m * 2 ? l[i % m] : l[(i - m) % l.length]; add({ id: 'r' + id, k: id++, name, char, hobby, no: q.no, seed: 300 + id * 37 }); });
    }
    const den = room(316) || PL.rooms.find(q => q.floor === 3); GANGS.forEach(([name, seed], k) => add({ id: 'g' + k, k, name, char: 'gang', hobby: 'night', no: den.no, seed }));
    for (const r of C.residents) {
      const g = r.char === 'gang', n = r.n = M.spawn({ id: 'res_' + r.id, name: r.name, role: 'student', seed: r.seed, persist: true, hidden: true, ai: g ? 'rival' : 'ambient', team: g ? 'slipper' : null, hp: g ? r.k ? 90 : 130 : 100, glasses: /眼鏡|學霸|小高/.test(r.name) || undefined, x: 0, y: 0, z: 30, outfit: g ? GFIT[r.k] : undefined, mask: g ? r.k === 3 : undefined, ...LOOK[r.name] });
      n.resident = r; n.title = g ? '藍白拖' : '同學'; n.shy = r.char === 'shy'; n.keys = D => D.id === 'door_' + r.no; if (g) n.weapon = 'slipper'; r.brain = n.brain = new Brain(r);
    }
    C.need = true;
  }
  const fresh = r => { r.friend = r.grudge = r.n_ = r.away = r.rest = 0; r.met = r.said = r.guest = false; r.in = true; r.wash = r.hung = r.asked = r.clean = null; r.tail = r.t1 = r.stare = r.tried = 0; for (const k in r) if (/^[a-z]+T$/.test(k)) r[k] = 0; const n = r.n; n._ta = n.doze = false; n.title = r.char === 'gang' ? '藍白拖' : '同學'; };
  const know = (r, o) => { r.met = !!o[0]; r.friend = o[1] || 0; r.grudge = o[2] || 0; if (r.met) r.n.title = r.name; };
  const q0 = new URLSearchParams(location.search).get('crowd'); if (q0 !== null && isFinite(+q0)) C.max = +q0; let t1 = 0, t2 = 0, k2 = 0, early = null;
  G.system('crowd', 41, {
    always: true,
    reset() {
      for (const c of convs.slice()) endConv(c); W.meet = null; C.alarm = null; C.roll = false; C.over = 0; C.mem = {}; barkT = gangT = showT = C.gT = C.wT = C.loan = 0; for (const r of C.residents) { r.brain.stop(); r.brain.sh = null; r.n.hide(true); fresh(r); } if (aunt.n && !aunt.n.removed) aunt.n.remove(); aunt.n = null; aunt.hi = 0;
      for (const u of BY.rt.uses) u._q = u._who = null; for (const u of W.rails.concat(W.calls, W.court, W.talks)) u._who = null; for (const D of BY.rt.doors.values()) D.inside = null; early = null; C.need = true;
    },
    save() { const p = {}, m = {}; for (const r of C.residents) if (r.met || r.friend || r.grudge > .5) p[r.name] = [r.met ? 1 : 0, +r.friend.toFixed(1), +r.grudge.toFixed(1)]; for (const k in C.mem) m[k] = [C.mem[k].n, Math.round(M.t - C.mem[k].t)]; return { p, m }; },
    load(o) { if (!o) return; const p = o.p || {}; if (C.ready) for (const k in p) { const r = names.get(k); if (r) know(r, p[k]); } else early = p; for (const k in o.m || {}) C.mem[k] = { n: o.m[k][0], t: M.t - o.m[k][1], told: true }; C.need = true; },
    update(dt, dr) {
      if (!BY.nav || !BY.nav.ready || M.frozen) return; if (G.state === 'title') dt = Math.min(dr, .05); if (dt <= 0) return; const a = performance.now();
      if (!C.ready) { init(); if (early) for (const k in early) { const r = names.get(k); if (r) know(r, early[k]); } early = null; } if (C.need) { C.need = false; C.settle(); } convTick(dt);
      if ((t1 -= dt) <= 0) { t1 = .25; if (G.state === 'play') watch(.25); }
      if ((t2 -= dt) <= 0) { t2 = 1; balance(); auntTick(); if (G.state !== 'dead') { k2++; if (k2 % 3 === 0) smallTalk(); manners(); } } C.stats.ms = (C.stats.ms || 0) * .95 + (performance.now() - a) * .05;
    }
  });
  C.debug = () => C.residents.map(r => r.name + ' ' + r.no + ' ' + (r.in ? r.away ? 'away' + r.away.toFixed(1) : 'in' : (r.brain.act || '-') + '/' + r.n.state + r.n.lod + ' ' + r.n.x.toFixed(1) + ',' + r.n.y.toFixed(1) + ',' + r.n.z.toFixed(1)));
})();
