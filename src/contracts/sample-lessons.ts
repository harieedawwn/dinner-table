/** Sample lesson in the exact JSON format the Chef dropzone accepts (KaTeX in `md`). */
const VID = "fNk_zzaMoSs";

export const SAMPLE_LESSON = {
  title: "Essence of Linear Algebra: Vectors",
  videos: [`https://www.youtube.com/watch?v=${VID}`],
  skips: [{ v: VID, start: "0:00", end: "0:08", reason: "Intro" }],
  notes: [
    {
      v: VID,
      at: "1:00",
      duration: 8,
      pause: false,
      md: "A vector can be written as $\\vec{v} = \\begin{bmatrix} x \\\\ y \\end{bmatrix}$.",
    },
    {
      v: VID,
      at: 300,
      pause: true,
      md: "Vector addition: $\\vec{a}+\\vec{b} = (a_1+b_1,\\ a_2+b_2)$.",
    },
  ],
  refs: [
    {
      v: VID,
      at: "2:00",
      title: "Vector (mathematics and physics)",
      summary: "Overview of vectors in math and physics.",
      url: "https://en.wikipedia.org/wiki/Vector_(mathematics_and_physics)",
    },
  ],
  quizzes: [
    {
      v: VID,
      at: "8:30",
      q: "What is $(1,2)+(3,4)$?",
      options: ["(4, 6)", "(3, 8)", "(2, 2)"],
      answer: 0,
      explain: "Add component by component.",
    },
  ],
  _end: true,
};

export const SAMPLE_LESSON_JSON = JSON.stringify(SAMPLE_LESSON, null, 2);
