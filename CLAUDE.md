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

1. `data-src/words.mjs`(단어)와 `data-src/sentences.mjs`(문장)에 넣는다. `public/data/words.json` 은 직접 고치지 않는다.
   - 명사 `N(주제, 뜻, 'el libro')`, 남녀 짝 `N2(주제, 뜻, 'el hijo', 'la hija')`: 복수는 자동, 불규칙만 직접.
   - 형용사 `A(주제, 뜻, 'rojo')`: 성·수 자동. 불규칙(criticón, gris 등)은 `{ forms }`.
   - 동사 `V(주제, 뜻, 'pedir', { stem: 'i' })`: 현재 시제 6인칭 자동. 어간 변화 `stem`, 1인칭 불규칙 `yo`, 완전 불규칙 `forms`, 재귀 `refl`.
     스페인 기준이라 vosotros 를 넣는다.
   - 변화 없는 말 `O(주제, 뜻, 'siempre')`.
   - 문장 `[주제, 스페인어, 한국어]`: 핵심 단어는 단어 목록에서 자동으로 찾는다. 못 찾으면 넷째 칸에 직접.
   - 주제는 `themes` 에서 고르고, 새 주제면 추가한다. 배열 순서가 배우는 순서다.
   - 새 단어는 해당 주제 끝에 붙인다. id 가 겹치면 빌드가 멈추니 두 번째 것에 `{ id }` 를 준다.
     한 번 정한 id 는 바꾸지 않는다 (진도가 id 로 묶여 있다).
2. `npm run words` 로 words.json 을 만들고 `npm test` 통과. 결과를 생성된 형태로 몇 개 눈으로 확인한다.
3. Claire 의 볼트에도 같은 내용을 내보낸다: `npm run vault -- "<볼트>/70 Personal/73 Apps/스페인어 자료"`
   (목차 + 주제별 노트, 자동 생성 표시가 있는 노트만 덮어쓴다. 볼트 경로는 Claire PC 에만 있으니 커밋하지 않는다.)
4. 커밋하고 main 에 push 하면 자동 배포된다. **반영할 때마다 배포한다** (2026-12-05 Claire 결정).
5. Claire 에게 추가한 것을 표로 보여 준다 (스페인어, 뜻, 품사, 주제).

이미 배정된 카드(지난 묶음)는 다시 나오지 않는다. 새 단어는 아직 배정 안 된 단어 뒤에 주제 순서로 붙는다.

## 구조

- `src/core/`: DOM 을 모르는 순수 로직. `plan.js`(하루 묶음, 퀴즈), `srs.js`(간격 반복), `store.js`(기기 저장),
  `sync.js`(비공개 저장소 동기화), `words.js`(카드 표시), `day.js`(날짜, 새벽 4시 기준).
- `src/ui/`: 화면만. `views.jsx`, `speak.js`(브라우저 TTS, es-ES).
- `data-src/`: 단어·문장 원본과 생성 도우미(`lib.mjs`). `npm run words` → `public/data/words.json` (공개, 개인 정보 없음).
- `tests/`: `node --test`. 단어 목록 검사도 여기 있다.

## 저장과 기억

- 진도는 기기 localStorage(`spanish.progress.v1`) + 연결하면 비공개 저장소 `spanish-log` 의 `data.json`.
  저장 번호(revision)가 큰 쪽이 이긴다. 토큰은 별도 키(`spanish.sync.v1`)에만, 백업과 원격 파일에는 넣지 않는다.
- 이 저장소는 공개다. 진도, 토큰, 개인 정보를 커밋하지 않는다.

## 명령

- 개발 서버: `npm run dev` → http://localhost:5173/
- 테스트: `npm test`
- 빌드: `npm run build`
- 단어 목록 생성: `npm run words`

## 배포

- main 에 push → `.github/workflows/pages.yml` 이 테스트 후 빌드해 GitHub Pages 에 올린다.
- `vite.config.js` 의 `base: './'` 는 Pages 하위 경로 때문이다. 바꾸지 않는다.

## 원칙

- 기능은 Claire 와 정한 뒤 만든다. 기존 기능 삭제는 승인 없이 금지.
- 완료 보고 전에 `npm test` 와 폰 크기(375px) 화면 확인.
