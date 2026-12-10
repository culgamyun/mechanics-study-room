import { bolts, box, cylinder, metal, part, plate, radians, ring, signed, tau } from './shapes.js';

const teeth1 = 12, teeth2 = 24, moduleSize = .158;
const radius = count => count*moduleSize/2;
const centers = [-1.69, -1.69+radius(teeth1)+radius(teeth2)];
const y = 2.18;
const driven = angle => angle*teeth1/teeth2;

function gear(count, x, tint, rotation) {
  const tooth = [[-.32,-1.15],[-.105,.91],[.105,.91],[.32,-1.15]];
  const outline = Array.from({length:count}, (_, index) =>
    tooth.map(([step,depth]) => [(index+step)*tau/count,radius(count)+depth*moduleSize])).flat();
  const origin = [x,y,.20];
  const pose = angle => ({ axis:'z', angle:rotation(angle) });
  return [
    plate(origin,outline,.32,.24,tint,pose),
    ring(origin,.46,.39,.24,metal.dark,{axis:'z',pose}),
    box([x,y,.20],[.24,.13,.055],metal.bright,angle => ({
      ...pose(angle), deform: ([vx,vy,vz]) => [vx+radius(count)*.72,vy,vz+.182],
    })),
  ];
}

export const scene = {
  title: '작은 기어 두 바퀴, 큰 기어 한 바퀴',
  guide: '두 기어의 밝은 표식을 따라가 보세요. 작은 기어가 두 바퀴 돌 때 큰 기어는 반대로 한 바퀴 돕니다.',
  alt: '왼쪽 12개 이의 작은 기어와 오른쪽 24개 이의 큰 기어가 서로 맞물리도록 받침에 장착된 모습',
  note: '이 수, 피치원과 회전비를 설명하는 모형입니다. 치형은 직선으로 단순화했습니다.',
  view: { focus: [.15,2.0], span: 7.6, height: 5.1, yaw: -.29, pitch: .21 },
  timeline: {
    max: 720, duration: 9200, label: '작은 기어 회전각',
    describe: angle => `작은 기어 시계 ${angle}° · 큰 기어 반시계 ${signed(driven(angle))}° (앞에서 봄)`,
  },
  parts: [
    part('driver','작은 기어 · 이 12개','입력 기어입니다. 시계 방향으로 돌리면 접촉하는 큰 기어를 반대 방향으로 밉니다.', [centers[0],y], 3.0, gear(teeth1,centers[0],metal.teal, angle => -radians(angle))),
    part('driven','큰 기어 · 이 24개','이 수가 두 배라서 작은 기어가 두 바퀴 도는 동안 큰 기어는 반대 방향으로 한 바퀴 돕니다.', [centers[1],y], 4.8, gear(teeth2,centers[1],metal.brass, angle => Math.PI+Math.PI/teeth2+radians(driven(angle))), 4.65),
    part('stand','축과 받침','가운데 두 축을 일정한 간격에 유지합니다. 피치 반지름의 합이 두 축 사이 거리입니다.', [.2,1.15], 7.2, [
      box([.1,.03,-.23],[6.65,.36,2.0],metal.base),
      ...centers.flatMap(x => [
        box([x,1.12,-.54],[.63,2.0,.55],metal.green),
        cylinder([x,y,-.18],1.25,.232,metal.bright,{axis:'z'}),
        ...bolts([[x-.25,.26,-.85],[x+.25,.26,-.85]]),
      ]),
    ]),
  ],
};
