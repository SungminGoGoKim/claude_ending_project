import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ResultScreen } from "@/components/constellation-finder/result-screen";
import type {
  Constellation,
  Location,
  RecommendationResult,
  ScoredSpot,
} from "@/types/constellation";

const orion: Constellation = {
  id: "orion",
  nameKo: "오리온자리",
  ra: 5.5,
  dec: 0,
  brightestMagnitude: 0.18,
  skyHint: "겨울 남쪽 하늘, 삼태성이 허리를 이룬다.",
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

describe("ResultScreen 카드 상세 [S1-3~S1-7]", () => {
  function renderRanked() {
    render(<ResultScreen constellation={orion} location={SEOUL} result={ranked} />);
    return screen.getByText("영월 별마로").closest("div[data-slot='card']") as HTMLElement;
  }

  it("[S1-3] 카드에 최적 시간대(남중 전후)가 표시된다", () => {
    const card = renderRanked();
    expect(within(card).getByText(/최적 시간대/)).toBeInTheDocument();
    expect(within(card).getByText(/남중/)).toBeInTheDocument();
  });

  it("[S1-4] 카드에 맨눈 난이도 라벨이 표시된다", () => {
    const card = renderRanked();
    expect(within(card).getByText("맨눈으로 잘 보임")).toBeInTheDocument();
  });

  it("[S1-5] 카드에 지도앱 길찾기 링크(href)가 있다", () => {
    const card = renderRanked();
    const link = within(card).getByRole("link", { name: /길찾기/ });
    expect(link).toHaveAttribute("href");
    expect(link.getAttribute("href")).toContain("37");
  });

  it("[S1-6] 카드에 하늘에서 찾는 법 안내가 표시된다", () => {
    const card = renderRanked();
    expect(within(card).getByText(/삼태성이 허리를 이룬다/)).toBeInTheDocument();
  });

  it("[S1-7] 관측 준비물 체크리스트가 렌더된다", () => {
    render(<ResultScreen constellation={orion} location={SEOUL} result={ranked} />);
    expect(screen.getByText("관측 준비물")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
  });
});

describe("ResultScreen poor 분기 [S4]", () => {
  const poor: RecommendationResult = {
    kind: "poor",
    reason: "예보 기간 내내 흐릴 것으로 예상됩니다.",
    bestEffort: {
      ...scored("best", "무주 덕유산", 0.32, "2026-01-18", 140),
      grade: "최선은 아님",
    },
  };

  it("[S4-1] 조건 불량 알림과 이유가 표시된다", () => {
    render(<ResultScreen constellation={orion} location={SEOUL} result={poor} />);
    expect(screen.getByText("관측 조건이 좋지 않음")).toBeInTheDocument();
    expect(screen.getByText(/흐릴 것으로 예상/)).toBeInTheDocument();
  });

  it("[S4-2] 상대적 최선 날짜가 '최선은 아님' 등급과 함께 제시된다", () => {
    render(<ResultScreen constellation={orion} location={SEOUL} result={poor} />);
    expect(screen.getByText("무주 덕유산")).toBeInTheDocument();
    expect(screen.getByText("최선은 아님")).toBeInTheDocument();
    expect(screen.getByText(/추천 날짜:/)).toHaveTextContent("1월 18일");
  });
});

describe("ResultScreen serviceError 분기 [S5-3]", () => {
  it("[S5-3] 전체 실패 시 서비스 장애 안내와 다시 시도 버튼이 렌더된다", () => {
    const onRetry = vi.fn();
    render(
      <ResultScreen
        constellation={orion}
        location={SEOUL}
        result={{ kind: "serviceError" }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText(/날씨 정보를 불러오지 못했습니다/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /다시 시도/ })).toBeInTheDocument();
  });
});
