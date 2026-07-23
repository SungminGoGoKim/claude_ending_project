# constellation-spot-finder learnings

feature 간 메모리 레이어. 각 항목은 `triggers`로 검색되며, `status: verified`는 지시문을 따라도 안전하고 `hypothesis`는 참고만 한다.

---

---
triggers: [astronomy-engine, Horizon, Observer, 고도 계산, altitude, RA Dec, 별자리 가시성, ra hours]
status: verified
scope: this-repo (astronomy-engine 2.1.19)
date: 2026-07-23
---
## astronomy-engine의 Horizon으로 고정 RA/Dec 점의 고도를 구한다

**지시문**: 별자리처럼 고정된 적경/적위 점의 고도(altitude)가 필요하면 `Horizon(date, observer, ra, dec, refraction?)`를 쓴다. **ra는 시(hour) 단위(0~24), dec는 도(°), 반환 `.altitude`는 도(°)**다. `Observer(latitude, longitude, height)` 순서. Body 열거형(Equator 등)은 태양계 천체 전용이라 별자리엔 쓰지 않는다.
**에피소드**: Task 1에서 API를 가정 없이 실측(오리온 RA 5.5/Dec 0, 서울 37.5/127). 1/15 22시KST alt=+52°(남쪽), 7/15 같은 시각 alt=-52°(지하) — 물리적으로 정확. 세차(J2000→of date) 보정은 생략해도 "밤에 뜨는가" 판정에는 무해(<1°/년).
**증거**: commit b1c4b3a, lib/astronomy.test.ts [S7-1]/[S8-1] 8개 통과.

---
triggers: [jsdom, KST, timezone, Date.UTC, 결정론적 테스트, 날짜 고정, getUTCFullYear]
status: verified
scope: this-repo (vitest jsdom)
date: 2026-07-23
---
## KST 날짜 계산은 UTC 게터로 고정해 TZ 무관 결정론을 만든다

**지시문**: 날짜·시각이 결과를 좌우하는 로직을 테스트할 때는 입력 Date를 `new Date("2026-01-15T00:00:00Z")`로 주고, 내부 계산은 `Date.UTC(getUTCFullYear(), getUTCMonth(), getUTCDate())` + KST오프셋(9h) 산술로 한다. 로컬 TZ 게터(getHours 등)를 쓰면 러너 TZ에 따라 테스트가 흔들린다. 컴포넌트도 `now: Date`를 prop으로 주입해 결정론을 확보한다.
**에피소드**: 별자리 야간 표본 시각을 KST 20/22/24/26시로 잡고 UTC epoch 산술로 변환. select-screen에 now를 주입해 1/15 기준 오리온=가능, 백조자리=어려움을 안정적으로 단언.
**증거**: commit b1c4b3a, lib/astronomy.ts kstMidnightBase/kstSampleTime, select-screen.test.tsx [S7-1].

---
triggers: [기상청, KMA, weather provider, CORS, KMA_SERVICE_KEY, data.go.kr, WeatherProvider, 서버 액션, createKmaProvider, createSyntheticProvider]
status: verified
scope: this-repo (Next 16, 클라이언트 플로우)
date: 2026-07-23
---
## 외부 날씨 API는 provider 함수로 주입하고, 클라이언트에서 직접 호출하지 않는다

**지시문**: 날씨 예보 같은 외부 API는 `WeatherProvider = (spot, from, days) => Promise<DailyForecast[]>` 함수 시그니처로 주입 경계를 만든다. recommendation은 provider에만 의존하므로 테스트는 fixture provider로 S1·S4·S5를 결정론적으로 구성한다. **실 기상청(createKmaProvider)을 "use client" 페이지에서 직접 부르면 CORS 차단 + 서비스 키 노출** 문제가 있다 — 실 연동은 서버 액션/route handler 경계에서 provider를 교체해야 한다. 키 없는 dev/E2E는 `createSyntheticProvider`(결정론적 합성)로 데모한다.
**에피소드**: Task 2에서 plan의 "프로덕션은 기상청 직접 호출" 결정이 클라이언트 플로우와 충돌. createKmaProvider(격자변환·정규화·fetch주입)는 단위 테스트로 검증하되, 실제 앱 배선은 synthetic provider를 썼다. 실 KMA 서버연동은 후속 과제로 남김.
**증거**: commit 4cb68e7, services/weather.test.ts(latLngToKmaGrid 서울→60,127, normalizeKmaForecast, fetch 주입) 7개 통과, recommendation.test.ts [S1-1]/[S1-2]/[INV-1].

---
triggers: [radix, Collapsible, jsdom, testing-library, hidden content, userEvent, CollapsibleContent, findByText]
status: verified
scope: this-repo (radix-ui Collapsible, vitest jsdom)
date: 2026-07-23
---
## radix Collapsible 내용은 펼친 뒤 findBy로 조회한다

**지시문**: radix Collapsible/Accordion 등 접힘 콘텐츠를 테스트할 때는 `userEvent.click(trigger)`로 펼친 뒤 `await screen.findByText(...)`로 조회한다. 닫힌 상태 콘텐츠 단언은 하지 말 것. 클릭 불가(선택 불가) 항목은 `queryByRole("button", {name})`가 null인지로 검증한다.
**에피소드**: select-screen의 "..." 안 어려운 별자리 목록(S8-2 선택 불가)을 이 패턴으로 검증.
**증거**: commit b1c4b3a, select-screen.test.tsx [S8-1]/[S8-2].
