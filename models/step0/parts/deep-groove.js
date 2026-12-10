import { mesh, metal, radians, tau } from '../scenes/shapes.js';
import { spin } from './geometry.js';
import { drawBearingBall } from './ball-reflections.js';

// Teaching dimensions in model units. Both tracks are generated from the same ball envelope.
export const deepGroove = {rows:[0], pitch:1.29, size:.267, width:.85, shape:'ball', count:10, bore:.80};
const {pitch, size, width, count, bore} = deepGroove;
const half = width / 2, outside = 1.80;
const trackRadius = size * 1.065;
const clearance = .0035; // Allows for the chords of the tessellated race as well.
const shoulderAt = size * .86;
const windowStart = radians(114), sweep = radians(222);
const cageRatio = (pitch-size)/(2*pitch);
const spinRatio = -(pitch-size)/(2*size);

export function deepGrooveShaft(origin,radius=bore-.005) {
  const end=2.29;
  const strips=[turnedStrip(origin,[-1,1].map(k=>station(k*(end-.035),radius,0,1)),'shaft',false,spin)];
  for(const k of [-1,1]) {
    strips.push(turnedStrip(origin,[station(k*(end-.035),radius,0,1),station(k*end,radius-.035,k,.2)],'shaft',false,spin));
    strips.push(turnedStrip(origin,[station(k*end,0,k,0),station(k*end,radius-.035,k,.21)],'shaft',false,spin));
  }
  return strips;
}

// Radius and radial slope of the two facing tracks at the same axial station.
function track(x, side) {
  const at = Math.min(Math.abs(x), shoulderAt);
  const root = Math.sqrt(trackRadius**2 - at**2);
  return [pitch + side*(size + clearance + root-trackRadius),
    Math.abs(x) <= shoulderAt ? -side*x/root : 0];
}

function station(x,r,nx,nr) {
  const length = Math.hypot(nx,nr);
  return [x,r,nx/length,nr/length];
}

// Revolve an open strip. Independent strips preserve the crisp normals at a machined edge.
function turnedStrip(origin, stations, finish, outer, pose) {
  const n = outer ? 96 : 144, vertices=[], normals=[], faces=[];
  for (const [x,r,nx,nr] of stations) {
    for (let i=0;i<=n;i++) {
      const a = outer ? windowStart+sweep*i/n : tau*i/n;
      const c=Math.cos(a), s=Math.sin(a);
      vertices.push([x,r*c,r*s]);
      normals.push([nx,nr*c,nr*s]);
    }
  }
  for (let j=1;j<stations.length;j++) for(let i=0;i<n;i++) {
    const k=(j-1)*(n+1)+i;
    faces.push([k,k+1,k+n+2,k+n+1]);
  }
  return {...mesh({vertices,faces},origin,metal.steel,pose),normals,finish};
}

function race(origin, outer) {
  const side=outer?1:-1, back=outer?outside:bore, pose=outer?undefined:spin;
  const arcX = Array.from({length:25},(_,i)=>shoulderAt*(i/12-1));
  const xs = [-half,-half+.026,...arcX,half-.026,half];
  const rim = x => track(x,side)[0] + (Math.abs(x)===half ? side*.023 : 0);
  const backR = x => back - (Math.abs(x)===half ? side*.035 : 0);
  const strips=[];
  function add(rows,finish) { strips.push(turnedStrip(origin,rows,finish,outer,pose)); }
  add(arcX.map(x=>{
    const [r,slope]=track(x,side);
    return station(x,r,side*slope,-side);
  }),'track');
  add([-1,1].map(end=>station(end*(half-.026),back,0,side)),'ground');
  for (const end of [-1,1]) {
    const x=end*half, land=end*(half-.026), shoulder=end*shoulderAt;
    add([station(shoulder,rim(shoulder),0,-side),station(land,rim(land),0,-side)],'track');
    add([station(land,rim(land),end*.25,-side),station(x,rim(x),end,-side*.35)],'track');
    add([station(land,back,0,side),station(x,backR(x),end,side*.38)],'track');
    // Radial shading normals model the directional sheen of the concentric grind.
    add(Array.from({length:21},(_,i)=>{
      const t=i/20;
      return station(x,rim(x)+(backR(x)-rim(x))*t,end,side*(.38+.10*t+.023*Math.cos(i*Math.PI)));
    }),'face');
  }
  if (outer) {
    // Connect material intervals at each x. A triangle fan would bridge this concave groove.
    for (const a of [windowStart,windowStart+sweep]) {
      const rows=xs.map(x=>[rim(x),backR(x)].map(r=>[x,r*Math.cos(a),r*Math.sin(a)]));
      const faces=rows.slice(1).map((_,i)=>[2*i,2*i+1,2*i+3,2*i+2]);
      const sign=a===windowStart?-1:1;
      const vertices=rows.flat();
      strips.push({...mesh({vertices,faces},origin,metal.steel),
        normals:vertices.map(()=>[0,-sign*Math.sin(a),sign*Math.cos(a)]),finish:'cut'});
    }
  }
  return strips;
}

function balls(origin) {
  const openingCenter=windowStart+sweep/2+Math.PI;
  return Array.from({length:count},(_,i)=>({
    origin, drawBall:drawBearingBall,
    ball:{radius:size,pitch,count,halfWidth:half,openingY:Math.cos(openingCenter),openingZ:Math.sin(openingCenter),
      openingCos:Math.cos((tau-sweep)/2),marked:i===0},
    pose(value) {
      const a=radians(value), phase=tau*i/count+a*cageRatio;
      return {offset:[0,pitch*Math.cos(phase),pitch*Math.sin(phase)],angle:a*spinRatio};
    },
  }));
}

function crownCage(origin) {
  // Open pockets cut into a thin brass sleeve from the front. At either radial face,
  // r*sin(angle) is a lower bound on distance from the ball axis in the end view.
  const pocket=size+.025, inner=pitch-.064, outer=pitch+.064;
  const pocketAngle=Math.asin(pocket/inner);
  const stations=[];
  for(let i=0;i<count;i++) {
    const center=tau*i/count;
    for(let j=0;j<=24;j++) {
      const t=Math.PI*j/24;
      const a=center+Math.asin(-pocket*Math.cos(t)/inner);
      stations.push([a,-pocket*Math.sin(t)]);
    }
    stations.push([center+pocketAngle+.014,.085],[center+tau/count-pocketAngle-.014,.085]);
  }
  stations.push([stations[0][0]+tau,stations[0][1]]);
  const rows=stations.map(([a,front])=>[[-.328,inner],[-.328,outer-.012],[-.315,outer],
    [front-.009,outer],[front,outer-.008],[front,inner]].map(([x,r])=>[x,r*Math.cos(a),r*Math.sin(a)]));
  // Keep the cylindrical sleeve smooth and the pocket walls distinct from the bevel.
  return rows[0].map((_,edge)=>{
    const next=(edge+1)%rows[0].length, vertices=[], normals=[], faces=[];
    for(let i=0;i<rows.length;i++) {
      const [a]=stations[i], c=Math.cos(a), s=Math.sin(a);
      const prev=i===0?rows.length-2:i-1, after=i===rows.length-1?1:i+1;
      let da=stations[after][0]-stations[prev][0];
      if(da<0) da+=tau;
      const slope=(stations[after][1]-stations[prev][1])/(pitch*da);
      const [nx,nr,nt]=[[-1,0,0],[-.7,.7,0],[0,1,0],[.65,.75,-.65*slope],[1,0,-slope],[0,-1,0]][edge];
      const len=Math.hypot(nx,nr,nt);
      const normal=[nx/len,(nr*c-nt*s)/len,(nr*s+nt*c)/len];
      vertices.push(rows[i][edge],rows[i][next]);
      normals.push(normal,normal);
      if(i) faces.push([2*i-2,2*i-1,2*i+1,2*i]);
    }
    return {...mesh({vertices,faces},origin,0xa48352,v=>({angle:radians(v)*cageRatio})),normals,finish:'brass'};
  });
}

export function deepGrooveComponents(origin) {
  return {inner:race(origin,false),outer:race(origin,true),elements:balls(origin),cage:crownCage(origin)};
}
