# AGENTS.md — Dinner Table

Vite + React 19 + TS + Tailwind 4 + PWA + Firebase + Hash Router. UI text lives in `src/i18n/strings.ts`.

## Verify (must pass with 0 errors before commit)
`npx tsc --noEmit && npm run build`

## Architecture: Vertical Slice (AI-Native)
Path aliases: `@config/*` `@i18n/*` `@contracts/*` `@features/*` `@shared/*` (tsconfig.app.json + vite.config.ts).

| Slice | Path | Responsibility |
|---|---|---|
| home | `src/features/home/` | Landing: open lesson by link/ID, recent + sample lessons |
| player | `src/features/player/` | YouTube IFrame engine, Smart Skip state machine, stage view, fullscreen |
| side-panel | `src/features/side-panel/` | Lesson page (`table.view.tsx`): notes/refs/quiz/playlist tabs |
| chef | `src/features/chef/` | `#/chef[/:id]` JSON dropzone + manual editor |
| settings | `src/features/settings/` | App header, language, theme, PWA update button |
| contracts | `src/contracts/` | zod lesson schema, tolerant parser, sample lessons |
| shared | `src/shared/` | `router.ts`, `table.store.ts` (Firestore), `i18n.context.tsx`, `pwa-update.hook.ts`, `asset-url.ts` |

## Rules
- NO barrel `index.ts` files. Import the concrete file via alias.
- Every file < 300 lines. Named exports only (except `app.tsx` default).
- All visible text comes from `useI18n()` (`@i18n/strings`); never hardcode UI strings.
- Do NOT read `package-lock.json` or `dist/`.
- Do NOT edit `src/config/firebase.ts`.
- Do NOT rename/remove DOM IDs `#chef-json` and `#chef-submit` (AI agents drive them); `#chef-json` stays an UNCONTROLLED textarea.
- No ancestor of the YouTube stage may use `transform` or `overflow: hidden` (breaks CSS fullscreen).
- `<YouTubeStage />` must stay memoized by `videoId`; never remount the iframe on data updates.
