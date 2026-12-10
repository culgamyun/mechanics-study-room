// Sample the reflection of a neutral studio in screen-space normal coordinates.
// Used on ground rings, cut faces, shafts and the brass cage.
const maps = new Map();
const finishes = {
  track:[36,.95,.10], ground:[81,.83,.19],
  face:[116,.70,.28], cut:[128,.60,.30], brass:[43,.83,.16], shaft:[56,.58,.25],
  oxide:[29,.38,.27], elastomer:[48,.29,.76], acetal:[106,.17,.88],
};
const dyes={brass:[1.02,.81,.54],elastomer:[2.08,.78,.26],acetal:[1.12,1.02,.84],oxide:[.94,1,1.10]};
const silver=[.986,.998,1.025];
const clamp = value=>Math.min(1,Math.max(0,value));
function edge(x,width) {
  const t=clamp(.5+x/width);
  return t*t*(3-2*t);
}

export function finishMap(finish, selected) {
  const key=finish+(selected?'*':'');
  if(maps.has(key)) return maps.get(key);
  const [base,gain,blur]=finishes[finish];
  const [red,green,blue]=dyes[finish] ?? silver;
  const map=new Uint32Array(256*256);
  for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    let nx=x/127.5-1, ny=y/127.5-1;
    const len=Math.hypot(nx,ny);
    if(len>1) { nx/=len; ny/=len; }
    const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
    const rx=2*nx*nz, ry=2*ny*nz, rz=2*nz*nz-1;
    // Broad ceiling, dark horizon, two long reflected softboxes and a warm floor.
    const horizon=ry+.14*rx;
    let light=18+112*edge(horizon-.17,.55)+48*edge(-horizon-.43,.54);
    light+=38*edge(rx-.15,.85)+22*edge(-rz-.10,.9);
    const card=(u,v,halfW,halfH)=>edge(halfW-Math.abs(u),blur)*edge(halfH-Math.abs(v),blur);
    light+=163*card(rx+.46+.24*ry,ry-.30,.28,.40)*edge(rz+.27,.24);
    light+=137*card(rx-.58+.10*ry,ry+.12,.095,.64)*edge(rz+.20,.30);
    light+=64*card(rx+.34-.28*ry,ry+.66,.48,.15)*edge(rz+.48,.45);
    light-=30*card(rx-.08,ry-.45,.075,.38)*edge(rz,.45);
    light+=68*edge(-rz-.44,.25)*edge(ry+.28,.55);
    const value=Math.max(8,base+gain*light);
    const warm=edge(-horizon-.28,.52);
    let r=value*red+5*warm;
    let g=value*green;
    let b=value*blue-5*warm;
    if(selected) { r=.70*r+76; g=.70*g+55; b=.68*b+22; }
    map[y*256+x]=(255<<24)|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
  }
  maps.set(key,map);
  return map;
}
