import { describe, it, expect } from "vitest";
import {
  latLngToKmaGrid,
  skyCodeToCloudCover,
  normalizeKmaForecast,
  createKmaProvider,
  dateWindow,
} from "@/services/weather";
import type { ObservationSpot } from "@/types/constellation";

const from = new Date("2026-01-15T00:00:00Z");
const spot: ObservationSpot = { id: "seoul", name: "서울", lat: 37.5665, lng: 126.978, lightPollution: 3 };

describe("latLngToKmaGrid", () => {
  it("서울(37.5665,126.978)은 기상청 격자 (60,127)로 변환된다", () => {
    expect(latLngToKmaGrid(37.5665, 126.978)).toEqual({ nx: 60, ny: 127 });
  });
});

describe("skyCodeToCloudCover", () => {
  it("SKY 1/3/4는 각각 낮은/중간/높은 운량으로 매핑", () => {
    expect(skyCodeToCloudCover("1")).toBeLessThan(skyCodeToCloudCover("3"));
    expect(skyCodeToCloudCover("3")).toBeLessThan(skyCodeToCloudCover("4"));
  });
});

function kmaFixture(entries: { date: string; sky: string }[]) {
  return {
    response: {
      header: { resultCode: "00" },
      body: {
        items: {
          item: entries.map((e) => ({
            category: "SKY",
            fcstDate: e.date.replace(/-/g, ""),
            fcstTime: "1200",
            fcstValue: e.sky,
          })),
        },
      },
    },
  };
}

describe("normalizeKmaForecast", () => {
  it("SKY 코드를 일자별 운량으로 정규화하고 없는 날짜는 ok=false", () => {
    const win = dateWindow(from, 3); // 1/15,16,17
    const json = kmaFixture([
      { date: win[0], sky: "1" },
      { date: win[1], sky: "4" },
      // win[2]는 누락
    ]);
    const out = normalizeKmaForecast(json, from, 3);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({ date: win[0], ok: true });
    expect(out[0].cloudCover).toBeLessThan(out[1].cloudCover);
    expect(out[2].ok).toBe(false);
  });
});

describe("createKmaProvider (fetch 주입)", () => {
  it("정상 응답을 정규화한다(실 API 미호출)", async () => {
    const win = dateWindow(from, 2);
    const fakeFetch = (async () =>
      ({
        ok: true,
        json: async () => kmaFixture([{ date: win[0], sky: "1" }, { date: win[1], sky: "1" }]),
      }) as unknown as Response) as typeof fetch;
    const provider = createKmaProvider("KEY", fakeFetch);
    const out = await provider(spot, from, 2);
    expect(out[0].ok).toBe(true);
    expect(out[0].cloudCover).toBe(10);
  });

  it("HTTP 실패 시 전체 ok=false 예보를 반환한다", async () => {
    const fakeFetch = (async () => ({ ok: false }) as unknown as Response) as typeof fetch;
    const provider = createKmaProvider("KEY", fakeFetch);
    const out = await provider(spot, from, 3);
    expect(out).toHaveLength(3);
    expect(out.every((d) => !d.ok)).toBe(true);
  });
});

describe("최저 기온", () => {
  it("normalizeKmaForecast는 TMN 카테고리를 최저 기온으로 파싱한다", () => {
    const win = dateWindow(from, 1);
    const json = {
      response: { body: { items: { item: [
        { category: "SKY", fcstDate: win[0].replace(/-/g, ""), fcstTime: "1200", fcstValue: "1" },
        { category: "TMN", fcstDate: win[0].replace(/-/g, ""), fcstTime: "0600", fcstValue: "-3.0" },
      ] } } },
    };
    const out = normalizeKmaForecast(json, from, 1);
    expect(out[0].lowTempC).toBe(-3);
  });

  it("synthetic provider는 계절별 최저 기온을 제공한다(겨울<여름)", async () => {
    const { createSyntheticProvider } = await import("@/services/weather");
    const p = createSyntheticProvider();
    const jan = await p(spot, new Date("2026-01-15T00:00:00Z"), 1);
    const jul = await p(spot, new Date("2026-07-15T00:00:00Z"), 1);
    expect(jan[0].lowTempC).toBeLessThan(jul[0].lowTempC!);
  });
});
