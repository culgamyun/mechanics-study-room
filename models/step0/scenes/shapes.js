import '../../machine-shapes.js';

const shapes = globalThis.MachineShapes;
export const tau = 2 * Math.PI;
export const radians = deg => deg * Math.PI / 180;
export const signed = (value, places = 1) => Number(value.toFixed(places)).toLocaleString('ko-KR');
export const metal = {
  steel: 0xaac2c7, bright: 0xd9e3df, base: 0x526f7b, dark: 0x3e5965,
  green: 0x73a492, teal: 0x489a93, blue: 0x6597bc, brass: 0xe1b169, copper: 0xd88a67,
};

export function part(id, name, detail, focus, span, meshes, height) {
  return { id, name, detail, focus, span, meshes, height };
}

export function mesh(shape, origin, color, pose) {
  return { ...shape, origin, color, pose };
}

export function box(origin, size, color, pose, bevel = .06) {
  return mesh(shapes.housing(...size, bevel), origin, color, pose);
}

export function profile(origin, rings, color, { axis = 'x', pose, sides = 32 } = {}) {
  const shape = shapes.turned(rings, sides);
  if (axis !== 'x') shape.vertices = shape.vertices.map(vertex => shapes.orient(vertex, axis));
  return mesh(shape, origin, color, pose);
}

export function cylinder(origin, length, radius, color, options) {
  const x = length / 2, edge = Math.min(.045, length / 5, radius / 5);
  return profile(origin, [[-x, 0], [-x, radius-edge], [-x+edge, radius],
    [x-edge, radius], [x, radius-edge], [x, 0]], color, options);
}

export function ring(origin, length, radius, inner, color, options) {
  const x = length / 2, edge = Math.min(.04, length / 5, (radius-inner) / 3);
  return profile(origin, [[-x, inner], [-x, radius-edge], [-x+edge, radius], [x-edge, radius],
    [x, radius-edge], [x, inner], [-x, inner]], color, options);
}

export function bolts(points) {
  return points.map(origin => cylinder(origin, .11, .10, metal.bright, { sides: 6, axis: 'y' }));
}

export function loft(rows) {
  const n = rows[0].length;
  const faces = [];
  for (let row = 0; row < rows.length - 1; row++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      faces.push([row*n+i, row*n+next, (row+1)*n+next, (row+1)*n+i]);
    }
  }
  return { vertices: rows.flat(), faces };
}

/** Extruded XY outline with a real open bore, normal along Z. */
export function plate(origin, polar, length, bore, color, pose) {
  const end = length / 2;
  return mesh(loft([[-end, false], [-end, true], [end, true], [end, false], [-end, false]].map(([z, outer]) =>
    polar.map(([angle, r]) => [(outer ? r : bore)*Math.cos(angle), (outer ? r : bore)*Math.sin(angle), z])
  )), origin, color, pose);
}

export function thread(origin, start, end, pitch, starts, root, crest, color, pose) {
  const lead = pitch * starts;
  const steps = Math.ceil((end - start) / lead * 20);
  return Array.from({ length: starts }, (_, threadIndex) => {
    const sections = Array.from({ length: steps + 1 }, (_, i) => {
      const x = start + (end-start)*i/steps;
      const angle = (x-start)/lead*tau + threadIndex/starts*tau;
      return [[-.29, root], [-.12, crest], [.12, crest], [.29, root]].map(([dx, radius]) =>
        [x+dx*pitch, radius*Math.cos(angle), radius*Math.sin(angle)]);
    });
    return mesh(loft(sections), origin, color, pose);
  });
}

function align(a, b) {
  const [dx, dy, dz] = b.map((value, i) => value - a[i]);
  const length = Math.hypot(dx, dy, dz);
  if (length < 1e-7) return { hidden: true };
  const [fx, fy, fz] = [dx/length, dy/length, dz/length];
  const crossLength = Math.hypot(fx, fz);
  const [ux, uy, uz] = crossLength < 1e-7 ? [0, 0, 1] : [-fz/crossLength, 0, fx/crossLength];
  const [vx, vy, vz] = [fy*uz-fz*uy, fz*ux-fx*uz, fx*uy-fy*ux];
  return { deform: ([x,y,z]) => [
    a[0]+x*dx+y*ux+z*vx, a[1]+x*dy+y*uy+z*vy, a[2]+x*dz+y*uz+z*vz,
  ] };
}

/** A line or arrow between world-space endpoints. Its thickness is independent of length. */
export function line(ends, radius, color, arrow = false) {
  const rings = [[0, 0], [0, radius], [arrow ? .77 : 1, radius]];
  if (arrow) rings.push([.77, radius*2.75]);
  rings.push([1, 0]);
  return profile([0,0,0], rings, color, { sides: 10, pose(value) {
    const [a,b] = ends(value);
    return align(a,b);
  } });
}
