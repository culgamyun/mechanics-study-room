/** 나사: 리드 L = 줄 수 × 피치, 이동 = 회전수 × 리드 [mm]
 * @param {number} pitchMm
 * @param {number} starts
 * @param {number} turns
 */
export function screwAdvance(pitchMm, starts, turns) {
  const lead = pitchMm * starts;
  return { lead, travel: lead * turns };
}

/** 같은 재료·같은 단면 외팔보 끝 처짐의 비. δ = F L³ / (3 E I), 원형 단면 I = π d⁴ / 64 이므로 δ ∝ L³ / d⁴.
 * @param {number} length
 * @param {number} baseLength
 * @param {number} [diameter=1]
 * @param {number} [baseDiameter=1]
 */
export function cantileverRatio(length, baseLength, diameter = 1, baseDiameter = 1) {
  return (length / baseLength) ** 3 * (baseDiameter / diameter) ** 4;
}

/** 외팔보의 처짐 곡선 모양 y(x) = x²(3L − x) / (2L³) — 끝단을 1로 정규화한 값.
 * @param {number} x
 * @param {number} length
 */
export const cantileverShape = (x, length) => (x * x * (3 * length - x)) / (2 * length ** 3);

/** 크랭크-슬라이더: 크랭크 중심에서 슬라이더 핀까지 거리 x = r cosθ + √(l² − r² sin²θ).
 * @param {number} rMm
 * @param {number} rodMm
 * @param {number} thetaDeg
 */
export function crankSlider(rMm, rodMm, thetaDeg) {
  const t = (thetaDeg * Math.PI) / 180;
  const x = rMm * Math.cos(t) + Math.sqrt(rodMm ** 2 - (rMm * Math.sin(t)) ** 2);
  const pinX = rMm * Math.cos(t);
  const pinY = rMm * Math.sin(t);
  return { x, pinX, pinY, stroke: 2 * rMm, fromInner: x - (rodMm - rMm) };
}

/**
 * 가상 캠의 변위 선도: 0~120° 상승(단순 조화), 120~180° 위 체류, 180~300° 하강, 300~360° 아래 체류.
 * 반환값은 팔로어 들림 [mm].
 * @param {number} liftMm
 * @param {number} angleDeg
 */
export function camLift(liftMm, angleDeg) {
  const a = ((angleDeg % 360) + 360) % 360;
  if (a < 120) return (liftMm / 2) * (1 - Math.cos((Math.PI * a) / 120));
  if (a < 180) return liftMm;
  if (a < 300) return (liftMm / 2) * (1 + Math.cos((Math.PI * (a - 180)) / 120));
  return 0;
}
