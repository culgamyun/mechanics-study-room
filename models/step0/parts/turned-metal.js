import { mesh, metal, radians, tau } from '../scenes/shapes.js';

export const bearingCut = {from:radians(114),sweep:radians(222)};

// Revolve a closed axial/radial section. A finish names an edge starting at that station.
// Adjacent edges with the same finish can share a smooth normal; flats and bevels keep their corners.
export function turnedMetal(origin, section, {pose,cut,sides=cut?76:112,reflective=false}={}) {
  const from=cut?.from ?? 0, sweep=cut?.sweep ?? tau;
  const polygon=section.map(([x,r])=>[x,r]);
  const area=polygon.reduce((sum,[x,r],i)=>{
    const [a,b]=polygon[(i+1)%polygon.length];
    return sum+x*b-r*a;
  },0);
  const sign=Math.sign(area);
  const edges=polygon.map(([x,r],i)=>{
    const [a,b]=polygon[(i+1)%polygon.length], length=Math.hypot(a-x,b-r);
    return [sign*(b-r)/length,sign*(x-a)/length];
  });
  const result=new Map();
  const group=finish=>{
    if(!result.has(finish)) result.set(finish,{...mesh({vertices:[],faces:[]},origin,metal.steel,pose),
      normals:[],finish,reflective});
    return result.get(finish);
  };
  for(const [i,[,,finish='ground']] of section.entries()) {
    const j=(i+1)%polygon.length, previous=(i+polygon.length-1)%polygon.length;
    const surface=group(finish), start=surface.vertices.length;
    for(const [position,neighbor] of [[i,previous],[j,j]]) {
      const [axial,radius]=polygon[position];
      const [nx,nr]=edges[i], [ox,or]=edges[neighbor];
      const smooth=section[neighbor][2]===section[i][2] && nx*ox+nr*or>.94;
      const [a,b]=smooth?[nx+ox,nr+or]:[nx,nr];
      const norm=Math.hypot(a,b);
      for(let k=0;k<=sides;k++) {
        const angle=from+sweep*k/sides,c=Math.cos(angle),s=Math.sin(angle);
        // Directional sheen on annular faces, while the surface remains flat.
        const texture=finish==='face'?.30+.045*Math.cos(k*.18+radius*34):0;
        const cr=b/norm+texture, cx=a/norm, n=Math.hypot(cx,cr);
        surface.vertices.push([axial,radius*c,radius*s]);
        surface.normals.push([cx/n,cr*c/n,cr*s/n]);
      }
    }
    for(let k=0;k<sides;k++) {
      const a=start+k,b=a+sides+1;
      surface.faces.push([a,a+1,b+1,b]);
    }
  }
  if(cut) {
    // Slice the end polygon into filled radial intervals. Concave grooves and bores stay open.
    const xs=[...new Set(polygon.map(([x])=>x))].sort((a,b)=>a-b);
    const surface=group('cut');
    for(const [angle,normalSign] of [[from,-1],[from+sweep,1]]) {
      const c=Math.cos(angle),s=Math.sin(angle), normal=[0,-normalSign*s,normalSign*c];
      for(let i=1;i<xs.length;i++) {
        const l=xs[i-1],r=xs[i],mid=(l+r)/2;
        const intervals=polygon.flatMap(([x,y],k)=>{
          const [a,b]=polygon[(k+1)%polygon.length];
          if((x<mid)===(a<mid)) return [];
          const slope=(b-y)/(a-x);
          return [[y+(mid-x)*slope,y+(l-x)*slope,y+(r-x)*slope]];
        }).sort((a,b)=>a[0]-b[0]);
        for(let k=1;k<intervals.length;k+=2) {
          const [,loL,loR]=intervals[k-1], [,hiL,hiR]=intervals[k];
          const first=surface.vertices.length;
          for(const [x,radius] of [[l,loL],[r,loR],[r,hiR],[l,hiL]]) {
            surface.vertices.push([x,radius*c,radius*s]);
            surface.normals.push(normal);
          }
          surface.faces.push([first,first+1,first+2,first+3]);
        }
      }
    }
  }
  return [...result.values()];
}

export function metalRing(origin, x0, x1, inner, outer, options, finish='ground') {
  const bevel=Math.min(.028,(x1-x0)*.20,(outer-inner)*.22);
  const face=finish==='ground'?'face':finish;
  return turnedMetal(origin,[
    [x0,inner+bevel,face],[x0,outer-bevel,finish],[x0+bevel,outer,finish],
    [x1-bevel,outer,finish],[x1,outer-bevel,face],[x1,inner+bevel,finish],
    [x1-bevel,inner,finish],[x0+bevel,inner,finish],
  ],options);
}

// Preserve the silhouette of the existing bevelled box while lighting each plane independently.
export function flatMetal(body, finish='shaft') {
  const vertices=[],normals=[],faces=[];
  for(const face of body.faces) {
    const points=face.map(i=>body.vertices[i]), [a,b,c]=points;
    const [x,y,z]=b.map((v,i)=>v-a[i]),[p,q,r]=c.map((v,i)=>v-a[i]);
    let n=[y*r-z*q,z*p-x*r,x*q-y*p];
    const norm=Math.hypot(...n);
    if(norm===0) continue;
    const side=n.reduce((sum,v,i)=>sum+v*a[i],0)<0?-1:1;
    n=n.map(v=>side*v/norm);
    faces.push(points.map((_,i)=>vertices.length+i));
    vertices.push(...points);
    normals.push(...points.map(()=>n));
  }
  return {...body,vertices,normals,faces,finish};
}
