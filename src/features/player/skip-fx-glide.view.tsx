import { formatClock } from "@shared/format-time";
import { EASE_OUT, draw, revealNumbers, type FxCtx, type SkipMarkupProps, type SkipStyle } from "./skip-fx.kit";
import { SkipNumbers } from "./skip-fx-numbers.view";

const CLOSED = "circle(0% at 50% 50%)";
const OPEN = "circle(75% at 50% 50%)";
const RING = "col-start-1 row-start-1 aspect-square h-[88%] rounded-full border-[1.5px] border-accent-ink/60";

function Markup({ ev, reason }: SkipMarkupProps) {
  const to = ev.target;
  const from = Math.max(0, to - ev.saved);
  return (
    <>
      <div data-fx="scrim" className="skip-scrim absolute inset-0" style={{ opacity: 0 }} />
      <div className="absolute inset-0 grid place-items-center">
        <div data-fx="ripple" className={RING} style={{ opacity: 0 }} />
        <div data-fx="ripple" className={RING} style={{ opacity: 0 }} />
      </div>
      <div data-fx="frame" className="skip-frame absolute inset-[9%]" style={{ opacity: 0 }} />
      <div data-fx="brand" className="skip-brand absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center" style={{ opacity: 0 }}>
        <svg viewBox="0 0 64 40" className="h-auto overflow-visible" style={{ width: "clamp(64px, 15vmin, 104px)" }}>
          <path data-fx="chev-a" data-draw="chev-a" data-show="" className="skip-stroke" pathLength={1} style={{ opacity: 0 }} d="M14 8 L28 20 L14 32" />
          <path data-fx="chev-b" data-draw="chev-b" data-show="" className="skip-stroke skip-stroke-accent" pathLength={1} style={{ opacity: 0 }} d="M34 8 L48 20 L34 32" />
        </svg>
        <div data-fx="clock" data-show="" style={{ opacity: 0 }} className="flex items-center gap-2.5 text-[clamp(0.8rem,2.6vmin,1rem)] font-medium tabular-nums text-ink/70">
          <span data-fx="clock-from">{formatClock(from)}</span>
          <span data-fx="clock-line" className="h-px w-7 origin-left bg-accent-ink/70" />
          <span data-fx="clock-to" data-show="" style={{ opacity: 0 }} className="font-semibold text-accent-ink">
            {formatClock(to)}
          </span>
        </div>
        <SkipNumbers saved={ev.saved} reason={reason} />
      </div>
    </>
  );
}

/** One fast-forward chevron: draws itself, settles in, rushes right on a smooth curve, re-enters and rests. */
function rush(c: FxCtx, sel: string, delay: number): void {
  const b = c.tm.brandMs;
  draw(c, sel, delay, b * 0.26, EASE_OUT);
  c.play(
    sel,
    [
      { transform: "translateX(-18px)", opacity: 0, offset: 0, easing: EASE_OUT },
      { transform: "translateX(0px)", opacity: 1, offset: 0.3 },
      { transform: "translateX(0px)", opacity: 1, offset: 0.46, easing: "cubic-bezier(0.55, 0, 1, 0.45)" },
      { transform: "translateX(24px)", opacity: 0, offset: 0.68 },
      { transform: "translateX(-22px)", opacity: 0, offset: 0.69, easing: EASE_OUT },
      { transform: "translateX(0px)", opacity: 1, offset: 1 },
    ],
    { delay, duration: b * 0.88, easing: "linear" },
  );
}

/** Modern Arc/Apple feel: a soft ripple blooms from the centre over frosted glass, fast-forward chevrons rush, the clock glides old -> new, then the frame blooms open. */
export const glideStyle: SkipStyle = {
  Markup,

  async enter(c) {
    const a = c.play("[data-fx=scrim]", [{ opacity: 1, clipPath: CLOSED }, { opacity: 1, clipPath: OPEN }], { duration: c.tm.inMs, easing: EASE_OUT });
    c.qa("[data-fx=ripple]").forEach((el, i) =>
      c.play(
        el,
        [
          { transform: "scale(0.15)", opacity: 0.6 },
          { transform: "scale(1.1)", opacity: 0 },
        ],
        { delay: i * c.tm.inMs * 0.3, duration: c.tm.inMs * 1.4, easing: EASE_OUT },
      ),
    );
    c.play(
      "[data-fx=frame]",
      [
        { opacity: 0, transform: "scale(0.94)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: c.tm.inMs, easing: EASE_OUT },
    );
    await c.done(a);
  },

  show(c: FxCtx) {
    const b = c.tm.brandMs;
    rush(c, "[data-fx=chev-a]", 0);
    rush(c, "[data-fx=chev-b]", b * 0.1);

    c.play("[data-fx=clock]", [{ opacity: 0 }, { opacity: 1 }], { delay: b * 0.22, duration: b * 0.22, easing: "ease-out" });
    c.play("[data-fx=clock-line]", [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      delay: b * 0.34,
      duration: b * 0.3,
      easing: EASE_OUT,
    });
    c.play("[data-fx=clock-from]", [{ opacity: 1 }, { opacity: 0.45 }], { delay: b * 0.4, duration: b * 0.3, easing: "ease-out" });
    c.play(
      "[data-fx=clock-to]",
      [
        { opacity: 0, transform: "translateX(-18px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { delay: b * 0.4, duration: b * 0.4, easing: EASE_OUT },
    );
    revealNumbers(c, b * 0.45, b * 0.4);
  },

  async leave(c) {
    c.play(
      "[data-fx=frame]",
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.1)" },
      ],
      { duration: c.tm.outMs, easing: EASE_OUT },
    );
    await c.done(c.play("[data-fx=scrim]", [{ opacity: 1 }, { opacity: 0 }], { duration: c.tm.outMs, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }));
  },
};
