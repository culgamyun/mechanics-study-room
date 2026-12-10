import { box, cylinder, line, mesh, metal, part, profile, radians, tau } from '../scenes/shapes.js';
import { ball } from './geometry.js';

const x=.20, lower=.98, upper=3.58, driver=.73, driven=.55;
const alpha=Math.acos((driver-driven)/(upper-lower));
const point = (cy,r,a) => [x,cy+r*Math.cos(a),r*Math.sin(a)];
const arc = (cy,r,a,b) => ({ length:r*(b-a), point:s=>point(cy,r,a+s/r) });
function span(a,b) {
  const length=Math.hypot(...b.map((v,i)=>v-a[i]));
  return { length, point:s=>a.map((v,i)=>v+(b[i]-v)*s/length) };
}
const path = [
  arc(lower,driver,alpha,tau-alpha),
  span(point(lower,driver,-alpha),point(upper,driven,-alpha)),
  arc(upper,driven,-alpha,alpha),
  span(point(upper,driven,alpha),point(lower,driver,alpha)),
];
const total=path.reduce((s,edge)=>s+edge.length,0);
function beltPoint(s) {
  let at=((s%total)+total)%total;
  for(const edge of path){
    if(at<edge.length)return edge.point(at);
    at-=edge.length;
  }
  return path[0].point(0);
}
const beltWidth=.17, thickness=.07, sample=100;
const vertices=Array.from({length:sample},(_,i)=>{
  const s=total*i/sample, c=beltPoint(s), before=beltPoint(s-.001), after=beltPoint(s+.001);
  const dy=after[1]-before[1],dz=after[2]-before[2], n=Math.hypot(dy,dz);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*beltWidth/2,c[1]+v*thickness*dz/n,c[2]-v*thickness*dy/n]);
}).flat();
const faces=Array.from({length:sample},(_,i)=>Array.from({length:4},(_,k)=>{
  const m=(k+1)%4,j=(i+1)%sample;
  return [i*4+k,i*4+m,j*4+m,j*4+k];
})).flat();

function pulley(y,r,ratio,color) {
  const pose=a=>({angle:radians(a)*ratio});
  return [
    profile([x,y,0],[[-.32,0],[-.32,r-.08],[-.17,r+.103],[-.084,r+.08],
      [-.055,r-.038],[.055,r-.038],[.084,r+.08],[.17,r+.103],[.32,r-.08],[.32,0]],color,{pose}),
    cylinder([-.44,y,0],.65,.24,metal.steel,{pose}),
    box([x,y,0],[.035,.11,.12],metal.copper,a=>({...pose(a),deform:([u,v,w])=>[u+.326,v+r*.66,w]})),
  ];
}

export const scene={
  title:'D2 도면의 모터·벨트·풀리',
  guide:'모터 쪽 아래 풀리가 돌면 벨트가 움직이고, 위쪽 풀리가 힘을 받아 돕니다. 주황색 표시를 따라 각각의 움직임을 비교하세요.',
  alt:'아래쪽 모터 풀리와 위쪽 풀리가 닫힌 띠로 연결된 D2 부품표의 단순화 모형',
  note:'D2 부품표 PDF 39쪽 C-C 단면에서 두 풀리와 벨트 경로를 확인했습니다. 풀리 크기·속도비·회전 방향은 운동을 보여 주기 위한 예시입니다.',
  view:{focus:[-.21,2.03,0],span:7.6,height:5.7,yaw:-1.17,pitch:.25,side:[-Math.PI/2,0]},
  timeline:{max:360,duration:7100,label:'아래 풀리 회전각',describe:a=>`모터 쪽 풀리 ${a}° · 벨트를 따라 위쪽 풀리로 회전 전달`},
  parts:[
    part('motor','모터·아래 풀리','아래 모터 축이 풀리를 돌려 벨트와 접촉하는 둘레에서 힘을 건넵니다.',[-.72,lower],4.25,[
      cylinder([-1.36,lower,0],1.65,.69,metal.blue),
      box([-1.35,.26,0],[1.43,.29,1.18],metal.green),
      ...pulley(lower,driver,1,metal.steel),
    ]),
    part('belt','벨트','두 풀리 사이를 순환합니다. 접촉부가 벨트를 당기고, 벨트가 반대쪽 풀리의 둘레를 당깁니다.',[x,2.23],5.6,[
      mesh({vertices,faces},[0,0,0],metal.dark),
      ...[.2,2.3,4.45].map(start=>ball([0,0,0],.071,metal.copper,a=>({offset:beltPoint(start+driver*radians(a))}))),
    ],5.5),
    part('driven','위쪽 풀리','벨트가 건넨 힘으로 위쪽 풀리와 연결 축이 돕니다.',[x,upper],3.9,pulley(upper,driven,driver/driven,metal.brass)),
    part('frame','고정 받침','도면의 위치를 보여 주기 위한 단순 받침입니다. 두 축 사이 간격을 유지합니다.',[-.6,2.0],6.2,[
      box([-1.38,1.99,-.83],[.52,3.83,.31],metal.base),
      box([-1.02,3.58,-.04],[1.01,.54,.41],metal.green),
      box([-1.29,.01,0],[2.83,.32,2.47],metal.base),
      line(()=>[[-.49,lower,.03],[-.49,upper,.03]],.023,metal.blue),
    ]),
  ],
};
