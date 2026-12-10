import { box, line, mesh, metal, part, radians, signed, tau } from '../scenes/shapes.js';
import { spin, spread } from './geometry.js';
import { deepGroove, deepGrooveComponents, deepGrooveShaft } from './deep-groove.js';
import { bearingForms, bearingOrbit, finishedBearing } from './bearing-mechanics.js';
import { drawBearingBall } from './ball-reflections.js';
import { bearingCut, flatMetal, metalRing } from './turned-metal.js';

const types = {
  deep: ['깊은 홈 볼 베어링','구슬이 깊은 홈 사이를 굴러갑니다. 반경 방향 힘이 중심이고 제품과 조건에 따라 양쪽 축 방향 힘도 일부 받습니다.'],
  angular: ['앵귤러 콘택트 볼 베어링','구슬을 비스듬히 사이에 끼우는 한 줄 예입니다. 반경 방향 하중과 함께 한쪽 방향으로 미는 힘을 받습니다. 반대 방향을 함께 받으려면 맞댄 배열을 씁니다.'],
  cylindrical: ['원통 롤러 베어링','원통 롤러의 긴 면이 축과 나란합니다. 반경 방향 힘을 받는 예입니다. 축 방향 구속은 링 턱의 배열에 따라 다릅니다.'],
  needle: ['니들 롤러 베어링','가늘고 긴 롤러로 축 주변 공간을 아낍니다. 이 방사형 예에서는 옆에서 누르는 힘을 받습니다.'],
  tapered: ['테이퍼 롤러 베어링','원뿔 모양 롤러가 비스듬한 길 위를 구릅니다. 한 줄이 반경 방향과 한쪽 축 방향의 힘을 함께 받습니다.'],
  spherical: ['스페리컬 롤러 베어링','통 모양 롤러가 두 줄입니다. 공통의 둥근 바깥 궤도가 축이 조금 기울어질 때 접촉을 유지하게 돕습니다.'],
  selfalign: ['자동 조심 볼 베어링','두 줄의 구슬이 한 개의 구면 외륜 궤도를 공유합니다. 축의 작은 기울기를 받아 주는 구조입니다.'],
  thrust: ['스러스트 볼 베어링','구슬이 축 위에서 마주 보는 두 와셔 사이를 굴러갑니다. 이 단방향 예는 축 방향의 한쪽 힘을 받습니다.'],
};

export function bearingComponents(origin, kind) {
  return kind==='deep' ? deepGrooveComponents(origin) : finishedBearing(origin,kind);
}

function witness(x, y, radius) {
  return box([x,y,0],[.35,.027,.093],metal.copper,angle=>({
    ...spin(angle),deform:([a,b,c])=>[a,b+radius,c],
  }));
}

function tiltMeshes(meshes, center) {
  return meshes.map(mesh => ({
    ...mesh,
    pose(value) {
      const pose=mesh.pose?.(0);
      const offset=pose?.offset ?? [0,0,0];
      const angle=radians(value), c=Math.cos(angle), s=Math.sin(angle);
      const rotate=([x,y,z])=>[x*c-y*s,x*s+y*c,z];
      const [ox,oy,oz]=mesh.origin;
      const [x,y,z]=rotate([ox-center[0]+offset[0],oy-center[1]+offset[1],oz-center[2]+offset[2]]);
      return {offset:[x+center[0]-ox,y+center[1]-oy,z+center[2]-oz],
        deform:vertex=>rotate(pose?.deform?.(vertex) ?? vertex),
        deformNormal:normal=>rotate(pose?.deformNormal?.(normal) ?? normal),
        marker:pose?.marker && rotate(pose.marker)};
    },
  }));
}

export function bearingStudy(kind) {
  if (kind === 'bushing') return bushing();
  if (kind === 'linear') return linear();
  if (!Object.hasOwn(types,kind)) throw new Error('Unknown bearing type');
  const [title,loads] = types[kind];
  const y = 1.94, origin = [0,y,0], c = kind==='deep'?deepGroove:bearingForms[kind];
  const thrust = kind === 'thrust';
  const detailed = kind === 'deep';
  const bore = c.bore;
  const component = bearingComponents(origin,kind);
  const typeWord = c.shape==='ball'?'구슬':'롤러';
  const axialArrow = line(()=>[[-2.12,y+1.20,.22],[-.57,y+1.20,.22]],.044,metal.copper,true);
  const radialArrow = line(()=>[[0,y+2.12,0],[0,y+c.pitch+c.size+.25,0]],.047,metal.copper,true);
  const combined = kind==='angular'||kind==='tapered';
  const aligns = kind==='spherical'||kind==='selfalign';
  const fromShaft = meshes=>aligns?tiltMeshes(meshes,origin):meshes;
  return {
    title,
    guide: detailed ? '외륜의 잘린 끝에서 오목한 홈을 찾으세요. 동작을 재생하면 볼이 그 홈을 따라 외륜 안으로 들어갔다가 반대쪽 절개면에서 다시 나타납니다.' : aligns ? loads+' 축을 기울여 외륜은 그대로 있고 안쪽 묶음이 따라 움직이는지 확인하세요.' : loads,
    alt: title+'의 축, 내륜, 외륜, 구름 요소 및 케이지가 드러나도록 일부를 잘라 낸 입체 모형',
    note: aligns ? '외륜의 일부를 가상으로 잘랐습니다. 기울기는 동작을 뚜렷하게 보이기 위한 예시입니다. 실제 허용 각도는 제품 사양을 따릅니다.' : '외륜의 일부를 가상으로 잘랐습니다. 구름과 케이지 이동은 이상화했습니다. 실제 치수·내부 틈새·하중 분포는 제품별 사양을 따릅니다.',
    canExplode: true,
    view: {focus:origin,span:4.06,height:4.06,yaw:thrust?-.66:-.99,pitch:.24,explodedSpan:7.2,
      mountedSpan:6.2,mountedExplodedSpan:10.5,mountedFocus:[-2,y,0],studio:true,
    foot:[0,y-(detailed?1.80:thrust?c.pitch+.415:c.pitch+c.size+(kind==='needle'?.145:.24)),0]},
    timeline: aligns ? {min:-4,max:4,initial:0,label:'축의 기울기',
      describe:a=>`축 기울기 ${a}° · 안쪽 묶음은 축을 따라 움직이고 외륜은 고정`} : {max:720,duration:11000,label:'축 회전각',
      describe: a=>`축 ${a}° · 케이지 ${signed(a*bearingOrbit(kind,c))}° · 주황 표시로 ${typeWord} 자전 확인`},
    parts: [
      spread(part('shaft','회전축',aligns?'축과 안쪽 고리의 기울기가 함께 바뀝니다. 바깥 고리가 연결된 받침은 제자리에 있습니다.':'회전축과 안쪽 고리가 함께 돕니다. 축 표시는 회전각을 알아보기 위한 것입니다.',[0,y],5,fromShaft([
        ...deepGrooveShaft(origin,bore-.005),
        witness(1.48,y,bore),
      ])),-1.14),
      spread(part('inner',thrust?'축 쪽 와셔':'내륜 · 안쪽 고리',
        thrust?'축에 붙어 돕니다. 축을 따라 들어온 힘을 구슬에 전합니다.':'축에 맞물려 함께 돕니다. 구슬이나 롤러가 이 고리의 궤도를 따라 굴러갑니다.',origin,4.1,fromShaft(component.inner)),-.59),
      spread(part('rolling',typeWord+' · 구름 요소',aligns?'축이 기울면 두 줄이 함께 기울어집니다. 바깥쪽의 둥근 구름길이 이 움직임을 받아 줍니다.':'각 요소가 자기 자리에서 구르면서 베어링 둘레도 이동합니다. 표시 하나를 따라가면 두 운동을 구별할 수 있습니다.',origin,4.0,fromShaft(component.elements)),.08),
      spread(part('cage','케이지 · 간격 유지','구름 요소 사이의 간격을 잡습니다. 축과 같은 속도로 돌지 않습니다.',origin,4.0,fromShaft(component.cage)),.62),
      spread(part('outer',thrust?'받침 쪽 와셔':'외륜 · 바깥 고리','이 배치에서는 받침에 붙어 멈춰 있고, 구름 요소에서 받은 힘을 하우징으로 전달합니다.',origin,4.4,component.outer),1.22),
      part('load','힘의 방향',loads,[0,y],6.4,thrust ? [axialArrow] : combined ? [radialArrow,axialArrow] : [radialArrow]),
    ].map(p=>({...p,context:p.id==='shaft' || p.id==='load',height:4.06,
      separation:({shaft:-4.55,inner:-1.65,rolling:-.50,cage:.66,outer:2.08})[p.id] ?? 0})),
  };
}

function bushing() {
  const y=1.63, origin=[0,y,0];
  return {
    title:'부싱 · 원통 미끄럼 베어링',
    guide:'축을 돌려 보세요. 축의 주황색 표시는 움직이고, 황동색 부싱은 받침에 붙어 제자리에 있습니다.',
    alt:'회전축을 감싼 황동 부싱을 일부 잘라 축과 안쪽 미끄럼 면이 보이는 모형',
    note:'개념 모형입니다. 실제 미끄럼 면은 제품과 윤활 조건에 따라 달라집니다.',
    canExplode:true, view:{focus:[0,y],span:5.25,height:3.54,yaw:-.71,pitch:.32,explodedSpan:8.8,
      studio:true,foot:[0,y-1.63,0]},
    timeline:{max:360,duration:6400,label:'축 회전각',describe:a=>`축 ${a}° · 부싱은 고정 · 축과 부싱 안쪽 면이 서로 미끄러짐`},
    parts:[
      spread(part('shaft','회전축','황동 통 안쪽 면을 따라 미끄러지며 돕니다.',origin,5.1,[...deepGrooveShaft(origin,.664),witness(1.40,y,.664)]),-2.65),
      spread(part('sleeve','부싱','매끈한 통입니다. 축이 옆으로 밀리면 통의 안쪽 면을 통해 힘을 받습니다.',origin,3.3,
        metalRing(origin,-.92,.92,.670,.948,{cut:bearingCut},'brass')),.20),
      spread(part('housing','고정 하우징','부싱을 둘러싸고 받침대로 힘을 보냅니다.',origin,3.7,[
        ...metalRing(origin,-.75,.75,.951,1.24,{cut:bearingCut},'shaft'),
        flatMetal(box([0,.215,0],[1.53,.43,1.84],metal.base))]),2.0),
    ],
  };
}

function linear() {
  const railY=.91, blockCenter=-1.09;
  const move = value=>({offset:[2.48*value/100,0,0]});
  const ballR=.137;
  const half= .76, endR=.27, loop=4*half+tau*endR;
  function loopPosition(length) {
    const straight=2*half, turn=Math.PI*endR;
    if(length<straight)return [-half+length,-endR];
    if(length<straight+turn){const a=(length-straight)/endR;return [half+endR*Math.sin(a),-endR*Math.cos(a)];}
    if(length<2*straight+turn)return [half-(length-straight-turn),endR];
    const a=(length-2*straight-turn)/endR;return [-half-endR*Math.sin(a),endR*Math.cos(a)];
  }
  const pathOrigin=[blockCenter,railY+.16,.84];
  const movingBalls=Array.from({length:13},(_,i)=>({
    origin:pathOrigin,drawBall:drawBearingBall,ball:{radius:ballR,optics:false,tracked:i===0},
    pose(value) {
      const [x,z]=loopPosition(((i*loop/13-1.24*value/100)%loop+loop)%loop);
      return {offset:[x+2.48*value/100,0,z],angle:0};
    },
  }));
  const vertices=[],normals=[],faces=[], steps=96, arc=12, grooveRadius=ballR+.012;
  for(let i=0;i<=steps;i++) {
    const length=i/steps*loop,[x,z]=loopPosition(length);
    const [nextX,nextZ]=loopPosition((length+.0001)%loop);
    const norm=Math.hypot(nextX-x,nextZ-z), nx=-(nextZ-z)/norm,nz=(nextX-x)/norm;
    for(let j=0;j<=arc;j++) {
      const a=Math.PI*(.07+.86*j/arc), d=grooveRadius*Math.cos(a);
      vertices.push([x+nx*d,-grooveRadius*Math.sin(a),z+nz*d]);
      normals.push([-nx*Math.cos(a),Math.sin(a),-nz*Math.cos(a)]);
      if(i>0&&j<arc) {
        const k=i*(arc+1)+j, prev=k-arc-1;
        faces.push([prev,prev+1,k+1,k]);
      }
    }
  }
  const channel={...mesh({vertices,faces},pathOrigin,metal.bright,move),normals,finish:'track'};
  return {
    title:'직선 볼 가이드 · 볼이 순환하는 레일',
    guide:'블록을 밀어 보세요. 레일 옆에서 힘을 받던 볼이 끝에서 돌아 바깥쪽 통로로 되돌아옵니다.',
    alt:'직선 레일 위 블록의 일부를 열어 두 줄 직선과 양 끝 회전부를 순환하는 베어링 볼을 보여 주는 모형',
    note:'이해를 위해 한 순환 경로만 보인 평면 전개 모형입니다. 실제 제품의 줄 수·통로 단면과 볼 자전은 생략했습니다.',
    view:{focus:[0,.79,.41],span:8.0,height:4.1,yaw:-.26,pitch:.94,studio:true},
    timeline:{max:100,duration:7000,label:'블록 이동',describe:v=>`블록 이동 ${v}% · 레일에 닿는 줄에서 공이 굴러가고 바깥 줄로 되돌아옴`},
    parts:[
      part('rail','고정 레일','블록의 길을 곧게 잡아 줍니다. 안쪽 줄의 볼을 통해 하중을 받습니다.',[0,.65],7.7,[
        flatMetal(box([0,.54,-.13],[7.22,.38,1.24],metal.base)),
        flatMetal(box([0,.94,-.10],[7.16,.47,1.064],metal.steel,undefined,.032),'ground'),
      ]),
      part('block','움직이는 블록','블록은 앞으로 가고, 안에서 볼이 한 줄씩 돌아옵니다. 풀어 그린 면에서 주황색 볼을 따라가 보세요.',[0,1.1],5.6,[
        flatMetal(box([blockCenter,railY-.10,.848],[2.38,.185,.925],metal.steel,move),'shaft'),
        flatMetal(box([blockCenter,railY+.15,1.382],[2.35,.31,.27],metal.steel,move),'shaft'),
        channel,
      ]),
      part('balls','볼과 순환 경로','레일 옆은 하중을 받는 구간, 반대쪽은 볼이 되돌아오는 구간입니다.',[0,railY+.16,.84],5.6,[
        ...movingBalls,
      ]),
    ],
  };
}
