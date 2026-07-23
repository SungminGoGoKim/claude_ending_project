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
