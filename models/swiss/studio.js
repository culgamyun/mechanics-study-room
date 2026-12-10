import * as T from '../vendor/three-r180/three.module.min.js';
import {studioLight} from '../studio-mesh.js';
import {machineGeometry,subPose,color} from './scene.js';
import {cycleAt,stages,pin,rear} from './motion.js';

// One recorded machine, three cameras. The geometry comes from the same machineGeometry() the practice canvas
// draws, so the studio and the practice show one machine. Layers decide what each window shows.
const LAYER={profile:1,close:2,machine:3};
const S=globalThis.MachineShapes;
const tau=2*Math.PI;
const cubeFaces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
// Parts cut open in the close and lower windows; the bar and the pin are cut only in the lower window.
const cutaway=new Set(['guide','sub','groove','blade','drill']);
const sectionBar=new Set(['stock','product']);
const profileIds=new Set(['stock','product','guide','sub','groove','blade','drill']);
const smooth=n=>n*n*(3-2*n);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// Records box, lathe and form calls as indexed triangle groups keyed by part, colour and shading.
function recorder(){
  const groups=new Map(),shapes=new Map();
  function group(id,clr,round){
    const key=id+'|'+clr+'|'+(round?1:0);
    let g=groups.get(key);
    if(!g){g={key,id,clr,round,pos:[],idx:[],n:0};groups.set(key,g);}
    return g;
  }
  // Each primitive is closed; when its signed volume is negative its faces are flipped so they face outward.
  function add(id,vertices,faces,colorOf,round){
    let volume=0;
    for(const f of faces)for(let k=1;k<f.length-1;k++){
      const a=vertices[f[0]],b=vertices[f[k]],c=vertices[f[k+1]];
      volume+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
    }
    const flip=volume<0,byColor=new Map();
    faces.forEach((f,i)=>{const c=colorOf(i);if(!byColor.has(c))byColor.set(c,[]);byColor.get(c).push(f);});
    for(const [c,list] of byColor){
      const g=group(id,c,round),base=g.n;
      for(const v of vertices)g.pos.push(v[0],v[1],v[2]);
      g.n+=vertices.length;
      for(const f of list)for(let k=1;k<f.length-1;k++)
        g.idx.push(base+f[0],base+f[flip?k+1:k],base+f[flip?k:k+1]);
    }
  }
  return {
    groups,
    reset(){for(const g of groups.values()){g.pos.length=0;g.idx.length=0;g.n=0;}},
    box(id,x,y,z,dx,dy,dz,clr){
      const v=[];
      for(const k of [-1,1])for(const j of [-1,1])for(const i of [-1,1])v.push([x+i*dx/2,y+j*dy/2,z+k*dz/2]);
      add(id,v,cubeFaces,()=>clr,false);
    },
    lathe(id,rings,y,z,clr,angle=0,stripe=false){
      const r=rings.slice(),first=r[0],last=r.at(-1);
      // Close the profile so the solid has an inside, which the cut-away caps rely on.
      if(first[0]!==last[0]||first[1]!==last[1])r.push(first);
      const n=32,v=[],f=[],tint=[];
      for(const [x,rad] of r)for(let i=0;i<n;i++){const a=angle+tau*i/n;v.push([x,y+rad*Math.cos(a),z+rad*Math.sin(a)]);}
      for(let j=1;j<r.length;j++)for(let i=0;i<n;i++){
        const k=(i+1)%n;f.push([(j-1)*n+i,(j-1)*n+k,j*n+k,j*n+i]);tint.push(stripe&&i%12===2?color.stripe:clr);
      }
      add(id,v,f,i=>tint[i],true);
    },
    form(id,kind,args,x,y,z,clr,axis='x',angle=0){
      const key=kind+JSON.stringify(args);
      if(!shapes.has(key))shapes.set(key,S[kind](...args));
      const shape=shapes.get(key);
      const v=shape.vertices.map(p=>{const [u,a,b]=S.orient(p,axis,angle);return [x+u,y+a,z+b];});
      add(id,v,shape.faces,()=>clr,['turned','drill','jaw'].includes(kind));
    },
  };
}

// Screen-space hatching marks faces that exist only because the view cuts the part open.
function hatched(clr,plane){
  const m=new T.MeshBasicMaterial({color:clr,side:T.BackSide,clippingPlanes:[plane]});
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
      'float hatch=step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/7.));vec4 diffuseColor=vec4(mix(diffuse*.62,diffuse,hatch),opacity);');
  };
  m.customProgramCacheKey=()=>'swiss-hatch';
  return m;
}
function materialFor(g,plane){
  const base={side:plane?T.FrontSide:T.DoubleSide,clippingPlanes:plane?[plane]:null,flatShading:!g.round};
  switch(g.clr){
    case color.gold:return new T.MeshStandardMaterial({...base,color:0xd9a54f,metalness:.78,roughness:.3,envMapIntensity:.9});
    case color.stripe:return new T.MeshStandardMaterial({...base,color:0x8e6530,metalness:.7,roughness:.38});
    case color.groove:return new T.MeshStandardMaterial({...base,color:0xff8a3d,emissive:0x8a2c00,emissiveIntensity:.75,metalness:.25,roughness:.42});
    case color.blade:return new T.MeshStandardMaterial({...base,color:0xb2a2ff,emissive:0x34227e,emissiveIntensity:.8,metalness:.25,roughness:.42});
    case color.drill:return new T.MeshStandardMaterial({...base,color:0x8fd3ee,emissive:0x0e4458,emissiveIntensity:.55,metalness:.55,roughness:.3});
    case color.green:return new T.MeshStandardMaterial({...base,color:0x7ea99b,metalness:.2,roughness:.6,envMapIntensity:.4});
    case color.dark:return new T.MeshStandardMaterial({...base,color:0x2c3b42,metalness:.35,roughness:.6,envMapIntensity:.35});
    case color.iron:return new T.MeshStandardMaterial({...base,color:0x6c8996,metalness:.6,roughness:.45,envMapIntensity:.55});
    default:return new T.MeshStandardMaterial({...base,color:0xc5ced0,metalness:.85,roughness:.3,envMapIntensity:.6});
  }
}
const capTint={[color.gold]:0xdcae5f,[color.stripe]:0xdcae5f,[color.groove]:0xffb27a,[color.blade]:0xd4caff,
  [color.drill]:0xb8e6f5,[color.green]:0x9ed2bf,[color.dark]:0x6c787c,[color.iron]:0x9daeb2};

// Close-view shots: [time, target, view direction, width, height]. Wide on the path, still while tools touch the work.
function shotList(isStar){
  const tools=isStar?[[.5,.45,0],[.22,.42,1],2.9,1.9]:[[.45,.1,0],[.18,.35,1],2.5,1.55];
  return [
    [0,[-2.3,0,0],[.25,.45,1],6.2,2.6],[.85,[-1.2,0,0],[.22,.4,1],4.6,2.1],
    [1.05,...tools],[1.95,...tools],
    [2.05,[1.45,0,0],[.15,.32,1],3.3,1.6],[2.95,[1.25,0,0],[.12,.3,1],2.9,1.45],
    [3.05,[.6,-.05,0],[.12,.3,1],2.6,1.45],[3.95,[.6,-.05,0],[.12,.3,1],2.6,1.45],
  ];
}

export function mountStudio({model,machine,onFail}){
  const isStar=model==='star';
  const shots=shotList(isStar);
  const canvas=document.createElement('canvas');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
  catch{onFail?.();return null;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.setScissorTest(true);renderer.autoClear=false;renderer.localClippingEnabled=true;
  const root=document.createElement('section');root.className='d2-studio swiss-studio';
  root.setAttribute('aria-label',machine.name+' 다중 시점 시뮬레이션');
  const scope=(title,label,id)=>'<div class="d2s-scope '+id+'"><div class="d2s-label"><strong>'+title+'</strong><span>'+label+'</span></div><div class="d2s-port" data-port="'+id+'"></div></div>';
  root.innerHTML='<div class="d2s-title"><div><span class="d2s-meta">'+(isStar?'STAR / SR-10J type C':'TORNOS / DECO 10a')+'</span><h2>가공 관찰실</h2></div>'+
    '<nav aria-label="관찰실 기종"><a href="?view=studio&amp;model=deco">DECO 10a</a><a href="?view=studio&amp;model=star">STAR SR-10J</a><a href="?model='+model+'">공구 실습으로</a></nav></div>'+
    '<div class="d2s-grid">'+scope('전체 설비','금색 틀 = 확대 창 범위','machine')+scope('공정 확대','앞쪽 절반을 잘라 봄','close')+
    scope('핀 단면','홈 · 남은 목 · 잘린 면의 구멍','profile')+'<div class="d2s-chart"><div class="d2s-label"><strong>동작 상태</strong><span>모델 내 상대량</span></div><div class="d2s-readings" data-count="5"></div></div></div>'+
    '<div class="d2s-toolbar"><div class="d2s-transport"><button class="d2s-play" type="button">공정 재생</button><select aria-label="관찰할 공정"></select>'+
    '<input aria-label="다중 시점 진행 위치" type="range" min="0" max="'+stages.length+'" step=".01" value="0"><output></output></div>'+
    '<div class="d2s-camera"><button data-orbit aria-pressed="false">자동 회전</button><button data-reset>시점 복원</button></div></div>'+
    '<p class="d2s-note"><span data-phase></span> · <span data-stage-text></span></p>'+
    '<p class="d2s-note">기능 학습용 모형 · 스위스형은 봉재가 주축과 함께 돌고 주축대가 봉재를 밀어 냅니다. 공구는 가이드 부시 바로 앞에서 반지름 방향으로 들어옵니다. 빗금 면은 잘라 본 면입니다. 공구 배치·이동 거리·시간은 단순화했고 현장 호기의 공구 배치와 옵션은 확인이 필요합니다.</p>';
  root.querySelectorAll('nav a')[isStar?1:0].setAttribute('aria-current','page');
  const grid=root.querySelector('.d2s-grid');canvas.setAttribute('aria-hidden','true');grid.prepend(canvas);
  document.querySelector('main').prepend(root);
  document.body.classList.add('studio-open');

  // Transport and readings.
  const transport=root.querySelector('.d2s-transport'),play=transport.querySelector('button'),list=transport.querySelector('select');
  const range=transport.querySelector('input'),out=transport.querySelector('output');
  stages.forEach(({name},i)=>list.add(new Option((i+1)+'. '+name,String(i))));
  const readings=root.querySelector('.d2s-readings');
  const bars=['주축대 이송','홈 깊이','부주축 파지','절단 진행','뒷구멍 깊이'].map(name=>{
    const row=document.createElement('div');row.innerHTML='<span>'+name+'</span><i><b></b></i><output>0%</output>';readings.append(row);return row;
  });
  const curve=Array.from({length:141},(_,i)=>(i?'L':'M')+(i*2)+' '+(36-cycleAt(i*stages.length/140).grip*26)).join(' ');
  readings.insertAdjacentHTML('afterend','<svg class="d2s-plot" viewBox="0 0 280 42" preserveAspectRatio="none" role="img" aria-label="전체 공정의 부주축 파지 곡선과 현재 위치"><path d="M0 36H280" stroke="#546469"/><path d="'+curve+'" fill="none" stroke="#95d0c6" stroke-width="2"/><path data-cursor d="M0 3V39" stroke="#efbc76" stroke-width="2"/></svg>');
  const cursor=root.querySelector('[data-cursor]');

  // Scene, lights and recorded machine.
  const scene=new T.Scene();scene.environment=studioLight();
  const cut=new T.Plane(new T.Vector3(0,0,-1),1e4),barCut=new T.Plane(new T.Vector3(0,0,-1),1e4);
  const key=new T.DirectionalLight(0xfff6ea,2.2);key.position.set(-5,12,10);
  const rim=new T.DirectionalLight(0xbfdcff,.7);rim.position.set(6,5,-8);
  const hemi=new T.HemisphereLight(0xe5f3ff,0x3d4a4e,1.25);
  for(const l of [key,rim,hemi]){l.layers.enableAll();scene.add(l);}
  const rec=recorder(),meshes=new Map();
  function meshFor(g){
    let m=meshes.get(g.key);
    if(m)return m;
    const plane=sectionBar.has(g.id)?barCut:cutaway.has(g.id)?cut:null;
    const geometry=new T.BufferGeometry();
    const solid=new T.Mesh(geometry,materialFor(g,plane));solid.frustumCulled=false;
    if(profileIds.has(g.id))solid.layers.enable(LAYER.profile);
    let cap=null;
    if(plane){
      cap=new T.Mesh(geometry,hatched(capTint[g.clr]??0xdfe7e9,plane));cap.frustumCulled=false;
      cap.layers.set(sectionBar.has(g.id)?LAYER.profile:LAYER.close);
      if(!sectionBar.has(g.id)&&profileIds.has(g.id))cap.layers.enable(LAYER.profile);
      scene.add(cap);
    }
    scene.add(solid);
    m={geometry,solid,cap};meshes.set(g.key,m);return m;
  }
  function upload(){
    for(const g of rec.groups.values()){
      const m=meshFor(g),geo=m.geometry;
      const visible=g.idx.length>0;m.solid.visible=visible;if(m.cap)m.cap.visible=visible;
      if(!visible)continue;
      const pos=geo.getAttribute('position');
      if(pos&&pos.array.length===g.pos.length){pos.array.set(g.pos);pos.needsUpdate=true;}
      else{
        // A new vertex count needs a new normal buffer too, or computeVertexNormals keeps the old size.
        geo.setAttribute('position',new T.Float32BufferAttribute(g.pos,3));geo.deleteAttribute('normal');
      }
      const index=geo.getIndex();
      if(index&&index.array.length===g.idx.length){index.array.set(g.idx);index.needsUpdate=true;}
      else geo.setIndex(g.idx);
      geo.computeVertexNormals();
    }
  }
  // Helpers drawn on top: the close window's range in the machine window, the active work point.
  const frameGeometry=new T.BufferGeometry();
  frameGeometry.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,-.5,0,.5,.5,0,.5,.5,0,-.5,.5,0,-.5,.5,0,-.5,-.5,0],3));
  const focusFrame=new T.LineSegments(frameGeometry,new T.LineBasicMaterial({color:0xf4c27a,depthTest:false,transparent:true,opacity:.95}));
  focusFrame.layers.set(LAYER.machine);focusFrame.renderOrder=6;scene.add(focusFrame);
  const floor=new T.GridHelper(16,16,0x22363c,0x17262b);floor.position.set(.7,-2.6,0);scene.add(floor);

  const views=[...grid.querySelectorAll('[data-port]')].map(port=>({port,camera:new T.OrthographicCamera(-1,1,1,-1,.01,100)}));
  views[0].camera.layers.set(0);views[0].camera.layers.enable(LAYER.machine);
  views[1].camera.layers.set(0);views[1].camera.layers.enable(LAYER.close);
  views[2].camera.layers.set(LAYER.profile);
  const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
  overlay.setAttribute('class','d2s-overlay');overlay.setAttribute('aria-hidden','true');views[2].port.append(overlay);

  // Machine-window orbit, as in the D2 studio.
  let yaw=.5,pitch=.42,scale=1,orbit=false,drag=null,redraw=true;
  const primary=views[0].port;primary.tabIndex=0;primary.setAttribute('role','group');
  primary.setAttribute('aria-label','설비 시야. 방향키로 회전, 더하기와 빼기로 확대·축소');
  primary.onpointerdown=e=>{primary.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  primary.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.009;pitch=clamp(pitch+(e.clientY-drag[1])*.007,-.12,1.4);drag=[e.clientX,e.clientY];redraw=true;};
  primary.onlostpointercapture=()=>{drag=null;};
  primary.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.16:.16;
    else if(e.key.startsWith('Arrow'))pitch=clamp(pitch+(e.key==='ArrowUp'?.1:-.1),-.12,1.4);
    else scale=clamp(scale*(e.key==='-'?.9:1.1),.65,2);
    redraw=true;
  };
  const orbitButton=root.querySelector('[data-orbit]');
  orbitButton.onclick=()=>{orbit=!orbit;orbitButton.setAttribute('aria-pressed',String(orbit));};
  root.querySelector('[data-reset]').onclick=()=>{yaw=.5;pitch=.42;scale=1;orbit=false;orbitButton.setAttribute('aria-pressed','false');redraw=true;};
  new ResizeObserver(()=>{redraw=true;}).observe(grid);

  // Clock: the studio owns its own timeline.
  let t=0,playing=false,last=0,state=null,lastT=-1;
  const initial=Number(new URLSearchParams(location.search).get('t'));
  if(Number.isFinite(initial))t=clamp(initial,0,stages.length);
  const seek=v=>{t=clamp(v,0,stages.length);playing=false;redraw=true;};
  play.onclick=()=>{if(playing){playing=false;return;}if(t>=stages.length)t=0;playing=true;};
  list.onchange=()=>seek(Number(list.value)+.001);
  range.oninput=()=>seek(Number(range.value));

  // Where the work is: the axis the lower window cuts through and follows.
  const axisOf=s=>{const {ry,rz}=subPose(s);const onSub=s.pinTransfer>0||s.stage>=4;return onSub?{y:s.pinTransfer*rear.y-.76*s.drop,z:s.pinTransfer*rear.z,sub:{ry,rz}}:{y:0,z:0,sub:{ry,rz}};};
  function closeShot(s){
    const {sx,ry,rz}=subPose(s);
    if(s.stage>=4){
      // Follow the sub spindle to the rear-working position, then down with the pin to the tray.
      const px=s.pinTransfer*rear.offset-s.backIn*rear.stroke-.78*s.drop,py=s.pinTransfer*rear.y-.76*s.drop;
      const tx=s.stage===5?pin.start+px+.15:(pin.start+pin.end)/2+px-.15;
      return {target:[tx,py,rz||s.pinTransfer*rear.z],dir:[.15,.32,1],w:s.stage===5?2.4:3.1,h:s.stage===5?1.3:1.7};
    }
    let i=0;while(i<shots.length-2&&s.t>=shots[i+1][0])i++;
    const a=shots[i],b=shots[i+1],k=smooth(clamp((s.t-a[0])/(b[0]-a[0])));
    void sx;void ry;
    return {target:a[1].map((v,j)=>v+(b[1][j]-v)*k),dir:a[2].map((v,j)=>v+(b[2][j]-v)*k),w:a[3]+(b[3]-a[3])*k,h:a[4]+(b[4]-a[4])*k};
  }
  function profileCenter(s,width){
    const {sx}=subPose(s),ax=axisOf(s);
    if(s.stage>=4){
      const px=s.pinTransfer*rear.offset-s.backIn*rear.stroke-.78*s.drop;
      const focus=s.stage===5?Math.min(pin.start+px,pin.start+rear.offset-rear.gap)+width*.32:(pin.start+pin.end)/2+px;
      return [focus,ax.y];
    }
    if(s.stage===2)return [Math.max(.15+width*.36,sx+.62-width/2),0];
    // Keep part of the guide bush in view: the support sits right behind the cutting point.
    return [-.6+width/2,0];
  }
  let portWidth=0;
  function label(x,y,text,clr,anchor='middle'){
    const w=text.length*12.5+12;
    let left=anchor==='start'?x:anchor==='end'?x-w:x-w/2;
    left=Math.max(4,Math.min(portWidth-w-4,left));
    return '<g><rect x="'+left.toFixed(1)+'" y="'+(y-11).toFixed(1)+'" width="'+w.toFixed(1)+'" height="20" rx="4" fill="rgba(8,16,19,.86)" stroke="'+clr+'" stroke-opacity=".55"/>'+
      '<text x="'+(left+w/2).toFixed(1)+'" y="'+(y+4).toFixed(1)+'" fill="'+clr+'" text-anchor="middle">'+text+'</text></g>';
  }
  function drawOverlay(s,cam,w,h,cx,cy){
    const sx=x=>(x-cx-cam.left)/(cam.right-cam.left)*w,sy=y=>(cam.top-(y-cy))/(cam.top-cam.bottom)*h;
    const f=n=>n.toFixed(1),out=[],inside=x=>x>=0&&x<=w;
    portWidth=w;overlay.setAttribute('viewBox','0 0 '+f(w)+' '+f(h));overlay.setAttribute('width',f(w));overlay.setAttribute('height',f(h));
    const tick=(x,y0,y1,clr)=>out.push('<path d="M'+f(x)+' '+f(y0)+'V'+f(y1)+'" stroke="'+clr+'" stroke-width="1.4"/><circle cx="'+f(x)+'" cy="'+f(y1)+'" r="2.6" fill="'+clr+'"/>');
    const R=pin.radius,{sx:subX}=subPose(s);
    if(s.stage<4){
      const axis=sy(0),top=sy(R),bottom=sy(-R),gx=sx(.14);
      // Guide bush face: the support sits right behind the cutting point.
      out.push('<line x1="'+f(gx)+'" y1="4" x2="'+f(gx)+'" y2="'+f(h-4)+'" stroke="#88bca7" stroke-opacity=".45" stroke-dasharray="3 4"/>');
      // Rows: guide bush in the top row, rotation note in the bottom row, part names just below the bar.
      out.push(label(gx-4,13,'가이드 부시','#9ed2bf','end'));
      if(s.stage<=2)out.push(label(sx(-.25),h-14,'봉재 회전 ↻','#ffe2a3','end'));
      if(s.stage===0){
        const end=pin.start+(pin.end-pin.start)*s.feed;
        if(inside(sx(end)))out.push(label(sx(end)+6,top-24,'이송 →','#ffe2a3','start'));
      }
      if(s.stage===1){
        const x=sx(pin.center);
        out.push(label(x,13,'홈 날','#ffb27a'));
        if(s.shape.narrow>0){out.push(label(x,h-14,'홈','#ffbf7a'));tick(x,h-25,sy(-(R-pin.depth*s.shape.narrow)),'#ffbf7a');}
      }
      if(s.stage===2||s.stage===3){
        const j0=sx(subX),j1=sx(subX+.35),open=.075*(1-s.grip),jx=(Math.max(j0,0)+Math.min(j1,w))/2;
        if(j1>0&&j0<w){
          if(s.approach<.99)out.push(label(jx,13,'부주축 접근 중','#9ef0bb'));
          else if(s.grip>.98){
            const g0=Math.max(j0,sx(subX)),g1=Math.min(j1,sx(pin.end));
            for(const yy of [top,bottom])out.push('<line x1="'+f(g0)+'" y1="'+f(yy)+'" x2="'+f(g1)+'" y2="'+f(yy)+'" stroke="#9ef0bb" stroke-width="3"/>');
            out.push(label(jx,13,'부주축 파지면','#9ef0bb'));
          }else{
            out.push('<path d="M'+f(jx-5)+' '+f(top)+'h10M'+f(jx)+' '+f(top)+'V'+f(sy(R+open))+'M'+f(jx-5)+' '+f(sy(R+open))+'h10" stroke="#9ef0bb" stroke-width="1.6"/>');
            out.push(label(jx,13,open>.006?'조각과 핀 사이 틈':'닿기 직전','#9ef0bb'));
          }
        }
      }
      if(s.stage===3){
        const bx=sx(.18);
        // DECO brings the blade up from below; the STAR gang brings it down from above.
        out.push(label(bx+8,isStar?13:h-14,'절단 날','#d4caff','start'));
        if(!s.separated){
          out.push('<path d="M'+f(bx-6)+' '+f(axis-16)+'l6 10 6-10" fill="none" stroke="#ffe2a3" stroke-width="1.6"/>');
          out.push(label(bx-10,axis-28,'남은 목','#ffe2a3','end'));
        }else out.push(label(bx-10,axis-28,'분리됨','#9ef0bb','end'));
        out.push(label(sx(-.4),bottom+24,'주축 쪽 봉재','#d9b46c','end'));
        out.push(label(sx((pin.start+pin.end)/2),bottom+24,'부주축 쪽 핀','#ffe2a3'));
      }
      if(s.stage===2&&s.grip>.98)out.push(label(sx(1.2),bottom+24,'두 주축이 함께 회전','#ffe2a3'));
    }else{
      // Rear working: the pin rides on the sub spindle; its cut face points at the fixed back drill.
      const py=s.pinTransfer*rear.y-.76*s.drop,px=s.pinTransfer*rear.offset-s.backIn*rear.stroke-.78*s.drop;
      const face=sx(pin.start+px),axis=sy(py),bottom=sy(py-R),top=sy(py+R);
      if(s.stage===4)out.push(label(face-6,bottom+24,'잘린 면','#f2cf8d','end'),label(sx((pin.start+pin.end)/2+px),top-24,'부주축이 핀을 옮김','#9ef0bb'));
      if(s.stage===5){
        const tipX=sx(pin.start+rear.offset-rear.gap);
        if(inside(tipX)){out.push(label(tipX-6,13,'배면 드릴','#8fd3ee','end'));tick(tipX,24,axis,'#8fd3ee');}
        if(s.boreDepth>0){
          const floor=sx(pin.start+px+s.boreDepth);
          out.push(label(face-6,h-14,'구멍 입구','#f2cf8d','end'));tick(face,h-25,sy(py-.06*s.shape.bore),'#f2cf8d');
          out.push(label(floor+6,h-14,'구멍 바닥','#f2cf8d','start'));tick(floor,h-25,axis,'#f2cf8d');
        }else{out.push(label(face-6,h-14,'잘린 면','#f2cf8d','end'));tick(face,h-25,bottom,'#f2cf8d');}
      }
      if(s.stage===6)out.push(label(sx((pin.start+pin.end)/2+px),Math.min(h-14,bottom+26),s.drop>0?'핀 배출':'부주축이 핀을 놓음','#ffe2a3'));
    }
    overlay.innerHTML=out.join('');
  }
  const eye=new T.Vector3(),target=new T.Vector3();
  function render(){
    const s=state,bounds=grid.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    const w=grid.clientWidth,h=grid.clientHeight;
    if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
    renderer.setScissor(0,0,w,h);renderer.setClearColor(0,0);renderer.clear();
    const close=closeShot(s),ax=axisOf(s);
    for(let i=views.length-1;i>=0;i--){
      const {port,camera}=views[i],r=port.getBoundingClientRect(),aspect=r.width/r.height;
      if(!r.width||!r.height)continue;
      let span;
      if(i===0){
        target.set(.6,-.7,0);eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
        span=Math.max(5.2,12.6/aspect)/scale;
      }else if(i===1){target.set(...close.target);eye.set(...close.dir);span=Math.max(close.h,close.w/aspect);}
      else{
        span=Math.max(.95,2.0/aspect);
        const [cx,cy]=profileCenter(s,span*aspect);target.set(cx,cy,ax.z);eye.set(0,0,1);
      }
      floor.visible=i===0;
      cut.constant=i===0?1e4:(i===1?close.target[2]:ax.z);
      barCut.constant=i===2?ax.z:1e4;
      camera.left=-span*aspect/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-span/2;
      camera.position.copy(target).add(eye.normalize().multiplyScalar(27));camera.lookAt(target);camera.updateProjectionMatrix();
      if(i===1){focusFrame.position.copy(target);focusFrame.quaternion.copy(camera.quaternion);focusFrame.scale.set(span*aspect,span,1);}
      if(i===2)drawOverlay(s,camera,r.width,r.height,target.x,target.y);
      renderer.setViewport(r.left-bounds.left,bounds.bottom-r.bottom,r.width,r.height);
      renderer.setScissor(r.left-bounds.left,bounds.bottom-r.bottom,r.width,r.height);
      renderer.setClearColor(i===0?0x0d171c:i===1?0x16232a:0x0f1b1f);renderer.clear();renderer.render(scene,camera);
    }
  }
  function frame(now){
    const dt=last?Math.min((now-last)/1000,.1):0;last=now;
    if(playing&&!document.hidden){t=Math.min(stages.length,t+dt/5*1.25);if(t>=stages.length)playing=false;}
    if(orbit&&!drag){yaw+=dt*.29;redraw=true;}
    if(t!==lastT){
      state=cycleAt(t);lastT=t;redraw=true;
      rec.reset();machineGeometry(state,isStar,rec,{overview:true});upload();
      const groove=state.shape.narrow,bore=state.boreDepth/(rear.stroke-rear.gap);
      [state.feed,groove,state.grip,state.cut,bore].forEach((v,i)=>{const p=Math.round(v*100)+'%';bars[i].querySelector('b').style.width=p;bars[i].querySelector('output').value=p;});
      root.querySelector('[data-phase]').textContent=stages[state.stage].name;
      root.querySelector('[data-stage-text]').textContent=stages[state.stage].text;
      list.value=String(state.stage);range.value=String(t);out.value=Math.round(t/stages.length*100)+'%';
      cursor.setAttribute('transform','translate('+(t*280/stages.length)+' 0)');
    }
    play.textContent=playing?'일시정지':t>=stages.length?'다시 재생':'공정 재생';
    if(redraw&&!root.hidden&&!document.hidden){render();redraw=false;}
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();root.hidden=true;document.body.classList.remove('studio-open');onFail?.();});
  requestAnimationFrame(frame);
  return {seek};
}
