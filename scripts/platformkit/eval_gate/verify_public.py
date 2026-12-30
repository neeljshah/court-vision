"""Recompute what the public tree allows from the README results table, and say what it does not.

Run from the repository root: python -m scripts.platformkit.eval_gate.verify_public
Needs Python 3.10 or later and NumPy. No network, no private file.

One row can be recomputed: soccer over/under 2.5, from the published holdout. Its figures are
compared with docs/evidence/CANONICAL_FIGURES.json (stated to four decimals, so the tolerance is
half of the last decimal), the README row must show those figures, and the holdout must match the
SHA-256 on its card. This scores saved forecasts; it does not rebuild them. Every other row needs
private inputs and is listed as not recomputable. Exit 1 when the soccer row differs in any part.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from scripts.platformkit.eval_gate.score_vs_close import score_csv

ROOT = Path(__file__).resolve().parents[3]
FOLDER = ROOT / "docs" / "evidence" / "pregame_vs_close"
HOLDOUT = FOLDER / "soccer_ou25_holdout.csv"
CARD = FOLDER / "soccer_ou25_holdout_CARD.md"
FIGURES = ROOT / "docs" / "evidence" / "CANONICAL_FIGURES.json"
README = ROOT / "README.md"
KEY = "soccer_ou25_pregame_vs_close"
ROW = "Soccer over/under 2.5"
TOLERANCE = 0.00005 + 1e-12  # half of the fourth decimal; 1e-12 absorbs float rounding


def readme_rows(text: str) -> list[list[str]]:
    """Cells of each body row of the table under "## Results"."""
    section = text.split("\n## Results", 1)[-1].split("\n## ", 1)[0]
    lines = [line for line in section.splitlines() if line.startswith("|")]
    return [[c.strip().replace("*", "") for c in line.strip("|").split("|")]
            for line in lines[2:]]


def checksum_ok(holdout: Path) -> bool:
    """Compare with the card. CRLF is read as LF: an old Windows checkout may hold CRLF."""
    stated = re.search(r"CSV sha256: ([0-9a-f]{64})", CARD.read_text(encoding="utf-8"))
    data = holdout.read_bytes().replace(b"\r\n", b"\n")
    return bool(stated) and hashlib.sha256(data).hexdigest() == stated.group(1)


def verify(holdout: Path = HOLDOUT, readme: Path = README) -> int:
    """Print the table and the VERIFY line; return the exit code."""
    figures = json.loads(FIGURES.read_text(encoding="utf-8"))["figures"]
    stated = next(f for f in figures if f["key"] == KEY)
    rows = readme_rows(readme.read_text(encoding="utf-8"))
    mine = [r for r in rows if r[0].startswith(ROW)]
    others = [r for r in rows if not r[0].startswith(ROW)]
    checks: list[bool] = []

    def show(name: str, got: str, want: str, ok: bool) -> None:
        checks.append(ok)
        print(f"  {name:<22}{got:>14}{want:>12}  {'equal' if ok else 'DIFFERENT'}")

    print(f"recomputed from the public tree: {ROW} goals, before the game")
    print(f"  {'figure':<22}{'recomputed':>14}{'stated':>12}  (tolerance 0.00005)")
    result = score_csv(holdout, stated["devig"])
    if result["status"] == "OK":
        show("games", str(result["n"]), str(stated["n"]), result["n"] == stated["n"])
        for name, got, want in (
            ("model Brier", result["model_brier"], stated["model"]),
            ("close Brier", result["close_brier"], stated["close"]),
            ("gap (model - close)", result["gap"], stated["gap"]),
            ("95% interval, low", result["ci95"][0], stated["ci95"][0]),
            ("95% interval, high", result["ci95"][1], stated["ci95"][1]),
        ):
            show(name, f"{got:.8f}", f"{want:.4f}", abs(got - want) <= TOLERANCE)
    else:
        show("scorer", "REFUSED", "OK", False)
        print(f"  reasons: {result['reasons']}")
    same_file = checksum_ok(holdout)
    show("holdout SHA-256", "match" if same_file else "no match", "card", same_file)
    low, high = stated["ci95"]
    wanted = [f"{stated['n']:,}", f"{stated['model']:.4f}", f"close {stated['close']:.4f}",
              f"{stated['gap']:+.4f} ({low:+.4f} to {high:+.4f})"]
    in_readme = len(mine) == 1 and mine[0][1:5] == wanted  # cell by cell: two swapped figures must fail
    show("README row", "match" if in_readme else "no match", "figures", in_readme)

    print()
    for row in others:
        label = row[0].encode("ascii", "replace").decode("ascii")
        print(f"not recomputable from the public tree: {label}")
    equal = all(checks)
    print(f"\nVERIFY: {int(equal)} recomputed and equal, {len(others)} not recomputable, "
          f"{int(not equal)} different")
    return 0 if equal else 1


if __name__ == "__main__":
    raise SystemExit(verify())
