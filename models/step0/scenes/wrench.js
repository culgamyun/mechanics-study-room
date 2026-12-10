import { box, cylinder, line, metal, part, radians, ring, signed } from './shapes.js';

const axis = [-2.25, 1.19, 0];
const hand = [2.63, 1.19, 0];
const lever = hand[0] - axis[0];
const overlay = 1.52;
const onLine = (angle, t) => [hand[0]+t*Math.cos(radians(angle)), overlay, t*Math.sin(radians(angle))];
const force = angle => [[hand[0],overlay,0], onLine(angle, 2)];
const arm = angle => [[axis[0],overlay,0], onLine(angle, -lever*Math.cos(radians(angle)))];

export const scene = {
  title: '렌치의 회전축과 모멘트 팔',
  guide: '힘의 방향을 바꿔 보세요. 주황색 화살표의 연장선에 청록색 모멘트 팔이 직각으로 닿습니다.',
  alt: '수직 볼트에 끼운 렌치와 손잡이 끝에 작용하는 힘, 축에서 힘의 작용선까지 잰 수직거리',
  note: '힘 60 N, 손잡이 길이 200 mm인 이상화한 예시입니다. 위에서 고르면 수직거리를 비교하기 쉽습니다.',
  view: { focus: [.2,.61,.04], span: 11.1, height: 5.6, pitch: .91, yaw: -.17, floor: -.23 },
  timeline: {
    max: 90, initial: 90, label: '손잡이와 힘 사이 각도',
    describe(angle) {
      const projection = Math.sin(radians(angle));
      return `${angle}° · 모멘트 팔 ${signed(200*projection)} mm · 토크 ${signed(12*projection)} N·m`;
    },
  },
  parts: [
    part('axis','볼트 축','렌치가 도는 기준입니다. 토크를 구할 때는 이 축에서 힘의 작용선까지 수직거리를 잽니다.', axis, 2.6, [
      box([-2.25,.16,0], [1.87,.36,1.66], metal.base),
      cylinder([-2.25,.57,0], .60,.24, metal.steel, { axis:'y' }),
      cylinder(axis, .49,.408, metal.brass, { axis:'y',sides:6 }),
    ]),
    part('wrench','렌치','이 손잡이의 길이는 200 mm입니다. 힘이 핸들에 직각일 때 길이 전체가 모멘트 팔이 됩니다.', [.28,1.19], 6.7, [
      ring(axis, .28,.69,.415, metal.steel, { axis:'y',sides:24 }),
      box([.38,1.19,0], [4.02,.24,.42], metal.steel),
      box([1.64,1.19,0], [2.12,.27,.50], metal.dark),
    ]),
    part('force','힘과 작용선','화살표는 손이 누르는 방향이고 회색 선은 양쪽으로 연장한 힘의 작용선입니다.', [1,overlay,0], 10, [
      line(angle => [onLine(angle,-5.5), onLine(angle,2.25)], .025, metal.steel),
      line(force,.08,metal.copper,true),
    ]),
    part('arm','모멘트 팔','청록색 선은 회전축과 힘의 작용선 사이의 최단 거리입니다. 힘이 손잡이를 따라가면 0이 됩니다.', [0,overlay], 7, [
      line(arm,.05,metal.teal),
      cylinder([-2.25,1.49,0], .12,.10, metal.teal, { axis:'y' }),
    ]),
  ],
};
