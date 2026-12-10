import { crankSlider } from '../motion.js';
import { bolts, box, cylinder, line, metal, part, radians, ring, signed } from './shapes.js';

const start = -2.72, y = 1.48, z = .52, radius = .78, rod = 3.12;
const model = angle => crankSlider(radius,rod,angle);
const spin = angle => ({axis:'z',angle:radians(angle)});
const pinOffset = angle => {
  const { pinX,pinY } = model(angle);
  return {offset:[pinX,pinY,0]};
};
const carriage = angle => ({offset:[model(angle).x,0,0]});
const pivots = angle => {
  const k = model(angle);
  return [[start+k.pinX,y+k.pinY,z],[start+k.x,y,z]];
};

export const scene = {
  title:'크랭크 한 바퀴와 슬라이더의 왕복',
  guide:'회전각을 바꿔 보세요. 크랭크 핀은 원을 그리고 슬라이더 핀은 직선 위에서만 오갑니다.',
  alt:'왼쪽 회전 원판의 중심에서 벗어난 핀이 연결봉으로 오른쪽 직선 가이드의 슬라이더에 연결된 모형',
  note:'크랭크 반지름 20 mm, 연결봉 80 mm의 교육용 예시입니다. 두 끝 사이 행정은 40 mm입니다.',
  view:{focus:[-.20,1.07],span:9.32,height:4.1,yaw:-.28,pitch:.35},
  timeline:{
    max:360,duration:7800,label:'크랭크 회전각',
    describe: angle => `${angle}° · 안쪽 끝부터 ${signed(crankSlider(20,80,angle).fromInner)} mm · 전체 행정 40 mm`,
  },
  parts:[
    part('crank','크랭크·편심 핀','핀은 원판 중심에서 떨어져 있습니다. 원판이 한 바퀴 돌면 핀이 중심 둘레를 한 바퀴 돕니다.',[start,y,.25],3.1,[
      cylinder([start,y,.12],.35,1.02,metal.blue,{axis:'z',pose:spin}),
      box([start,y,.12],[.81,.15,.06],metal.teal,angle=>({
        ...spin(angle),deform:([x,a,b])=>[x+.40,a,b+.20],
      })),
      cylinder([start,y,.42],.37,.18,metal.brass,{axis:'z',pose:pinOffset}),
      cylinder([start,y,.34],.17,.15,metal.bright,{axis:'z'}),
    ]),
    part('rod','연결봉','양쪽 핀에 연결되어 각도가 바뀝니다. 중심 간 길이는 일정합니다.',[-.95,1.43,z],5.6,[
      line(pivots,.12,metal.brass),
      ring([start,y,z],.20,.22,.174,metal.steel,{axis:'z',pose:pinOffset}),
      ring([start,y,z],.20,.22,.174,metal.steel,{axis:'z',pose:carriage}),
    ]),
    part('slide','슬라이더','가이드가 위아래와 좌우 회전을 막아 축을 따라 왕복합니다.',[.47,y,.40],5.0,[
      box([start,y,.04],[1.14,.59,.74],metal.teal,carriage),
      cylinder([start,y,.42],.39,.17,metal.bright,{axis:'z',pose:carriage}),
    ]),
    part('frame','고정축·가이드','원판 중심을 고정하고, 슬라이더가 지나가는 길을 곧게 유지합니다.',[-.48,.63],8.2,[
      box([-.46,.06,.0],[7.56,.30,2.47],metal.base),
      box([start,.74,-.29],[.72,1.14,.76],metal.green),
      cylinder([start,y,-.29],1.01,.20,metal.dark,{axis:'z'}),
      box([.44,.74,.0],[3.66,1.04,1.48],metal.green),
      ...[-.50,.51].map(d => box([.45,1.25,d],[3.67,.18,.18],metal.steel)),
      ...bolts([[-3.6,.27,-.92],[-3.6,.27,.92],[2.70,.27,-.93],[2.70,.27,.93]]),
    ]),
  ],
};
