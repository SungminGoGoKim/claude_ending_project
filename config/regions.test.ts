import { describe, it, expect } from "vitest";
import { REGIONS } from "@/config/regions";

describe("시·도 목록", () => {
  it("17개 광역 시·도이며 id가 고유하다", () => {
    expect(REGIONS).toHaveLength(17);
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(17);
  });

  it("모든 시·도에 한국 범위 위경도가 있다", () => {
    for (const r of REGIONS) {
      expect(r.name).toBeTruthy();
      expect(r.lat).toBeGreaterThan(33);
      expect(r.lat).toBeLessThan(39);
      expect(r.lng).toBeGreaterThan(124);
      expect(r.lng).toBeLessThan(132);
    }
  });
});
