"use client";

import { useState, useCallback } from "react";
import type { Location } from "@/types/constellation";

export type LocationStatus = "idle" | "loading" | "granted" | "denied";

/**
 * 사용자 위치 확인 훅.
 * Task 1: GPS 성공 경로. Task 4: 권한 거부 → 수동 시·도 선택 확장.
 */
export function useLocation() {
  const [location, setLocation] = useState<Location | null>(null);
  const [status, setStatus] = useState<LocationStatus>("idle");

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("denied");
      return;
    }
    setStatus("loading");
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            kind: "gps",
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "현재 위치",
          });
          setStatus("granted");
        },
        // 권한 거부·시간 초과·오류 → 수동 선택 폴백 (S2)
        () => setStatus("denied"),
        // timeout 없으면 프롬프트 미응답 시 "확인 중"에서 무한 대기
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    } catch {
      // 일부 브라우저는 비보안 컨텍스트에서 동기 예외를 던진다
      setStatus("denied");
    }
  }, []);

  /** 수동 선택(시·도 등)으로 위치 확정 (Task 4) */
  const setManualLocation = useCallback((loc: Location) => {
    setLocation(loc);
    setStatus("granted");
  }, []);

  /** 위치 재선택 진입 (Task 4: "위치 변경") — 확정 위치를 비우고 수동 선택 모드로 */
  const clearLocation = useCallback(() => {
    setLocation(null);
    setStatus("denied");
  }, []);

  return { location, status, requestGps, setManualLocation, clearLocation };
}
