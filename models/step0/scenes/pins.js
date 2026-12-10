import { cantileverRatio, cantileverShape } from '../motion.js';
import { bolts, box, cylinder, line, metal, part, profile } from './shapes.js';

const axis = 1.34;
const shortLength = 1.56;

function sample(id, name, fixedX, length) {
  const ratio = cantileverRatio(length,shortLength);
  const drop = percent => .093*ratio*percent/100;
  const origin = [fixedX,axis,0];
  const steps = Array.from({length:23}, (_, i) => [length*i/22,.14]);
  return [
    part('vise-'+id, name+' 바이스', '두 턱이 핀의 한쪽 끝을 고정합니다. 턱이 끝나는 면에서 핀이 돌출됩니다.', [fixedX-.52,.91], 2.7, [
      box([fixedX-.48,.30,0],[1.77,.49,1.56],metal.dark),
      box([fixedX-.52,.72,0],[1.18,.48,1.21],metal.green),
      ...[-.32,.32].flatMap(z => [
        box([fixedX-.33,1.14,z],[.65,.49,.38],metal.green),
        box([fixedX-.25,1.30,z*.57],[.49,.19,.11],metal.steel),
      ]),
      cylinder([fixedX-.42,.70,.66],.33,.17,metal.steel,{axis:'z'}),
      cylinder([fixedX-.42,.70,.89],.56,.058,metal.steel,{axis:'y'}),
      ...bolts([[fixedX-1.17,.56,-.60],[fixedX-1.17,.56,.60]]),
    ]),
    part('pin-'+id, name+' 핀', '같은 지름과 재료입니다. 고정단에서 처짐이 0이고, 끝으로 갈수록 아래로 더 처집니다.', [fixedX+length*.42,axis], length+1.4, [
      profile(origin,[[-.39,0],[-.39,.14],...steps,[length,0]],metal.bright,{
        sides: 22,
        pose(percent) {
          return { deform: ([x,y,z]) => [x, y-drop(percent)*cantileverShape(Math.max(0,x),length),z] };
        },
      }),
      line(percent => {
        const tip = axis-drop(percent)+.17;
        return [[fixedX+length,tip+1.13*percent/100,0],[fixedX+length,tip,0]];
      },.065,metal.copper,true),
    ]),
  ];
}

export const scene = {
  title: '같은 힘에서 길게 나온 핀이 더 휜다',
  guide: '힘을 올려 보세요. 왼쪽은 돌출이 두 배이고, 두 핀에는 같은 힘이 걸립니다.',
  alt: '한 판 위에 긴 돌출과 짧은 돌출을 나란히 놓고 바이스로 지지한 두 핀',
  note: '처짐을 눈에 띄게 확대한 모형입니다. 같은 지름과 재료의 외팔보에 같은 끝 힘을 가한 경우입니다.',
  view: { focus:[0,1.11], span:11.8, height:3.65, yaw:-.22, pitch:.33 },
  timeline: {
    max:100, initial:0, label:'두 핀에 함께 가하는 힘',
    describe: percent => percent === 0 ? '힘 0% · 두 핀이 곧습니다.' : `같은 끝 힘 ${percent}% · 긴 핀의 끝 처짐은 짧은 핀의 8배`,
  },
  parts: [
    ...sample('long','긴',-4.1,3.12), ...sample('short','짧은',1.62,shortLength),
    part('base','받침판','두 바이스 아래의 받침입니다.',[-.55,.04],11,[
      box([-.60,.04,0],[10.1,.26,2.61],metal.base),
    ]),
  ],
};
