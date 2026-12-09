// 手搖大亨：遊戲邏輯（純計算，不碰畫面）。瀏覽器是 window.Boba，node 測試用 require。
(function(root){
'use strict';

// ───────── 小工具 ─────────
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const r1=v=>Math.round(v*10)/10;
function rngNext(S){ // mulberry32，狀態存在存檔裡
  let t=(S.rng=(S.rng+0x6D2B79F5)|0);
  t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
}
const rnd=(S,a,b)=>a+(b-a)*rngNext(S);
const pick=(S,arr)=>arr[Math.floor(rngNext(S)*arr.length)];
function wpick(S,obj){let tot=0;for(const k in obj)tot+=obj[k];let x=rngNext(S)*tot;for(const k in obj){x-=obj[k];if(x<=0)return k}return Object.keys(obj)[0]}
const hashStr=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

// ───────── 資料 ─────────
// 地段：客群比例、每小時人潮（0–23 時）、租金
const AREAS={
  res:{name:'住宅區',rent:300,traffic:1.0,weekend:1.2,
    desc:'巷子裡都是公寓和老社區，早上有人買早餐、傍晚有人散步。客人不算多，但很穩，熟客會一直回來。',
    mix:{mom:.26,old:.2,kid:.18,stu:.14,sal:.14,hip:.08},
    curve:[2,1,1,1,2,6,14,22,20,12,10,11,14,12,11,14,18,22,24,22,18,12,6,3]},
  biz:{name:'商業區',rent:650,traffic:1.35,weekend:.8,
    desc:'辦公大樓和百貨公司林立，中午和下班時間人潮洶湧。上班族和 OL 不太在意價錢，但很在意排隊要等多久。',
    mix:{sal:.3,ol:.28,hip:.22,stu:.12,mom:.08},
    curve:[3,2,1,1,1,2,6,14,18,14,13,20,28,24,14,12,14,22,26,22,16,12,8,5]},
  ind:{name:'工業區',rent:250,traffic:.9,weekend:.65,
    desc:'旁邊是工廠和工地，換班時間一大群人一起出來。工人大哥喜歡甜一點、份量大的，晚班也有人要喝。',
    mix:{wrk:.46,sal:.16,ol:.08,old:.12,mom:.1,hip:.08},
    curve:[6,4,3,3,4,10,22,20,10,8,9,12,24,16,10,10,14,24,18,10,8,8,10,8]},
  edu:{name:'文教區',rent:420,traffic:1.1,weekend:.55,
    desc:'學校和補習班一條街，上學、午休、放學三個尖峰。學生喜歡甜的、有料的，零用錢有限，太貴就不買。',
    mix:{stu:.44,kid:.22,mom:.1,sal:.1,old:.06,hip:.08},
    curve:[1,1,0,0,1,3,14,26,8,6,8,14,22,12,8,10,26,30,22,18,16,12,4,2]},
};
// 客群：理想甜／酸、可接受的苦／酒、喜歡的材料類、預算、一次買幾杯、耐心（遊戲分鐘）、外觀
const GROUPS={
  kid:{name:'小朋友',sw:22,so:6,bi:3,al:0,likes:['T','D'],budget:35,cups:[.8,.2],pat:12,hot:.7,col:'#ffb347',h:.7},
  stu:{name:'學生',sw:19,so:8,bi:5,al:0,likes:['T','F'],budget:45,cups:[.6,.3,.1],pat:15,hot:.8,col:'#4a90d9',h:.9},
  ol:{name:'OL 小姐',sw:11,so:11,bi:7,al:3,likes:['F','H'],budget:68,cups:[.7,.25,.05],pat:14,hot:1,col:'#e46aa0',h:.95},
  sal:{name:'上班族',sw:9,so:7,bi:13,al:4,likes:['coffee','tea'],budget:62,cups:[.5,.25,.15,.1],pat:10,hot:1,col:'#3b4a6b',h:1},
  mom:{name:'家庭主婦',sw:12,so:8,bi:6,al:0,likes:['V','F'],budget:50,cups:[.4,.25,.2,.15],pat:20,hot:1.2,col:'#9a6ad1',h:.95},
  old:{name:'老人家',sw:8,so:5,bi:9,al:2,likes:['H','T'],budget:40,cups:[.85,.15],pat:25,hot:1.8,col:'#8a8a8a',h:.9},
  wrk:{name:'工人大哥',sw:18,so:6,bi:8,al:8,likes:['L','D'],budget:45,cups:[.5,.3,.2],pat:12,hot:.9,col:'#d9822b',h:1.05},
  hip:{name:'潮男潮女',sw:14,so:10,bi:5,al:8,likes:['L','F'],budget:80,cups:[.7,.3],pat:15,hot:.6,col:'#1fb5a8',h:1},
};
// 材料：類別 F 水果 V 蔬菜 T 配料 D 甜乳 H 花草 L 酒；口味是 100% 時的強度；cost 每杯用到 100% 時的成本；lv 幾級店開放
const INGS=[
  ['lemon','檸檬','F',8,2,44,1,0,1,'#f4e04d','酸味很重，一點點就能讓飲料變清爽。OL 和學生都愛，但不要跟鮮奶放在一起。'],
  ['orange','柳橙','F',10,12,18,0,0,1,'#ffa23a','酸甜剛好，什麼茶都配得上，是最不會出錯的水果。'],
  ['grape','葡萄','F',12,20,10,1,0,1,'#7b4fa0','甜中帶一點澀，顏色漂亮，配紅茶或做冰沙都好。'],
  ['straw','草莓','F',14,20,12,0,0,1,'#ff5a6e','香甜可愛，女生和小朋友的最愛，配鮮奶或雪泡很受歡迎。'],
  ['melon','西瓜','F',8,18,3,0,0,1,'#ff6b6b','水分多、清涼解渴，夏天賣得特別好，熱的就不太對了。'],
  ['pine','鳳梨','F',10,16,16,0,0,1,'#f7c948','酸甜帶香氣，可是跟奶類放一起會變苦。'],
  ['apple','青蘋果','F',10,14,16,0,0,1,'#8cd45a','清脆的酸甜，配綠茶最對味。'],
  ['passion','百香果','F',12,10,34,0,0,1,'#e8a33d','香氣非常強，酸度高，配綠茶是經典。'],
  ['kiwi','奇異果','F',12,10,26,0,0,1,'#7cb342','酸酸的綠色果肉，不適合跟奶類一起。'],
  ['banana','香蕉','F',8,26,0,0,0,1,'#ffe066','綿密香甜，跟鮮奶、可可是好朋友。'],
  ['kumquat','金桔','F',8,6,38,2,0,1,'#ffb020','酸香，熱飲冷飲都好，老人家說可以顧喉嚨。'],
  ['grapefruit','葡萄柚','F',12,8,26,8,0,2,'#ff8f70','酸中帶苦，大人的味道，上班族比較喜歡。'],
  ['mango','芒果','F',16,32,6,0,0,2,'#ffb400','濃郁香甜，做冰沙一流，夏天的明星。'],
  ['peach','水蜜桃','F',16,28,6,0,0,3,'#ffb5a7','香氣柔和，OL 最愛，配烏龍或花茶很優雅。'],
  ['lychee','荔枝','F',18,34,4,0,0,3,'#f7d9e0','甜到不行的香氣，一點點就很夠。'],
  ['tomato','番茄','V',8,6,14,1,0,1,'#e8463b','酸酸鹹鹹的，健康取向，主婦會買單。'],
  ['carrot','胡蘿蔔','V',6,12,2,2,0,1,'#ff8c1a','甜甜的蔬菜味，配水果打成汁很健康。'],
  ['aloe','蘆薈','V',10,4,2,3,0,2,'#b8e0a0','清涼退火，口感滑嫩，配蜂蜜最好。'],
  ['ginger','生薑','V',6,2,2,14,0,1,'#d9b36c','辛辣暖身，冬天熱飲的祕密武器，夏天冰的就怪怪的。'],
  ['pearl','珍珠','T',8,12,0,0,0,2,'#5a3b2a','QQ 有嚼勁，搭甜甜的奶茶會大受學生歡迎。'],
  ['coco','椰果','T',6,10,2,0,0,1,'#f2f2e6','脆脆的口感，配水果茶清爽。'],
  ['jelly','仙草','T',6,4,0,10,0,1,'#2e2a26','微苦退火，配奶茶或熱飲都好，老人家喜歡。'],
  ['redbean','紅豆','T',8,26,0,0,0,1,'#8b2e3c','綿綿甜甜，配抹茶或鮮奶是經典。'],
  ['mungbean','綠豆','T',6,16,0,1,0,1,'#9cbf5a','消暑解熱，夏天做成冰沙很棒。'],
  ['taro','芋頭','T',10,18,0,0,0,1,'#b79ad6','香濃綿密，配鮮奶大家都喜歡。'],
  ['pudding','布丁','T',12,30,0,0,0,2,'#f6c453','滑嫩香甜，小朋友看到就走不動。'],
  ['aiyu','愛玉','T',8,4,2,0,0,2,'#f0e2a0','清清淡淡、Q 彈，配檸檬最對味。'],
  ['honey','蜂蜜','D',10,46,0,0,0,1,'#f4b400','天然的甜味，跟水果融合最好，很多祕方都少不了它。'],
  ['condensed','煉乳','D',8,42,0,0,0,1,'#f8ecd0','又甜又香濃，小朋友最愛，不要跟酸的放一起。'],
  ['milk','鮮奶','D',10,10,0,0,0,1,'#ffffff','香濃滑順，配茶、配配料都好，碰到酸的會結塊。'],
  ['yakult','養樂多','D',8,26,10,0,0,1,'#ff6f61','酸酸甜甜的乳酸菌，配綠茶就是人氣款。'],
  ['egg','雞蛋','D',6,4,0,0,0,1,'#ffe9a8','老派配方的靈魂，配蜂蜜很香，單喝會腥。'],
  ['cocoa','可可粉','D',10,6,0,18,0,1,'#6b3e26','濃濃巧克力味，配鮮奶或香蕉好喝。'],
  ['brown','黑糖','D',8,48,0,4,0,3,'#5c3317','焦香的甜，配珍珠鮮奶會大排長龍。'],
  ['jasmine','茉莉花','H',10,2,0,3,0,1,'#f5f5dc','清香淡雅，配綠茶加分。'],
  ['chrys','菊花','H',8,2,0,6,0,1,'#f6d743','退火清熱，熱的喝最好，老人家最愛。'],
  ['roselle','洛神花','H',10,4,30,2,0,2,'#a4133c','酸酸的紅色花茶，冷熱都好喝。'],
  ['mint','薄荷','H',8,0,0,2,0,1,'#5fd38d','冰涼的香氣，夏天加一點很提神。'],
  ['osman','桂花','H',14,6,0,1,0,3,'#f2a93b','香氣迷人，配烏龍是高雅的一杯。'],
  ['wine','紅酒','L',20,8,10,6,30,3,'#7a1f3d','微醺的果香，大人限定，小朋友絕對不能賣。'],
  ['brandy','白蘭地','L',26,4,2,4,46,4,'#b5651d','烈酒，一點點就很夠，只有大人喝。'],
  ['umeshu','梅酒','L',18,20,10,0,22,4,'#c9d36a','酸甜的梅子酒，配綠茶很受潮人歡迎。'],
].map(a=>({id:a[0],name:a[1],cat:a[2],cost:a[3],sw:a[4],so:a[5],bi:a[6],al:a[7],lv:a[8],col:a[9],desc:a[10]}));
const ING=Object.fromEntries(INGS.map(i=>[i.id,i]));
const CATS={F:'水果',V:'蔬菜',T:'配料',D:'甜乳',H:'花草',L:'酒'};
// 茶底：buy 要到道具店買才能用
const TEAS={
  none:{name:'不加茶',kind:'none',sw:0,bi:0,cost:0},
  green:{name:'綠茶',kind:'tea',sw:0,bi:12,cost:3,col:'#b9d77a'},
  black:{name:'紅茶',kind:'tea',sw:1,bi:14,cost:3,col:'#c2541e'},
  oolong:{name:'烏龍',kind:'tea',sw:0,bi:16,cost:4,col:'#a86c2c',buy:6000,lv:1},
  milktea:{name:'奶茶',kind:'milk',sw:8,bi:9,cost:5,col:'#d9b48f',buy:9000,lv:1},
  coffee:{name:'咖啡',kind:'coffee',sw:0,bi:26,cost:7,col:'#4b2e1e',buy:12000,lv:1},
  matcha:{name:'抹茶',kind:'matcha',sw:2,bi:18,cost:7,col:'#5f9e3f',buy:15000,lv:2},
};
const BASES={
  ice:{name:'冰水',temp:'cold',cost:0,col:'#cfeeff'},
  hot:{name:'熱水',temp:'hot',cost:0,col:'#ffd9c2'},
  slush:{name:'冰沙',temp:'cold',cost:3,col:'#e6f7ff',buy:15000,lv:1},
  foam:{name:'雪泡',temp:'cold',cost:4,col:'#fff7e6',buy:18000,lv:2},
};
// 月份：熱飲比例、水果加成、說明（台灣的天氣）
const MONTHS=[
  {hot:.55,fruit:0,t:14,desc:'一年剛開始，寒流一波接一波，熱飲大賣。'},
  {hot:.5,fruit:0,t:15,desc:'過年發紅包，大家手頭寬裕，熱熱的飲料最溫暖。'},
  {hot:.3,fruit:0,t:19,desc:'天氣忽冷忽熱，冷熱飲都有人買。'},
  {hot:.22,fruit:.1,t:23,desc:'春暖花開，冰飲慢慢回來了。'},
  {hot:.1,fruit:.2,t:27,desc:'梅雨季，下雨天客人少，放晴就是冰飲的天下。'},
  {hot:.05,fruit:.3,t:30,desc:'開始熱了，冰涼的飲料大受歡迎。'},
  {hot:.03,fruit:.5,t:32,desc:'暑假酷熱，水果類飲料熱賣，小心颱風。'},
  {hot:.03,fruit:.5,t:32,desc:'一年最熱的時候，冰沙和果汁供不應求。'},
  {hot:.06,fruit:.3,t:30,desc:'秋老虎還在發威，冷飲少不了。'},
  {hot:.14,fruit:.1,t:27,desc:'早晚開始有點涼，冷飲還是主力。'},
  {hot:.28,fruit:0,t:23,desc:'東北季風來了，偶爾喝點熱的也不錯。'},
  {hot:.45,fruit:0,t:18,desc:'冬至吃湯圓，熱飲越來越好賣。'},
];
const SOLAR=['小寒','大寒','立春','雨水','驚蟄','春分','清明','穀雨','立夏','小滿','芒種','夏至','小暑','大暑','立秋','處暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
const WEEK=['一','二','三','四','五','六','日'];
const WEATHER={
  sun:{name:'晴天',ico:'☀️',traffic:1,hot:-.06},
  cloud:{name:'多雲',ico:'⛅',traffic:1,hot:0},
  over:{name:'陰天',ico:'☁️',traffic:.92,hot:.04},
  rain:{name:'下雨',ico:'🌧️',traffic:.66,hot:.1},
  storm:{name:'大雷雨',ico:'⛈️',traffic:.42,hot:.08},
  cold:{name:'寒流',ico:'🥶',traffic:.82,hot:.3},
  typhoon:{name:'颱風',ico:'🌀',traffic:.12,hot:0},
};
function weatherOdds(m){
  if(m<=1||m===11)return{sun:3,cloud:3,over:3,rain:2,cold:2};
  if(m<=3)return{sun:3,cloud:3,over:2,rain:3};
  if(m===4)return{sun:2,cloud:2,over:2,rain:5,storm:1};
  if(m<=8)return{sun:6,cloud:3,over:1,rain:1,storm:2,typhoon:m>=6?.35:0};
  return{sun:4,cloud:3,over:2,rain:2};
}
const DEADLINES={
  none:{name:'無限',months:0,desc:'完全沒有壓力，想開多久就開多久。'},
  year:{name:'一年',months:12,desc:'時間充裕，一年內成為街上第一名的飲料店。'},
  half:{name:'半年',months:6,desc:'普通難度，六個月內成為第一名。'},
  season:{name:'一季',months:3,desc:'幾乎不可能的任務！三個月內打敗所有對手。結算資產會上線上排行榜。'},
};
// 店面等級：上架數、配方庫、員工數、升級費、升級目標（近 30 天）
const LEVELS=[
  null,
  {menu:15,store:30,staff:4,fee:20000,need:{cash:80000,rating:72,cups:5000,rank:4,clean:70,rev:230000,fame:40}},
  {menu:20,store:40,staff:5,fee:45000,need:{cash:200000,rating:79,cups:8000,rank:2,clean:80,rev:380000,fame:85}},
  {menu:25,store:50,staff:7,fee:70000,need:{cash:400000,rating:85,cups:12000,rank:1,clean:88,rev:600000,fame:140}},
  {menu:30,store:60,staff:9,fee:0,need:null},
];
const NEED_NAMES={cash:'總資金',rating:'顧客評價',cups:'月銷售（杯）',rank:'雜誌排名',clean:'清潔度',rev:'月營業額',fame:'知名度'};
// 三個崗位
const STATIONS={
  order:{name:'點單・配料',base:1.25,stat:['int','dex'],desc:'聽懂客人要什麼、把材料配好。智力高比較不會配錯。'},
  shake:{name:'搖杯・調味',base:1.55,stat:['str','dex'],desc:'用力搖、調甜度冰塊。力量和靈巧決定速度。'},
  pack:{name:'封裝・收銀',base:1.05,stat:['dex','int'],desc:'封膜、裝袋、收錢。智力低容易找錯錢。'},
};
const STATS={dex:'靈巧',str:'力量',int:'智力',cha:'魅力',tal:'口才',kin:'親和'};
// 應徵者（原創角色）：性別、年齡、經歷、自傳、能力、外觀
const STAFF_POOL=[
  ['qing','林小晴','女',18,'手搖店工讀生','從高一就在飲料店打工，搖杯搖到手臂比男生還壯。笑起來眼睛會瞇成一條線，客人都說看到我心情就好。',{dex:3,str:2,int:1.5,cha:3,tal:2.5,kin:4},{hair:'pony',hc:'#3b2a20',skin:'#ffe0c4',eye:'smile'}],
  ['kai','阿凱','男',22,'剛退伍','當兵兩年練出一身肌肉，力氣大、做事快，就是講話比較直。想存錢開自己的店。',{dex:2,str:4.5,int:1.5,cha:2,tal:1,kin:2},{hair:'buzz',hc:'#1a1a1a',skin:'#e9b98f',eye:'dot'}],
  ['meiyu','陳美玉','女',35,'前銀行行員','在銀行數了十年的錢，一塊錢都不會算錯。小孩上小學了，想找份離家近的工作。',{dex:2,str:1,int:4.5,cha:2,tal:2.5,kin:3},{hair:'bob',hc:'#2a1d18',skin:'#ffe3cc',eye:'dot',glasses:1}],
  ['hao','黃志豪','男',19,'熱舞社社長','搖杯就像跳舞，節奏感很重要！我可以邊搖邊轉圈，保證客人看得目不轉睛。',{dex:4,str:2.5,int:1,cha:4,tal:3,kin:2},{hair:'spike',hc:'#c86b1f',skin:'#f2c9a0',eye:'smile'}],
  ['jiao','吳阿嬌','女',52,'菜市場攤販','在市場賣了二十年的菜，哪個客人要什麼，看一眼就知道。嗓門大、人緣好。',{dex:2,str:2.5,int:2,cha:1.5,tal:4.5,kin:4.5},{hair:'perm',hc:'#4a3a35',skin:'#f0c8a0',eye:'smile'}],
  ['shuwei','張書維','男',24,'研究所學生','念化學的，對飲料的比例很有研究。動作有點慢，但從來不會配錯。',{dex:1.5,str:1,int:4.5,cha:1.5,tal:1.5,kin:2},{hair:'messy',hc:'#222',skin:'#ffe6d0',eye:'dot',glasses:1}],
  ['xiaomi','小米','女',20,'網拍模特兒','我只要站在櫃台，路過的人就會停下來。雖然常常忘記客人點什麼……',{dex:2,str:1,int:1,cha:5,tal:3,kin:2.5},{hair:'long',hc:'#a0522d',skin:'#fff0e0',eye:'wink'}],
  ['dashan','王大山','男',40,'搬家公司','扛冰箱上五樓都不喘，搖飲料算什麼？就是手指頭粗了點。',{dex:1,str:5,int:1,cha:1,tal:1.5,kin:2.5},{hair:'bald',hc:'#333',skin:'#d9a57a',eye:'dot',beard:1}],
  ['peishan','李佩珊','女',26,'前空服員','飛了五年國際線，再難搞的客人我都能笑著服務。要求的待遇也比較高。',{dex:3,str:2,int:3,cha:4,tal:4,kin:4.5},{hair:'bun',hc:'#1f1410',skin:'#ffe8d6',eye:'smile'}],
  ['adi','蔡阿弟','男',16,'國中剛畢業','什麼都不會，但什麼都想學！薪水給少一點沒關係，拜託讓我試試看。',{dex:1,str:1.5,int:1,cha:1.5,tal:1,kin:2},{hair:'cap',hc:'#222',skin:'#f5d0a9',eye:'dot',cap:'#e63946'}],
  ['yating','許雅婷','女',23,'酒吧調酒師','調了三年酒，手快到客人看不清楚。比例抓得準，任何配方交給我都沒問題。',{dex:5,str:2,int:2.5,cha:3,tal:2,kin:2},{hair:'twin',hc:'#6a2c70',skin:'#fde3cf',eye:'dot'}],
  ['zheng','鄭老師','男',63,'退休國文老師','教了一輩子書，喜歡跟年輕人聊天。手腳慢了，但說起話來客人都聽得入迷。',{dex:1,str:1,int:4,cha:2,tal:4.5,kin:3.5},{hair:'gray',hc:'#cfcfcf',skin:'#f0caa5',eye:'dot',glasses:1}],
  ['yizhen','周宜蓁','女',28,'甜點師','做了五年甜點，手很巧，對甜度特別敏感。想換個環境，學學飲料。',{dex:4,str:1.5,int:3,cha:2.5,tal:2,kin:3},{hair:'short',hc:'#5b3a29',skin:'#ffe6d5',eye:'smile'}],
  ['pang','劉胖','男',30,'外送員','騎車送了幾千杯飲料，終於想自己做做看。體力好、動作快，常常偷喝試喝杯。',{dex:3.5,str:3.5,int:1.5,cha:1.5,tal:2.5,kin:3},{hair:'cap',hc:'#222',skin:'#e8b48a',eye:'smile',cap:'#2a9d8f',round:1}],
  ['mingzhe','江明哲','男',21,'籃球校隊','打球的人體力最好！學妹們說只要我在，她們就會天天來買。',{dex:2.5,str:4,int:1.5,cha:4,tal:2,kin:2.5},{hair:'spike',hc:'#111',skin:'#d9a07a',eye:'dot'}],
  ['xiaomei','謝小美','女',17,'高職餐飲科','學校教過飲料調製，現在只差實戰經驗。老師說我很有天分，學什麼都快。',{dex:2.5,str:2,int:2.5,cha:2.5,tal:2,kin:3},{hair:'pony',hc:'#7a4b2a',skin:'#ffe4cc',eye:'smile'},1.6],
  ['ahua','阿華','男',34,'夜市攤販','在夜市叫賣十年，聲音宏亮，算錢超快。晚上不睡也沒關係。',{dex:3,str:3,int:3,cha:2,tal:3.5,kin:2.5},{hair:'messy',hc:'#2b1b12',skin:'#d9a57a',eye:'dot'}],
  ['nana','奈奈','女',21,'日文系交換生','從京都來台灣念書，很喜歡台灣的手搖飲！說話輕聲細語，客人都覺得很療癒。',{dex:2.5,str:1.5,int:3,cha:3.5,tal:2,kin:4},{hair:'long',hc:'#1b1b1b',skin:'#fff1e6',eye:'smile'}],
].map(a=>({id:a[0],name:a[1],sex:a[2],age:a[3],job:a[4],bio:a[5],stats:a[6],look:a[7],talent:a[8]||1,
  wage:Math.round((180+Object.values(a[6]).reduce((s,v)=>s+v,0)*38)/10)*10}));
// 道具店：特殊道具（每天上架 5 種）
const ITEMS=[
  ['gum','手速口香糖',700,'b3','dex','嚼一嚼手指變靈活，三天內靈巧上升。'],
  ['soy','大力豆漿',700,'b3','str','喝了渾身是勁，三天內力量上升。'],
  ['candy','聰明糖',700,'b3','int','吃了腦袋清楚，三天內智力上升。'],
  ['gel','閃亮髮蠟',700,'b3','cha','抓個帥氣髮型，三天內魅力上升。'],
  ['throat','潤喉糖',700,'b3','tal','聲音變好聽，三天內口才上升。'],
  ['smile','微笑貼紙',700,'b3','kin','貼在名牌上提醒自己微笑，三天內親和上升。'],
  ['finger','指尖操教材',1500,'p','dex','每天練十分鐘，靈巧永久上升。'],
  ['dumbbell','啞鈴組',1500,'p','str','重量訓練，力量永久上升。'],
  ['book','速讀課本',1500,'p','int','讀完腦筋更好，智力永久上升。'],
  ['style','造型課',1500,'p','cha','學會打扮自己，魅力永久上升。'],
  ['speech','說話課',1500,'p','tal','說話更有說服力，口才永久上升。'],
  ['service','服務禮儀課',1500,'p','kin','學會貼心服務，親和永久上升。'],
  ['mask','提神眼罩',1500,'rest',null,'睡一下就像睡飽八小時，疲勞立刻歸零。'],
  ['band','耐力護腕',3000,'tough',null,'戴上之後比較不容易累（永久）。'],
  ['cape','超人披風',6000,'all3',null,'披上就變超人！三天內所有能力全滿。'],
  ['seminar','潛能講座',3000,'talent',null,'激發潛能，之後學東西快一倍（永久）。'],
  ['scent','招客香氛機',5000,'shop',null,'放在門口飄出香味，七天內路過的人變多。'],
  ['cat','招財貓',20000,'shop',null,'擺在櫃台招財進寶，每杯利潤永久多一成。'],
  ['charm','平安符',30000,'shop',null,'廟裡求來的，三十天內避開火災、小偷等意外。'],
  ['plaque','金字招牌',60000,'shop',null,'掛上去就是老字號，評價和知名度大大上升。'],
].map(a=>({id:a[0],name:a[1],price:a[2],kind:a[3],stat:a[4],desc:a[5]}));
const ITEM=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
// 設備：每個崗位 3 階
const EQUIP={
  order:[{name:'調配台',price:6000},{name:'不鏽鋼調配台',price:16000},{name:'自動定量機',price:38000}],
  shake:[{name:'手搖杯架',price:6000},{name:'電動搖搖機',price:18000},{name:'雙杯搖搖機',price:42000}],
  pack:[{name:'手壓封口器',price:5000},{name:'半自動封口機',price:14000},{name:'全自動封口機',price:34000}],
  cash:[{name:'機械收銀機',price:4000},{name:'電子收銀機',price:12000},{name:'POS 收銀系統',price:30000}],
};
const EQUIP_NAMES={order:'調配設備',shake:'搖杯設備',pack:'封膜設備',cash:'收銀設備'};
const EQ_SPEED=[1,1.25,1.5,1.8];
const UNIFORMS=[
  {id:'red',name:'熱情紅背心',price:4000,mod:{cha:1,dex:.5,str:.5,int:-.5},col:'#e63946'},
  {id:'sport',name:'運動休閒服',price:4000,mod:{dex:.5,str:.5,int:.5,cha:-.5},col:'#2a9d8f'},
  {id:'apron',name:'清新圍裙裝',price:4000,mod:{tal:.5,kin:.5,int:.5,dex:-.5},col:'#f4a261'},
];
const MGMT={
  maint:{name:'維護',fee:100,desc:'定期保養設備，防止設備損毀。'},
  clean:{name:'清潔',fee:100,desc:'請清潔公司打掃，維持店內清潔品質。'},
  fire:{name:'消防',fee:150,desc:'購置消防滅火設施，防止火災意外發生。'},
  guard:{name:'保全',fee:150,desc:'購置保全防盜設施，防止盜賊小偷來襲。'},
};
const ADS=[
  {id:'flyer',name:'街頭發傳單',price:1500,days:1,traffic:.2,visit:0,fame:1,desc:'請工讀生在路口發傳單，今天路人多兩成。'},
  {id:'taste',name:'免費試喝活動',price:3000,days:1,traffic:0,visit:.08,fame:2,desc:'門口擺試喝杯，今天路過的人比較願意進來。'},
  {id:'bus',name:'公車車體廣告',price:8000,days:3,traffic:.3,visit:.02,fame:6,desc:'公車載著你的店名跑遍全市，三天內人潮變多。'},
  {id:'tv',name:'電視廣告',price:28000,days:7,traffic:.45,visit:.04,fame:25,desc:'在晚間新聞前播出，一週內人潮大增，知名度暴漲。'},
];
const RIVALS=[
  {name:'茶語時光',base:260,g:.09},{name:'冰果室阿財',base:330,g:.06},{name:'Q 彈本舖',base:400,g:.07},
  {name:'綠野茶屋',base:470,g:.06},{name:'鮮搖站',base:540,g:.08},
];
// 隱藏配方：十二星座系列（兩種材料＋看茶底決定系列）與經典特調
const ZODIAC=[
  ['牡羊座','passion','yakult'],['金牛座','mango','milk'],['雙子座','orange','grapefruit'],['巨蟹座','pine','coco'],
  ['獅子座','kumquat','honey'],['處女座','peach','jasmine'],['天秤座','apple','roselle'],['天蠍座','grape','jelly'],
  ['射手座','kiwi','aiyu'],['摩羯座','banana','cocoa'],['水瓶座','melon','mint'],['雙魚座','lychee','coco'],
];
const SPECIALS=[ // [名稱, 材料(全部要有且只有這些), 茶, 底(null=冰水或熱水都可)]
  ['檸檬紅茶',['lemon'],'black',null],['柳橙綠茶',['orange'],'green',null],['蜂蜜檸檬',['lemon','honey'],'none',null],
  ['珍珠奶茶',['pearl'],'milktea',null],['黑糖珍珠鮮奶',['pearl','brown','milk'],'none',null],['多多綠茶',['yakult'],'green',null],
  ['百香綠茶',['passion'],'green',null],['金桔檸檬',['kumquat','lemon'],'none',null],['老派蛋蜜汁',['egg','honey','lemon'],'none','ice'],
  ['芋頭鮮奶',['taro','milk'],'none',null],['仙草凍奶茶',['jelly'],'milktea',null],['黑糖薑母茶',['ginger','brown'],'none','hot'],
  ['紅豆抹茶拿鐵',['redbean','milk'],'matcha',null],['芒果冰沙',['mango'],'none','slush'],['綠豆沙',['mungbean'],'none','slush'],
  ['草莓雪泡',['straw','condensed'],'none','foam'],['香蕉牛奶',['banana','milk'],'none',null],['蘆薈蜂蜜',['aloe','honey'],'none',null],
  ['桂花烏龍',['osman'],'oolong',null],['水蜜桃烏龍',['peach'],'oolong',null],['洛神花茶',['roselle'],'none',null],
  ['菊花茶',['chrys'],'none','hot'],['薄荷檸檬',['mint','lemon'],'none',null],['桑格利亞',['wine','orange','apple'],'none','ice'],
  ['梅酒綠茶',['umeshu'],'green',null],['熱托迪',['brandy','lemon','honey'],'none','hot'],['布丁奶茶',['pudding'],'milktea',null],
  ['摩卡可可',['cocoa','milk'],'coffee',null],['愛玉檸檬',['aiyu','lemon'],'none',null],['葡萄柚綠茶',['grapefruit'],'green',null],
];
const STARTERS=[ // 開店就有的三款（內定配方）
  {ings:[{id:'lemon',r:100}],tea:'black',base:'ice',mix:{s:22,t:55,w:23},sugar:9,acid:0,price:35},
  {ings:[{id:'orange',r:100}],tea:'green',base:'ice',mix:{s:35,t:45,w:20},sugar:6,acid:0,price:35},
  {ings:[{id:'lemon',r:45},{id:'honey',r:55}],tea:'none',base:'ice',mix:{s:40,t:0,w:60},sugar:0,acid:0,price:40},
];

// ───────── 配方分析 ─────────
function seriesOf(tea,base){
  const k=TEAS[tea].kind;
  if(base==='slush')return'冰沙';if(base==='foam')return'雪泡';
  if(k==='tea')return'果茶';if(k==='milk')return'奶茶';if(k==='coffee')return'咖啡';if(k==='matcha')return'抹茶';
  return base==='hot'?'熱飲':'果汁';
}
function findSpecial(rc){
  const ids=rc.ings.map(i=>i.id).sort().join(','),ok=rc.ings.every(i=>i.r>=15);
  if(!ok)return null;
  for(const [name,a,b] of ZODIAC){
    if(ids===[a,b].sort().join(','))return{name:name+seriesOf(rc.tea,rc.base),zodiac:true};
  }
  for(const [name,list,tea,base] of SPECIALS){
    if(ids===[...list].sort().join(',')&&rc.tea===tea&&(!base||base===rc.base))return{name,zodiac:false};
  }
  return null;
}
function catOf(rc){
  if(rc.ings.some(i=>ING[i.id].cat==='L'))return'調酒';
  if(rc.base==='slush')return'冰沙';if(rc.base==='foam')return'雪泡';
  const k=TEAS[rc.tea].kind;
  if(k==='milk')return'奶茶';if(k==='coffee')return'咖啡';if(k==='tea'||k==='matcha')return'茶類';
  return rc.base==='hot'?'熱飲':'果汁';
}
function autoName(rc){
  const sp=findSpecial(rc);if(sp)return sp.name;
  const ns=[...rc.ings].sort((a,b)=>b.r-a.r).slice(0,2).map(i=>ING[i.id].name);
  const k=TEAS[rc.tea];let tail;
  if(rc.base==='slush')tail='冰沙';else if(rc.base==='foam')tail='雪泡';
  else if(k.kind!=='none')tail=k.name;else tail=rc.base==='hot'?'熱飲':'汁';
  return (rc.base==='hot'&&k.kind!=='none'?'熱':'')+ns.join('')+tail;
}
function analyze(rc){
  const s=rc.mix.s/100,t=rc.tea==='none'?0:rc.mix.t/100;
  const tea=TEAS[rc.tea],base=BASES[rc.base];
  let sw=0,so=0,bi=0,al=0,cost=0;
  for(const it of rc.ings){const g=ING[it.id],f=it.r/100*s;sw+=g.sw*f;so+=g.so*f;bi+=g.bi*f;al+=g.al*f;cost+=g.cost*f*2.2}
  sw+=tea.sw*t+rc.sugar*1.1;so+=rc.acid*1.1;bi+=tea.bi*t;
  cost+=tea.cost*t*2+base.cost+rc.sugar*.12+rc.acid*.12+3; // 3 元杯子封膜
  return{sw:r1(sw),so:r1(so),bi:r1(bi),al:r1(al),cost:Math.round(cost),temp:base.temp,cat:catOf(rc),special:findSpecial(rc),name:autoName(rc)};
}
// 兩兩搭配分數
const PAIR={FF:.5,FV:.2,FT:.2,FD:.2,FH:.5,FL:.8,VV:.3,VT:-.6,VD:-.3,VH:-.2,VL:-.3,TT:.3,TD:.7,TH:-.2,TL:-1,DD:.2,DH:.2,DL:.3,HH:.2,HL:.2,LL:-.6};
const TEA_PAIR={tea:{F:.5,V:-.4,T:.3,D:.2,H:.8,L:-.4},milk:{F:-.4,V:-.6,T:1.2,D:.4,H:-.2,L:-.4},coffee:{F:-.8,V:-1,T:.2,D:.8,H:-.3,L:.6},matcha:{F:-.3,V:-.5,T:.8,D:.8,H:.1,L:-.5}};
const SPECIFIC={'lemon|milk':-2.2,'condensed|lemon':-1.6,'kiwi|milk':-1.4,'milk|pine':-1.4,'condensed|pine':-1.2,'condensed|kiwi':-1.2,
  'condensed|tomato':-1.2,'milk|tomato':-1.2,'honey|lemon':.8,'egg|honey':1,'egg|lemon':.4,'milk|pearl':.8,'brown|pearl':1.2,'brown|milk':.8,
  'banana|milk':1,'banana|cocoa':.9,'cocoa|milk':.8,'milk|taro':1,'milk|redbean':.6,'mint|lemon':.6,'aiyu|lemon':1,'aloe|honey':.9,
  'apple|carrot':.6,'carrot|orange':.6,'tomato|carrot':.3,'ginger|brown':1.2,'chrys|honey':.4,'wine|orange':.6,'lemon|brandy':.4,
  'straw|condensed':.8,'straw|milk':.6,'mango|milk':.6,'passion|yakult':.6,'kumquat|lemon':.6,'coco|pine':.5,'jasmine|peach':.6,
  'grape|jelly':.3,'egg|tomato':-1,'egg|mint':-1,'ginger|melon':-1.5,'mint|cocoa':.4,'jelly|milk':.5};
function pairScore(a,b){
  const k=[a.id,b.id].sort().join('|');if(SPECIFIC[k]!==undefined)return SPECIFIC[k];
  const c=[a.cat,b.cat].sort((x,y)=>'FVTDHL'.indexOf(x)-'FVTDHL'.indexOf(y)).join('');
  return PAIR[c]??0;
}
// 對某客群的品質（0–10，不含隨機）。也回傳主要問題，給試喝評語用
function quality(rc,gid,an){
  an=an||analyze(rc);const g=GROUPS[gid],tea=TEAS[rc.tea],ings=rc.ings.map(i=>ING[i.id]);
  let h=6.4,why=[];
  for(let i=0;i<ings.length;i++)for(let j=i+1;j<ings.length;j++)h+=pairScore(ings[i],ings[j]);
  if(tea.kind!=='none')for(const x of ings){let v=TEA_PAIR[tea.kind][x.cat]||0;if(tea.kind==='milk'&&x.so>=20)v-=.6;if(x.id==='pearl'&&tea.kind==='milk')v+=.5;h+=v}
  if(rc.base==='hot'){for(const x of ings){if(x.id==='ginger'||x.id==='chrys'||x.cat==='H')h+=.6;else if(x.id==='melon'||x.id==='mint'||x.id==='coco'||x.id==='aiyu')h-=1;}}
  else{for(const x of ings)if(x.id==='ginger')h-=.8}
  if(rc.base==='slush'||rc.base==='foam'){for(const x of ings)h+=x.cat==='V'?-.5:x.cat==='F'||x.cat==='D'?.35:.1}
  if(ings.length===0)h-=4;
  if(ings.length>=2)h+=.25;
  if(an.special)h+=an.special.zodiac?1.3:1.1;
  h=clamp(h,0,10.5);
  if(h<5.2)why.push('mix');
  // 濃淡
  let pen=0;const s=rc.mix.s,liq=rc.mix.t+rc.mix.w;
  const lo=rc.base==='slush'||rc.base==='foam'?35:14,hi=rc.base==='slush'||rc.base==='foam'?75:65;
  if(s<lo){pen+=(lo-s)/5;why.push('thin')}if(s>hi){pen+=(s-hi)/5;why.push('thick')}
  if(liq<15&&rc.base!=='slush'&&rc.base!=='foam'){pen+=1;why.push('thick')}
  // 口味跟客群的距離
  const dsw=an.sw-g.sw;
  if(Math.abs(dsw)>4){pen+=(Math.abs(dsw)-4)/3.2;why.push(dsw>0?'sweet':'bland')}
  if(an.so-g.so>5){pen+=(an.so-g.so-5)/3;why.push('sour')}
  if(an.bi-g.bi>3){pen+=(an.bi-g.bi-3)/3;why.push('bitter')}
  if(an.al>.5&&g.al===0){pen+=5;why.push('kidalc')}else if(an.al-g.al>2){pen+=(an.al-g.al-2)/2.5;why.push('alc')}
  // 喜好
  let like=0;for(const c of g.likes){if(ings.some(x=>x.cat===c)||tea.kind===c)like+=.35}
  if(gid==='hip'&&(an.special||rc.base==='foam'))like+=.4;
  if(gid==='old'&&rc.base==='hot')like+=.4;
  const q=clamp(h-pen+Math.min(.8,like),0,10);
  return{q,why};
}
// 試喝評語：第一行是反應（看分數），第二行是原因（看問題）；配得太誇張會被吐槽
const REACT={
  wow:['我哈死這杯了！！','哇——！這什麼神仙飲料！','天上甘露啊～','好喝到想哭……','老闆，我要包十杯！'],
  good:['嗯！好喝！','不錯喝耶！','喔～滿好喝的。','這杯可以喔！','順口～'],
  meh:['嗯……還好啦。','普普通通。','喝得下去啦。','說不上來的感覺。'],
  yuck:['呃……這什麼味道。','我、我喝不完……','老闆你認真的嗎？','嗚，好怪。'],
  spit:['噗——！！','嘔！！','救命啊！！','這不是給人喝的吧！'],
};
const REASON={
  great:['而且味道調配得很適宜。','而且酸甜調得剛好！','而且味道正合我口味！','而且香氣好迷人。'],
  good:['味道還算搭配。','材料彼此很合。','口感很順。'],
  mix:['材料好像在打架。','這個組合太奇妙了。','味道搭不起來。'],
  thin:['只是太淡了，像在喝水。','味道淡了點。'],thick:['只是太濃了，喝不下去。','好稠，要加點水。'],
  sweet:['只是太甜了啦！','甜到喉嚨痛。'],bland:['只是不夠甜耶。','可以再甜一點嗎？'],
  sour:['只是好酸！口水一直流。','口感不錯，可是太酸了。'],bitter:['只是好苦……','苦味有點重。'],
  alc:['酒味太重了！','這是飲料還是酒啊？'],kidalc:['小朋友不能喝酒啦！！'],
};
// 太誇張的配法：吐槽（第一行），給玩家笑一下
function roast(rc,an){
  const share=id=>{const x=rc.ings.find(i=>i.id===id);return x?x.r/100*rc.mix.s:0};
  const ids=rc.ings.map(i=>i.id),has=id=>ids.includes(id);
  if(share('cocoa')>=35)return'老闆，你這是在賣水泥嗎？';
  if(has('milk')&&(has('lemon')||has('kiwi')||has('pine')))return'結、結塊了啦！！';
  if(has('egg')&&(has('tomato')||has('mint')))return'這是早餐還是飲料……';
  if(rc.ings.filter(i=>ING[i.id].cat==='V').reduce((s,i)=>s+i.r,0)>=80&&rc.mix.s>=40)return'我又不是兔子！';
  if(an.al>=8)return'老闆，你要把我灌醉喔？';
  if(rc.sugar>=18||an.sw>=40)return'螞蟻都要來排隊了！';
  if(rc.acid>=18||an.so>=40)return'牙齒要掉了啦！';
  if(rc.mix.s<=8&&rc.mix.t<=8)return'這是白開水吧？';
  if(rc.mix.s>=80)return'太濃了，用湯匙挖嗎？';
  return null;
}
function moodOf(score){return score>=9?'wow':score>=7?'good':score>=5?'meh':score>=3?'yuck':'spit'}
function commentFor(S,score,why,rc,an,noRoast){
  const mood=moodOf(score),r=(!noRoast&&score<=6&&rc&&roast(rc,an))||null;
  const a=why.includes('kidalc')?'我還是小孩耶！':r||pick(S,REACT[mood]);
  let b;
  if(why.includes('kidalc'))b=pick(S,REASON.kidalc);
  else if(score>=9)b=pick(S,REASON.great);
  else{const main=why.find(w=>w!=='mix')||(why.length?'mix':null);b=main?pick(S,REASON[main]):pick(S,REASON[score>=7?'great':'good'])}
  return{a,b,mood};
}
// 試喝：從這個地段抽 4 個「不同」客群
function tasteTest(S,rc){
  const an=analyze(rc),out=[],used=new Set(),mix={...AREAS[S.area].mix};let roasted=false;
  for(let k=0;k<4;k++){
    let gid=wpick(S,mix);for(let t=0;t<12&&used.has(gid);t++)gid=wpick(S,mix);
    if(used.has(gid))gid=Object.keys(GROUPS).find(g=>!used.has(g));used.add(gid);
    const {q,why}=quality(rc,gid,an),score=clamp(Math.round(q+rnd(S,-.8,.8)),1,10),c=commentFor(S,score,why,rc,an,roasted);if(roast(rc,an)&&c.a===roast(rc,an))roasted=true;
    out.push({g:gid,score,a:c.a,b:c.b,mood:c.mood,comment:c.a+c.b,face:Math.floor(rngNext(S)*1e6)});
  }
  return out;
}

// ───────── 開新店 ─────────
function newGame(o){
  const S={v:1,rng:(o.seed??hashStr(o.name+Date.now()))|0,area:o.area,name:o.name,startMonth:o.month,deadline:o.deadline,
    day:0,month:o.month,dom:1,min:0,weekday:0,level:1,cash:50000,rating:60,fame:5,clean:80,
    open:7,close:23,menu:[],recipes:[],nextId:1,staff:[],applicants:[],interviewed:{},inv:{},uniforms:{},
    equip:{order:0,shake:0,pack:0,cash:0},broken:{},mgmt:{maint:false,clean:false,fire:false,guard:false},
    unlocked:{tea:{none:1,green:1,black:1},base:{ice:1,hot:1}},ads:[],buffs:{},shopStock:[],
    queue:[],cur:null,custId:1,today:null,hist:[],month30:[],monthAgg:null,rivalScores:[],ranks:[],awards:[],
    rankLast:6,discovered:{},popups:[],ended:null,weather:'sun',temp:20,assetsPaid:0,log:[],totalCups:0,
    settings:{nightFast:true}};
  for(const st of STARTERS){const id=addRecipe(S,st,null);S.menu.push({id,price:st.price,on:true})}
  newDayInit(S,true);
  return S;
}
function addRecipe(S,rc,name){
  const an=analyze(rc),r={id:S.nextId++,ings:rc.ings.map(i=>({id:i.id,r:i.r})),tea:rc.tea,base:rc.base,mix:{...rc.mix},sugar:rc.sugar,acid:rc.acid,
    name:(name||an.name).slice(0,12),special:an.special?an.special.name:null,custom:!an.special,cost:an.cost,cat:an.cat,temp:an.temp,
    sold:0,satSum:0,satN:0,pop:0,born:S.day};
  if(an.special&&!S.discovered[an.special.name])S.discovered[an.special.name]=S.day;
  r.q={};for(const g in GROUPS)r.q[g]=r1(quality(r,g,an).q);
  S.recipes.push(r);return r.id;
}
const recipe=(S,id)=>S.recipes.find(r=>r.id===id);
function fairPrice(r,gid){const g=GROUPS[gid];return g.budget*(.5+r.q[gid]/14)+r.cost*.6+(r.special?3:0)}

// ───────── 員工 ─────────
function statOf(S,p,k){
  let v=p.stats[k];if(p.uniform){const u=UNIFORMS.find(x=>x.id===p.uniform);v+=u.mod[k]||0}
  if(p.boost&&p.boost[k]>0)v+=1;if(p.cape>0)v=5;return clamp(v,0,5);
}
function stationSpeed(S,st){
  const list=S.staff.filter(p=>p.post===st);if(!list.length)return 0;
  const sd=STATIONS[st];let sp=0;
  for(const p of list){const a=(statOf(S,p,sd.stat[0])*.6+statOf(S,p,sd.stat[1])*.4);let v=.45+a*.28;
    if(p.fat>90)v*=.5;else if(p.fat>70)v*=.72;sp+=v}
  const eq=st==='pack'?Math.max(S.equip.pack,S.equip.cash*.6):S.equip[st];
  sp*=EQ_SPEED[Math.floor(eq)]||1;if(S.broken[st])sp*=.5;
  return sp;
}
function perCupMin(S){ // 流水線：最慢的崗位決定速度
  let worst=0,sum=0;
  for(const st in STATIONS){const sp=stationSpeed(S,st);if(!sp)return Infinity;const t=STATIONS[st].base/sp;worst=Math.max(worst,t);sum+=t}
  return worst+sum*.12;
}
function serviceBonus(S){
  const fr=S.staff.filter(p=>p.post==='order'||p.post==='pack');if(!fr.length)return 0;
  let a=0;for(const p of fr)a+=statOf(S,p,'tal')*.35+statOf(S,p,'kin')*.4+statOf(S,p,'cha')*.25;
  return (a/fr.length-2.4)*.32;
}
function cashierInt(S){const c=S.staff.filter(p=>p.post==='pack');return c.length?Math.max(...c.map(p=>statOf(S,p,'int'))):0}
function orderInt(S){const c=S.staff.filter(p=>p.post==='order');return c.length?Math.max(...c.map(p=>statOf(S,p,'int'))):0}
function charm(S){let m=0;for(const p of S.staff)if(p.post!=='rest')m=Math.max(m,statOf(S,p,'cha'));return m}
function hire(S,pid){
  const a=S.applicants.find(x=>x.id===pid);if(!a)return'沒有這個人';
  if(S.staff.length>=LEVELS[S.level].staff)return'員工已經滿了，升級店面才能多請人';
  const base=STAFF_POOL.find(x=>x.id===pid),post=['order','shake','pack'].find(k=>!S.staff.some(p=>p.post===k))||'rest';
  S.staff.push({id:pid,name:base.name,stats:{...base.stats},wage:a.wage,post,lv:1,exp:0,fat:0,days:0,boost:{},cape:0,tough:1,talent:base.talent,uniform:null});
  S.applicants=S.applicants.filter(x=>x.id!==pid);return null;
}
function fire(S,pid){S.staff=S.staff.filter(p=>p.id!==pid)}
function assign(S,pid,post){const p=S.staff.find(x=>x.id===pid);if(p)p.post=post}
function interview(S,pid){S.interviewed[pid]=1}
function gainExp(S,p,n){
  p.exp+=n*p.talent;const need=40+p.lv*35;
  if(p.exp>=need&&p.lv<20){p.exp-=need;p.lv++;
    const sd=p.post!=='rest'?STATIONS[p.post].stat:['dex','kin'];
    for(const k of sd)p.stats[k]=clamp(p.stats[k]+.5,0,5);
    if(p.lv%3===0){const ks=Object.keys(STATS);const k=ks[p.lv%6];p.stats[k]=clamp(p.stats[k]+.5,0,5)}
    S.popups.push({t:'toast',msg:`${p.name} 升到 ${p.lv} 級了！`});}
}

// ───────── 道具店／設備／管理／宣傳 ─────────
function spend(S,n){if(S.cash<n)return false;S.cash-=n;if(S.today)S.today.other+=n;return true}
function buyItem(S,iid){
  const i=S.shopStock.find(x=>x.id===iid&&!x.sold);if(!i)return'今天沒有賣這個';
  const it=ITEM[iid];if(!spend(S,it.price))return'錢不夠';i.sold=1;
  if(it.kind==='shop')applyShopItem(S,iid);else S.inv[iid]=(S.inv[iid]||0)+1;
  return null;
}
function applyShopItem(S,iid){
  if(iid==='scent')S.buffs.scent=7;
  if(iid==='cat')S.buffs.cat=1;
  if(iid==='charm')S.buffs.charm=30;
  if(iid==='plaque'){S.rating=clamp(S.rating+8,0,100);S.fame+=20}
}
function useItem(S,iid,pid){
  if(!S.inv[iid])return'沒有這個道具';const p=S.staff.find(x=>x.id===pid);if(!p)return'先選一位員工';
  const it=ITEM[iid];
  if(it.kind==='b3')p.boost[it.stat]=3;
  else if(it.kind==='p'){if(p.stats[it.stat]>=5)return'這項能力已經滿了';p.stats[it.stat]=clamp(p.stats[it.stat]+.5,0,5)}
  else if(it.kind==='rest')p.fat=0;
  else if(it.kind==='tough')p.tough=Math.min(p.tough,.7);
  else if(it.kind==='all3')p.cape=3;
  else if(it.kind==='talent')p.talent=Math.max(p.talent,2);
  S.inv[iid]--;if(!S.inv[iid])delete S.inv[iid];return null;
}
function buyEquip(S,st){
  const lv=S.equip[st];if(lv>=3)return'已經是最好的了';const e=EQUIP[st][lv];
  if(!spend(S,e.price))return'錢不夠';S.equip[st]=lv+1;S.assetsPaid+=e.price*.5;delete S.broken[st==='cash'?'pack':st];return null;
}
function buyUniform(S,id){const u=UNIFORMS.find(x=>x.id===id);if(S.uniforms[id])return'已經有了';if(!spend(S,u.price))return'錢不夠';S.uniforms[id]=1;return null}
function wearUniform(S,pid,id){const p=S.staff.find(x=>x.id===pid);if(p&&(!id||S.uniforms[id]))p.uniform=id||null}
function buyBase(S,kind,id){
  const d=kind==='tea'?TEAS[id]:BASES[id];if(S.unlocked[kind][id])return'已經有了';
  if((d.lv||1)>S.level)return`要 ${d.lv} 級店才能買`;if(!spend(S,d.buy))return'錢不夠';
  S.unlocked[kind][id]=1;return null;
}
function runAd(S,id){const a=ADS.find(x=>x.id===id);if(S.ads.some(x=>x.id===id))return'這個廣告還在播';if(!spend(S,a.price))return'錢不夠';
  S.ads.push({id,left:a.days});S.fame+=a.fame;return null}
function upgradeCheck(S){
  const L=LEVELS[S.level];if(!L.need)return null;const m=last30(S);
  const now={cash:S.cash,rating:Math.round(S.rating),cups:m.cups,rank:S.rankLast,clean:Math.round(S.clean),rev:m.rev,fame:Math.round(S.fame)};
  const ok={};for(const k in L.need)ok[k]=k==='rank'?now[k]<=L.need[k]:now[k]>=L.need[k];
  return{need:L.need,now,ok,all:Object.values(ok).every(Boolean),fee:L.fee};
}
function upgrade(S){const c=upgradeCheck(S);if(!c)return'已經是最高級';if(!c.all)return'還沒達到升級目標';if(!spend(S,c.fee))return'錢不夠';
  S.level++;S.assetsPaid+=c.fee;S.fame+=10;S.popups.push({t:'level',lv:S.level});return null}

// ───────── 價目 ─────────
function setOnMenu(S,id,on){
  const m=S.menu.find(x=>x.id===id);
  if(on){const n=S.menu.filter(x=>x.on).length;if(!m||!m.on){if(n>=LEVELS[S.level].menu)return`最多只能上架 ${LEVELS[S.level].menu} 款`}
    if(m)m.on=true;else{const r=recipe(S,id);S.menu.push({id,price:Math.max(25,Math.round((r.cost*2.6+18)/5)*5),on:true})}}
  else if(m)m.on=false;return null;
}
function setPrice(S,id,p){const m=S.menu.find(x=>x.id===id);if(m)m.price=clamp(Math.round(p),10,300)}
function deleteRecipe(S,id){S.recipes=S.recipes.filter(r=>r.id!==id);S.menu=S.menu.filter(m=>m.id!==id)}

// ───────── 營業模擬 ─────────
const isOpen=S=>S.min>=S.open*60&&S.min<S.close*60&&!S.closedToday;
function trafficPerMin(S){
  const A=AREAS[S.area],h=Math.floor(S.min/60);let v=A.curve[h]*A.traffic*1.25;
  if(S.weekday>=5)v*=A.weekend;
  v*=WEATHER[S.weather].traffic;
  let ad=0;for(const a of S.ads)ad+=ADS.find(x=>x.id===a.id).traffic;v*=1+ad;
  if(S.buffs.scent)v*=1.25;
  v*=1+Math.min(.8,S.fame/300);
  return v/60*2.2; // 每分鐘路過人數
}
function visitProb(S){
  let p=.07+Math.min(S.fame,200)*.0007+(S.rating-60)*.0025+(S.level-1)*.02+charm(S)*.01;
  for(const a of S.ads)p+=ADS.find(x=>x.id===a.id).visit;
  if(S.clean<50)p-=(50-S.clean)*.003;
  return clamp(p,.04,.75);
}
function wantHot(S,gid){return clamp((MONTHS[S.month].hot+WEATHER[S.weather].hot)*GROUPS[gid].hot,0,.95)}
function choose(S,gid){ // 客人挑飲料
  const g=GROUPS[gid],hot=rngNext(S)<wantHot(S,gid),fr=MONTHS[S.month].fruit;let best=null,bu=-99;
  for(const m of S.menu){if(!m.on)continue;const r=recipe(S,m.id);if(!r)continue;
    let u=r.q[gid]+rnd(S,-1.2,1.2);
    u+=(r.temp==='hot')===hot?1.2:-2.2;
    if(fr&&r.ings.some(i=>ING[i.id].cat==='F'))u+=fr;
    u+=Math.min(1.2,r.pop/60);
    const fair=fairPrice(r,gid);u-=Math.max(0,m.price-fair)/(g.budget*.12);u+=Math.max(0,fair-m.price)/(g.budget*.4);
    if(u>bu){bu=u;best=m}}
  return bu>=4.6?best:null;
}
function cupsFor(S,gid){const c=GROUPS[gid].cups;let x=rngNext(S);for(let i=0;i<c.length;i++){x-=c[i];if(x<=0)return i+1}return 1}
// 前進 n 分鐘，回傳事件（給畫面做動畫）
function tick(S,n=1){
  const ev=[];
  for(let k=0;k<n&&!S.ended;k++){
    stepMinute(S,ev);
    S.min++;
    if(S.min>=1440){endDay(S);S.min=0;ev.push({t:'day'});}
  }
  return ev;
}
function stepMinute(S,ev){
  const T=S.today,open=isOpen(S);
  // 路人
  let lam=trafficPerMin(S);if(!open)lam*=.35;
  let n=0;while(lam>0){if(rngNext(S)<Math.min(1,lam))n++;lam-=1}
  for(let i=0;i<n;i++){
    const gid=wpick(S,AREAS[S.area].mix);T.passers++;
    if(open&&rngNext(S)<visitProb(S)&&S.queue.length<10){
      const m=choose(S,gid);
      if(!m){T.nobuy++;ev.push({t:'nobuy',g:gid});continue}
      const c={id:S.custId++,g:gid,mid:m.id,cups:cupsFor(S,gid),at:S.min,pat:GROUPS[gid].pat*(1+charm(S)*.05)};
      S.queue.push(c);T.visitors++;ev.push({t:'join',id:c.id,g:gid,mid:m.id,cups:c.cups});
    }else ev.push({t:'pass',g:gid});
  }
  // 等太久的客人走掉
  for(const c of [...S.queue]){
    if(S.cur&&S.cur.c===c)continue;
    if(S.min-c.at>c.pat){S.queue.splice(S.queue.indexOf(c),1);T.walk++;rateShop(S,1.5);ev.push({t:'leave',id:c.id,g:c.g,angry:1})}
  }
  // 服務
  if(!S.cur&&S.queue.length&&open){
    const pc=perCupMin(S);
    if(pc<Infinity){const c=S.queue[0];S.cur={c,left:pc*c.cups*(c.cups>1?.85:1)}}
  }
  if(S.cur){
    S.cur.left-=1;
    if(S.cur.left<=0){const c=S.cur.c;S.cur=null;S.queue.shift();serve(S,c,ev)}
  }
  if(!open&&!S.cur&&S.queue.length){for(const c of S.queue){T.walk++;ev.push({t:'leave',id:c.id,g:c.g,angry:1})}S.queue=[]}
}
// 點路人：向路過的人招手（原版玩家最愛「對著路人狂點」）。每個路人只能招一次
function lure(S,gid){
  const T=S.today;if(!isOpen(S))return{t:'closed'};
  if(S.queue.length>=10)return{t:'full'};
  const p=clamp(visitProb(S)*2.5+.3,.4,.75);
  if(rngNext(S)>=p)return{t:'ignore'};
  const m=choose(S,gid);if(!m){T.nobuy++;return{t:'nobuy',g:gid}}
  const c={id:S.custId++,g:gid,mid:m.id,cups:cupsFor(S,gid),at:S.min,pat:GROUPS[gid].pat*(1+charm(S)*.05)};
  S.queue.push(c);T.visitors++;T.lured=(T.lured||0)+1;return{t:'join',id:c.id,g:gid,mid:m.id,cups:c.cups};
}
function rateShop(S,sat){S.rating=S.rating*.992+sat*10*.008}
function serve(S,c,ev){
  const T=S.today,m=S.menu.find(x=>x.id===c.mid),r=recipe(S,c.mid);
  if(!m||!r){T.walk++;ev.push({t:'leave',id:c.id,g:c.g,angry:1});return}
  const wait=S.min-c.at;
  let sat=r.q[c.g]+rnd(S,-.8,.8)+serviceBonus(S)-Math.max(0,wait-c.pat*.4)/c.pat*2.5;
  const fair=fairPrice(r,c.g);sat-=Math.max(0,m.price-fair)/fair*5;
  if(S.clean<50)sat-=(50-S.clean)/25;
  let wrong=false;if(rngNext(S)<Math.max(0,.07-orderInt(S)*.016)){wrong=true;sat-=2}
  sat=clamp(sat,0,10);
  let price=m.price*c.cups;if(S.buffs.cat)price=Math.round(price*1.1);
  let lost=0;if(rngNext(S)<Math.max(0,.06-cashierInt(S)*.012-S.equip.cash*.012))lost=Math.round(m.price*rnd(S,.3,1));
  T.rev+=price-lost;T.cost+=r.cost*c.cups;T.cups+=c.cups;T.served++;T.satSum+=sat;T.lost+=lost;if(wrong)T.wrong++;
  S.cash+=price-lost-r.cost*c.cups;S.totalCups+=c.cups;
  r.sold+=c.cups;r.satSum+=sat;r.satN++;r.pop=clamp(r.pop+(sat-6)*.5,0,100);
  T.byDrink[r.id]=(T.byDrink[r.id]||0)+c.cups;
  rateShop(S,sat);if(sat>=8.5)S.fame+=.006;if(sat<4)S.fame=Math.max(0,S.fame-.02);
  S.clean=Math.max(0,S.clean-.05*c.cups);
  for(const p of S.staff)if(p.post!=='rest'){p.fat=clamp(p.fat+.32*c.cups*p.tough*(1.15-statOf(S,p,'str')*.06),0,100);gainExp(S,p,c.cups)}
  ev.push({t:'serve',id:c.id,g:c.g,cups:c.cups,sat,mid:r.id,name:r.name,wrong,lost});
}

// ───────── 一天、一個月 ─────────
function freshToday(S){return{day:S.day,month:S.month,dom:S.dom,rev:0,cost:0,cups:0,served:0,visitors:0,passers:0,walk:0,nobuy:0,satSum:0,wages:0,rent:0,mgmt:0,other:0,lost:0,wrong:0,byDrink:{}}}
function newDayInit(S,first){
  // 天氣
  const w=wpick(S,weatherOdds(S.month));S.weather=w;S.temp=Math.round(MONTHS[S.month].t+rnd(S,-3,3)+(w==='cold'?-6:0)+(w==='sun'?2:0));
  S.closedToday=w==='typhoon'||S.closeTomorrow;S.closeTomorrow=false;
  // 應徵者（每天換）
  const hired=new Set(S.staff.map(p=>p.id)),pool=STAFF_POOL.filter(p=>!hired.has(p.id));
  const keep=S.applicants.filter(a=>rngNext(S)<.4&&!hired.has(a.id)).slice(0,2);
  const list=[...keep];
  while(list.length<Math.min(5,pool.length)){const p=pick(S,pool);if(!list.some(x=>x.id===p.id))list.push({id:p.id,wage:p.wage})}
  S.applicants=list;S.interviewed={};
  // 道具店（每天 5 樣）
  const can=ITEMS.filter(i=>i.id!=='cat'||!S.buffs.cat),stock=[];
  while(stock.length<5){const i=pick(S,can);if(!stock.some(x=>x.id===i.id))stock.push({id:i.id,sold:0})}
  S.shopStock=stock;
  S.today=freshToday(S);
  if(first){S.popups.push({t:'welcome'})}
}
function payDaily(S){
  const T=S.today;
  T.wages=S.staff.reduce((s,p)=>s+p.wage,0);T.rent=AREAS[S.area].rent*(1+(S.level-1)*.35);
  T.mgmt=0;for(const k in S.mgmt)if(S.mgmt[k])T.mgmt+=MGMT[k].fee;
  S.cash-=T.wages+T.rent+T.mgmt;
}
function accidents(S){
  const ev=[];const safe=S.buffs.charm>0;
  if(!safe){
    if(rngNext(S)<(S.mgmt.fire?.0006:.006)){const loss=Math.round(Math.max(0,S.cash)*.12+3000);S.cash-=loss;S.closeTomorrow=true;S.clean=Math.max(0,S.clean-30);ev.push({t:'fire',loss})}
    if(rngNext(S)<(S.mgmt.guard?.002:.022)){const loss=Math.round(S.today.rev*rnd(S,.15,.35)+500);S.cash-=loss;ev.push({t:'thief',loss})}
    if(!S.mgmt.maint){for(const st of ['order','shake','pack'])if(!S.broken[st]&&rngNext(S)<.025){S.broken[st]=1;ev.push({t:'broken',st})}}
    if(S.clean<30&&rngNext(S)<.12){S.rating=Math.max(0,S.rating-12);S.fame=Math.max(0,S.fame-8);ev.push({t:'sick'})}
  }
  if(rngNext(S)<.008+S.fame*.00004){S.fame+=12;ev.push({t:'tv'})}
  return ev;
}
function endDay(S){
  const T=S.today;payDaily(S);
  // 修理（有開維護就自動修好；沒開要付錢修）
  for(const st in S.broken){if(S.mgmt.maint||S.cash>1500){if(!S.mgmt.maint){S.cash-=1500;T.other+=1500}delete S.broken[st]}}
  const acc=accidents(S);
  // 員工
  for(const p of S.staff){p.days++;
    p.fat=clamp(p.fat-(p.post==='rest'?55:16),0,100);
    for(const k in p.boost)if(p.boost[k]>0)p.boost[k]--;if(p.cape>0)p.cape--;}
  // 店況
  S.clean=clamp(S.clean+(S.mgmt.clean?40:4),0,100);
  S.fame=Math.max(0,S.fame*.993);
  for(const a of S.ads)a.left--;S.ads=S.ads.filter(a=>a.left>0);
  for(const k of ['scent','charm'])if(S.buffs[k]>0)S.buffs[k]--;
  for(const r of S.recipes)r.pop*=.985;
  const net=T.rev-T.cost-T.wages-T.rent-T.mgmt-T.other;
  const h={day:S.day,m:S.month,d:S.dom,rev:T.rev,cost:T.cost,cups:T.cups,net,walk:T.walk,vis:T.visitors,sat:T.served?r1(T.satSum/T.served):0,
    margin:T.rev?Math.round((T.rev-T.cost)/T.rev*100):0,w:S.weather};
  S.hist.push(h);if(S.hist.length>400)S.hist.shift();
  S.popups.push({t:'day',h,T:{...T},acc});
  // 月結算
  const M=S.monthAgg||(S.monthAgg={rev:0,cups:0,served:0,walk:0,satSum:0,customSold:{}});
  M.rev+=T.rev;M.cups+=T.cups;M.served+=T.served;M.walk+=T.walk;M.satSum+=T.satSum;
  for(const id in T.byDrink){const r=recipe(S,+id);if(r&&r.custom)M.customSold[id]=(M.customSold[id]||0)+T.byDrink[id]}
  if(S.cash<-30000){S.ended={win:false,bankrupt:true,rank:S.rankLast,asset:assets(S),months:0,cups:S.totalCups,days:S.day+1};S.popups.push({t:'end',...S.ended});S.day++;return}
  if(S.cash<0)S.popups.push({t:'toast',msg:'資金變成負的了！再虧下去（欠超過 3 萬）就要倒店。'});
  // 下一天
  S.day++;S.dom++;S.weekday=(S.weekday+1)%7;
  if(S.dom>30){monthEnd(S);S.dom=1;S.month=(S.month+1)%12;}
  if(!S.ended)newDayInit(S);
}
function playerScore(S,M){return M.rev/1000+S.rating*1.1+S.fame*.6+M.cups/90}
function monthEnd(S){
  const M=S.monthAgg||{rev:0,cups:0,served:0,walk:0,satSum:0,customSold:{}};
  const mi=Math.floor(S.day/30)-1; // 第幾個月（0 起）
  const me=Math.round(playerScore(S,M));
  const rows=RIVALS.map((r,i)=>({name:r.name,score:Math.round(r.base*Math.pow(1+r.g,mi)*rnd(S,.9,1.1))}));
  rows.push({name:S.name,score:me,me:true});rows.sort((a,b)=>b.score-a.score);
  const rank=rows.findIndex(x=>x.me)+1;S.rankLast=rank;
  // 得獎
  const aw=[];
  const avgSat=M.served?M.satSum/M.served:0,walkRate=(M.served+M.walk)?M.walk/(M.served+M.walk):1;
  let bestC=null,bc=0;for(const id in M.customSold){const r=recipe(S,+id);if(!r)continue;const s=r.satN?r.satSum/r.satN:0;if(M.customSold[id]>=150&&s>=7.6&&M.customSold[id]>bc){bc=M.customSold[id];bestC=r}}
  if(bestC)aw.push({name:'創意獎',why:`自創飲料「${bestC.name}」大受好評`,money:10000,fame:12});
  if(M.served>=1500&&walkRate<.06&&avgSat>=7.3)aw.push({name:'服務獎',why:'客人幾乎不用等，服務親切',money:10000,fame:10});
  if(M.cups>=[0,3500,5000,7000,9000][S.level])aw.push({name:'人氣獎',why:`這個月賣出 ${M.cups} 杯`,money:8000,fame:8});
  if(rank<=3)aw.push({name:`雜誌排名第 ${rank} 名`,why:'《街角美食誌》本月手搖飲排行',money:[0,15000,10000,6000][rank],fame:[0,20,12,6][rank]});
  for(const a of aw){S.cash+=a.money;S.fame+=a.fame}
  S.awards.push({month:S.month,mi,aw:aw.map(a=>a.name)});
  S.ranks.push({month:S.month,rows,rank});
  S.monthAgg=null;
  const res={t:'month',month:S.month,rows,rank,aw,M:{rev:M.rev,cups:M.cups,avgSat:r1(avgSat),walkRate:Math.round(walkRate*100)}};
  S.popups.push(res);
  const D=DEADLINES[S.deadline];
  if(D.months&&mi+1>=D.months){S.ended={win:rank===1,rank,asset:assets(S),months:D.months,cups:S.totalCups,days:S.day};S.popups.push({t:'end',...S.ended})}
}
function last30(S){const h=S.hist.slice(-30);return{rev:h.reduce((s,x)=>s+x.rev,0),cups:h.reduce((s,x)=>s+x.cups,0)}}
function assets(S){return Math.round(S.cash+S.assetsPaid)}
function solarTerm(S){ // 每月第 5、20 天顯示節氣
  if(S.dom===5)return SOLAR[S.month*2];if(S.dom===20)return SOLAR[S.month*2+1];return null;
}

const API={clamp,moodOf,roast,lure,trafficPerMin,AREAS,GROUPS,INGS,ING,CATS,TEAS,BASES,MONTHS,WEATHER,DEADLINES,LEVELS,NEED_NAMES,STATIONS,STATS,STAFF_POOL,ITEMS,ITEM,
  EQUIP,EQUIP_NAMES,UNIFORMS,MGMT,ADS,RIVALS,ZODIAC,SPECIALS,WEEK,SOLAR,
  newGame,analyze,quality,tasteTest,addRecipe,recipe,deleteRecipe,setOnMenu,setPrice,fairPrice,
  hire,fire,assign,interview,statOf,stationSpeed,perCupMin,buyItem,useItem,buyEquip,buyUniform,wearUniform,buyBase,runAd,
  upgradeCheck,upgrade,tick,isOpen,assets,last30,solarTerm,findSpecial,autoName,hashStr};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Boba=API;
})(typeof globalThis!=='undefined'?globalThis:this);
