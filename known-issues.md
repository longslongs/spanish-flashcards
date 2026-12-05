# Known issues (반복 위험 함정)

코드 수정 전에 읽는다. 항목마다 증상, 원인, 규칙.

## 1. 카드 id 를 바꾸면 진도가 사라진다
- 증상: 단어 철자를 고치면서 id 도 바꾸면 그 카드의 복습 기록이 끊기고 새 카드로 다시 나온다.
- 원인: 진도(`cards`, `sets`)는 id 로 카드를 가리킨다.
- 규칙: 철자·뜻은 고쳐도 id 는 그대로 둔다. 지운 카드는 진도에 남아도 화면에서 걸러진다(`indexData` 에 없으면 건너뜀).

## 2. 복습 목록이 퀴즈 중에 바뀐다
- 증상: (설계 중 발견) 복습 카드를 풀 때마다 목록을 다시 계산하면 11번째 카드가 끼어든다.
- 규칙: 복습 카드는 퀴즈 시작 때 `startQuiz` 가 한 번 정해 `set.review` 에 둔다.

## 3. 토큰이 공개 저장소나 백업에 섞이는 것
- 규칙: 토큰은 `spanish.sync.v1` 에만. `progress` 객체에 넣지 않는다. 백업은 progress 만 내보낸다.

## 4. Pages 하위 경로
- 증상: `base` 를 지우면 https://<id>.github.io/spanish-flashcards/ 에서 JS 와 단어 목록을 못 찾는다.
- 규칙: `base: './'`, 단어 목록은 `./data/words.json` 상대 경로로 받는다.

## 5. 단어 목록을 손으로 고치면 다음 생성 때 사라진다
- 원인: `public/data/words.json` 은 `npm run words` 가 `data-src/` 에서 다시 만든다.
- 규칙: 항상 `data-src/words.mjs`, `data-src/sentences.mjs` 를 고친다.

## 6. 자동 변화형의 예외
- 복수 자동 규칙이 틀리는 말: 강세가 붙는 복수(examen → exámenes), 강세가 남는 복수(país → países), s 로 끝나는 단음절(mes → meses, gris → grises).
- 규칙: 이런 말은 복수를 직접 적는다. 새로 넣은 단어는 생성된 forms/conj 를 눈으로 한 번 본다.
