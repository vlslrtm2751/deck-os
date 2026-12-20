# DECK//OS

M0(앱 뼈대) + M1(TERM 모듈) 구현 저장소입니다.

## Scripts

- `npm run dev`
- `npm run lint`
- `npm run format`
- `npm run test`
- `npm run build`

## 구조

- `src/core`: 순수 TypeScript 규칙 로직
- `src/modules`: 허브/TERM 화면
- `src/store`: Zustand persist 스토어
- `content/term/node7.json`: TERM 노드 7 데이터 (zod 검증)

## 폰트

세 폰트를 `@fontsource` 패키지로 자체 호스팅한다 (`src/main.tsx`에서 import).

| 역할          | 폰트                                                                         | 라이선스                  |
| ------------- | ---------------------------------------------------------------------------- | ------------------------- |
| 제목/HUD      | [VT323](https://fonts.google.com/specimen/VT323)                             | SIL Open Font License 1.1 |
| 터미널 고정폭 | [Nanum Gothic Coding](https://fonts.google.com/specimen/Nanum+Gothic+Coding) | SIL Open Font License 1.1 |
| 한글 본문     | [IBM Plex Sans KR](https://fonts.google.com/specimen/IBM+Plex+Sans+KR)       | SIL Open Font License 1.1 |

OFL 전문은 각 패키지의 `node_modules/@fontsource/<이름>/LICENSE`에 포함되어 함께 배포된다.
