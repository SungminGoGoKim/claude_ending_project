import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ResultScreen } from "@/components/constellation-finder/result-screen";
import type {
  Constellation,
  Location,
  RecommendationResult,
  ScoredSpot,
} from "@/types/constellation";

const orion: Constellation = {
  id: "orion", nameKo: "오리온자리", ra: 5.5, dec: 0, brightestMagnitude: 0.18, skyHint: "",
};
const SEOUL: Location = { kind: "gps", lat: 37.5, lng: 127, label: "서울특별시" };

function scored(id: string, name: string, score: number, date: string, distanceKm: number): ScoredSpot {
  return {
    spot: { id, name, lat: 37, lng: 127, lightPollution: 2 },
    score,
    grade: "좋음",
    recommendedDate: date,
    distanceKm,
    moonAge: 3,
    axes: { weather: 0.9, lightPollution: 0.75, distance: 0.8, moon: 0.9 },
  };
}

const ranked: RecommendationResult = {
  kind: "ranked",
  ranked: [
    scored("a", "영월 별마로", 0.82, "2026-01-16", 120),
    scored("b", "가평 축령산", 0.71, "2026-01-18", 60),
    scored("c", "단양 소백산", 0.65, "2026-01-15", 140),
  ],
};

describe("ResultScreen", () => {
  it("[S1-1] 상위 관측지가 이름·순위와 함께 렌더된다", () => {
    render(<ResultScreen constellation={orion} location={SEOUL} result={ranked} />);
    expect(screen.getByText("영월 별마로")).toBeInTheDocument();
    expect(screen.getByText("가평 축령산")).toBeInTheDocument();
    expect(screen.getByText("단양 소백산")).toBeInTheDocument();
    expect(screen.getByText("1위")).toBeInTheDocument();
  });

  it("[S1-2] 각 관측지 카드에 추천 날짜가 표시된다", () => {
    render(<ResultScreen constellation={orion} location={SEOUL} result={ranked} />);
    // 첫 카드: 2026-01-16 → "1월 16일"
    const firstCard = screen.getByText("영월 별마로").closest("div[data-slot='card']") as HTMLElement;
    expect(within(firstCard).getByText(/추천 날짜:/)).toHaveTextContent("1월 16일");
  });
});
