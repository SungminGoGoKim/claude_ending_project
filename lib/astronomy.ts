import { Observer, Horizon, MoonPhase } from "astronomy-engine";
import type {
  Constellation,
  ConstellationVisibility,
  Location,
} from "@/types/constellation";

// 관측 "가능"으로 볼 최소 고도 (도). 이보다 낮으면 지평 근처라 실질 관측이 어렵다.
const MIN_ALTITUDE = 20;
// 야간 표본 시각 (KST). 24=익일 0시, 26=익일 2시. 한국 저녁~새벽은 연중 태양이 진 시각대다.
const NIGHT_SAMPLE_HOURS_KST = [20, 22, 24, 26];
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Date의 UTC 달력 날짜를 그 날(KST) 자정 epoch(ms)로 본다. TZ 무관하게 결정론적. */
function kstMidnightBase(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** 저녁 날짜 D(KST) + KST시각 h 를 UTC Date로 변환 */
function kstSampleTime(baseMs: number, hourKst: number): Date {
  return new Date(baseMs + hourKst * 60 * 60 * 1000 - KST_OFFSET_MS);
}

/** 특정 날(그 밤) 야간 표본 시각 중 별자리의 최대 고도(도) */
function maxNightAltitude(c: Constellation, location: Location, date: Date): number {
  const observer = new Observer(location.lat, location.lng, 0);
  const base = kstMidnightBase(date);
  let max = -90;
  for (const h of NIGHT_SAMPLE_HOURS_KST) {
    const alt = Horizon(kstSampleTime(base, h), observer, c.ra, c.dec).altitude;
    if (alt > max) max = alt;
  }
  return max;
}

/** date가 가리키는 날 밤에 관측 가능한가 (야간에 MIN_ALTITUDE 이상 뜨는가) */
export function isObservableOnNight(
  c: Constellation,
  location: Location,
  date: Date,
): boolean {
  return maxNightAltitude(c, location, date) >= MIN_ALTITUDE;
}

/** from부터 days일 안에 하루라도 관측 가능한 밤이 있는가 (S7-1) */
export function isObservableWithin(
  c: Constellation,
  location: Location,
  days: number,
  from: Date,
): boolean {
  const base = kstMidnightBase(from);
  for (let i = 0; i < days; i++) {
    if (isObservableOnNight(c, location, new Date(base + i * DAY_MS))) return true;
  }
  return false;
}

/** from부터 처음으로 관측 가능한 날짜 (S8-1의 "다음 관측 가능한 구체적 날짜") */
export function nextObservableDate(
  c: Constellation,
  location: Location,
  from: Date,
  maxDays = 366,
): Date | null {
  const base = kstMidnightBase(from);
  for (let i = 0; i < maxDays; i++) {
    const d = new Date(base + i * DAY_MS);
    if (isObservableOnNight(c, location, d)) return d;
  }
  return null;
}

/** 관측 어려운 별자리의 계절상 이유 텍스트 (S8-1) */
export function seasonalReason(nextDate: Date | null): string {
  if (!nextDate) {
    return "이 위치에서는 향후 1년간 밤하늘에서 충분한 높이로 뜨지 않습니다.";
  }
  return "지금은 태양과 같은 방향에 있어 밤하늘에 충분히 뜨지 않습니다.";
}

/** 분 단위 KST 시각(18*60~30*60)을 "HH:MM"로 (24시 이상은 익일로 랩) */
function fmtKstMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * 그 날 밤(KST 18시~익일 06시) 별자리의 남중(최고 고도) 시각과
 * MIN_ALTITUDE 이상으로 관측 가능한 최적 시간대를 구한다 (S1-3).
 * 야간에 충분히 뜨지 않으면 null.
 */
export function observationWindow(
  c: Constellation,
  location: { lat: number; lng: number },
  date: Date,
): { transit: string; window: string } | null {
  const observer = new Observer(location.lat, location.lng, 0);
  const base = kstMidnightBase(date);
  const STEP = 20;
  const START = 18 * 60;
  const END = 30 * 60; // 익일 06시
  const alts: { min: number; alt: number }[] = [];
  let bestIdx = 0;
  for (let m = START; m <= END; m += STEP) {
    const t = new Date(base + m * 60000 - KST_OFFSET_MS);
    const alt = Horizon(t, observer, c.ra, c.dec).altitude;
    if (alts.length === 0 || alt > alts[bestIdx].alt) bestIdx = alts.length;
    alts.push({ min: m, alt });
  }
  if (alts[bestIdx].alt < MIN_ALTITUDE) return null;

  // 남중 주변에서 alt>=MIN_ALTITUDE인 연속 구간
  let lo = bestIdx;
  while (lo > 0 && alts[lo - 1].alt >= MIN_ALTITUDE) lo--;
  let hi = bestIdx;
  while (hi < alts.length - 1 && alts[hi + 1].alt >= MIN_ALTITUDE) hi++;

  return {
    transit: fmtKstMinutes(alts[bestIdx].min),
    window: `${fmtKstMinutes(alts[lo].min)}~${fmtKstMinutes(alts[hi].min)}`,
  };
}

const SYNODIC_MONTH = 29.530588;

/** 월령 (0~29.53일). 0/29.5=신월, ~14.8=보름 */
export function moonAge(date: Date): number {
  return (MoonPhase(date) / 360) * SYNODIC_MONTH;
}

/** 달 어두움 점수 0~1 (1=신월=어두움=관측 최상, 0=보름=밝음) */
export function moonDarknessScore(date: Date): number {
  const phaseRad = (MoonPhase(date) * Math.PI) / 180;
  const illuminated = (1 - Math.cos(phaseRad)) / 2; // 0(신월)~1(보름)
  return 1 - illuminated;
}

/** KST 달력 날짜 Date를 "2026년 9월 17일"로 포맷 (UTC 게터로 해석) */
export function formatKstDate(d: Date): string {
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

/** 별자리를 관측 가능 / 어려움으로 분할 (S7-1, S8-1) */
export function partitionConstellations(
  list: Constellation[],
  location: Location,
  from: Date,
  days: number,
): { observable: Constellation[]; difficult: ConstellationVisibility[] } {
  const observable: Constellation[] = [];
  const difficult: ConstellationVisibility[] = [];
  for (const c of list) {
    if (isObservableWithin(c, location, days, from)) {
      observable.push(c);
    } else {
      const next = nextObservableDate(c, location, from);
      difficult.push({
        constellation: c,
        observable: false,
        reason: seasonalReason(next),
        nextObservableDate: next ?? undefined,
      });
    }
  }
  return { observable, difficult };
}
