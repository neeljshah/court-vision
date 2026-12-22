# Football broadcast tracking (work sample, December 2026)

This is the written record of a football tracking sample that turns an ordinary TV broadcast into player
positions on the pitch. Figures and limits are copied from the football page.

- Football tracking page: https://neeljshah.github.io/court-vision/soccer-tracking/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

I built a system that turns a Premier League TV broadcast into a pitch map of players by team, with the ball
on 5 of 7 matches and shirt numbers and names on 4. I trained every network myself.

## How the checks were made

Who checked: an AI reader, not a person. It saw frames and tracks picked at random and was not told what my
system said. Camera, shirt and ball checks: on matches I also used to tune the system, so they do not show how
it would do on a new broadcast. Player detector: tested once on 45 wide-shot frames it never trained on, from
2 matches (the stadium of 1 of those matches also appears in training). False finds: 0.80 a frame on average,
where it marked something that was not a person, in frames with about 12 people each. The three main matches:
Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool.

Only the player detector has a once-only test, on frames it never trained on; the stadium of 1 of those
matches also appears in training. So the camera, shirt and ball results do not show how the system would do on
a new broadcast.

## How it works

| Step | How it works | Spot check |
|---|---|---|
| Find the players | A detector I trained from scratch finds the people in the wide shot. | 511 of 556 people found (92%) by the player detector in the one-time test below. |
| Follow them | A tracker links each player from frame to frame within a camera shot. | Not scored on its own yet. |
| Sort the teams | Kit colour sorts people into the two clubs and, where it can, the officials. | Not scored on its own yet. |
| Work out the camera | The painted pitch lines show where the camera is pointing, so each player can be placed on a drawing of the pitch. | 82 of 90 checked frames with the drawn pitch lines on the painted lines. |
| Read the shirts | A reader I trained finds shirt numbers, and the public team sheet gives the name. | 212 of 215 first-read shirt numbers right, out of those the AI checker could read. |
| Find the ball | A separate network marks the ball. | 276 of 295 checked frames with the ball mark on the ball, over 5 matches. |

## Results

| Number | What it counts, as the football page states it |
|---|---|
| 7 | full broadcasts went in; players are found and placed on their wide main-camera shots |
| 1.06 million | broadcast frames in the 7 matches |
| 100.5 minutes | with players placed on the pitch map, across the 7 matches |
| 212 of 215 | first-read shirt numbers right, out of those the AI checker could read |
| 511 of 556 | people found (92%) by the player detector in the one-time test below |
| 82 of 90 | checked frames with the drawn pitch lines on the painted lines |
| 276 of 295 | checked frames with the ball mark on the ball, over 5 matches |
| 19 of 22 | starters named for 30 seconds or more, best of the four named matches |

### First-read shirt numbers right, out of those the checker could read

The AI checker looked at 240 labelled tracks picked at random from the first reads (the number my reader gives
a track the first time it reads it). It could read the shirt number clearly on 215; my reader got 212 of those
right. On Chelsea 5-0 Huddersfield only the first, strictest reads are shown and checked. The older matches
also show other kinds of label. Each kind was checked the same way on its own and passed the 90% bar: fainter
reads 94 of 102 and reads of every frame 160 of 166; labels carried across a short gap 33 of 34 (only 34 of
100 strips could be read); labels where two routes agree 45 of 46.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 56 of 58 |
| Chelsea 3-2 Arsenal | 51 of 51 |
| Man City 2-1 Liverpool | 58 of 58 |
| Chelsea 5-0 Huddersfield | 47 of 48 |

### Does the drawn pitch line up with the real one? (30 random frames per match)

| Match | Result |
|---|---|
| Man United 1-6 Man City | 28 on, 2 close, 0 off, of 30 frames |
| Chelsea 3-2 Arsenal | 26 on, 4 close, 0 off, of 30 frames |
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

### How much of each broadcast is on the map (minutes with positions, of the broadcast length)

Minutes with at least one player placed on the pitch; 100.5 in total.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 30.1 min of 97.0 |
| Chelsea 3-2 Arsenal | 25.1 min of 97.3 |
| Man City 2-1 Liverpool | 16.9 min of 100.4 |
| Chelsea 4-0 Man United | 13.5 min of 97.0 |
| Chelsea 5-0 Huddersfield | 9.5 min of 97.8 |
| Crystal Palace 0-3 Chelsea | 4.1 min of 97.5 |
| Tottenham 5-3 Chelsea | 1.3 min of 102.5 |

Each match is rounded to a tenth of a minute, so the rows can differ from the total by a tenth.

## What it does today

- Finds people in wide shots: 511 of 556 (92%) in the one-time test. Sorts them into the two teams by kit
  colour.
- Reads shirt numbers where it can see them and takes the names from the public team sheet.
- Marks the ball on 5 of the 7 matches.
- Draws pitch maps, average positions, and time on the map and in each third for each named player.

## What it does not do yet

- I do not claim a position error in metres yet. That needs positions marked by people to compare against.
- Positions come only from the wide shots of live play, 31% of the Man United 1-6 Man City broadcast, 26% of
  the Chelsea 3-2 Arsenal broadcast and 17% of the Man City 2-1 Liverpool broadcast. Replays and close-ups are
  not mapped.
- A player keeps his name only until the TV picture cuts to another camera. After a cut he is a new dot, which
  gets a name again only if his shirt number is read again. Share of player dots with a name over the whole
  match, counted frame by frame: 50% on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal, 45% on Man City
  2-1 Liverpool and 17% on Chelsea 5-0 Huddersfield.
- Some team dots at the touchline are not players. In a random sample of 148 dots within a metre of the
  touchline, 114 were warm-up substitutes, stewards or assistant referees. The map leaves nearly all of these
  out. On Chelsea 3-2 Arsenal, Man City 2-1 Liverpool, Chelsea 5-0 Huddersfield and Crystal Palace 0-3 Chelsea
  the minutes on the map and the shares of dots with a name leave them out too (a dot with a shirt number is
  always kept); on the other three matches those figures still include them.
- No person has checked the results yet; the checks so far are by AI readers.
- Goalkeepers and the player on the ball are not labelled yet, and it runs on recorded matches, not live.
- It runs after the match, on one ordinary desktop graphics card. Finding, following and sorting the players
  takes about as long as the broadcast: 97.9 minutes for a 97.8-minute broadcast (measured once, with other
  jobs running). Finding the ball is the slow step: an estimated 6 hours a match at the rate I measured. A
  whole match, with the camera and ball steps, has not been timed from start to end.
- On Chelsea 5-0 Huddersfield: fewer dots carry a name, because only the strictest shirt read is shown; its
  half-time point is known only to within 5.5 minutes, so 36 named seconds near it are left out of average
  positions.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming
and camera limits.

## What comes next

- Measure position error in metres against positions marked by people.
- Find out why the camera is lost on so much of live play and fix it, to get positions on more of each
  broadcast.
- Link each player across camera cuts using shirt numbers and kit, so more dots carry a name.
- Tell substitutes warming up, stewards and assistant referees at the touchline apart from players, and leave
  them out of every count on every match.
- Have people check the same samples the AI readers checked.
- More matches from more broadcasts and stadiums.
- Retrain the shirt-number reader on reader labels and try the remaining matches again.
- Faster stages and a faster machine, toward live use.
- The same chain for other sports: see the tracking plan by sport.

## Other sports

- Basketball: The earlier basketball pipeline is paused. A new one, built only on my own models, was started
  in December 2026 and has no public result yet. So far it has a people detector trained on labels drawn by AI
  readers. Tested on games it never saw, it is close to good enough to use, but not there yet.
- Tennis: Planned, not started.
- Baseball: Planned, not started.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
