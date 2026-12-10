import { box, metal, part } from '../scenes/shapes.js';
import { bearingComponents } from './bearings.js';
import { spin } from './geometry.js';
import { bearingCut, flatMetal, metalRing, turnedMetal } from './turned-metal.js';

const y=1.62;
const seats=[-1.48,1.62];
const rings=seats.map(x=>bearingComponents([x,y,0],'rnu'));

export const scene = {
  title:'D2 부품표의 이송축 · RNU 304 두 개',
  guide:'부품표 22쪽 아래 단면처럼 한 축의 떨어진 두 곳에 롤러 지지가 있습니다. 축의 표식과 롤러의 움직임을 비교하세요.',
  alt:'D2-a-Mp 205 도면의 이송축을 바탕으로 두 RNU 롤러 지지와 축 둘레 링 위치를 단순화한 부분 단면',
  note:'ESCO D2 부품표 PDF 22쪽 아래 D2-a-Mp 205를 대조했습니다. 밝은 축·두 롤러 지지·A28 표기 위치의 관계를 단순화했으며, 움직임과 내부 치수는 학습용입니다. 현장 개조 호기는 명판과 부품 번호를 대조해야 합니다.',
  view:{focus:[0,y],span:10.2,height:4.2,yaw:-.49,pitch:.32,studio:true},
  timeline:{max:720,duration:10500,label:'이송축 회전각',describe:a=>`이송축 ${a}° · 두 RNU 지지에서 롤러가 축 표면을 따라 구름`},
  parts:[
    part('shaft','이송축','D2-a-Mp 205의 Arbre avancement입니다. RNU 계열에는 별도 내륜이 없어 롤러 안쪽의 구름 면이 축에 놓입니다.',[0,y],8.7,[
      ...turnedMetal([0,y,0],[[-4.15,0],[-4.15,.48],[-3.64,.48],[-3.64,.69],[-2.79,.69],[-2.79,.89],
        [-.82,.89],[-.82,.70],[-.65,.70],[-.65,.77],[.87,.77],[.87,.89],[2.50,.89],[2.50,.67],
        [3.28,.67],[3.28,.49],[3.94,.49],[3.94,0]],{pose:spin}),
      box([2.83,y,0],[.41,.025,.115],metal.copper,a=>({...spin(a),deform:([x,y,z])=>[x,y+.668,z]})),
    ]),
    ...rings.map((r,i)=>part('bearing-'+i,'RNU 304 · '+(i===0?'왼쪽':'오른쪽'),
      '도면에 두 개로 표시된 원통 롤러 베어링 중 하나입니다. 롤러는 바깥 고리와 축 사이에서 반경 방향 힘을 받습니다.',
      [seats[i],y],4.6,[...r.outer,...r.elements,...r.cage])),
    part('retainer','축 둘레 링 · A28 표기','같은 단면에 A28×1.5 표기가 있습니다. 홈에 걸리는 링의 원리는 별도 리테이닝 링 모형에서 확인할 수 있습니다.',[-.73,y],3.6,[
      ...metalRing([-.735,y,0],-.0775,.0775,.704,.92,
        {pose:spin,cut:{from:.34,sweep:Math.PI*2-.60}},'oxide'),
    ]),
    part('support','주변 받침 · 간략 단면','두 바깥 고리의 상대 위치를 보이기 위해 받침 일부만 그렸습니다.',[0,y],7.9,[
      ...seats.flatMap(x=>metalRing([x,y,0],-.43,.43,1.541,1.74,{cut:bearingCut},'shaft')),
      flatMetal(box([0,-.03,0],[5.77,.32,2.55],metal.base)),
    ]),
  ],
};
