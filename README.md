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
