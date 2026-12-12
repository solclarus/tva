// Where each work's story takes place, compiled by hand: the places the
// story visits, not where it was filmed. MCU films only so far. On Earth, a
// fictional place (Sokovia, Wakanda) sits roughly where the story puts it,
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
}

// A place in one line: [name, nameJa, lat, lon, fictional?].
type Row = [string, string, number, number, boolean?];

// Places that recur, written once.
const P = {
  newYork: ["New York", "ニューヨーク", 40.75, -73.99],
  queens: ["Queens, New York", "ニューヨーク・クイーンズ", 40.73, -73.79],
  malibu: ["Malibu", "マリブ", 34.03, -118.78],
  washington: ["Washington, D.C.", "ワシントンD.C.", 38.9, -77.03],
  london: ["London", "ロンドン", 51.51, -0.13],
  sanFrancisco: ["San Francisco", "サンフランシスコ", 37.77, -122.42],
  wakanda: ["Wakanda", "ワカンダ", 1.0, 33.0, true],
  campLehigh: ["Camp Lehigh, New Jersey", "キャンプ・リーハイ（ニュージャージー）", 40.3, -74.5],
} satisfies Record<string, Row>;

const ROWS: Record<string, Row[]> = {
  "guardians-of-the-galaxy": [["Missouri (1988)", "ミズーリ（1988年）", 38.5, -92.5]],
  "guardians-of-the-galaxy-vol-2": [["Missouri (1980)", "ミズーリ（1980年）", 38.5, -92.5]],
  "thor-ragnarok": [
    ["Norway (Odin's cliff)", "ノルウェー（オーディンの崖）", 59.0, 6.0],
    [
      "Greenwich Village, New York (Sanctum)",
      "ニューヨーク・グリニッジ・ヴィレッジ（サンクタム）",
      40.73,
      -74.0,
    ],
  ],
  "thor-love-and-thunder": [
    ["New Asgard, Norway", "ニュー・アスガルド（ノルウェー）", 59.27, 10.41],
  ],
  "the-marvels": [
    ["Jersey City, New Jersey", "ジャージーシティ（ニュージャージー）", 40.72, -74.05],
  ],
  "iron-man": [P.malibu, ["Kunar, Afghanistan", "アフガニスタン・クナル", 34.9, 71.1]],
  "incredible-hulk": [
    ["Rio de Janeiro", "リオデジャネイロ", -22.99, -43.25],
    ["Culver University, Virginia", "カルヴァー大学（バージニア）", 37.5, -77.5],
    ["Harlem, New York", "ニューヨーク・ハーレム", 40.81, -73.95],
  ],
  "iron-man-2": [
    P.malibu,
    ["Monaco", "モナコ", 43.73, 7.42],
    [
      "Flushing Meadows, New York (Stark Expo)",
      "フラッシング・メドウズ（スターク・エキスポ）",
      40.75,
      -73.84,
    ],
    ["Moscow", "モスクワ", 55.75, 37.62],
  ],
  thor: [
    ["Puente Antiguo, New Mexico", "プエンテ・アンティーゴ（ニューメキシコ）", 34.5, -106.0, true],
  ],
  "captain-america-first-avenger": [
    ["Brooklyn, New York", "ニューヨーク・ブルックリン", 40.68, -73.94],
    ["Tønsberg, Norway", "トンスベルグ（ノルウェー）", 59.27, 10.41],
    P.london,
    ["The Alps (Hydra's base)", "アルプス（ヒドラの基地）", 47.3, 11.4],
    ["The Arctic", "北極圏", 76.0, -40.0],
  ],
  avengers: [
    P.newYork,
    ["Stuttgart", "シュトゥットガルト", 48.78, 9.18],
    ["Kolkata", "コルカタ", 22.57, 88.36],
  ],
  "iron-man-3": [
    P.malibu,
    ["Bern (1999)", "ベルン（1999年）", 46.95, 7.45],
    ["Rose Hill, Tennessee", "ローズヒル（テネシー）", 36.2, -86.8],
    ["Miami", "マイアミ", 25.77, -80.19],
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
    P.newYork,
  ],
  "ant-man": [
    P.sanFrancisco,
    [
      "New Avengers Facility, upstate New York",
      "アベンジャーズ施設（ニューヨーク州北部）",
      41.9,
      -74.0,
    ],
  ],
  "captain-america-civil-war": [
    ["Lagos", "ラゴス", 6.52, 3.38],
    ["Vienna", "ウィーン", 48.21, 16.37],
    ["Bucharest", "ブカレスト", 44.43, 26.1],
    ["Leipzig/Halle Airport", "ライプツィヒ・ハレ空港", 51.42, 12.24],
    ["Siberia (Hydra facility)", "シベリア（ヒドラの施設）", 61.0, 99.0],
    P.queens,
  ],
  "doctor-strange": [
    [
      "Greenwich Village, New York (Sanctum)",
      "ニューヨーク・グリニッジ・ヴィレッジ（サンクタム）",
      40.73,
      -74.0,
    ],
    ["Kathmandu (Kamar-Taj)", "カトマンズ（カマー・タージ）", 27.72, 85.32],
    P.london,
    ["Hong Kong", "香港", 22.32, 114.17],
  ],
  "spider-man-homecoming": [P.queens, P.washington],
  "black-panther": [
    P.wakanda,
    ["Busan", "釜山", 35.18, 129.08],
    ["Oakland", "オークランド", 37.8, -122.27],
    P.london,
  ],
  "avengers-infinity-war": [P.newYork, ["Edinburgh", "エディンバラ", 55.95, -3.19], P.wakanda],
  "captain-marvel": [["Los Angeles (1995)", "ロサンゼルス（1995年）", 34.05, -118.24]],
  "avengers-endgame": [
    P.newYork,
    ["New Asgard, Norway", "ニュー・アスガルド（ノルウェー）", 59.27, 10.41],
    ["Tokyo", "東京", 35.68, 139.69],
    P.campLehigh,
  ],
  "spider-man-far-from-home": [
    ["Venice", "ヴェネツィア", 45.44, 12.32],
    ["Prague", "プラハ", 50.08, 14.44],
    ["Berlin", "ベルリン", 52.52, 13.4],
    ["Broek op Langedijk, Netherlands", "ブルック・オプ・ランゲダイク（オランダ）", 52.68, 4.8],
    P.london,
    P.queens,
  ],
  "spider-man-no-way-home": [P.queens, P.newYork],
  "black-widow": [
    ["Ohio (1995)", "オハイオ（1995年）", 40.0, -83.0],
    ["Budapest", "ブダペスト", 47.5, 19.04],
    ["Norway (safe house)", "ノルウェー（隠れ家）", 61.0, 8.0],
  ],
  "shang-chi": [
    P.sanFrancisco,
    ["Macau", "マカオ", 22.2, 113.54],
    ["Ta Lo", "ター・ロー", 25.0, 110.0, true],
  ],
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
} satisfies Record<string, [string, string]>;
const COUNTRY_OF: Record<string, keyof typeof COUNTRIES> = {
  "Missouri (1988)": "USA",
  "Missouri (1980)": "USA",
  "Norway (Odin's cliff)": "NO",
  "Greenwich Village, New York (Sanctum)": "USA",
  "New Asgard, Norway": "NO",
  "Jersey City, New Jersey": "USA",
  Malibu: "USA",
  "Kunar, Afghanistan": "AF",
  "Rio de Janeiro": "BR",
  "Culver University, Virginia": "USA",
  "Harlem, New York": "USA",
  Monaco: "MC",
  "Flushing Meadows, New York (Stark Expo)": "USA",
  Moscow: "RU",
  "Puente Antiguo, New Mexico": "USA",
  "Brooklyn, New York": "USA",
  "T\u00f8nsberg, Norway": "NO",
  London: "GB",
  "New York": "USA",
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
  "San Francisco": "USA",
  "New Avengers Facility, upstate New York": "USA",
  Lagos: "NG",
  Vienna: "AT",
  Bucharest: "RO",
  "Leipzig/Halle Airport": "DE",
  "Siberia (Hydra facility)": "RU",
  "Queens, New York": "USA",
  "Kathmandu (Kamar-Taj)": "NP",
  "Hong Kong": "CN",
  Busan: "KR",
  Oakland: "USA",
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
};

export const PLACES: Record<string, Place[]> = Object.fromEntries(
  Object.entries(ROWS).map(([id, rows]) => [
    id,
    rows.map(([name, nameJa, lat, lon, fictional]) => {
      const country = COUNTRY_OF[name] && COUNTRIES[COUNTRY_OF[name]];
      return { name, nameJa, lat, lon, fictional, country };
    }),
  ]),
);

export const EARTH = "space:earth";

// Every place once, with the works set there, in the works' order: the same
// place in several works (New York, London) is one spot.
export interface Spot extends Place {
  key: string;
  works: string[];
}
export const SPOTS: Spot[] = (() => {
  const byKey = new Map<string, Spot>();
  for (const [work, places] of Object.entries(PLACES)) {
    for (const place of places) {
      const key = `${place.lat},${place.lon},${place.name}`;
      const spot = byKey.get(key) ?? { ...place, key, works: [] };
      spot.works.push(work);
      byKey.set(key, spot);
    }
  }
  return [...byKey.values()];
})();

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
  place: { name: string; nameJa: string; country?: readonly [string, string] },
  ja: boolean,
): { name: string; sub: string } {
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

export function placeLabel(place: Place, ja: boolean) {
  const name = ja ? place.nameJa : place.name;
  const country = place.country?.[ja ? 1 : 0];
  if (!country || name.includes(country)) return name;
  return ja ? `${name}（${country}）` : `${name}, ${country}`;
}
