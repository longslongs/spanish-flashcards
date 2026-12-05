# 스페인어 카드 (앱 2)

Claire 의 스페인어 반복 학습 웹 앱. 폰에서 자투리 시간에 쓰고 PC 에서도 연다.
하루에 단어 10개, 문장 5개를 미리 보고 퀴즈로 푼다. 틀린 카드는 다음 날부터 복습으로 나온다.

## 세션 시작 루틴

1. `known-issues.md` 확인 (코드 수정 전 필수)
2. `git status`, `git log --oneline -10`
3. 작업 영역 문서만 필요한 절 단위로 읽기: 결정 기록 `docs/DECISIONS.md`
4. 끝낼 때 `session_logs/YYYY-MM-DD.md` 를 남긴다 (요약, 변경, 결정 사항, 다음 할 일)

## 단어 추가 (가장 자주 하는 일)

Claire 가 채팅에 단어나 문장을 아무 형식으로 붙여넣으면:

1. `public/data/words.json` 에 넣는다. 형식은 `src/core/words.js` 맨 위 주석.
   - 명사: `forms` 에 관사 포함 (`el tenedor`, `los tenedores`). 남녀 짝이 있으면 네 칸 모두.
   - 형용사: `forms` 네 칸 모두 (같아도 채운다. 화면이 같은 형태를 한 줄로 합친다).
   - 동사: `conj` 에 현재 시제 6인칭 (yo, tu, el, nos, vos, ellos). 스페인 기준이라 vosotros 를 넣는다.
   - 문장: `keys` 에 핵심 단어 풀이 2~3개.
   - 주제(`theme`)를 붙이고, 새 주제면 `themes` 배열에 넣는다. 배열 순서가 배우는 순서다.
   - id 는 `w-<단어>` / `s-<문장 앞부분>` (악센트 없이 소문자). 한 번 정한 id 는 바꾸지 않는다 (진도가 id 로 묶여 있다).
2. `updated` 날짜를 바꾸고 `npm test` 통과.
3. 커밋하고 main 에 push 하면 자동 배포된다. **반영할 때마다 배포한다** (2026-12-05 Claire 결정).
4. Claire 에게 추가한 것을 표로 보여 준다 (스페인어, 뜻, 품사, 주제).

이미 배정된 카드(지난 묶음)는 다시 나오지 않는다. 새 단어는 아직 배정 안 된 단어 뒤에 주제 순서로 붙는다.

## 구조

- `src/core/`: DOM 을 모르는 순수 로직. `plan.js`(하루 묶음, 퀴즈), `srs.js`(간격 반복), `store.js`(기기 저장),
  `sync.js`(비공개 저장소 동기화), `words.js`(카드 표시), `day.js`(날짜, 새벽 4시 기준).
- `src/ui/`: 화면만. `views.jsx`, `speak.js`(브라우저 TTS, es-ES).
- `public/data/words.json`: 공개 단어 목록. 개인 정보 없음.
- `tests/`: `node --test`. 단어 목록 검사도 여기 있다.

## 저장과 기억

- 진도는 기기 localStorage(`spanish.progress.v1`) + 연결하면 비공개 저장소 `spanish-log` 의 `data.json`.
  저장 번호(revision)가 큰 쪽이 이긴다. 토큰은 별도 키(`spanish.sync.v1`)에만, 백업과 원격 파일에는 넣지 않는다.
- 이 저장소는 공개다. 진도, 토큰, 개인 정보를 커밋하지 않는다.

## 명령

- 개발 서버: `npm run dev` → http://localhost:5173/
- 테스트: `npm test`
- 빌드: `npm run build`

## 배포

- main 에 push → `.github/workflows/pages.yml` 이 테스트 후 빌드해 GitHub Pages 에 올린다.
- `vite.config.js` 의 `base: './'` 는 Pages 하위 경로 때문이다. 바꾸지 않는다.

## 원칙

- 기능은 Claire 와 정한 뒤 만든다. 기존 기능 삭제는 승인 없이 금지.
- 완료 보고 전에 `npm test` 와 폰 크기(375px) 화면 확인.
