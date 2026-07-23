import { describe, it, expect } from "vitest";
import { OBSERVATION_SPOTS } from "@/config/spots";

describe("관측지 후보 목록", () => {
  it("15~30곳이며 id가 고유하다", () => {
    expect(OBSERVATION_SPOTS.length).toBeGreaterThanOrEqual(15);
    expect(OBSERVATION_SPOTS.length).toBeLessThanOrEqual(30);
    const ids = new Set(OBSERVATION_SPOTS.map((s) => s.id));
    expect(ids.size).toBe(OBSERVATION_SPOTS.length);
  });

  it("모든 관측지에 광공해 등급(1~5)이 부여되어 있다", () => {
    for (const s of OBSERVATION_SPOTS) {
      expect(s.name).toBeTruthy();
      expect(s.lightPollution).toBeGreaterThanOrEqual(1);
      expect(s.lightPollution).toBeLessThanOrEqual(5);
      expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lng)).toBeLessThanOrEqual(180);
    }
  });
});
