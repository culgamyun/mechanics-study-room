import { box, line, metal, part, radians, tau } from '../scenes/shapes.js';
import { spin, spread } from './geometry.js';
import { machinedPlate, polarArc } from './machined-plate.js';
import { flatMetal, metalRing, turnedMetal } from './turned-metal.js';

const y=1.41, shaftRadius=.43;
const types = {
  rigid:['강성 커플링','두 축은 일직선입니다. 절개면에서 키의 한쪽이 축 홈에, 나머지 쪽이 슬리브 홈에 들어가는 모습을 확인하세요.'],
  jaw:['조 커플링','서로 엇갈린 금속 턱 사이에 주황색 탄성체가 들어갑니다. 한쪽 턱이 탄성체 옆면을 누르면 맞은편 턱에 힘이 전달됩니다.'],
  oldham:['올덤 커플링','두 축은 서로 평행하고 중심 높이가 다릅니다. 가운데 디스크의 앞뒤 돌기가 각각의 직각 홈을 따라 미끄러지는 모습을 확인하세요.'],
};

function driveShaft(origin,x0,x1) {
  const r=shaftRadius, b=.027;
  return turnedMetal(origin,[[x0,0,'shaft'],[x0,r-b,'shaft'],[x0+b,r,'ground'],
    [x1-b,r,'ground'],[x1,r-b,'shaft'],[x1,0,'shaft']],{pose:spin});
}

function marker(x,yy) {
  return box([x,yy,0],[.31,.014,.089],metal.copper,a=>({
    ...spin(a),deform:([u,v,w])=>[u,v+shaftRadius,w],
  }),.015);
}

// The polar breakpoints keep both walls of the rectangular keyway square.
function keyProfile(radius, floor, half, bore, from=0, sweep=tau) {
  const full=sweep===tau;
  const angles=Array.from({length:112+(full?0:1)},(_,i)=>from+sweep*i/112);
  const corner=Math.atan2(half,floor), lip=Math.asin(half/radius);
  for(const angle of [corner,lip,-corner,-lip]) for(const shift of [0,tau]) {
    if(angle+shift>from && angle+shift<from+sweep) angles.push(angle+shift);
  }
  return [...new Set(angles)].sort((a,b)=>a-b).map(a=>{
    const cy=Math.cos(a),cz=Math.sin(a), wall=half/Math.abs(cz), flat=floor/cy;
    const r=cy<=0?radius:bore?Math.max(radius,Math.min(flat,wall)):Math.min(radius,Math.max(flat,wall));
    return [r*cy,r*cz];
  });
}

function rigidParts() {
  const o=[0,y,0], cutFrom=radians(122), sweep=radians(234);
  const sleeve=machinedPlate(o,-.795,.795,[
    ...polarArc(.82,cutFrom,sweep,100),
    ...keyProfile(.438,.522,.111,true,cutFrom,sweep).reverse(),
  ],[],{pose:spin,finish:'shaft',face:'cut',bevel:.019});
  const keys=[-.42,.42].map(x=>flatMetal(box([x,y,0],[.62,.143,.20],metal.brass,a=>({
    ...spin(a),deform:([u,v,w])=>[u,v+.442,w],
  }),.012),'brass'));
  const makeShaft=side=>{
    const x0=side<0?-.865:.055,x1=side<0?-.055:.865;
    return [
      ...driveShaft(o,side<0?-2.72:.836,side<0?-.836:2.72),
      ...machinedPlate(o,x0,x1,keyProfile(shaftRadius,.368,.108,false),[],{pose:spin,bevel:0}),
      marker(side*1.54,y),
    ];
  };
  return {input:makeShaft(-1),output:makeShaft(1),middle:[
    spread(part('sleeve','강성 슬리브','통 안쪽에 키 홈이 있습니다. 하나의 슬리브가 양쪽 키에서 힘을 주고받습니다.',o,3.4,sleeve),.12,.50),
    spread(part('key','평행 키 두 개','키의 아래쪽은 축 홈에, 위쪽은 슬리브 홈에 걸립니다. 토크는 각 홈의 옆벽과 키의 옆면 사이로 전달됩니다.',o,3.5,keys),.06,-.46),
  ]};
}

const jawHalf=.204, jawRadius=.991;
function jawHub(origin,side) {
  const pos=section=>section.map(([x,r,f])=>[x*side,r,f]);
  const body=turnedMetal(origin,pos([[.355,.432,'face'],[.355,.946,'shaft'],[.393,.991,'shaft'],
    [.826,.991,'shaft'],[.88,.93,'face'],[.88,.465,'shaft'],[.848,.432,'ground']]),{pose:spin});
  const tooth=pos([[-.221,.575,'cut'],[-.221,.949,'shaft'],[-.175,jawRadius,'shaft'],
    [.356,jawRadius,'shaft'],[.356,.552,'shaft'],[-.175,.552,'shaft']]);
  const teeth=Array.from({length:3},(_,i)=>{
    const angle=i*tau/3+(side>0?tau/6:0);
    return turnedMetal(origin,tooth,{pose:spin,cut:{from:angle-jawHalf,sweep:2*jawHalf},sides:16});
  }).flat();
  return [...body,...teeth];
}

function jawParts() {
  const origin=[0,y,0], span=Math.PI/6-jawHalf-.006;
  const spider=Array.from({length:6},(_,i)=>{
    const center=i*tau/6+Math.PI/6;
    const stations=[[-Math.PI/6,.525],[-span-.004,.526],[-span,.875],[-span+.026,.925],
      ...Array.from({length:15},(_,j)=>{
        const t=(span-.040)*(j/7-1);
        return [t,.925+.021*Math.cos(3.5*t)];
      }),[span-.026,.925],[span,.875],[span+.004,.526]];
    return stations.map(([offset,r])=>[r*Math.cos(center+offset),r*Math.sin(center+offset)]);
  }).flat();
  return [
    spread(part('left','입력 쪽 허브·턱','모터 쪽 축과 함께 돕니다. 세 턱의 옆면이 탄성체 돌기를 누릅니다.',[-.59,y],3.5,jawHub(origin,-1)),-.79),
    spread(part('spider','탄성체 · 스파이더','돌기 여섯 개가 금속 턱 사이를 채웁니다. 힘을 전달하면서 작은 비틀림과 충격을 완화합니다.',
      origin,3.1,machinedPlate(origin,-.224,.224,spider,[polarArc(.385)],{pose:spin,finish:'elastomer',bevel:.017})),0),
    spread(part('right','출력 쪽 허브·턱','반대 방향에서 들어온 세 턱이 탄성체에서 힘을 받아 출력축을 돌립니다.',[.59,y],3.5,jawHub(origin,1)),.79),
  ];
}

export const oldhamOffset=.29;
export function oldhamDiskPose(degrees) {
  const angle=radians(degrees), d=oldhamOffset*Math.cos(angle);
  return {angle,offset:[0,d*Math.cos(angle),d*Math.sin(angle)]};
}

function slottedHub(side) {
  const input=side<0, origin=[0,y+(input?0:oldhamOffset),0], radius=.96;
  const halfSlot=.211, at=Math.asin(halfSlot/radius);
  const xRange=input?[-.527,-.246]:[.246,.527];
  const wings=[0,Math.PI].flatMap(opposite=>machinedPlate(origin,...xRange,
    polarArc(radius,opposite+at+(input?0:Math.PI/2),Math.PI-2*at,42),[],
    {pose:spin,finish:'shaft',face:'face',bevel:.023}));
  const body=input?[-.92,-.526]:[.526,.92];
  return [...metalRing(origin,...body,.436,radius,{pose:spin},'shaft'),...wings];
}

function oldhamParts() {
  const o=[0,y,0];
  return [
    spread(part('left','입력 허브·첫 홈','홈 벽이 가운데 디스크의 첫 돌기를 회전 방향으로 밀어 줍니다. 돌기는 홈의 길이 방향으로 움직입니다.',[-.60,y],3.7,slottedHub(-1)),-.77),
    spread(part('disk','미끄러지는 가운데 디스크','양면의 돌기 방향은 서로 90°입니다. 두 홈을 동시에 따라가면서 디스크 중심이 작은 원을 그립니다.',[0,y+.145],3.3,[
      ...turnedMetal(o,[[-.197,0,'acetal'],[-.197,.875,'acetal'],[-.169,.924,'acetal'],[.169,.924,'acetal'],[.197,.875,'acetal'],[.197,0,'acetal']],{pose:oldhamDiskPose}),
      ...machinedPlate(o,-.503,-.196,[[-.66,-.205],[.66,-.205],[.66,.205],[-.66,.205]],[],{pose:oldhamDiskPose,finish:'acetal',bevel:.013}),
      ...machinedPlate(o,.196,.503,[[-.205,-.66],[.205,-.66],[.205,.66],[-.205,.66]],[],{pose:oldhamDiskPose,finish:'acetal',bevel:.013}),
    ]),0),
    spread(part('right','출력 허브·직각 홈','첫 홈에 직각인 홈입니다. 디스크의 반대쪽 돌기가 이 홈의 벽을 밀어 출력축을 돌립니다.',[.60,y+oldhamOffset],3.7,slottedHub(1)),.77),
  ];
}

function slidingAxes() {
  return {...part('sliding','두 홈의 미끄럼 방향','두 화살표는 가운데 디스크의 돌기가 각 허브 안에서 움직일 수 있는 방향을 보여 줍니다.',[0,y],4.5,
    [-1,1].map(side=>line(value=>{
      const angle=radians(value)+(side>0?Math.PI/2:0);
      const x=side*.358, yy=y+(side>0?oldhamOffset:0);
      return [-1.12,1.12].map(r=>[x,yy+r*Math.cos(angle),r*Math.sin(angle)]);
    },.026,metal.copper,true))),context:true};
}

export function couplingStudy(kind) {
  if (!Object.hasOwn(types,kind)) throw new Error('Unknown coupling type');
  const [title,guide]=types[kind], oldham=kind==='oldham';
  const outHeight=oldham?oldhamOffset:0;
  const rigid=kind==='rigid'?rigidParts():null;
  const middle=rigid?.middle ?? (kind==='jaw'?jawParts():oldhamParts());
  const shaftTip=oldham?.530:.373;
  return {
    title, guide,
    alt:title+'이 입력축의 회전을 출력축으로 전달하는 절개와 분해 모형',
    note:kind==='jaw'?'금속 턱과 탄성체의 맞물림을 관찰하는 모형입니다. 실제 하중에 따른 변형과 비틀림은 제품마다 달라집니다.':'토크 전달을 보여 주는 학습용 모형입니다. 치수와 허용 어긋남은 제품 사양에 따라 달라집니다.',
    canExplode:true,contextLabel:'미끄럼 방향 표시',
    view:{focus:[0,y+outHeight*.45],span:6.05,height:3.45,yaw:-.30,pitch:.34,explodedSpan:9.3,studio:true,foot:[0,y-1.04,0]},
    timeline:{max:360,duration:7200,label:'입력 축 회전각',describe:a=>`입력 ${a}° · 출력 ${a}° · ${oldham?'디스크가 서로 직각인 두 홈을 따라 미끄러짐':kind==='jaw'?'턱 → 탄성체 → 턱':'입력 키 → 슬리브 → 출력 키'}`},
    parts:[
      spread(part('input','입력 축','모터가 돌리는 쪽입니다.',[-1.68,y],3.6,rigid?.input??[
        ...driveShaft([0,y,0],-2.65,-shaftTip),marker(-1.53,y),
      ]),-1.49),
      ...middle,
      spread(part('output','출력 축','커플링에서 토크를 받아 도는 쪽입니다.',[1.68,y+outHeight],3.6,rigid?.output??[
        ...driveShaft([0,y+outHeight,0],shaftTip,2.65),marker(1.53,y+outHeight),
      ]),1.49),
      ...(oldham?[slidingAxes()]:[]),
    ],
  };
}

