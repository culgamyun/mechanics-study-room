import { screwAdvance } from '../motion.js';
import { box, cylinder, metal, part, radians, ring, signed, thread } from './shapes.js';

const pitch = .64;
const rotate = angle => ({ angle: -radians(angle) });

function squareNut(origin, pose) {
  const nut = ring(origin,.62,.445,.375,metal.brass,{pose});
  nut.vertices = nut.vertices.map(([x,y,z]) => {
    const radius = Math.hypot(y,z);
    if (radius < .4) return [x,y,z];
    const square = radius/Math.max(Math.abs(y),Math.abs(z));
    return [x,y*square,z*square];
  });
  return nut;
}

function example(starts, y, tint) {
  const origin = [0,y,0];
  const travel = angle => ({ offset: [screwAdvance(pitch,starts,angle/360).travel,0,0] });
  return [
    part('screw-'+starts, starts+'줄 나사', '심축과 나사산이 돌고, 나사의 양 끝 지지는 그대로 있습니다.', origin, 8.45, [
      cylinder(origin,7.3,.24,metal.steel,{pose:rotate}),
      ...thread(origin,-3.04,3.02,pitch,starts,.235,.37,tint,rotate),
      cylinder([-3.65,y,0],.30,.43,metal.dark,{pose:rotate,sides:6}),
      ...[-3.4,3.4].map(x => ring([x,y,0],.32,.45,.248,metal.base)),
    ]),
    part('nut-'+starts, starts+'줄 쪽 너트', '사각 너트는 가이드에 붙어 회전이 막혀 있으므로 축 방향으로만 이동합니다.', [0,y,0], 4.7, [
      squareNut([-.72,y,0],travel),
      box([-.72,y-.48,0],[.70,.24,1.06],metal.copper,travel),
      ...[-.52,.52].map(z => box([0,y-.60,z],[6.8,.12,.15],metal.green)),
    ]),
  ];
}

export const scene = {
  title: '피치는 같아도 리드는 다르다',
  guide: '위는 1줄, 아래는 2줄 나사입니다. 같은 360°에서 두 너트의 직선 이동을 비교하세요.',
  alt: '같은 피치를 가진 한 줄과 두 줄 나사 위에서, 회전하지 않고 이동하는 두 너트',
  note: '두 나사의 피치는 가상 2 mm입니다. 너트 내부 나사산은 생략하고 이동 관계를 보여 줍니다.',
  view: { focus: [0,1.56], span: 9.7, height: 4.4, pitch: .35, yaw: -.21 },
  timeline: {
    max: 360, duration: 6200, label: '두 나사의 회전각',
    describe: angle => `${angle}° · 1줄 너트 ${signed(screwAdvance(2,1,angle/360).travel,2)} mm · 2줄 너트 ${signed(screwAdvance(2,2,angle/360).travel,2)} mm 이동`,
  },
  parts: [...example(1,2.60,metal.blue), ...example(2,.83,metal.teal)],
};
