"use client";

import { useState } from "react";
import { RiCompass3Line } from "@remixicon/react";
import { useLocation } from "@/hooks/use-location";
import { SelectScreen } from "@/components/constellation-finder/select-screen";
import { Button } from "@/components/ui/button";
import type { Constellation } from "@/types/constellation";

export default function Page() {
  const { location, status, requestGps } = useLocation();
  const [, setSelected] = useState<Constellation | null>(null);
  // 기준 시각은 최초 렌더에 한 번 고정한다 (재분할 방지)
  const [now] = useState(() => new Date());

  if (!location) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
        <RiCompass3Line className="size-12 text-primary" />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">별자리 관측지 파인더</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            위치를 확인해 향후 10일 내 관측 가능한 별자리와 가장 좋은 관측지를 찾아보세요.
          </p>
        </div>
        <Button onClick={requestGps} disabled={status === "loading"}>
          {status === "loading" ? "위치 확인 중…" : "내 위치 확인"}
        </Button>
        {status === "denied" && (
          <p className="text-sm text-muted-foreground">
            위치 확인에 실패했습니다. (시·도 수동 선택은 곧 지원됩니다)
          </p>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-dvh py-6">
      <SelectScreen location={location} now={now} onSelect={setSelected} />
    </main>
  );
}
