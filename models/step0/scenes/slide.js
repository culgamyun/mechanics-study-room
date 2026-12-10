import { screwAdvance } from '../motion.js';
import { bolts, box, cylinder, metal, part, radians, ring, signed, thread } from './shapes.js';

const axis = 1.02, pitch = .80, gearRatio = 3;
const spin = angle => ({angle:-radians(angle)});
const motorSpin = angle => ({angle:-radians(angle*gearRatio)});
const advance = angle => ({offset:[screwAdvance(pitch,1,angle/360).travel,0,0]});

export const scene = {
  title:'이송나사를 돌리면 테이블이 움직인다',
  guide:'감속기 출력의 이송나사 각도를 바꿔 보세요. 나사에 끼운 너트와 테이블은 레일을 따라 함께 이동합니다.',
  alt:'모터와 감속기에 이어진 나사 양옆으로 평행한 레일이 있고, 너트에 연결된 테이블이 레일 위에 놓인 모형',
  note:'감속비 3:1과 리드 4 mm의 가상 장치입니다. 감속기 내부 기어와 제어기의 되먹임은 기존 도식에서 확인할 수 있습니다.',
  view:{focus:[.05,1.0],span:11.5,height:4.65,yaw:-.39,pitch:.51},
  timeline:{
    max:720,duration:9150,label:'이송나사 회전각',
    describe: angle => `모터 ${angle*gearRatio}° · 나사 ${angle}° · 테이블 ${signed(screwAdvance(4,1,angle/360).travel,2)} mm 이동`,
  },
  parts:[
    part('motor','모터','모터 몸체는 고정되고 안쪽 회전축이 감속기로 운동을 보냅니다.',[-3.9,1.06],3.0,[
      box([-3.91,.39,0],[1.69,.51,1.12],metal.base),
      cylinder([-3.88,axis,0],1.81,.63,metal.blue),
      ...Array.from({length:6},(_,i)=> ring([-4.54+i*.23,axis,0],.073,.70,.61,metal.blue)),
      ring([-2.98,axis,0],.15,.58,.24,metal.steel),
      cylinder([-2.83,axis,0],.49,.22,metal.steel,{pose:motorSpin}),
      box([-2.85,axis,0],[.16,.06,.09],metal.copper,angle=>({
        ...motorSpin(angle),deform:([x,y,z])=>[x,y+.218,z],
      })),
    ]),
    part('reducer','감속기','이 예에서는 입력이 세 바퀴 돌면 출력 나사가 한 바퀴 돕니다. 색이 다른 축 표식으로 비교하세요.',[-2.13,1.02],2.6,[
      box([-2.16,.92,0],[1.07,1.46,1.51],metal.brass,undefined,.15),
      ...bolts([[-2.55,1.69,.51],[-1.77,1.69,.51],[-2.55,1.69,-.51],[-1.77,1.69,-.51]]),
      ring([-1.60,axis,0],.19,.45,.24,metal.dark),
    ]),
    part('screw','이송나사','제자리에서 회전하며 너트를 밀어냅니다. 한 바퀴에 리드만큼 이동합니다.',[1.43,axis],7.1,[
      cylinder([1.27,axis,0],6.03,.20,metal.steel,{pose:spin}),
      ...thread([0,axis,0],-1.31,3.82,pitch,1,.194,.30,metal.teal,spin),
      ring([4.28,axis,0],.38,.46,.215,metal.steel),
      box([4.28,.57,0],[.43,.57,.71],metal.base),
    ]),
    part('table','너트와 테이블','이송나사를 감싼 너트가 테이블 아래에 연결돼 있습니다. 레일 때문에 회전할 수 없어 테이블과 함께 직선으로 이동합니다.',[1.40,1.21],5.8,[
      ring([.52,axis,0],.65,.42,.305,metal.brass,{pose:advance}),
      box([.52,1.43,0],[.79,.22,.53],metal.copper,advance),
      box([.52,1.65,0],[1.50,.28,2.11],metal.steel,advance),
      ...[-.99,.99].map(z=>box([.52,1.08,z],[1.25,.82,.46],metal.blue,advance)),
      ...[-.68,0,.68].map(z=>box([.52,1.80,z],[1.20,.035,.08],metal.dark,advance,.015)),
    ]),
    part('rails','레일과 받침판','나사와 평행한 두 레일이 움직임을 한 방향으로만 안내합니다.',[.13,.34],10.3,[
      box([-.10,.03,0],[10.26,.38,3.21],metal.base),
      ...[-.99,.99].flatMap(z=>[
        box([1.42,.42,z],[6.20,.42,.31],metal.dark),
        box([1.42,.65,z],[6.20,.12,.23],metal.bright),
      ]),
      ...bolts([[-4.81,.26,-1.31],[-4.81,.26,1.31],[4.68,.26,-1.32],[4.68,.26,1.32]]),
    ]),
  ],
};
