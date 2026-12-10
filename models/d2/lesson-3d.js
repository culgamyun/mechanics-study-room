import * as T from '../vendor/three-r180/three.module.min.js';
import {studioLight} from '../studio-mesh.js';
import {clamp} from './lesson-geometry.js';
import {cams,coil,controls,fluids,speeds} from './lesson-mechanisms.js';
import {feedRolls,headAxes,slideClamp,straightener,toolSetup} from './lesson-stock.js';
import {firstPart,inspectPart} from './lesson-quality.js';

const scenes={D2L02:controls,D2L03:fluids,D2L04:coil,D2L05:speeds,D2L06:cams,D2L07:straightener,
  D2L08:slideClamp,D2L09:feedRolls,D2L10:headAxes,D2L11:toolSetup,D2L13:firstPart,D2L15:inspectPart};
const byId=id=>document.getElementById(id);
const id=new URLSearchParams(location.search).get('lesson');
const makeScene=Object.hasOwn(scenes,id)?scenes[id]:null;
if(makeScene){
  try{mount(makeScene);}catch(error){byId('fallback').hidden=false;console.error('레슨 3D를 초기화하지 못했습니다.',error);}
}else byId('fallback').hidden=false;

function mount(build){
  const port=byId('stage'),labels=byId('labels'),readout=byId('readout'),slider=byId('motion');
  const playButton=byId('play'),viewButton=byId('view'),options=byId('options');
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-hidden','true');port.prepend(renderer.domElement);
  const scene=new T.Scene(),world=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,60);
  scene.background=new T.Color(0x182a32);scene.environment=studioLight();scene.add(world);
  const key=new T.DirectionalLight(0xffeee0,2.4),rim=new T.DirectionalLight(0xa6d9ff,1.05);
  key.position.set(-3,6,4);rim.position.set(3,3,-5);
  scene.add(key,rim,new T.HemisphereLight(0xe4f6ff,0x5a4f41,1.6));
  const floor=new T.GridHelper(22,44,0x415d65,0x2c4249);floor.position.y=-1.31;scene.add(floor);
  const tags=[];
  const tag=(text,point,node=world)=>{
    const el=document.createElement('span');el.className='marker';el.textContent=text;labels.append(el);
    tags.push({el,node,point:new T.Vector3(...point)});
  };
  const lesson=build({world,tag});
  const target=new T.Vector3(...(lesson.target??[0,0,0])),defaultView=lesson.view??[.42,.40,1];
  const eye=new T.Vector3(),projected=new T.Vector3();
  let yaw,pitch,zoom=1,straight=false,mode=0,t=lesson.initial??0,frame=0,then=0,playing=false,drag=null;
  byId('title').textContent=lesson.title;
  byId('note').textContent=lesson.note;
  byId('motion-label').textContent=lesson.control;
  document.title=`${id} · ${lesson.title}`;

  function setView(dir){
    const [x,y,z]=dir;yaw=Math.atan2(x,z);pitch=Math.atan2(y,Math.hypot(x,z));
  }
  function render(){
    const w=port.clientWidth,h=port.clientHeight;
    if(!w||!h)return;
    const pixelRatio=renderer.getPixelRatio();
    if(renderer.domElement.width!==Math.floor(w*pixelRatio)||renderer.domElement.height!==Math.floor(h*pixelRatio))renderer.setSize(w,h,false);
    const aspect=w/h,span=lesson.span,wide=Math.max(span,(lesson.height??span*.68)*aspect)*zoom,tall=wide/aspect;
    camera.left=-wide/2;camera.right=wide/2;camera.top=tall/2;camera.bottom=-tall/2;
    eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    camera.position.copy(target).addScaledVector(eye,15);camera.lookAt(target);camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const placed=[];
    for(const {el,node,point} of tags){
      projected.copy(point);node.localToWorld(projected).project(camera);
      let shown=true;
      for(let object=node;object;object=object.parent)shown&&=object.visible;
      el.hidden=!shown||Math.abs(projected.x)>.94||Math.abs(projected.y)>.87;
      if(!el.hidden){
        const left=(projected.x+1)*w*.5,edge=el.offsetWidth/2+4;
        const x=Math.max(edge,Math.min(w-edge,left)),startY=(1-projected.y)*h*.5-9,high=el.offsetHeight;
        let y=startY;
        const overlaps=({l,r,t,b})=>x+edge>l&&x-edge<r&&y>t&&y-high<b;
        while(y>high+8&&placed.some(overlaps))y-=high+5;
        el.hidden=y<high+4;
        if(!el.hidden){
          placed.push({l:x-edge,r:x+edge,t:y-high,b:y});
          el.style.left=`${x}px`;el.style.top=`${y}px`;el.style.setProperty('--line',`${startY-y+9}px`);
        }
      }
    }
  }
  function update(){
    slider.value=String(Math.round(t*100));
    const status=lesson.pose(t,mode);
    if(status!==readout.textContent){readout.textContent=status;slider.setAttribute('aria-valuetext',status);}
    render();
  }
  function play(active){
    playing=active;playButton.textContent=active?'일시정지':'재생';playButton.setAttribute('aria-pressed',String(active));
    readout.setAttribute('aria-live',active?'off':'polite');
    if(!active){cancelAnimationFrame(frame);return;}
    then=performance.now();frame=requestAnimationFrame(advance);
  }
  function advance(now){
    t=clamp(t+Math.min(100,now-then)/6500);then=now;update();
    if(t>=1)play(false);else frame=requestAnimationFrame(advance);
  }
  function pick(next){
    mode=next;
    [...options.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===next)));
    if(lesson.views){straight=false;setView(lesson.views[mode]);viewButton.textContent='측면 보기';}
    update();
  }
  for(const [i,text] of (lesson.options??[]).entries()){
    const button=document.createElement('button');button.type='button';button.textContent=text;
    button.onclick=()=>pick(i);options.append(button);
  }
  options.hidden=!options.childElementCount;
  slider.oninput=()=>{play(false);t=Number(slider.value)/100;update();};
  playButton.onclick=()=>{if(!playing&&t>=1)t=0;play(!playing);};
  viewButton.onclick=()=>{
    straight=!straight;setView(straight?[0,.05,1]:(lesson.views?.[mode]??defaultView));
    viewButton.textContent=straight?'입체 보기':'측면 보기';render();
  };
  byId('reset').onclick=()=>{
    play(false);t=lesson.initial??0;zoom=1;straight=false;setView(defaultView);viewButton.textContent='측면 보기';pick(0);
  };
  port.onpointerdown=e=>{port.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  port.onpointermove=e=>{
    if(!drag)return;
    yaw-=(e.clientX-drag[0])*.012;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-drag[1])*.009));
    drag=[e.clientX,e.clientY];render();
  };
  port.onlostpointercapture=()=>{drag=null;};
  port.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.18:.18;
    else if(e.key.startsWith('Arrow'))pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.key==='ArrowUp'?.13:-.13)));
    else zoom=Math.max(.64,Math.min(1.7,zoom*(e.key==='-'?1.1:.90)));
    render();
  };
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();play(false);labels.hidden=byId('controls').hidden=true;byId('fallback').hidden=false;
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false);});
  window.addEventListener('pagehide',e=>{play(false);if(!e.persisted)renderer.dispose();});
  new ResizeObserver(render).observe(port);
  byId('controls').hidden=false;setView(defaultView);pick(0);
}
