import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SelectScreen } from "@/components/constellation-finder/select-screen";
import type { Location } from "@/types/constellation";

const SEOUL: Location = { kind: "gps", lat: 37.5, lng: 127.0, label: "서울특별시" };
// Jan 15은 오리온=관측가능, 백조자리=관측어려움으로 검증된 기준일
const WINTER = new Date("2026-01-15T00:00:00Z");

function renderScreen(onSelect = vi.fn(), onChangeLocation = vi.fn()) {
  render(
    <SelectScreen
      location={SEOUL}
      now={WINTER}
      onSelect={onSelect}
      onChangeLocation={onChangeLocation}
    />,
  );
  return { onSelect, onChangeLocation };
}

describe("SelectScreen", () => {
  it("[S7-1] 관측 가능한 별자리가 선택 가능한 버튼으로 렌더되고 클릭 시 onSelect를 호출한다", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderScreen();

    const orion = screen.getByRole("button", { name: "오리온자리" });
    expect(orion).toBeInTheDocument();

    await user.click(orion);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "orion" }),
    );
  });

  it("[S7-1] 관측 가능 목록이 '...' 항목보다 먼저 렌더된다", () => {
    renderScreen();
    const orion = screen.getByRole("button", { name: "오리온자리" });
    const more = screen.getByRole("button", { name: /관측이 어려운 별자리/ });
    // 문서 순서상 오리온 버튼이 '...' 트리거보다 앞선다
    expect(
      orion.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("[S7-2] 목록 끝에 '...' 항목이 보인다", () => {
    renderScreen();
    const more = screen.getByRole("button", { name: /관측이 어려운 별자리/ });
    expect(more).toHaveTextContent("…");
  });

  it("[S8-1] '...'을 펼치면 관측 어려운 별자리에 이유와 다음 관측 가능일이 표시된다", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole("button", { name: /관측이 어려운 별자리/ }));

    // 백조자리는 겨울(1/15) 서울에서 관측 어려움으로 검증됨
    const cygnus = await screen.findByText("백조자리");
    const item = cygnus.closest("li") as HTMLElement;
    expect(within(item).getByText(/태양과 같은 방향/)).toBeInTheDocument();
    expect(within(item).getByText(/다음 관측 가능일:/)).toBeInTheDocument();
  });

  it("[S8-2] 관측 어려운 별자리 항목은 선택(클릭)할 수 없다", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole("button", { name: /관측이 어려운 별자리/ }));
    await screen.findByText("백조자리");

    // 어려운 별자리는 버튼(클릭 가능)이 아니다
    expect(
      screen.queryByRole("button", { name: "백조자리" }),
    ).not.toBeInTheDocument();
  });
});
