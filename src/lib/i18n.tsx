import { createContext, useContext, useEffect, useState } from "react";

import type { View } from "@/components/graph/views";
import type { Team } from "@/data/characters";
import type { OffMapReason } from "@/data/not-on-the-map";
import {
  EARTH_META,
  FRANCHISE_META,
  type EarthId,
  type Franchise,
  type WorkNode,
} from "@/data/works";
import type { Saga } from "@/lib/graph/relations";

export type Locale = "en" | "ja";
export const LOCALES: Locale[] = ["en", "ja"];
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ja: "日本語" };

const STORAGE_KEY = "marvel-timeline:locale";

const en = {
  // Command bar
  search: "Search",
  loading: "Loading",
  palette: "Commands",
  palettePlaceholder: "Type a command or a title",
  noMatches: "No matches",
  viewLabel: (mode: string) => `View: ${mode}`,
  // The bar's View button, named under its icon.
  viewButton: "View",
  // The bar's button to move between screens, and its name with the one shown.
  pagesButton: "Pages",
  pagesLabel: (page: string) => `Pages: ${page}`,
  // Under the name, on home: what the app is.
  brandTagline: "An unofficial map of Marvel watch order",
  brandHome: "TVA: home",
  modeRecommended: "Recommended",
  modeConnections: "Connections",
  modeRelease: "Release",
  modeChronology: "Timeline",
  upcoming: "Coming",
  today: "Today",
  // The release calendar's column for works announced only to the year.
  yearOnly: "TBA",
  mediumMovie: "Films",
  mediumSeries: "Series",
  mediumAnimation: "Animation",
  // Settings menu
  menu: "Menu",
  filtered: "filtered",
  menuWatching: "Watching",
  menuSettings: "Settings",
  menuApp: "App",
  filterSection: "Filter",
  linesPage: "Lines",
  howToUse: "How to use",
  howViews: "What to look at",
  howViewHints: {
    home: "Where you are: what you've watched, what's next, and what's coming.",
    works:
      "Every work, as a map of how they connect or as a list, in recommended, release or story order. Pick one to light up what comes before and after.",
    characters: "Who lives on which Earth; pick one to follow their works.",
    places: "Where the stories take place, on a globe; pick a place for its works.",
    records:
      "What you've watched: how far through you are, by phase and franchise, and a picture to share.",
  } as Record<View, string>,
  howRoutes: "Routes to try",
  howTips: "Tips",
  howTipList: [
    "Press / to search, or ⌘K (Ctrl+K) for every command.",
    "A work's card: ☰ folds out what to watch first, 👥 who's in it, and the eye marks it watched.",
    "Pinch or scroll to zoom the maps; drag to move.",
  ],
  media: "Works",
  groupBy: "Group by",
  franchise: "Franchise",
  factMedium: "Type",
  factReleased: "Released",
  factComing: "Coming",
  inDays: (n: number) => (n === 1 ? "tomorrow" : `in ${n} days`),
  outToday: "out today",
  factRuntime: "Runtime",
  streaming: "Streaming",
  streamingOn: (services: string) => `Streaming on ${services} (opens TMDB)`,
  earth: "Earth",
  linePrerequisite: "Watch first",
  linePrerequisiteDetail: "the story or a character carries on",
  lineReference: "Reference only",
  lineReferenceDetail: "a cameo or mention; not needed first",
  language: "Language",
  nodeArt: "Works as",
  artPoster: "Posters",
  artLogo: "Titles",
  show: "Groups",
  showAll: "Show all",
  mcuPhases: "MCU phases",
  showAllPhases: "Show all phases",
  groupsShown: (shown: number, total: number) => `${shown}/${total}`,
  showOnlyHint: "Long-press or right-click to show only that one",
  // List view
  displayLabel: "Show",
  displayMap: "Map",
  displayList: "List",
  displayTiles: "Tiles",
  displayCharacters: "Characters",
  displayPlaces: "Places",
  displayRecords: "Watching",
  recordsAll: (watched: number, total: number) => `Every work · ${watched} of ${total} watched`,
  homeOpenRecords: "Your watching",
  recordsMet: (n: number, total: number) => `Characters met · ${n} of ${total}`,
  recordsVisited: (n: number) => `Places visited · ${n}`,
  recordsOnGlobe: "See them on the globe",
  recordsInSpace: (n: number) => `and ${n} ${n === 1 ? "world" : "worlds"} in space`,
  shareMet: (characters: number, places: number) =>
    `${characters} characters met · ${places} places visited`,
  recordsStartWith: (title: string) => `Start with ${title}`,
  // Home
  displayHome: "Home",
  displayWorks: "Works",
  layoutLabel: "Layout",
  homeMarked: (title: string) => `Marked ${title} as watched`,
  undo: "Undo",
  routeWatched: (watched: number, total: number) => `${watched} of ${total} watched`,
  homeJourney: "Your timeline",
  homeAllWorks: (out: number, coming: number) => `${out} out · ${coming} coming`,
  homeRailCount: (at: number, total: number) => `Recommended order ${at} / ${total}`,
  homeWatchedOut: "Watched / out",
  homeThen: "After that",
  homeYears: "By release year",
  homeCast: "Who's in it next",
  // Home's map and globe are previews of those screens; each opens its own.
  homeOpenMap: "Open the connections map",
  homeOpenPlaces: "Open the places globe",
  // Home's map and globe show what they do on their own, a work or a place
  // at a time.
  homeMapShows: (title: string) => `What ${title} builds on and leads into`,
  homeGlobeFollows: (title: string, n: number) =>
    `Where ${title} takes place: ${n} ${n === 1 ? "place" : "places"}`,
  homeGlobeShows: (place: string, n: number) =>
    `${place}: where ${n} ${n === 1 ? "work is" : "works are"} set`,
  homeMarkMany: "Mark several",
  homeBuildsOn: "Builds on",
  homeStandalone: "Stands on its own: nothing to watch first.",
  homeNoPrereq: "Nothing first",
  charactersHint: "Pick a face for their works · drag for other Earths",
  charactersMost: (n: number) => `Characters, most works first · ${n}`,
  charactersEarths: "Every Earth, most people first",
  peopleCount: (n: number) => `${n} ${n === 1 ? "person" : "people"}`,
  peopleOn: (earth: string) => `The people of ${earth}`,
  metOf: (met: number, of: number) => `Met ${met} of ${of}`,
  teamShort: {
    avengers: "Avengers",
    guardians: "Guardians",
    "spider-man": "Spider-Man",
    street: "The streets",
    shield: "S.H.I.E.L.D.",
    wakanda: "Wakanda",
    eternals: "Eternals",
  } as Record<Team, string>,
  threadLabel: (a: string, b: string, n: number, works: string) =>
    `${n} crossed between ${a} and ${b}, in ${works}`,
  placesHint: "Pick a pin for the works set there",
  placesIndex: "Every place, most works first",
  placesWorks: (n: number) => `Works with a place · ${n}`,
  homeLeadsShort: (n: number) => `${n} after`,
  homeLeadsTo: (n: number) => `Leads into ${n} more ${n === 1 ? "work" : "works"}`,
  homeNext: "Up next",
  homeTimeLeft: "Time left",
  homeCaughtUp: "You've seen everything that's out.",
  homeOpen: "Open",
  homeDetails: "Details",
  worksHere: (place: string) => `Works set in ${place}`,
  fictionalPlace: "Fictional",
  placesScale: "Scale",
  scaleEarth: "Earth",
  scaleSpace: "Space",
  crossedTo: (earth: string, title: string) => `To ${earth} in ${title}`,
  team: {
    avengers: "The Avengers and around them",
    guardians: "The Guardians and the cosmos",
    "spider-man": "The MCU's Spider-Man",
    street: "Hell's Kitchen and the streets",
    shield: "S.H.I.E.L.D. and its agents",
    wakanda: "Wakanda and its people",
    eternals: "The Eternals and the Celestials",
  } as Record<Team, string>,
  // Whose world each Earth is, under its number.
  earthHome: {
    "616": "The MCU's main universe, the Sacred Timeline",
    "10005": "Fox's X-Men universe",
    "96283": "Sam Raimi's Spider-Man trilogy",
    "120703": "Marc Webb's Amazing Spider-Man",
    "688": "Sony's Spider-Man Universe",
    "1610": "Miles Morales' home",
    "65": "Spider-Gwen's Earth",
    "42": "No Spider-Man: the Prowler Miles' Earth",
    "838": "The Illuminati's Earth",
    "828": "The Fantastic Four's retro future",
    "26320": "Blade's trilogy (1998–2004)",
    "701306": "Daredevil (2003) and Elektra",
    "121698": "Fox's Fantastic Four (2005–07)",
    "86445": "Another 616: Your Friendly Neighborhood Spider-Man",
    "89521": "The zombie-ridden world",
    "616B": "Peter B. Parker's Earth",
    "8311": "Spider-Ham's cartoon world",
    "14512": "Peni Parker's near future",
    "90214": "Spider-Man Noir's 1930s",
    "928": "Nueva York, 2099: the Spider-Society's home",
    "138": "Spider-Punk's London",
    "50101": "Mumbattan, Spider-Man India's home",
    "1218": "Our world, the real one",
    tva: "Outside time: the Time Variance Authority",
  } as Partial<Record<EarthId, string>>,
  orderLabel: "Order",
  watchBefore: (title: string) => `Before ${title}`,
  backTo: (title: string) => `Back to ${title}`,
  hideWatchFirst: "Hide what to watch first",
  showCast: (title: string) => `Show the characters in ${title}`,
  hideCast: "Hide the characters",
  // Map
  phase: (n: number) => `Phase ${n}`,
  saga: (saga: Saga) =>
    ({
      infinity: "The Infinity Saga",
      multiverse: "The Multiverse Saga",
      mutant: "The Mutant Saga",
    })[saga],
  decade: (decade: number) => `${decade}s`,
  workCount: (n: number) => `${n} ${n === 1 ? "work" : "works"}`,
  clearSelection: "Clear selection",
  characters: "Characters",
  charactersIn: (title: string) => `The characters in ${title}`,
  character: "Character",
  cameo: "Cameo",
  excelsior: "Excelsior!",
  stanLee:
    "Co-creator of many of Marvel's heroes, here in the real world. He turns up in a cameo in almost every work.",
  appearsIn: (n: number) => `In ${n} works`,
  collapseCard: "Smaller card",
  expandCard: "Larger card",
  shareProgress: "Share your progress",
  share: "Share",
  shareWork: (title: string) => `Share ${title}`,
  postOnX: "Post on X",
  copyLink: "Copy link",
  workShareText: (title: string, before: number) =>
    before > 0
      ? `${before} ${before === 1 ? "work" : "works"} to watch before ${title}`
      : `${title}: you can start right here`,
  shareHashtags: "Marvel,MCU",
  progressShareText: (watched: number, total: number, percent: number, time: string) =>
    `I've watched ${watched} of the ${total} Marvel works out so far (${percent}%, ${time}).`,
  copied: "Copied",
  saveImage: "Save image",
  copyImage: "Copy image",
  copyText: "Copy text",
  showDetails: (title: string) => `Show what to watch before ${title}`,
  watchFirst: "Watch first",
  // The card's two fold-outs, named beside their counts.
  tabWatchFirst: "Watch first",
  tabCast: "Cast",
  watchFirstCount: (n: number) => `${n} ${n === 1 ? "work" : "works"}, in order`,
  startHere: "Start here",
  duration: (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ""}` : `${m}m`;
  },
  episodes: (n: number) => `${n} episodes`,
  totalTime: (duration: string, missing: number) =>
    `${duration} in all${missing > 0 ? ` (${missing} not yet known)` : ""}`,
  timeLeft: (duration: string) => `${duration} left`,
  progress: "Your watching",
  progressNote: "Counting what's out",
  statWatched: "Watched",
  statTime: "Time watched",
  statShare: "Progress",
  worksOf: (watched: number, total: number) => `${watched} of ${total}`,
  byPhase: "The MCU by phase",
  byFranchise: "By franchise",
  nothingWatched: "Mark works as watched from their cards, or a whole list at once.",
  markAll: "Mark all watched",
  unmarkAll: "Unmark all",
  select: "Select",
  selectAll: "Select all",
  deselectAll: "Deselect all",
  selectStop: "Stop picking",
  selectWorks: "Pick works to mark",
  selectedCount: (n: number) => `${n} selected`,
  selectHint: "Tap works to pick them",
  markSelected: "Watched",
  unmarkSelected: "Unwatched",
  watched: "Watched",
  markWatched: (title: string) => `Mark ${title} as watched`,
  watchedSuffix: " (watched)",
  routes: "Routes",
  routesIntro: "Short paths through one storyline, in watch order.",
  routeCount: (n: number) => `${n} ${n === 1 ? "work" : "works"}`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fitToView: "Fit to view",
  // About
  about: "About",
  aboutTitle: "TVA",
  aboutExpansion: "Timeline Viewing Assistant",
  aboutLead:
    "An unofficial, fan-made map of how Marvel films and series connect, to help decide what to watch before what.",
  aboutData: "Data",
  aboutDataBody:
    "Release dates, posters and running times come from TMDB; where each work streams in Japan comes from JustWatch, via TMDB. Character pictures come from the Marvel Database (marvel.fandom.com), and where it has none, the actor's photo from TMDB. Connections between works and Earth designations are compiled by hand; Earth numbers not stated on screen follow the Marvel Database.",
  aboutOffMap: "Not on the map",
  aboutOffMapBody:
    "A work outside the MCU is on the map only when a line ties it in, and announced works wait for a title and a year. These are left off for now, each with what would bring it in.",
  offMapShow: (n: number) => `Show the ${n} left off`,
  offMapHide: "Hide the list",
  offMapReason: {
    unlinked: "No line to the MCU",
    undated: "No title or year yet",
    unconfirmed: "Not yet confirmed",
    extra: "Extras",
  } as Record<OffMapReason, string>,
  offMapRemoved: "Was on the map",
  aboutSupport: "Support",
  aboutSupportBody:
    "TVA is free, with no ads. If you'd like to support it, a coffee goes toward keeping it up to date.",
  aboutRights: "Rights",
  aboutRightsBody:
    "This is a fan project, not affiliated with or endorsed by Marvel, Disney, Sony Pictures, Netflix, or 20th Century Studios; TVA here stands for Timeline Viewing Assistant. Titles, characters, and logos are trademarks of their owners; posters are © their respective studios and are shown via TMDB to identify each work.",
  aboutLicenseBody:
    "The source code is released under the MIT License. It does not cover the titles, posters, or trademarks above.",
  viewOnGitHub: "View on GitHub",
  close: "Close",
};

export type Messages = typeof en;
// The messages that are plain strings, for tables of keys to show.
export type MessageKey = {
  [K in keyof Messages]: Messages[K] extends string ? K : never;
}[keyof Messages];

const ja: Messages = {
  search: "検索",
  loading: "読み込み中",
  palette: "コマンド",
  palettePlaceholder: "コマンドか作品名を入力",
  noMatches: "見つかりません",
  viewLabel: (mode) => `表示: ${mode}`,
  viewButton: "表示",
  pagesButton: "ページ",
  pagesLabel: (page) => `ページ: ${page}`,
  brandTagline: "マーベル作品の視聴順マップ（非公式）",
  brandHome: "TVA：ホーム",
  modeRecommended: "おすすめ順",
  modeConnections: "つながり",
  modeRelease: "公開順",
  modeChronology: "時系列",
  upcoming: "公開予定",
  today: "今日",
  yearOnly: "未定",
  mediumMovie: "映画",
  mediumSeries: "ドラマ",
  mediumAnimation: "アニメ",
  menu: "メニュー",
  filtered: "絞り込み中",
  menuWatching: "視聴",
  menuSettings: "設定",
  menuApp: "アプリ",
  filterSection: "絞り込み",
  linesPage: "線の見方",
  howToUse: "使い方",
  howViews: "見せ方",
  howViewHints: {
    home: "いまの状況。観た作品、次に観る作品、これからの公開予定。",
    works:
      "全作品を、つながりのマップか一覧で。並び順はおすすめ・公開順・時系列から選べます。作品を選ぶと前後の作品が光ります。",
    characters: "どのアースに誰がいるか。選ぶとその人の出演作をたどれます。",
    places: "物語の舞台を地球儀で。場所を選ぶと、そこが舞台の作品が分かります。",
    records: "観た作品の記録。どこまで観たか、フェーズやシリーズ別の進み具合、シェア用の画像。",
  },
  howRoutes: "おすすめのルート",
  howTips: "ヒント",
  howTipList: [
    "/ で検索、⌘K（Ctrl+K）ですべてのコマンドを呼び出せます。",
    "作品のカードの ☰ で先に観る作品、👥 で登場キャラクター、目のボタンで観た記録をつけられます。",
    "マップはピンチやスクロールで拡大・縮小、ドラッグで移動できます。",
  ],
  media: "作品",
  groupBy: "グループ分け",
  franchise: "フランチャイズ",
  factMedium: "種類",
  factReleased: "公開",
  factComing: "公開予定",
  inDays: (n) => (n === 1 ? "明日" : `あと${n}日`),
  outToday: "今日公開",
  factRuntime: "時間",
  streaming: "配信",
  streamingOn: (services) => `${services} で見放題（TMDB を開く）`,
  earth: "アース",
  linePrerequisite: "先に観る作品",
  linePrerequisiteDetail: "物語や人物の話がそのまま続く",
  lineReference: "参照のみ",
  lineReferenceDetail: "登場・言及のみ。観なくても追える",
  language: "言語",
  nodeArt: "作品の表示",
  artPoster: "ポスター",
  artLogo: "タイトル",
  show: "グループ",
  showAll: "すべて表示",
  mcuPhases: "MCU のフェーズ",
  showAllPhases: "すべて表示（フェーズ）",
  groupsShown: (shown, total) => `${shown} / ${total}`,
  showOnlyHint: "長押し・右クリックでそれだけ表示",
  displayLabel: "見せ方",
  displayMap: "マップ",
  displayList: "リスト",
  displayTiles: "タイル",
  displayCharacters: "キャラクター",
  displayPlaces: "舞台",
  displayRecords: "記録",
  recordsAll: (watched, total) => `すべての作品 · ${total}本中 ${watched}本 観た`,
  homeOpenRecords: "記録を見る",
  recordsMet: (n, total) => `出会ったキャラクター · ${n} / ${total}`,
  recordsVisited: (n) => `訪れた舞台 · ${n}か所`,
  recordsOnGlobe: "地球儀で見る",
  recordsInSpace: (n) => `宇宙の${n}か所も`,
  shareMet: (characters, places) =>
    `出会ったキャラクター ${characters}人 · 訪れた舞台 ${places}か所`,
  recordsStartWith: (title) => `${title} から観はじめる`,
  displayHome: "ホーム",
  displayWorks: "作品",
  layoutLabel: "表示形式",
  homeMarked: (title) => `「${title}」を観たに記録しました`,
  undo: "取り消す",
  routeWatched: (watched, total) => `${watched}/${total} 観た`,
  homeJourney: "あなたのタイムライン",
  homeAllWorks: (out, coming) => `公開済み ${out} · 公開予定 ${coming}`,
  homeRailCount: (at, total) => `おすすめ順 ${at} / ${total}`,
  homeWatchedOut: "観た / 公開済み",
  homeThen: "その次",
  homeYears: "公開年ごと",
  homeCast: "次の作品の登場人物",
  homeOpenMap: "つながりマップを開く",
  homeOpenPlaces: "舞台の地球儀を開く",
  homeMapShows: (title) => `「${title}」の前後につながる作品`,
  homeGlobeFollows: (title, n) => `「${title}」の舞台：${n}か所`,
  homeGlobeShows: (place, n) => `${place}：${n}作品の舞台`,
  homeMarkMany: "まとめて記録",
  homeBuildsOn: "前提になる作品",
  homeStandalone: "前提なしで楽しめます。",
  homeNoPrereq: "前提なし",
  charactersHint: "顔を選ぶと出演作 · ドラッグで他のアースへ",
  charactersMost: (n) => `出演作の多いキャラクター · ${n}`,
  charactersEarths: "すべてのアース（人数の多い順）",
  peopleCount: (n) => `${n}人`,
  peopleOn: (earth) => `${earth}の人々`,
  metOf: (met, of) => `${of}人中${met}人に会った`,
  teamShort: {
    avengers: "アベンジャーズ",
    guardians: "ガーディアンズ",
    "spider-man": "スパイダーマン",
    street: "ストリート",
    shield: "S.H.I.E.L.D.",
    wakanda: "ワカンダ",
    eternals: "エターナルズ",
  },
  threadLabel: (a, b, n, works) => `${works}で${a}と${b}の間を${n}人が行き来`,
  placesHint: "ピンを選ぶと、そこが舞台の作品が出ます",
  placesIndex: "すべての舞台（作品の多い順）",
  placesWorks: (n) => `舞台のある作品 · ${n}`,
  homeLeadsShort: (n) => `${n}作品へ`,
  homeLeadsTo: (n) => `この先 ${n}作品につながる`,
  homeNext: "次に観る",
  homeTimeLeft: "残り時間",
  homeCaughtUp: "公開済みの作品はすべて観ました。",
  homeOpen: "開く",
  homeDetails: "詳しく",
  worksHere: (place) => `${place}が舞台の作品`,
  fictionalPlace: "架空",
  placesScale: "範囲",
  scaleEarth: "地球",
  scaleSpace: "宇宙",
  crossedTo: (earth, title) => `${title}で${earth}へ`,
  team: {
    avengers: "アベンジャーズとその周辺",
    guardians: "ガーディアンズと宇宙",
    "spider-man": "MCUのスパイダーマン",
    street: "ヘルズ・キッチンと街の物語",
    shield: "S.H.I.E.L.D.とエージェントたち",
    wakanda: "ワカンダとその人々",
    eternals: "エターナルズとセレスティアルズ",
  },
  earthHome: {
    "616": "MCUのメインの宇宙（神聖時間軸）",
    "10005": "Fox版X-MENの世界",
    "96283": "サム・ライミ版スパイダーマンの世界",
    "120703": "マーク・ウェブ版スパイダーマンの世界",
    "688": "ソニーズ・スパイダーマン・ユニバース",
    "1610": "マイルス・モラレスの故郷",
    "65": "スパイダー・グウェンの世界",
    "42": "スパイダーマンのいない世界",
    "838": "イルミナティの世界",
    "828": "ファンタスティック4のレトロフューチャー",
    "26320": "ブレイド三部作の世界",
    "701306": "デアデビル（2003）・エレクトラの世界",
    "121698": "Fox版ファンタスティック・フォーの世界",
    "86445": "もう一つの616（フレンドリー・ネイバーフッド）",
    "89521": "ゾンビに覆われた世界",
    "616B": "ピーター・B・パーカーの世界",
    "8311": "スパイダー・ハムのカートゥーン世界",
    "14512": "ペニー・パーカーの近未来",
    "90214": "1930年代ノワールの世界",
    "928": "2099年のヌエバヨーク（スパイダー・ソサエティ）",
    "138": "スパイダー・パンクのロンドン",
    "50101": "ムンバッタン（スパイダーマン・インディア）",
    "1218": "私たちの現実世界",
    tva: "時間の外（時間変異取締局）",
  },
  orderLabel: "並び順",
  watchBefore: (title) => `${title}の前に観る作品`,
  backTo: (title) => `${title}に戻る`,
  hideWatchFirst: "先に観る作品を閉じる",
  showCast: (title) => `${title} の登場キャラクターを表示`,
  hideCast: "登場キャラクターを閉じる",
  phase: (n) => `フェーズ${n}`,
  saga: (saga) =>
    ({
      infinity: "インフィニティ・サーガ",
      multiverse: "マルチバース・サーガ",
      mutant: "ミュータント・サーガ",
    })[saga],
  decade: (decade) => `${decade}年代`,
  workCount: (n) => `${n}作品`,
  clearSelection: "選択を解除",
  characters: "キャラクター",
  charactersIn: (title) => `${title} の登場キャラクター`,
  character: "キャラクター",
  cameo: "カメオ",
  excelsior: "Excelsior!",
  stanLee:
    "マーベルの多くのヒーローの生みの親。ここ現実世界の住人で、ほぼすべての作品にカメオ出演しています。",
  appearsIn: (n) => `${n}作品に登場`,
  collapseCard: "カードを小さくする",
  expandCard: "カードを大きくする",
  shareProgress: "視聴記録を共有",
  share: "共有",
  shareWork: (title) => `${title} を共有`,
  postOnX: "X でポスト",
  copyLink: "リンクをコピー",
  workShareText: (title, before) =>
    before > 0 ? `「${title}」の前に観ておきたい${before}作品` : `「${title}」はここから観られます`,
  shareHashtags: "マーベル,MCU",
  progressShareText: (watched, total, percent, time) =>
    `マーベル作品 公開済み${total}本中 ${watched}本を観ました（${percent}%・${time}）`,
  copied: "コピーしました",
  saveImage: "画像を保存",
  copyImage: "画像をコピー",
  copyText: "文面をコピー",
  showDetails: (title) => `${title} の前に観る作品を表示`,
  watchFirst: "先に観る作品",
  tabWatchFirst: "先に観る",
  tabCast: "出演",
  watchFirstCount: (n) => `観る順に ${n} 作品`,
  startHere: "ここから観られます",
  duration: (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}時間${m > 0 ? `${m}分` : ""}` : `${m}分`;
  },
  episodes: (n) => `全${n}話`,
  totalTime: (duration, missing) =>
    `計 ${duration}${missing > 0 ? `（${missing}作品は未定）` : ""}`,
  timeLeft: (duration) => `残り ${duration}`,
  progress: "視聴記録",
  progressNote: "公開済みの作品で集計",
  statWatched: "観た作品",
  statTime: "観た時間",
  statShare: "進み具合",
  worksOf: (watched, total) => `${watched} / ${total}`,
  byPhase: "MCU フェーズ別",
  byFranchise: "フランチャイズ別",
  nothingWatched: "作品カードの「観た」か、リストの「すべて観た」で記録できます。",
  markAll: "すべて観た",
  unmarkAll: "すべて解除",
  select: "選択",
  selectAll: "すべて選択",
  deselectAll: "選択を解除",
  selectStop: "選択をやめる",
  selectWorks: "作品を選んでまとめて記録",
  selectedCount: (n) => `${n}件を選択中`,
  selectHint: "作品をタップして選択",
  markSelected: "観た",
  unmarkSelected: "未視聴",
  watched: "観た",
  markWatched: (title) => `${title} を観たことにする`,
  watchedSuffix: "（観た）",
  routes: "視聴ルート",
  routesIntro: "ひとつの物語だけを追う、短めのルート。観る順に並んでいます。",
  routeCount: (n) => `${n}作品`,
  zoomIn: "拡大",
  zoomOut: "縮小",
  fitToView: "全体を表示",
  about: "このサイトについて",
  aboutTitle: "TVA",
  aboutExpansion: "Timeline Viewing Assistant",
  aboutLead:
    "マーベルの映画・ドラマのつながりを1枚にまとめた、ファンによる非公式マップです。どの作品の前に何を観ればいいかを確かめられます。",
  aboutData: "データ",
  aboutDataBody:
    "公開日・ポスター・上映時間は TMDB から、日本での配信情報は TMDB 経由で JustWatch から取得しています。キャラクターの画像は Marvel Database（marvel.fandom.com）から、ないものは TMDB の俳優写真を使っています。作品同士のつながりとアース番号は手作業でまとめたもので、作中で明示されていないアース番号は Marvel Database に従っています。",
  aboutOffMap: "マップにない作品",
  aboutOffMapBody:
    "MCU 以外の作品は、MCU とつながる場合だけ載せています。発表済みの作品は、タイトルと公開年が決まってから載せます。いま載せていない作品と、載せる条件の一覧です。",
  offMapShow: (n) => `${n}件を表示`,
  offMapHide: "一覧を閉じる",
  offMapReason: {
    unlinked: "MCU とつながらない",
    undated: "タイトル・公開年が未定",
    unconfirmed: "公式に未確認",
    extra: "補足的な短編",
  },
  offMapRemoved: "以前は掲載",
  aboutSupport: "応援",
  aboutSupportBody:
    "TVA は無料・広告なしで公開しています。応援してもらえると、作品データを最新に保つ励みになります。",
  aboutRights: "権利表記",
  aboutRightsBody:
    "本サイトはファンによる非公式プロジェクトで、Marvel、Disney、Sony Pictures、Netflix、20th Century Studios とは関係がなく、承認も受けていません。サイト名の TVA は Timeline Viewing Assistant の略です。作品名・キャラクター・ロゴは各権利者の商標です。ポスターの著作権は各スタジオに帰属し、作品を識別するために TMDB 経由で表示しています。",
  aboutLicenseBody:
    "ソースコードは MIT License で公開しています。上記の作品名・ポスター・商標はライセンスの対象外です。",
  viewOnGitHub: "GitHub で見る",
  close: "閉じる",
};

const MESSAGES: Record<Locale, Messages> = { en, ja };

// Franchise and Earth names: proper names stay as they are; descriptive ones
// are translated.
const FRANCHISE_JA: Record<Franchise, string> = {
  mcu: "MCU",
  defenders: "ディフェンダーズ・サーガ",
  "marvel-tv": "マーベル・テレビジョン",
  "x-men": "X-MEN（FOX）",
  legacy: "旧作マーベル",
  "spider-man-legacy": "旧スパイダーマン",
  ssu: "SSU",
  "spider-verse": "スパイダーバース",
};

function earthLabelJa(earth: EarthId): string {
  if (earth === "multiverse") return "マルチバース";
  if (earth === "tva") return "TVA";
  return `アース${earth}`;
}

// The language a link names (`/ja`, `/en`), if any.
export function pathLocale(pathname: string): Locale | null {
  const match = /^\/(ja|en)(?:\.html|\/|$)/.exec(pathname);
  return match ? (match[1] as Locale) : null;
}

// The viewer's last choice; else, on a first visit, the language of the
// link they came by, then the browser's.
function detectLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ja") return saved;
  } catch {
    // Storage blocked: fall through to the link's or the browser's language.
  }
  return (
    pathLocale(window.location.pathname) ??
    (navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en")
  );
}

interface I18n {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
  titleOf: (work: WorkNode) => string;
  franchiseLabel: (franchise: Franchise) => string;
  earthLabel: (earth: EarthId) => string;
  // A group card's label: a franchise or an Earth key.
  groupLabel: (by: "franchise" | "earth", key: string) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered, but still applied for this visit.
    }
  };

  const franchiseLabel = (f: Franchise) =>
    locale === "ja" ? FRANCHISE_JA[f] : FRANCHISE_META[f].label;
  const earthLabel = (e: EarthId) => (locale === "ja" ? earthLabelJa(e) : EARTH_META[e].label);

  const value: I18n = {
    locale,
    setLocale,
    t: MESSAGES[locale],
    titleOf: (work) => (locale === "ja" ? work.titleJa : work.title),
    franchiseLabel,
    earthLabel,
    groupLabel: (by, key) =>
      by === "franchise" ? franchiseLabel(key as Franchise) : earthLabel(key as EarthId),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const i18n = useContext(I18nContext);
  if (!i18n) throw new Error("useI18n needs an <I18nProvider>");
  return i18n;
}
