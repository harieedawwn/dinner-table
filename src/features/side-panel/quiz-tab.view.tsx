import { useState } from "react";
import { Check, X } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { sfx } from "@features/settings/sfx.engine";
import { RichMath } from "@shared/rich-math.view";
import { TimeChip } from "./time-chip.view";

export interface PanelQuiz {
  at: number | null;
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

interface QuizTabProps {
  quizzes: PanelQuiz[];
  onSeek: (seconds: number) => void;
}

/** One question at a time: pick, check, see why, move on. Feedback springs in and sounds soft. */
export function QuizTab({ quizzes, onSeek }: QuizTabProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  if (quizzes.length === 0) return <p className="py-10 text-center text-sm text-ink/55">{t.emptyQuiz}</p>;

  const restart = () => {
    setIndex(0);
    setPicked(null);
    setChecked(false);
    setScore(0);
    setDone(false);
  };

  if (done) {
    return (
      <div className="pop-in rounded-2xl border border-ink/10 bg-surface p-6 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-ink/55">{t.quizScore}</div>
        <div className="mt-1 text-4xl font-semibold tabular-nums text-accent-ink">
          {score}/{quizzes.length}
        </div>
        <button type="button" onClick={restart} className="press mt-4 min-h-11 rounded-xl bg-accent-solid px-5 text-sm font-semibold text-white">
          {t.quizRestart}
        </button>
      </div>
    );
  }

  const quiz = quizzes[Math.min(index, quizzes.length - 1)];
  const correct = checked && picked === quiz.answer;

  const check = () => {
    if (picked === null) return;
    const ok = picked === quiz.answer;
    setChecked(true);
    if (ok) setScore((s) => s + 1);
    sfx.play(ok ? "correct" : "wrong");
  };

  const next = () => {
    if (index + 1 >= quizzes.length) {
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
    setChecked(false);
  };

  return (
    <div key={index} className="fade-in space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink/60">
        <span className="tabular-nums">{t.quizOf.replace("{n}", String(index + 1)).replace("{total}", String(quizzes.length))}</span>
        {quiz.at !== null && <TimeChip at={quiz.at} onSeek={onSeek} />}
      </div>

      <RichMath md={quiz.q} className="text-[15px] font-medium" />

      <ul className="space-y-2">
        {quiz.options.map((opt, i) => {
          const isPicked = picked === i;
          const showRight = checked && i === quiz.answer;
          const showWrong = checked && isPicked && i !== quiz.answer;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={checked}
                aria-pressed={isPicked}
                onClick={() => setPicked(i)}
                className={`press flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left text-sm transition-[transform,opacity] disabled:cursor-default ${
                  showRight
                    ? "bump border-good bg-good/12"
                    : showWrong
                      ? "shake border-bad bg-bad/12"
                      : isPicked
                        ? "border-accent bg-accent/12"
                        : "border-ink/12 bg-surface"
                }`}
              >
                <span
                  className={`grid size-6 flex-none place-items-center rounded-full border text-xs font-semibold ${
                    showRight ? "border-good bg-good text-canvas" : showWrong ? "border-bad bg-bad text-canvas" : isPicked ? "border-accent bg-accent-solid text-white" : "border-ink/25"
                  }`}
                >
                  {showRight ? <Check className="size-3.5" /> : showWrong ? <X className="size-3.5" /> : String.fromCharCode(65 + i)}
                </span>
                <RichMath md={opt} inline className="min-w-0 flex-1" />
              </button>
            </li>
          );
        })}
      </ul>

      {checked && (
        <div role="status" className={`pop-in rounded-2xl p-3 text-sm ${correct ? "bg-good/12" : "bg-bad/12"}`}>
          <div className={`font-semibold ${correct ? "text-good" : "text-bad"}`}>
            {correct ? t.quizCorrect : t.quizWrong}
          </div>
          {quiz.explain && <RichMath md={quiz.explain} className="mt-1 text-[13px]" />}
        </div>
      )}

      {!checked ? (
        <button
          type="button"
          data-sfx="off"
          disabled={picked === null}
          onClick={check}
          className="press min-h-11 w-full rounded-xl bg-accent-solid text-sm font-semibold text-white disabled:opacity-45"
        >
          {t.quizCheck}
        </button>
      ) : (
        <button type="button" onClick={next} className="press min-h-11 w-full rounded-xl bg-accent-solid text-sm font-semibold text-white">
          {t.quizNext}
        </button>
      )}
    </div>
  );
}
