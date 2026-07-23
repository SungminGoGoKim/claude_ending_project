"use client";

import { RiMapPin2Line, RiArrowLeftLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
}

/** "YYYY-MM-DD" → "M월 D일" */
function shortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

function SpotCard({ scored, rank }: { scored: ScoredSpot; rank: number }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Badge variant="secondary">{rank}위</Badge>
            {scored.spot.name}
          </CardTitle>
          <Badge>{scored.grade}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          추천 날짜: {shortDate(scored.recommendedDate)}
        </p>
        <ul className="flex flex-wrap gap-2">
          <li>
            <Badge variant="outline">거리 {Math.round(scored.distanceKm)}km</Badge>
          </li>
          <li>
            <Badge variant="outline">날씨 {Math.round(scored.axes.weather * 100)}%</Badge>
          </li>
          <li>
            <Badge variant="outline">
              광공해 {Math.round(scored.axes.lightPollution * 100)}%
            </Badge>
          </li>
          <li>
            <Badge variant="outline">달 {Math.round(scored.axes.moon * 100)}%</Badge>
          </li>
        </ul>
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
}: ResultScreenProps) {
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
        <ul className="flex flex-col gap-4">
          {result.ranked.map((scored, i) => (
            <li key={scored.spot.id}>
              <SpotCard scored={scored} rank={i + 1} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
