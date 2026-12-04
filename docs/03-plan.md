# 03. 구현 계획

> 작성자: kimseonok · 작성일: 2026-12-04
> 기준 문서: `01-requirements.md`, `02-flow-design.md` (시안 A), 참고 목업 `mockups/index.html`

## 1. 기술 구조

| 항목 | 선택 |
|---|---|
| 빌드 | Vite |
| UI | React 18 + TypeScript |
| 스타일 | 일반 CSS + CSS 변수(02 문서 색상 토큰) |
| 상태 | React state + 커스텀 훅 (`useBookings`) — 외부 상태 라이브러리 없음 |
| 저장 | Supabase `public.bookings` + Realtime (예약자 이름만 localStorage `room-booking:booker`) |
| 테스트 | Vitest (도메인 로직: 슬롯·겹침·빈 방 계산) |

### 폴더 구조
```
src/
  components/   Sidebar, DateNav, BookingGrid, 모달, Toast
  domain/       회의실 목록, 슬롯·겹침·빈 방 계산 (순수 함수 + 테스트)
  hooks/        useBookings(Supabase 조회·실시간), useNow, useBookerName
  lib/          Supabase 클라이언트
supabase/       schema.sql (테이블·겹침 제약·RLS·Realtime)
  styles/       토큰·전역 CSS
```

## 2. 마일스톤 개요

| # | 목표 | 끝나면 보이는 것 | 예상 |
|---|---|---|---|
| M1 | 셋업 + 화면 뼈대 | 사이드바·날짜바·회의실×시간 그리드가 React로 렌더링 | 30분 |
| M2 | 예약 생성·저장 | 빈 칸 클릭 → 모달 → 저장 → 새로고침 후에도 유지, 겹침 차단 | 30분 |
| M3 | 드래그 범위 선택 | 같은 방 열에서 드래그로 1시간 이상 예약 (모바일: 탭 2번) | 25분 |
| M4 | 상세·취소·날짜 이동 | 블록 클릭 → 상세/취소, ◀▶오늘 이동, 지난 칸 비활성 | 20분 |
| M4.5 | Supabase 전환 (추가) | 여러 기기에서 같은 예약이 보이고 실시간 반영, 동시 예약 시 DB가 겹침 거부 | 30분 |
| M5 | 지금 빈 방 + 즉시 예약 | 사이드바에 빈 방·"~까지"·[30분][1시간] 동작, 1분마다 갱신 | 25분 |
| M6 | 반응형·토스트·접근성 | 900px 미만 레이아웃, 토스트, 키보드·aria | 20분 |
| M7 | 최종 QA | 체크리스트 통과, README | 20분 |

**합계**: 약 2.5~3시간

## 3. 마일스톤 상세

### M1 — 셋업 + 화면 뼈대
- 할 일: Vite+React+TS 구성, Vitest 설정, 색상 토큰 CSS, 회의실 고정 목록, 슬롯 생성 함수, App 레이아웃(Sidebar/DateNav/BookingGrid), 샘플 없이 빈 그리드
- 완료 조건: `npm run dev`에서 4개 방 × 20칸 그리드, 시안 A 레이아웃과 일치
- 검증: 자동 `npm test`(슬롯 생성), `npm run build` / 수동 브라우저 확인

### M2 — 예약 생성·저장
- 할 일: Booking 타입, `isOverlapping`, `useBookings`(localStorage), BookingModal(제목·이름, Enter/Esc), 예약 블록 rowspan 렌더링, 이름 기억
- 완료 조건: 저장 후 새로고침해도 유지, 빈 제목 저장 불가, 겹치는 예약 거부 (P2, P4)
- 검증: 자동 겹침 테스트 / 수동 S1 3~4단계

### M3 — 드래그 범위 선택
- 할 일: mousedown→mouseenter→mouseup 선택, 예약·지난 칸에서 멈춤, 터치/좁은 화면은 탭 2번
- 완료 조건: 겹치는 범위는 선택조차 되지 않음 (P4)
- 검증: 자동 범위 클램프 테스트 / 수동 S1 전체

### M4 — 상세·취소·날짜 이동
- 할 일: DetailModal + confirm 취소, DateNav 이동, 과거 날짜·지난 슬롯 `past` 처리, 현재 시각 선
- 검증: 자동 past 판정 테스트 / 수동 취소 후 새로고침

### M4.5 — Supabase 전환 (사용자 요청으로 추가)
- 할 일: `supabase/schema.sql`(exclusion 제약으로 겹침 차단, RLS: select/insert/delete 허용), `.env.example`, Supabase 클라이언트, `useBookings(dateKey)` 비동기·Realtime 구독, 저장·취소 실패 메시지, 환경 변수 없을 때 안내 화면
- 완료 조건: 두 브라우저 창에서 한쪽 예약이 다른 쪽에 새로고침 없이 나타남, 같은 칸 동시 예약 시 한쪽만 성공
- 검증: 자동 행 매핑 테스트 / 수동 두 창 동시 확인

### M5 — 지금 빈 방 + 즉시 예약 (차별점)
- 할 일: `getFreeRoomsNow(now)`(빈 방·until·남은 분), `useNow`(1분 tick), [30분][1시간] 즉시 예약(현재 슬롯 내림), 남은 시간 부족 시 버튼 비활성, 운영 시간 밖 안내
- 완료 조건: **앱을 열면 첫 화면에 빈 방이 보이고, 2탭 이내로 예약 완료** (P1, P3)
- 검증: 자동 빈 방 계산 테스트 / 수동 S2

### M6 — 반응형·토스트·접근성
- 할 일: 900px 브레이크포인트, 시간 열 sticky, Toast, 셀 aria-label, 모달 포커스
- 완료 조건: 375px에서 S2 수행 가능

### M7 — 최종 QA
- 자동(test/build/lint) · 시나리오 S1·S2 재현 · 모바일 · 엣지(데이터 영속, 한글 IME Enter, 빈/긴 제목) · README, .gitignore

## 4. 차별점 반영 위치
> "앱을 열자마자 지금 빈 방이 보이고 한 번의 탭으로 즉시 예약"
- **M5 할 일**: 빈 방 계산 + 즉시 예약 버튼
- **M5 완료 조건**: 첫 화면 노출, 2탭 이내 예약
- **M6 완료 조건**: 모바일(375px)에서도 첫 화면 상단에 노출

## 5. v2로 미루는 것
| 항목 | 이유 |
|---|---|
| 반복 예약 | 데이터 모델 확장 필요 |
| 회의실 관리 화면 | 고정 목록으로 충분 |
| 로그인·본인만 취소 | 이름 입력으로 대체 |
| 주간 보기 | 하루 보기로 MVP 충족 |

## 6. 가정 목록 (최종)
- 목적 팀 내부 / 반응형 / React+TS+Vite / localStorage / 반나절
- 로그인 없음, 이름 입력·기억 / 취소는 누구나(확인 창)
- 운영 09:00~19:00, 30분 단위 / 회의실 고정 4개 / 지난 시간 예약 불가
- 사용자 요청으로 plan mode 확인 단계는 생략하고 M1 바로 착수
