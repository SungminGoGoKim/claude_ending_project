// 순환 의존 방지: types는 아무것도 의존하지 않는다 (CLAUDE.md Architecture)

/** 확정된 관측자 위치 (INV-1의 원본) */
export interface Location {
  kind: "gps" | "region";
  lat: number;
  lng: number;
  label: string;
}

/** 별자리 정적 정보 (config/constellations.ts) */
export interface Constellation {
  id: string;
  nameKo: string;
  /** 대표 적경 (hours, 0~24) — 가시성·남중 계산 */
  ra: number;
  /** 대표 적위 (degrees, -90~90) */
  dec: number;
  /** 가장 밝은 별의 겉보기 등급 — 맨눈 난이도 판정 (S1-4) */
  brightestMagnitude: number;
  /** 하늘에서 찾는 법 텍스트 (S1-6) */
  skyHint: string;
}

/** 관측 가능 여부 판별 결과 */
export interface ConstellationVisibility {
  constellation: Constellation;
  observable: boolean;
  /** observable=false일 때: 계절상 이유 (S8-1) */
  reason?: string;
  /** observable=false일 때: 다음 관측 가능한 날짜 (S8-1) */
  nextObservableDate?: Date;
}

/** 관측지 정적 정보 (config/spots.ts) */
export interface ObservationSpot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** 광공해 등급 (1=최상 어두움 ~ 5=심한 광공해). 정적 정보 */
  lightPollution: number;
}

/** 시·도 (config/regions.ts) */
export interface Region {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

/** 일자별 예보 (services/weather.ts가 정규화해 반환) */
export interface DailyForecast {
  /** YYYY-MM-DD (KST 기준) */
  date: string;
  /** 운량 0~100 (%). ok=false면 무의미 */
  cloudCover: number;
  /** 관측 시간대 최저 기온 (°C). 미제공 시 undefined */
  lowTempC?: number;
  /** 조회 성공 여부 */
  ok: boolean;
}

/** 점수 축별 기여도 (0~1 정규화) */
export interface ScoreAxes {
  weather: number;
  lightPollution: number;
  distance: number;
  moon: number;
}

/** 점수가 매겨진 관측지 (services/recommendation.ts) */
export interface ScoredSpot {
  spot: ObservationSpot;
  /** 종합 점수 0~1 */
  score: number;
  /** 등급 라벨 ("좋음" / "최선은 아님" 등) */
  grade: string;
  /** 이 관측지 기준 추천 날짜 YYYY-MM-DD (S1-2) */
  recommendedDate: string;
  /** 남중 시각 텍스트 (S1-3) */
  transitTime?: string;
  /** 최적 관측 시간대 텍스트 (S1-3) */
  optimalWindow?: string;
  /** 맨눈 난이도 라벨 (S1-4) */
  difficulty?: string;
  /** 확정 위치 기준 거리 km (INV-1) */
  distanceKm: number;
  /** 월령 (0~29.5) */
  moonAge: number;
  /** 추천 날짜 관측 시간대 최저 기온 (°C) */
  lowTempC?: number;
  axes: ScoreAxes;
}

/** 추천 판별 결과 */
export type RecommendationResult =
  | { kind: "ranked"; ranked: ScoredSpot[] }
  | { kind: "poor"; reason: string; bestEffort: ScoredSpot }
  | { kind: "serviceError" };
