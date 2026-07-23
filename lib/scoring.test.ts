import { describe, it, expect } from "vitest";
import {
  haversineKm,
  computeScore,
  gradeLabel,
  weatherScore,
  distanceScore,
  difficultyLabel,
  mapLink,
} from "@/lib/scoring";

describe("haversineKm", () => {
  it("서울-부산 거리는 약 325km(±15km)", () => {
    const d = haversineKm(37.5665, 126.978, 35.1796, 129.0756);
    expect(d).toBeGreaterThan(310);
    expect(d).toBeLessThan(340);
  });

  it("같은 지점 거리는 0", () => {
    expect(haversineKm(37.5, 127, 37.5, 127)).toBeCloseTo(0, 5);
  });
});

describe("축별 점수 단조성", () => {
  it("운량이 낮을수록 날씨 점수가 높다", () => {
    expect(weatherScore(0)).toBeGreaterThan(weatherScore(90));
    expect(weatherScore(0)).toBe(1);
  });

  it("거리가 가까울수록 거리 점수가 높고 상한 밖은 0", () => {
    expect(distanceScore(0)).toBe(1);
    expect(distanceScore(500)).toBe(0);
  });
});

describe("computeScore", () => {
  it("모든 축이 최상이면 종합 점수 1에 근접", () => {
    const { score } = computeScore({
      cloudCover: 0,
      moonScore: 1,
      lightPollution: 1,
      distanceKm: 0,
    });
    expect(score).toBeCloseTo(1, 5);
  });

  it("맑고 어두운 조건이 흐리고 밝은 조건보다 높은 점수", () => {
    const good = computeScore({ cloudCover: 10, moonScore: 0.9, lightPollution: 1, distanceKm: 20 });
    const bad = computeScore({ cloudCover: 90, moonScore: 0.1, lightPollution: 5, distanceKm: 250 });
    expect(good.score).toBeGreaterThan(bad.score);
  });
});

describe("gradeLabel", () => {
  it("높은 점수는 좋은 등급, 낮은 점수는 '최선은 아님'", () => {
    expect(gradeLabel(0.9)).toBe("관측 최적");
    expect(gradeLabel(0.2)).toBe("최선은 아님");
  });
});

describe("difficultyLabel [S1-4] / mapLink [S1-5]", () => {
  it("[S1-4] 밝은 별자리는 맨눈, 어두운 별자리는 쌍안경 권장", () => {
    expect(difficultyLabel(0.2)).toBe("맨눈으로 잘 보임");
    expect(difficultyLabel(2.5)).toBe("맨눈으로 볼 수 있음");
    expect(difficultyLabel(4.0)).toBe("쌍안경 권장");
  });

  it("[S1-5] 지도 링크에 관측지 좌표가 포함된다", () => {
    const url = mapLink("영월 별마로", 37.18, 128.46);
    expect(url).toContain("37.18");
    expect(url).toContain("128.46");
    expect(url).toMatch(/^https?:\/\//);
  });
});
