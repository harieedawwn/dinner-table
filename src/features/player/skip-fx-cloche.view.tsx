import { EASE_IN_OUT, EASE_OUT, SPRING, draw, revealNumbers, type FxCtx, type SkipMarkupProps, type SkipStyle } from "./skip-fx.kit";
import { SkipNumbers } from "./skip-fx-numbers.view";

function Markup({ ev, reason }: SkipMarkupProps) {
  return (
    <>
      <div data-fx="scrim" className="skip-scrim absolute inset-0" style={{ opacity: 0 }} />
      <div data-fx="brand" className="skip-brand absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center" style={{ opacity: 0 }}>
        <svg viewBox="0 0 96 76" className="h-auto overflow-visible" style={{ width: "clamp(72px, 16vmin, 120px)" }}>
          <path data-draw="plate" className="skip-stroke" pathLength={1} d="M10 60 H86" />
          <g data-fx="lid" className="skip-lid">
            <path data-draw="dome" className="skip-stroke" pathLength={1} d="M18 60 C18 39 32 29 48 29 C64 29 78 39 78 60" />
            <path data-draw="knob" className="skip-stroke" pathLength={1} d="M48 29 V23 M48 16.5 a3.2 3.2 0 1 0 0.01 0" />
            <path data-draw="shine" className="skip-stroke" pathLength={1} style={{ strokeWidth: 2, opacity: 0.55 }} d="M28 49 C29 42 34 38 40 36" />
          </g>
          <path data-fx="spark-a" className="skip-spark" d="M80 14 V24 M75 19 H85" />
          <path data-fx="spark-b" className="skip-spark" d="M89 34 V40 M86 37 H92" />
        </svg>
        <SkipNumbers saved={ev.saved} reason={reason} />
      </div>
    </>
  );
}

/** Warm brand: glass veil, a self-drawing cloche whose lid lifts with a spring and throws two sparkles; the veil rises with the lid. */
export const clocheStyle: SkipStyle = {
  Markup,

  async enter(c) {
    await c.done(c.play("[data-fx=scrim]", [{ opacity: 0 }, { opacity: 1 }], { duration: c.tm.inMs, easing: "ease-out" }));
  },

  show(c: FxCtx) {
    const b = c.tm.brandMs;
    draw(c, "[data-draw=plate]", 0, b * 0.3);
    draw(c, "[data-draw=dome]", b * 0.08, b * 0.5);
    draw(c, "[data-draw=knob]", b * 0.42, b * 0.22);
    draw(c, "[data-draw=shine]", b * 0.5, b * 0.22);
    c.play(
      "[data-fx=lid]",
      [
        { transform: "translateY(0) rotate(0deg)" },
        { transform: "translateY(-9px) rotate(-9deg)" },
      ],
      { delay: b * 0.56, duration: b * 0.42, easing: SPRING },
    );
    const spark = (sel: string, delay: number, turn: number) =>
      c.play(
        sel,
        [
          { opacity: 0, transform: "scale(0.2) rotate(0deg)" },
          { opacity: 1, transform: "scale(1) rotate(20deg)", offset: 0.45 },
          { opacity: 0, transform: `scale(0.6) rotate(${turn}deg)` },
        ],
        { delay, duration: b * 0.34, easing: EASE_OUT },
      );
    spark("[data-fx=spark-a]", b * 0.62, 60);
    spark("[data-fx=spark-b]", b * 0.72, -50);
    revealNumbers(c, b * 0.2, b * 0.45);
  },

  async leave(c) {
    // The veil lifts upward, the way the lid did.
    await c.done(
      c.play("[data-fx=scrim]", [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], {
        duration: c.tm.outMs,
        easing: EASE_IN_OUT,
      }),
    );
  },
};
