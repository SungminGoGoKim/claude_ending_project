// 종합 점수 계산 (S1-1). 각 축을 0~1(높을수록 좋음)로 정규화해 가중합한다.
// types만 의존 (CLAUDE.md Architecture: lib → types, config).

/** 두 좌표 간 대권 거리 (km) */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

// 종합 점수 축별 가중치.
// 거리 비중을 0.15→0.25로 올려 "부산인데 222km 태백산 1위" 같은 원거리 과대평가를 억제한다.
export const WEIGHTS = {
  weather: 0.35,
  lightPollution: 0.25,
  distance: 0.25,
  moon: 0.15,
} as const;

/**
 * 거리 점수가 0이 되는 상한 (km). 국내 당일 관측 이동으로 현실적인 상한.
 * 200km(왕복 4시간+)를 넘으면 거리 점수 0 → 원거리 관측지가 상위를 차지하기 어렵다.
 */
export const DISTANCE_MAX_KM = 200;

export interface ScoreInput {
  /** 운량 0~100 (%) */
  cloudCover: number;
  /** 달 어두움 점수 0~1 (1=신월, 0=보름) */
  moonScore: number;
  /** 광공해 등급 1(어두움)~5(심함) */
  lightPollution: number;
  /** 확정 위치 기준 거리 km */
  distanceKm: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function weatherScore(cloudCover: number): number {
  return clamp01(1 - cloudCover / 100);
}

export function lightPollutionScore(grade: number): number {
  // 1등급 → 1.0, 5등급 → 0.0
  return clamp01((5 - grade) / 4);
}

export function distanceScore(distanceKm: number): number {
  return clamp01(1 - distanceKm / DISTANCE_MAX_KM);
}

export interface Scored {
  score: number;
  axes: { weather: number; lightPollution: number; distance: number; moon: number };
}

/** 축별 정규화 점수와 가중 종합 점수 (0~1) */
export function computeScore(input: ScoreInput): Scored {
  const axes = {
    weather: weatherScore(input.cloudCover),
    lightPollution: lightPollutionScore(input.lightPollution),
    distance: distanceScore(input.distanceKm),
    moon: clamp01(input.moonScore),
  };
  const score =
    axes.weather * WEIGHTS.weather +
    axes.lightPollution * WEIGHTS.lightPollution +
    axes.distance * WEIGHTS.distance +
    axes.moon * WEIGHTS.moon;
  return { score, axes };
}

/** 종합 점수 → 등급 라벨 (S1, S4-2) */
export function gradeLabel(score: number): string {
  if (score >= 0.75) return "관측 최적";
  if (score >= 0.55) return "좋음";
  if (score >= 0.4) return "보통";
  return "최선은 아님";
}

/** poor 판정 임계값 — 최선의 후보조차 이 미만이면 조건 불량 (S4) */
export const POOR_THRESHOLD = 0.4;

/**
 * 날씨 가시성 게이트 (S4). 구름은 광공해·거리로 상쇄되지 않는다 —
 * 최선의 날조차 날씨 점수가 이 미만이면(사실상 전 구간 흐림) 종합 점수와
 * 무관하게 조건 불량으로 본다.
 */
export const WEATHER_VIABLE = 0.2;

/** 가장 밝은 별 등급 → 맨눈 관측 난이도 라벨 (S1-4) */
export function difficultyLabel(brightestMagnitude: number): string {
  if (brightestMagnitude <= 1.5) return "맨눈으로 잘 보임";
  if (brightestMagnitude <= 3.0) return "맨눈으로 볼 수 있음";
  return "쌍안경 권장";
}

/** 관측지 좌표 기반 카카오맵 길찾기 링크 (S1-5) */
export function mapLink(name: string, lat: number, lng: number): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`;
}
