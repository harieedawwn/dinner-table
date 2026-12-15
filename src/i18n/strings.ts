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
}

// Best-of-both merge: VI foundation from Chat (natural & consistent) + punchy EN UI labels from Task
export const STRINGS: Record<Lang, UIStrings> = {
  vi: {
    appName: "Dinner Table",
    navHome: "Trang chủ",
    navEditor: "Soạn bài",
    langToggleLabel: "VI",

    openInputPlaceholder: "Dán link hoặc mã bài học...",
    openButton: "Mở",
    createNewButton: "Tạo bài mới",
    sampleSectionTitle: "Bài học mẫu",
    recentSectionTitle: "Mở gần đây",
    sampleBadgeFormat: "{orig} → {trimmed} · {notes} ghi chú",

    smartSkipOn: "Bỏ đoạn thừa: Bật",
    smartSkipOff: "Bỏ đoạn thừa: Tắt",
    unskipToast: "Đã bỏ qua một đoạn",
    unskipAction: "Xem lại",
    skipReasonPrefix: "Bỏ qua:",
    speedLabel: "Tốc độ",
    fullscreenEnter: "Toàn màn hình",
    fullscreenExit: "Thoát toàn màn hình",
    splitViewShow: "Hiện bảng bên",
    splitViewHide: "Ẩn bảng bên",
    nextVideoPrompt: "Chạm để phát video tiếp theo",
    videoLoadError: "Không tải được video, hãy thử tải lại trang.",
    videoEmbedBlocked: "Video này không cho phát ngoài YouTube.",
    openOnYoutube: "Mở trên YouTube",

    tabNotes: "Ghi chú",
    tabRefs: "Tài liệu",
    tabQuiz: "Trắc nghiệm",
    tabPlaylist: "Danh sách",
    emptyNotes: "Bài này chưa có ghi chú.",
    emptyRefs: "Bài này chưa có tài liệu tham khảo.",
    emptyQuiz: "Bài này chưa có câu hỏi trắc nghiệm.",
    refOpenSource: "Mở nguồn",

    quizCheck: "Kiểm tra",
    quizCorrect: "Chính xác",
    quizWrong: "Chưa đúng",
    quizNext: "Câu tiếp theo",
    quizRestart: "Làm lại",
    quizScore: "Kết quả",

    contentUpdateBanner: "Bài học vừa có bản cập nhật mới.",
    contentUpdateButton: "Cập nhật",
    appUpdateBanner: "Đã có phiên bản ứng dụng mới.",
    appUpdateButton: "Cập nhật",
    inAppBrowserHint: "Nên mở bằng Chrome hoặc Safari để cài ứng dụng và xem ổn định hơn.",

    themeLight: "Sáng",
    themeDark: "Tối",
    themeCustom: "Tùy chỉnh",
    accentColorLabel: "Màu nhấn",
    soundOn: "Âm thanh: Bật",
    soundOff: "Âm thanh: Tắt",

    editorTitle: "Soạn bài học",
    editorTabJson: "Dán JSON",
    editorTabManual: "Nhập tay",
    jsonLabel: "Dữ liệu JSON",
    jsonPlaceholder: "Dán mã JSON bài học vào đây...",
    saveAndGenerateLink: "Lưu & tạo link",
    savingStatus: "Đang lưu...",
    saveSuccessTitle: "Đã tạo link bài học",
    copyLink: "Sao chép link",
    copied: "Đã sao chép",
    openLesson: "Mở bài học",
    validationErrorTitle: "Dữ liệu chưa hợp lệ",
    truncatedJsonWarning: "Mã JSON bị thiếu phần cuối, hãy sao chép lại đầy đủ.",
    editExistingHint: "Đang sửa bài có sẵn, bấm lưu để cập nhật.",
  },
  en: {
    appName: "Dinner Table",
    navHome: "Home",
    navEditor: "Editor",
    langToggleLabel: "EN",

    openInputPlaceholder: "Paste lesson link or ID...",
    openButton: "Open",
    createNewButton: "New lesson",
    sampleSectionTitle: "Sample lessons",
    recentSectionTitle: "Recent",
    sampleBadgeFormat: "{orig} → {trimmed} · {notes} notes",

    smartSkipOn: "Smart Skip: On",
    smartSkipOff: "Smart Skip: Off",
    unskipToast: "Skipped a segment",
    unskipAction: "Watch anyway",
    skipReasonPrefix: "Skipped:",
    speedLabel: "Speed",
    fullscreenEnter: "Fullscreen",
    fullscreenExit: "Exit fullscreen",
    splitViewShow: "Show panel",
    splitViewHide: "Hide panel",
    nextVideoPrompt: "Tap to play next video",
    videoLoadError: "Could not load video, try refreshing the page.",
    videoEmbedBlocked: "This video cannot be played outside YouTube.",
    openOnYoutube: "Watch on YouTube",

    tabNotes: "Notes",
    tabRefs: "Resources",
    tabQuiz: "Quiz",
    tabPlaylist: "Playlist",
    emptyNotes: "No notes for this lesson.",
    emptyRefs: "No resources yet.",
    emptyQuiz: "No quiz for this lesson.",
    refOpenSource: "Open link",

    quizCheck: "Check",
    quizCorrect: "Correct",
    quizWrong: "Incorrect",
    quizNext: "Next",
    quizRestart: "Retry",
    quizScore: "Score",

    contentUpdateBanner: "This lesson has been updated.",
    contentUpdateButton: "Update",
    appUpdateBanner: "A new app version is available.",
    appUpdateButton: "Update",
    inAppBrowserHint: "Open in Chrome or Safari to install the app and watch smoothly.",

    themeLight: "Light",
    themeDark: "Dark",
    themeCustom: "Custom",
    accentColorLabel: "Accent color",
    soundOn: "Sound: On",
    soundOff: "Sound: Off",

    editorTitle: "Lesson editor",
    editorTabJson: "Paste JSON",
    editorTabManual: "Manual",
    jsonLabel: "Lesson JSON",
    jsonPlaceholder: "Paste lesson JSON here...",
    saveAndGenerateLink: "Save & get link",
    savingStatus: "Saving...",
    saveSuccessTitle: "Share link ready",
    copyLink: "Copy link",
    copied: "Copied",
    openLesson: "Open lesson",
    validationErrorTitle: "Invalid data",
    truncatedJsonWarning: "JSON is cut off at the end, copy the full text again.",
    editExistingHint: "Editing an existing lesson, save to apply changes.",
  },
};
