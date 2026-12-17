# AI 제공자

## Decisions

- 추천 도서 목록 만들기와 아이 챕터 소감의 이해 점검에는 Anthropic Claude API(Messages API, `@anthropic-ai/sdk`)를 씁니다.
- 온라인 책 정보는 Claude API의 서버 측 웹 검색 도구로 가져옵니다. 별도 도서 검색 API는 두지 않습니다.
- `ANTHROPIC_API_KEY`는 서버에서만 읽습니다. `NEXT_PUBLIC_` 접두사를 붙이거나 클라이언트 코드에 넣지 않습니다.

## Why

두 기능 모두 웹에서 최신 책 정보를 찾아 자연어 글과 대조해야 합니다. Claude API는 웹 검색과 구조화된 출력을 한 요청에서 처리할 수 있어서 검색 API와 언어 모델을 따로 연결할 필요가 없습니다. 사용자가 이 선택을 확정했습니다.

## Boundaries

- 어떤 모델과 설정을 쓸지는 이 결정에 들어 있지 않습니다. 구현할 때 `claude-api` 스킬과 공식 문서를 기준으로 고릅니다.

## Reconsider when

- 월 API 비용이 가족이 감당하기 어려운 수준이 되면 다시 봅니다.
- 이해 점검 품질이 스펙의 eval 목표에 계속 못 미치면 다시 봅니다.
