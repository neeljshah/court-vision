# Football broadcast tracking (work sample, December 2026)

This is the written record of a football tracking sample that turns an ordinary TV broadcast into player
positions on the pitch. Figures and limits are copied from the football page.

- Football tracking page: https://neeljshah.github.io/court-vision/soccer-tracking/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

I built a system that turns Premier League TV broadcasts into pitch maps: players by team, the ball on 5 of 7
matches, shirt numbers and names on 5. I trained every network myself.

## How the checks were made

Who checked: an AI reader, not a person. It saw frames and tracks picked at random and was not told what my
system said. Camera, team, shirt and ball checks were run on matches I also used to tune the system. So they
do not show how it would do on a new broadcast. Player detector: tested once on 45 wide-shot frames it never
trained on, from 2 matches (the stadium of 1 of those matches also appears in training). False finds: 0.80 a
frame on average, where it marked something that was not a person, in frames with about 12 people each. The
camera figure of 82 of 90 (drawn pitch lines on the painted ones) covers three matches: Man United 1-6 Man
City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool. All were frames that the map keeps. Chelsea 4-0 Man
United uses an older version of the camera step. In its own check, two AI readers each judged the same 40
mapped frames. Of 80 readings, 27 were on the painted lines, 35 close and 18 off. So expect rougher player
positions on Chelsea 4-0 Man United than on those three matches. Its shirt-number check says nothing about
positions. The half-time break on Chelsea 4-0 Man United is known only to within 68 seconds. Teams swap ends
then, but no named player time falls in that gap. On Tottenham 5-3 Chelsea, the same kind of check found the
drawn pitch off the painted lines in 50 of 80 readings. So this page does not use its positions, and its
minutes are left out. The team check covers 300 dots: 60 from each of the 5 matches with names, drawn at
random from the whole match. At most 1 came from any frame, and at most 2 frames from any camera shot. The
dots come from tracks of 2 seconds or more; shorter tracks were not checked. Two AI readers, both the same
model, agreed with each other on every dot. Of those dots, 286 had a team or referee label, and 271 of these
labels were right. The other 14 had no label; most were goalkeepers. This was before the two changes below.
The weak match was Chelsea 5-0 Huddersfield, with 47 of 55 right, under my 90% mark. There, 4 dots showed the
other club. Another 4 were assistant referees shown in a club colour. I have since sorted that match again by
shirt colour; the old step had treated Huddersfield's yellow shirts as grass. On 60 new random dots, 59 labels
were right and 1 could not be judged. A goalkeeper now takes his club's colour when his shirt and his end of
the pitch both fit. Of 60 such labels from the five matches, 59 were right and 1 could not be judged. Of 12
goalkeepers in the first team check, 11 had no team colour. Some still have none, where the new rule does not
recognise them. I set both changes while looking at these same matches, and both AI readers are the same
model. The two changes were never checked together on one match. These checks are not a score for the whole
system. Only the colours on the moving map changed. The shares of player time with a name and the other
figures here still use the old labels. Still wrong: some assistant referees show in a club colour, including
on Man City 2-1 Liverpool and Chelsea 3-2 Arsenal. The goalkeeper rule could not learn the shirt of Arsenal's
goalkeeper, so it never corrects him.

Only the player detector has a once-only test, on frames it never trained on; the stadium of 1 of those
matches also appears in training. So the camera, team, shirt and ball results do not show how the system would
do on a new broadcast.

## How it works

| Step | How it works | Spot check |
|---|---|---|
| Find the players | A detector I trained from scratch finds the people in the wide shot. | 511 of 556 people found (92%) by the player detector in the one-time test below. |
| Follow them | A tracker links each player from frame to frame within a camera shot. | Not scored on its own yet. |
| Sort the teams | Kit colour sorts people into the two clubs and, where it can, the officials. | 271 of 286 labelled dots with the right team or referee, in a sample of 300. |
| Work out the camera | The painted pitch lines show where the camera is pointing, so each player can be placed on a drawing of the pitch. | 82 of 90 checked frames with the drawn pitch lines on the painted lines, over 3 matches. |
| Read the shirts | A reader I trained finds shirt numbers, and the public team sheet gives the name. | 212 of 215 shirt numbers right on my reader's first try, out of those the AI checker could read clearly, on all named matches but Chelsea 4-0 Man United. |
| Find the ball | A separate network marks the ball. | 276 of 295 checked frames with the ball mark on the ball, over 5 matches. |

## Results

| Number | What it counts, as the football page states it |
|---|---|
| 7 | full broadcasts went in; players are found in the wide main-camera shots, and placed on the pitch in 6 matches |
| 1.06 million | broadcast frames in the 7 matches |
| 99.2 minutes | of 6 broadcasts together had the camera worked out and players placed on the map |
| 212 of 215 | shirt numbers right on my reader's first try, out of those the AI checker could read clearly, on all named matches but Chelsea 4-0 Man United |
| 511 of 556 | people found (92%) by the player detector in the one-time test below |
| 271 of 286 | labelled dots with the right team or referee, in a sample of 300 |
| 82 of 90 | checked frames with the drawn pitch lines on the painted lines, over 3 matches |
| 276 of 295 | checked frames with the ball mark on the ball, over 5 matches |
| 19 of 22 | starters named for 30 seconds or more, best of the five named matches |

### First-read shirt numbers right, out of those the checker could read

These counts cover four matches: Man United 1-6 Man City, Chelsea 3-2 Arsenal, Man City 2-1 Liverpool and
Chelsea 5-0 Huddersfield. The AI checker looked at 240 tracks picked at random from them. A track is one
player followed within a camera shot. Each had a first read: the number my reader gave it the first time it
read the shirt. The checker could read the shirt number clearly on 215; my reader got 212 of those right. On
Chelsea 5-0 Huddersfield only the first, strictest reads are shown and checked. Man United 1-6 Man City,
Chelsea 3-2 Arsenal and Man City 2-1 Liverpool also show other kinds of label. Each kind was checked on its
own against a pass mark of 90% right, fixed before the check so a weak result could not be called good after
it. Every kind shown on those matches passed. Fainter reads: 94 of 102. Reads of every frame: 160 of 166.
Carried across a short gap in a track: 33 of 34, but only 34 of 100 samples could be read, so most were not
checked. Two reading methods agree: 45 of 46. On Chelsea 4-0 Man United a first check got 40 of 45, under the
pass mark. I then added a rule that holds a label back when another line-up number sharing a digit was read at
least as often as the label's number. That held back 64 of 1,100 labels. A new check of all kinds of label
together got 55 of 56, not added to the counts above. I cannot say the rule is why it passed.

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

Minutes of broadcast where the camera view was worked out and at least one player was placed on the pitch.
Replays, close-ups and frames where the camera was lost do not count. 99.2 in total on these 6 matches.
Tottenham 5-3 Chelsea is left out, because its drawn pitch was mostly off the painted lines.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 30.1 min of 97.0 |
| Chelsea 3-2 Arsenal | 25.1 min of 97.3 |
| Man City 2-1 Liverpool | 16.9 min of 100.4 |
| Chelsea 4-0 Man United | 13.5 min of 97.0 |
| Chelsea 5-0 Huddersfield | 9.5 min of 97.8 |
| Crystal Palace 0-3 Chelsea | 4.1 min of 97.5 |

Each match is rounded to a tenth of a minute, so the rows can differ from the total by a tenth.

## What it does today

- Finds people in wide shots: 511 of 556 (92%) in the one-time test. Sorts them into the two teams by kit
  colour.
- Reads shirt numbers where it can see them and takes the names from the public team sheet.
- Marks the ball on 5 of the 7 matches.
- Draws pitch maps, average positions, and time on the map and in each third for each named player.

## What it does not do yet

- I do not claim a position error in metres yet. That needs positions marked by people to compare against.
- Positions cover only part of each broadcast: 31% of Man United 1-6 Man City, 26% of Chelsea 3-2 Arsenal and
  17% of Man City 2-1 Liverpool. They come only from wide shots of live play, not replays or close-ups.
- Named share of mapped player time: 50% on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal and 45% on Man
  City 2-1 Liverpool. On Chelsea 4-0 Man United it is 31%, on Chelsea 5-0 Huddersfield 17%.
- Two AI readers agreed on 148 random touchline dots: 114 were not players (warm-up substitutes, stewards or
  assistant referees). Minutes and named shares still include them on Man United 1-6 Man City and Chelsea 4-0
  Man United.
- No person has checked the results yet; the checks so far are by AI readers.
- A name lasts only until the next camera cut. Goalkeepers and the player on the ball are not marked as such
  yet, and it runs on recorded matches, not live.
- On one desktop graphics card, finding, following and sorting players took 97.9 minutes for a 97.8-minute
  broadcast, timed once. From its speed, I estimate the ball network needs 6 hours a match. No match has been
  timed end to end.
- On Chelsea 5-0 Huddersfield, fewer dots carry a name, because only the strictest shirt read is shown. Its
  half-time point is known only to within 5.5 minutes, so 36 named seconds near it are left out of average
  positions.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming,
touchline and camera limits.

## What comes next

- Measure position error in metres against positions marked by people.
- Find out why the camera is lost on so much of live play and fix it, to get positions on more of each
  broadcast.
- Link each player across camera cuts using shirt numbers and kit, so more dots carry a name.
- Tell substitutes warming up, stewards and assistant referees at the touchline apart from players, and leave
  them out of every count on every match.
- Have people check the same samples the AI readers checked.
- More matches from more broadcasts and stadiums.
- Retrain the shirt-number reader on real shirt crops labelled by AI readers, not only synthetic shirts, and
  try the remaining matches again.
- Faster stages and a faster machine, toward live use.
- The same chain for other sports: see the tracking plan by sport.

## Other sports

- Basketball: The earlier basketball pipeline is paused. A new one, built only on my own models, was started
  in December 2026. It is still in development. Placing the court lines passed a check by AI readers on still
  frames from international (FIBA) and US college courts. That version is not checked on new NBA courts. The
  people detector draws slightly too many wrong boxes to pass. Finding the ball has not passed.
- Tennis: Planned, not started.
- Baseball: Planned, not started.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
