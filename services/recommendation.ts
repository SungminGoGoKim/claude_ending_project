import type {
  Constellation,
  Location,
  ObservationSpot,
  RecommendationResult,
  ScoredSpot,
} from "@/types/constellation";
import { moonAge, moonDarknessScore } from "@/lib/astronomy";
import {
  computeScore,
  gradeLabel,
  haversineKm,
  POOR_THRESHOLD,
  WEATHER_VIABLE,
} from "@/lib/scoring";
import type { WeatherProvider } from "@/services/weather";

export interface RecommendOptions {
  constellation: Constellation;
  location: Location;
  spots: ObservationSpot[];
  provider: WeatherProvider;
  from: Date;
  days: number;
}

const MAX_RANKED = 3;

/** "YYYY-MM-DD" → 그 날 정오(UTC) Date (월령 계산용) */
function dateAtNoon(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

/**
 * 관측지별로 예보 기간 중 최적 날짜를 골라 점수화한 ScoredSpot.
 * 유효한(ok) 예보 날짜가 하나도 없으면 null (Task 6: 목록에서 제외).
 */
async function scoreSpot(
  spot: ObservationSpot,
  opts: RecommendOptions,
): Promise<ScoredSpot | null> {
  const forecasts = await opts.provider(spot, opts.from, opts.days);
  const distanceKm = haversineKm(
    opts.location.lat,
    opts.location.lng,
    spot.lat,
    spot.lng,
  );

  let best: ScoredSpot | null = null;
  for (const f of forecasts) {
    if (!f.ok) continue;
    const date = dateAtNoon(f.date);
    const moon = moonDarknessScore(date);
    const { score, axes } = computeScore({
      cloudCover: f.cloudCover,
      moonScore: moon,
      lightPollution: spot.lightPollution,
      distanceKm,
    });
    if (!best || score > best.score) {
      best = {
        spot,
        score,
        grade: gradeLabel(score),
        recommendedDate: f.date,
        distanceKm,
        moonAge: moonAge(date),
        lowTempC: f.lowTempC,
        axes,
      };
    }
  }
  return best;
}

/**
 * 별자리+확정 위치 기준으로 관측지 순위를 계산한다.
 * INV-1: 거리·순위는 opts.location(확정 위치)만으로 계산된다.
 * Task 2: ranked. Task 5(poor)·Task 6(serviceError)에서 분기 확장.
 */
export async function recommend(
  opts: RecommendOptions,
): Promise<RecommendationResult> {
  const scored = (await Promise.all(opts.spots.map((s) => scoreSpot(s, opts)))).filter(
    (s): s is ScoredSpot => s !== null,
  );

  // 전 관측지 예보 조회 실패 → 서비스 장애 (S5-3)
  if (scored.length === 0) {
    return { kind: "serviceError" };
  }

  scored.sort((a, b) => b.score - a.score);
  const ranked = scored.slice(0, MAX_RANKED);

  // 최선의 후보조차 종합 임계 미만이거나, 전 구간 흐림(날씨 게이트) → 조건 불량 (S4)
  if (ranked[0].score < POOR_THRESHOLD || ranked[0].axes.weather < WEATHER_VIABLE) {
    return {
      kind: "poor",
      reason: poorReason(ranked[0]),
      bestEffort: { ...ranked[0], grade: "최선은 아님" },
    };
  }

  return { kind: "ranked", ranked };
}

/** poor 사유 텍스트 (S4-1) — 축 중 가장 나쁜 원인을 짚는다 */
export function poorReason(s: ScoredSpot): string {
  if (s.axes.weather <= s.axes.moon) {
    return "예보 기간 내내 흐릴 것으로 예상됩니다.";
  }
  return "보름달 시기와 겹쳐 하늘이 밝습니다.";
}
