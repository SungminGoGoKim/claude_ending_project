import { describe, it, expect } from "vitest";
import {
  isObservableOnNight,
  isObservableWithin,
  nextObservableDate,
  seasonalReason,
  moonAge,
  moonDarknessScore,
  observationWindow,
} from "@/lib/astronomy";
import { CONSTELLATIONS } from "@/config/constellations";
import type { Constellation, Location } from "@/types/constellation";

const SEOUL: Location = { kind: "gps", lat: 37.5, lng: 127.0, label: "서울" };
const orion = CONSTELLATIONS.find((c) => c.id === "orion") as Constellation;
const cygnus = CONSTELLATIONS.find((c) => c.id === "cygnus") as Constellation;

// UTC 달력 날짜를 KST 밤으로 해석하므로 자정 UTC로 고정한다 (TZ 무관 결정론).
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("isObservableOnNight [S7-1]", () => {
  it("[S7-1] 오리온은 겨울밤(1/15) 서울에서 관측 가능하다", () => {
    expect(isObservableOnNight(orion, SEOUL, day("2026-01-15"))).toBe(true);
  });

  it("[S7-1] 오리온은 여름밤(7/15) 서울에서 관측 불가하다(태양 방향)", () => {
    expect(isObservableOnNight(orion, SEOUL, day("2026-07-15"))).toBe(false);
  });

  it("[S7-1] 백조자리는 여름밤 관측 가능, 겨울밤 관측 불가하다", () => {
    expect(isObservableOnNight(cygnus, SEOUL, day("2026-07-15"))).toBe(true);
    expect(isObservableOnNight(cygnus, SEOUL, day("2026-01-15"))).toBe(false);
  });
});

describe("isObservableWithin [S7-1]", () => {
  it("[S7-1] 오리온은 1/10부터 10일 내 관측 가능한 밤이 있다", () => {
    expect(isObservableWithin(orion, SEOUL, 10, day("2026-01-10"))).toBe(true);
  });

  it("[S7-1] 오리온은 7/10부터 10일 내 관측 가능한 밤이 없다", () => {
    expect(isObservableWithin(orion, SEOUL, 10, day("2026-07-10"))).toBe(false);
  });
});

describe("nextObservableDate [S8-1]", () => {
  it("[S8-1] 여름(7/15)에 관측 불가한 오리온의 다음 관측 가능일을 찾는다", () => {
    const next = nextObservableDate(orion, SEOUL, day("2026-07-15"));
    expect(next).not.toBeNull();
    // 반환일의 밤에는 실제로 관측 가능해야 한다
    expect(isObservableOnNight(orion, SEOUL, next as Date)).toBe(true);
    // 늦여름~가을에 다시 뜬다 (7/15 이후, 9월경)
    expect((next as Date).getTime()).toBeGreaterThan(day("2026-08-01").getTime());
  });

  it("[S8-1] 현재 관측 가능한 별자리의 다음 관측일은 오늘(from)이다", () => {
    const next = nextObservableDate(orion, SEOUL, day("2026-01-15"));
    expect((next as Date).getTime()).toBe(day("2026-01-15").getTime());
  });
});

describe("seasonalReason [S8-1]", () => {
  it("[S8-1] 다음 관측일이 있으면 태양 방향 이유를 준다", () => {
    expect(seasonalReason(day("2026-09-17"))).toContain("태양");
  });
});

describe("moonAge / moonDarknessScore", () => {
  it("신월 근처는 어두움 점수가 높고, 보름 근처는 낮다", () => {
    // 2026-01-18 phase≈356°(신월 근접), 2026-01-03 근처 보름
    const newish = new Date("2026-01-18T12:00:00Z");
    const full = new Date("2026-01-03T12:00:00Z");
    expect(moonDarknessScore(newish)).toBeGreaterThan(moonDarknessScore(full));
    expect(moonAge(newish)).toBeGreaterThan(0);
    expect(moonAge(newish)).toBeLessThan(29.6);
  });
});

describe("observationWindow [S1-3]", () => {
  it("[S1-3] 겨울밤 오리온은 남중 시각과 최적 시간대를 반환한다", () => {
    const w = observationWindow(orion, SEOUL, day("2026-01-16"));
    expect(w).not.toBeNull();
    expect(w!.transit).toMatch(/^\d{2}:\d{2}$/);
    expect(w!.window).toMatch(/^\d{2}:\d{2}~\d{2}:\d{2}$/);
  });

  it("[S1-3] 야간에 충분히 뜨지 않으면 null", () => {
    // 오리온은 하지 무렵(6/20) 밤새 태양 방향이라 지평선 아래
    expect(observationWindow(orion, SEOUL, day("2026-06-20"))).toBeNull();
  });
});
