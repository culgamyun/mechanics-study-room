const bound = v => Math.max(0,Math.min(1,v));
const ramp = (p,start=0,end=1) => {const t=bound((p-start)/(end-start)); return t*t*(3-2*t);};
const stroke = (p,a,b,c,d) => ramp(p,a,b)*(1-ramp(p,c,d));
export const pin = {start:.22, end:2.32, radius:.21, center:.62, narrow:.16, wide:.44, depth:.086};
export const rear = {offset:1.7, y:-1.15, z:.72, stroke:.9, gap:.36, tipLength:.055};
const phases = {
  empty:[0,0,0],ready:[1,0,0],held:[1,1,0],transferred:[1,1,1],done:[1,0,0]
};

export function pose(old,next,action,p) {
  const kind=action?.kind;
  const [length,closure,transfer]=phases[next.phase];
  const s={feed:length,grip:closure,approach:closure,transfer,cut:transfer||next.phase==='done'?1:0,
    grooveIn:0,bladeIn:0,backIn:0,index:0,spin:0,rearSpin:0,drop:next.phase==='done'?1:0,
    pinTransfer:next.phase==='done'?1:transfer,mount:next.mount,shape:next.shape,lift:0,liftSlot:action?.slot};
  if (kind==='fit'||kind==='remove') {
    s.lift=1-Math.abs(2*ramp(p)-1);s.mount=p<.5?old.mount:next.mount;
  } else if(kind==='feed') {
    s.feed=ramp(p); s.spin=Math.PI*4*p;
  } else if(kind==='work') {
    const approach=ramp(p,0,.64);
    s.grooveIn=approach*(1-ramp(p,.70,1));
    const id=old.mount.groove;
    s.shape={...old.shape,[id]:Math.max(old.shape[id],bound((approach*.426-.34)/pin.depth))};
    s.spin=Math.PI*6*p;
  } else if(kind==='grip') {
    const t=old.phase==='held'?1-p:p;
    s.approach=ramp(t,0,.68);s.grip=ramp(t,.68,1);
    s.spin=s.rearSpin=4*Math.PI*p;
  } else if(kind==='cut') {
    s.index=stroke(p,0,.16,.68,.83);
    s.bladeIn=stroke(p,.17,.55,.56,.73);
    s.cut=bound((ramp(p,.17,.55)*.55-.34)/pin.radius);
    s.transfer=s.pinTransfer=ramp(p,.72,1);s.spin=s.rearSpin=4*Math.PI*ramp(p,0,.56);
  } else if(kind==='back') {
    s.backIn=stroke(p,0,.65,.7,1);
    const depth=Math.max(0,ramp(p,0,.65)*rear.stroke-rear.gap);
    if(depth>0 && next.shape.bore>old.shape.bore)
      s.shape={...next.shape,drillDepth:depth,priorBore:old.shape.bore};
    else s.shape=depth>0?next.shape:old.shape;
    s.rearSpin=6*Math.PI*p;
  } else if(kind==='eject') {
    s.grip=1-ramp(p,0,.19);s.drop=ramp(p,.2,.76);s.pinTransfer=1;
    s.transfer=1-ramp(p,.77,1);s.approach=1-ramp(p,.77,1);
  }
  return s;
}
export function profile(shape) {
  const {start,end,radius,center,narrow,wide,depth}=pin;
  const flank=.015;
  const rings=[start,...[wide,narrow].flatMap(w=>[center-w/2,center-w/2+flank,center+w/2-flank,center+w/2]).sort((a,b)=>a-b),end];
  return rings.map(x=>{
    const at=width=>bound((width/2-Math.abs(x-center))/flank);
    return [x,radius-depth*Math.max(shape.narrow*at(narrow),shape.wide*at(wide))];
  });
}
export function cavity(shape) {
  if(!shape.bore)return [[pin.start,0]];
  const full=rear.stroke-rear.gap,depth=shape.drillDepth??full;
  const radius=.060*shape.bore,oldRadius=.060*(shape.priorBore??0);
  const at=(x,limit,r)=>r*bound((limit-x)/rear.tipLength);
  const edges=[0,depth,depth-rear.tipLength];
  if(oldRadius) {
    // A wider drill first opens the mouth of the existing narrow hole.
    edges.push(full,full-rear.tipLength,depth-rear.tipLength*oldRadius/radius,
      (radius*depth-oldRadius*full)/(radius-oldRadius));
  }
  return [...new Set(edges.filter(x=>x>=0))].sort((a,b)=>b-a)
    .map(x=>[pin.start+x,Math.max(at(x,depth,radius),at(x,full,oldRadius))]);
}

// Automatic cycle for the multi-view studio: the same poses as the practice buttons, chained on one timeline.
// Teaching timeline only; not machine cycle times or program order of a real DECO or STAR.
export const stages = [
  {name:'소재 이송', text:'주축대가 봉재를 잡고 가이드 부시 쪽으로 전진합니다. 봉재는 주축과 함께 돕니다.'},
  {name:'홈 가공', text:'가이드 부시 바로 앞에서 홈 날이 들어갔다 물러납니다. 돌고 있는 봉재의 둘레에 홈이 남습니다.'},
  {name:'부주축 파지', text:'반대편 부주축이 다가와 핀 끝을 잡습니다. 두 주축이 같은 속도로 돕니다.'},
  {name:'절단', text:'두 주축이 핀을 잡은 채 절단 날이 가이드 부시 앞에서 봉재와 핀 사이를 끊습니다.'},
  {name:'인계', text:'부주축이 잘린 핀을 잡은 채 물러나 배면 가공 위치로 옮깁니다. 잘린 면이 배면 드릴을 마주 봅니다.'},
  {name:'배면 드릴', text:'부주축이 핀을 돌리며 고정된 배면 드릴 쪽으로 전진합니다. 잘린 면에 막힌 구멍이 생깁니다.'},
  {name:'배출', text:'부주축이 핀을 놓고 핀은 받이로 떨어집니다. 부주축은 다시 가이드 부시 쪽으로 돌아갑니다.'},
];
const demoMount = {groove:'narrow',blade:'blade',drill:'small'};
const demoShape = {
  blank:{narrow:0,wide:0,bore:0}, grooved:{narrow:1,wide:0,bore:0}, drilled:{narrow:1,wide:0,bore:1},
};
export function cycleAt(time) {
  const t=Math.max(0,Math.min(stages.length,Number.isFinite(time)?time:0));
  const stage=Math.min(stages.length-1,Math.floor(t)), u=t===stages.length?1:t-stage;
  const at=(phase,shape)=>({phase,mount:demoMount,shape:demoShape[shape]});
  const steps=[
    [at('empty','blank'),at('ready','blank'),'feed',u],
    [at('ready','blank'),at('ready','grooved'),'work',u],
    [at('ready','grooved'),at('held','grooved'),'grip',u],
    // The practice cut action ends with the transfer; the studio shows them as two stages.
    [at('held','grooved'),at('transferred','grooved'),'cut',.72*u],
    [at('held','grooved'),at('transferred','grooved'),'cut',.72+.28*u],
    [at('transferred','grooved'),at('transferred','drilled'),'back',u],
    [at('transferred','drilled'),at('done','drilled'),'eject',u],
  ];
  const [old,next,kind,p]=steps[stage];
  const s=pose(old,next,{kind},p);
  // Spindles keep turning across the stages; the sub spindle runs in sync with the main spindle once it grips.
  const spin=t*Math.PI*3;
  return {...s,t,stage,u,spin,rearSpin:t>=2?spin:0,
    separated:stage>4||stage===3&&s.cut>=1||stage===4,
    boreDepth:s.shape.bore?(s.shape.drillDepth??rear.stroke-rear.gap):0};
}
