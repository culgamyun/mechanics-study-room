const axisHeight = 1.34;
const tau = Math.PI * 2;
const shapes = globalThis.MachineShapes;
const color = {
  motor: 0x477872, motorRib: 0x608d84, dark: 0x415158, base: 0x63787e,
  bearing: 0x749a84, steel: 0xb6c8cc, bright: 0xd5dfe0, brass: 0xc59249, brassDark: 0xa67941, elastomer: 0x9d4f34,
};

function block(x, y, z, w, h, d, tint, bevel) {
  return { ...shapes.housing(w, h, d, bevel), origin: [x, y, z], color: tint, rotates: false };
}

function turned(profile, color, { x = 0, y = axisHeight, z = 0, axis = 'x', rotates = false, sides = 40 } = {}) {
  const shape = shapes.turned(profile, sides);
  const vertices = axis === 'x' ? shape.vertices : shape.vertices.map(vertex => shapes.orient(vertex, axis));
  return { ...shape, vertices, origin: [x, y, z], color, rotates };
}

function ring(x, length, radius, bore, tint, rotates = false) {
  const end = length / 2, bevel = Math.min(.045, end / 2, (radius - bore) / 2);
  return turned([[-end, bore], [-end, radius - bevel], [-end + bevel, radius],
    [end - bevel, radius], [end, radius - bevel], [end, bore], [-end, bore]], tint, { x, rotates });
}

function marker(x, radius, tint) {
  const shape = shapes.housing(.11, .025, .11, .01);
  const vertices = shape.vertices.map(([a, b, c]) => [a, b + radius, c]);
  return { ...shape, vertices, origin: [x, axisHeight, 0], color: tint, rotates: true };
}

function bolt(x, y, z) {
  return turned([[0, 0], [0, .115], [.075, .115], [.092, .09], [.092, 0]],
    color.bright, { x, y, z, axis: 'y', sides: 6 });
}

function motorFin(angle) {
  const shape = shapes.housing(1.53, .12, .086, .018);
  const vertices = shape.vertices.map(([x, y, z]) => shapes.orient([x, y + .775, z], 'x', angle));
  return { ...shape, vertices, origin: [-3.76, axisHeight, 0], color: color.motorRib, rotates: false };
}

function couplingJaws() {
  return Array.from({ length: 6 }, (_, i) => {
    const shape = shapes.jaw(.22, .445, .29, i * tau / 6, .58);
    const x = i % 2 === 0 ? -2.23 : -2.08;
    return { ...shape, origin: [x, axisHeight, 0], color: color.steel, rotates: true };
  });
}

function bearing(x) {
  return [
    block(x, .10, 0, .67, .20, 1.93, color.bearing),
    ...[-.46, .46].map(z => block(x, .50, z, .53, .74, .52, color.bearing)),
    ring(x, .63, .72, .49, color.bearing),
    ring(x, .65, .48, .36, color.dark),
    ring(x, .71, .355, .185, color.steel, true),
    ...[-.75, .75].map(z => bolt(x, .20, z)),
  ];
}

function gear(x) {
  const teeth = 24;
  const tooth = [[0, .83], [.15, .86], [.29, 1], [.60, 1], [.75, .86], [.88, .83]];
  const outline = Array.from({ length: teeth }, (_, i) => tooth.map(([phase, radius]) => ({
    angle: (i + phase) * tau / teeth, radius,
  }))).flat();
  const rows = [[-.15, .47], [-.15, 'edge'], [.15, 'edge'], [.15, .47], [-.15, .47]];
  const vertices = rows.flatMap(([axis, radius]) => outline.map(point => {
    const r = radius === 'edge' ? point.radius : radius;
    return [axis, r * Math.cos(point.angle), r * Math.sin(point.angle)];
  }));
  const n = outline.length;
  const faces = rows.slice(1).flatMap((_, row) => outline.map((_, i) => {
    const j = (i + 1) % n;
    return [row * n + i, row * n + j, (row + 1) * n + j, (row + 1) * n + i];
  }));
  return [
    { vertices, faces, origin: [x, axisHeight, 0], color: color.brass, rotates: true },
    ring(x, .47, .47, .185, color.brassDark, true),
  ];
}

export const assembly = [
  {
    id: 'motor', name: '모터', focus: [-3.76, 1.03], span: 3.9, separation: -1.6,
    detail: '몸체는 받침판에 고정됩니다. 오른쪽으로 나온 모터 축이 돌면서 커플링에 토크를 전달합니다.',
    meshes: [
      block(-3.77, .20, 0, 1.92, .40, 1.63, color.motor),
      block(-3.77, .64, 0, 1.55, .57, 1.02, color.motor),
      block(-3.85, 2.19, 0, .82, .37, .68, color.motor),
      turned([[-4.83, 0], [-4.83, .61], [-4.70, .75], [-2.79, .75], [-2.67, .68],
        [-2.67, .24], [-2.7, .24], [-2.7, 0]], color.motor),
      ...Array.from({ length: 16 }, (_, i) => motorFin(i * tau / 16)),
      ring(-2.78, .16, .80, .23, color.steel),
      turned([[-2.75, 0], [-2.75, .175], [-1.99, .175], [-1.99, 0]], color.bright, { rotates: true }),
      ...[-.64, .64].flatMap(z => [-4.51, -3].map(x => bolt(x, .4, z))),
    ],
  },
  {
    id: 'coupling', name: '커플링', focus: [-2.06, axisHeight], span: 1.85, separation: -.73,
    detail: '모터 축과 긴 회전축을 같은 중심선에서 이어 줍니다. 금속 허브 사이에서 보이는 갈색 부분은 탄성체입니다.',
    meshes: [
      ring(-2.36, .28, .44, .177, color.steel, true),
      ring(-1.73, .28, .44, .186, color.steel, true),
      ring(-2.045, .38, .40, .179, color.elastomer, true),
      ...couplingJaws(),
      marker(-2.30, .443, color.brass),
      marker(-1.79, .443, color.brass),
    ],
  },
  {
    id: 'shaft', name: '회전축', focus: [1.35, axisHeight], span: 7.35, separation: 0, lift: 1.27,
    detail: '커플링에서 받은 토크를 기어에 전합니다. 베어링이 회전을 허용하면서 축에 걸린 하중을 받칩니다.',
    meshes: [
      turned([[-1.94, 0], [-1.94, .14], [-1.89, .18], [4.58, .18], [4.65, .125], [4.65, 0]],
        color.steel, { rotates: true }),
    ],
  },
  {
    id: 'bearing-a', name: '베어링 A', focus: [-.83, .85], span: 2.8, separation: -.42,
    detail: '모터 쪽 지지점입니다. 초록색 하우징은 받침판에 고정되고, 금속 내륜은 축과 함께 돕니다.',
    meshes: bearing(-.83),
  },
  {
    id: 'gear', name: '기어', focus: [.72, axisHeight], span: 2.85, separation: .12,
    detail: '축과 함께 돌며, 상대 기어와 맞물리면 그쪽으로 토크를 전달합니다. 이 모형에는 기어 한 개만 있습니다.',
    meshes: gear(.72),
  },
  {
    id: 'collar', name: '축 칼라', focus: [2.07, axisHeight], span: 1.65, separation: .42,
    detail: '축에 고정하는 고리입니다. 다른 부품의 위치를 잡는 턱으로 쓸 수 있으며, 이 모형에서는 그림처럼 기어 오른쪽에 끼워져 축과 함께 돕니다.',
    meshes: [
      ring(2.07, .29, .31, .185, color.bright, true),
      marker(2.07, .313, color.dark),
    ],
  },
  {
    id: 'bearing-b', name: '베어링 B', focus: [3.27, .85], span: 2.8, separation: 1,
    detail: '오른쪽 지지점입니다. 기어에 힘이 걸리면 두 베어링이 함께 받칩니다. 원리 도식에서 지지점마다 받는 힘을 비교할 수 있습니다.',
    meshes: bearing(3.27),
  },
  {
    id: 'base', name: '받침판', focus: [0, -.10], span: 11.5, separation: 0, lift: -.28,
    detail: '모터 몸체와 두 베어링 하우징을 받칩니다. 베어링에서 받은 하중이 받침판으로 이어집니다.',
    meshes: [
      block(0, -.11, 0, 10.6, .22, 2.83, color.base, .12),
      ...[-4.68, 4.68].flatMap(x => [-1.11, 1.11].map(z => block(x, -.245, z, .66, .12, .44, color.dark))),
    ],
  },
];
