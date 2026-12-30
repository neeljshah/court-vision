# domains

One folder per sport: NBA, MLB, soccer and tennis. What is public here is each sport's
**hypothesis ledger**. Each line records one result with its corpus, sample size and verdict, NULL
results kept. A hypothesis can recur, and some could not be tested. The adapter code that produced them is not here: the engine is private by design.

## Open these first

1. [basketball_nba/knowledge/validation_ledger.jsonl](basketball_nba/knowledge/validation_ledger.jsonl) (89 rows)
2. [mlb/knowledge/validation_ledger.jsonl](mlb/knowledge/validation_ledger.jsonl) (86 rows)
3. [soccer/knowledge/validation_ledger.jsonl](soccer/knowledge/validation_ledger.jsonl) (64 rows)

Then [tennis](tennis/knowledge/validation_ledger.jsonl) (52 rows): 291 rows in all.

A verdict in these files describes what was measured in the data. It is not a claim of a betting
return. For the headline numbers see the [evidence packet](../docs/JOB_EVIDENCE_PACKET.md); for
the design see [docs/PLATFORM.md](../docs/PLATFORM.md).
