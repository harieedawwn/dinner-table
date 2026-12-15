import { EN } from "./strings.en";
import { VI } from "./strings.vi";

export type Lang = "vi" | "en";

export interface UIStrings {
  // Brand & Nav
  appName: string;
  navHome: string;
  navEditor: string;
  langToggleLabel: string;

  // Home / Empty State (Zero-Tutorial, no slogans)
  openInputPlaceholder: string;
  openButton: string;
  createNewButton: string;
  sampleSectionTitle: string;
  recentSectionTitle: string;
  sampleBadgeFormat: string;

  // Player & Smart Skip
  smartSkipOn: string;
  smartSkipOff: string;
  unskipToast: string;
  unskipAction: string;
  skipReasonPrefix: string;
  speedLabel: string;
  fullscreenEnter: string;
  fullscreenExit: string;
  splitViewShow: string;
  splitViewHide: string;
  nextVideoPrompt: string;
  videoLoadError: string;
  videoEmbedBlocked: string;
  openOnYoutube: string;

  // Side Panel Tabs
  tabNotes: string;
  tabRefs: string;
  tabQuiz: string;
  tabPlaylist: string;
  emptyNotes: string;
  emptyRefs: string;
  emptyQuiz: string;
  refOpenSource: string;

  // Quiz
  quizCheck: string;
  quizCorrect: string;
  quizWrong: string;
  quizNext: string;
  quizRestart: string;
  quizScore: string;

  // 1-Tap Updates (Firestore + PWA)
  contentUpdateBanner: string;
  contentUpdateButton: string;
  appUpdateBanner: string;
  appUpdateButton: string;
  inAppBrowserHint: string;

  // Theme & Sound
  themeLight: string;
  themeDark: string;
  themeCustom: string;
  accentColorLabel: string;
  soundOn: string;
  soundOff: string;

  // Editor / AI Dropzone (#/chef)
  editorTitle: string;
  editorTabJson: string;
  editorTabManual: string;
  jsonLabel: string;
  jsonPlaceholder: string;
  saveAndGenerateLink: string;
  savingStatus: string;
  saveSuccessTitle: string;
  copyLink: string;
  copied: string;
  openLesson: string;
  validationErrorTitle: string;
  truncatedJsonWarning: string;
  editExistingHint: string;
  manualVideos: string;
  manualSkips: string;
  manualNotes: string;
  manualRefs: string;
  manualQuizzes: string;
  addItem: string;
  removeItem: string;
  fieldTitle: string;
  fieldUrl: string;
  fieldWebUrl: string;
  fieldVideo: string;
  fieldStart: string;
  fieldEnd: string;
  fieldReason: string;
  fieldAt: string;
  fieldDuration: string;
  fieldPause: string;
  fieldMarkdown: string;
  fieldSummary: string;
  fieldQuestion: string;
  fieldOptions: string;
  fieldAnswer: string;
  fieldExplain: string;
  parseIssuesTitle: string;
  savedWithIssues: string;

  // Player chrome & misc
  playLabel: string;
  pauseLabel: string;
  seekLabel: string;
  themeLabel: string;
  closeLabel: string;
  videoChipFormat: string;
  quizOf: string;
  noteMarker: string;
  quizMarker: string;
}

export const STRINGS: Record<Lang, UIStrings> = { vi: VI, en: EN };
