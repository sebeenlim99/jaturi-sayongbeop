# 자투리사용법

남은 실의 무게·색·굵기를 넣으면 그 실로 뜰 수 있는 라벨리(Ravelry) 도안을 찾아 주는 사이트.

## 파일
- `index.html` — 화면 전체 (실 입력 → 추천 결과)
- `match.js` — 그램→미터 환산, 같은 굵기 실 묶기, 도안과 실 맞추기 (화면·서버 공용)
- `api/search.js` — Vercel 서버 함수. 라벨리 API를 대신 불러 줌 (키가 브라우저에 노출되지 않게)

라벨리 키가 없거나 연결에 실패하면 화면은 **예시 데이터**로 동작하고 노란 안내 문구가 떠요.

## 라벨리 연결하기
1. 라벨리에 로그인한 뒤 API 문서·약관 확인 (ravelry.com/api) — 사진 표시, 출처 표기, 상업적 이용 조건을 꼭 볼 것
2. 라벨리 개발자 페이지에서 앱을 만들고 **읽기 전용(Basic Auth)** 키를 발급
3. Vercel 프로젝트 설정 → Environment Variables 에 추가
   - `RAVELRY_USERNAME` = 발급받은 username
   - `RAVELRY_PASSWORD` = 발급받은 password
4. 다시 배포(Redeploy)

## 배포 (Vercel)
- 이 폴더를 GitHub 저장소에 올리고 Vercel에서 Import → 설정 없이 Deploy
- 또는 터미널에서 이 폴더로 이동 후 `npx vercel` → 배포 후 `npx vercel --prod`

## 계산 방식
- 굵기별 100g당 평균 길이로 환산 (중세사 190m, 세사~중세사(DK) 230m 등, `match.js`의 `WEIGHTS`에서 조정)
- 여유분 15%를 빼고, 도안의 필요 길이(가장 작은 사이즈 기준)가 그 안에 들어오는 것만 보여 줌
- 한 뭉치로 되면 1색, 안 되면 같은 굵기 실을 큰 것부터 더해 배색으로 추천
- 굵기가 다른 실은 한 도안에 섞지 않음

## 확인이 필요한 것
- 라벨리 검색 파라미터 `weight` 값(`worsted`, `dk` 등)과 `query` 검색어가 실제 API에서 그대로 먹히는지 첫 배포 후 확인
- 도안이 많이 안 나오면 `api/search.js`의 `page_size`(지금 40)를 늘리거나 정렬을 바꿔 보기
