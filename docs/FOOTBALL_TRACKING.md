# Football broadcast tracking (work sample, December 2026)

I turned TV footage into a map of the players I could see.
[Watch a move](https://neeljshah.github.io/court-vision/soccer-tracking/) or
[download a sample CSV](https://neeljshah.github.io/court-vision/soccer-tracking/sample_output.csv).

- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- Questions and answers: [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md)

![One frame of the tracking output](assets/football_tracking_map.svg)

## What goes in and what comes out

The TV camera follows the ball. Players slip out of view, and every camera cut breaks their paths. I built a
moving pitch map from Premier League broadcasts and trained every network in it myself. My detector found 511
of 556 people (92%) in wide shots it had not trained on, judged against boxes an AI model drew. My
shirt-number read, one number per track, agreed with an AI reader on 212 of the 215 tracks it could read
clearly. I ran seven full broadcasts. Tottenham 5-3 Chelsea failed my camera check, so I left it out. On the
other six the map is on for 99.2 of their 587 minutes (17%), with at least one person placed, and never all
22. In sampled wide shots the map had 45 of 586 outfield player sightings (8%). On frames I kept, the median
gap between my drawn pitch and the paint was 0.16 m sideways to a line and 0.30 m at a crossing. I have not
measured how far a player is from his true spot. Potential minutes are an upper estimate from random stills
sorted by AI readers: the time I mapped, plus unused wide shots with at least three visible pitch markings.
Both together are about 60% of these six broadcasts.

| Match | Minutes with at least one person | Potential minutes (estimate) | On the moving map | Ball marks shown | Starters named |
|---|---|---|---|---|---|
| Man United 1-6 Man City | 30.1 | 51 | yes | yes | 19 |
| Chelsea 3-2 Arsenal | 25.1 | 67 | yes | yes | 17 |
| Man City 2-1 Liverpool | 16.9 | 63 | yes | yes | 17 |
| Chelsea 4-0 Man United | 13.5 | 55 | yes | yes | 16 |
| Chelsea 5-0 Huddersfield | 9.5 | 55 | yes | yes | 8 |
| Crystal Palace 0-3 Chelsea | 4.1 | 58 | no | no | no |
| Tottenham 5-3 Chelsea | not used | - | no | no | no |

Starters named: how many of the 22 had their name on the map for 30 seconds or more in total. Substitutes are
not counted.

On Man United 1-6 Man City and Chelsea 4-0 Man United my minutes and named shares can still count people on
the touchline who are not players. Unnamed dots out there are at most 1.0% of the club-dot time on those two.
On the other matches I leave flagged tracks out unless they have a shirt number. Across six matches, I sampled
one dot per track by the touchline, and 114 of the 148 both readers agreed on were not players.

## How the checks were made

- No person has marked the test pictures yet. In every picture check the judge was an AI model, which I call
  an AI reader. Two AI readers are two runs of the same model.
- Camera, tracker, position, team, shirt and ball checks were run on matches also used to tune the system
  (choose its settings). They do not show how it would do on a new broadcast.
- Player detector: tested on 45 and 54 wide-shot frames it never trained on, from 4 matches (the stadium of 1
  of those matches also appears in training).

The sample covers only the wide shots of live play.

## How it works

| Step | How it works |
|---|---|
| Find the players | I look for people in the wide shots, the main camera view of live play, and box each one I find. |
| Follow them | I link the boxes from frame to frame. One linked run is a track. It ends when I lose the person or the camera cuts. |
| Sort the teams | I use shirt colours to tell the two clubs and, where I can, the officials apart. |
| Work out the camera | I match the painted lines to a pitch drawing (camera calibration) and place the people on it. Where my line check fails, the map is off. Some poor fits still get through. |
| Read the shirts | For my first read, I average shirt-number scores from up to five pictures per track. I trained the reader on shirts I drew in code. |
| Find the ball | A separate network finds the ball. |

## Results

| What I measured | What I found | Pictures used | Who checked | What this tells me |
|---|---|---|---|---|
| Player detector | 511 of 556 people (92%) found, 0.80 extra boxes a frame; in an earlier test 664 of 752 (88%), 1.59 a frame | 45 and 54 unseen frames | Compared with AI-drawn boxes | Good on wide shots |
| Camera map | 82 of 90 frames the map filter kept had the drawn pitch lines on the painted ones, three matches. A fourth match got 27 of 80 readings, two readings per frame, a fifth 13 of 30 frames | Tuning matches | AI readers | On three matches all 90 frames were on or close; I left one match out |
| Position by pitch zone | 231 of 231 by penalty area or centre circle, 254 of 254 by third, 192 of 192 by near or far side, in clear cases where both readers agreed. The average still passed after 2-metre shifts; a player's error in metres is not measured | Tuning matches | Two AI readers | Coarse zone check only |
| Map against the painted lines | Lines left out of the final aim and zoom: typically 0.16 m to the side (0.06 to 0.39 by match). Line crossings: 0.30 m (0.10 to 0.50), mostly around the penalty areas | Tuning matches; 413 (sides) and 373 (crossings) of 480 sampled frames the map kept | Measured against the paint | Near painted lines only; players not measured |
| Club and referee labels | 271 of 286 labels right, one match under my 90% mark; I then made three fixes, tuned on these same matches | Tuning matches | Two AI readers | Good before the fixes, one weak match |
| Officials | 58 of 60 official labels right on three matches, drawn by label; 16 of 18 on a fourth, not used | Tuning matches | Two AI readers | I did not count missed officials |
| Shirt numbers | 212 of 215 first shirt reads (one number per player track) right where the AI reader could read it, on four matches | Tuning matches | AI reader | Clear reads only; many players not named |
| Ball | 276 of 295 drawn marks on the ball; only 10 of 53 and 14 of 65 visible balls marked right, on two matches | Tuning matches; I checked drawn marks and missed balls separately | AI readers | Most judged marks right; most visible balls missed |

Following the players. Spot check on three matches I tuned on: in 53 wide-shot stills two AI readers agreed on
586 outfield player sightings. My tracker had a box within 30 pixels of 481 (82%). Players both missed are not
counted. The map had 45 of the 586. It was on at only 5 of the 53 stills. Over all wide-shot time on these
three matches it is on for 20%.

### My first shirt reads against an AI reader

I sampled 240 tracks with shirt numbers on four matches. An AI reader, not told my number, could clearly read
215, and my first read matched 212.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 56 of 58 |
| Chelsea 3-2 Arsenal | 51 of 51 |
| Man City 2-1 Liverpool | 58 of 58 |
| Chelsea 5-0 Huddersfield | 47 of 48 |

### Pitch lines against the paint: close on three matches, rougher on four

Each row is one match, on frames the map kept. A row of 30 is 30 frames read once, and a row of 80 is 40
frames read twice.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 28 on, 2 close, 0 off, of 30 frames |
| Chelsea 3-2 Arsenal | 26 on, 4 close, 0 off, of 30 frames |
| Man City 2-1 Liverpool | 28 on, 2 close, 0 off, of 30 frames |
| Chelsea 4-0 Man United | 27 on, 35 close, 18 off, of 80 readings |
| Chelsea 5-0 Huddersfield | 13 on, 14 close, 3 off, of 30 frames |
| Crystal Palace 0-3 Chelsea | 38 on, 38 close, 4 off, of 80 readings |
| Tottenham 5-3 Chelsea | 6 on, 24 close, 50 off, of 80 readings |

### Did I put the player in the right part of the pitch?

On five matches I asked which zone a player stood in. Here I count cases where my dot was clear of a zone line
and two AI readings agreed.

| Question | Result |
|---|---|
| Penalty area, centre circle or elsewhere | 231 of 231 |
| Third of the pitch, from goal to goal | 254 of 254 |
| Near or far side | 192 of 192 |

### Ball marks on the ball, of those an AI reader could judge

Most visible balls get no mark: I marked 10 of 53 correctly on Chelsea 3-2 Arsenal and 14 of 65 on Chelsea 4-0
Man United. Those counts include weaker marks between strong ones. Here I counted only marks the reader could
judge, and on those two matches only marks scoring 0.60 or more.

| Match | Result |
|---|---|
| Man United 1-6 Man City | 54 of 58 |
| Chelsea 3-2 Arsenal | 58 of 59 |
| Man City 2-1 Liverpool | 53 of 59 |
| Chelsea 4-0 Man United | 59 of 59 |
| Chelsea 5-0 Huddersfield | 52 of 60 |

### Chelsea 5-0 Huddersfield, before and after I sorted the shirt colours again

Here I count club and official labels the AI readers agreed were right. I sampled different dots before and
after the change.

| Sample | Labels right out of labels judged |
|---|---|
| Before | 47 of 55 |
| After | 59 of 59 |

### The map is on for 17% of the broadcast time

I mapped six matches, for 4 to 30 minutes each. Tottenham 5-3 Chelsea is left out.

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

- I map visible players by team from recorded wide TV shots.
- My detector found 92% of AI-marked people in unseen wide shots, and 88% (664 of 752) in an earlier test.
- I read shirt numbers. My first read matched 212 of 215 tracks an AI reader could read clearly.
- I add names from the public team sheet and show where the named players appeared.
- I export positions with their times, as in the sample file.

## What it does not do yet

- No player error in metres or standard tracking score (such as HOTA or IDF1) yet: both need marks by people.
- In sampled wide shots, only 8% of outfield player sightings reached the map. It was off in most.
- I miss most visible balls: my map marked 10 of 53 on one match and 14 of 65 on another.
- Paths and names end at every camera cut. Gaps and jumps make speed and distance unreliable.
- I work from recorded matches, not live TV. This sample has no event feed.
- Some goalkeepers have no club colour, and none is labelled as one. I do not show who has the ball.

I have no full-match count of how often a player gets a new track number (ID switches). I followed one player
per clip in the video, in 52 five-second clips from three matches, and checked him about every half second.
From the first agreed sighting in each clip to the last, that adds up to 192 seconds. I counted 15 changes of
track number across those clips. At 46 of 430 checks no track was within 30 pixels of him. Two runs of the
same AI model marked where he was.

The [questions and answers](FOOTBALL_TRACKING_QA.md) give the matches and numbers behind the coverage, naming,
touchline and camera limits.

## What comes next

- First, compare my dots, in metres, with positions people mark on a match I have not used.
- Look at the wide shots I rejected and find where the pitch lines stop matching.
- Test whether shirt numbers and kit colours can link a player again after a camera cut.
- Have people check the same pictures the AI readers saw.
- Try more matches, broadcasts and stadiums.

## How each number was checked

<details>
<summary>Open the full list</summary>

### Who checked, and the player detector

- Claude Sonnet, an Anthropic AI model, read the later camera check on three matches.
- I did not tell the AI reader my answer, but for camera and ball marks it saw my drawing, a weaker kind of
  check.
- I used one network in both detector tests. Close-ups stay weak: 21 of 120 people found in the newer test.
- 7 full broadcasts went in; players are found in the wide main-camera shots, and placed on the pitch in 6
  matches.
- That is 1.06 million frames in 7 matches.
- I trained every network from scratch. AI models made labels for the detector and the ball network.

### Camera and positions

- I picked these 20-second stretches, so they are not typical. Each is one camera shot with the map on for
  over half of the time, and I preferred those without gaps. An AI model checked three pictures of each.
- I removed 14 of my first picks where it flagged two or more misplaced or wrongly coloured dots, and checked
  replacements the same way.
- Still, 16 of the 31 shown have moments without positions, up to about half of the time.
- No player position error in metres is claimed, in the sample file or elsewhere.
- I keep a frame only when at least 95% of the points I sample along the projected lines on grass fall within
  6 pixels of paint.
- I look at the nearest samples at or before and at or after that frame, in the same shot.
- I checked distances on matches I had used for tuning, and only on frames I kept. I kept 57% of the frames
  with tracked positions. I leave the rest out of mapped time and the share of dots with names.
- I looked for the left-out lines within about 2.5 m of the stored map, without refitting the camera's
  position, roll or lens.
- It is not independent of the original camera. With the camera position also refitted the line figure is 0.22
  m, 90% within 0.75 m.
- Typically means the median. I gave each frame equal weight. The 90th percentile was 0.66 m for points on
  lines and 0.83 m for crossings.
- Worst: Chelsea 4-0 Man United on lines (0.39 m), Chelsea 3-2 Arsenal at crossings (0.50 m).
- 67 of 480 frames had too few lines left. My camera model put 2,182 possible crossings in view. I left 640
  out of the final calculation.
- Nine in ten crossings are at the penalty and goal areas. I assumed a 105 by 68 m pitch; a painted line is up
  to 12 cm wide.
- The camera figure, 82 of 90, covers three matches: Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City
  2-1 Liverpool. On Chelsea 5-0 Huddersfield one reader judged 30 frames: 13 on, 14 close, 3 off.
- A stability check of the camera failed. I fitted the camera again on random halves of its fitting frames,
  12, 12 and 11 times on the three main matches.
- On frames I had set aside, fewer then passed my automatic line check, every time.
- The drop was 12.9 to 14.2 percentage points on Man United 1-6 Man City, 2.1 to 2.7 on Chelsea 3-2 Arsenal
  and 4.3 to 4.8 on Man City 2-1 Liverpool. I had allowed a drop of 2 percentage points.
- Chelsea 4-0 Man United uses an older camera step, so expect rougher positions there. Each of the 40 mapped
  frames got two AI readings. Of 80 readings, 27 were on the painted lines, 35 close and 18 off.
- On Tottenham 5-3 Chelsea, this check found the drawn pitch off the painted lines in 50 of 80 readings, so
  its positions and minutes are left out.
- On Crystal Palace 0-3 Chelsea, 38 of 80 readings were on the painted lines, 38 close and 4 off.
- For the position check, two AI readers, both the same model, looked at 300 TV pictures, 60 from each of five
  matches. In each they said where one marked person stood.
- The map agreed in each case where my dot was clear of the boundary and both readers agreed.
- Five more clear cases are left out because the two AI readings differed: in four, one put the player outside
  my zone, and in the fifth, one could not tell.
- Clear of a line means more than 2 metres for penalty areas and the centre circle, 5 for thirds and 4 for
  near or far side.
- I shifted the dots by the same distance in four directions. Even at 4 metres the average still passed. The
  check would miss a map turned right round.
- I mapped at least one person in 99.2 of 587 broadcast minutes across six matches (17%).
- For 52.8 of the 99.2 mapped minutes I had at least 11 dots in club colours. For 9.4 minutes I had at least
  16. I never had 22 at once.
- The median unbroken stretch of a club dot was 1.2 seconds. One in ten lasted longer than 4.9 seconds. Of
  32,411 stretches, 513 lasted longer than 10 seconds and none longer than 30.
- A stretch ends at a missing frame, a change of track or a cut. These counts come from matches I used for
  tuning. They describe what I could put on the map.
- I left out tracks shorter than one second, or two seconds on two matches, so I cannot give a median for all
  tracks.
- Positions cover only part of each broadcast: 31% of Man United 1-6 Man City, 26% of Chelsea 3-2 Arsenal and
  17% of Man City 2-1 Liverpool.
- On the rest: 14% of Chelsea 4-0 Man United, 10% of Chelsea 5-0 Huddersfield and 4% of Crystal Palace 0-3
  Chelsea.
- I add up the frames with at least one person on the pitch map, officials included. I leave out replays,
  close-ups and frames where the camera step failed.
- For the potential minutes, AI readers sorted 1,173 random stills from 7 matches. The two sets of readings
  matched on 289 of 298 stills. Two batches had identical files.
- On the mapped matches I sampled frames that failed the map filter. Only on Chelsea 3-2 Arsenal did I also
  sample frames outside the shots classed as wide. I may still be unable to map some of those views.
- I sampled one dot per track near or beyond the touchline. Two AI readers agreed on 148 of 180: 114 were
  officials or other people who were not players.
- On Chelsea 5-0 Huddersfield, fewer dots carry a name. I fell short when I counted doubtful reads, so I
  checked a fresh sample and show only my strictest reads.
- Its half-time point is known only to within 5.5 minutes, so 36 named seconds near it are left out of average
  positions.
- On Man City 2-1 Liverpool the ball was in midfield for 16% of its mapped ball time. I often missed it there,
  so I show no split.
- On Man City 2-1 Liverpool, Chelsea 4-0 Man United and Chelsea 5-0 Huddersfield the middle third is too low
  for players too. I show only total time there, for up to eight players a club.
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
- I tested each change separately.
- The new colours are used on the moving map and in the counts of club players and unbroken paths. The other
  figures, including time under a name, still use the earlier labels.
- Still wrong: some officials show in a club colour, and a few players show as officials. The goalkeeper rule
  could not learn the shirt of Arsenal's goalkeeper.
- On the moving map, the officials change touches 4 tracks (78 dots), all on Chelsea 3-2 Arsenal.

### Shirts and names

- The shirt figure covers every match with names except Chelsea 4-0 Man United.
- A first read is one number for a track. It is based on the average scores from up to five pictures my number
  network was surest of.
- On three of the matches with extra kinds of label I checked each kind separately against a pass mark of 90%
  right, fixed before the check. I kept those that met it.
- On the other one I checked the kinds together. On the two Man City matches, fainter reads got 94 of 102 and
  reads of every frame 160 of 166.
- On Man City 2-1 Liverpool, labels carried across a short gap in a track got 33 of 34. Only 34 of the 100
  carried samples could be read, so most were not checked.
- On Man United 1-6 Man City the carried labels got 16 of 18, under the mark, with only 18 of 60 samples
  readable, so they are not used.
- On Chelsea 3-2 Arsenal, labels where two reading methods agree got 45 of 46.
- Three kinds failed there and are not used alone: fainter reads 36 of 41, every-frame reads 37 of 46, labels
  carried across a track break 22 of 25.
- On Chelsea 4-0 Man United a first check got 40 of 45, under the pass mark of 90%.
- I then held a label back if its track was also read as a similar number, in at least three frames and at
  least as often as the label's number.
- Similar means another number in that club's line-up that shares a digit. That held back 64 of 1,100 labels.
  The next sample I drew mixed first reads, less certain reads and numbers found by checking every frame.
- It got 55 of 56, not added to the counts above. Every label in it had passed the rule, so it does not test
  the rule itself.
- I know of one wrong shirt number on this match that still reached the map.
- Share of club dots named, before later fixes: 50% on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal and
  45% on Man City 2-1 Liverpool. On Chelsea 4-0 Man United it is 31%, on Chelsea 5-0 Huddersfield 17%.
- The later fixes corrected some colours and hid dots well off the pitch.

### Ball

- For each match I counted only the marks the reader could judge.
- Chelsea 3-2 Arsenal and Chelsea 4-0 Man United first failed, with 43 and 45 right of the 60 frames sampled
  for each. They then passed a second check, on new frames, limited to marks scoring 0.60 or more.
- Crystal Palace 0-3 Chelsea failed at 13 of 60 frames sampled, so no ball is drawn there. My pass mark was
  85%.
- The two matches tested for missed balls are Chelsea 3-2 Arsenal and Chelsea 4-0 Man United. There the count
  above uses only the second check, on marks scoring at least 0.60 out of 1.
- When I counted missed balls, I also allowed weaker marks supported by nearby frames.
- I also tested a retrained ball finder. I had asked for 10 percentage points more visible balls on each of
  two matches.
- It marked 14 of 53 on Chelsea 3-2 Arsenal and no more than before on Chelsea 4-0 Man United, so I kept the
  old one.

### Timing

- I timed one run on a desktop graphics card, with other jobs running. Sorting shots, finding people, tracking
  them and sorting teams took 97.9 minutes for a 97.8-minute broadcast.
- From short runs of the retrained ball network, I estimate about 6 hours a match for that version. No match
  has been timed end to end.

### Also planned

- Faster stages and a faster machine, toward live use.

</details>

## Other sports

- Basketball: I followed people in short clips. The same person can have several tracks. I have no full-game
  result. My court lines passed a check by AI readers on still frames from international (FIBA) and US college
  courts. I used those games for development. A reading is one AI reader's answer on one frame. An answer file
  holds one reader's answers for a batch of frames. Four NBA games had special floors, cup or alternate
  designs with a recoloured lane or a pattern. They differ from an ordinary NBA floor, so I marked them before
  the check and count them apart. On NBA courts they came just short: without four special floors, 94 of 118
  readings were fully on the painted lines (79.7%); the pass mark was 80%. With them it was 119 of 148
  (80.4%). Two answer files covering seven frames were identical, so those frames may have been judged only
  once. Without them the counts are 80 of 104 (76.9%) and 105 of 134 (78.4%). The people detector draws
  slightly too many extra boxes to pass. Finding the ball and reading shirt numbers are not good enough yet.
  The earlier basketball pipeline is paused. The new one, built only on my own models, is still in
  development.
- Tennis: I plan to try the football method here.
- Baseball: I plan to try the football method here.
- The plan for each sport: https://neeljshah.github.io/court-vision/tracking/

## Where the code is

The tracking code is in the private repository; this document and the two pages are the public record. Read
access on request: neeljshah22@gmail.com.
