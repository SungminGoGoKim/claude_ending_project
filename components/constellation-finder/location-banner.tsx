"use client";

import { RiMapPin2Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import type { Location } from "@/types/constellation";

interface LocationBannerProps {
  location: Location;
  onChangeLocation?: () => void;
}

/** 확정 위치 + "위치 변경" 배너 (select·result 화면 공용) */
export function LocationBanner({ location, onChangeLocation }: LocationBannerProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <RiMapPin2Line data-icon="inline-start" />
        <span>{location.label}</span>
      </div>
      <Button variant="ghost" size="sm" onClick={onChangeLocation}>
        위치 변경
      </Button>
    </div>
  );
}
