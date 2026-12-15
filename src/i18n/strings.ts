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

  // Settings popover
  settingsLabel: string;
  settingsSound: string;
  settingsSkipSection: string;
  settingsSkipFx: string;
  settingsFxSpeed: string;
  fxSpeedFast: string;
  fxSpeedStandard: string;
  fxSpeedSlow: string;
  settingsFxStyle: string;
  fxStyleCloche: string;
  fxStyleSnip: string;
  fxStyleGlide: string;
  settingsFxPreview: string;
  settingsFxPreviewHint: string;
  skipFxPreviewReason: string;
  settingsSkipBuffer: string;
  settingsSkipBufferHint: string;
  bufferValueFormat: string;

  // Skip transition
  skipFxSaved: string;
  skipFxDefaultReason: string;

  // Side panel: List / Focus
  panelModeLabel: string;
  panelModeList: string;
  panelModeFocus: string;
  focusPrev: string;
  focusNext: string;
  focusLive: string;
  focusEmpty: string;
  focusWaiting: string;
  focusUpcoming: string;
  focusCounter: string;
  notePopupOpenPanel: string;

  // Home: PWA quick open + resume
  pasteAndOpen: string;
  pasteNoLink: string;
  resumeFormat: string;

  // AI Manual
  settingsAiManualSection: string;
  downloadAiManual: string;
  copyAiManual: string;
  copyShort: string;
}

export const STRINGS: Record<Lang, UIStrings> = { vi: VI, en: EN };
