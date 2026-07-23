"use client";

import { useCallback, useState } from "react";
import { RiCompass3Line, RiLoader4Line } from "@remixicon/react";
import { useLocation } from "@/hooks/use-location";
import { SelectScreen } from "@/components/constellation-finder/select-screen";
import { ResultScreen } from "@/components/constellation-finder/result-screen";
import { RegionPicker } from "@/components/constellation-finder/region-picker";
import { Button } from "@/components/ui/button";
import { recommend } from "@/services/recommendation";
import { createSyntheticProvider, type WeatherProvider } from "@/services/weather";
import { OBSERVATION_SPOTS } from "@/config/spots";
import type { Constellation, RecommendationResult } from "@/types/constellation";

const FORECAST_DAYS = 10;

// 서비스 키가 없는 dev/데모에서는 synthetic provider. 실 기상청 연동은 서버 경계에서 교체.
// ?forecast= 쿼리로 예보 상태를 바꿔 S4·S5를 브라우저에서 검증한다(테스트 전용).
function resolveProvider(mode: string | null): WeatherProvider {
  const base = createSyntheticProvider();
  switch (mode) {
    case "overcast": // S4: 전 구간 흐림
      return async (s, f, d) =>
        (await base(s, f, d)).map((x) => ({ ...x, cloudCover: 100 }));
    case "fail": // S5-3: 전체 조회 실패
      return async (s, f, d) =>
        (await base(s, f, d)).map((x) => ({ ...x, ok: false, cloudCover: 0 }));
    case "partial": // S5-1/2: 광공해 4등급 관측지만 조회 실패
      return async (s, f, d) =>
        (await base(s, f, d)).map((x) => ({ ...x, ok: s.lightPollution < 4 }));
    default:
      return base;
  }
}

export default function Page() {
  const { location, status, requestGps, setManualLocation, clearLocation } =
    useLocation();
  const [now] = useState(() => new Date());
  const [provider] = useState<WeatherProvider>(() =>
    resolveProvider(
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search).get("forecast"),
    ),
  );
  const [selected, setSelected] = useState<Constellation | null>(null);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runRecommendation = useCallback(
    async (c: Constellation) => {
      if (!location) return;
      setLoading(true);
      const r = await recommend({
        constellation: c,
        location,
        spots: OBSERVATION_SPOTS,
        provider,
        from: now,
        days: FORECAST_DAYS,
      });
      setResult(r);
      setLoading(false);
    },
    [location, now, provider],
  );

  const handleChangeLocation = useCallback(() => {
    setSelected(null);
    setResult(null);
    clearLocation();
  }, [clearLocation]);

  const handleSelect = useCallback(
    (c: Constellation) => {
      setSelected(c);
      void runRecommendation(c);
    },
    [runRecommendation],
  );

  const handleBack = useCallback(() => {
    setSelected(null);
    setResult(null);
  }, []);

  if (!location) {
    // GPS 실패 또는 "위치 변경" → 시·도 수동 선택 (S2-1)
    if (status === "denied") {
      return (
        <main className="min-h-dvh py-6">
          <RegionPicker onSelect={setManualLocation} onUseGps={requestGps} />
        </main>
      );
    }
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
        <Button variant="ghost" size="sm" onClick={clearLocation}>
          위치 권한 없이 지역 직접 선택
        </Button>
      </main>
    );
  }

  if (selected) {
    return (
      <main className="min-h-dvh py-6">
        {loading || !result ? (
          <div className="flex min-h-[50dvh] items-center justify-center gap-2 text-muted-foreground">
            <RiLoader4Line className="size-5 animate-spin" />
            추천 관측지를 계산하는 중…
          </div>
        ) : (
          <ResultScreen
            constellation={selected}
            location={location}
            result={result}
            onBack={handleBack}
            onChangeLocation={handleChangeLocation}
            onRetry={() => void runRecommendation(selected)}
          />
        )}
      </main>
    );
  }

  return (
    <main className="min-h-dvh py-6">
      <SelectScreen
        location={location}
        now={now}
        onSelect={handleSelect}
        onChangeLocation={handleChangeLocation}
      />
    </main>
  );
}
