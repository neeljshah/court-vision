# Football broadcast tracking (work sample, December 2026)

This is the written record of a football tracking sample that turns an ordinary TV broadcast into player
positions on the pitch. Figures and limits are copied from the football page.

- Football tracking page: https://neeljshah.github.io/court-vision/soccer-tracking/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

I built a system that watches a normal Premier League broadcast and turns it into player positions on the
pitch, with teams, shirt numbers, names and the ball. It uses only the TV picture, with no stadium cameras and
no sensors. I built it and trained its networks myself. Seven full broadcasts have gone through it so far.

## How the checks were made

The camera, ball and shirt checks use frames and tracks picked at random, judged by a separate vision model
that was not shown what the system said. The detector test uses held-out frames. None of it was checked by
hand. The three main matches are Chelsea 3-2 Arsenal, Man United 1-6 Man City and Man City 2-1 Liverpool.

Only the detector result is a once-only test on held-out frames. The camera, shirt and ball results were
measured on matches I also worked on, so they do not show how the system would do on a new broadcast.

## How it works

| Step | How it works | Spot check |
|---|---|---|
| Find the players | A detector I trained from scratch finds the people in the wide shot. | 511 of 556 found (a once-only test on 45 held-out wide-shot frames from 2 matches). |
| Follow them | A tracker links each player from frame to frame within a camera shot. | No separate score on the football page. |
| Sort the teams | Kit colour sorts people into the two clubs and, where it can, the officials. | No separate score on the football page. |
| Work out the camera | The painted pitch lines show where the camera is pointing, which turns pixels into metres. | On the painted lines in 82 of 90 spot-checked frames, close in the other 8, three main matches. |
| Read the shirts | A reader I trained finds shirt numbers, and the public team sheet gives the name. | 165 of 167 readable numbers matched, three main matches (the checker could read 167 of 180 tracks picked at random). |
| Find the ball | A separate network marks the ball. | On the ball in 165 of 176 judged frames, three main matches. |

## Results

| Number | What it counts, as the football page states it |
|---|---|
| 7 | full broadcasts processed start to finish |
| 1.06 million | broadcast frames analysed |
| 92% | of people found in wide shots (511 of 556) |
| 165 of 167 | shirt numbers right, of those the checker could read |
| 82 of 90 | camera spot checks right on the painted lines, three main matches; the other 8 were close and none were off |
| 165 of 176 | judged frames with the mark on the ball, three main matches; 59 of 59 on Chelsea 4-0 Man United |
| 51 of 51 and 58 of 58 | readable shirt numbers matched on two of the three main matches |
| 19 of 22 | starters named for 30 seconds or more in Man United 1-6 Man City; 17 and 17 on the other two main matches |
| 0.80 | false boxes per frame from the player detector |
| From scratch | Every network was trained from random weights, with no pretrained models; the shirt reader learned from synthetic shirts my code draws. |

### Nearly every readable shirt number matched

The checker could read 167 of 180 tracks picked at random.

| Match | Result |
|---|---|
| Chelsea 3-2 Arsenal | 51 of 51 |
| Man United 1-6 Man City | 56 of 58 |
| Man City 2-1 Liverpool | 58 of 58 |

### Camera lines sit on or close to the painted lines

| Match | Result |
|---|---|
| Chelsea 3-2 Arsenal | 26 on, 4 close, 0 off, of 30 frames |
| Man United 1-6 Man City | 28 on, 2 close, 0 off, of 30 frames |
| Man City 2-1 Liverpool | 28 on, 2 close, 0 off, of 30 frames |

### The ball mark sits on the ball in most checked frames

Counted when the marked spot was on the ball, out of the frames the checker could judge.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 54 of 58 |
| Chelsea 3-2 Arsenal | 58 of 59 |
| Man City 2-1 Liverpool | 53 of 59 |
| Chelsea 4-0 Man United | 59 of 59 |
| Chelsea 5-0 Huddersfield | 52 of 60 |

### Minutes that pass the camera filter, per match

102.6 minutes in total across seven matches. The filter is automatic and keeps frames where the camera solve
lines up.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 30.1 min |
| Chelsea 3-2 Arsenal | 27.1 min |
| Man City 2-1 Liverpool | 16.9 min |
| Chelsea 4-0 Man United | 13.5 min |
| Chelsea 5-0 Huddersfield | 9.5 min |
| Crystal Palace 0-3 Chelsea | 4.1 min |
| Tottenham 5-3 Chelsea | 1.3 min |

Each match is rounded to a tenth of a minute, so the rows can differ from the total by a tenth.

## What it does today

- Finds players in the wide shots of a whole broadcast and follows them within each shot.
- Places them on the pitch from one TV camera.
- Sorts people into the two teams by kit colour.
- Reads shirt numbers and names players from the team sheet (19 of 22 starters named for 30 seconds or more in
  Man United 1-6 Man City).
- Marks the ball on five of the seven matches.
- Draws pitch maps, average positions and time on the map for each named player.

## What it does not do yet

- Positions cover 26% of the Chelsea 3-2 Arsenal broadcast, 31% of Man United 1-6 Man City and 17% of Man City
  2-1 Liverpool. Only the wide live view is mapped; replays and close-ups are skipped.
- Position accuracy in metres has not been scored yet. That needs hand-marked positions to compare against.
- A player is followed in short spells, so only some dots carry a name: 26%, 53% and 47% on the same three
  matches.
- Camera refits failed on three matches, and the camera stability checks have not passed yet.
- Goalkeepers and the ball carrier are not labelled reliably.
- It processes recorded matches and has not been run live.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming
and camera limits.

## What comes next

- Measure position error in metres against hand-marked positions.
- Join each player into one track for the whole match, using shirt numbers and kit.
- Cover more of the broadcast by handling more camera angles.
- Add passes, shots and possession by combining positions with the ball and public line-ups.
- More matches and more leagues.
- Speed up processing toward live use.
- The same chain for other sports: see the tracking plan by sport.

## Other sports

- Basketball: An earlier basketball pipeline detected and tracked players, fitted the court lines and tried to
  identify players. It has been paused since 2026-09-17. Its audit accepted no game as coordinate-quality
  evidence, and the tracked features showed no measured forecast lift.
- Tennis: Planned, not started.
- Baseball: Planned, not started.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
