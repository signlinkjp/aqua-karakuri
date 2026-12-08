const Physics={
 pressure(depth,rho=1000,g=9.81){return Math.max(0,depth)*rho*g/1000},
 speed(head,g=9.81){return Math.sqrt(2*g*Math.max(0,head))},
 range(head,height,angle=0,g=9.81){const v=this.speed(head,g),a=angle*Math.PI/180,vy=v*Math.sin(a),t=(vy+Math.sqrt(vy*vy+2*g*Math.max(0,height)))/g;return v*Math.cos(a)*t},
 buoyancy(rho,volume,g=9.81){return rho*g*Math.max(0,volume)},
 flow(head,diameter,length,opening=1){if(head<=0||diameter<=0||opening<=0)return 0;let area=Math.PI*diameter**2/4,loss=Math.sqrt(1+Math.max(0,length)/diameter*.035);return area*this.speed(head)/loss*Math.min(1,opening)},
 dam(volume,inflow,outflow,dt,capacity){return Math.max(0,Math.min(capacity,volume+(inflow-outflow)*dt))},
 piston(force,area1,area2,distance){if(area1<=0||area2<=0)return null;return {pressure:force/area1,outputForce:force*area2/area1,outputDistance:distance*area1/area2}},
 gasVolume(surfaceVolume,depth){return surfaceVolume*101.3/(101.3+this.pressure(depth))}
};
const EXPERIMENTS=[
{id:'E01',name:'静水圧',free:true,fields:[['水深','m',0,10,2],['水の密度','kg/m³',900,1100,1000]],calc:(a,b)=>`ゲージ圧 ${Physics.pressure(a,b).toFixed(1)} kPa。水深と密度に比例し、容器の形には依存しません。`,formula:'p=ρgh。水面の圧力を0とした値。'},
{id:'E02',name:'噴水',free:true,fields:[['水頭','m',0,10,3],['角度','度',0,80,35]],calc:(a,b)=>`理想初速 ${Physics.speed(a).toFixed(2)} m/s、出口高さ1mで飛距離 ${Physics.range(a,1,b).toFixed(2)} m。`,formula:'空気抵抗を無視。角度と出口の高さも飛距離に影響します。'},
{id:'E03',name:'浮力',free:true,fields:[['物体密度','kg/m³',200,1800,700],['体積','L',1,10,3]],calc:(a,b)=>`最大浮力 ${(Physics.buoyancy(1000,b/1000)).toFixed(1)} N。物体の重さ ${(a*9.81*b/1000).toFixed(1)} N。${a<1000?'静水中で浮く方向':'静水中で沈む方向'}。`,formula:'完全に水中に入ったときの浮力。浮いている物体は一部だけ水中に入ります。'},
{id:'E04',name:'配管・水流',fields:[['水頭','m',0,10,4],['管径','cm',1,10,4]],calc:(a,b)=>`長さ5m・全開で概算流量 ${(Physics.flow(a,b/100,5)*1000).toFixed(2)} L/s。`,formula:'単純な抵抗モデル。実配管の設計値ではありません。'},
{id:'E05',name:'水車',fields:[['水頭','m',0,10,3],['流量','L/s',0,20,5]],calc:(a,b)=>`理論水力 ${(1000*9.81*a*b/1000).toFixed(0)} W。実際の出力は効率・負荷で低下。`,formula:'回転数は水頭と流量だけでは決まりません。'},
{id:'E06',name:'ポンプ',fields:[['ポンプ揚程','m',0,12,6],['管の抵抗相当','m',0,12,3]],calc:(a,b)=>a<=b?'揚程不足で流れません。':`余剰水頭 ${(a-b).toFixed(1)} m。概算流量 ${(Physics.flow(a-b,.04,5)*1000).toFixed(2)} L/s。`,formula:'ポンプ曲線を省略した教材モデル。'},
{id:'E07',name:'水温',fields:[['水温','℃',5,85,20],['水深','m',0,10,2]],calc:(a,b)=>`常圧・${a}℃の近似密度 ${Math.round(1000-.003*(a-4)**2)} kg/m³。圧力 ${Physics.pressure(b,1000-.003*(a-4)**2).toFixed(1)} kPa。`,formula:'5～85℃の簡易近似。凍結・沸騰・粘度変化は未モデル化。'},
{id:'E08',name:'重力比較',fields:[['水深','m',0,10,2],['重力環境','0地球 1月 2火星',0,2,0]],calc:(a,b)=>`仮想的に水を保持した環境：ゲージ圧 ${Physics.pressure(a,1000,[9.81,1.62,3.71][b]).toFixed(1)} kPa。`,formula:'月・火星の露出環境で液体水が安定するという意味ではありません。'},
{id:'E09',name:'水圧ピストン',fields:[['小ピストン面積','cm²',1,20,5],['大ピストン面積','cm²',2,80,25]],calc:(a,b)=>{let z=Physics.piston(20,a,b,10);return `入力20N・10cm移動なら、理想出力 ${z.outputForce.toFixed(1)} N・移動 ${z.outputDistance.toFixed(1)} cm。`},formula:'押す力を大きくすると移動距離は短くなる。摩擦損失なし。'},
{id:'E10',name:'U字管',fields:[['左の水位','cm',0,100,70],['右の水位','cm',0,100,30]],calc:(a,b)=>`同じ液体・同じ断面なら平衡時は両側とも ${(a+b)/2} cm。`,formula:'両端が大気に開放された同一断面・同一液体の理想モデル。'}
];
