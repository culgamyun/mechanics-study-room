import { ShapeUtils, Vector2 } from '../../vendor/three-r180/three.core.min.js';
import { mesh, metal, tau } from '../scenes/shapes.js';

export function polarArc(radius,from=0,sweep=tau,steps=90) {
  const full=sweep===tau;
  return Array.from({length:steps+(full?0:1)},(_,i)=>{
    const a=from+sweep*i/steps,r=typeof radius==='function'?radius(a):radius;
    return [r*Math.cos(a),r*Math.sin(a)];
  });
}

// Outlines lie in YZ, with finite thickness along X. Triangulate with the tool holes intact.
export function machinedPlate(origin,x0,x1,outline,holes=[],{pose,finish='ground',face=finish,bevel=.014}={}) {
  const loops=[outline,...holes];
  const surfaces=new Map();
  function add(material,points,normals,faces) {
    if(!surfaces.has(material)) {
      surfaces.set(material,{...mesh({vertices:[],faces:[]},origin,metal.steel,pose),normals:[],finish:material});
    }
    const s=surfaces.get(material), base=s.vertices.length;
    s.vertices.push(...points);
    s.normals.push(...normals);
    s.faces.push(...faces.map(f=>f.map(i=>base+i)));
  }
  const borders=loops.map((loop,hole)=>{
    const direction=Math.sign(loop.reduce((sum,[y,z],i)=>{
      const [a,b]=loop[(i+1)%loop.length];
      return sum+y*b-z*a;
    },0))*(hole?-1:1);
    return loop.map(([y,z],i)=>{
      const [a,b]=loop[(i+1)%loop.length],len=Math.hypot(a-y,b-z);
      return [direction*(b-z)/len,direction*(y-a)/len];
    });
  });
  const inset=loops.map((loop,j)=>loop.map(([y,z],i)=>{
    const [a,b]=borders[j][(i+loop.length-1)%loop.length], [c,d]=borders[j][i];
    const t=bevel/Math.max(.52,1+a*c+b*d);
    return [y-t*(a+c),z-t*(b+d)];
  }));
  const triangles=ShapeUtils.triangulateShape(inset[0].map(p=>new Vector2(...p)),
    inset.slice(1).map(loop=>loop.map(p=>new Vector2(...p))));
  const planar=inset.flat();
  for(const [x,side] of [[x0,-1],[x1,1]]) {
    add(face,planar.map(([y,z])=>[x,y,z]),planar.map(()=>[side,0,0]),triangles);
  }
  for(const [j,loop] of loops.entries()) for(const [i,p] of loop.entries()) {
    const next=(i+1)%loop.length, q=loop[next], a=inset[j][i], b=inset[j][next];
    const [ny,nz]=borders[j][i], normal=[0,ny,nz], quad=[[0,1,2,3]];
    add(finish,[[x0+bevel,...p],[x0+bevel,...q],[x1-bevel,...q],[x1-bevel,...p]],Array(4).fill(normal),quad);
    if(bevel>0) {
      const n0=[-Math.SQRT1_2,ny*Math.SQRT1_2,nz*Math.SQRT1_2],n1=[Math.SQRT1_2,ny*Math.SQRT1_2,nz*Math.SQRT1_2];
      add(finish,[[x0,...a],[x0,...b],[x0+bevel,...q],[x0+bevel,...p]],Array(4).fill(n0),quad);
      add(finish,[[x1-bevel,...p],[x1-bevel,...q],[x1,...b],[x1,...a]],Array(4).fill(n1),quad);
    }
  }
  return [...surfaces.values()];
}
