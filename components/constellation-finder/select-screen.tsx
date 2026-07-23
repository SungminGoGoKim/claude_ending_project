"use client";

import { useMemo } from "react";
import { RiMapPin2Line, RiMore2Fill } from "@remixicon/react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CONSTELLATIONS } from "@/config/constellations";
import { formatKstDate, partitionConstellations } from "@/lib/astronomy";
import type { Constellation, Location } from "@/types/constellation";

const FORECAST_DAYS = 10;

interface SelectScreenProps {
  location: Location;
  /** 결정론적 기준 시각 (테스트 주입) */
  now: Date;
  onSelect: (constellation: Constellation) => void;
  onChangeLocation?: () => void;
}

export function SelectScreen({
  location,
  now,
  onSelect,
  onChangeLocation,
}: SelectScreenProps) {
  const { observable, difficult } = useMemo(
    () => partitionConstellations(CONSTELLATIONS, location, now, FORECAST_DAYS),
    [location, now],
  );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <RiMapPin2Line data-icon="inline-start" />
          <span>{location.label}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onChangeLocation}>
          위치 변경
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">향후 10일 내 관측 가능한 별자리</h2>
        <p className="text-sm text-muted-foreground">
          관측할 별자리를 선택하면 가장 좋은 관측지와 날짜를 추천합니다.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {observable.map((c) => (
          <li key={c.id}>
            <Button
              variant="outline"
              className="h-auto w-full flex-col items-start gap-1 py-3 text-left"
              onClick={() => onSelect(c)}
            >
              <span className="font-medium">{c.nameKo}</span>
            </Button>
          </li>
        ))}
      </ul>

      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-center gap-2">
            <RiMore2Fill data-icon="inline-start" />
            <span aria-hidden>…</span>
            <span>지금은 관측이 어려운 별자리 ({difficult.length})</span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="mt-2">
            <CardContent className="flex flex-col gap-3 py-4">
              {difficult.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  향후 10일 내 모든 별자리를 관측할 수 있습니다.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {difficult.map((v) => (
                    <li
                      key={v.constellation.id}
                      aria-disabled="true"
                      className="flex flex-col gap-0.5 border-b pb-3 last:border-b-0 last:pb-0"
                    >
                      <span className="font-medium text-muted-foreground">
                        {v.constellation.nameKo}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {v.reason}
                      </span>
                      {v.nextObservableDate && (
                        <span className="text-sm text-muted-foreground">
                          다음 관측 가능일: {formatKstDate(v.nextObservableDate)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
