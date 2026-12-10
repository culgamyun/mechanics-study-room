import { mesh, metal, radians, tau } from '../scenes/shapes.js';
import { drawBearingBall } from './ball-reflections.js';
import { spin } from './geometry.js';
import { bearingCut, metalRing, turnedMetal } from './turned-metal.js';

const gap=.0045;
const radians27=radians(27);
export const bearingForms = {
  angular: {pitch:1.27,size:.248,bore:.762,width:.94,count:10,rows:[0],shape:'ball',angle:radians27},
  cylindrical: {pitch:1.26,size:.234,bore:.75,width:1.02,count:12,rows:[0],shape:'roller',length:.66},
  needle: {pitch:1.05,size:.090,bore:.765,width:1.09,count:23,rows:[0],shape:'roller',length:.79},
  rnu: {pitch:1.084,size:.19,bore:.89,width:.79,count:12,rows:[0],shape:'roller',length:.535},
  tapered: {pitch:1.27,size:.205,bore:.725,width:1.14,count:12,rows:[0],shape:'roller',length:.77,angle:.237},
  spherical: {pitch:1.23,size:.17,bore:.760,width:1.42,count:13,rows:[-.355,.355],shape:'roller',length:.43},
  selfalign: {pitch:1.23,size:.19,bore:.76,width:1.25,count:12,rows:[-.255,.255],shape:'ball'},
  thrust: {pitch:1.18,size:.215,bore:.718,width:1.01,count:11,rows:[0],shape:'ball'},
};

export function orbitRatio(pitch,size) { return (pitch-size)/(2*pitch); }
export function bearingOrbit(kind,c) {
  if(kind==='thrust') return .5;
  return orbitRatio(c.pitch,c.size*Math.cos(c.shape==='ball' ? c.angle ?? 0 : 0));
}

function points(start,end,n,f) {
  return Array.from({length:n+1},(_,i)=>f(start+(end-start)*i/n));
}

// A shared circular profile surrounds each ball with a small geometric clearance.
function groove(size, station, side, angle, lo, hi) {
  const curve=size*1.082, extra=curve-size-gap;
  const x0=-side*extra*Math.sin(angle), r0=station-side*extra*Math.cos(angle);
  return points(lo,hi,20,x=>[x,r0+side*Math.sqrt(curve**2-(x-x0)**2),'track']);
}

function race(origin, c, path, outer, diameter) {
  const side=outer?1:-1, h=c.width/2, bevel=.022;
  const back=outer?diameter:c.bore;
  const low=path[0][1],high=path[path.length-1][1];
  path[path.length-1][2]='track';
  return turnedMetal(origin,[
    [-h,low+side*bevel,'track'],[-h+bevel,low,'track'],...path,
    [h-bevel,high,'track'],[h,high+side*bevel,'face'],[h,back-side*bevel,'ground'],
    [h-bevel,back,'ground'],[-h+bevel,back,'ground'],[-h,back-side*bevel,'face'],
  ],outer?{cut:bearingCut}:{pose:spin});
}

function radialRaces(origin,kind,c,forms) {
  const {pitch,size,width,length,rows}=c;
  let inner,outer,diameter=pitch+size+.24;
  if(kind==='angular') {
    inner=groove(size,pitch,-1,c.angle,-.222,.105);
    outer=groove(size,pitch,1,c.angle,-.105,.222);
  } else if(kind==='selfalign' || kind==='spherical') {
    inner=rows.flatMap((axial,i)=>{
      if(kind==='selfalign') return groove(size,pitch,-1,0,-.145,.145).map(([x,r,f])=>[x+axial,r,f]);
      return rollerRace(forms[i],-1);
    });
    const radius=Math.hypot(rows[1],pitch)+size+gap;
    outer=points(-width/2+.041,width/2-.041,32,x=>[x,Math.sqrt(radius**2-x*x),'track']);
  } else if(kind==='tapered') {
    inner=rollerRace(forms[0],-1);
    outer=rollerRace(forms[0],1);
    // The large-end guide rib stands axially beyond the roller end.
    const [x,r]=inner[inner.length-1];
    inner.push([x+.017,r,'track'],[width/2-.059,r+.106,'track']);
  } else {
    const r=pitch+size+gap, rowEnd=length/2+.038;
    diameter=kind==='rnu'?1.538:kind==='needle'?pitch+size+.145:diameter;
    const lip=kind==='needle'?.035:.081;
    inner=[[-length/2,pitch-size-gap,'track'],[length/2,pitch-size-gap,'track']];
    outer=[[-width/2+.038,r-lip,'track'],[-rowEnd-.018,r-lip,'track'],[-rowEnd,r,'track'],
      [rowEnd,r,'track'],[rowEnd+.018,r-lip,'track'],[width/2-.038,r-lip,'track']];
  }
  return {inner:kind==='rnu'?[]:race(origin,c,inner,false),outer:race(origin,c,outer,true,diameter)};
}

function thrustRaces(origin,c) {
  const {pitch,size,bore,width}=c;
  const track=groove(size,0,1,0,-.167,.167);
  const build=side=>{
    const x=width/2, first=track[0][1], last=track[track.length-1][1], outer=pitch+.415;
    const inner=bore+(side>0?.068:0);
    const section=[[first-.017,inner,'ground'],[last,inner+.025,'track'],
      ...track.map(([r,a,finish])=>[a,r+pitch,finish]),
      [last,outer-.026,'track'],[last+.02,outer,'ground'],[x-.025,outer,'ground'],
      [x,outer-.025,'face'],[x,inner+.025,'ground'],[x-.025,inner,'ground']];
    return turnedMetal(origin,section.map(([a,r,f])=>[a*side,r,f]),
      side>0?{cut:bearingCut}:{pose:spin});
  };
  return {inner:build(-1),outer:build(1)};
}

function rollerForms(kind,c) {
  if(c.shape==='ball') return [];
  return c.rows.map(axial=>{
    const tilt=kind==='spherical'?-Math.atan2(axial,c.pitch):c.angle ?? 0;
    const cos=Math.cos(tilt),sin=Math.sin(tilt), half=c.length/2;
    const spherical=Math.hypot(axial,c.pitch);
    // A tapered roller's cone apex shares the intersection of its axis with the shaft axis.
    const radius=t=>kind==='spherical'?Math.sqrt((spherical+c.size)**2-t*t)-spherical:c.size*(1+t*sin/c.pitch);
    const bevel=Math.min(.026,c.size*.20);
    const outline=[[-half,radius(-half)-bevel,'track'],
      ...points(-half+bevel,half-bevel,kind==='spherical'?8:5,t=>[t,radius(t),'track']),
      [half,radius(half)-bevel,'face']];
    return {axial,cos,sin,outline,pitch:c.pitch};
  });
}

function rollerRace(form,side) {
  const {axial,cos,sin,outline,pitch}=form;
  const path=outline.map(([t,r])=>[axial+t*cos-r*side*sin,pitch+t*sin+r*side*cos+side*gap,'track']);
  return path.sort((a,b)=>a[0]-b[0]);
}

function motion(kind,c,phase,row,form) {
  const ratio=bearingOrbit(kind,c);
  return value=>{
    const a=radians(value), f=phase+a*ratio, co=Math.cos(f), si=Math.sin(f);
    const spinAngle=kind==='thrust' ? a*c.pitch/(2*c.size) : -a*ratio*(c.pitch+c.size*Math.cos(c.angle ?? 0))/c.size;
    const s=Math.sin(spinAngle), d=Math.cos(spinAngle);
    const deformation=([x,y,z])=>{
      if(kind==='thrust') return [x*d+z*s,y*co-(z*d-x*s)*si,y*si+(z*d-x*s)*co];
      const u=y*d-z*s,v=y*s+z*d, ct=form?.cos ?? Math.cos(c.angle ?? 0),st=form?.sin ?? -Math.sin(c.angle ?? 0);
      const r=x*st+u*ct;
      return [x*ct-u*st,r*co-v*si,r*si+v*co];
    };
    return {offset:[row,c.pitch*co,c.pitch*si],deform:deformation,deformNormal:deformation,
      marker:deformation(kind==='thrust'?[.74,.64,.21]:[.40,.90,.17])};
  };
}

function rollingElements(origin,kind,c,forms) {
  const opening=bearingCut.from+bearingCut.sweep/2+Math.PI;
  return c.rows.flatMap((row,i)=>Array.from({length:c.count},(_,j)=>{
    const form=forms[i], pose=motion(kind,c,(j+i*.5)*tau/c.count,row,form), marked=i===0&&j===0;
    if(c.shape==='ball') return [{
      origin,pose,drawBall:drawBearingBall,
      ball:{radius:c.size,pitch:c.pitch,count:c.count,halfWidth:c.width/2,row,marked,
        openingY:Math.cos(opening),openingZ:Math.sin(opening),openingCos:Math.cos((tau-bearingCut.sweep)/2),
        washerFace:kind==='thrust'?c.size+gap:undefined},
    }];
    const {outline}=form, left=outline[0][0], right=outline[outline.length-1][0];
    const rollers=turnedMetal(origin,[[left,0,'face'],...outline,[right,0,'face']],{sides:kind==='spherical'?28:36,pose,reflective:true});
    if(marked) {
      const r=outline[Math.floor(outline.length/2)][1];
      const marker=mesh({vertices:[[-.057,r+.001,0],[0,r+.000,.036],[.057,r+.001,0],[0,r+.000,-.036]],
        faces:[[0,1,2,3]]},origin,metal.copper,pose);
      rollers.push(marker);
    }
    return rollers;
  }).flat());
}

function cageBridges(origin,c,kind,forms) {
  const {pitch,count,rows,size}=c;
  const pose=a=>({angle:radians(a)*bearingOrbit(kind,c)});
  return rows.flatMap((row,i)=>{
    const f=forms[i], end=f?(c.length/2*f.cos+size*Math.abs(f.sin)+.025):(size+.021);
    const thickness=.036, sectionWidth=kind==='needle'?.046:.078;
    const rAt=x=>pitch+(f?x*f.sin/f.cos:0);
    const rims=[-1,1].flatMap(side=>{
      const x=row+side*(end+thickness/2), r=rAt(x-row);
      return metalRing(origin,x-thickness/2,x+thickness/2,r-sectionWidth/2,r+sectionWidth/2,{pose,sides:72},'brass');
    });
    const sections=Array.from({length:count},(_,j)=>{
      const phase=(j+.5+i*.5)*tau/count, cs=Math.cos(phase), sn=Math.sin(phase);
      const gap=pitch*Math.sin(Math.PI/count)-size-.014;
      const w=Math.min(.069,gap)*.79, h=sectionWidth/2;
      const vertices=[], normals=[], faces=[];
      for(const [t,u,nt,nu] of [[-w,-h,-1,0],[-w,h,0,1],[w,h,1,0],[w,-h,0,-1]]) {
        const farT=nt?t:-t, farU=nu?u:-u;
        const n=[-nu*(f?.sin ?? 0),nu*cs-nt*sn,nu*sn+nt*cs];
        const len=Math.hypot(...n), k=vertices.length;
        for(const [x,v,z] of [[-end,u,t],[-end,farU,farT],[end,farU,farT],[end,u,t]]) {
          const radius=rAt(x)+v;
          vertices.push([row+x,radius*cs-z*sn,radius*sn+z*cs]);
          normals.push(n.map(q=>q/len));
        }
        faces.push([k,k+1,k+2,k+3]);
      }
      return {...mesh({vertices,faces},origin,metal.brass,pose),normals,finish:'brass'};
    });
    return [...rims,...sections];
  });
}

function thrustCage(origin,c) {
  const {pitch,count,size}=c, pocket=size+.016;
  const pose=value=>spin(value*.5), start=Math.asin(pocket/pitch);
  const angles=Array.from({length:count},(_,j)=>{
    const a=j*tau/count;
    return [...points(-start,start,18,d=>[a+d,d]),[a+tau/(2*count),Infinity]];
  }).flat();
  angles.push([angles[0][0]+tau,angles[0][1]]);
  return [-1,1].map(side=>{
    const vertices=[],normals=[],faces=[];
    for(const [a,d] of angles) {
      const r=Number.isFinite(d)?pitch*Math.cos(d)+side*Math.sqrt(Math.max(0,pocket**2-(pitch*Math.sin(d))**2)):pitch;
      const c=Math.cos(a),s=Math.sin(a);
      const rim=pitch+side*(pocket+.084);
      for(const [x,z] of [[-.024,r],[.024,r],[.024,rim],[-.024,rim]]) {
        vertices.push([x,c*z,s*z]);
        normals.push([Math.sign(x)*.92,.38*c*side,.38*s*side]);
      }
    }
    for(let i=1;i<angles.length;i++) for(let j=0;j<4;j++) {
      const n=(j+1)%4,k=(i-1)*4;
      faces.push([k+j,k+n,k+n+4,k+j+4]);
    }
    return {...mesh({vertices,faces},origin,metal.brass,pose),normals,finish:'brass'};
  });
}

export function finishedBearing(origin,kind) {
  const c=bearingForms[kind], forms=rollerForms(kind,c);
  const races=kind==='thrust'?thrustRaces(origin,c):radialRaces(origin,kind,c,forms);
  return {...races,elements:rollingElements(origin,kind,c,forms),
    cage:kind==='thrust'?thrustCage(origin,c):cageBridges(origin,c,kind,forms)};
}
