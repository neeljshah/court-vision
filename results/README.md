# results/

**Status (2026-12-30): current list of what this folder holds.** Two of the files are old records and say so.

Committed artifacts read by the evidence pages. Nothing here is a betting-edge, ROI or dollar claim.

| File | What it is | Where it is cited |
|---|---|---|
| `winprob_walk_forward_results.json` | NBA win probability, 3-fold walk-forward: Brier 0.1930 (std 0.0084), n=1,473; no market baseline in the artifact. Read it as optimistic: the blend weights were fitted on the games that were scored ([model list](../docs/models/model-registry.md)) | EVIDENCE.md section A |
| `holdout_metrics.csv`, `holdout_metrics.png` | LEGACY small-sample placeholder from an early prop-model smoke run (480 holdout rows, 2,400 training rows). Superseded by the production-model chronological holdout in docs/JOB_EVIDENCE_PACKET.md section 3 (20,354 player-games: PTS MAE 4.83, REB 1.92, AST 1.39, FG3M 0.89). Do not quote the CSV's numbers; it is kept because this repository supersedes artifacts by adding the correction, not by deleting the record | superseded |
| `STATUS.md` | an earlier status note from the same smoke run; historical | historical |

To recompute a current result instead, run `python -m scripts.platformkit.eval_gate.verify_public` from the repository root: it
scores the published soccer forecasts again and names the rows that need private data.

The reliability diagrams and CLV plots an earlier version of this page promised were never produced
here: the earlier computer-vision ingest program that would have fed them is paused, and the forward paper
series has run since 2026-10-06 but has zero qualifying weeks for gate G6 (docs/GO_LIVE_GATES.md). Calibration curves with intervals live on the
analytics site (https://neeljshah.github.io/court-vision/analytics/calibration/) and under
docs/evidence/calibration/.
