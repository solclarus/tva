"""Slice Gen Interface JP into small WOFF2 files for the web.

Each weight is a ~6 MB TTF, so it is cut along the same unicode-range slices
Google Fonts uses for its Japanese fonts (scripts/jp-slices.json, ordered by
how often characters are used), plus one last slice for whatever else the
font covers. The browser then fetches only the slices a page's text needs.

Writes public/fonts/gen-interface-jp-<version>/<weight>/<n>.woff2 and the
@font-face rules for them in font.css there, and copies the licence.

    python3 -m venv .venv && .venv/bin/pip install fonttools brotli
    .venv/bin/python scripts/subset-gen-interface-jp.py ~/Downloads/GenInterfaceJP-0.8.1
"""

import json
import re
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

WEIGHTS = {400: "Regular", 500: "Medium", 600: "SemiBold"}
FAMILY = "Gen Interface JP"
ROOT = Path(__file__).resolve().parent.parent


def parse_range(text: str) -> set[int]:
    out: set[int] = set()
    for part in text.split(","):
        a, _, b = part.strip().removeprefix("U+").partition("-")
        out.update(range(int(a, 16), int(b or a, 16) + 1))
    return out


def format_range(cps: set[int]) -> str:
    runs: list[str] = []
    for cp in sorted(cps):
        if runs and cp == last + 1:
            runs[-1] = f"{runs[-1].split('-')[0]}-{cp:x}"
        else:
            runs.append(f"U+{cp:x}")
        last = cp
    return ",".join(runs)


def cut(args: tuple[Path, set[int], Path]) -> bool:
    src, cps, dest = args
    font = TTFont(src)
    have = cps & set(font.getBestCmap())
    if not have:
        return False
    options = subset.Options()
    options.flavor = "woff2"
    # The default OpenType features plus tabular figures (tabular-nums) and
    # proportional kana (palt); keeping every feature would pull each slice's
    # alternates in too. Hinting is dropped: browsers barely use it and it is
    # a good part of each file.
    options.layout_features += ["tnum", "palt"]
    options.hinting = False
    options.name_IDs = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=have)
    subsetter.subset(font)
    dest.parent.mkdir(parents=True, exist_ok=True)
    font.save(dest)
    return True


def main() -> None:
    src_dir = Path(sys.argv[1]).expanduser()
    version = re.search(r"(\d+\.\d+\.\d+)", src_dir.name).group(1)
    out = ROOT / "public" / "fonts" / f"gen-interface-jp-{version}"
    shutil.rmtree(out, ignore_errors=True)

    slices = [parse_range(s) for s in json.loads((ROOT / "scripts/jp-slices.json").read_text())]
    first = src_dir / "Gen Interface JP" / "GenInterfaceJP-Regular.ttf"
    covered = set().union(*slices)
    slices.append(set(TTFont(first).getBestCmap()) - covered)

    jobs = []
    for weight, style in WEIGHTS.items():
        src = src_dir / "Gen Interface JP" / f"GenInterfaceJP-{style}.ttf"
        for i, cps in enumerate(slices):
            jobs.append((weight, i, cps, (src, cps, out / str(weight) / f"{i}.woff2")))

    with ProcessPoolExecutor() as pool:
        made = list(pool.map(cut, [job[3] for job in jobs]))

    rules = []
    for (weight, i, cps, _), ok in zip(jobs, made):
        if ok:
            rules.append(
                f'@font-face{{font-family:"{FAMILY}";'
                f'src:url("/fonts/gen-interface-jp-{version}/{weight}/{i}.woff2") format("woff2");'
                f"font-weight:{weight};font-style:normal;font-display:swap;"
                f"unicode-range:{format_range(cps)}}}"
            )
    (out / "font.css").write_text("\n".join(rules) + "\n")
    shutil.copy(src_dir / "OFL.txt", out / "OFL.txt")
    print(f"{sum(made)} files, {len(rules)} rules in {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
