# Football broadcast tracking (work sample, December 2026)

This is the written record of a football tracking sample that turns an ordinary TV broadcast into player
positions on the pitch. Figures and limits are copied from the football page.

- Football tracking page: https://neeljshah.github.io/court-vision/soccer-tracking/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

I built a system that turns a Premier League TV broadcast into a pitch map of players, by team, with shirt
numbers, names from the public team sheet and the ball on most matches. I trained every network myself.

## How the checks were made

For the camera, shirt and ball checks, an AI reader looked at frames and tracks picked at random and was not
shown what the system said; no person checked them. The camera was tuned on these same matches, and the shirt
and ball checks were run on them too. The detector was tested once on 45 wide-shot frames it never trained on,
from 2 matches, at 0.80 false boxes a frame; the stadium of 1 of those matches also appears in training. The
three main matches are Chelsea 3-2 Arsenal, Man United 1-6 Man City and Man City 2-1 Liverpool.

Only the player detector has a once-only test, on frames it never trained on; the stadium of 1 of those
matches also appears in training. So the camera, shirt and ball results do not show how the system would do on
a new broadcast.

## How it works

| Step | How it works | Spot check |
|---|---|---|
| Find the players | A detector I trained from scratch finds the people in the wide shot. | 511 of 556 people found by the player detector in a once-only test. |
| Follow them | A tracker links each player from frame to frame within a camera shot. | No separate score on the football page. |
| Sort the teams | Kit colour sorts people into the two clubs and, where it can, the officials. | No separate score on the football page. |
| Work out the camera | The painted pitch lines show where the camera is pointing, so each player can be placed on a drawing of the pitch. | 82 of 90 checked frames with the drawn pitch lines on the painted lines. |
| Read the shirts | A reader I trained finds shirt numbers, and the public team sheet gives the name. | 165 of 167 readable shirt numbers confirmed by an AI reader. |
| Find the ball | A separate network marks the ball. | 165 of 176 checked frames with the ball mark on the ball, three main matches. |

## Results

| Number | What it counts, as the football page states it |
|---|---|
| 7 | full broadcasts processed start to finish |
| 1.06 million | broadcast frames analysed |
| 92% | of people found in wide shots |
| 165 of 167 | readable shirt numbers confirmed by an AI reader |
| 511 of 556 | people found by the player detector in a once-only test |
| 82 of 90 | checked frames with the drawn pitch lines on the painted lines |
| 165 of 176 | checked frames with the ball mark on the ball, three main matches |
| 19 of 22 | starters named 30 seconds or more, best match; 17 of 22 on the others |

### Nearly every readable shirt number matched

The checker could read 167 of 180 tracks picked at random.

| Match | Result |
|---|---|
| Chelsea 3-2 Arsenal | 51 of 51 |
| Man United 1-6 Man City | 56 of 58 |
| Man City 2-1 Liverpool | 58 of 58 |

### Does the drawn pitch line up with the real one? (30 random frames per match)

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

### How much of each match is on the map (minutes with positions)

Minutes of each match where the pitch lines drawn on the picture lined up with the real ones; 102.6 in total.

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

- Finds 92% of people in wide shots and sorts them into the two teams by kit colour.
- Reads shirt numbers where it can see them and takes the names from the public team sheet.
- Marks the ball on 5 of the 7 matches.
- Draws pitch maps, average positions, and time on the map and in each third for each named player.

## What it does not do yet

- I do not claim a position error in metres yet. That needs positions marked by people to compare against.
- Positions come from the wide shots of live play: 26% of the Chelsea 3-2 Arsenal broadcast, 31% of Man United
  1-6 Man City and 17% of Man City 2-1 Liverpool. Replays and close-ups are not mapped.
- A player is followed within one camera shot, and a new track starts after each cut, so only some dots carry
  a name: 26%, 53% and 47% on the same three matches.
- No person has checked the results yet; the checks so far are by AI readers.
- A newer camera fit failed its check on three matches, and refitting on half the frames did not hold up on
  the three main matches.
- Goalkeepers and the player on the ball are not labelled yet, and it runs on recorded matches, not live.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming
and camera limits.

## What comes next

- Measure position error in metres against positions marked by people.
- Find out why the camera is lost on so much of live play and fix it, to get positions on more of each
  broadcast.
- Link each player across camera cuts using shirt numbers and kit, so more dots carry a name.
- Have people check the same samples the AI readers checked.
- More matches from more broadcasts and stadiums.
- Faster stages and a faster machine, toward live use.
- The same chain for other sports: see the tracking plan by sport.

## Other sports

- Basketball: The earlier basketball pipeline is paused. A new one, built only on my own models, was started
  in December 2026 and has no public result yet. So far it has a people detector trained on labels drawn by AI
  readers; on games it never saw, it came close to its bar but has not passed it yet.
- Tennis: Planned, not started.
- Baseball: Planned, not started.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
