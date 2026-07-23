"use client";

import { RiMapPin2Line, RiCrosshair2Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { REGIONS } from "@/config/regions";
import type { Location } from "@/types/constellation";

interface RegionPickerProps {
  onSelect: (location: Location) => void;
  onUseGps?: () => void;
}

/** GPS 실패 시 시·도 수동 선택 (S2-1) */
export function RegionPicker({ onSelect, onUseGps }: RegionPickerProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <div className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <RiMapPin2Line className="text-primary" />
          지역 선택
        </h1>
        <p className="text-sm text-muted-foreground">
          위치를 확인하지 못했습니다. 시·도를 선택하면 그 지역 기준으로 관측지를 추천합니다.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {REGIONS.map((r) => (
          <li key={r.id}>
            <Button
              variant="outline"
              className="w-full"
              onClick={() =>
                onSelect({ kind: "region", lat: r.lat, lng: r.lng, label: r.name })
              }
            >
              {r.name}
            </Button>
          </li>
        ))}
      </ul>

      {onUseGps && (
        <Button variant="ghost" className="self-center gap-2" onClick={onUseGps}>
          <RiCrosshair2Line />
          GPS로 다시 시도
        </Button>
      )}
    </div>
  );
}
