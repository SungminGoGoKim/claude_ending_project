import { describe, it, expect } from "vitest";
import { CONSTELLATIONS } from "@/config/constellations";

describe("별자리 지원 범위 [S6]", () => {
  it("[S6] 전체 별자리 수가 20~30개 범위이며 IAU 88개 전체가 아니다", () => {
    expect(CONSTELLATIONS.length).toBeGreaterThanOrEqual(20);
    expect(CONSTELLATIONS.length).toBeLessThanOrEqual(30);
    expect(CONSTELLATIONS.length).toBeLessThan(88);
  });

  it("[S6] 각 별자리는 id/nameKo/ra/dec/등급/skyHint를 갖고 id가 고유하다", () => {
    const ids = new Set<string>();
    for (const c of CONSTELLATIONS) {
      expect(c.id).toBeTruthy();
      expect(c.nameKo).toBeTruthy();
      expect(c.ra).toBeGreaterThanOrEqual(0);
      expect(c.ra).toBeLessThan(24);
      expect(c.dec).toBeGreaterThanOrEqual(-90);
      expect(c.dec).toBeLessThanOrEqual(90);
      expect(Number.isFinite(c.brightestMagnitude)).toBe(true);
      expect(c.skyHint).toBeTruthy();
      ids.add(c.id);
    }
    expect(ids.size).toBe(CONSTELLATIONS.length);
  });
});
