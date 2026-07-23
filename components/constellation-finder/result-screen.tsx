"use client";

import {
  RiArrowLeftLine,
  RiTimeLine,
  RiEyeLine,
  RiRoadMapLine,
  RiCompassLine,
  RiCloudyLine,
  RiSignalWifiErrorLine,
  RiRefreshLine,
  RiTempColdLine,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checklist } from "@/components/constellation-finder/checklist";
import { LocationBanner } from "@/components/constellation-finder/location-banner";
import { observationWindow } from "@/lib/astronomy";
import { difficultyLabel, mapLink } from "@/lib/scoring";
import type {
  Constellation,
  Location,
  RecommendationResult,
  ScoredSpot,
} from "@/types/constellation";

interface ResultScreenProps {
  constellation: Constellation;
  location: Location;
  result: RecommendationResult;
  onBack?: () => void;
  onChangeLocation?: () => void;
  onRetry?: () => void;
}

/** "YYYY-MM-DD" → "M월 D일" */
function shortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

/** % 의미 설명을 담은 축 chip (S1-1 지표 해설) */
function AxisChip({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" tabIndex={0} className="cursor-help">
          {label} {value}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{help}</TooltipContent>
    </Tooltip>
  );
}

function SpotCard({
  scored,
  rank,
  constellation,
}: {
  scored: ScoredSpot;
  rank: number;
  constellation: Constellation;
}) {
  const { spot } = scored;
  const date = new Date(`${scored.recommendedDate}T00:00:00Z`);
  const window = observationWindow(constellation, spot, date);
  const difficulty = difficultyLabel(constellation.brightestMagnitude);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Badge variant="secondary">{rank}위</Badge>
            {spot.name}
          </CardTitle>
          <Badge>{scored.grade}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          추천 날짜: {shortDate(scored.recommendedDate)}
        </p>

        {window && (
          <p className="flex items-center gap-2 text-sm">
            <RiTimeLine className="size-4 text-muted-foreground" />
            최적 시간대 {window.window}
            <span className="text-muted-foreground">(남중 {window.transit})</span>
          </p>
        )}

        {scored.lowTempC !== undefined && (
          <p className="flex items-center gap-2 text-sm">
            <RiTempColdLine className="size-4 text-muted-foreground" />
            관측 시간대 최저 기온 {Math.round(scored.lowTempC)}°C
          </p>
        )}

        <p className="flex items-center gap-2 text-sm">
          <RiEyeLine className="size-4 text-muted-foreground" />
          {difficulty}
        </p>

        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <RiCompassLine className="size-4 shrink-0 translate-y-0.5" />
          {constellation.skyHint}
        </p>

        <ul className="flex flex-wrap gap-2">
          <li>
            <AxisChip
              label="거리"
              value={`${Math.round(scored.distanceKm)}km`}
              help="확정한 내 위치에서 관측지까지의 거리입니다. 가까울수록 점수가 높습니다."
            />
          </li>
          <li>
            <AxisChip
              label="날씨"
              value={`${Math.round(scored.axes.weather * 100)}%`}
              help="맑음 정도입니다. 100%에 가까울수록 구름이 적어 하늘이 트여 있습니다."
            />
          </li>
          <li>
            <AxisChip
              label="광공해"
              value={`${Math.round(scored.axes.lightPollution * 100)}%`}
              help="하늘의 어두운 정도입니다. 100%에 가까울수록 인공 불빛이 적어 별이 잘 보입니다."
            />
          </li>
          <li>
            <AxisChip
              label="달"
              value={`${Math.round(scored.axes.moon * 100)}%`}
              help="달빛 방해가 적은 정도입니다. 100%에 가까울수록 신월에 가까워 달이 어둡습니다."
            />
          </li>
        </ul>

        <Button asChild variant="outline" size="sm" className="self-start">
          <a
            href={mapLink(spot.name, spot.lat, spot.lng)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <RiRoadMapLine data-icon="inline-start" />
            길찾기
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

export function ResultScreen({
  constellation,
  location,
  result,
  onBack,
  onChangeLocation,
  onRetry,
}: ResultScreenProps) {
  return (
    <TooltipProvider>
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <LocationBanner location={location} onChangeLocation={onChangeLocation} />

      <div className="flex items-center gap-2">
        {onBack && (
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="뒤로">
            <RiArrowLeftLine />
          </Button>
        )}
        <h2 className="text-lg font-semibold">
          {constellation.nameKo} 관측지 추천
        </h2>
      </div>

      {result.kind === "ranked" && (
        <>
          <ul className="flex flex-col gap-4">
            {result.ranked.map((scored, i) => (
              <li key={scored.spot.id}>
                <SpotCard scored={scored} rank={i + 1} constellation={constellation} />
              </li>
            ))}
          </ul>
          <Checklist />
        </>
      )}

      {result.kind === "poor" && (
        <>
          <Alert variant="destructive">
            <RiCloudyLine />
            <AlertTitle>관측 조건이 좋지 않음</AlertTitle>
            <AlertDescription>{result.reason}</AlertDescription>
          </Alert>
          <p className="text-sm text-muted-foreground">
            그래도 향후 10일 중 상대적으로 가장 나은 날짜입니다.
          </p>
          <SpotCard scored={result.bestEffort} rank={1} constellation={constellation} />
          <Checklist />
        </>
      )}

      {result.kind === "serviceError" && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiSignalWifiErrorLine />
            </EmptyMedia>
            <EmptyTitle>날씨 정보를 불러오지 못했습니다</EmptyTitle>
            <EmptyDescription>
              모든 관측지의 예보 데이터를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={onRetry} disabled={!onRetry}>
              <RiRefreshLine data-icon="inline-start" />
              다시 시도
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
    </TooltipProvider>
  );
}
