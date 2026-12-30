# Security Policy

## Reporting a vulnerability

Email **neeljshah22@gmail.com** with the subject `CourtVision security`. Please include the
affected path or URL, reproduction steps, and impact. Do not open a public issue for anything
that exposes a credential, a private path, or a way to place or alter an order.

You can expect an acknowledgement within 72 hours.

## Scope

- This repository and the static site at https://neeljshah.github.io/court-vision/.
- The site is a static export: it has no login, no server-side state, and collects no user data.

## How this repository is protected

- `data/`, `vault/`, and planning trees are not part of the maintained `master` tree today. Older
  branches and commits predate the public/private split (2026-09-17) and do not all meet this rule.
  A local pre-push guard
  (`scripts/hooks/prepush_guard.py`), when installed, refuses a push that touches a private tree or
  adds a credential pattern, and refuses non-fast-forward updates.
- Secrets belong in environment variables only; the private repository's `.env.example` lists names, never values. GitHub secret scanning and push protection are on. This describes current practice, not every older commit.
- The order-lifecycle code has no reachable live path by default: it sits behind two gates plus
  a hard refusal in the code, and is tested against a mock exchange (`scripts/platformkit/execution/executor/`).
- Before the site is built, its published JSON is checked for parse errors, non-finite numbers and
  expected shape (`webapp/scripts/verify-public-json.mjs`). That check is not a secrets scrub.
