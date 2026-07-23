import type { DailyForecast, ObservationSpot } from "@/types/constellation";

// services는 types/config/lib에만 의존 (CLAUDE.md Architecture).
//
// 예보 조달의 주입 경계. recommendation은 이 WeatherProvider 함수에만 의존하므로
// 테스트는 fixture provider를 주입해 S1·S4·S5를 결정론적으로 구성한다(실 API 미호출).

/** 관측지 예보 조달 함수. 실패 신호는 DailyForecast.ok=false로 표현(Task 6). */
export type WeatherProvider = (
  spot: ObservationSpot,
  from: Date,
  days: number,
) => Promise<DailyForecast[]>;

/** 기상청 SKY 코드 → 운량 % (1=맑음, 3=구름많음, 4=흐림) */
export function skyCodeToCloudCover(sky: string): number {
  switch (sky) {
    case "1":
      return 10;
    case "3":
      return 60;
    case "4":
      return 90;
    default:
      return 50;
  }
}

// ── 기상청 격자 변환 (Lambert Conformal Conic, dfs_xy_conv 표준 상수) ──
const KMA_GRID = {
  RE: 6371.00877,
  GRID: 5.0,
  SLAT1: 30.0,
  SLAT2: 60.0,
  OLON: 126.0,
  OLAT: 38.0,
  XO: 43,
  YO: 136,
};

/** 위경도 → 기상청 격자 (nx, ny). 서울(37.5665,126.978)→(60,127) */
export function latLngToKmaGrid(lat: number, lng: number): { nx: number; ny: number } {
  const { RE, GRID, SLAT1, SLAT2, OLON, OLAT, XO, YO } = KMA_GRID;
  const DEGRAD = Math.PI / 180.0;
  const re = RE / GRID;
  const slat1 = SLAT1 * DEGRAD;
  const slat2 = SLAT2 * DEGRAD;
  const olon = OLON * DEGRAD;
  const olat = OLAT * DEGRAD;

  let sn =
    Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);

  let ra = Math.tan(Math.PI * 0.25 + lat * DEGRAD * 0.5);
  ra = (re * sf) / Math.pow(ra, sn);
  let theta = lng * DEGRAD - olon;
  if (theta > Math.PI) theta -= 2.0 * Math.PI;
  if (theta < -Math.PI) theta += 2.0 * Math.PI;
  theta *= sn;

  const nx = Math.floor(ra * Math.sin(theta) + XO + 0.5);
  const ny = Math.floor(ro - ra * Math.cos(theta) + YO + 0.5);
  return { nx, ny };
}

interface KmaItem {
  category: string;
  fcstDate: string; // YYYYMMDD
  fcstValue: string;
}

/** YYYYMMDD → YYYY-MM-DD */
function toIsoDate(yyyymmdd: string): string {
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

/** from(KST)부터 days일의 YYYY-MM-DD 목록 */
export function dateWindow(from: Date, days: number): string[] {
  const base = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(base + i * 24 * 60 * 60 * 1000);
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`);
  }
  return out;
}

/**
 * 기상청 단기예보 JSON을 일자별 DailyForecast로 정규화한다.
 * 하루에 여러 시각 예보가 오므로 SKY 최댓값(가장 흐린 값)을 대표 운량으로 쓴다.
 */
export function normalizeKmaForecast(
  json: unknown,
  from: Date,
  days: number,
): DailyForecast[] {
  const items: KmaItem[] =
    (json as { response?: { body?: { items?: { item?: KmaItem[] } } } })?.response
      ?.body?.items?.item ?? [];

  // 일자별 최대 운량(SKY) + 최저 기온(TMN) 집계
  const cloudByDate = new Map<string, number>();
  const lowTempByDate = new Map<string, number>();
  for (const it of items) {
    const iso = toIsoDate(it.fcstDate);
    if (it.category === "SKY") {
      const cover = skyCodeToCloudCover(it.fcstValue);
      cloudByDate.set(iso, Math.max(cloudByDate.get(iso) ?? 0, cover));
    } else if (it.category === "TMN") {
      const t = Number(it.fcstValue);
      if (Number.isFinite(t)) lowTempByDate.set(iso, t);
    }
  }

  return dateWindow(from, days).map((date) => {
    const cover = cloudByDate.get(date);
    return cover === undefined
      ? { date, cloudCover: 0, ok: false }
      : { date, cloudCover: cover, lowTempC: lowTempByDate.get(date), ok: true };
  });
}

/**
 * 결정론적 synthetic provider. 서비스 키 없이도 dev·데모·E2E가 동작하도록,
 * 관측지 id와 날짜로부터 재현 가능한 운량을 생성한다(실 API 미호출).
 * 실 기상청 연동(createKmaProvider)은 서버 경계에서 주입해 교체한다.
 */
export function createSyntheticProvider(): WeatherProvider {
  const hash = (s: string): number => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100;
    return h;
  };
  // 한국 월별 야간 최저기온 근사 (1~12월)
  const MONTHLY_LOW = [-6, -4, 1, 7, 13, 18, 22, 22, 16, 8, 1, -4];
  return async (spot, from, days) =>
    dateWindow(from, days).map((date) => {
      const month = Number(date.slice(5, 7)) - 1;
      // 관측지별 소폭 편차(고지대일수록 낮게, hash로 결정론적으로 -4~+1)
      const variance = (hash(spot.id) % 6) - 4;
      return {
        date,
        cloudCover: hash(`${spot.id}:${date}`),
        lowTempC: MONTHLY_LOW[month] + variance,
        ok: true,
      };
    });
}

const KMA_BASE_URL =
  "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst";

/**
 * 기상청 단기예보 provider. fetchImpl 주입 가능(테스트는 실 API 미호출).
 * 조회·파싱 실패 시 전체 ok=false 예보를 반환한다(Task 6에서 관측지 제외 신호).
 */
export function createKmaProvider(
  serviceKey: string,
  fetchImpl: typeof fetch = fetch,
): WeatherProvider {
  return async (spot, from, days) => {
    const failAll = (): DailyForecast[] =>
      dateWindow(from, days).map((date) => ({ date, cloudCover: 0, ok: false }));
    try {
      const { nx, ny } = latLngToKmaGrid(spot.lat, spot.lng);
      const base = from;
      const baseDate = `${base.getUTCFullYear()}${String(base.getUTCMonth() + 1).padStart(2, "0")}${String(base.getUTCDate()).padStart(2, "0")}`;
      const url =
        `${KMA_BASE_URL}?serviceKey=${encodeURIComponent(serviceKey)}` +
        `&dataType=JSON&numOfRows=1000&pageNo=1&base_date=${baseDate}&base_time=0500&nx=${nx}&ny=${ny}`;
      const res = await fetchImpl(url);
      if (!res.ok) return failAll();
      const json = await res.json();
      return normalizeKmaForecast(json, from, days);
    } catch {
      return failAll();
    }
  };
}
