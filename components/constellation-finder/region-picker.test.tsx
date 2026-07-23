import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RegionPicker } from "@/components/constellation-finder/region-picker";
import { REGIONS } from "@/config/regions";

describe("RegionPicker", () => {
  it("[S2-1] 위치 실패 시 시·도 목록(17개)이 버튼으로 렌더된다", () => {
    render(<RegionPicker onSelect={vi.fn()} />);
    for (const r of REGIONS) {
      expect(screen.getByRole("button", { name: r.name })).toBeInTheDocument();
    }
  });

  it("[S2-2] 지역 선택 시 그 지역 좌표의 확정 위치(kind:region)를 전달한다", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<RegionPicker onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "부산광역시" }));
    const busan = REGIONS.find((r) => r.id === "busan")!;
    expect(onSelect).toHaveBeenCalledWith({
      kind: "region",
      lat: busan.lat,
      lng: busan.lng,
      label: "부산광역시",
    });
  });
});
