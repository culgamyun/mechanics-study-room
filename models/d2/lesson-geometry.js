import * as T from '../vendor/three-r180/three.module.min.js';
import {surfaceGeometry} from '../studio-mesh.js';

export const metal = {
  base:0x4a6267, dark:0x364b55, steel:0xb2c3c6, wire:0xe1ab57, move:0x71adc3,
  contact:0x9cd3b0, point:0xf3ac66, guide:0x7f98a0, oil:0xedb063, fluid:0x6dd6e5,
};
export const tau = Math.PI * 2;
export const clamp = t => Math.max(0, Math.min(1, t));
export const smooth = t => { const u=clamp(t); return u*u*(3-2*u); };
const vec = p => new T.Vector3(...p);
const materials = new Map();
function material(color) {
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:.54,roughness:.36,side:T.DoubleSide}));
  return materials.get(color);
}
function mesh(geometry,color,at,parent) {
  const part=new T.Mesh(geometry,material(color));part.position.set(...at);parent.add(part);return part;
}
export function group(parent,at=[0,0,0]) {
  const node=new T.Group();node.position.set(...at);parent.add(node);return node;
}
export function box(parent,at,size,color) { return mesh(new T.BoxGeometry(...size),color,at,parent); }
export function ball(parent,at,r,color) { return mesh(new T.SphereGeometry(r,18,12),color,at,parent); }
export function disc(parent,at,outline,depth,color) {
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});geometry.translate(0,0,-depth*.5);
  return mesh(geometry,color,at,parent);
}
export function rod(parent,a,b,r,color) {
  const from=vec(a),to=vec(b),span=to.clone().sub(from);
  const part=mesh(new T.CylinderGeometry(r,r,span.length(),32),color,from.lerp(to,.5).toArray(),parent);
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),span.normalize());return part;
}
export function path(parent,points,r,color) {
  const curve=new T.CatmullRomCurve3(points.map(vec),false,'centripetal');
  const part=mesh(new T.TubeGeometry(curve,Math.max(32,points.length),r,10),color,[0,0,0],parent);
  return {curve,part};
}
export function reveal({part},fraction) {
  const {tubularSegments,radialSegments}=part.geometry.parameters;
  part.geometry.setDrawRange(0,Math.round(tubularSegments*clamp(fraction))*radialSegments*6);
}
export function profile(parent,at,points,color,cut=false) {
  const node=group(parent,at),vertices=[],faces=[],n=cut?32:64;
  // The rear half preserves the bore. The two faces at z=0 follow the actual radial profile.
  for(const [x,r] of points)for(let k=0;k<=n;k++){
    const a=(cut?Math.PI:0)+k/n*(cut?Math.PI:tau);vertices.push([x,r*Math.cos(a),r*Math.sin(a)]);
  }
  for(let j=0;j<points.length-1;j++)for(let k=0;k<n;k++){
    const i=j*(n+1)+k;faces.push([i,i+1,i+n+2,i+n+1]);
  }
  mesh(surfaceGeometry({vertices,faces}),color,[0,0,0],node);
  if(cut)for(const sign of [-1,1]){
    const shape=new T.Shape(points.map(([x,r])=>new T.Vector2(x,sign*r)));
    mesh(new T.ShapeGeometry(shape),0x9dafb3,[0,0,.001],node);
  }
  return node;
}
export function ring(parent,at,width,outer,inner,color,cut=false) {
  const x=width*.5;
  return profile(parent,at,[[-x,inner],[-x,outer],[x,outer],[x,inner],[-x,inner]],color,cut);
}
export function axis(parent,a,b,color=0x8fa7ae) {
  const geometry=new T.BufferGeometry().setFromPoints([vec(a),vec(b)]);
  const line=new T.Line(geometry,new T.LineDashedMaterial({color,dashSize:.12,gapSize:.075}));
  line.computeLineDistances();parent.add(line);return line;
}
export function dimension(parent,a,b,color=metal.fluid) {
  const from=vec(a),to=vec(b),delta=to.clone().sub(from),len=delta.length();
  const node=new T.ArrowHelper(delta.normalize(),from,len,color,Math.min(.16,len*.27),.09);
  parent.add(node);return node;
}
export function pointArrow(arrow,a,b) {
  const from=vec(a),delta=vec(b).sub(from),len=delta.length();
  arrow.position.copy(from);arrow.setDirection(delta.normalize());arrow.setLength(len,Math.min(.16,len*.27),.09);
}
export function wheel(parent,at,r,color) {
  const node=group(parent,at);
  ring(node,[0,0,0],.21,r,r*.81,color);
  rod(node,[-.17,0,0],[.17,0,0],r*.26,metal.dark);
  for(let k=0;k<4;k++){
    const a=k*tau/4;rod(node,[0,0,0],[0,Math.cos(a)*r*.86,Math.sin(a)*r*.86],r*.07,color);
  }
  ball(node,[.13,r*.71,0],.09,metal.point);
  return node;
}
export function bentStock(parent,x0,x1,r,offset) {
  const rows=44,sides=12,vertices=[],faces=[];
  for(let j=0;j<=rows;j++)for(let k=0;k<sides;k++){
    const a=k/sides*tau;vertices.push([x0+(x1-x0)*j/rows,r*Math.cos(a),r*Math.sin(a)]);
    if(j<rows){const i=j*sides+k,next=j*sides+(k+1)%sides;faces.push([i,next,next+sides,i+sides]);}
  }
  const part=mesh(surfaceGeometry({vertices,faces}),metal.wire,[0,0,0],parent),p=part.geometry.getAttribute('position');
  return bend=>{
    vertices.forEach(([x,y,z],i)=>p.setXYZ(i,x,y+bend*offset(x),z));p.needsUpdate=true;part.geometry.computeVertexNormals();
  };
}
