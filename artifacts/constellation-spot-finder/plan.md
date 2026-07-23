# constellation-spot-finder 구현 계획

> 판정 기준의 원본은 `spec.md`다. 이 문서는 ID(`S1-1`, `INV-1` 등)로만 참조한다.

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| 날씨 예보 조달 | 실제 기상청 API 연동 + `services/weather.ts` provider 경계 | 사용자 결정. 프로덕션은 기상청을 직접 호출하되, provider를 주입/모킹 가능한 경계로 두어 Vitest에서 S4·S5의 "나쁜 예보/조회 실패" 상태를 fixture로 구성한다 (spec E2E 6·7단계) |
| 10일 예보 커버리지 | 단기예보(~3일) + 중기예보(~10일) 조합을 provider 내부에서 정규화 | 기상청 단기예보만으로는 향후 10일을 못 채운다. 두 API를 하나의 일자별 예보 배열로 합쳐 노출한다 (위험 항목 참고) |
| 천문 계산 | `astronomy-engine`(2.1.19) 라이브러리 | 남중 시각·출몰 시각·월령을 위경도+날짜로 계산. 한국은 위도 폭이 좁아 관측지별 별자리 가시성 차는 무시하고, 별자리별 대표 적경/적위(RA/Dec)로 계산한다 |
| 별자리 계절 가시성 | 대표 RA/Dec + 관측지 위경도로 야간 시간대 고도 계산 (config는 정적, 계산은 `lib/astronomy`) | S8-1의 "다음 관측 가능한 구체적 날짜"가 전방 탐색을 요구한다. 정적 계절 창을 손으로 적는 대신 ephemeris를 재사용해 향후 N일간 야간에 사용 가능한 고도로 뜨는지 계산하고, 안 뜨면 하루씩 전방 탐색해 다음 가능일을 찾는다 |
| 하늘 찾기 안내(S1-6) | 별자리별 **정적** config 속성(방위+랜드마크 텍스트) | wireframe이 세 카드에 동일 문자열을 반복하고, 방위/고도는 국내 관측지 간 사실상 일정하다. 관측지별 지평좌표 계산 불필요 → 천문 계산 범위를 남중·월령으로 한정 |
| 광공해 등급 | 관측지 config의 **정적** 속성(`config/spots.ts`) | spec 의존성 항목대로 고정 정보. 모든 후보에 등급을 부여하므로 spec의 미결정(등급 미확보 시 대체)이 해소된다 |
| 확정 위치(INV-1) | 단일 `Location` 값(GPS 확인 또는 수동 시·도)을 거리·순위·목록 계산이 모두 읽음 | 위치 원본을 하나로 유지 |
| 남중 시각·월령 | 카드별 **계산** 값 | 관측지·날짜별로 달라지므로 정적화 불가 |

## 인프라 리소스

| 리소스 | 유형 | 선언 위치 | 생성 Task |
|---|---|---|---|
| 기상청 공공데이터포털 서비스 키 | Env var | `.env.local` (`KMA_SERVICE_KEY`), `.env.example`에 키 이름만 | Task 2 |
| `astronomy-engine` | 런타임 의존성 | `package.json` (`bun add astronomy-engine`) | Task 1 |

## 데이터 모델

### Location
- kind: `"gps" | "region"`
- lat, lng (required)
- label (예: "서울특별시")

### Constellation (`config/constellations.ts`)
- id, nameKo (required)
- ra, dec (대표 적경/적위 — 가시성·남중 계산)
- brightestMagnitude (맨눈 난이도 판정, S1-4)
- skyHint (하늘 찾기 텍스트, S1-6)

### ObservationSpot (`config/spots.ts`)
- id, name (required)
- lat, lng
- lightPollution (등급 — 정적)

### Region (`config/regions.ts`)
- id, name, lat, lng (대표 좌표)

### DailyForecast (`services/weather.ts`가 정규화해 반환)
- date, cloudCover / 상태, ok(조회 성공 여부)

### ScoredSpot (`services/recommendation.ts`)
- spot → ObservationSpot
- score, grade("좋음"/"최선은 아님" 등)
- recommendedDate, transitTime, optimalWindow, difficulty, distanceKm, moonAge
- axes: { weather, lightPollution, distance, moon }

### RecommendationResult (판별 결과)
- kind: `"ranked" | "poor" | "serviceError"`
- ranked: ScoredSpot[] (최대 3)
- poor: { reason, bestEffort: ScoredSpot }

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| shadcn | 1, 2, 3, 4, 5, 6 | UI 컴포넌트. `components/ui/*` 직접 수정 금지, variant/semantic token 우선. Collapsible·Alert·Empty는 `@shadcn`에서 설치(미설치) |
| next-best-practices | 1, 2, 4 | App Router, `"use client"` 경계, 데이터 패턴 |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `types/constellation.ts` | New | 1 |
| `config/constellations.ts` | New | 1 |
| `config/spots.ts` | New | 2 |
| `config/regions.ts` | New | 4 |
| `config/checklist.ts` | New | 3 |
| `lib/astronomy.ts` | New(1) → Modify(2,3) | 1, 2, 3 |
| `lib/scoring.ts` | New | 2 |
| `services/weather.ts` | New(2) → Modify(6) | 2, 6 |
| `services/recommendation.ts` | New(2) → Modify(5,6) | 2, 5, 6 |
| `hooks/use-location.ts` | New(1) → Modify(4) | 1, 4 |
| `components/constellation-finder/select-screen.tsx` | New | 1 |
| `components/constellation-finder/result-screen.tsx` | New(2) → Modify(3,5,6) | 2, 3, 5, 6 |
| `components/constellation-finder/region-picker.tsx` | New | 4 |
| `components/constellation-finder/checklist.tsx` | New | 3 |
| `components/ui/collapsible.tsx`, `alert.tsx`, `empty.tsx` | New (shadcn add) | 1, 5, 6 |
| `app/page.tsx` | Modify (예제 제거 → 플로우 배선) | 1, 2, 4, 5, 6 |
| `app/layout.tsx` | Modify (metadata "Kanban Todo" → 서비스명) | 1 |

## Tasks

각 Task는 TDD로 진행한다: 담당 판정 기준의 테스트를 colocated `*.test.tsx`에 먼저 쓰고, 통과시킨다. 테스트 이름에 담당 ID를 `[S7-1]` 형식으로 인용한다.

### Task 1: 별자리 선택 화면 — 관측 가능 우선 노출 + "..." 어려운 목록 ✅ 완료 (b1c4b3a)

- **담당 판정 기준**: S6, S7-1, S7-2, S8-1, S8-2
- **크기**: M (types, config/constellations, lib/astronomy(신규), hooks/use-location, components/select-screen, app/page + layout metadata)
- **의존성**: None (플로우의 시작. 위치는 GPS 확인 경로만, 거부→수동은 Task 4)
- **참조**:
  - shadcn (Collapsible — "..." 펼침; 미설치, `bunx --bun shadcn@latest add collapsible`. 설치 후 파일 검토)
  - `astronomy-engine` 2.1.19 (`Observer`, `Equator`, `Horizon`로 고도 계산; API를 이 Task에서 실측 검증)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-select`)
- **구현 대상**:
  - `types/constellation.ts` — Location, Constellation 등
  - `config/constellations.ts` — 약 20~30개(메인+"..."). 각 id/nameKo/ra/dec/brightestMagnitude/skyHint. 합쳐 IAU 88개 전체가 아님(S6)
  - `lib/astronomy.ts` — `isObservableWithin(constellation, location, days)`, `nextObservableDate(constellation, location)`
  - `hooks/use-location.ts` — GPS 확인 → Location(성공 경로)
  - `components/constellation-finder/select-screen.tsx` — 관측 가능 별자리 먼저 나열, 끝에 Collapsible "..." (어려운 별자리 + 계절 이유 + 다음 가능일, 클릭 불가). 위치 배너에 "위치 변경" 버튼 렌더(내비게이션 배선은 Task 4). wireframe의 별자리 버튼 hover 확대 오버레이(image placeholder)는 spec 제외 항목(스카이맵 이미지 렌더링)과 일관되게 **구현하지 않는다**
  - `app/page.tsx`(예제 제거·배선), `app/layout.tsx`(metadata)
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S7-1]` 관측 가능 별자리가 선택 가능 목록으로 먼저 렌더 / `[S7-2]` 목록 끝 "..." 존재
  - `[S8-1]` "..." 펼치면 어려운 별자리에 계절 이유+다음 가능일 텍스트 / `[S8-2]` 해당 항목이 button/클릭 핸들러 없음(비활성)
  - `[S6]` 메인+"..." 합계가 20~30 범위, 88 미만
  - 가시성/다음가능일 계산은 고정 위경도·고정 날짜 입력으로 단언(결정론적)

---

### Checkpoint: Task 1 이후 ✅
- [x] 모든 테스트 통과: `bun run test` (15 pass)
- [x] 빌드 성공: `bun run build`
- [x] 커버리지: Task 1 담당 ID(S6·S7·S8) 테스트 인용 확인 (전체 커버리지는 최종 체크포인트)
- [x] 위치 확인 → 선택 화면에서 관측 가능 목록·"..." 목록이 end-to-end로 렌더 (Browser MCP)

---

### Task 2: 관측 가능 별자리 선택 → 종합 점수 관측지 순위 + 추천 날짜 ✅ 완료 (4cb68e7)

- **담당 판정 기준**: S1-1, S1-2, INV-1
- **크기**: M (신규 5파일: config/spots, services/weather, services/recommendation, lib/scoring, result-screen + lib/astronomy·app 수정). 이 feature에서 가장 무거운 Task.
  > **결정**: plan-reviewer가 2a(spots+weather 정규화)/2b(scoring+UI) 분할을 권했으나, 2a는 화면 없는 horizontal 레이어 Task가 되어 vertical slice 규약과 충돌한다. 사용자 판단으로 **통째 유지**. 위험 완화: TDD 사이클을 `services/weather.ts`의 fetch 주입/모킹 경계부터 착수해 기상청 연동 위험을 슬라이스 앞에서 검증한다.
- **의존성**: Task 1 (선택 화면에서 별자리 클릭 → 결과 진입)
- **참조**:
  - 기상청 단기예보·중기예보 API (공공데이터포털; `KMA_SERVICE_KEY` env var). provider는 fetch를 주입/모킹 가능하게 설계 — 테스트는 실 API 미호출
  - `astronomy-engine` (`MoonPhase`/`Illumination`로 월령)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-result`)
- **구현 대상**:
  - `config/spots.ts` — 국내 관측지 15~20곳(name/lat/lng/lightPollution)
  - `services/weather.ts` — 기상청 호출→일자별 DailyForecast 정규화(성공 경로). fetch 주입 가능 경계
  - `lib/scoring.ts` — haversine 거리 + 종합 점수(날씨·광공해·거리·월령) + grade
  - `lib/astronomy.ts`(수정) — `moonAge(date)`
  - `services/recommendation.ts` — constellation+location → 관측지별 예보·점수→상위 3 순위, 관측지별 최적 날짜 선정(INV-1: 확정 위치 기준 거리)
  - `components/constellation-finder/result-screen.tsx` — 순위(1~3위)·이름·종합점수·축 chip(거리/날씨/광공해/월령)·추천 날짜 카드. 위치 배너 "위치 변경" 버튼 렌더(배선은 Task 4)
  - `app/page.tsx`(수정) — select→result 배선, 확정 위치 전달
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S1-1]` 주입한 fixture 예보로 상위 ≤3 관측지가 종합점수 내림차순·이름과 함께 렌더
  - `[S1-2]` 각 카드에 그 관측지 기준 추천 날짜 표시
  - `[INV-1]` 서로 다른 확정 위치를 주입하면 거리·순위 결과가 그 위치 기준으로 바뀜을 단언

---

### Task 3: 관측지 카드 정보 보강 — 시간대·난이도·지도·하늘 찾기·준비물 ✅ 완료 (dec1ae0)

- **담당 판정 기준**: S1-3, S1-4, S1-5, S1-6, S1-7
- **크기**: M (lib/astronomy·config/constellations·result-screen 수정 + config/checklist·checklist 신규)
- **의존성**: Task 2 (결과 카드 확장)
- **참조**:
  - `astronomy-engine` (`SearchHourAngle`/남중 시각 → 최적 시간대 범위)
  - 지도앱 딥링크 형식(카카오맵/네이버지도 좌표 기반 URL)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-result` 카드 하단부·준비물)
- **구현 대상**:
  - `lib/astronomy.ts`(수정) — `transitTime`, `optimalWindow`(남중 전후 범위)
  - `config/checklist.ts` — 준비물 정적 목록
  - `components/constellation-finder/result-screen.tsx`(수정) — 카드에 최적 시간대/남중, 난이도(brightestMagnitude 기반 "맨눈으로 잘 보임"/"쌍안경 권장"), 지도 링크, skyHint 텍스트 추가
  - `components/constellation-finder/checklist.tsx` — 준비물 체크리스트(Checkbox)
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S1-3]` 카드에 최적 시간대(뜨는~지는 중 남중 전후) 표시 / `[S1-4]` 난이도 라벨 표시 / `[S1-5]` 지도앱 링크(href) 존재 / `[S1-6]` skyHint 텍스트 표시 / `[S1-7]` 준비물 체크리스트 렌더

---

### Checkpoint: Tasks 2~3 이후 (happy path 완성) ✅
- [x] 모든 테스트 통과: `bun run test` (45 pass)
- [x] 빌드 성공: `bun run build`
- [x] 커버리지: S1 전체·INV-1·S6·S7·S8 테스트 인용 (S2·S4·S5는 Task 4~6)
- [x] 선택 → 추천 결과(순위·날짜·시간대·난이도·지도·하늘찾기·준비물)가 end-to-end로 동작 (Browser MCP)

---

### Task 4: 위치 권한 거부 → 시·도 수동 선택 ✅ 완료 (9cff222)

- **담당 판정 기준**: S2-1, S2-2
- **크기**: M (config/regions·region-picker 신규 + use-location·app 수정)
- **의존성**: Task 2 (S2-2가 결과 화면을 재사용). Task 1 (use-location 확장)
- **참조**:
  - shadcn (지역 목록 — 17개라 ToggleGroup 부적합; Button 그리드 또는 Combobox)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-region-picker`)
- **구현 대상**:
  - `config/regions.ts` — 17개 시·도 + 대표 위경도
  - `hooks/use-location.ts`(수정) — 권한 거부/실패 → 수동 선택 모드, 선택 시 Location(kind:"region")
  - `components/constellation-finder/region-picker.tsx` — 시·도 목록
  - `app/page.tsx`(수정) — 거부 시 region-picker 노출, 선택 후 결과 배선. **성공 경로의 "위치 변경" 버튼(select·result 화면, wireframe L88·L179·L279)도 region-picker로 재진입하도록 배선** — 이 버튼은 Task 1·2가 렌더만 하고 여기서 활성화
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S2-1]` 위치 실패 상태에서 시·도 목록 렌더
  - `[S2-2]` 지역 선택 후 그 지역 확정 위치 기준으로 S1 형태 결과 렌더(거리 계산이 선택 지역 기준)
  - "위치 변경" 버튼 클릭 → region-picker 재진입, 재선택 후 새 위치 기준 결과(INV-1 재확인)

---

### Task 5: 계절상 가능하나 예보 기간 내내 조건 불량 ✅ 완료 (0dab44a)

- **담당 판정 기준**: S4-1, S4-2
- **크기**: S~M (recommendation·result-screen·app 수정)
- **의존성**: Task 2 (recommendation·결과 화면 분기 추가)
- **참조**:
  - shadcn (Alert — 조건 불량 콜아웃; 미설치면 `@shadcn`에서 설치)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-poor-conditions`)
- **구현 대상**:
  - `services/recommendation.ts`(수정) — 모든 후보 날씨/월령이 임계 미만이면 `kind:"poor"`, 상대적 최선 날짜+등급 산출
  - `components/constellation-finder/result-screen.tsx`(수정, 또는 poor 분기 렌더) — 이유 + "최선은 아님" 등급 표시
  - `app/page.tsx`(수정)
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S4-1]` 전 구간 나쁜 예보 fixture 주입 → "조건이 좋지 않음" + 이유 표시
  - `[S4-2]` 10일 내 상대적 최선 날짜가 "최선은 아님" 등급과 함께 제시

---

### Task 6: 관측지 날씨 조회 실패 처리 (부분/전체) ✅ 완료 (1509eed, c81ff0b)

- **담당 판정 기준**: S5-1, S5-2, S5-3
- **크기**: M (weather·recommendation·result-screen·app 수정 + service-error 렌더)
- **의존성**: Task 2 (weather provider·recommendation·결과 화면)
- **참조**:
  - shadcn (Empty — 서비스 장애 안내; 미설치면 `@shadcn`에서 설치)
  - `artifacts/constellation-spot-finder/wireframe.html` (`#screen-result-partial`, `#screen-service-error`)
- **구현 대상**:
  - `services/weather.ts`(수정) — 관측지별 조회 실패를 개별 신호로 표현(예외로 전체를 죽이지 않음)
  - `services/recommendation.ts`(수정) — 실패 관측지 제외 후 순위, 전부 실패면 `kind:"serviceError"`
  - `components/constellation-finder/result-screen.tsx`(수정) — serviceError 시 Empty 안내 + "다시 시도" 버튼(recommendation 질의를 재실행하는 동작; 표시만 아님, wireframe L402)
  - `app/page.tsx`(수정)
  - 각 `*.test.tsx`
- **검증**: Vitest + `bun run typecheck`
  - `[S5-1]` 특정 관측지 실패 fixture → 그 관측지가 목록에서 빠짐 / `[S5-2]` 나머지로 순위 정상 / `[S5-3]` 전부 실패 → 서비스 장애 안내 렌더

---

### 최종 Checkpoint: Tasks 4~6 이후 ✅
- [x] 모든 테스트 통과: `bun run test` (58 pass, 10 files)
- [x] 빌드 성공: `bun run build`
- [x] 커버리지: `scripts/spec-coverage.sh constellation-spot-finder --tests` → "커버리지 OK"
- [x] spec.md의 **End-to-end 검증** 8단계 실행 (Browser MCP; ?forecast=overcast/fail 로 S4·S5 fixture 구성). 8단계 전부 통과, spec 체크박스 전부 켜짐

## 위험 항목

- **기상청 10일 커버리지**: 단기예보만으로 부족 → 중기예보 병합 필요. 중기예보는 육상/기온 API가 분리되어 있고 격자·지역 코드 매핑이 단기예보와 다르다. Task 2에서 실제 응답 형태를 먼저 확인하고 정규화 경계를 확정한다.
- **astronomy-engine API 실측**: `Equator`/`Horizon`/`SearchHourAngle`/`MoonPhase` 시그니처를 2.1.19에서 Task 1·2 시작 시 실제로 호출해 확인(가정 금지).
- **관측지 광공해 등급 소싱**: 정적 config로 확정하나, 실제 등급 값의 출처(VIIRS/공개 데이터)를 Task 2에서 확보. 근사치라도 모든 후보에 부여해 스코어링 축을 비우지 않는다.
- **테스트에서 실 API 격리**: provider가 fetch 주입/모킹 경계를 제공하지 않으면 S4·S5 결정론적 테스트가 불가능. Task 2에서 이 경계를 최우선으로 설계.

## 미결정 항목

- 종합 점수의 축별 가중치(날씨:광공해:거리:월령)와 난이도·등급 임계값 — spec의 "제안 기본값"에 해당. Task 2·3·5 구현 시 초안값으로 확정하고 테스트는 임계 경계를 고정 입력으로 검증.
- 지도앱 딥링크 대상(카카오맵 vs 네이버지도) — Task 3에서 좌표 기반 URL 형식 하나로 확정.
