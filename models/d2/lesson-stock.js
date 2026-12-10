import {axis,ball,bentStock,box,dimension,disc,group,metal,pointArrow,profile,ring,rod,smooth,tau} from './lesson-geometry.js';

export function straightener({world,tag}) {
  const rotor=group(world),last=.97;
  ring(rotor,[0,0,0],2.49,.63,.51,metal.dark,true);
  for(const x of [-1.12,-.65,.65,last]){
    ring(rotor,[x,0,0],.16,.47,.113,metal.guide,true);
    box(rotor,[x,-.52,0],[.18,.23,.37],metal.guide);
  }
  const overbend=group(rotor);
  const outline=[[-.21,.49],[-.21,.17],[-.105,.09],[.105,.09],[.21,.17],[.21,.49]];
  disc(overbend,[0,0,-.055],outline,.17,metal.contact);
  rod(overbend,[0,.44,-.065],[0,.76,-.065],.064,metal.steel);
  profile(world,[1.65,0,0],[[-.27,.106],[-.27,.29],[.12,.29],[.27,.23],[.27,.106],[-.27,.106]],metal.steel,true);
  axis(world,[-2.5,0,.008],[2.43,0,.008]);
  const bend=bentStock(world,-2.5,2.4,.086,x=>Math.abs(x)<.62?(1-(x/.62)**2)**2:0);
  box(world,[0,-.89,-.31],[2.5,.24,1.31],metal.base);
  tag('로터와 고정 조',[-.89,.78,0],rotor);tag('과굽힘 조',[0,.60,-.04],overbend);tag('전방 지지 부싱',[1.67,.42,0]);
  return {title:'교정기 로터와 전방 지지 부싱',note:'로터 내부의 네 고정 조와 가운데 과굽힘 조를 펼쳐 보입니다. 굽힘량은 확대했습니다.',view:[.33,.35,1],span:5.75,control:'관찰 위치',options:['로터 회전','과굽힘 조'],initial:.23,
    pose(t,mode){
      const deflection=mode?-.33*smooth(t):0;
      rotor.rotation.x=mode?0:t*tau;overbend.position.y=deflection;bend(deflection);
      return mode?(t>.08?'가운데 조가 중심선 너머로 선재를 굽힙니다. 양쪽 조와 전방 부싱이 선재를 받칩니다.':'과굽힘 조가 중심선 쪽의 기준 위치에 있습니다.'):'고정 조 네 개는 로터와 함께 선재 둘레를 돕니다. 전방 부싱은 통과하는 소재를 받칩니다.';
    }};
}

export function slideClamp({world,tag}) {
  for(const z of [-.53,.53])box(world,[-.75,-.64,z],[4.45,.18,.19],metal.guide);
  const carriage=group(world,[-1.0,0,0]);
  box(carriage,[0,-.42,0],[1.58,.32,1.42],metal.move);
  ring(carriage,[0,0,0],1.35,.51,.30,metal.steel,true);
  const jawX=1.33,near=box(world,[jawX,0,.40],[.24,.29,.62],metal.guide);
  const far=box(world,[jawX,0,-.66],[.24,.29,.62],metal.contact);
  const wire=group(world);
  rod(wire,[-3.4,0,0],[2,0,0],.09,metal.wire);
  ring(wire,[1.72,0,0],.07,.104,.087,metal.point);
  dimension(world,[-1.70,-.82,.3],[-.57,-.82,.3]);
  tag('슬라이드·로터',[0,.59,0],carriage);tag('클램핑 조',[jawX,.39,.24]);tag('소재 표식',[1.72,.17,0],wire);
  return {title:'전진·복귀와 소재 클램핑',note:'청색 슬라이드와 금색 선재를 구분하세요. 주황 표식은 선재의 이동을 보여 줍니다.',span:6.45,target:[-.1,-.1,0],control:'한 사이클',options:['정상 파지','파지 없음 비교'],initial:.20,
    pose(t,mode){
      const forward=smooth(t/.44),back=smooth((t-.55)/.45),returning=t>=.55;
      const grip=mode?0:smooth((t-.43)/.12);
      carriage.position.x=-1.68+1.12*(forward-back);
      far.position.z=-.66+.26*grip;near.position.z=.40;
      wire.position.x=.63*(forward-(mode?.68:0)*back);
      return returning?(mode?'비교 모형 · 고정되지 않은 선재가 슬라이드에 끌려갑니다.':'복귀 · 클램핑 조가 선재를 붙들고 슬라이드만 돌아옵니다.'):
        t>.43?'전진 끝 · 다음 복귀를 앞두고 클램핑 조가 닫히는 구간입니다.':'전진 · 클램핑 조가 열려 선재가 슬라이드와 같은 방향으로 이동합니다.';
    }};
}

export function feedRolls({world,tag}) {
  const wire=group(world);
  rod(wire,[-2.8,0,0],[1.18,0,0],.090,metal.wire);
  ring(wire,[.03,0,0],.082,.105,.09,metal.point);
  const face=profile(world,[1.48,0,0],[[-.66,.116],[-.66,.50],[.03,.50],[.32,.28],[.32,.116],[-.66,.116]],metal.steel,true);
  box(face,[-.34,-.52,-.20],[1.1,.22,1],metal.base);
  axis(world,[-2.5,0,0],[2.48,0,0]);
  const configs=[[[-.45,.49],[-.13,.49],[-.09,.46],[-.045,.422],[0,.410],[.045,.422],[.09,.46],[.13,.49],[.45,.49]],
    [[-.45,.49],[-.14,.49],[0,.389],[.14,.49],[.45,.49]]];
  const rollerPairs=configs.map(contour=>[-1,1].map(sign=>{
    const node=group(world,[-.96,sign*.5,0]);node.rotation.y=-Math.PI/2;
    const roller=profile(node,[0,0,0],[[-.45,.115],...contour,[.45,.115],[-.45,.115]],metal.move);
    for(let i=0;i<5;i++){
      const a=i/5*tau;ball(roller,[.462,.32*Math.cos(a),.32*Math.sin(a)],.042,metal.steel);
    }
    return {node,roller,sign};
  }));
  tag('이송 롤러',[-.96,1.1,0]);tag('헤드 가이드 부싱',[1.43,.59,0]);
  return {title:'이송 롤러 홈과 가이드 부싱',note:'형상을 보이기 위해 롤러 홈과 선재를 확대했습니다. 두 홈은 접촉 모양을 비교합니다.',view:[.68,.36,1],span:6.0,control:'선재 이송',options:['원형 홈','V홈'],initial:.24,
    pose(t,mode){
      wire.position.x=t*1.44;
      rollerPairs.forEach((pair,i)=>pair.forEach(({node,roller,sign})=>{
        node.visible=i===mode;roller.rotation.x=sign*t*1.44/.43;
      }));
      const touch=mode?'V홈의 양 경사면이 선재의 좁은 구간을 받칩니다.':'원형 홈이 선재의 곡면을 감싸 받칩니다.';
      return t>.43?`${touch} 전진한 선재는 헤드 가이드 부시를 통과합니다.`:touch;
    }};
}

function insert(parent,position) {
  return disc(parent,position,[[0,0],[-.12,.24],[-.07,.63],[.22,.63],[.24,.22]],.24,metal.point);
}

export function headAxes({world,tag}) {
  profile(world,[-1.28,0,0],[[-.62,.16],[-.62,.69],[.08,.69],[.29,.53],[.29,.16],[-.62,.16]],metal.dark,true);
  profile(world,[-.87,0,0],[[-.57,.13],[-.57,.37],[.45,.37],[.63,.23],[.63,.13],[-.57,.13]],metal.steel,true);
  rod(world,[-2.27,0,0],[.13,0,0],.117,metal.wire);
  const tool=group(world);
  box(tool,[.07,.72,0],[.55,.42,.38],metal.move);
  insert(tool,[0,0,0]);
  const body=rod(world,[0,0,0],[1,0,0],.28,metal.wire),head=rod(world,[0,0,0],[1,0,0],.43,metal.wire);
  const radial=dimension(world,[.55,.05,.25],[.55,.54,.25]);
  const axial=dimension(world,[.62,-.64,.22],[1.48,-.64,.22]);
  axis(world,[-2.3,0,.01],[2.19,0,.01]);
  tag('공구 끝',[0,.105,.15],tool);tag('가공 결과',[1.58,.58,0]);
  return {title:'반경 방향과 축 방향',note:'금색 핀은 조정 후의 가공 결과를 확대해 보여 줍니다.',view:[.19,.35,1],span:5.5,control:'공구 위치',options:['반경 · 외경','축 방향 · 어깨'],initial:.3,
    pose(t,mode){
      const radius=mode?.30:.36-.18*t,shoulder=mode?.73+.63*t:1.02;
      tool.position.set(mode?shoulder-.35:.38,radius,0);
      body.position.x=shoulder/2;body.scale.set(radius/.28,shoulder,radius/.28);
      head.position.x=(shoulder+1.96)/2;head.scale.y=1.96-shoulder;
      radial.visible=mode===0;axial.visible=mode===1;
      pointArrow(radial,[.67,.05,.24],[.67,radius+.17,.24]);
      pointArrow(axial,[.23,-.58,.24],[shoulder,-.58,.24]);
      return mode?'날끝이 선재와 나란히 움직이면 핀의 어깨 위치가 달라집니다.':'날끝이 중심 쪽으로 접근하면 가공부 외경이 작아집니다.';
    }};
}

export function toolSetup({world,tag}) {
  const scope=group(world),gap=group(world),grind=group(world);
  const bush=[[-.7,.20],[-.7,.63],[-.18,.63],[0,.46],[0,.20],[-.7,.20]];
  profile(scope,[-.34,0,0],bush,metal.steel);
  const reticle=group(scope,[.42,0,0]);
  ring(reticle,[0,0,0],.035,.21,.196,metal.fluid);
  for(const [a,b] of [[[0,-.68,0],[0,.68,0]],[[0,0,-.61],[0,0,.61]]])rod(reticle,a,b,.015,metal.fluid);
  const tip=insert(scope,[.04,0,-.065]);
  tag('십자선',[.42,.63,0],scope);
  profile(gap,[-.34,0,0],bush,metal.steel,true);
  rod(gap,[-1.43,0,0],[1.78,0,0],.15,metal.wire);
  const tool=insert(gap,[0,.16,.06]),guideArrow=dimension(gap,[-.34,.88,.34],[.7,.88,.34]);
  tag('부싱 끝',[-.34,.52,0],gap);tag('날끝',[0,.30,.12],tool);
  const wheel=group(grind,[.8,0,0]);wheel.rotation.y=-Math.PI/2;
  profile(wheel,[0,0,0],[[-.21,0],[-.21,.73],[.21,.73],[.21,0]],metal.guide);
  for(let k=0;k<6;k++){
    const a=k*tau/6;ball(wheel,[.23,.6*Math.cos(a),.6*Math.sin(a)],.05,metal.steel);
  }
  const holder=group(grind,[-1,0,0]);
  box(holder,[-.14,-.46,0],[1.28,.52,.57],metal.base);insert(holder,[.63,-.12,.01]).rotation.z=Math.PI/2;
  tag('별도 연삭 홀더',[-.24,.1,.2],holder);tag('연삭 휠',[.81,.85,.13],grind);
  const groups=[scope,gap,grind];
  return {title:'공구 중심·간극·연삭 홀더',note:'기준을 비교하는 확대 모형입니다. 간격과 공구 형상은 학습용입니다.',span:4.8,view:[.58,.37,1],control:'가상 조정',options:['중심 맞추기','부싱 간극','연삭 홀더'],views:[[1,.12,.22],[.13,.28,1],[.18,.45,1]],initial:.20,
    pose(t,mode){
      groups.forEach((g,i)=>{g.visible=i===mode;});
      const error=(t-.5)*1.02;tip.position.y=error;
      tool.position.x=-.20+1.05*t;
      pointArrow(guideArrow,[-.34,.78,.25],[tool.position.x,.78,.25]);
      wheel.rotation.x=-t*tau*2;
      holder.position.x=-1.12+.54*t;
      if(mode===0)return Math.abs(error)<.045?'날끝이 부싱 중심에 맞았습니다.':`날끝이 부싱 중심보다 ${error<0?'아래':'위'}에 있습니다.`;
      return mode===1?'공구가 축을 따라 이동하면 부싱 끝과 날끝의 간극이 달라집니다.':'연삭 시에는 기계 헤드의 홀더와 별도인 홀더가 날을 지지합니다.';
    }};
}
