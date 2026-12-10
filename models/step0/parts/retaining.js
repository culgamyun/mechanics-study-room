import { line, metal, part, radians, tau } from '../scenes/shapes.js';
import { spread } from './geometry.js';
import { machinedPlate, polarArc } from './machined-plate.js';
import { metalRing, turnedMetal } from './turned-metal.js';

const y=1.51;
const wall=1.32, ringStart=1.072, thickness=.174, insertStart=-.335;
export const firstTouch=69, seated=83;

export function retainingTravel(progress) {
  const contact=ringStart-insertStart;
  const clearance=wall-ringStart-thickness;
  const pickedUp=clearance*Math.min(1,Math.max(0,(progress-firstTouch)/(seated-firstTouch)));
  return {part:contact*Math.min(1,progress/firstTouch)+pickedUp,ring:pickedUp};
}

export function snapRing(origin,x0,x1,ri,ro,internal=false,pose) {
  const gapCenter=radians(66), opening=.65, from=gapCenter+opening/2, sweep=tau-opening;
  const width=ro-ri, lobeAngle=.143, holeSize=width*.204;
  const ends=[from+lobeAngle,from+sweep-lobeAngle];
  function bulge(a) {
    const distance=Math.min(...ends.map(end=>Math.abs(a-end)));
    const t=Math.max(0,1-distance/.181);
    return width*.42*t*t*(3-2*t);
  }
  const outline=[
    ...polarArc(a=>ro+(internal?0:bulge(a)),from,sweep,156),
    ...polarArc(a=>ri-(internal?bulge(a):0),from,sweep,156).reverse(),
  ];
  const r=internal?ri+width*.073:ro-width*.073;
  const holes=ends.map(a=>polarArc(holeSize,0,tau,48).map(([y,z])=>[y+r*Math.cos(a),z+r*Math.sin(a)]));
  return machinedPlate(origin,x0,x1,outline,holes,{pose,finish:'oxide',bevel:Math.min(.010,width*.041)});
}

function retainingSeat(origin,housing) {
  if(housing) return turnedMetal(origin,[
    [-2.10,1.085,'ground'],[-2.06,1.055,'track'],[1.060,1.055,'cut'],[1.060,1.218,'track'],
    [wall,1.218,'face'],[wall,1.055,'track'],[2.10,1.055,'ground'],[2.15,1.088,'face'],
    [2.15,1.442,'ground'],[2.11,1.493,'shaft'],[-2.05,1.493,'ground'],[-2.10,1.442,'face'],
  ],{cut:{from:radians(133),sweep:radians(238)}});
  return turnedMetal(origin,[
    [-2.52,0,'shaft'],[-2.52,.675,'shaft'],[-2.47,.72,'ground'],[1.060,.72,'face'],
    [1.060,.563,'track'],[wall,.563,'face'],[wall,.72,'ground'],[2.34,.72,'shaft'],
    [2.43,.65,'shaft'],[2.43,0,'shaft'],
  ]);
}

function forceArrow(ends,threshold=0) {
  const arrow=line(ends,threshold?.030:.044,metal.copper,true);
  if(threshold) {
    const pose=arrow.pose;
    arrow.pose=p=>p<threshold?{hidden:true}:pose(p);
  }
  return arrow;
}

export function retainingStudy(kind) {
  if (!['shaft','housing'].includes(kind)) throw new Error('Unknown retaining ring type');
  const housing=kind==='housing', origin=[0,y,0];
  const title=housing?'하우징 안쪽 리테이닝 링':'축 바깥쪽 리테이닝 링';
  const moving=p=>({offset:[retainingTravel(p).part,0,0]});
  const ringPose=p=>({offset:[retainingTravel(p).ring,0,0]});
  return {
    title,
    guide:'부품을 오른쪽으로 밀어 보세요. 링을 처음 만난 뒤 잠깐 함께 움직이고, 링이 홈의 오른쪽 벽에 닿으면 멈춥니다.',
    alt:title+'이 홈에 걸려 오른쪽으로 밀린 부품의 이동을 막는 절개 모형',
    note:'접촉 순서가 보이도록 홈의 축 방향 틈을 확대했습니다. 실제 치수와 허용 하중은 링과 홈의 사양에 따라 달라집니다.',
    canExplode:true,view:{focus:[0,y-.02],span:5.78,height:3.72,yaw:-.42,pitch:.36,explodedSpan:8.9,
      studio:true,foot:[0,y-(housing?1.51:1.15),0]},
    timeline:{max:100,duration:6600,label:'부품을 밀어 보기',describe:p=>p>=seated?'링에 닿아 멈춤 · 부품 → 링 → 홈 벽':
      p>=firstTouch?'부품이 링에 닿음 · 두 부품이 홈의 남은 틈만큼 함께 이동':`부품을 오른쪽으로 이동 중 · 진행 ${p}%`},
    parts:[
      spread(part('seat',housing?'하우징과 안쪽 홈':'축과 바깥쪽 홈',
        housing?'하우징 안쪽 홈에 링 바깥둘레가 들어갑니다. 홈의 오른쪽 벽이 링을 받칩니다.':'축 둘레에 파인 홈이 링의 안쪽을 잡습니다. 링이 홈의 오른쪽 벽에 닿으면 힘이 축으로 이어집니다.',[0,y],5.5,retainingSeat(origin,housing)),-1.12),
      spread(part('insert','밀려 오는 부품','링에서 튀어나온 면에 먼저 닿습니다. 홈에 남은 틈이 닫히는 동안 링과 함께 더 움직입니다.',[0,y],4.7,
        metalRing(origin,insertStart-1.02,insertStart,housing?.63:.731,housing?1.043:1.103,
          {pose:moving,cut:{from:radians(141),sweep:radians(housing?246:266)}},'ground')),-.28,.63),
      spread(part('clip','리테이닝 링',housing?'링의 바깥둘레는 홈에 걸리고 안쪽 가장자리는 보어 안으로 나와 부품을 받습니다. 두 구멍은 플라이어가 물리는 자리입니다.':
        '링의 안쪽 둘레는 축 홈에 걸리고 바깥 가장자리는 축보다 높게 나와 부품을 받습니다. 두 구멍은 플라이어가 물리는 자리입니다.',
      [1.18,y],3.35,snapRing(origin,ringStart,ringStart+thickness,housing?.878:.577,housing?1.205:.925,housing,ringPose)),1.51),
      part('force','힘의 방향','첫 화살표는 부품을 미는 방향입니다. 부품이 링에 닿고 링이 홈 벽에 닿을 때마다 다음 화살표가 나타납니다.',[.5,y],5.0,[
        forceArrow(p=>{
          const x=insertStart+retainingTravel(p).part;
          return [[x-1.12,y+1.19,.37],[x-.11,y+1.19,.37]];
        }),
        forceArrow(p=>{
          const x=ringStart+retainingTravel(p).ring;
          return [[x-.16,y+.99,.72],[x+.12,y+.99,.72]];
        },firstTouch),
        forceArrow(()=>[[wall+.015,y+.99,.72],[wall+.29,y+.99,.72]],seated),
      ]),
    ],
  };
}

