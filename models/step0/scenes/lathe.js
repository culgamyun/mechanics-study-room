import { bolts, box, cylinder, metal, part, radians, ring } from './shapes.js';

const axis = 1.37;
const spin = angle => ({ angle: radians(angle) });
const travel = angle => ({ offset: [-2.12 * angle / 360, 0, 0] });

export const scene = {
  title: '가공물이 도는 일반 선반',
  guide: '가공물을 돌려 보고, 공구가 가공물 옆에서 축 방향으로 어떻게 이동하는지 확인하세요.',
  alt: '왼쪽 주축대와 척, 척에 물린 원통형 가공물, 앞쪽 레일의 공구대가 놓인 일반 선반',
  note: '회전과 이송을 보는 개념 모형입니다. 절삭 깊이와 소재 제거는 기존 도식과 학습 실험에서 다룹니다.',
  view: { focus: [0, 1.05], span: 10.8, height: 4.55, yaw: -.27, pitch: .43 },
  timeline: {
    max: 360, duration: 6100, label: '가공물 회전각',
    describe: angle => `척과 가공물 ${angle}° 회전 · 공구는 축을 따라 왼쪽으로 이동`,
  },
  parts: [
    part('base', '베드·레일', '주축대와 공구대를 지지합니다. 공구대는 길게 놓인 레일을 따라 움직입니다.', [0,.26], 10, [
      box([0,.09,0], [9.25,.52,2.85], metal.base),
      ...[-.78,.78].map(z => box([.65,.46,z], [7.9,.24,.20], metal.steel)),
      ...bolts([-4.15,4.12].flatMap(x => [-1.12,1.12].map(z => [x,.37,z]))),
    ]),
    part('head', '주축대', '받침에 고정된 몸체 안에서 주축이 돌고, 주축 끝의 척으로 운동이 전달됩니다.', [-3.31,1.26], 3.25, [
      box([-3.38,1.13,0], [2.28,1.78,2.16], metal.blue, undefined, .18),
      box([-3.68,2.03,0], [1.48,.22,1.05], metal.base),
      ring([-2.22,axis,0], .18,.78,.52, metal.dark),
      ...bolts([[-4.10,2.17,-.42],[-3.18,2.17,-.42],[-4.10,2.17,.42],[-3.18,2.17,.42]]),
    ]),
    part('chuck', '척', '가공물을 물고 돌아서 가공물에 주축의 회전을 전달합니다.', [-1.75,axis], 2.3, [
      cylinder([-1.88,axis,0], .63,.76, metal.steel, { pose: spin }),
      ring([-1.53,axis,0], .16,.68,.34, metal.dark, { pose: spin }),
      ...Array.from({length:3}, (_, index) => {
        const a = index*2*Math.PI/3;
        const jaw = box([-1.45,axis,0], [.36,.42,.25], index === 0 ? metal.copper : metal.bright, spin);
        jaw.vertices = jaw.vertices.map(([x,y,z]) => [x,(y+.50)*Math.cos(a)-z*Math.sin(a),(y+.50)*Math.sin(a)+z*Math.cos(a)]);
        return jaw;
      }),
    ]),
    part('stock', '가공물', '척과 같은 각도로 돕니다. 밝은 띠 끝의 표식으로 한 바퀴를 구분할 수 있습니다.', [.67,axis], 5.3, [
      cylinder([.64,axis,0], 4.3, .31, metal.bright, { pose: spin }),
      box([.85,axis,0], [.75,.035,.08], metal.copper, angle => ({
        angle: radians(angle), deform: ([x,y,z]) => [x,y+.302,z],
      })),
    ]),
    part('tool', '공구대·절삭 공구', '공구 방향은 유지되고 공구대가 축을 따라 이동합니다. 레일과 공구 끝을 함께 확인하세요.', [1.35,.98,.90], 5.4, [
      box([2.68,.63,.47], [1.56,.30,1.95], metal.dark, travel),
      box([2.68,.87,1.00], [1.20,.28,.75], metal.green, travel),
      box([2.61,1.21,.92], [.53,.48,.56], metal.blue, travel),
      box([2.40,axis,.70], [.33,.16,.55], metal.steel, travel),
      box([2.32,axis,.42], [.25,.13,.22], metal.copper, travel),
    ]),
  ],
};

