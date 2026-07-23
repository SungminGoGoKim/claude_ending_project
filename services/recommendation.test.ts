import { describe, it, expect } from "vitest";
import { recommend } from "@/services/recommendation";
import { dateWindow, type WeatherProvider } from "@/services/weather";
import type { Constellation, Location, ObservationSpot } from "@/types/constellation";

const orion: Constellation = {
  id: "orion",
  nameKo: "오리온자리",
  ra: 5.5,
  dec: 0,
  brightestMagnitude: 0.18,
  skyHint: "",
};
const SEOUL: Location = { kind: "gps", lat: 37.5665, lng: 126.978, label: "서울" };
const BUSAN: Location = { kind: "region", lat: 35.1796, lng: 129.0756, label: "부산" };
const FROM = new Date("2026-01-15T00:00:00Z");

// 서울 근처 어두운 관측지 / 부산 근처 어두운 관측지 (광공해 동일)
const nearSeoul: ObservationSpot = { id: "near-seoul", name: "가평", lat: 37.75, lng: 127.35, lightPollution: 2 };
const nearBusan: ObservationSpot = { id: "near-busan", name: "양산", lat: 35.34, lng: 129.03, lightPollution: 2 };
const midSpot: ObservationSpot = { id: "mid", name: "단양", lat: 36.93, lng: 128.46, lightPollution: 2 };

/** 모든 관측지·모든 날 맑음(ok) fixture provider */
const clearProvider: WeatherProvider = async (_spot, from, days) =>
  dateWindow(from, days).map((date) => ({ date, cloudCover: 10, ok: true }));

/** 관측지별 운량을 지정하는 fixture provider */
function cloudProvider(cloudBySpot: Record<string, number>): WeatherProvider {
  return async (spot, from, days) =>
    dateWindow(from, days).map((date) => ({
      date,
      cloudCover: cloudBySpot[spot.id] ?? 50,
      ok: true,
    }));
}

describe("recommend [S1-1]", () => {
  it("[S1-1] 종합 점수 상위 최대 3개 관측지가 이름과 함께 내림차순으로 반환된다", async () => {
    const spots = [nearSeoul, nearBusan, midSpot, { ...midSpot, id: "d", name: "무주", lat: 35.86, lng: 127.75 }, { ...midSpot, id: "e", name: "영월", lat: 37.18, lng: 128.46 }];
    const result = await recommend({ constellation: orion, location: SEOUL, spots, provider: clearProvider, from: FROM, days: 10 });
    expect(result.kind).toBe("ranked");
    if (result.kind !== "ranked") return;
    expect(result.ranked.length).toBeLessThanOrEqual(3);
    // 내림차순 정렬
    for (let i = 1; i < result.ranked.length; i++) {
      expect(result.ranked[i - 1].score).toBeGreaterThanOrEqual(result.ranked[i].score);
    }
    // 이름이 채워져 있다
    expect(result.ranked[0].spot.name).toBeTruthy();
  });

  it("[S1-1] 맑은 관측지가 흐린 관측지보다 상위로 순위된다", async () => {
    const spots = [
      { ...midSpot, id: "clear", name: "맑은곳" },
      { ...midSpot, id: "cloudy", name: "흐린곳", lat: 36.9, lng: 128.5 },
    ];
    const result = await recommend({
      constellation: orion,
      location: SEOUL,
      spots,
      provider: cloudProvider({ clear: 10, cloudy: 90 }),
      from: FROM,
      days: 10,
    });
    if (result.kind !== "ranked") throw new Error("expected ranked");
    expect(result.ranked[0].spot.id).toBe("clear");
  });
});

describe("recommend [S1-2]", () => {
  it("[S1-2] 각 관측지에 예보 기간 내 추천 날짜가 채워진다", async () => {
    const window = dateWindow(FROM, 10);
    const result = await recommend({ constellation: orion, location: SEOUL, spots: [nearSeoul, midSpot], provider: clearProvider, from: FROM, days: 10 });
    if (result.kind !== "ranked") throw new Error("expected ranked");
    for (const s of result.ranked) {
      expect(window).toContain(s.recommendedDate);
    }
  });
});

describe("recommend [INV-1]", () => {
  it("[INV-1] 확정 위치가 바뀌면 거리와 순위가 그 위치 기준으로 바뀐다", async () => {
    const spots = [nearSeoul, nearBusan];

    const fromSeoul = await recommend({ constellation: orion, location: SEOUL, spots, provider: clearProvider, from: FROM, days: 10 });
    const fromBusan = await recommend({ constellation: orion, location: BUSAN, spots, provider: clearProvider, from: FROM, days: 10 });
    if (fromSeoul.kind !== "ranked" || fromBusan.kind !== "ranked") throw new Error("expected ranked");

    // 서울 기준: 서울 근처 관측지가 1위
    expect(fromSeoul.ranked[0].spot.id).toBe("near-seoul");
    // 부산 기준: 부산 근처 관측지가 1위 (순위가 위치 기준으로 뒤바뀜)
    expect(fromBusan.ranked[0].spot.id).toBe("near-busan");

    // 같은 관측지라도 거리는 위치 기준으로 다르게 계산된다
    const seoulNearSeoul = fromSeoul.ranked.find((s) => s.spot.id === "near-seoul")!;
    const busanNearSeoul = fromBusan.ranked.find((s) => s.spot.id === "near-seoul")!;
    expect(seoulNearSeoul.distanceKm).toBeLessThan(busanNearSeoul.distanceKm);
  });
});

describe("recommend [S4] 조건 불량", () => {
  // 전 관측지·전 기간 흐림(운량 100). 광공해 나쁘고 먼 관측지 → 최선조차 임계 미만.
  const overcast: WeatherProvider = async (_s, from, days) =>
    dateWindow(from, days).map((date) => ({ date, cloudCover: 100, ok: true }));
  const badSpots: ObservationSpot[] = [
    { id: "far1", name: "영광", lat: 35.28, lng: 126.42, lightPollution: 4 },
    { id: "far2", name: "태안", lat: 36.51, lng: 126.33, lightPollution: 4 },
  ];

  it("[S4-1] 전 구간 흐림이면 kind:poor와 이유가 반환된다", async () => {
    const result = await recommend({ constellation: orion, location: SEOUL, spots: badSpots, provider: overcast, from: FROM, days: 10 });
    expect(result.kind).toBe("poor");
    if (result.kind !== "poor") return;
    expect(result.reason).toBeTruthy();
    expect(result.reason).toContain("흐릴");
  });

  it("[S4-2] 10일 내 상대적 최선 날짜가 '최선은 아님' 등급과 함께 제시된다", async () => {
    const window = dateWindow(FROM, 10);
    const result = await recommend({ constellation: orion, location: SEOUL, spots: badSpots, provider: overcast, from: FROM, days: 10 });
    if (result.kind !== "poor") throw new Error("expected poor");
    expect(window).toContain(result.bestEffort.recommendedDate);
    expect(result.bestEffort.grade).toBe("최선은 아님");
  });
});

describe("recommend [S5] 날씨 조회 실패", () => {
  // 특정 관측지만 실패(ok=false), 나머지는 정상
  function partialFailProvider(failIds: string[]): WeatherProvider {
    return async (spot, from, days) =>
      dateWindow(from, days).map((date) => ({
        date,
        cloudCover: failIds.includes(spot.id) ? 0 : 10,
        ok: !failIds.includes(spot.id),
      }));
  }
  const spots = [nearSeoul, midSpot, nearBusan];

  it("[S5-1] 예보를 가져오지 못한 관측지는 순위 목록에서 빠진다", async () => {
    const result = await recommend({ constellation: orion, location: SEOUL, spots, provider: partialFailProvider(["mid"]), from: FROM, days: 10 });
    if (result.kind !== "ranked") throw new Error("expected ranked");
    expect(result.ranked.some((s) => s.spot.id === "mid")).toBe(false);
  });

  it("[S5-2] 나머지 관측지만으로 순위가 정상 계산된다", async () => {
    const result = await recommend({ constellation: orion, location: SEOUL, spots, provider: partialFailProvider(["mid"]), from: FROM, days: 10 });
    if (result.kind !== "ranked") throw new Error("expected ranked");
    expect(result.ranked.length).toBe(2);
    expect(result.ranked.map((s) => s.spot.id).sort()).toEqual(["near-busan", "near-seoul"]);
  });

  it("[S5-3] 모든 관측지의 예보를 가져오지 못하면 serviceError", async () => {
    const allFail: WeatherProvider = async (_s, from, days) =>
      dateWindow(from, days).map((date) => ({ date, cloudCover: 0, ok: false }));
    const result = await recommend({ constellation: orion, location: SEOUL, spots, provider: allFail, from: FROM, days: 10 });
    expect(result.kind).toBe("serviceError");
  });
});

describe("recommend [S4] 날씨 게이트", () => {
  const overcast: WeatherProvider = async (_s, from, days) =>
    dateWindow(from, days).map((date) => ({ date, cloudCover: 100, ok: true }));

  it("[S4-1] 어둡고 가까운 최상급 관측지라도 전 구간 흐림이면 poor다(구름은 상쇄 불가)", async () => {
    // LP1(최상), 서울에서 가까움 → 가산 모델로는 임계를 넘길 수 있으나 날씨 게이트로 poor
    const darkClose: ObservationSpot = { id: "dark", name: "가까운 청정 관측지", lat: 37.7, lng: 127.2, lightPollution: 1 };
    const result = await recommend({ constellation: orion, location: SEOUL, spots: [darkClose], provider: overcast, from: FROM, days: 10 });
    expect(result.kind).toBe("poor");
    if (result.kind !== "poor") return;
    expect(result.bestEffort.grade).toBe("최선은 아님");
  });
});
