// D2L02 identifies the controls. Positions, cam profile and drive ratio are illustrative.
const tau = 2 * Math.PI;
const wheel = [4.42, 1.95, 2.18];
const shaft = [.15, 1.88, 2.13];
const latch = [-3.55, 4, 0];
const latchHandle = [-3.54, 3.83, .58];
const clampPivot = [-2.80, 4.64, -.26];
const steel = '#b7c7c5', brass = '#e4b669', teal = '#8dc7ae';
const owners = { wheel: 230, latch: 231, clamp: 232, roll: 233, cam: 234, follower: 235 };
const cameras = {
  inlet: { name: '선재 입구',center:[-4.37,4,0],span:2.65,yaw:.14,pitch:.22 },
  front: { name: '조작부 전체', center: [.15,3.12,.7], span: 11.5, yaw: -.09, pitch: .17 },
  feed: { name: '이송 롤러', center: [-2.35,4.19,0], span: 5.25, yaw: .13, pitch: .24 },
  cam: { name: '캠과 팔로어', center: [.15,2.14,2.1], span: 3.55, yaw: .16, pitch: .12 },
  collet: { name: '콜릿 단면', center: [2.08,4,0], span: 3.5, yaw: -.5, pitch: .27 },
};
const cycleTime = angle => 2 + 5 * angle / 360;
const add = (p,x,y,z) => [p[0]+x,p[1]+y,p[2]+z];
const camRadius = grip => .38 + .18*(1-grip);

function buildControls({tube,rod,ball,box,mesh}, cycle) {
  tube('base','op_inset',add(wheel,0,0,-.28),.06,.92,.001,'#152a33','z',56);
  tube('base','op_mount',add(wheel,0,0,-.19),.32,.21,.04,steel,'z');
  tube('base','op_wheel',wheel,.11,.69,.58,steel,'z',48);
  tube('base','op_wheel',wheel,.20,.17,.025,brass,'z');
  for (let i=0;i<3;i++) {
    const a=i*tau/3;
    rod('base','op_wheel',wheel,add(wheel,.63*Math.cos(a),.63*Math.sin(a),0),.051,steel);
  }
  rod('base','op_wheel',add(wheel,0,.635,0),add(wheel,0,.635,.20),.071,steel);
  ball('base','op_wheel',add(wheel,0,.635,.22),.125,brass);
  // The stock passes through the lever eye in both positions.
  tube('feed','op_latch',latch,.115,.14,.085,steel);
  rod('feed','op_latch',add(latch,0,-.04,.11),latchHandle,.053,steel);
  ball('feed','op_latch',latchHandle,.12,'#df533f');
  rod('feed','op_latch',add(latch,.13,.10,-.095),add(latch,.13,.10,.13),.026,steel);
  rod('feed','op_latch',add(latch,.13,.10,.13),add(latch,0,-.045,.14),.032,steel);
  rod('feed','op_clamp',clampPivot,add(clampPivot,.13,.47,.62),.054,steel);
  ball('feed','op_clamp',add(clampPivot,.13,.47,.62),.135,brass);
  // The cam is unfolded onto the front of the base. Its pitch curve touches the
  // translating follower at the top as the shaft rotates counterclockwise on screen.
  const verts=[],faces=[],sides=120;
  for (const z of [-.08,.08]) for (let i=0;i<sides;i++) {
    const a=i*tau/sides;
    const angle=((i/sides+.75)%1)*360;
    const r=camRadius(cycle.at(cycleTime(angle)).grip);
    verts.push(add(shaft,r*Math.cos(a),r*Math.sin(a),z));
  }
  // Fan from the shaft axis so the concave portions of the profile remain visible.
  for (const z of [-.08,.08]) verts.push(add(shaft,0,0,z));
  for (let i=0;i<sides;i++) {
    const n=(i+1)%sides;
    faces.push([i,n,n+sides,i+sides],[2*sides,n,i],[2*sides+1,i+sides,n+sides]);
  }
  mesh('base','op_cam',verts,faces,brass);
  tube('base','op_mount',add(shaft,0,0,-.19),.34,.22,.03,steel,'z');
  tube('base','op_cam',add(shaft,0,0,.11),.10,.13,.015,steel,'z');
  rod('base','op_cam',add(shaft,0,.13,.09),add(shaft,0,.355,.09),.024,'#38474a');
  // Point contact is at the bottom of the tapered follower.
  const tip=add(shaft,0,camRadius(1),0);
  const v=[[0,0,0],[-.068,.095,-.055],[.068,.095,-.055],[.068,.095,.055],[-.068,.095,.055]];
  mesh('base','op_follower',v.map(p=>add(tip,...p)),[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[1,2,3,4]],steel);
  box('base','op_follower',add(tip,0,.30,0),[.13,.43,.11],teal);
  box('base','op_mount',add(shaft,0,.73,-.13),[.42,.18,.18],steel);
  // A moving band on the visible stock makes axial motion legible between supports.
  tube('stock','op_stock_mark',[-2.35,4,0],.075,.054,.049,'#fff0ae');
}

export function mountOperator(api) {
  const {canvas,project,pick,cycle}=api;
  const el=id=>document.getElementById(id);
  const toggle=el('operate'),panel=el('operator-panel');
  const cameraBar=document.createElement('div');
  cameraBar.className='op-views'; cameraBar.hidden=true;
  cameraBar.setAttribute('role','group'); cameraBar.setAttribute('aria-label','직접 조작 관찰 시점');
  canvas.parentElement.before(cameraBar);
  let active=false,built=false,angle=0,wheelAngle=0,hand=true,raised=true,clamped=true,armed=true,view='front',gesture=null;
  let driving='',readAngle=-1,readStage=-1,rollOffset=0;
  const state=()=>cycle.at(cycleTime(angle));
  const anchors=new Map();
  const rotate=(p,c,a,z=0)=>{
    const x=p[0]-c[0],y=p[1]-c[1],cs=Math.cos(a),sn=Math.sin(a);
    return [c[0]+x*cs-y*sn,c[1]+x*sn+y*cs,p[2]+z];
  };
  function focus(key) {
    view=key;
    for(const pin of anchors.values())pin.hidden=true;
    const hints={
      inlet:'회전식에서는 로터 돌리기를 누른 뒤 오른쪽 아래 크랭크를 돌려 보세요. 선재가 멎은 동안 출구 조가 물리고 슬라이드가 후진합니다.',
      front:'왼쪽 금빛 손잡이를 반시계 방향으로 끌어 보세요. 크랭크를 한 번 누르면 수동과 자동이 바뀝니다.',
      feed:'금빛 클램프를 눌러 위 롤러를 들어 보세요. 다시 물린 뒤 오른쪽 아래 크랭크를 돌려 선재의 밝은 띠를 따라가세요.',
      cam:'오른쪽 아래 크랭크를 돌려 보세요. 캠의 낮은 면에서 팔로어가 내려가면 콜릿이 닫히고, 높은 면에서는 열립니다.',
      collet:'오른쪽 아래 크랭크를 돌리며 금색 소재가 들어오고 슬리브가 콜릿 조각을 모으는 순간을 찾아보세요.',
    };
    el('op-help').textContent=hints[key];
    for(const b of cameraBar.children)b.setAttribute('aria-pressed',String(b.dataset.view===key));
    api.camera(cameras[key],key==='collet');
  }
  for(const [key,camera] of Object.entries(cameras)){
    if(key==='inlet')continue;
    const b=document.createElement('button');b.textContent=camera.name;b.dataset.view=key;
    b.onclick=()=>focus(key);cameraBar.append(b);
  }
  function status(text){el('op-feedback').textContent=text;}
  function refresh() {
    const s=state(), whole=Math.min(359,Math.floor(angle+1e-7));
    if(readAngle!==whole){el('op-angle').textContent=whole+'°';readAngle=whole;}
    if(readStage!==s.stage){el('op-phase').textContent=cycle.stages[s.stage].name;readStage=s.stage;}
    const drive=!armed?'원점 정지':!raised?(hand?'수동 · 원점 정지 예정':'자동 · 원점 정지 예정'):hand?'수동 · 크랭크 밀림':'자동 · 크랭크 당겨짐';
    if(driving!==drive){el('op-drive').textContent=drive;driving=drive;}
    const grip=s.grip>.98?'파지':s.grip>.01?'개폐 중':'열림';
    if(el('op-grip').textContent!==grip)el('op-grip').textContent=grip;
    api.pose(cycleTime(angle));
  }
  function controls() {
    el('op-clutch').textContent=hand?'크랭크 당겨 자동 연결':'크랭크 밀어 수동 전환';
    el('op-trip').textContent=raised?'캠축 레버 내리기':'캠축 레버 올리기';
    el('op-clamp').textContent=clamped?'소재 클램프 열기':'소재 클램프 닫기';
    el('op-roll').textContent=clamped?'소재 물림':'위 롤러 들림';
    el('op-step').disabled=!hand||!armed||!clamped;
  }
  function advance(deg,manual) {
    if(deg<=0||!armed||!clamped)return;
    if(angle+deg>=360-1e-8){
      rollOffset=(rollOffset+cycle.at(7).feedTravel)%(.4*tau);
      if(!raised){
        deg=360-angle;
        armed=false;
        status('한 사이클을 마쳐 캠축이 0°에서 멈췄습니다. 레버를 올리면 다시 진행합니다.');
        controls();
      }
      angle=Math.max(0,angle+deg-360);
    }else angle+=deg;
    if(manual)wheelAngle=(wheelAngle+deg)%360;
    refresh();
  }
  function clutch(){
    if(!clamped&&hand){status('이송 연습을 계속하려면 먼저 소재 클램프를 닫으세요.');return;}
    hand=!hand;status(hand?'자동 구동을 끊었습니다. 이 각도에서 손으로 이어 돌릴 수 있습니다.':armed?'자동 구동을 연결했습니다.':'캠축이 원점에 있습니다. 레버를 올리면 자동 구동이 시작됩니다.');
    controls();refresh();
  }
  function trip(){
    raised=!raised;
    if(raised)armed=true;
    status(raised?'레버가 올라갔습니다. 캠축을 연속해서 돌릴 수 있습니다.':hand?'레버를 내렸습니다. 손으로 남은 구간을 돌리면 0°에서 멈춥니다.':'레버를 내렸습니다. 이 바퀴를 마치면 0°에서 멈춥니다.');
    controls();refresh();
  }
  function clamp(){
    if(!hand){status('롤러 틈을 살펴보려면 크랭크를 밀어 수동으로 전환하세요.');return;}
    clamped=!clamped;
    status(clamped?'위 롤러가 내려와 선재를 물었습니다.':'위 롤러가 들렸습니다. 두 롤러와 선재 사이의 틈을 보세요. 이 연습은 다시 물린 뒤 이어집니다.');
    controls();refresh();
  }
  function reset(){
    angle=wheelAngle=rollOffset=0;hand=raised=armed=clamped=true;readAngle=readStage=-1;
    controls();refresh();status('수동 구동 · 캠축 레버가 올라가 있습니다.');
  }
  function enter(){
    if(!built){buildControls(api,cycle);built=true;}
    active=true;
    document.body.classList.add('d2-operating');panel.hidden=cameraBar.hidden=false;
    toggle.setAttribute('aria-pressed','true');toggle.textContent='직접 조작 닫기';
    canvas.setAttribute('aria-label','D2 직접 조작. 크랭크를 반시계 방향으로 끌거나 아래의 크랭크 버튼을 사용하세요.');
    api.enter();focus('front');reset();
  }
  const defaultLabel=canvas.getAttribute('aria-label');
  function leave(){
    active=false;gesture=null;document.body.classList.remove('d2-operating');
    panel.hidden=cameraBar.hidden=true;for(const pin of anchors.values())pin.hidden=true;
    toggle.setAttribute('aria-pressed','false');toggle.textContent='기계 직접 조작';canvas.setAttribute('aria-label',defaultLabel);
    api.leave();
  }
  toggle.hidden=false;toggle.onclick=()=>active?leave():enter();
  el('op-reset').onclick=reset;
  el('op-step').onclick=()=>advance(15,true);el('op-clutch').onclick=clutch;el('op-trip').onclick=trip;el('op-clamp').onclick=clamp;
  // A second projection of the same crank stays within reach while inspecting a
  // close-up. The hit buffer and the angular drag use the same projection.
  let insetSize=0,insetX=0,insetY=0;
  function frame(width,height){
    insetSize=Math.min(75,width*.142,height*.165);
    insetX=width-insetSize-12;insetY=height-insetSize-12;
  }
  function projectWheel(p){
    if(view==='front')return project(p);
    return [insetX-(p[0]-wheel[0])*insetSize,insetY-(p[1]-wheel[1])*insetSize,100+p[2]];
  }
  function wheelPoint(x,y){
    const pivot=add(wheel,0,0,hand?-.10:.13);
    const c=projectWheel(pivot),u=projectWheel(add(pivot,1,0,0)),v=projectWheel(add(pivot,0,1,0));
    const dx=x-c[0],dy=y-c[1],ux=u[0]-c[0],uy=u[1]-c[1],vx=v[0]-c[0],vy=v[1]-c[1],det=ux*vy-uy*vx;
    if(Math.abs(det)<.05*Math.hypot(ux,uy)*Math.hypot(vx,vy))return null;
    const a=(dx*vy-dy*vx)/det,b=(ux*dy-uy*dx)/det;
    return Math.hypot(a,b)<.13?null:Math.atan2(b,a);
  }
  const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const intercept=e=>{e.preventDefault();e.stopImmediatePropagation();};
  canvas.addEventListener('pointerdown',e=>{
    if(!active)return;
    if(!e.isPrimary||gesture){intercept(e);return;}
    if(e.button!==0)return;
    const [x,y]=point(e);
    let target=pick(x,y);
    // Keep labels transparent to touch hit testing. Chrome can otherwise move
    // a touch from a small handle to the nearby label and cancel a circular drag.
    for(const [key,pin] of anchors){
      if(pin.hidden)continue;
      const r=pin.getBoundingClientRect();
      if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
        target=owners[key];break;
      }
    }
    if(e.pointerType==='touch'&&!Object.values(owners).includes(target)){
      for(const d of [4,8,12]){
        const near=[pick(x+d,y),pick(x-d,y),pick(x,y+d),pick(x,y-d)];
        const match=near.find(id=>[owners.wheel,owners.clamp,owners.latch].includes(id));
        if(match){target=match;break;}
      }
    }
    if(!Object.values(owners).includes(target))return;
    intercept(e);canvas.setPointerCapture(e.pointerId);
    gesture={pointer:e.pointerId,target,x,y,moved:false,last:wheelPoint(x,y)};
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!gesture||gesture.pointer!==e.pointerId)return;
    intercept(e);const [x,y]=point(e);
    if(!gesture.moved&&Math.hypot(x-gesture.x,y-gesture.y)<4)return;
    gesture.moved=true;
    if(gesture.target===owners.wheel){
      const a=wheelPoint(x,y);
      if(a!==null&&gesture.last!==null){
        const d=gesture.last-a,deg=Math.atan2(Math.sin(d),Math.cos(d))*360/tau;
        if(!hand)status('크랭크를 한 번 눌러 안으로 민 뒤 돌리세요.');
        else if(!clamped||!armed)status(clamped?'캠축 레버를 올려 원점 정지를 해제하세요.':'소재 클램프를 닫으면 이송 연습을 이어갑니다.');
        else if(deg>0)advance(deg,true);
        else if(deg<-.7)status('이 연습은 반시계 방향으로 진행합니다.');
      }
      gesture.last=a;
    }
  },true);
  canvas.addEventListener('pointerup',e=>{
    if(!gesture||gesture.pointer!==e.pointerId)return;
    intercept(e);const g=gesture;gesture=null;
    if(g.target===owners.latch){const dy=point(e)[1]-g.y;if(!g.moved||(Math.abs(dy)>6&&(dy<0)!==raised))trip();}
    if(g.target===owners.clamp)clamp();
    if(!g.moved&&g.target===owners.wheel)clutch();
    if(!g.moved&&g.target===owners.roll)focus('feed');
    if(!g.moved&&[owners.cam,owners.follower].includes(g.target))focus('cam');
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  },true);
  for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
    if(gesture?.pointer===e.pointerId)gesture=null;
  },true);
  // Labels point to depth-tested pixels on the actual meshes, including after orbit or zoom.
  function label(key,text,target){
    const [x,y]=project(target);let hit;
    for(const d of [0,2,5,9]){
      for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]]){
        if(pick(x+dx,y+dy)===owners[key]){hit=[x+dx,y+dy];break;}
      }
      if(hit)break;
    }
    let pin=anchors.get(key);
    if(!pin){
      pin=document.createElement('span');
      pin.setAttribute('aria-hidden','true');
      pin.className='op-pin';pin.dataset.part=key;pin.textContent=text;
      canvas.parentElement.append(pin);anchors.set(key,pin);
    }
    pin.hidden=!hit;
    if(hit){
      pin.style.left=hit[0]+'px';pin.style.top=hit[1]+'px';
      pin.classList.toggle('below',hit[1]<32);
    }
  }
  function transform(p,name,s){
    if(name==='op_wheel')return rotate(p,wheel,-wheelAngle*tau/360,hand?-.10:.13);
    if(name==='op_cam')return rotate(p,shaft,-angle*tau/360);
    if(name==='op_follower')return add(p,0,.18*(1-s.grip),0);
    if(name==='op_latch'&&!raised){
      const y=p[1]-latch[1],z=p[2]-latch[2];
      return [p[0],latch[1]+y*Math.cos(.96)-z*Math.sin(.96),latch[2]+y*Math.sin(.96)+z*Math.cos(.96)];
    }
    if(name==='op_clamp'&&!clamped){
      const y=p[1]-clampPivot[1],z=p[2]-clampPivot[2];
      return [p[0]-.14*Math.max(0,y),clampPivot[1]+y*Math.cos(.84)+z*Math.sin(.84),clampPivot[2]-y*Math.sin(.84)+z*Math.cos(.84)];
    }
    if(name==='op_stock_mark')return add(p,s.feedTravel,0,0);
    return p;
  }
  return {get active(){return active;},get camera(){return cameras[view];},get rollLift(){return clamped?0:.25;},get rollOffset(){return rollOffset;},enter,transform,
    focus,frame,projectWheel,get inset(){return view!=='front';},
    tick(dt){if(!hand&&armed&&clamped&&dt>0)advance(dt*48,false);},
    owner(name){
      if(name==='op_inset')return owners.wheel;
      if(name.startsWith('op_'))return owners[name.slice(3)];
      if(['feed_roller','roller_witness','roller_bearing_cap','roller_axle'].includes(name))return owners.roll;
    },
    labels(s){
      if(view==='front')label('wheel','크랭크',transform(add(wheel,0,.635,.22),'op_wheel',s));
      if(view==='front'||view==='feed')label('latch','캠축 레버',transform(latchHandle,'op_latch',s));
      if(view==='feed')label('clamp','클램프',transform(add(clampPivot,.13,.47,.62),'op_clamp',s));
      if(view==='cam')label('follower','팔로어',transform(add(shaft,0,.85,.04),'op_follower',s));
    },
  };
}
