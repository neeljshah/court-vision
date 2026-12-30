# Memory graph: code layout and folder layout

> **Status:** reference page to [MEMORY_GRAPH.md](MEMORY_GRAPH.md), describing the private tree as of June 2026.

> **Repository layout note.** Files named here under `src/`, `api/`, `domains/`, `tests/`, `data/` and most of `scripts/` are in the private repository; reviewers can request read access.

## Code Layout

```
scripts/platformkit/atlas/          # cross-sport drivers + meta generators
    build_all.py                 # main entry; _SPORT_MANIFEST, _EXTRA_GENS, _META_GENS
    obsidian_emit.py             # shared primitives: slug(), frontmatter(), write_note(), md_table()
    graph_report.py              # build_graph_report()
    signals_hub.py               # build_signals_hub()
    archetype_taxonomy.py        # build_taxonomy()
    intelligence_overview.py     # build_intelligence_overview()
    graph_health.py              # build_graph_health()
    world_model.py               # build_world_model()
    base_rates.py                # build_base_rates()
    calibration_segments.py      # build_calibration_segments()

domains/<sport>/                 # per-sport adapter modules
    atlas.py                     # build_atlas() — entry point called by build_all
    atlas_render.py              # rendering helpers (used by atlas.py)
    atlas_h2h.py                 # build_h2h()
    atlas_playstyles.py          # build_playstyles()  (soccer, MLB, tennis)
    atlas_style_matchups.py      # build_style_matchups()
    atlas_style_trends.py        # build_style_trends()
    atlas_scouting.py            # build_scouting()
    atlas_seasons.py             # build_seasons()  (soccer, MLB)
    atlas_scheme_transitions.py  # build_scheme_transitions()  (soccer)
    atlas_home_environment.py    # build_home_environment()  (MLB)

domains/basketball_nba/          # NBA uses memory_atlas* prefix (pre-platform naming)
    memory_atlas.py              # build_atlas()
    memory_atlas_archetypes.py   # build_archetypes()
    memory_atlas_seasons.py      # build_seasons()
    memory_atlas_trends.py       # build_trends()
    memory_atlas_data.py         # shared data-loading helpers
    memory_atlas_render.py       # rendering helpers

tests/platform/
    test_graph_invariants.py     # regression guards for PERSON-FREE + LINK-INTEGRITY
    test_generators_person_free.py  # per-generator invariant tests (hermetic, tmp_path)
    test_graph_report.py
    test_graph_health.py
    test_obsidian_emit.py
```

---

## Vault Layout (after a full build)

```
vault/Sports/
    _Hub.md
    _GraphStats.md
    _Signals_Hub.md
    _Archetype_Taxonomy.md
    _Intelligence_Overview.md
    _Graph_Health.md
    _World_Model.md
    _Base_Rates.md
    _Calibration_Segments.md
    Tennis/
        _Index.md
        Surfaces/{Hard,Clay,Grass}.md
        Matchups/…
        Tournaments/…
        Seasons/…
        Playstyles/…
        StyleMatchups/…
        StyleTrends/…
        Scouting/…
    Soccer/
        _Index.md
        Teams/…
        Leagues/…
        Matchups/…
        Seasons/…
        Playstyles/…
        StyleMatchups/…
        StyleTrends/…
        SchemeTransitions/…
        Scouting/…
    MLB/
        _Index.md
        Teams/…
        Leagues/…
        Matchups/…
        Seasons/…
        Playstyles/…
        StyleMatchups/…
        StyleTrends/…
        HomeEnvironment/…
        Scouting/…
    Basketball_NBA/
        _Index.md
        Teams/…
        Archetypes/…
        Seasons/…
        Trends/…
        Scouting/…
```

---

## Adding a Fifth Sport

1. Create `domains/<sport>/` with a `build_atlas(out_dir, corpus_dir)` function.
2. Add a row to `_SPORT_MANIFEST` in `scripts/platformkit/atlas/build_all.py`.
3. Optionally add `_EXTRA_GENS` rows for the optional builders you implement.
4. Ensure all emitted notes pass `test_generators_person_free` and
   `test_graph_invariants`.

No changes to `kernel/`, `src/`, or any other sport's code are required.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
