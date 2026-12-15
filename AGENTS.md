# AGENTS.md — Dinner Table

Vite + React 19 + TS + Tailwind 4 + PWA + Firebase + Hash Router. UI text lives in `src/i18n/strings.ts`.

## Verify (must pass with 0 errors before commit)
`npx tsc --noEmit && npm run build`

## Architecture: Vertical Slice (AI-Native)
Path aliases: `@config/*` `@i18n/*` `@contracts/*` `@features/*` `@shared/*` (tsconfig.app.json + vite.config.ts).

| Slice | Path | Responsibility |
|---|---|---|
| home | `src/features/home/` | Landing: Paste & Open (clipboard), open by link/ID, recent (with resume hint) + sample lessons |
| player | `src/features/player/` | YouTube IFrame engine, Smart Skip state machine (+ `skip-buffer.ts` lead-in/out), `skip-transition.view.tsx` transition host + 3 styles (`skip-fx-{cloche,snip,glide}.view.tsx`, kit in `skip-fx.kit.ts`, timing in `skip-fx.timing.ts`), pop-up card (`note-pill.view.tsx`), stage view, fullscreen |
| side-panel | `src/features/side-panel/` | Lesson page (`table.view.tsx`): notes/refs/quiz/playlist tabs (List mode) + `focus-stage.view.tsx` (Focus mode), resume progress hook |
| chef | `src/features/chef/` | `#/chef[/:id]` JSON dropzone + manual editor |
| settings | `src/features/settings/` | App header, `settings-popover.view.tsx` (theme, sound, skip fx/speed/buffer), `player-prefs.store.ts` (localStorage), `theme.css`, `sfx.*` micro-SFX, in-app browser banner, PWA update button |
| contracts | `src/contracts/` | zod lesson schema, tolerant parser, sample lessons |
| shared | `src/shared/` | `router.ts`, `table.store.ts` (Firestore), `i18n.context.tsx`, `rich-math.view.tsx` (`<RichMath />`), `progress.store.ts`, `pwa-update.hook.ts`, `asset-url.ts` |

## Rules
- NO barrel `index.ts` files. Import the concrete file via alias.
- Every file < 300 lines. Named exports only (except `app.tsx` default).
- All visible text comes from `useI18n()` (`@i18n/strings`); never hardcode UI strings.
- Do NOT read `package-lock.json` or `dist/`.
- Do NOT edit `src/config/firebase.ts`.
- Do NOT rename/remove DOM IDs `#chef-json` and `#chef-submit` (AI agents drive them); `#chef-json` stays an UNCONTROLLED textarea.
- No ancestor of the YouTube stage may use `transform` or `overflow: hidden` (breaks CSS fullscreen).
- `<YouTubeStage />` must stay memoized by `videoId`; never remount the iframe on data updates.
- AI_MANUAL.md ở gốc repo là nguồn duy nhất (imported via ?raw vào app); không nhân bản sang public/.

## Lesson text
- ALL lesson text (notes, refs title/summary, quiz q/options/explain, pop-ups, Focus Stage) renders through `<RichMath />` (`@shared/rich-math.view`): marked + KaTeX + mhchem (`\ce` `\pu`), `==highlight==`, callouts, https images. Never use `dangerouslySetInnerHTML` elsewhere.
- Strings: add every new key to `strings.ts` (type), `strings.vi.ts` and `strings.en.ts`.

## UI conventions (Step 3)
- Colours come from tokens in `settings/theme.css` (`bg-canvas` `bg-surface` `text-ink` `bg-accent` `bg-accent-solid` `text-accent-ink`); no hex in components. `accent-solid` is OKLCH-locked at L <= 0.52 (white text >= 5:1) — use it for any fill carrying white text.
- Animate only `transform` / `opacity` (atoms in `settings/motion.css`); everything respects `prefers-reduced-motion`.
- SFX are synthesised (`sfx.dsp.ts` kit, `sfx.recipes.ts` sounds, `sfx.engine.ts` runtime). Every button gets a quiet `tap` automatically; opt out with `data-sfx="off"`. Never add audio files or music.
- The YouTube stage exposes a `PlayerController` + overlay host; timeline, toast, note pill and controls are portaled in by `player-hud.view.tsx`. Stage callbacks passed from `table.view.tsx` must stay referentially stable.
- Smart Skip: engine reads `playerPrefs` at each skip (`leadInSec`/`leadOutSec`, `skipFx`, `fxStyle` cloche|snip|glide, `fxSpeed` fast ~1.1s|standard ~1.6s|slow ~2.2s). Settings "Preview" fires `skipPreview` (`settings/skip-preview.store.ts`) — animation only, never seeks. With fx on, the seek is delayed until the scrim is opaque (`FX_TIMING.inMs`). Skip transition animates only `transform`/`opacity`/`stroke-dashoffset`/`clip-path`.
- Side panel Focus mode shows the current note/ref only; the pop-up card inside fullscreen must keep `pointer-events-auto` on its own card only.
- `#/t/sample` is the built-in sample lesson (resolved locally, no Firestore).
