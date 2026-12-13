# DECK//OS Agent Rules

- Stack: TypeScript(strict), React hooks, Vite, Zustand(persist), zod, Vitest, ESLint, Prettier.
- Keep core logic in `src/core` as pure functions with no React/DOM/Capacitor imports.
- Keep UI text in `src/i18n/ko.json` and reference by key.
- Keep content in `content/` and validate JSON with zod before use.
- Mobile first (390x844), tap targets at least 44px, no keyboard-only actions.
- Use `src/platform` as the only boundary for platform APIs.
- For M0/M1, only HUB and TERM are active; other modules stay locked.
