import { EARTH_ORDER } from "@/lib/graph/groups";

import { earthsOf, type EarthId, WORKS } from "./works";

// Where each work's story takes place, compiled by hand: the places the
// story visits, not where it was filmed, each on the Earth it's on there.
// Not every work has its places yet. On Earth, a fictional place (Sokovia, Wakanda) sits roughly where the story puts it,
// and says so; off it (SPACE, below), worlds have no map, so they circle
// the globe in a ring. Other dimensions and realms are left out.
export interface Place {
  name: string;
  nameJa: string;
  lat: number;
  lon: number;
  fictional?: boolean;
  // [name, nameJa] of the country it's in, if real.
  country?: [string, string];
  // Which Earth the story is on there.
  earth: EarthId;
  // In a city with a map of its own: the city, and the place's name there.
  city?: CityId;
  area?: [string, string];
}

// The cities drawn close up, where works of several Earths crowd together.
// `view` is what their map first shows: west, south, east, north. Their
// shores are in shores.ts.
export const CITIES = {
  "new-york": {
    name: "New York",
    nameJa: "ニューヨーク",
    lat: 40.75,
    lon: -73.97,
    view: [-74.1, 40.56, -73.74, 40.84],
  },
  "san-francisco": {
    name: "San Francisco",
    nameJa: "サンフランシスコ",
    lat: 37.77,
    lon: -122.42,
    view: [-122.56, 37.7, -122.2, 37.96],
  },
} as const;
export type CityId = keyof typeof CITIES;
export const isCity = (value: string | null): value is CityId => !!value && value in CITIES;

// A place in one line: [name, nameJa, lat, lon, fictional?], and what only
// some have.
type Row = [string, string, number, number, boolean?, RowMore?];
interface RowMore {
  earth?: EarthId;
  city?: CityId;
  area?: [string, string];
}

// A row on an Earth other than its work's home.
const on = (earth: EarthId, [name, nameJa, lat, lon, fictional, more]: Row): Row => [
  name,
  nameJa,
  lat,
  lon,
  fictional,
  { ...more, earth },
];
// A part of New York, named in full off its own map.
const ny = (area: string, areaJa: string, lat: number, lon: number): Row => [
  `${area}, New York`,
  `ニューヨーク・${areaJa}`,
  lat,
  lon,
  undefined,
  { city: "new-york", area: [area, areaJa] },
];
// A place on San Francisco's map, known by its own name.
const bay = (name: string, nameJa: string, lat: number, lon: number): Row => [
  name,
  nameJa,
  lat,
  lon,
  undefined,
  { city: "san-francisco", area: [name, nameJa] },
];

const NY = {
  // Somewhere in Manhattan, where the story doesn't keep to one part.
  manhattan: ny("Manhattan", "マンハッタン", 40.789, -73.962),
  midtown: ny("Midtown", "ミッドタウン", 40.754, -73.981),
  hellsKitchen: ny("Hell's Kitchen", "ヘルズ・キッチン", 40.764, -73.993),
  greenwich: ny("Greenwich Village", "グリニッジ・ヴィレッジ", 40.733, -74.001),
  chinatown: ny("Chinatown", "チャイナタウン", 40.716, -73.996),
  harlem: ny("Harlem", "ハーレム", 40.811, -73.946),
  libertyIsland: ny("Liberty Island", "リバティ島（自由の女神）", 40.689, -74.045),
  brooklynBridge: ny("Brooklyn Bridge", "ブルックリン橋", 40.706, -73.997),
  williamsburgBridge: ny("Williamsburg Bridge", "ウィリアムズバーグ橋", 40.7135, -73.972),
  queensboroBridge: ny("Queensboro Bridge", "クイーンズボロ橋", 40.757, -73.954),
  brooklyn: ny("Brooklyn", "ブルックリン", 40.68, -73.94),
  coneyIsland: ny("Coney Island", "コニーアイランド", 40.575, -73.98),
  queens: ny("Queens", "クイーンズ", 40.73, -73.79),
  flushingMeadows: ny("Flushing Meadows", "フラッシング・メドウズ", 40.746, -73.845),
  jerseyCity: [
    "Jersey City, New Jersey",
    "ジャージーシティ（ニュージャージー）",
    40.72,
    -74.05,
    undefined,
    { city: "new-york", area: ["Jersey City", "ジャージーシティ"] },
  ],
} satisfies Record<string, Row>;

const SF = {
  sanFrancisco: bay("San Francisco", "サンフランシスコ", 37.77, -122.43),
  alcatraz: bay("Alcatraz", "アルカトラズ島", 37.827, -122.423),
  sanQuentin: bay("San Quentin", "サン・クエンティン", 37.939, -122.489),
  oakland: bay("Oakland", "オークランド", 37.804, -122.25),
} satisfies Record<string, Row>;

// Places that recur, written once.
const P = {
  malibu: ["Malibu", "マリブ", 34.03, -118.78],
  washington: ["Washington, D.C.", "ワシントンD.C.", 38.9, -77.03],
  london: ["London", "ロンドン", 51.51, -0.13],
  westchester: [
    "Westchester, New York (X-Mansion)",
    "ウェストチェスター（恵まれし子らの学園）",
    41.33,
    -73.6,
  ],
  alkaliLake: ["Alkali Lake, Canada", "アルカリ・レイク（カナダ）", 51.0, -115.5, true],
  poland: ["Poland (1944)", "ポーランド（1944年）", 50.03, 19.18],
  lasVegas: ["Las Vegas", "ラスベガス", 36.17, -115.14],
  moscow: ["Moscow", "モスクワ", 55.75, 37.62],
  paris: ["Paris", "パリ", 48.86, 2.35],
  cairo: ["Cairo", "カイロ", 30.04, 31.24],
  miami: ["Miami", "マイアミ", 25.77, -80.19],
  lagos: ["Lagos", "ラゴス", 6.52, 3.38],
  tokyo: ["Tokyo", "東京", 35.68, 139.69],
  berlin: ["Berlin", "ベルリン", 52.52, 13.4],
  prague: ["Prague", "プラハ", 50.08, 14.44],
  kamarTaj: ["Kathmandu (Kamar-Taj)", "カトマンズ（カマー・タージ）", 27.72, 85.32],
  northDakota: ["North Dakota", "ノースダコタ", 47.5, -100.5],
  wakanda: ["Wakanda", "ワカンダ", 1.0, 33.0, true],
  campLehigh: ["Camp Lehigh, New Jersey", "キャンプ・リーハイ（ニュージャージー）", 40.3, -74.5],
} satisfies Record<string, Row>;

const ROWS: Record<string, Row[]> = {
  "guardians-of-the-galaxy": [["Missouri (1988)", "ミズーリ（1988年）", 38.5, -92.5]],
  "guardians-of-the-galaxy-vol-2": [["Missouri (1980)", "ミズーリ（1980年）", 38.5, -92.5]],
  "thor-ragnarok": [
    ["Norway (Odin's cliff)", "ノルウェー（オーディンの崖）", 59.0, 6.0],
    NY.greenwich,
  ],
  "thor-love-and-thunder": [
    ["New Asgard, Norway", "ニュー・アスガルド（ノルウェー）", 59.27, 10.41],
  ],
  "the-marvels": [NY.jerseyCity],
  "iron-man": [P.malibu, ["Kunar, Afghanistan", "アフガニスタン・クナル", 34.9, 71.1]],
  "incredible-hulk": [
    ["Rio de Janeiro", "リオデジャネイロ", -22.99, -43.25],
    ["Culver University, Virginia", "カルヴァー大学（バージニア）", 37.5, -77.5],
    NY.harlem,
  ],
  "iron-man-2": [P.malibu, ["Monaco", "モナコ", 43.73, 7.42], NY.flushingMeadows, P.moscow],
  thor: [
    ["Puente Antiguo, New Mexico", "プエンテ・アンティーゴ（ニューメキシコ）", 34.5, -106.0, true],
  ],
  "captain-america-first-avenger": [
    NY.brooklyn,
    NY.midtown,
    ["Tønsberg, Norway", "トンスベルグ（ノルウェー）", 59.27, 10.41],
    P.london,
    ["The Alps (Hydra's base)", "アルプス（ヒドラの基地）", 47.3, 11.4],
    ["The Arctic", "北極圏", 76.0, -40.0],
  ],
  avengers: [
    NY.midtown,
    ["Stuttgart", "シュトゥットガルト", 48.78, 9.18],
    ["Kolkata", "コルカタ", 22.57, 88.36],
  ],
  "iron-man-3": [
    P.malibu,
    ["Bern (1999)", "ベルン（1999年）", 46.95, 7.45],
    ["Rose Hill, Tennessee", "ローズヒル（テネシー）", 36.2, -86.8],
    P.miami,
    P.washington,
  ],
  "thor-dark-world": [["Greenwich, London", "ロンドン・グリニッジ", 51.48, 0.0]],
  "captain-america-winter-soldier": [
    P.washington,
    P.campLehigh,
    ["The Indian Ocean (Lemurian Star)", "インド洋（レムリアン・スター号）", -10.0, 70.0],
  ],
  "avengers-age-of-ultron": [
    ["Sokovia", "ソコヴィア", 45.5, 22.5, true],
    ["Johannesburg", "ヨハネスブルグ", -26.2, 28.05],
    ["Seoul", "ソウル", 37.57, 126.98],
    NY.midtown,
  ],
  "ant-man": [
    SF.sanFrancisco,
    [
      "New Avengers Facility, upstate New York",
      "アベンジャーズ施設（ニューヨーク州北部）",
      41.9,
      -74.0,
    ],
  ],
  "captain-america-civil-war": [
    P.lagos,
    ["Vienna", "ウィーン", 48.21, 16.37],
    ["Bucharest", "ブカレスト", 44.43, 26.1],
    ["Leipzig/Halle Airport", "ライプツィヒ・ハレ空港", 51.42, 12.24],
    ["Siberia (Hydra facility)", "シベリア（ヒドラの施設）", 61.0, 99.0],
    NY.queens,
  ],
  "doctor-strange": [NY.greenwich, P.kamarTaj, P.london, ["Hong Kong", "香港", 22.32, 114.17]],
  "spider-man-homecoming": [NY.queens, P.washington, NY.coneyIsland],
  "black-panther": [P.wakanda, ["Busan", "釜山", 35.18, 129.08], SF.oakland, P.london],
  "avengers-infinity-war": [NY.greenwich, ["Edinburgh", "エディンバラ", 55.95, -3.19], P.wakanda],
  "captain-marvel": [["Los Angeles (1995)", "ロサンゼルス（1995年）", 34.05, -118.24]],
  "avengers-endgame": [
    NY.midtown,
    NY.greenwich,
    SF.sanFrancisco,
    ["New Asgard, Norway", "ニュー・アスガルド（ノルウェー）", 59.27, 10.41],
    P.tokyo,
    P.campLehigh,
  ],
  "spider-man-far-from-home": [
    ["Venice", "ヴェネツィア", 45.44, 12.32],
    P.prague,
    P.berlin,
    ["Broek op Langedijk, Netherlands", "ブルック・オプ・ランゲダイク（オランダ）", 52.68, 4.8],
    P.london,
    NY.queens,
    NY.midtown,
  ],
  "spider-man-no-way-home": [NY.queens, NY.midtown, NY.greenwich, NY.libertyIsland],
  "black-widow": [
    ["Ohio (1995)", "オハイオ（1995年）", 40.0, -83.0],
    ["Budapest", "ブダペスト", 47.5, 19.04],
    ["Norway (safe house)", "ノルウェー（隠れ家）", 61.0, 8.0],
  ],
  "shang-chi": [
    SF.sanFrancisco,
    ["Macau", "マカオ", 22.2, 113.54],
    ["Ta Lo", "ター・ロー", 25.0, 110.0, true],
  ],
  "ant-man-and-the-wasp": [SF.sanFrancisco],
  "doctor-strange-multiverse-of-madness": [NY.greenwich, P.kamarTaj, on("838", NY.greenwich)],
  "ant-man-quantumania": [SF.sanFrancisco],
  "falcon-and-winter-soldier": [
    ["Delacroix, Louisiana", "デラクロワ（ルイジアナ）", 29.76, -89.79],
    ["Munich", "ミュンヘン", 48.14, 11.58],
    ["Madripoor", "マドリプール", 1.5, 105.5, true],
    ["Riga", "リガ", 56.95, 24.1],
    NY.manhattan,
  ],
  hawkeye: [NY.midtown],
  "moon-knight": [P.london, P.cairo],
  "ms-marvel": [NY.jerseyCity, ["Karachi", "カラチ", 24.86, 67.0]],
  thunderbolts: [["Kuala Lumpur", "クアラルンプール", 3.14, 101.69], NY.midtown],
  "daredevil-born-again-s1": [NY.hellsKitchen],
  "daredevil-born-again-s2": [NY.hellsKitchen],

  "daredevil-s1": [NY.hellsKitchen],
  "daredevil-s2": [NY.hellsKitchen],
  "daredevil-s3": [NY.hellsKitchen],
  "jessica-jones-s1": [NY.hellsKitchen],
  "jessica-jones-s2": [NY.hellsKitchen],
  "jessica-jones-s3": [NY.hellsKitchen],
  "luke-cage-s1": [NY.harlem],
  "luke-cage-s2": [NY.harlem],
  "iron-fist-s1": [NY.chinatown, NY.midtown],
  "iron-fist-s2": [NY.chinatown],
  "the-defenders": [NY.hellsKitchen, NY.harlem, NY.chinatown],
  "the-punisher-s1": [NY.manhattan],
  "the-punisher-s2": [NY.manhattan],
  "agent-carter-s1": [NY.manhattan],

  // Fox's X-Men.
  "x-men": [P.poland, P.westchester, NY.libertyIsland],
  x2: [P.washington, P.westchester, ["Boston", "ボストン", 42.36, -71.06], P.alkaliLake],
  "x-men-last-stand": [P.westchester, SF.sanFrancisco, SF.alcatraz],
  "x-men-origins-wolverine": [
    P.lagos,
    ["New Orleans", "ニューオーリンズ", 29.95, -90.07],
    ["Three Mile Island, Pennsylvania", "スリーマイル島（ペンシルベニア）", 40.15, -76.72],
  ],
  "x-men-first-class": [
    P.poland,
    ["Geneva", "ジュネーブ", 46.2, 6.14],
    ["Villa Gesell", "ビジャ・ヘセル", -37.26, -56.97],
    ["Oxford", "オックスフォード", 51.75, -1.26],
    P.lasVegas,
    P.miami,
    P.moscow,
    P.westchester,
    ["Cuba", "キューバ", 22.0, -80.0],
  ],
  "x-men-days-of-future-past": [
    P.moscow,
    P.westchester,
    P.washington,
    P.paris,
    ["Saigon (1973)", "サイゴン（1973年）", 10.77, 106.7],
  ],
  "x-men-apocalypse": [
    P.cairo,
    P.berlin,
    ["Pruszków", "プルシュクフ", 52.17, 20.81],
    P.westchester,
    P.alkaliLake,
  ],
  "dark-phoenix": [P.westchester, NY.manhattan, P.paris],
  "the-wolverine": [
    ["Nagasaki (1945)", "長崎（1945年）", 32.75, 129.87],
    ["Yukon", "ユーコン", 60.72, -135.05],
    P.tokyo,
  ],
  logan: [
    ["El Paso", "エルパソ", 31.76, -106.49],
    ["Oklahoma City", "オクラホマシティ", 35.47, -97.52],
    P.northDakota,
  ],
  deadpool: [P.westchester],
  "deadpool-2": [P.westchester],
  "deadpool-and-wolverine": [P.northDakota, on("616", NY.midtown)],

  // The Spider-Men before the MCU's, and Sony's universe.
  "spider-man-2002": [NY.queens, NY.midtown, NY.queensboroBridge],
  "spider-man-2": [NY.midtown, NY.queens],
  "spider-man-3": [NY.midtown, NY.queens],
  "amazing-spider-man": [NY.queens, NY.midtown, NY.williamsburgBridge],
  "amazing-spider-man-2": [NY.queens, NY.midtown],
  venom: [SF.sanFrancisco],
  "venom-let-there-be-carnage": [SF.sanFrancisco, SF.sanQuentin],
  "venom-the-last-dance": [
    P.lasVegas,
    ["Area 51, Nevada", "エリア51（ネバダ）", 37.24, -115.81],
    NY.libertyIsland,
  ],
  morbius: [NY.manhattan],
  "madame-web": [["Peruvian Amazon", "ペルーのアマゾン", -10.0, -72.0], NY.manhattan],
  "kraven-the-hunter": [P.london],

  // Every Earth its own New York.
  "spider-man-into-the-spider-verse": [NY.brooklyn, NY.queens],
  "spider-man-across-the-spider-verse": [
    NY.brooklyn,
    on("42", NY.brooklyn),
    on("65", NY.manhattan),
    on("928", NY.manhattan),
    on("50101", ["Mumbattan", "ムンバッタン", 19.08, 72.88, true]),
  ],
  "your-friendly-neighborhood-spider-man-s1": [NY.queens],

  "fantastic-four-first-steps": [NY.midtown],
  "fantastic-four-2005": [NY.midtown, NY.brooklynBridge],
  "fantastic-four-rise-of-the-silver-surfer": [
    NY.midtown,
    ["Shanghai", "上海", 31.23, 121.47],
    P.london,
    ["Black Forest", "シュヴァルツヴァルト（黒い森）", 48.0, 8.2],
  ],
  "daredevil-2003": [NY.hellsKitchen],
  "blade-ii": [P.prague],
};

// The country each real place is in, [name, nameJa], to show beside it;
// none for fictional countries, seas and the poles.
const COUNTRIES = {
  USA: ["United States", "アメリカ"],
  NO: ["Norway", "ノルウェー"],
  AF: ["Afghanistan", "アフガニスタン"],
  BR: ["Brazil", "ブラジル"],
  MC: ["Monaco", "モナコ"],
  RU: ["Russia", "ロシア"],
  GB: ["United Kingdom", "イギリス"],
  DE: ["Germany", "ドイツ"],
  IN: ["India", "インド"],
  CH: ["Switzerland", "スイス"],
  ZA: ["South Africa", "南アフリカ"],
  KR: ["South Korea", "韓国"],
  NG: ["Nigeria", "ナイジェリア"],
  AT: ["Austria", "オーストリア"],
  RO: ["Romania", "ルーマニア"],
  NP: ["Nepal", "ネパール"],
  CN: ["China", "中国"],
  JP: ["Japan", "日本"],
  IT: ["Italy", "イタリア"],
  CZ: ["Czechia", "チェコ"],
  NL: ["Netherlands", "オランダ"],
  HU: ["Hungary", "ハンガリー"],
  LV: ["Latvia", "ラトビア"],
  EG: ["Egypt", "エジプト"],
  PK: ["Pakistan", "パキスタン"],
  MY: ["Malaysia", "マレーシア"],
  PL: ["Poland", "ポーランド"],
  AR: ["Argentina", "アルゼンチン"],
  CU: ["Cuba", "キューバ"],
  FR: ["France", "フランス"],
  VN: ["Vietnam", "ベトナム"],
  CA: ["Canada", "カナダ"],
  PE: ["Peru", "ペルー"],
} satisfies Record<string, [string, string]>;
const COUNTRY_OF: Record<string, keyof typeof COUNTRIES> = {
  "Missouri (1988)": "USA",
  "Missouri (1980)": "USA",
  "Norway (Odin's cliff)": "NO",
  "New Asgard, Norway": "NO",
  Malibu: "USA",
  "Kunar, Afghanistan": "AF",
  "Rio de Janeiro": "BR",
  "Culver University, Virginia": "USA",
  Monaco: "MC",
  Moscow: "RU",
  "Puente Antiguo, New Mexico": "USA",
  "T\u00f8nsberg, Norway": "NO",
  London: "GB",
  Stuttgart: "DE",
  Kolkata: "IN",
  "Bern (1999)": "CH",
  "Rose Hill, Tennessee": "USA",
  Miami: "USA",
  "Washington, D.C.": "USA",
  "Greenwich, London": "GB",
  "Camp Lehigh, New Jersey": "USA",
  Johannesburg: "ZA",
  Seoul: "KR",
  "New Avengers Facility, upstate New York": "USA",
  Lagos: "NG",
  Vienna: "AT",
  Bucharest: "RO",
  "Leipzig/Halle Airport": "DE",
  "Siberia (Hydra facility)": "RU",
  "Kathmandu (Kamar-Taj)": "NP",
  "Hong Kong": "CN",
  Busan: "KR",
  Edinburgh: "GB",
  "Los Angeles (1995)": "USA",
  Tokyo: "JP",
  Venice: "IT",
  Prague: "CZ",
  Berlin: "DE",
  "Broek op Langedijk, Netherlands": "NL",
  "Ohio (1995)": "USA",
  Budapest: "HU",
  "Norway (safe house)": "NO",
  Macau: "CN",
  "Westchester, New York (X-Mansion)": "USA",
  "Poland (1944)": "PL",
  "Las Vegas": "USA",
  Paris: "FR",
  Cairo: "EG",
  "North Dakota": "USA",
  "Delacroix, Louisiana": "USA",
  Munich: "DE",
  Riga: "LV",
  Karachi: "PK",
  "Kuala Lumpur": "MY",
  Boston: "USA",
  "New Orleans": "USA",
  "Three Mile Island, Pennsylvania": "USA",
  Geneva: "CH",
  "Villa Gesell": "AR",
  Oxford: "GB",
  Cuba: "CU",
  "Saigon (1973)": "VN",
  Pruszków: "PL",
  "Nagasaki (1945)": "JP",
  Yukon: "CA",
  "El Paso": "USA",
  "Oklahoma City": "USA",
  "Area 51, Nevada": "USA",
  "Peruvian Amazon": "PE",
  Shanghai: "CN",
  "Black Forest": "DE",
};

const HOME_EARTH = new Map(WORKS.map((work) => [work.id, earthsOf(work)[0]]));

export const PLACES: Record<string, Place[]> = Object.fromEntries(
  Object.entries(ROWS).map(([id, rows]) => [
    id,
    rows.map(([name, nameJa, lat, lon, fictional, more]): Place => {
      // Every city drawn close up is an American one.
      const code = more?.city ? "USA" : COUNTRY_OF[name];
      const country = code && COUNTRIES[code];
      const earth = more?.earth ?? HOME_EARTH.get(id)!;
      return { name, nameJa, lat, lon, fictional, country, ...more, earth };
    }),
  ]),
);

export const EARTH = "space:earth";

// Every place once, with the works set there: the same place in several
// works (New York, London) is one spot, on whichever Earths it's seen.
export interface Spot extends Omit<Place, "earth"> {
  key: string;
  // All of them, as they came out.
  works: string[];
  // The same works by the Earth they're on there, the MCU's first; a work
  // that sees the place on two Earths is under both.
  earths: Array<{ earth: EarthId; works: string[] }>;
}

// The Earths in the order the rest of the app has them, then those only
// crossed into.
const earthRank = (earth: EarthId) => {
  const at = EARTH_ORDER.indexOf(earth);
  return at < 0 ? EARTH_ORDER.length : at;
};
export const byEarthOrder = (a: EarthId, b: EarthId) => earthRank(a) - earthRank(b);

const RELEASED = new Map(WORKS.map((work) => [work.id, work.releaseDate]));
const byRelease = (a: string, b: string) => RELEASED.get(a)!.localeCompare(RELEASED.get(b)!);

function gather(spotOf: (place: Place) => Omit<Spot, "works" | "earths">): Spot[] {
  const byKey = new Map<string, Spot>();
  for (const [work, places] of Object.entries(PLACES)) {
    for (const place of places) {
      const at = spotOf(place);
      const spot = byKey.get(at.key) ?? { ...at, works: [], earths: [] };
      byKey.set(at.key, spot);
      if (!spot.works.includes(work)) spot.works.push(work);
      const here = spot.earths.find((e) => e.earth === place.earth);
      if (!here) spot.earths.push({ earth: place.earth, works: [work] });
      else if (!here.works.includes(work)) here.works.push(work);
    }
  }
  const spots = [...byKey.values()];
  for (const spot of spots) {
    spot.works.sort(byRelease);
    for (const here of spot.earths) here.works.sort(byRelease);
    spot.earths.sort((a, b) => byEarthOrder(a.earth, b.earth));
  }
  return spots;
}

const ownSpot = (place: Place) => ({
  ...place,
  key: `${place.lat},${place.lon},${place.name}`,
});

// Every place, a city's parts each on their own.
export const SPOTS: Spot[] = gather(ownSpot);

// The places as the globe has them: from that far a city with a map of its
// own is one pin, standing for everything on its map.
export const GLOBE_SPOTS: Spot[] = gather((place) => {
  if (!place.city) return ownSpot(place);
  const { name, nameJa, lat, lon } = CITIES[place.city];
  return {
    ...{ key: `city:${place.city}`, name, nameJa, lat, lon },
    ...{ country: COUNTRIES.USA as [string, string], city: place.city },
  };
});

export const citySpots = (city: CityId) => SPOTS.filter((spot) => spot.city === city);

// A work's places on the globe.
export const globeSpotsOf = (work: string) => GLOBE_SPOTS.filter((s) => s.works.includes(work));

// A spot as one Earth alone has it; null when nothing there is on it.
export function onEarth(spot: Spot, earth: EarthId): Spot | null {
  const here = spot.earths.find((e) => e.earth === earth);
  return here ? { ...spot, works: here.works, earths: [here] } : null;
}

// Worlds off Earth, each once: [name, nameJa, x, y], where x and y place it
// on a map of space from -1 to 1. Their real places are mostly unknown, so
// the map keeps only what the stories say of their relations: the Nine
// Realms round Earth on Yggdrasil, the Kree's worlds together, the Nova
// Empire's side of the galaxy where the Guardians roam, and the rest apart.
const WORLDS = {
  asgard: ["Asgard", "アスガルド", -0.42, -0.28],
  jotunheim: ["Jotunheim", "ヨトゥンヘイム", -0.7, -0.05],
  svartalfheim: ["Svartalfheim", "スヴァルトアルフヘイム", -0.58, 0.3],
  muspelheim: ["Muspelheim", "ムスペルヘイム", -0.22, 0.38],
  nidavellir: ["Nidavellir", "ニダベリア", -0.78, -0.42],
  sakaar: ["Sakaar", "サカール", -0.05, -0.78],
  xandar: ["Xandar", "ザンダー", 0.45, -0.05],
  morag: ["Morag", "モラグ", 0.3, -0.38],
  kyln: ["The Kyln", "キルン", 0.62, -0.32],
  knowhere: ["Knowhere", "ノーウェア", 0.68, 0.08],
  contraxia: ["Contraxia", "コントラクシア", 0.88, -0.12],
  berhert: ["Berhert", "バーハート", 0.82, 0.3],
  sovereign: ["Sovereign", "ソヴリン", 0.56, 0.42],
  ego: ["Ego's planet", "エゴの惑星", 0.95, 0.58],
  counterEarth: ["Counter-Earth", "カウンター・アース", 0.38, 0.66],
  orgocorp: ["Orgocorp", "オルゴコープ", 0.66, 0.78],
  hala: ["Hala", "ハラ", 0.12, 0.52],
  torfa: ["Torfa", "トーファ", -0.08, 0.72],
  tarnax: ["Tarnax IV", "ターナックスIV", 0.28, 0.88],
  aladna: ["Aladna", "アラドナ", -0.3, 0.86],
  titan: ["Titan", "タイタン", 0.18, -0.62],
  vormir: ["Vormir", "ヴォーミア", 0.5, -0.78],
  garden: ["The Garden", "ザ・ガーデン", 0.82, -0.6],
  omnipotence: ["Omnipotence City", "全能の神々の都", -0.62, -0.78],
} satisfies Record<string, [string, string, number, number]>;
type World = keyof typeof WORLDS;
// Earth, at the middle of the Nine Realms.
const EARTH_AT = { x: -0.38, y: 0.06 };
const SPACE_ROWS: Record<string, World[]> = {
  thor: ["asgard", "jotunheim"],
  avengers: ["asgard"],
  "thor-dark-world": ["asgard", "svartalfheim"],
  "guardians-of-the-galaxy": ["morag", "xandar", "kyln", "knowhere"],
  "guardians-of-the-galaxy-vol-2": ["sovereign", "berhert", "contraxia", "ego"],
  "thor-ragnarok": ["muspelheim", "asgard", "sakaar"],
  "avengers-infinity-war": ["knowhere", "vormir", "nidavellir", "titan"],
  "captain-marvel": ["hala", "torfa"],
  "avengers-endgame": ["garden", "morag", "vormir", "asgard"],
  "thor-love-and-thunder": ["omnipotence"],
  "guardians-of-the-galaxy-vol-3": ["knowhere", "orgocorp", "counterEarth"],
  "the-marvels": ["hala", "tarnax", "aladna"],
};

// A world, Earth among them, with the works set there and its place on
// the map of space.
export interface WorldSpot {
  key: string;
  name: string;
  nameJa: string;
  x: number;
  y: number;
  works: string[];
}
export const SPACE: WorldSpot[] = (() => {
  const byKey = new Map<World, WorldSpot>();
  for (const [work, worlds] of Object.entries(SPACE_ROWS)) {
    for (const world of worlds) {
      const [name, nameJa, x, y] = WORLDS[world];
      const spot = byKey.get(world) ?? { key: `space:${world}`, name, nameJa, x, y, works: [] };
      spot.works.push(work);
      byKey.set(world, spot);
    }
  }
  const earth: WorldSpot = {
    key: EARTH,
    name: "Earth",
    nameJa: "地球",
    ...EARTH_AT,
    works: Object.keys(PLACES),
  };
  return [earth, ...byKey.values()];
})();

// The worlds a work visits, Earth among them.
export const spaceOf = (work: string) => SPACE.filter((s) => s.works.includes(work));

// A place's name with its country, unless the name already says it:
// "Venice, Italy", "ヴェネツィア（イタリア）".
// A place's name in two parts, with no brackets: the main name (a city,
// "New York"), and under it its detail and country ("Greenwich Village ·
// United States"), either part left out where there's none.
export function placeParts(
  place: {
    name: string;
    nameJa: string;
    country?: readonly [string, string];
    city?: CityId;
    area?: readonly [string, string];
  },
  ja: boolean,
): { name: string; sub: string } {
  // A part of a city, shown on its city's map alone, goes by its own name.
  if (place.city && place.area) {
    const { name, nameJa } = CITIES[place.city];
    const area = place.area[ja ? 1 : 0];
    const city = ja ? nameJa : name;
    return { name: area, sub: area === city ? "" : city };
  }
  const full = ja ? place.nameJa : place.name;
  const [, main = full, detail] = /^(.+?)\s*[（(](.+)[）)]$/.exec(full) ?? [];
  const country = place.country?.[ja ? 1 : 0];
  const sub = [
    detail,
    country && !main.includes(country) && country !== detail ? country : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  return { name: main, sub };
}

export function placeLabel(place: Omit<Place, "earth">, ja: boolean) {
  const name = ja ? place.nameJa : place.name;
  const country = place.country?.[ja ? 1 : 0];
  if (!country || name.includes(country)) return name;
  return ja ? `${name}（${country}）` : `${name}, ${country}`;
}
