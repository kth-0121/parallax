# Parallax

**AI마다 추천이 다릅니다 — ChatGPT·Claude·Gemini·네이버·구글 AI 6곳의 답을 한 화면에서 비교합니다.**

배포: https://kth-0121.github.io/parallax/

요즘은 "아기침대 추천해 줘", "이삿짐센터 어디가 좋아?"를 검색창 대신 AI에게 묻습니다. 그런데 AI 하나의 답은 그 AI의 의견일 뿐입니다. 같은 질문을 ChatGPT·Claude·Gemini·네이버 AI·구글 AI에 하면 1순위가 서로 다른 경우가 많고, 답의 근거가 블로그 후기인지 쇼핑몰인지도 보이지 않습니다.

Parallax(시차)는 같은 대상도 보는 위치에 따라 달라 보이는 현상입니다. 이 서비스는 [GenRank.com](https://www.genrank.com/ko-kr)이 매주 여섯 AI 서비스에 똑같이 던진 질문의 결과를 모아, **고르기 전에 확인할 세 가지**를 한 화면에 보여 줍니다.

1. **같은 질문, 여섯 AI의 대답** — 실제 질문 하나에 AI마다 꼽은 상위 3개와 답변 앞부분
2. **AI별 언급 횟수와 순위 흐름** — 상위 5개 브랜드를 여섯 AI 중 몇 곳이 언급했는지, 순위가 꾸준한지
3. **AI가 근거로 삼은 사이트** — 포털 블로그·쇼핑몰·커뮤니티·언론 비율과 많이 인용된 도메인

이 셋을 읽어 **A(여러 AI가 같은 답) · B(대체로 비슷한 답) · C(AI마다 1순위가 달라요)** 등급과 한 줄 판정을 붙입니다.

## 누가, 언제 쓰나

이사·출산·결혼·반려동물 입양·취업 준비·첫 해외여행·건강 관리처럼 **한꺼번에 여러 가지를 골라야 하는 순간**에 있는 사람이 씁니다. 첫 화면에서 상황을 고르면 그 상황에 필요한 카테고리(예: 출산 준비 → 산후조리원, 유모차, 기저귀, 분유, 아기침대, 소아과)가 나오고, 하나를 누르면 그 카테고리를 여섯 AI의 눈으로 비교한 화면이 열립니다. 검색창에 "유모차"처럼 직접 쳐도 됩니다.

## GenRank.com 데이터를 어떻게 쓰나

이 서비스의 모든 내용은 GenRank.com 데이터에서 나옵니다. 여러 AI에 같은 질문을 매주 반복해서 묻고 답을 모은 데이터가 없으면 "AI마다 답이 같은가"라는 질문에 답할 수 없습니다.

| 화면 | 쓰는 API (v2) |
|---|---|
| AI별 언급 횟수, 언급한 AI 수, AI별 최다 언급 브랜드 | `GET /categories/{key}/matrix` |
| 순위 흐름(최근 12주) | `GET /categories/{key}/history` |
| 근거 사이트 유형·도메인 | `GET /categories/{key}/citations` |
| 같은 질문에 대한 여섯 AI의 실제 답 | `GET /categories/{key}/questions` → `GET /questions/{slug}/results` |
| 이번 주 측정이 끝났는지 | `GET /runs` |

- 화면과 데이터 파일 모두에 "출처: GenRank.com"을 적습니다.
- **방법론 주 버전이 바뀐 주는 서로 비교하지 않습니다.** API 문서의 규칙대로, 예를 들어 4.x 주와 7.x 주의 순위로 "몇 주 연속 1위"를 세지 않고 순위 흐름 그래프에서도 회색으로 구분합니다.
- 등급과 판정 문장은 이 서비스가 숫자를 읽고 붙인 해석이며, GenRank.com의 순위나 의견이 아님을 화면에 밝힙니다.
- 고른 카테고리의 상위 5개와 질문 하나만 저장합니다. 지수 전체를 다시 배포하지 않습니다.

## 판정 규칙 (`docs/verdict.js`)

- **언급한 AI 수**: 최근 4주 동안 브랜드 이름이 한 번이라도 나온 AI 서비스 수
- **AI 의견 일치도**: AI마다 가장 많이 언급한 브랜드를 구해, 같은 브랜드가 3분의 2 이상이면 "한목소리", 절반 이상이면 "대체로 비슷", 그보다 적으면 "의견 갈림"
- **등급**: 종합 1위를 (AI 수 − 1)곳 이상이 언급하고 한목소리면 A, 절반 이상이 언급하고 의견이 갈리지 않으면 B, 나머지는 C
- **순위 흐름**: 같은 방법론 주 버전 안에서만 연속 기록을 세고, 비교할 수 있는 주가 4주보다 짧으면 "꾸준함" 대신 "N주째 그대로"라고 적습니다.

## 구조

```
config/situations.json   상황 7개와 카테고리 42개
scripts/genrank.mjs      API 클라이언트 (분당 한도 간격, 429/503 재시도)
scripts/fetch.mjs        주간 빌드: 카테고리마다 API 5건 → docs/data/c/{key}.json, docs/data/index.json
docs/                    GitHub Pages로 배포되는 정적 화면 (index.html, app.js, verdict.js, style.css)
test/verdict.test.mjs    판정 규칙 테스트 (node --test)
.github/workflows/update.yml  매주 월·수 데이터 갱신
```

API 키는 서버(GitHub Actions 비밀 값)에서만 씁니다. API에 CORS가 없어서 브라우저는 미리 만들어 둔 JSON만 읽고, 저장소에는 키가 없습니다.

## 직접 실행

```bash
# Node 22 이상
echo "GENRANK_API_KEY=grk_..." > .env    # .env는 .gitignore에 있음
npm test                                 # 판정 규칙 테스트
npm run fetch                            # 이번 주 데이터 받기 (이미 받은 주는 건너뜀)
npm run fetch -- --only products-baby-nursery
npm run fetch -- --index-only            # API 호출 없이 목록만 다시 만들기
cd docs && python -m http.server 8000    # http://localhost:8000
```

## AI 도구 사용

기획 정리와 코드 작성에 Anthropic Claude를 보조 도구로 썼습니다. 화면에 나오는 숫자와 AI 답변은 모두 GenRank.com API 응답이며, 생성형 AI로 만든 데이터는 없습니다.

## 라이선스

코드는 MIT. 데이터는 [GenRank.com 이용약관 3조](https://www.genrank.com/terms#data-license)를 따릅니다. 출처: GenRank.com
