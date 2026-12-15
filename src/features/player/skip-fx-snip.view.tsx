import { EASE_IN_OUT, EASE_SOFT, draw, revealNumbers, type FxCtx, type SkipMarkupProps, type SkipStyle } from "./skip-fx.kit";
import { SkipNumbers } from "./skip-fx-numbers.view";

const CLOSED_L = "inset(0 100% 0 0)";
const CLOSED_R = "inset(0 0 0 100%)";
const OPEN = "inset(0 0 0 0)";

/** A scissors blade through the pivot (0,0): handle ring behind, edge ahead. Rotated by the open/close animation. */
function Blade({ id }: { id: "a" | "b" }) {
  return (
    <g data-fx={`blade-${id}`} className="skip-blade">
      <path className="skip-line" d="M-7 0 H33" />
      <circle className="skip-line" cx="-14" cy="0" r="5.5" />
    </g>
  );
}

function Markup({ ev, reason }: SkipMarkupProps) {
  return (
    <>
      <div data-fx="scrim" className="skip-panel absolute inset-y-0 left-0 w-[calc(50%+0.5px)]" style={{ opacity: 0 }} />
      <div data-fx="scrim" className="skip-panel absolute inset-y-0 right-0 w-[calc(50%+0.5px)]" style={{ opacity: 0 }} />
      <div data-fx="layer" data-show="" className="skip-brand absolute inset-0 flex items-center justify-center" style={{ opacity: 0 }}>
        <svg viewBox="0 0 160 64" className="h-auto overflow-visible" style={{ width: "clamp(220px, 58vmin, 420px)" }}>
          <path data-draw="left" className="skip-stroke skip-rail" pathLength={1} d="M8 32 H56" />
          <path data-draw="right" className="skip-stroke skip-rail" pathLength={1} d="M108 32 H152" />
          <g data-fx="piece" className="skip-piece">
            <path data-draw="mid" className="skip-stroke skip-cut" pathLength={1} d="M56 32 H108" />
            <path data-draw="tick-a" className="skip-stroke skip-cut" pathLength={1} d="M56 25 V39" />
            <path data-draw="tick-b" className="skip-stroke skip-cut" pathLength={1} d="M108 25 V39" />
          </g>
          <g transform="translate(0 32)">
            <g data-fx="scissors" style={{ opacity: 0 }}>
              <Blade id="a" />
              <Blade id="b" />
              <circle cx="0" cy="0" r="1.8" fill="currentColor" />
            </g>
          </g>
        </svg>
      </div>
      <div data-fx="brand" className="skip-brand absolute inset-x-0 top-1/2 flex justify-center px-6 text-center" style={{ opacity: 0, marginTop: "clamp(2.25rem, 10vmin, 4.5rem)" }}>
        <SkipNumbers saved={ev.saved} reason={reason} />
      </div>
    </>
  );
}

/** Sharp film cut: curtains close to the centre over a hairline timeline, scissors really snip twice, the spare piece drops away; curtains part left/right. */
export const snipStyle: SkipStyle = {
  Markup,

  async enter(c) {
    const cover = (sel: Element | undefined, from: string) =>
      c.play(sel ?? null, [{ opacity: 1, clipPath: from }, { opacity: 1, clipPath: OPEN }], { duration: c.tm.inMs, easing: EASE_SOFT });
    const [l, r] = c.qa("[data-fx=scrim]");
    const a = cover(l, CLOSED_L);
    cover(r, CLOSED_R);
    c.play("[data-fx=layer]", [{ opacity: 0 }, { opacity: 1 }], { duration: c.tm.inMs, easing: "ease-out" });
    draw(c, "[data-draw=left]", 0, c.tm.inMs, "ease-out");
    draw(c, "[data-draw=mid]", 0, c.tm.inMs, "ease-out");
    draw(c, "[data-draw=right]", 0, c.tm.inMs, "ease-out");
    await c.done(a);
  },

  show(c: FxCtx) {
    const b = c.tm.brandMs;
    draw(c, "[data-draw=tick-a]", 0, b * 0.12);
    draw(c, "[data-draw=tick-b]", b * 0.04, b * 0.12);

    // The scissors glide along the timeline (pivot x: 8 -> 46 -> 98 -> 150) and fade out at the end.
    c.play(
      "[data-fx=scissors]",
      [
        { transform: "translateX(0px)", opacity: 0, offset: 0 },
        { transform: "translateX(8px)", opacity: 1, offset: 0.12 },
        { transform: "translateX(46px)", opacity: 1, offset: 0.36 },
        { transform: "translateX(98px)", opacity: 1, offset: 0.62 },
        { transform: "translateX(150px)", opacity: 1, offset: 0.88 },
        { transform: "translateX(158px)", opacity: 0, offset: 1 },
      ],
      { duration: b, easing: "ease-in-out" },
    );

    // Blades open and close for real: one snip at each end of the spare piece.
    const chomp = (sel: string, sign: 1 | -1) =>
      c.play(
        sel,
        [0, 0.2, 0.34, 0.42, 0.5, 0.6, 0.68, 1].map((offset, i) => ({
          offset,
          transform: `rotate(${sign * ([17, 17, 1.5, 17, 17, 1.5, 17, 17][i] ?? 17)}deg)`,
        })),
        { duration: b, easing: "cubic-bezier(0.3, 0, 0.3, 1)" },
      );
    chomp("[data-fx=blade-a]", -1);
    chomp("[data-fx=blade-b]", 1);

    // After the second snip the spare piece separates and fades.
    c.play(
      "[data-fx=piece]",
      [
        { transform: "translateY(0) rotate(0deg)", opacity: 1, offset: 0 },
        { transform: "translateY(0) rotate(0deg)", opacity: 1, offset: 0.6 },
        { transform: "translateY(16px) rotate(5deg)", opacity: 0, offset: 1 },
      ],
      { duration: b, easing: EASE_IN_OUT },
    );
    revealNumbers(c, b * 0.34, b * 0.4);
  },

  async leave(c) {
    c.play("[data-fx=layer]", [{ opacity: 1 }, { opacity: 0 }], { duration: c.tm.outMs * 0.5, easing: "ease-in" });
    const [l, r] = c.qa("[data-fx=scrim]");
    c.play(r ?? null, [{ clipPath: OPEN }, { clipPath: CLOSED_R }], { duration: c.tm.outMs, easing: EASE_SOFT });
    await c.done(c.play(l ?? null, [{ clipPath: OPEN }, { clipPath: CLOSED_L }], { duration: c.tm.outMs, easing: EASE_SOFT }));
  },
};
