# Principles

The decisions every change keeps, and why. What each screen does is in [guide.md](guide.md), how the data is kept in [data.md](data.md). Tests can't hold these, so a change that goes against one says so in its pull request.

## What TVA is for

- **Every screen serves one question: what to watch before what.** The connections map, the watch-first list and Up next are the core; characters, places and progress are other ways into the same works. A feature that doesn't help answer it, or find a work to ask it of, doesn't belong.
- **The MCU is the middle.** A work is on the map when its Earth ties to the MCU's, and once it has a title and a year ([data.md](data.md)). Everything else is ordered by how closely it meets the MCU, the same order everywhere (the list's sections, the filters' chips, the timelines' lanes, progress).

## How screens behave

- **Picking opens in place.** A work, character, route or place picked anywhere opens its card right there, and the map and globe on the same screen follow it. Only a link named for a screen, the bar and the sidebar move to another screen.
- **One card holds the selection.** It floats over the view, which stays as it was behind it; closing the card returns to exactly that.
- **Previews show, they don't pretend.** Home's map, characters and globe show what their screens are for and open them; they never show something as picked that the viewer didn't pick.
- **Each control has one place.** A screen shows only the controls it can use, and none twice (search is in the bar, not also in a screen).
- **The address is the state.** Any view can be shared as a link and opens the same. Moving between screens is a step in history; a selection, the order, the filters and the layout replace the address instead, so Back means the screen before.
- **It reads as an app, not a document**: no text selects, not even on the reading pages, and no picture or link drags away; only fields typed in select.

## How it looks

- **A hologram: a deep navy ground, fine lines, one cyan light.** The one warm light is the watch-first lines' quiet amber. Light theme is the same drawing in ink on pale blue-gray, not a second design.
- **Each kind of thing has one color** wherever its icon shows (`icon-tones.ts`), and each franchise and Earth its own on the map, the lists and the cards.
- **Frames hold tiles, not everything in them.** Home is a bento of tiles framed alike; inside a tile, and on the views, space and alignment group things before borders do.
- **Motion is a light passing, never decoration**, moved by transform and opacity alone so it stays smooth while the app loads. Reduced motion gets none (`motionMs`).

## The people using it

- **Nothing of theirs leaves the browser.** No accounts, analytics, ads or cookies; marks and settings stay in local storage. A feature that needs a server for someone's data doesn't belong.
- **Every word is in English and Japanese**, in `src/lib/i18n.tsx`; a link opens in its own language.
- **Every visit gets the latest data.** No service worker, on purpose.
- **Fast first paint on a phone.** three.js and other heavy parts load only when their view is first shown; the main chunk stays small.

## How it's built

- **Behavior is pinned by checks, not by prose.** A change in behavior lands with a test that fails without it (an e2e spec for a screen, a unit test for logic, a data rule for the data). [guide.md](guide.md) names the spec behind each promise; a promise with none is a gap to close, not a spec.
- **The data is hand-kept, its rules are machine-checked.** Every id, order and prerequisite is checked on each test run (`src/data/*.test.ts`); files generated from TMDB are never edited by hand.
- **One task, one branch, one working copy.** Each piece of work (and each agent session) has its own git worktree and branch, so two never share a build, a port or uncommitted files. A branch holds one theme and goes in as one pull request when that theme is done.
- **main is always deployable.** It takes changes only through pull requests that pass CI (format, lint, types, unit tests, build and every e2e spec), and deploys on merge.
