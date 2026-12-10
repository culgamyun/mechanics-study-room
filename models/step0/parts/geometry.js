import { loft, mesh, metal, profile, tau } from '../scenes/shapes.js';

/** The profile is a closed polygon of axial positions and their radii. */
export function sector(origin, rim, color, { from = 0, sweep = tau, pose, segments = 54 } = {}) {
  const rows = Array.from({length: segments + 1}, (_, i) => {
    const angle = from + sweep * i / segments;
    return rim.map(([x,r]) => [x,r*Math.cos(angle),r*Math.sin(angle)]);
  });
  const shape = loft(rows);
  if (sweep < tau) {
    shape.faces.push(rows[0].map((_,i)=>rim.length-1-i), rows[0].map((_,i)=>segments*rim.length+i));
  }
  return mesh(shape, origin, color, pose);
}

export const cut = { from: Math.PI*.69, sweep: Math.PI*1.28 };
export const spin = angle => ({ angle: angle*Math.PI/180 });

export function ball(origin,radius,color,pose) {
  const rim = Array.from({length:13},(_,i)=>[-radius*Math.cos(i*Math.PI/12), radius*Math.sin(i*Math.PI/12)]);
  return profile(origin,rim,color,{sides:16,pose});
}

export function clip(origin, inner, outer, width, pose) {
  const half = width/2;
  return sector(origin,[[-half,inner],[-half,outer],[half,outer],[half,inner]],metal.copper,
    {from:.34, sweep:tau-.60, segments:44,pose});
}

export function openRing(origin, width, radius, inner, color, pose) {
  const w = width/2;
  return sector(origin,[[-w,inner],[-w,radius],[w,radius],[w,inner]],color,{...cut,pose});
}

export function spread(part, separation, lift = 0) {
  return {...part,separation,lift};
}
