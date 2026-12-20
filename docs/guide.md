# Using TVA

What every screen promises, and the check that holds each promise. The checks are the spec: a promise is kept when its test passes. Why things are this way is in [principles.md](principles.md).

How to read it: each promise ends with the test that pins it, as _spec › test title_ in code (an e2e spec under `e2e/` by its name, or a unit test file), which `docs/guide.test.ts` checks exist. **No check** marks a promise nothing tests yet: a gap to close, not a spec. A change in behavior changes its promise here and its test in the same commit.

## Everywhere

**Getting around.** On a phone a bar along the top names the page and a bar along the foot holds **Search**, **Pages** (Home, Works, Characters, Places), **View** (only where there's something to lay out) and the **Menu**, icons alone. From 1280px a sidebar down the left holds the name, Search, the screens and the menu's pages, and folds to its icons; what only the screen offers stands in a bar along its top.

- Only one menu or dialog is open at a time, and moving to another screen closes it; while one is, the map's tooltips hide and on a phone the card steps aside. → `map › only one menu or dialog is open at a time`, `focus.phone › the menu's panel sets the card aside`
- The bar keeps moving between screens apart from laying out the works. → `map › the bar keeps moving between screens`
- The sidebar folds to its icons and stays so; the View controls stand down it on the widest screens. → `map › the sidebar folds down to its icons`, `map › the View controls stand down the sidebar`

**Search and the command palette.** `/` searches works, characters (by either name or an actor's) and routes, in both languages, and reveals a work that's filtered out. ⌘K / Ctrl+K finds commands too, grouped under headings: the selected work (watched), Go to (the screens, your progress, About), layout, order, routes, posters or titles, language.

- → `map › search selects a work and puts it in the URL`, `map › media filter hides series and brings back a searched one`, `map › the command palette runs commands and opens works from the keyboard`, `characters › the command palette finds a character by an actor's name`, `i18n › starts in Japanese and finds works by Japanese title`, `search.test.ts`

**The address is the state.** The path is the language and the screen (`/ja`, `/ja/works`, `/ja/characters`, `/ja/places`, `/ja/help`, `/ja/settings`, `/ja/about`); the query holds the rest (`work`, `list`, and on the works' screens `layout`, `mode`, `group`, `show`, `media`; on Places, `scale`). Links from before paths (`?view=places`, `/watching`, `list=progress`) still open where they did.

- A shared link opens the same view. → `map › restores a shared link`, `url-state.test.ts`
- Each screen has a path of its own; only the works' screens carry the order and filters. → `home › each screen has a path of its own`, `home › only the works' screens carry the works' order and filters`
- Moving to another screen is a step in history; a selection, the order, the filters and the layout replace the address, so Back returns to the screen before. → `home › Back returns to the screen before`
- Each screen's page has its own title, description and share picture per language, and the tab title follows the screen: home's tab and link title spell out "TVA — Timeline Viewing Assistant", each screen's is short ("TVA | Works"), and what TVA is ("Marvel watch order") opens the description and heads the share picture. → `home › every screen but home names itself in the link`, `page-meta.test.ts › has its own title, description and picture`
- The public screens are listed in `sitemap.xml`, without Your progress and Settings. → `page-meta.test.ts`

**Language and theme.**

- English or Japanese: a language picked in Settings, remembered; else a link's `/ja` or `/en`; else the browser's. → `preferences.test.ts › is the one picked in Settings`, `preferences.test.ts › else the link's /ja or /en`, `i18n › switches to Japanese and remembers it`, `i18n › starts in Japanese`
- Dark or Light: the device's setting until one is picked, then remembered; the first paint is already in it. → `i18n › the theme follows the system until picked in Settings, then stays`, `preferences.test.ts › follows the app` (index.html's inline script, run against every case)

**Loading and the edges.**

- A boot screen draws a timeline with a light running along it, and stays until home's globe has painted; the same picture covers a screen loading inside the app. **No check**
- An address that isn't a page gets the not-found page, in the language and theme picked in the app, with links to home and the works. → `i18n › the not-found page speaks the language picked in the app`, `preferences.test.ts › follows the app` (its inline script, the app's rule for both)
- It installs to a home screen; there's no service worker, so every visit loads the latest data. → `map › the app can be installed`
- Nothing selects as text, not even How to use, Settings or About, and pictures and links don't drag away; only fields typed in select. → `a11y › it reads as an app`
- Every screen passes axe's checks for contrast, roles and labels. → `axe` (each screen and the card)

## The card

The selection lives in one card, floating over the view (on a phone a sheet from the top edge). The view behind stays as it was and dims evenly.

- Picking a work opens its card; switching works keeps it in place; a selection stays in view below it (on a phone between 30% and 70% of the height). → `map › switching works keeps the detail panel in place`, `card.phone › an open card leaves its selection in view below it`, `focus.phone › a phone fits a selection between 30% and 70%`
- It holds the poster, the title, what the work is (kind, franchise and phase, Earths, release date with days to go, running time, where it streams by subscription in Japan via JustWatch). → `watch-first › the card says where a work streams in Japan`; the other properties: **no check**
- **Watch first** folds out everything to watch before the work in order, with the total time; a work with none says you can start there; picking one moves the card, ‹ steps back. → `watch-first › the card folds out what to watch first`, `watch-first › a work with no prerequisites says you can start there`, `watch-order.test.ts`
- **Everything before** over the list switches between everything however far back and only the direct prerequisites, remembered on the device. → `watch-order.test.ts › takes a goal alone with its direct prerequisites`, `watch-first › Everything before switches to only what a work builds on directly`
- **Cast** lists who's in it, credited first, then cameos; each opens their card. → `characters › a work's characters open their own card`, `characters.test.ts › lists a work's characters, credited first`
- **Episodes**, for a series or an animated season: each episode's number, title, air date and length, in Japanese over the original title. → `watch-first › a series' card lists its episodes`
- The list in the card shows its last work in full, and on a short phone the card stays clear of the bar. → `card-list › the card's list shows its last work in full`, `card-list › on a short phone the card stays clear of the command bar`
- One button folds the card to its poster's height and back, keeping the selection and the size for the next card. → `card.phone › the card folds and unfolds with one button`
- ✕ or Escape closes it, and so does a click outside it that picks nothing else; moving to another screen closes it, but the works' map and list keep it. → `home › moving to another screen closes the card`, `watch-first › a click on the ground outside the card closes it`
- On a phone a swipe up closes the sheet and one down unfolds it. **No check**
- A picked poster sends a ring of light out every few seconds, so it isn't lost on a large map. **No check**

## Home

The bare address. A bento of tiles in two rows: yours on top (**Up next**, **Your progress**, **Routes**), then **Coming up** and previews of the three views. On a computer it fits the screen without scrolling; on a phone the tiles stack in the same order.

- The bare address opens home, and a work opens its card right there; map and globe follow the selection. → `home › the bare address opens home, and a work opens its card right there`
- It fits a computer's screen without scrolling, and stacks in the same order on a phone. → `home › on a computer, home fits the screen without scrolling`, `home.phone › on a phone home stacks the tiles in the computer's order`
- The previews (connections map, characters, globe) open their screens and are not controls; the map moves from work to work by itself, naming what it shows, and the globe turns to that work's places. → `home › home's map and globe are pictures`, `home › home's map moves on to another work by itself`
- Only the previews, links named for a view and the bar move to another screen. → `home › home leads into the views`, `home › home and the works keep links of their own`

**Getting started**, with nothing marked, asks every visit how much Marvel has been seen.

- Hardly any lists the routes; Some, Most of the MCU and Nearly everything open the works to pick from, with the MCU or everything already picked. → `first-steps` (each answer)
- What's picked is marked only with **Done**; Back or leaving marks nothing; the tile opens out over the map while picking. → `first-steps › what's picked is marked only with Done`, `first-steps › picking opens its tile out over the map`
- Clearing every mark in Settings brings the question back. → `first-steps › clearing every mark in Settings asks again`

**Up next** is the first unwatched work in one order of everything: the MCU in its recommended order, each work it builds on from elsewhere just before it, then the other franchises, the legacy films last.

- The order, and what comes next after a mark. → `next-up.test.ts`, `first-steps › most of the MCU marks it all, and Up next goes on past it`
- Watched moves on to the next, with Undo for a moment. → `home › marking the next work watched moves on`, `home › a slip marking the next work watched can be undone`
- Its tabs open the work's card with that list out. → `home › the next work's tabs open its card with that list out`
- Once everything out is watched it counts down to the next to come. → `first-steps › with everything out watched, Up next shows what comes out next`; with nothing announced either: **no check**

**Your progress**: a ring of how far through what's out, hours watched and left, a bar per franchise; Share opens the picture (see Share).

- → `progress.test.ts`, `watch-first › a whole list is marked at once, and home counts it`

**Coming up** lists every dated work, soonest first; the soonest says what's left to watch before it. **Routes** show how far through each one is.

- → `next-up.test.ts › lists only works still to come, soonest first`, `home › a route shows how far through it the viewer is`

## Works

How the works are laid out: a **Map**, a **List** or **Tiles**, in one **Order** (recommended, release date or in-story timeline; on the map the first is **Connections** and the other two are calendars). Phones open on the list, computers on the map; Works comes back as last laid out.

**The connections map** draws what builds on what.

- Every work loads without errors, and a poster TMDB can't serve falls back to stand-in art. → `map › loads every work without errors`, `map › a poster TMDB can't serve falls back to stand-in art`
- Every work sits below everything it builds on; MCU phases are bands inside saga frames. → `graph.test.ts › places every work below all of its prerequisites`, `graph.test.ts › stacks MCU phases as non-overlapping bands`
- A line never passes behind a work that isn't part of it, crossing lines pass under one another, and a run moved off the middle lane stays together. → `graph.test.ts` (the edge-routing tests)
- Picking or hovering a poster lights what's just before and after it; hovering a franchise or phase focuses it; one tooltip names the poster under the pointer. → `map › hovering a poster focuses its relatives, not its phase`, `map › hovering a franchise card focuses it`, `map › one tooltip names the poster under the pointer`, `focus.phone › tapping a phase label pins and releases its focus`
- Watch-first lines are amber, reference lines slate and dashed; a key in the corner says so. **No check**
- Scroll or drag pans, pinch or ⌘/Ctrl + scroll zooms, and a manual zoom sticks after the selection fit; the map can't be dragged away. → `graph.test.ts` (the zoom and clamp tests), `map › manual zoom sticks after the selection fit`
- Keyboard: Tab brings a poster into view, Enter picks it; reduced motion dims rather than shrinks. → `a11y › a poster reached by Tab`, `a11y › reduced motion dims the other posters`

**The timelines** (release and in-story order) run left to right, a lane per franchise or Earth, the years along the top; only the selection lights, with no lines. → `timeline-layout.test.ts`, `map › release order runs left to right`, `map › timelines light only the selection, with no lines`

**The list and tiles.** A section per franchise (or Earth), the MCU's first and phase by phase, the One-Shots in the phase running when they came out; on the timelines a section per decade. Sections fold, remembered on the device.

- → `list.test.ts`, `map › the list heads the MCU's works phase by phase`, `list.phone › on a phone, picking a work in the list highlights its relatives`
- Sections fold from their heading and stay folded. → `list.phone › a section of the list folds away from its heading`

**Filters** (in View): films, series and animation each on or off, hidden works bridged so lines still connect; group by franchise or Earth; tap a chip to hide a group, long-press or right-click to show only it; a dot on View marks filters changed. Posters or title logos, remembered.

- → `map › settings switch with buttons and filter groups with chips`, `map › media filter hides series`, `graph.test.ts › only lays out works from visible groups`, `map › the map can show title logos on wide tiles, remembered on reload`

## Watched

The card's **Watched** marks a work, remembered on the device. Watched works carry a check in the list; once anything is watched, what isn't is drawn darker on the map, tiles and timelines (never on home).

- Marks are remembered and leave time left in watch-first lists. → `watch-first › watched works are marked, leave time left, and are remembered`, `watched.test.ts`
- The darker drawing of what isn't watched. → `watch-first › once anything is watched, what isn't is drawn darker`
- **Mark several** (or a long press on a work) starts marking: each tap is kept at once, shift-click flips a run, **Select all** a section or phase, a bar counts what changed and holds Done; only works already out can be marked. → `watch-first › marking several works in the list keeps each as it's tapped`, `watch-first › a long press on a work in the list starts picking`, `watch-first › a whole list is marked at once`
- Settings clears every mark, after a second press. → `first-steps › clearing every mark in Settings asks again`

## Routes

Short themed paths (to Avengers: Doomsday, the Avengers, the Infinity Stones, the Guardians, the MCU's Spider-Man, Fox's X-Men, the Defenders Saga), each opening as a card; Everything before adds what its works build on.

- → `map › a route's card lists its works, and picking one shows it`, `watch-first › a route opens as a card, and its works lead on from it`, `watch-order.test.ts › ends a listed route on its goal`, `integrity.test.ts` (routes name works on the map)

## Characters

Who lives on which Earth. Another Earth's version is a character of their own; supporting characters (`SUPPORTING`) and Netflix/ABC-only MCU characters who lead nothing stay off the diagram but stay in casts and search.

- A character's card lists their works in watch order, cameos marked, and lights them on the map; ‹ leads back; `?list=character:…` links to one. → `characters › a work's characters open their own card`, `characters › a shared link opens a character's card`, `characters.test.ts`
- The diagram: every Earth a circle, the MCU's in the middle, each lead nearest its middle; it opens on the MCU's Earth, zooms and fits the whole. → `characters › the characters view shows who lives on which Earth`, `characters › the characters view opens on the MCU's Earth, zooms, and fits the whole`, `character-venn.test.ts`
- Those who crossed to another Earth sit facing it and show an arrow; a light runs along the line between Earths. → `integrity.test.ts › cross to another Earth in a work they're in`; the drawing: **no check**
- On a computer the Earths run as chips along the top; picking one focuses it and lists its people. → `characters › on a computer the characters view runs every Earth along the top`
- Tiles and a list, Earth by Earth. → `characters › the characters can show as tiles`

## Places

Where the stories happen, on a globe (three.js, loaded when first shown), compiled by hand in `src/data/locations.ts` (not every work has its places yet), each on the Earth it's on there; fictional places sit where the story puts them.

- A pin per place, a point of light in its Earth's color with a fine ring for each further Earth; picking one lists its works in a card, Earth by Earth, and a work's card turns the globe to its places. → `characters › the places view puts the works on a globe, and picks one from a place`, `locations.test.ts`
- **Map** lays the world flat, as the globe's hologram unrolled, and zooms from all of it (which always fits the screen, and has no east or west edge) down to a city: New York and San Francisco have shores of their own and, from near, their parts in place of their one pin (`scale=map`, `scale=new-york`). Labels stand where they cover nothing, with their works' pictures once close in, where those fit too. → `characters › the flat map shows the whole world, and New York close up with every Earth's works`, `world-plane.test.ts`
- The Earths with places there run along the foot; picking one leaves only its places, picking it again brings back the rest. → `characters › picking an Earth leaves only its places`
- **Space** shows every world the works visit; picking Earth comes back down. → `characters › the places view goes up to space, where Earth is one world, and back`
- On a computer the busiest places drift in a strip along the top. → `characters › on a computer the places run along the top`

## Share

From Your progress: a picture of how much has been watched, **Landscape** (1200×630) or **Story** (1080×1920), with Share, Post on X, Save image and Copy image; the line and link carry the address, the picture doesn't. → `progress-image.test.ts › keep the story clear of Instagram's controls`, `progress-image.test.ts › how many of the works out are watched`, `share › home shares a picture of your progress`

## The menu's pages

**How to use**, **Settings** (theme, language, the name to share under, clearing every mark) and **About** (what TVA is, its data and credits, what's left off the map, support, terms of use, privacy, rights). `/about#terms` and `/about#privacy` open at those.

- → `map › About is a page of its own, with the TMDB notice`, `map › About lists the works left off the map`, `map › /about#privacy opens About at its privacy notes`, `watch-first › About credits JustWatch`

## The data

The hand-kept data checks itself on every test run: every id it names exists, no list repeats, no two works share a TMDB entry or a place in the story's order, prerequisites never loop, and every work outside the MCU ties to it. → `integrity.test.ts`, `graph.test.ts`, `works.test.ts`, `locations.test.ts`. How it's kept is in [data.md](data.md).
