'NBA momentum tested -- an honest split curated from committed NBA verdicts.\n\nPure filtering/grouping of ONE already-committed artifact (fwd_claim_scoreboard.json):\npicks specific basketball_nba claim families and splits them into what\'s REAL\n(structural fatigue/rest/clutch momentum-shaped effects; one, the timeout effect, also replicated)\nvs what\'s NULL (individual game-to-game "hot/cold" carryover shapes). No new data,\nno new science -- just an honest curated re-statement of verdicts already on record.\n\nThis is NOT "momentum is a myth." Structural effects (back-to-backs, three-in-four\nfatigue, clutch-lineup shortening, timeouts breaking runs) held in our own\ntests, and one, the timeout effect, also replicated. It\'s the individual streak/carryover shapes (player B2B\nscoring dips, foul-trouble shifts, rest-differential margin) that come back null.\n\nDESCRIPTIVE_ONLY, edge_claimed=False -- no money/return claim, no new corpus.\n\nUsage:\n    python -m scripts.platformkit.analytics_showcase.nba_momentum_tested\n    python -m scripts.platformkit.analytics_showcase.nba_momentum_tested --check\n'
import json
import math
import os
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SHOWCASE = os.path.join(ROOT, "scripts", "platformkit", "analytics_showcase")
IN_JSON = os.path.join(SHOWCASE, "out", "fwd_claim_scoreboard.json")
OUT_JSON = os.path.join(SHOWCASE, "out", "nba_momentum_tested.json")

# (hypothesis, reading, expected_verdict, expected_n) -- expected_* asserted at build time.
GROUP_SPECS = [
    ("real", "Fatigue, rest and clutch effects that held in our own tests",
     "Structural fatigue, rest, and clutch effects held in our own tests; one, the timeout "
     "effect, also replicated on the 2022-23 season. None of them is the individual "
     "hot-hand kind. Neither clutch row shows the effect it is named for.", [
        ("b2b_rest_penalty",
         "Teams on zero days of rest had a lower average scoring margin than teams with at least one day of rest (-1.61 against 0.35 points).",
         "CONFIRMED_LOCAL", 7192, -1.955),
        ("three_in_four_fatigue",
         "Teams playing a third game in four nights had a lower average scoring margin than other teams (-0.90 against 0.31 points). This does not test whether it adds to a back-to-back. An earlier run of this claim came back NULL (n=4,762, effect -0.916).",
         "CONFIRMED_LOCAL", 7222, -1.213),
        ("clutch_lineup_shortening",
         "Fewer distinct players were counted in clutch minutes (3.05 on average) than in the full-game rotation (9.39). A short window always holds fewer players than a full game, so this does not show that coaches shorten rotations.",
         "CONFIRMED_LOCAL", 1052, -6.3384),
        ("clutch_usage_compression",
         "High-usage players took a larger share in clutch minutes (slope 1.5031, where a slope below 1 would mean compression). The result runs opposite to the row's name.",
         "CONFIRMED_LOCAL", 8164, 0.5031),
        ("timeout_interrupts_opponent_run__h1",
         "Opponents scored less per minute after a timeout than before it. The test has no comparison with similar runs that had no timeout, so part or all of the drop may be scoring returning to normal.",
         "CONFIRMED_LOCAL", 1357, -0.7314),
        ("timeout_interrupts_opponent_run_replication_2022_23",
         "The same before/after drop appeared in the 2022-23 season, in a test with the same design and the same missing comparison.",
         "REPLICATED", 2544, None),
        ("lineup_continuity_streak_vs_point_diff__2024-25",
         "How long a lineup has stayed together (continuity) measurably relates to point "
         "differential.",
         "CONFIRMED_LOCAL", 2460, 0.0788),
    ]),
    ("null", "Effects that came back null",
     "The individual game-to-game 'streak' shapes -- a player's own B2B shooting efficiency, foul "
     "trouble shifting his teammates' efficiency or shot rate, rest differential, or B2B interacting "
     "with starter minutes -- carry no measurable signal past our baseline. NULL here "
     "means 'no signal past baseline,' not 'streaks are impossible.'", [
        ("player_b2b_scoring_dip",
         "Players' shooting efficiency on zero days of rest was 0.5686 against 0.5739 with at "
         "least one day of rest. The gap was too small to pass this test; no team-level rest effect was removed first.",
         "NULL_LOCAL", 65103, -0.0053),
        ("rest_differential_margin__h1",
         "The rest-day differential between two teams shows no detectable margin effect.",
         "NULL_LOCAL", 1798, -0.018),
        ("foul_trouble_efficiency_shift__h1",
         "Teammates of a starter in foul trouble show no detectable shift in scoring efficiency.",
         "NULL_LOCAL", 5972, -0.09861),
        ("foul_trouble_usage_shift__h1",
         "Teammates of a starter in foul trouble likewise show no detectable shift in how often they shoot (field-goal-attempt rate).",
         "NULL_LOCAL", 5972, 0.00712),
        ("b2b_x_margin_starter_minutes__h1",
         "The interaction of back-to-back rest with point margin shows no detectable "
         "effect on starter minutes.",
         "NULL_LOCAL", 3596, -0.0372),
    ]),
]


def _find(families, hypothesis):
    for f in families:
        if f.get("sport") == "basketball_nba" and f.get("hypothesis") == hypothesis:
            return f
    return None


def _build_claim(fam, reading):
    last = fam["history"][-1]
    return {
        "hypothesis": fam["hypothesis"],
        "verdict": last["verdict"],
        "n": last["n"],
        "effect": last["effect"],
        "corpus": last["corpus"],
        "reading": reading,
    }


def compose():
    """Pure filter/group over the committed fwd_claim_scoreboard.json -- no writes."""
    with open(IN_JSON, encoding="utf-8") as f:
        source = json.load(f)
    families = source["families"]

    groups = []
    for key, title, summary, claim_specs in GROUP_SPECS:
        claims = []
        for hypothesis, reading, expected_verdict, expected_n, expected_effect in claim_specs:
            fam = _find(families, hypothesis)
            if fam is None:
                raise AssertionError(f"missing basketball_nba family: {hypothesis}")
            last = fam["history"][-1]
            if last["verdict"] != expected_verdict or last["n"] != expected_n:
                raise AssertionError(
                    f"{hypothesis}: expected verdict={expected_verdict} n={expected_n}, "
                    f"got verdict={last['verdict']} n={last['n']}")
            if expected_effect is not None and last["effect"] != expected_effect:
                raise AssertionError(
                    f"{hypothesis}: expected effect={expected_effect}, got {last['effect']}")
            claims.append(_build_claim(fam, reading))
        groups.append({
            "key": key,
            "title": title,
            "summary": summary,
            "claims": claims,
        })

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "descriptive_only": True,
        "edge_claimed": False,
        "headline": ("Structural fatigue, rest, and clutch effects in the NBA held "
                     "in our own tests (one, the timeout effect, also replicated) while five other "
                     "game-to-game hot/cold carryover shapes (a player's own B2B dip, teammates' "
                     "shifts when a starter is in foul trouble, rest-differential margin) come back null."),
        "method": ("Our own NBA tests, copied from the committed "
                   "forward-claim scoreboard. This page links no pre-registration file for them, so read them as exploratory. A verdict says whether an effect passed a local test on past data; no forecast is scored. "
                   "It is never a market-relative or money claim. A NULL is not 'streaks do "
                   "not exist'; it is 'this shape carried no measurable signal past the "
                   "baseline'."),
        "source_artifact": "scripts/platformkit/analytics_showcase/out/fwd_claim_scoreboard.json",
        "groups": groups,
        "confounds": [
            "a gate NULL means 'no measurable value past our baseline', NOT 'this never "
            "happens';",
            "effects are raw directional effects on the stated metric, not opponent/venue-"
            "adjusted;",
            "corpora and seasons differ per claim; each row shows its own corpus;",
            'CONFIRMED/REPLICATED are descriptive accuracy findings, never a money-advantage '
            "claim.",
        ],
    }
    return payload


def build():
    payload = compose()
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=True)
    return payload


def _print_summary(payload):
    print(payload["headline"])
    for group in payload["groups"]:
        print(f"[{group['key']}] {group['title']}  ({len(group['claims'])} claims)")
        for c in group["claims"]:
            print(f"    {c['hypothesis']}: {c['verdict']} n={c['n']} effect={c['effect']} "
                  f"corpus={c['corpus']}")


def check():
    payload = compose()
    with open(IN_JSON, encoding="utf-8") as f:
        source = json.load(f)
    families = source["families"]

    assert len(payload["groups"]) == 2, "expected exactly 2 groups"

    real = next(g for g in payload["groups"] if g["key"] == "real")
    null = next(g for g in payload["groups"] if g["key"] == "null")
    assert all(c["verdict"] in ("CONFIRMED_LOCAL", "REPLICATED") for c in real["claims"])
    assert all(c["verdict"] == "NULL_LOCAL" for c in null["claims"])

    for key, _title, _summary, claim_specs in GROUP_SPECS:
        group = next(g for g in payload["groups"] if g["key"] == key)
        assert len(group["claims"]) == len(claim_specs)
        for c in group["claims"]:
            fam = _find(families, c["hypothesis"])
            assert fam is not None, f"missing in source: {c['hypothesis']}"
            last = fam["history"][-1]
            assert c["n"] == last["n"], (c["hypothesis"], "n mismatch")
            assert c["verdict"] == last["verdict"], (c["hypothesis"], "verdict mismatch")
            assert c["corpus"], (c["hypothesis"], "empty corpus")
            assert c["effect"] is None or isinstance(c["effect"], (int, float)), \
                (c["hypothesis"], "effect not numeric/null")

    # spot-check the exact values called out in the task spec
    expected = {
        "b2b_rest_penalty": ("CONFIRMED_LOCAL", 7192, -1.955),
        "three_in_four_fatigue": ("CONFIRMED_LOCAL", 7222, -1.213),
        "clutch_lineup_shortening": ("CONFIRMED_LOCAL", 1052, -6.3384),
        "clutch_usage_compression": ("CONFIRMED_LOCAL", 8164, 0.5031),
        "timeout_interrupts_opponent_run__h1": ("CONFIRMED_LOCAL", 1357, -0.7314),
        "timeout_interrupts_opponent_run_replication_2022_23": ("REPLICATED", 2544, None),
        "lineup_continuity_streak_vs_point_diff__2024-25": ("CONFIRMED_LOCAL", 2460, 0.0788),
        "player_b2b_scoring_dip": ("NULL_LOCAL", 65103, -0.0053),
        "rest_differential_margin__h1": ("NULL_LOCAL", 1798, -0.018),
        "foul_trouble_efficiency_shift__h1": ("NULL_LOCAL", 5972, -0.09861),
        "foul_trouble_usage_shift__h1": ("NULL_LOCAL", 5972, 0.00712),
        "b2b_x_margin_starter_minutes__h1": ("NULL_LOCAL", 3596, -0.0372),
    }
    all_claims = {c["hypothesis"]: c for g in payload["groups"] for c in g["claims"]}
    for hyp, (verdict, n, effect) in expected.items():
        c = all_claims[hyp]
        assert c["verdict"] == verdict, (hyp, c["verdict"], verdict)
        assert c["n"] == n, (hyp, c["n"], n)
        assert c["effect"] == effect, (hyp, c["effect"], effect)

    def _no_nan(x):
        if isinstance(x, float):
            assert not math.isnan(x) and not math.isinf(x)
        elif isinstance(x, dict):
            for v in x.values():
                _no_nan(v)
        elif isinstance(x, list):
            for v in x:
                _no_nan(v)

    _no_nan(payload)
    print("OK")


if __name__ == "__main__":
    if "--check" in sys.argv:
        check()
    else:
        p = build()
        _print_summary(p)
