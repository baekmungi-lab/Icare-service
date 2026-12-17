# 소감이 1,000개를 넘으면 월간 집계와 누적 포인트가 적게 나온다

**Symptom**: 한 가족의 소감(재도전 포함)이 1,000개를 넘으면 `/monthly`와 홈의 이번 달 숫자, 누적 포인트가 실제보다 작게 보일 것으로 예상된다. 아직 재현하지는 않았다.

**Observed evidence**: `app/monthly/page.tsx`와 `app/page.tsx`가 `reflections`를 기간 제한이나 페이지 나눔 없이 한 번에 가져와 `computeMonthlyTally`(`lib/reading/points.ts`)로 센다. Supabase PostgREST의 기본 최대 행 수는 1,000이다. `feat/reading-loop-first-pass` 브랜치의 코드 리뷰에서 발견했다.

**Suspected cause**: PostgREST가 1,000행에서 응답을 자르면서 그 뒤의 행이 집계에서 빠진다(추정).

**What was tried**: 아무것도 바꾸지 않았다. 지금 테스트 가족은 소감이 몇 개뿐이라 영향이 없다.

**Proposed next step**: 이번 달 숫자는 `created_at`을 이번 달 범위(`seoulMonthRange`)로 걸러서 가져오고, 누적 통과 챕터 수와 완독 수는 `count: 'exact', head: true` 조회나 DB 함수로 따로 센다. 1,000행이 넘는 가족을 만들어 숫자를 비교하는 테스트로 확인한다.
