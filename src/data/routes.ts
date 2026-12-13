// Short themed paths through the map, for viewers who want one storyline
// rather than everything. A route lists its works, or names a goal and takes
// the goal's direct prerequisites, or both: the works listed, leading to the
// goal. Either way the app puts them in watch order (see `routeWorks`).
export interface Route {
  id: string;
  title: string;
  titleJa: string;
  summary: string;
  summaryJa: string;
  works?: string[];
  // The work it leads to, its last: with no works listed, the route is the
  // goal plus only what it builds on directly.
  goal?: string;
}

export const ROUTES: Route[] = [
  {
    id: "doomsday-direct",
    title: "Straight to Doomsday",
    titleJa: "ドゥームズデイ直行ルート",
    summary: "Avengers: Doomsday and only what nearly every guide to it agrees on.",
    summaryJa:
      "『アベンジャーズ／ドゥームズデイ』と、予習ガイドのほとんどが共通して挙げる作品だけ。",
    // Disney+'s own countdown (15 titles) and the guides to it (9to5Marvel,
    // Rotten Tomatoes, Inverse, JustWatch, Cinema Today, as of December
    // 2026) differ at the edges: these are the ones at least five of the
    // six name. Next most named: Infinity War, The Avengers, X-Men and X2,
    // Shang-Chi, Wakanda Forever.
    works: [
      "avengers-endgame",
      "loki-s1",
      "loki-s2",
      "spider-man-no-way-home",
      "doctor-strange-multiverse-of-madness",
      "deadpool-and-wolverine",
      "thunderbolts",
      "fantastic-four-first-steps",
    ],
    goal: "avengers-doomsday",
  },
  {
    id: "avengers",
    title: "The Avengers",
    titleJa: "アベンジャーズ",
    summary: "The team-up films alone, from the first assembly to the Multiverse Saga.",
    summaryJa: "チームが集う映画だけを。最初の結成からマルチバース・サーガまで。",
    works: [
      "avengers",
      "avengers-age-of-ultron",
      "captain-america-civil-war",
      "avengers-infinity-war",
      "avengers-endgame",
      "avengers-doomsday",
      "avengers-secret-wars",
    ],
  },
  {
    id: "infinity-stones",
    title: "The Infinity Stones",
    titleJa: "インフィニティ・ストーン",
    summary: "The six stones, one by one, until Thanos gathers them.",
    summaryJa: "6つのストーンを1つずつ追って、サノスが揃えるまで。",
    works: [
      "captain-america-first-avenger",
      "captain-marvel",
      "avengers",
      "thor-dark-world",
      "guardians-of-the-galaxy",
      "avengers-age-of-ultron",
      "doctor-strange",
      "thor-ragnarok",
      "avengers-infinity-war",
      "avengers-endgame",
    ],
  },
  {
    id: "guardians",
    title: "Guardians of the Galaxy",
    titleJa: "ガーディアンズ・オブ・ギャラクシー",
    summary: "Star-Lord's crew, from Xandar to their last mission together.",
    summaryJa: "スター・ロードの一味。ザンダーから最後の任務まで。",
    works: [
      "guardians-of-the-galaxy",
      "guardians-of-the-galaxy-vol-2",
      "avengers-infinity-war",
      "avengers-endgame",
      "thor-love-and-thunder",
      "guardians-of-the-galaxy-holiday-special",
      "guardians-of-the-galaxy-vol-3",
    ],
  },
  {
    id: "mcu-spider-man",
    title: "The MCU's Spider-Man",
    titleJa: "MCUのスパイダーマン",
    summary: "Tom Holland's Peter Parker, from Civil War to Brand New Day.",
    summaryJa: "トム・ホランド版ピーター・パーカー。シビル・ウォーからブランド・ニュー・デイまで。",
    works: [
      "captain-america-civil-war",
      "spider-man-homecoming",
      "avengers-infinity-war",
      "avengers-endgame",
      "spider-man-far-from-home",
      "spider-man-no-way-home",
      "spider-man-brand-new-day",
    ],
  },
  {
    id: "fox-x-men",
    title: "Fox's X-Men",
    titleJa: "FOX版X-MEN",
    summary: "The X-Men films from 2000 on, through Deadpool & Wolverine.",
    summaryJa: "2000年からのX-MEN映画シリーズ。『デッドプール＆ウルヴァリン』まで。",
    works: [
      "x-men",
      "x2",
      "x-men-last-stand",
      "x-men-origins-wolverine",
      "x-men-first-class",
      "the-wolverine",
      "x-men-days-of-future-past",
      "deadpool",
      "x-men-apocalypse",
      "logan",
      "deadpool-2",
      "dark-phoenix",
      "new-mutants",
      "deadpool-and-wolverine",
    ],
  },
  {
    id: "defenders",
    title: "The Defenders Saga",
    titleJa: "ディフェンダーズ・サーガ",
    summary: "Netflix's street-level heroes, on into Daredevil: Born Again.",
    summaryJa: "Netflixのストリートレベルのヒーローたち。『デアデビル：ボーン・アゲイン』へ。",
    works: [
      "daredevil-s1",
      "jessica-jones-s1",
      "daredevil-s2",
      "luke-cage-s1",
      "iron-fist-s1",
      "the-defenders",
      "the-punisher-s1",
      "jessica-jones-s2",
      "luke-cage-s2",
      "iron-fist-s2",
      "daredevil-s3",
      "the-punisher-s2",
      "jessica-jones-s3",
      "daredevil-born-again-s1",
    ],
  },
];
