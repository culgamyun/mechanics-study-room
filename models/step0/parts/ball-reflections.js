// The studio and reflecting parts are fixed in bearing coordinates, X along the shaft.
// A bounded studio gives nearby light panels parallax as a ball orbits or the camera turns.
const clamp = t => Math.min(1,Math.max(0,t));
function smooth(t) {
  t=clamp(t);
  return t*t*(3-2*t);
}
const panel = (x,y,w,h,blur) => smooth((w-Math.abs(x))/blur+.5)*smooth((h-Math.abs(y))/blur+.5);

function studio(x,y,z,rx,ry,rz) {
  const horizon=ry+.17*rz-.14*rx;
  let light=16+97*smooth((horizon+.02)/.76)+76*smooth((-horizon-.16)/.89)+17*(1-rz);
  // Individual finite, diffused panels leave soft highlights of different apparent sizes.
  // Their planes stay fixed as the camera moves. The ray starts on the actual ball surface.
  if(rx>.015) {
    const t=(2.20-x)/rx;
    if(t>0) {
      const u=z+t*rz, v=y+t*ry;
      light+=190*panel(u-1.32+.32*v,v-.92,.61,1.23,.56);
      light+=119*panel(u+1.72,v+.54,.23,.89,.29);
    }
  }
  if(ry>.015) {
    const t=(2.60-y)/ry;
    if(t>0) light+=112*panel(x+t*rx+.38,z+t*rz-.75,1.22,1.75,.91);
  }
  if(rz<-.015) {
    const t=(-2.50-z)/rz;
    if(t>0) light+=127*panel(x+t*rx-.53,y+t*ry-.88,.42,1.39,.51);
  }
  // A near, tilted fill card is seen broadside by the lower balls and edge-on by the upper ones.
  const toward=.8*rx+.6*rz;
  if(toward>.02) {
    const t=(1.90-.8*x-.6*z)/toward;
    if(t>0) light+=129*panel(.6*(x+t*rx)-.8*(z+t*rz)+.68,y+t*ry+1.12,.88,.29,.26);
  }
  return light;
}

// Intersect polished-ball reflection rays with lightweight optical proxies for the two
// tracks and the back lip of the cage. Use the actual part offsets in the exploded view.
function metalColor(light, brass, selected, pack=false) {
  let red=light*(brass?1.08:.99), green=light*(brass?.82:1), blue=light*(brass?.53:1.02);
  if(selected) { red=.72*red+72; green=.72*green+52; blue=.72*blue+22; }
  red=Math.min(255,red); green=Math.min(255,green); blue=Math.min(255,blue);
  return pack ? 0xff000000 | (blue<<16) | (green<<8) | red : [red,green,blue];
}

export function rollerReflection(point, normal, camera, selected) {
  const [x,y,z]=point, [nx,ny,nz]=normal;
  const {cy,sy,cp,sp}=camera;
  const vx=-sy*cp, vy=sp, vz=cy*cp, dot=2*(nx*vx+ny*vy+nz*vz);
  const rx=nx*dot-vx, ry=ny*dot-vy, rz=nz*dot-vz;
  const inward=-(ry*y+rz*z)/Math.max(.1,Math.hypot(y,z));
  const shade=.78-.35*smooth((inward+.12)/1.0);
  return metalColor(39+shade*studio(x,y,z,rx,ry,rz),false,selected);
}

export function ballRadiance(ball, offsets, center) {
  const {pitch,radius,halfWidth,openingY,openingZ,openingCos} = ball;
  const inner=pitch-radius-.004, outer=pitch+radius+.004;
  const ay=center[1]/pitch, az=center[2]/pitch;
  const covered=1-smooth((ay*openingY+az*openingZ-openingCos+.16)/.32);
  const fingerGap=pitch*Math.sin(Math.PI/ball.count);
  return function sample(x,y,z,rx,ry,rz,selected) {
    let light=studio(x,y,z,rx,ry,rz), brass=ball.tracked===true;
    if(offsets && ball.washerFace) {
      const outer=rx>0;
      const xFace=(outer?offsets.outer:offsets.inner)+Math.sign(rx)*ball.washerFace;
      const t=(xFace-x)/rx;
      if(t>0 && Number.isFinite(t)) {
        const b=y+t*ry,c=z+t*rz,r=Math.hypot(b,c);
        if(Math.abs(r-pitch)<.37 && (!outer || b*openingY+c*openingZ<r*openingCos)) {
          light=32+.58*studio(xFace,b,c,-rx,ry,rz);
        }
      }
    } else if(offsets && ball.optics!==false) {
      const k=ry*ry+rz*rz, radial=y*ry+z*rz, r2=y*y+z*z;
      let nearest=Infinity;
      if(k>1e-8) {
        for(let side=0;side<2;side++) {
          const r=side ? outer : inner;
          const disc=radial*radial-k*(r2-r*r);
          if(disc<=0) continue;
          const t=(-radial+(side?1:-1)*Math.sqrt(disc))/k;
          if(t<=.00001 || t>=nearest) continue;
          const a=x+t*rx, b=y+t*ry, c=z+t*rz;
          if(Math.abs(a-(side?offsets.outer:offsets.inner))>halfWidth) continue;
          if(side && b*openingY+c*openingZ>r*openingCos) continue;
          nearest=t;
          // A second, softened reflection from the cylindrical track gives the ball a curved band.
          const ny=b/r, nz=c/r, dot=ry*ny+rz*nz;
          light=19+(.56-.24*covered)*studio(a,b,c,rx,ry-2*dot*ny,rz-2*dot*nz);
        }
      }
      const lip=offsets.cage+(ball.row ?? 0)-.31;
      const t=(lip-x)/rx;
      if(t>0 && t<nearest) {
        const b=y+t*ry,c=z+t*rz;
        const r2=b*b+c*c;
        if(r2>(pitch-.065)**2 && r2<(pitch+.065)**2) {
          nearest=t;
          light=44+.65*studio(lip,b,c,-rx,ry,rz);
          brass=true;
        }
      }
      // The brass fingers flank each pocket and orbit with it.
      const tangent=-y*az+z*ay, direction=-ry*az+rz*ay;
      const finger=((direction>0?fingerGap:-fingerGap)-tangent)/direction;
      if(finger>0 && finger<nearest) {
        const a=x+finger*rx-offsets.cage, b=y+finger*ry, c=z+finger*rz;
        if(a>-.32 && a<.085 && Math.abs(b*ay+c*az-pitch*Math.cos(Math.PI/ball.count))<.072) {
          light=40+.63*studio(a+offsets.cage,b,c,rx,ry+2*direction*az,rz-2*direction*ay);
          brass=true;
        }
      }
    }
    return metalColor(light,brass,selected,true);
  };
}

// With an orthographic camera the visible hemisphere and its depth can be sampled exactly.
// The ball shares the z-buffer and picking IDs with the triangulated race and cage.
export function drawBearingBall(surface, ball, center, projected, scale, camera, offsets, owner, selected, spin, marker) {
  const sample=ballRadiance(ball,offsets,center);
  const [x,y,z]=center, [px,py,pz]=projected, {cy,sy,cp,sp}=camera;
  const vx=-sy*cp, vy=sp, vz=cy*cp;
  const d=surface.scale, radius=ball.radius*scale*d, cx=px*d, cyPixel=py*d;
  const w=surface.canvas.width,h=surface.canvas.height;
  const left=Math.max(0,Math.floor(cx-radius)),right=Math.min(w-1,Math.ceil(cx+radius));
  const top=Math.max(0,Math.floor(cyPixel-radius)),bottom=Math.min(h-1,Math.ceil(cyPixel+radius));
  const [markX,markY,markZ]=marker ?? [.38,.92*Math.cos(spin)-.09*Math.sin(spin),.92*Math.sin(spin)+.09*Math.cos(spin)];
  for(let j=top;j<=bottom;j++) {
    const up=(cyPixel-j-.5)/radius;
    for(let i=left;i<=right;i++) {
      const across=(i+.5-cx)/radius, square=1-across*across-up*up;
      if(square<=0) continue;
      const front=Math.sqrt(square), depth=pz+front*ball.radius, index=j*w+i;
      if(depth<=surface.depth[index]) continue;
      const nx=across*cy+up*sy*sp+front*vx, ny=up*cp+front*vy, nz=across*sy-up*cy*sp+front*vz;
      const marked=ball.marked && markX*nx+markY*ny+markZ*nz>.993;
      surface.depth[index]=depth;
      surface.owner[index]=owner;
      surface.pixels[index]=marked ? 0xff4383c9 : sample(x+ball.radius*nx,y+ball.radius*ny,z+ball.radius*nz,
        2*front*nx-vx,2*front*ny-vy,2*front*nz-vz,selected);
    }
  }
}
