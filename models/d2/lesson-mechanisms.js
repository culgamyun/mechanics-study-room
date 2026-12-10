import {axis,ball,box,clamp,disc,group,metal,path,reveal,ring,rod,smooth,tau,wheel} from './lesson-geometry.js';

export function controls({world,tag}) {
  const motor=wheel(world,[-2,.25,0],.55,metal.guide);
  rod(motor,[.12,0,0],[.83,0,0],.105,metal.steel);
  const camshaft=group(world,[.8,.25,0]);
  rod(camshaft,[-1.95,0,0],[1.35,0,0],.11,metal.steel);
  for(const x of [-.35,.25,.8])rod(camshaft,[x-.09,.12,0],[x+.09,.12,0],.43,metal.move);
  ball(camshaft,[1.27,.47,0],.09,metal.point);
  ring(world,[2.12,.25,0],.14,.57,.52,metal.dark);
  box(world,[2.17,.83,0],[.21,.13,.23],metal.point);
  const clutch=ring(world,[-1.15,.25,0],.32,.34,.108,metal.contact);
  const panel=box(world,[-1.8,-.88,.36],[1.65,.5,.48],metal.base);
  for(const [i,c] of [metal.contact,metal.point,0xe89089].entries())ball(panel,[-.45+i*.36,.16,.25],.09,c);
  box(world,[.9,-.59,0],[2.5,.26,1.15],metal.dark);
  tag('구동부',[-2,1.02,0]);tag('캠축', [.8,1.05,0]);tag('0° 기준', [2.14,.83,0]);
  return {title:'조작반과 캠축',note:'구동부, 캠축 및 기준 위치를 펼쳐 놓은 개념 모형입니다.',span:5.8,control:'사이클 진행',options:['사이클 계속','원점 정지 요청'],
    pose(t,mode){
      const turn=t*2,cam=mode?Math.min(1,turn):turn,stopped=mode&&turn>=1;
      motor.rotation.x=turn*tau;camshaft.rotation.x=cam*tau;clutch.position.x=stopped?-1.41:-1.15;
      const angle=Math.round((cam%1)*360)%360;
      return stopped?'캠축 0° 정지 · 구동부는 회전할 수 있습니다.':`캠축 ${angle}° · ${mode?'진행 중인 사이클을 마치고 원점에서 멈춥니다.':'구동부와 연결되어 회전 중입니다.'}`;
    }};
}

export function fluids({world,tag}) {
  const head=ring(world,[.12,.25,0],.86,.62,.22,metal.steel,true);
  rod(world,[-2,.25,0],[1.8,.25,0],.085,metal.wire);
  box(head,[.47,.43,-.07],[.35,.26,.20],metal.point);
  ring(world,[-.12,1.30,-.04],.31,.17,.11,metal.steel).rotation.z=Math.PI/2;
  ball(world,[-.18,.80,.14],.10,metal.oil);
  box(world,[1.12,-1.03,0],[2.50,.23,1.45],metal.base);
  for(const x of [-.20,2.45])box(world,[x,-.83,0],[.13,.55,1.45],metal.dark);
  box(world,[1.10,-.83,-.73],[2.58,.55,.12],metal.dark);
  box(world,[2.03,-.73,.02],[.38,.62,.48],metal.guide);
  const circuits=[
    {name:'적하 오일러',color:metal.oil,points:[[-.12,1.47,0],[-.12,1.14,0],[-.12,.78,-.055]]},
    {name:'볼 오일러',color:metal.oil,points:[[-.50,1.18,.28],[-.22,.85,.14],[.06,.69,.03],[.40,.63,.01]]},
    {name:'절삭유 순환',color:metal.fluid,points:[[1.05,-.88,.51],[2.03,-.72,.16],[2.2,-.20,-.50],[1.65,1.0,-.43],[.84,.83,.04],[.63,.27,.03],[.65,-.55,.16],[1.05,-.88,.51]]},
  ].map(({name,color,points})=>{
    const node=group(world),route=path(node,points,.023,color);
    const dots=Array.from({length:6},()=>ball(node,[0,0,0],.056,color));
    tag(name,points[0],node);return {node,route,dots};
  });
  tag('절삭점',[.66,.34,.08]);
  return {title:'윤활유와 절삭유',note:'경로를 구분하기 위한 모형입니다. 배관 위치와 유량은 학습용입니다.',span:5.35,target:[.35,.1,0],control:'흐름 따라가기',options:['적하 오일러','볼 오일러','절삭유'],
    pose(t,mode){
      circuits.forEach(({node,route,dots},i)=>{
        node.visible=mode===i;if(node.visible)dots.forEach((dot,k)=>dot.position.copy(route.curve.getPointAt((t+k/dots.length)%1)));
      });
      return ['적하 오일러에서 움직이는 면으로 유막을 공급합니다.','볼 타입 주입구에서 공구 암의 접촉부로 윤활유가 갑니다.','절삭점에 닿은 절삭유는 받이로 떨어져 탱크와 필터 쪽으로 돌아갑니다.'][mode];
    }};
}

export function coil({world,tag}) {
  const centre=[-2.15,.10,-.28],holder=group(world,centre);holder.rotation.y=-Math.PI/2;
  wheel(holder,[0,0,0],1.12,metal.steel);wheel(holder,[-.45,0,0],1.12,metal.guide);
  const turns=6,end=.5,points=[];
  for(let k=0;k<=turns*30;k++){
    const t=k/(turns*30),a=t*turns*tau+end;points.push([centre[0]+.89*Math.cos(a),centre[1]+.89*Math.sin(a),centre[2]-.38+t*.38]);
  }
  path(world,points,.071,metal.wire);
  box(world,[-2.15,-1.18,-.5],[1.7,.22,1.35],metal.base);
  const cleaner=ring(world,[.50,.53,0],.58,.34,.11,metal.guide,true);
  const straight=ring(world,[2.06,.53,0],.64,.52,.125,metal.steel,true);
  for(const node of [cleaner,straight])box(node,[0,-.72,-.10],[.68,.59,.63],metal.base);
  const lead=path(world,[points.at(-1),[-.61,.62,-.08],[.08,.53,0],[.89,.53,0],[1.82,.53,0],[2.58,.53,0]],.062,metal.wire);
  const tip=ball(world,points.at(-1),.087,metal.point);
  tag('코일 풀개',[-2.15,1.33,-.26]);tag('클리너',[.50,.94,0]);tag('교정기 입구',[2.04,1.14,0]);
  return {title:'코일에서 교정기까지',note:'금색은 선재입니다. 선단이 지나가는 경로를 순서대로 확인하세요.',span:6.3,control:'선재 선단',initial:.17,
    pose(t){
      reveal(lead,t);tip.position.copy(lead.curve.getPointAt(t));const x=tip.position.x;
      return x<.21?'코일에서 풀린 선단이 클리너 앞으로 이동합니다.':x<.84?'선단이 와이어 클리너를 지납니다.':x<1.74?'선재가 교정기 입구 쪽으로 이어집니다.':'선재가 교정기 입구의 중심을 통과합니다.';
    }};
}

function belt(parent,x1,x2,r1,r2) {
  const a=Math.acos((r1-r2)/(x2-x1)),pts=[];
  for(let k=0;k<=32;k++){
    const th=a+(tau-2*a)*k/32;pts.push([x1+r1*Math.cos(th),r1*Math.sin(th),0]);
  }
  for(let k=0;k<=32;k++){
    const th=-a+2*a*k/32;pts.push([x2+r2*Math.cos(th),r2*Math.sin(th),0]);
  }
  pts.push(pts[0]);return path(parent,pts,.065,metal.dark).curve;
}

export function speeds({world,tag}) {
  const r1=.61;
  const setups=[{r2:.91,name:'풀리',gear:false},{r2:.40,name:'로터 풀리',gear:false},{r2:.91,name:'맞물린 기어',gear:true}].map(({r2,name,gear})=>{
    const node=group(world),x1=gear?-.76:-1.27,x2=gear?.76:1.27;
    function drive(x,r,base,phase) {
      const rotor=group(node,[x,0,0]);
      if(gear){
        const teeth=Math.round(r*20);
        const polygon=Array.from({length:teeth*4},(_,i)=>{
          const a=i/(teeth*4)*tau,R=r*(i%4===1||i%4===2?1.08:.93);return [R*Math.cos(a),R*Math.sin(a)];
        });
        disc(rotor,[0,0,0],polygon,.28,base);ball(rotor,[r*.65,0,.19],.084,metal.point);
      }else{
        const baseWheel=wheel(rotor,[0,0,0],r,base);baseWheel.rotation.y=-Math.PI/2;
      }
      rotor.rotation.z=phase;
      rod(node,[x,0,-.73],[x,0,.23],.12,metal.steel);return rotor;
    }
    const a=drive(x1,r1,metal.move,0),b=drive(x2,r2,metal.steel,.06);
    if(!gear)belt(node,x1,x2,r1,r2);
    tag('구동축',[x1,.81,.05],node);tag(name,[x2,r2+.24,.05],node);
    return {node,a,b,ratio:gear?Math.round(r1*20)/Math.round(r2*20):r1/r2,sign:gear?-1:1};
  });
  box(world,[0,-1.18,-.50],[3.8,.22,.82],metal.base);
  return {title:'풀리와 기어의 회전비',note:'학습용 비율입니다. 생산 속도, 공구 헤드와 교정기 로터의 회전수는 각각 확인합니다.',view:[.25,.30,1],span:5.6,control:'구동축 회전',options:['큰 종동 풀리','작은 로터 풀리','기어 한 쌍'],
    pose(t,mode){
      setups.forEach(({node,a,b,ratio,sign},i)=>{node.visible=i===mode;a.rotation.z=t*tau;b.rotation.z=.06+t*tau*ratio*sign;});
      const {ratio,sign}=setups[mode];
      return `구동축 ${t.toFixed(2)}바퀴 · 종동축 ${(t*ratio).toFixed(2)}바퀴 · ${sign<0?'반대 방향':'같은 방향'}`;
    }};
}

const camHeight=t=> t<.16?0:t<.42?smooth((t-.16)/.26):t<.65?1:1-smooth((t-.65)/.25);
export function cams({world,tag}) {
  const rotor=group(world,[0,-.28,0]);
  const outline=Array.from({length:360},(_,i)=>{
    const t=i/360,a=Math.PI/2-t*tau,r=.86+.48*camHeight(t);
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  disc(rotor,[0,0,0],outline,.38,metal.steel);
  rod(world,[0,-.28,-.72],[0,-.28,.22],.17,metal.dark);
  axis(world,[0,-1.45,.27],[0,2.15,.27]);
  ball(rotor,[0,.67,.23],.072,metal.point);
  const follower=group(world,[0,0,0]),radius=.18;
  const roller=rod(follower,[0,0,-.29],[0,0,.29],radius,metal.contact);
  rod(follower,[0,.12,0],[0,.91,0],.105,metal.move);
  box(world,[0,1.82,-.25],[.68,.15,.39],metal.dark);
  tag('가상 공구 캠',[-.61,-.25,.21]);tag('팔로어',[0,.14,.32],follower);
  return {title:'캠이 팔로어를 밀어 올리는 과정',note:'가상 캠 윤곽입니다. 상승·유지·복귀 구간을 돌려 비교하세요.',view:[.30,.23,1],target:[0,.38,0],span:4.4,height:3.95,control:'캠 회전각',initial:.05,
    pose(t){
      const a=t*tau,c=Math.cos(a),s=Math.sin(a);rotor.rotation.z=a;
      // The roller centre follows the envelope of the sampled cam, including along the ramps.
      let y=0;
      for(const [u,v] of outline){const x=u*c-v*s;if(Math.abs(x)<radius)y=Math.max(y,u*s+v*c+Math.sqrt(radius*radius-x*x));}
      follower.position.y=y-.28;roller.rotation.y=-a*3;
      const stage=t<.16||t>=.9?'낮은 위치 유지':t<.42?'상승':t<.65?'높은 위치 유지':'복귀';
      return `캠 ${Math.round(t*360)}° · ${stage} · 팔로어 높이 ${Math.round(clamp((y-.86-radius)/.48)*100)}%`;
    }};
}
