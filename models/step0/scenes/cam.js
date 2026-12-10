import { camLift } from '../motion.js';
import { bolts, box, cylinder, loft, mesh, metal, part, plate, profile, radians, ring, tau, signed } from './shapes.js';

const x = -.45, centerY = 1.14, baseRadius = .92, heightChange = .736;
const rise = angle => camLift(heightChange,angle);
const lift = angle => ({offset:[0,rise(angle),0]});
const spin = angle => ({axis:'z',angle:radians(angle)});
const outline = Array.from({length:180}, (_, i) => [Math.PI/2-radians(2*i),baseRadius+rise(2*i)]);

function spring() {
  const low = 3.13, high = 4.15;
  const rows = Array.from({length:100}, (_, i) => {
    const t = i/99, phase = 5*t*tau;
    return Array.from({length:8}, (_, j) => {
      const wire = j*tau/8;
      const r = .24+.018*Math.cos(wire);
      return [r*Math.cos(phase), low+(high-low)*t+.018*Math.sin(wire), r*Math.sin(phase)];
    });
  });
  return mesh(loft(rows),[x,0,.18],metal.copper,angle => ({
    deform: ([a,y,b]) => [a,y+rise(angle)*(high-y)/(high-low),b],
  }));
}

function stage(angle) {
  if (angle < 120) return '상승';
  if (angle < 180) return '위에서 머무름';
  if (angle < 300) return '하강';
  return '아래에서 머무름';
}

export const scene = {
  title:'캠이 돌면 팔로어가 오르내린다',
  guide:'캠을 돌려 뾰족한 팔로어 끝이 어디에 닿는지 보세요. 위에서 누르는 스프링이 접촉을 유지합니다.',
  alt:'고정 가이드 아래에 스프링으로 눌린 수직 팔로어가 있고 그 끝이 아래쪽 판 캠에 닿는 모형',
  note:'뾰족한 점 접촉과 이상적인 스프링을 가정합니다. 2D 변위 선도와 같은 상승·체류·하강 각도를 씁니다.',
  view:{focus:[.0,2.64],span:6.8,height:6.6,yaw:-.38,pitch:.22},
  timeline:{
    max:360,duration:9000,label:'캠 회전각',
    describe: angle => `${angle}° · ${stage(angle)} · 팔로어 들림 ${signed(camLift(10,angle))} mm`,
  },
  parts:[
    part('cam','판 캠','둘레 반지름이 바뀌는 부분이 팔로어를 밀어 올립니다. 반지름이 일정한 구간에서는 높이가 그대로입니다.',[x,1.36],4.25,[
      plate([x,centerY,.20],outline,.30,.18,metal.brass,spin),
      ring([x,centerY,.20],.43,.36,.18,metal.dark,{axis:'z',pose:spin}),
      box([x,centerY,.20],[.16,.16,.04],metal.bright,angle => ({
        ...spin(angle),deform:([a,b,c])=>[a,b+.73,c+.16],
      })),
    ]),
    part('follower','팔로어','끝이 캠의 위쪽 점에 닿습니다. 가이드 안에서 수직으로만 움직입니다.',[x,3.41],3.15,[
      profile([x,centerY+baseRadius,.18],[[0,0],[.29,.12],[2.78,.12],[2.78,0]],metal.bright,{axis:'y',pose:lift}),
      cylinder([x,3.07,.18],.12,.30,metal.teal,{axis:'y',pose:lift}),
    ],5.6),
    part('spring','스프링','캠이 팔로어를 올리면 짧아지고 내려오면 늘어나며 팔로어를 캠 쪽으로 누릅니다.',[x,3.67,.18],2.65,[spring()]),
    part('frame','가이드와 받침','위쪽 가이드는 팔로어가 옆으로 기울지 않게 지지하고 아래 받침은 캠 축을 고정된 위치에 둡니다.',[.36,2.25],6.1,[
      box([.10,-.09,-.05],[4.91,.36,2.18],metal.base),
      box([x,.62,-.54],[.62,1.18,.64],metal.green),
      cylinder([x,centerY,-.22],1.20,.175,metal.steel,{axis:'z'}),
      box([1.55,2.13,-.34],[.49,4.07,.72],metal.green),
      box([.67,4.23,-.27],[1.94,.31,.55],metal.base),
      ring([x,4.24,.18],.35,.29,.135,metal.green,{axis:'y'}),
      box([-.17,4.24,-.04],[.32,.35,.53],metal.base),
      ...bolts([[1.9,.16,-.77],[1.9,.16,.47],[-2,.15,.62]]),
    ],5.65),
  ],
};
