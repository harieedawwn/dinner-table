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
| settings | `src/features/settings/` | App header, `theme.css` + `theme-picker`, `sfx.*` micro-SFX, in-app browser banner, PWA update button |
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

## UI conventions (Step 3)
- Colours come from tokens in `settings/theme.css` (`bg-canvas` `bg-surface` `text-ink` `bg-accent` `bg-accent-solid` `text-accent-ink`); no hex in components. `accent-solid` is OKLCH-locked at L <= 0.52 (white text >= 5:1) — use it for any fill carrying white text.
- Animate only `transform` / `opacity` (atoms in `settings/motion.css`); everything respects `prefers-reduced-motion`.
- SFX are synthesised (`sfx.dsp.ts` kit, `sfx.recipes.ts` sounds, `sfx.engine.ts` runtime). Every button gets a quiet `tap` automatically; opt out with `data-sfx="off"`. Never add audio files or music.
- The YouTube stage exposes a `PlayerController` + overlay host; timeline, toast, note pill and controls are portaled in by `player-hud.view.tsx`. Stage callbacks passed from `table.view.tsx` must stay referentially stable.
- `#/t/sample` is the built-in sample lesson (resolved locally, no Firestore).
