# Football broadcast tracking (work sample, December 2026)

This is the written record of a football tracking sample that turns an ordinary TV broadcast into player
positions on the pitch. Figures and limits are copied from the football page.

- Football tracking page: https://neeljshah.github.io/court-vision/soccer-tracking/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

I built a system that turns Premier League TV broadcasts into pitch maps: players by team, the ball, shirt
numbers and names. It needs only the broadcast, plus the public team sheet for names, and I trained every
network myself. Of seven matches, six have player positions, on between 4 and 30 of about 97 to 100 broadcast
minutes each, and five have a ball. Near the painted lines the map is typically 0.2 to 0.3 m off on the frames
it keeps; the error of a player's position is not measured yet. Of the 99.2 mapped minutes, 52.8 have 11 or
more of the 22 club players on the map. One player's path there typically runs unbroken for 1.2 seconds, not
counting tracks under one second (two seconds on two matches). Upper limit: wide shots with at least three
visible pitch markings, about 60% of these broadcasts. AI readers sorted random stills to estimate it, on
matches I also used for tuning.

| Match | Minutes with positions | Upper limit (minutes) | Moving map | Ball | Starters named |
|---|---|---|---|---|---|
| Man United 1-6 Man City | 30.1 | 51 | yes | yes | 19 |
| Chelsea 3-2 Arsenal | 25.1 | 67 | yes | yes | 17 |
| Man City 2-1 Liverpool | 16.9 | 63 | yes | yes | 17 |
| Chelsea 4-0 Man United | 13.5 | 55 | yes | yes | 16 |
| Chelsea 5-0 Huddersfield | 9.5 | 55 | yes | yes | 8 |
| Crystal Palace 0-3 Chelsea | 4.1 | 58 | no | no | no |
| Tottenham 5-3 Chelsea | not used | - | no | no | no |

Starters named: how many of the 22 had a name for 30 seconds or more.

Minutes and named shares on Man United 1-6 Man City and Chelsea 4-0 Man United still count touchline people
who are not players. Across six matches, 114 of 148 random touchline dots both readers agreed on were not
players.

## How the checks were made

- Who checked: an AI reader, not a person, not told the answer. For the camera and the drawn ball marks it saw
  the drawing.
- Camera, tracker, position, team, shirt and ball checks were run on matches also used to tune the system, so
  they are not a score for a new broadcast.
- Player detector: tested on 45 and 54 wide-shot frames it never trained on, from 4 matches (the stadium of 1
  of those matches also appears in training).

The sample covers only the wide shots of live play. Only the player detector was tested on frames it never
trained on, in two tests; the stadium of 1 of those matches also appears in training. So the camera, tracker,
position, team, shirt and ball results do not show how the system would do on a new broadcast.

## How it works

| Step | How it works | Spot check |
|---|---|---|
| Find the players | My detector finds people in the wide shot. | 511 of 556 people (92%) found, 0.80 false finds a frame; in an earlier test 664 of 752 (88%), 1.59 a frame. |
| Follow them | A tracker links each player from frame to frame within a camera shot. | Spot check on three matches I tuned on: in 53 wide-shot stills two AI readers, two runs of one model, agreed on 586 outfield players. The tracker had 481 of them (82%). Players both readers missed are not counted. The map had 45 of the 586, because it was on at only 5 of the 53 stills. That was a low draw: over all wide-shot time on these three matches it is on for 20%. |
| Sort the teams | Kit colour sorts people into the two clubs and, where it can, the officials. | 271 of 286 labels right, one match under my 90% mark; I then made three fixes, tuned on these same matches. |
| Work out the camera | The painted pitch lines show where the camera points, so players can be placed. | 82 of 90 frames the map filter kept had the drawn pitch lines on the painted ones, three matches. A fourth match got 27 of 80 readings, a fifth 13 of 30 frames. |
| Read the shirts | A reader finds shirt numbers, and the public team sheet gives the name. | 212 of 215 first shirt reads (one number per player track) right where the AI reader could read it, on four matches. |
| Find the ball | A separate network marks the ball. | 276 of 295 drawn marks on the ball; only 10 of 53 and 14 of 65 visible balls marked right, on two matches. |

## Results

| Measured | Result | Data | Judge | Verdict |
|---|---|---|---|---|
| Player detector | 511 of 556 people (92%) found, 0.80 false finds a frame; in an earlier test 664 of 752 (88%), 1.59 a frame | 45 and 54 unseen frames | Compared with AI-drawn boxes | Good on wide shots |
| Camera map | 82 of 90 frames the map filter kept had the drawn pitch lines on the painted ones, three matches. A fourth match got 27 of 80 readings, a fifth 13 of 30 frames | Tuning matches | AI readers | Good on three, weak on four |
| Position by pitch zone | 231 of 231 by penalty area or centre circle, 254 of 254 by third, 192 of 192 by near or far side, in clear cases where both readers agreed. A map 2 metres off still passes; a player's error in metres is not measured | Tuning matches | Two AI readers | Coarse zone check only |
| Map against the painted lines | Lines not used to aim the camera: typically 0.16 m to the side (0.06 to 0.39 by match). Line crossings: 0.30 m (0.10 to 0.50), mostly around the penalty areas | Tuning matches; 413 (sides) and 373 (crossings) of 480 sampled frames the map kept | Measured against the paint | Near painted lines only; players not measured |
| Teams | 271 of 286 labels right, one match under my 90% mark; I then made three fixes, tuned on these same matches | Tuning matches | Two AI readers | Good before the fixes, one weak match |
| Officials | 58 of 60 official labels right on three matches, drawn by label; 16 of 18 on a fourth, not used | Tuning matches | Two AI readers | Right when labelled; misses not counted |
| Shirt numbers | 212 of 215 first shirt reads (one number per player track) right where the AI reader could read it, on four matches | Tuning matches | AI reader | Right when read; many players not named |
| Ball | 276 of 295 drawn marks on the ball; only 10 of 53 and 14 of 65 visible balls marked right, on two matches | Tuning matches; on those two, only marks scoring 0.60 or more | AI readers | Right when drawn, most balls missed |

### When the shirt could be read, the first read was almost always right

The AI reader could read the shirt on 215 of 240 sampled tracks. Chelsea 4-0 Man United had its own check,
listed below.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 56 of 58 |
| Chelsea 3-2 Arsenal | 51 of 51 |
| Man City 2-1 Liverpool | 58 of 58 |
| Chelsea 5-0 Huddersfield | 47 of 48 |

### On three matches, the frames the map kept have their lines on or close to the paint

30 frames a match, picked at random from those the map kept. Chelsea 4-0 Man United uses an older camera step
and does worse (27 of 80 readings on the lines).

| Match | Result |
|---|---|
| Man United 1-6 Man City | 28 on, 2 close, 0 off, of 30 frames |
| Chelsea 3-2 Arsenal | 26 on, 4 close, 0 off, of 30 frames |
| Man City 2-1 Liverpool | 28 on, 2 close, 0 off, of 30 frames |

### A coarse check: the right part of the pitch, not metres

Clear cases on five matches where two AI readers gave the same answer. An error of 2 metres would still pass.

| Question | Result |
|---|---|
| Penalty area, centre circle or elsewhere | 231 of 231 |
| Left, middle or right third | 254 of 254 |
| Near or far side | 192 of 192 |

### When a ball mark is drawn, it is usually on the ball

Most visible balls get no mark: on two matches the ball was marked right on 10 of 53 and 14 of 65 frames where
it could be seen. On those two, the bars count only marks scoring 0.60 or more out of 1.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 54 of 58 |
| Chelsea 3-2 Arsenal | 58 of 59 |
| Man City 2-1 Liverpool | 53 of 59 |
| Chelsea 4-0 Man United | 59 of 59 |
| Chelsea 5-0 Huddersfield | 52 of 60 |

### Team labels on the weakest match improved after I sorted it again

Labels that were right. Each bar is its own sample, checked by two AI readers.

| Match | Result |
|---|---|
| Chelsea 5-0 Huddersfield, before | 47 of 55 |
| Chelsea 5-0 Huddersfield, after | 59 of 59 |

### 17% of the broadcast minutes are on the map

Tottenham 5-3 Chelsea is left out: its drawn pitch was mostly off the painted lines.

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

- Reads some shirt numbers.
- Draws pitch maps, average positions and time for named players.

## What it does not do yet

- Player position error is not measured: that needs positions marked by people, on a new match.
- It is not for speed, distance or full-match event data.
- It loses the camera on many wide shots.
- A name lasts only until the next camera cut, and it runs on recorded matches, not live.
- Goalkeepers take their club's colour but are not labelled as goalkeepers. The player on the ball is not
  marked.

How often a track changes player over a whole match is not measured. In short clips of up to five seconds from
three tuning matches, 52 players were followed, one per clip, for 192 seconds in all. The track number changed
15 times, and at 46 of 430 checks no track was close to the player. Two AI readers, two runs of one model,
marked where he was.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming,
touchline and camera limits.

## What comes next

- Measure player position error in metres on a new match.
- Find out why the camera is lost so often.
- Link each player across camera cuts.
- Have people check the AI readers' samples.
- More matches, broadcasts and stadiums.

## How each number was checked

### Who checked, and the player detector

- Claude Sonnet, an Anthropic AI model, read the later camera check on three matches.
- Both detector tests used one network. Close-ups stay weak: 21 of 120 people found in the newer test.
- 7 full broadcasts went in; players are found in the wide main-camera shots, and placed on the pitch in 6
  matches.
- That is 1.06 million frames in 7 matches.
- Every network was trained from random weights; the shirt reader learned from synthetic shirts my code draws.

### Camera and positions

- The 20-second stretches are chosen spells of unbroken play, not random ones. In some, up to about half of
  the time has no positions, and the map shows grey rings or an empty pitch.
- No player position error in metres is claimed, in the sample file or elsewhere.
- Spot check on three matches I tuned on: in 53 wide-shot stills two AI readers, two runs of one model, agreed
  on 586 outfield players. The tracker had 481 of them (82%). Players both readers missed are not counted.
- The map had 45 of the 586, because it was on at only 5 of the 53 stills. That was a low draw: over all
  wide-shot time on these three matches it is on for 20%.
- The map filter keeps a frame only when at least 95% of the predicted pitch lines lie within 6 pixels of
  paint. That is measured on the nearest sampled frames before and after it in the same shot.
- The metre check used tuning matches, and frames that had passed the map filter; 57% of frames with tracked
  positions do. Frames that fail it are in no minutes figure and no named share.
- It searched for the left-out lines within about 2.5 m of the stored map, without refitting the camera's
  position, roll or lens.
- It is not independent of the original camera. With the camera position also refitted the line figure is 0.22
  m, 90% within 0.75 m.
- Typically means the median. 90% of lines are within 0.66 m, and of crossings within 0.83 m. Worst: Chelsea
  4-0 Man United on lines (0.39 m), Chelsea 3-2 Arsenal at crossings (0.50 m).
- 67 of 480 frames had too few lines left, and 640 of 2,182 crossings in view could not be measured.
- Nine in ten crossings are at the penalty and goal areas. I assumed a 105 by 68 m pitch; a painted line is up
  to 12 cm wide.
- The camera figure, 82 of 90, covers three matches: Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City
  2-1 Liverpool. On Chelsea 5-0 Huddersfield one reader judged 30 frames: 13 on, 14 close, 3 off.
- A stability check of the camera failed. I refitted it on random halves of the fitting frames, 12, 12 and 11
  times on the three main matches. The measure was the share of held-back frames that pass the map filter.
- No repeat came within 2 percentage points of the full fit.
- Chelsea 4-0 Man United uses an older camera step, so expect rougher positions there. Two AI readers each
  judged the same 40 mapped frames. Of 80 readings, 27 were on the painted lines, 35 close and 18 off.
- On Tottenham 5-3 Chelsea, this check found the drawn pitch off the painted lines in 50 of 80 readings, so
  its positions and minutes are left out.
- On Crystal Palace 0-3 Chelsea, 38 of 80 readings were on the painted lines, 38 close and 4 off.
- For the position check, two AI readers, both the same model, looked at 300 TV pictures, 60 from each of five
  matches. In each they said where one marked person stood.
- The map agreed on every person clear of a zone line whom both readers placed the same way. Four clear cases
  are left out because the readers differed; each time one of them disagreed with the map.
- A map drawn 2 metres off would still pass, and one 4 metres off could. The check would miss a map turned
  right round.
- 99.2 of 587 broadcast minutes on six matches have player positions (17%).
- Of those 99.2 minutes, 9.4 have 16 or more of the 22 club players on the map. No frame has all 22. One path
  in ten passes 4.9 seconds, 513 of 32,411 pass 10 seconds and none passes 30.
- A path breaks when the map filter refuses a frame, when the tracker loses the box or when the player leaves
  the picture. The counts cannot tell the last two apart.
- These are counts on tuning matches, not an accuracy check. Tracks shorter than one second (two seconds on
  two matches) are left off the map and are not counted, so the typical path is really shorter.
- Positions cover only part of each broadcast: 31% of Man United 1-6 Man City, 26% of Chelsea 3-2 Arsenal and
  17% of Man City 2-1 Liverpool.
- On the rest: 14% of Chelsea 4-0 Man United, 10% of Chelsea 5-0 Huddersfield and 4% of Crystal Palace 0-3
  Chelsea.
- A minute counts when the camera view was worked out and at least one player was placed. Replays, close-ups
  and frames where the camera was lost do not count.
- The upper limit comes from 1,173 stills drawn at random from 7 matches and sorted by AI readers. Two agreed
  on 289 of 298.
- It is no promise that the system can use those shots. Wide shots the page's filter missed were sampled only
  on Chelsea 3-2 Arsenal.
- Two AI readers agreed on 148 of 180 random touchline dots: 114 were not players (warm-up substitutes,
  stewards or assistant referees).
- On Chelsea 5-0 Huddersfield, fewer dots carry a name. A first check of all label types missed the pass mark
  when doubtful reads were counted, so only the strictest read is shown, checked on a new draw.
- Its half-time point is known only to within 5.5 minutes, so 36 named seconds near it are left out of average
  positions.
- Man City 2-1 Liverpool is left out of the chart of where the ball was. Its 16% middle third was too low,
  because the ball there was often not placed.
- On Man City 2-1 Liverpool, Chelsea 4-0 Man United and Chelsea 5-0 Huddersfield the middle third is too low
  for players too, so their bars show no split.
- The average positions leave out players named for under 30 seconds.

### Teams

- The team check covers 300 dots: 60 from each of the 5 matches with names, drawn at random.
- Tracks shorter than 2 seconds were not checked. Two AI readers, both the same model, agreed on every dot.
- Of those dots, 286 had a team or referee label, and 271 of these labels were right. The other 14 had no
  label; most were goalkeepers. This was before the three changes below.
- The weak match was Chelsea 5-0 Huddersfield, with 47 of 55 right, under my 90% mark. There, 4 dots showed
  the other club. Another 4 were assistant referees shown in a club colour.
- I have since sorted that match again by shirt colour. On 60 new random dots, 59 labels were right and 1
  could not be judged.
- A goalkeeper now takes his club's colour when his shirt and his end of the pitch both fit. Of 60 such labels
  from the five matches, 59 were right and 1 could not be judged.
- I also picked out the officials by their black shirts on three matches. In a new check, 58 of 60 of those
  labels were right. They were drawn by label, so this is not comparable with the other team checks.
- On Chelsea 4-0 Man United the same change fell just short: 16 of 18 were right, under my 90% mark.
- Of 12 goalkeepers in the first team check, 11 had no team colour. Some still have none.
- No two changes were checked together.
- The new colours are used on the moving map and in the counts of club players and unbroken paths. The shares
  of player time with a name and the other figures still use the old labels.
- Still wrong: some officials show in a club colour, and a few players show as officials. The goalkeeper rule
  could not learn the shirt of Arsenal's goalkeeper.
- On the moving map, the officials change touches 4 tracks (78 dots), all on Chelsea 3-2 Arsenal.

### Shirts and names

- The shirt figure covers every match with names except Chelsea 4-0 Man United.
- A first read is one number for a player within a camera shot, averaged over the five shirt pictures my
  number network was surest of.
- Three matches also show other kinds of label. Each kind was checked on its own against a pass mark of 90%
  right, fixed before the check. Every kind in use passed.
- On the two Man City matches, fainter reads got 94 of 102 and reads of every frame 160 of 166. On Man City
  2-1 Liverpool, labels carried across a short gap in a track got 33 of 34.
- Only 34 of the 100 carried samples could be read, so most were not checked.
- On Man United 1-6 Man City the carried labels got 16 of 18, under the mark, with only 18 of 60 samples
  readable, so they are not used.
- On Chelsea 3-2 Arsenal, labels where two reading methods agree got 45 of 46.
- Three kinds failed there and are not used alone: fainter reads 36 of 41, every-frame reads 37 of 46, labels
  carried across a track break 22 of 25.
- On Chelsea 4-0 Man United a first check got 40 of 45, under the pass mark.
- I then added a rule that holds a label back when another line-up number sharing a digit was read at least as
  often as the label's number. That held back 64 of 1,100 labels.
- A new check of all kinds of label together got 55 of 56, not added to the counts above. I cannot say the
  rule is why it passed.
- Named share of mapped player time: 50% on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal and 45% on Man
  City 2-1 Liverpool. On Chelsea 4-0 Man United it is 31%, on Chelsea 5-0 Huddersfield 17%.

### Ball

- Each match's figure in the chart is counted out of the frames the checker could judge.
- Chelsea 3-2 Arsenal and Chelsea 4-0 Man United first failed, with 43 and 45 right of the 60 frames drawn for
  each. They then passed a second check limited to marks scoring 0.60 or more.
- Crystal Palace 0-3 Chelsea failed at 13 of 60 frames drawn, so no ball is drawn there.
- The two matches tested for missed balls are Chelsea 3-2 Arsenal and Chelsea 4-0 Man United. There the figure
  covers only marks the network gave a score of 0.60 or more out of 1.
- The map draws some weaker marks, which were checked apart.
- I also tested a retrained ball finder. It did not reach the gain I had asked for on either of two matches,
  so I kept the old one.

### Timing

- On one desktop graphics card, finding, following and sorting players took 97.9 minutes for a 97.8-minute
  broadcast, timed once. From its speed, I estimate the ball network needs 6 hours a match. No match has been
  timed end to end.

### Also planned

- Faster stages and a faster machine, toward live use.

## Other sports

- Basketball: The earlier basketball pipeline is paused. A new one, built only on my own models, was started
  in December 2026. It is still in development. Placing the court lines passed a check by AI readers on still
  frames from international (FIBA) and US college courts, all development games. On NBA courts it came just
  short: without four special floors, 94 of 118 readings were fully on the painted lines (79.7%); the pass
  mark was 80%. With them it was 119 of 148 (80.4%). Two answer files covering seven frames were identical, so
  those frames may have been judged only once. Without them the counts are 80 of 104 (76.9%) and 105 of 134
  (78.4%). The people detector draws slightly too many wrong boxes to pass. Finding the ball and reading shirt
  numbers are not good enough yet.
- Tennis: Planned, not started.
- Baseball: Planned, not started.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
