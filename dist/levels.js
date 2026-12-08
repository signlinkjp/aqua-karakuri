const CATALOG=[
 {name:'🔧 からくり研究所',kind:'wheel',rows:[[40,30],[45,40],[50,50],[55,55],[60,60],[65,65],[70,70],[75,75],[80,80],[85,85]]},
 {name:'🤿 深海レスキュー',kind:'rescue',rows:[[10,150],[20,260],[30,350],[40,470],[50,580],[60,690],[70,800],[80,900],[90,1050],[100,1150]]},
 {name:'⛲ 噴水アート',kind:'fountain',rows:[[24,4],[32,6],[40,7],[48,9],[56,11],[64,13],[72,15],[80,17],[88,18],[96,20]]},
 {name:'🏞️ ダムを守れ！',kind:'dam',rows:[[30,10],[35,15],[40,20],[45,20],[50,25],[55,30],[60,35],[65,40],[70,45],[75,50]]},
 {name:'🧪 水圧実験',kind:'experiment',rows:[[5,15],[10,25],[15,30],[20,35],[25,45],[30,50],[35,55],[40,60],[45,70],[50,80]]},
 {name:'🧩 水の迷宮',kind:'maze',rows:[[],[6],[7,11],[8,13],[6,12],[7,17],[11,13],[6,7,8],[12,17,18],[6,8,12,16]]},
 {name:'🐠 水中いきもの探検',kind:'explore',rows:[[10,150],[20,250],[30,350],[40,450],[50,550],[60,650],[70,750],[80,850],[90,950],[100,1050]]}
];
const LEVELS=CATALOG.map((m,mode)=>m.rows.map((row,i)=>{
 const tier=i<3?'入門':i<7?'応用':'挑戦',q={mode,index:i,tier,free:i<3,kind:m.kind};
 if(m.kind==='wheel'){let [h,v]=row;return {...q,title:`水車に必要な水位 ${h} cm`,prompt:`水位を ${h} cm以上、バルブを ${v}%以上にして水車を回そう。`,hints:['水位を上げると出口の水圧が増えるよ。',`水位 ${h} cm以上、バルブ ${v}%以上にしよう。`],answer:`水位 ${h} cm・バルブ ${v}%`,explain:'同じ出口なら水面が高いほど水圧が高くなる。バルブを開くと水が通りやすくなる。',params:{h,v}}}
 if(m.kind==='rescue'||m.kind==='explore'){let [depth,rating]=row,min=depth*10;return {...q,title:`深さ ${depth} mの${m.kind==='rescue'?'救助':'観察'}`,prompt:`探査深度を ${depth} mに合わせ、耐圧 ${min} kPa以上の探査機を選ぼう。`,hints:['水深10 mにつき、約100 kPaの水圧が増える。',`${depth} × 10 = ${min} kPa。耐圧をそれ以上に。`],answer:`深度 ${depth} m・耐圧 ${min} kPa以上`,explain:`水面から${depth} mでは水のゲージ圧は約${min} kPa。実際の機材には安全余裕が必要。`,params:{depth,min,rating}}}
 if(m.kind==='fountain'){let [surface,outlet]=row,range=Math.round(2*Math.sqrt((surface-outlet)*outlet));return {...q,title:`的まで約 ${range} cm`,prompt:`水面と出口の高さを選び、理想化した噴流を ${range} cmの的に当てよう（許容差±2 cm）。`,hints:['出口より上の水の高さと、出口から地面までの高さの両方が必要。',`例：水面 ${surface} cm、出口 ${outlet} cm。`],answer:`例：水面 ${surface} cm・出口 ${outlet} cm`,explain:'理想条件では飛距離 ≈ 2√((水面−出口)×出口)。水圧だけで飛距離は決まらない。',params:{surface,outlet,range}}}
 if(m.kind==='dam'){let [inflow,power]=row,gate=inflow-power;return {...q,title:`流入 ${inflow} L/秒`,prompt:`流入 ${inflow} L/秒。水位を保ちながら発電に ${power} L/秒以上流そう。`,hints:['水位を保つには流入量と総放流量を同じにする。',`水門 ${gate} L/秒、発電 ${power} L/秒が一例。`],answer:`例：水門 ${gate} L/秒・発電 ${power} L/秒`,explain:`${gate}＋${power}＝${inflow} L/秒。教材用の単純な貯水モデル。実際のダム運用には使えない。`,params:{inflow,power}}}
 if(m.kind==='experiment'){let [shallow,deep]=row;return {...q,title:`穴の深さ ${shallow} cm と ${deep} cm`,prompt:`同じ水面で深さ${shallow} cmと${deep} cmの穴を比べよう。深い穴の水圧は？`,hints:['水面からの深さを比べよう。','静止した水では P=ρgh。深いほうが圧力は高い。'],answer:`${deep} cmの穴のほうが高い`,explain:`深さが${shallow} cmから${deep} cmになると圧力は約${(deep/shallow).toFixed(1)}倍。穴の高さが違うと飛距離は別の話。`,params:{shallow,deep}}}
 return {...q,title:`水路をつなぐ ${i+1}`,prompt:'青い障害物を避け、左上の水源から右下のゴールまで管をつなごう。',hints:['縦と横で隣り合うマスだけつながる。','右端と下端を利用して回り道を作れる。'],answer:'障害物を避けて縦横に連続した管を配置',explain:'管のつながりを確認した。実際に水が流れるには高低差などの条件も必要。',params:{blocked:row}}
}));
