import { finishMap } from './metal-finish.js';
import { rollerReflection } from './parts/ball-reflections.js';

// Orthographic view, lighting and hit testing use the same D2 depth surface.
export function createObserver(canvas, parts, view = {}) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  const shapes = globalThis.MachineShapes;
  const surface = new globalThis.D2DepthSurface();
  if (view.studio) canvas.parentElement.classList.add('studio');
  const camera = { yaw: view.yaw ?? -.29, pitch: view.pitch ?? .42, zoom: 1 };
  let width = 0, height = 0, frame = 0;
  let state = { angle: 0, exploded: false, isolated: false, selected: -1 };

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (width !== w || height !== h) {
      width = w; height = h;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    context.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const isolated = state.isolated ? parts[state.selected] : null;
    const mountedExplosion = state.exploded && state.context;
    const focus = isolated?.focus ?? (mountedExplosion && view.mountedFocus ? view.mountedFocus : view.focus) ?? [0, .95];
    const assembledSpan = state.context ? view.mountedSpan ?? view.span : view.span;
    const explodedSpan = mountedExplosion ? view.mountedExplodedSpan ?? view.explodedSpan : view.explodedSpan;
    const span = isolated?.span ?? (state.exploded ? explodedSpan ?? 14.8 : assembledSpan ?? 12);
    const scale = camera.zoom * Math.min(w / span, h / (isolated?.height ?? (isolated ? 3.3 : view.height ?? 4.45)));
    const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
    const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
    const ca = Math.cos(state.angle), sa = Math.sin(state.angle);
    const basis={cy,sy,cp,sp};
    function project(x, y, z) {
      x -= focus[0]; y -= focus[1]; z -= focus[2] ?? 0;
      const depth = z * cy - x * sy;
      return [w / 2 + (x * cy + z * sy) * scale, h / 2 - (y * cp - depth * sp) * scale, y * sp + depth * cp];
    }

    if (view.studio) {
      const paper=context.createRadialGradient(w*.44,h*.38,0,w*.5,h*.5,Math.max(w,h)*.65);
      paper.addColorStop(0,'#ffffff');
      paper.addColorStop(1,'#d6d9dc');
      context.fillStyle=paper;
      context.fillRect(0,0,w,h);
      if (!isolated && !state.exploded && view.foot && camera.pitch>0) {
        const [x,y]=project(...view.foot);
        context.save();
        context.translate(x,y);
        context.scale(scale*1.35,scale*(.10+.20*sp));
        const shadow=context.createRadialGradient(0,0,0,0,0,1);
        shadow.addColorStop(0,'rgba(44,38,33,.20)');
        shadow.addColorStop(1,'rgba(44,38,33,0)');
        context.fillStyle=shadow;
        context.fillRect(-1,-1,2,2);
        context.restore();
      }
    } else shapes.backdrop(context, w, h, project, view.floor ?? -.35);
    surface.begin(w, h);
    const offsets = view.studio && !isolated ? Object.fromEntries(parts.map(p=>[p.id,state.exploded ? p.separation ?? 0 : 0])) : null;
    for (const [index, part] of parts.entries()) {
      if (isolated && isolated !== part) continue;
      if (part.context && !state.context) continue;
      const spread = state.exploded && !isolated;
      const offsetX = spread ? part.separation ?? 0 : 0;
      const offsetY = spread ? part.lift ?? 0 : 0;
      const highlighted = index === state.selected;
      for (const mesh of part.meshes) {
        const pose = mesh.pose?.(state.value);
        if (pose?.hidden) continue;
        const [dx, dy, dz] = pose?.offset ?? [0, 0, 0];
        if(mesh.drawBall) {
          const center=[dx+offsetX,dy+offsetY,dz];
          const point=project(center[0]+mesh.origin[0],center[1]+mesh.origin[1],center[2]+mesh.origin[2]);
          mesh.drawBall(surface,mesh.ball,center,point,scale,basis,offsets,index+1,highlighted,pose.angle,pose.marker);
          continue;
        }
        const axis = pose?.axis ?? 'x';
        const c = pose ? Math.cos(pose.angle ?? 0) : mesh.rotates ? ca : 1;
        const s = pose ? Math.sin(pose.angle ?? 0) : mesh.rotates ? sa : 0;
        const origin=[mesh.origin[0]+dx+offsetX,mesh.origin[1]+dy+offsetY,mesh.origin[2]+dz];
        function place(vertex) {
          const [x, y, z] = pose?.deform ? pose.deform(vertex) : vertex;
          if (axis === 'z') return [x*c-y*s + origin[0],x*s+y*c + origin[1],z + origin[2]];
          if (axis === 'y') return [x*c+z*s + origin[0],y + origin[1],z*c-x*s + origin[2]];
          return [x+origin[0],y*c-z*s+origin[1],y*s+z*c+origin[2]];
        }
        const positions=mesh.reflective && mesh.vertices.map(place);
        const vertices=mesh.vertices.map((v,i)=>project(...(positions ? positions[i] : place(v))));
        const color = highlighted ? markSelected(mesh.color) : mesh.color;
        const finish = mesh.reflective || (mesh.finish && finishMap(mesh.finish, highlighted));
        const normals = finish && mesh.normals.map((n,i)=>{
          const [nx,ny,nz]=pose?.deformNormal?.(n) ?? n;
          const y=ny*c-nz*s, z=ny*s+nz*c;
          if(mesh.reflective) {
            const [a,b,d]=positions[i];
            const anchor=mesh.lightOrigin ?? mesh.origin;
            return rollerReflection([a-anchor[0],b-anchor[1],d-anchor[2]],[nx,y,z],basis,highlighted);
          }
          return [(1+nx*cy+z*sy)*127.5,(1+y*cp-(z*cy-nx*sy)*sp)*127.5];
        });
        for (const face of mesh.faces) {
          const [first, second, third, ...rest] = face;
          const a = vertices[first], b = vertices[second], c = vertices[third];
          if (finish) {
            for(let k=2;k<face.length;k++) surface.triangle(a,vertices[face[k-1]],vertices[face[k]],
              0,index+1,finish,normals[first],normals[face[k-1]],normals[face[k]]);
            continue;
          }
          const ux = (b[0] - a[0]) / scale, uy = (a[1] - b[1]) / scale, uz = b[2] - a[2];
          const vx = (c[0] - a[0]) / scale, vy = (a[1] - c[1]) / scale, vz = c[2] - a[2];
          const packed = shapes.shade(color, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, highlighted);
          surface.triangle(a, b, c, packed, index + 1);
          let previous = c;
          for (const corner of rest) {
            surface.triangle(a, previous, vertices[corner], packed, index + 1);
            previous = vertices[corner];
          }
        }
      }
    }
    surface.blit(context, w, h);
  }

  function refresh(nextState) {
    if (nextState) state = nextState;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }

  new ResizeObserver(() => refresh()).observe(canvas);
  return {
    refresh,
    preset(yaw, pitch) {
      Object.assign(camera, { yaw, pitch, zoom: 1 });
      refresh();
    },
    turn(yaw, pitch) {
      camera.yaw = (camera.yaw + yaw) % (Math.PI * 2);
      camera.pitch = Math.max(-1.35, Math.min(1.57, camera.pitch + pitch));
      refresh();
    },
    zoom(factor) {
      camera.zoom = Math.max(.75, Math.min(2.4, camera.zoom * factor));
      refresh();
    },
    pick(x, y) {
      if (!surface.owner) return -1;
      const pixel = surface.indexAt(x, y);
      return pixel < 0 ? -1 : surface.owner[pixel] - 1;
    },
  };
}

function markSelected(color) {
  const mix = (shift, target) => Math.round(((color >> shift) & 255) * .52 + target * .48);
  return (mix(16, 255) << 16) | (mix(8, 200) << 8) | mix(0, 106);
}
