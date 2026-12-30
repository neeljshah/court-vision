"""Recompute what public files allow of the saved NBA, soccer and tennis mechanism files.

The modules that wrote these files (mechanism_foundry, mechanism_close_effect) import private
packages, so they cannot run on a public clone. This check does the public part:

- the declared rows are rebuilt from the wiring tables and must equal the saved declarations;
- the soccer and tennis declaration hash is recomputed;
- every verdict, coverage share and count is recomputed from the saved scores and the saved bars.

NOT recomputed: Brier scores, effects and p-values. They need game tables that are not public.

Usage: python -m scripts.platformkit.analytics_showcase.mechanism_wiring_check --check
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
from collections import Counter
from pathlib import Path

from scripts.platformkit.analytics_showcase import (
    mechanism_wiring, mechanism_wiring_soccer, mechanism_wiring_tennis)

OUT = Path(__file__).parent / "out"
CLOSE_EFFECT = {"soccer": mechanism_wiring_soccer, "tennis": mechanism_wiring_tennis}


def _load(name: str):
    return json.loads((OUT / f"{name}.json").read_text(encoding="utf-8"))


def _check_counts(saved: dict) -> None:
    rows, counts = saved["rows"], saved["counts"]
    verdicts = Counter(row["verdict"] for row in rows)
    assert counts["mechanisms"] == counts["wired"] == len(rows), "row count differs"
    assert counts["with_trigger"] == sum(1 for row in rows if row["trigger"]), "trigger count differs"
    assert counts["not_testable"] == verdicts["NOT_TESTABLE"], "not_testable count differs"
    assert counts["by_verdict"] == dict(verdicts), "verdict counts differ"


def check_nba(prereg: list[dict], saved: dict) -> int:
    """Nine scored trials and eighteen rows with a stated data reason."""
    assert [row["mechanism_id"] for row in prereg] == list(mechanism_wiring.WIRING), "declared rows differ"
    assert len(saved["rows"]) == len(prereg), "saved row count differs"
    charges = []
    for declared, row in zip(prereg, saved["rows"]):
        slug = declared["mechanism_id"]
        spec = mechanism_wiring.WIRING[slug]
        assert declared["trigger"] == spec["expr"], f"{slug}: trigger differs"
        assert declared["source_artifact"] == (spec["source"] or "(none)"), f"{slug}: source differs"
        assert {key: row.get(key) for key in declared} == declared, f"{slug}: result does not match its declaration"
        if not spec["expr"]:
            assert row["reason"] == spec["reason"] and row["verdict"] == "NOT_TESTABLE", slug
            continue
        assert row["threshold"] == spec["threshold"], f"{slug}: threshold differs"
        share = round(row["n_covered"] / row["n_corpus"], 4)
        assert row["coverage_share"] == share >= mechanism_wiring.MIN_COVERAGE, f"{slug}: coverage differs"
        assert abs(row["dm_alpha"] - 0.05 / row["k_cum"]) < 1e-12, f"{slug}: corrected bar differs"
        behind = row["dm_p"] < row["dm_alpha"] and row["model_brier"] > row["close_brier"]
        assert row["verdict"] == ("BEHIND" if behind else "MATCH"), f"{slug}: verdict differs"
        charges.append(row["k_cum"])
    assert charges == list(range(charges[0], charges[0] + len(charges))), "trial charges are not consecutive"
    _check_counts(saved)
    return len(charges)


def _unit_verdict(cell: dict, bars: dict) -> str:
    if "effect" not in cell:
        return "NOT_TESTABLE"
    assert cell["n_high"] + cell["n_low"] == cell["n"], "split does not add up"
    assert min(cell["n_high"], cell["n_low"]) >= bars["min_unit_rows"], "split is too small"
    confirmed = abs(cell["effect"]) >= bars["min_effect"] and cell["p_value"] < bars["alpha"]
    return "CONFIRMED_LOCAL" if confirmed else "NULL_LOCAL"


def check_close_effect(sport: str, prereg: list[dict], saved: dict) -> int:
    """Rows measured against the closing price, one verdict per league or tour."""
    wiring, bars, scored_rows = CLOSE_EFFECT[sport], saved["bars"], 0
    declared = [{"mechanism_id": slug, "trigger": spec["expr"], "mask": spec.get("mask"),
                 "columns": list(spec.get("columns", ())), "source_artifact": spec["source"] or "(none)",
                 "planned": "descriptive_effect" if spec["expr"] else "NOT_TESTABLE",
                 "alpha": bars["alpha"], "min_effect": bars["min_effect"], "min_coverage": bars["min_coverage"]}
                for slug, spec in wiring.WIRING.items()]
    assert prereg == declared, f"{sport}: saved declaration differs from the wiring table"
    seal = hashlib.sha256(json.dumps(declared, sort_keys=True).encode("ascii")).hexdigest()
    assert saved["prereg_sha256"] == seal, f"{sport}: declaration hash differs"
    assert saved["corpus"]["description"] == wiring.CORPUS, f"{sport}: corpus text differs"
    assert [row["mechanism_id"] for row in saved["rows"]] == list(wiring.WIRING), f"{sport}: rows differ"
    for row in saved["rows"]:
        slug, spec = row["mechanism_id"], wiring.WIRING[row["mechanism_id"]]
        assert (row["trigger"], row["mask"]) == (spec["expr"], spec.get("mask")), f"{slug}: trigger differs"
        if not spec["expr"]:
            assert (row["verdict"], row["n"], row["reason"]) == ("NOT_TESTABLE", 0, spec["reason"]), slug
            continue
        units = row["corpus_units"]
        for name, cell in units.items():
            assert cell["verdict"] == _unit_verdict(cell, bars), f"{slug} {name}: verdict differs"
        scored = [cell for cell in units.values() if cell["verdict"] != "NOT_TESTABLE"]
        same_sign = len({cell["effect"] > 0 for cell in scored}) == 1
        every = same_sign and all(cell["verdict"] == "CONFIRMED_LOCAL" for cell in scored)
        assert row["verdict"] == ("CONFIRMED_LOCAL" if every else "NULL_LOCAL"), f"{slug}: verdict differs"
        assert row["n"] == sum(cell["n"] for cell in scored), f"{slug}: n differs"
        assert row["n_by_corpus_unit"] == {name: cell["n"] for name, cell in units.items()}, slug
        share = round(sum(row["n_by_corpus_unit"].values()) / saved["corpus"]["n_scored_rows"], 4)
        assert row["coverage_share"] == share >= bars["min_coverage"], f"{slug}: coverage differs"
        scored_rows += 1
    _check_counts(saved)
    return scored_rows


def _refuses(function, *args) -> None:
    """Each check must also fail on a changed copy, or its pass says nothing."""
    changed = copy.deepcopy(args)
    row = next(row for row in changed[-1]["rows"] if row["trigger"])
    row["verdict"] = "CONFIRMED_LOCAL"
    try:
        function(*changed)
    except AssertionError:
        return
    raise SystemExit("FAIL: a changed verdict was accepted")


def check() -> None:
    nba = _load("mechanism_wiring_prereg"), _load("mechanism_wiring")
    print(f"OK: nba, {len(nba[0])} declared rows, {check_nba(*nba)} saved trial verdicts recomputed")
    _refuses(check_nba, *nba)
    for sport in CLOSE_EFFECT:
        files = _load(f"mechanism_wiring_prereg_{sport}"), _load(f"mechanism_wiring_{sport}")
        scored = check_close_effect(sport, *files)
        print(f"OK: {sport}, {len(files[0])} declared rows, {scored} saved verdicts recomputed")
        _refuses(check_close_effect, sport, *files)
    print("Scores, effects and p-values are NOT recomputed: their game tables are not public")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="the only mode; it writes nothing")
    parser.parse_args()
    check()
