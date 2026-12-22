# Football broadcast tracking: questions and answers

These are the questions a sceptical football data scientist would ask about my broadcast tracking work sample,
with plain answers. The short summary is in [FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md) and the live page is
https://neeljshah.github.io/court-vision/soccer-tracking/ .

## What it is

### What exactly goes in, and what comes out?

One TV broadcast per match goes in: 1,920 by 1,080 pixels, 25 frames a second on six matches and 29.97 on Man
City 2-1 Liverpool. Out come player positions on the pitch from the wide shot of live play, split into two
teams, with a shirt number and a name from the public team sheet where a number was read, and a ball position
on five of the seven matches. Seven full Premier League broadcasts have gone in so far, 1.06 million broadcast
frames in all; players are found and placed only on their wide main-camera shots. It also gives simple
per-player and per-team measurements such as average position and team length, but these measure the system's
output; they are not verified football facts.

### Which parts are your own, and what did they learn from?

All of the main parts were written or trained for this project. The people detector, the shirt-number network
and the ball network were each trained from random weights, with no pretrained models. The detector's box
labels were drawn by AI vision models or made by my own code, the number network learned from synthetic shirt
images my code draws, and the ball network learned from frames labelled by AI vision models. The tracker is
classical motion prediction and matching, the team split groups a shirt-colour code per box, and the camera
solve fits the painted pitch lines and follows the picture between frames with classical image matching. Names
come from the public team sheet, not from a model.

### How were the checks made, and why did no person check them?

Every check was read by an AI vision model, never by a person. For the camera, ball and shirt checks, frames
or tracks were drawn at random and the reader saw only the images, not what the system claimed. A different
model instance read each check and I did not measure how strict each was, so counts across matches are not a
ranking. Pass marks were fixed before these checks: at least 22 of 30 frames on the painted lines with none
off for a refitted camera, 85% of judgeable frames for the ball, and 90% for the extra shirt-number routes. No
player-level truth exists for these matches yet, so these checks show consistency; they are not a substitute
for human labels.

## How well it works

### How good is the player detector?

On a once-only test of 45 wide-shot frames it never trained on, from two matches, the detector found 511 of
556 people (92%) at 0.80 false boxes a frame. On 35 close-up frames from the same test it found 21 of 120
people, so close-ups stay weak. The truth boxes were drawn by AI vision models, two for each batch, and a
batch was used only when the two agreed and a control check passed. The stadium of one of the two test matches
also appears in training through other matches. A newer version found 517 of 556 at 0.87 false boxes a frame,
a difference within noise, so I report the version that ran the matches.

### How good is the camera fit?

On the three main matches (Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool, the three
in the camera chart on the page), 82 of 90 randomly drawn frames that pass the map filter had the drawn pitch
lines within about 6 pixels of the painted lines, and the rest were within about 6 to 15 pixels; none were
further off. Per match that is 26, 28 and 28 of 30. The map filter is automatic: it keeps a frame only when,
on the nearest sampled frames before and after it in the same shot, at least 95% of the pitch lines the camera
solve predicts lie within 6 pixels of a painted line. This measures lines against paint, not where a player
stands, and the cameras were tuned on the same matches they were checked on. Six of the seven matches have a
check on the cameras now in use; frames off the lines range from 0 of 30 to 6 of 30. A check of that 95% bar,
pooled over three matches on their earlier cameras, found 1 of 30 passing frames off, against 9 of 30 at 90 to
95% and 15 of 30 at 80 to 90%. Separately, on Chelsea 4-0 Man United 6 of 30 passing frames were off, so the
filter does not catch every miss.

### How good is shirt-number reading?

On the four matches with names an AI reader saw eight crops from each of 240 labelled tracks drawn at random.
It could read the number clearly on 215 and saw the claimed number on 212: 51 of 51 on Chelsea 3-2 Arsenal, 56
of 58 on Man United 1-6 Man City, 58 of 58 on Man City 2-1 Liverpool and 47 of 48 on Chelsea 5-0 Huddersfield.
These are first reads by my number network. On Chelsea 5-0 Huddersfield the first check, with all label types,
did not meet the bar when reads with some doubt were counted as readable, so only first reads are shown there,
checked on a fresh draw. That draw used new tracks, but 5 of its player-and-shot pairs also appear in the
first draw, so the two draws are not fully independent. The first three matches also show other label types,
and each extra route was checked on its own, on strips drawn only from that type, counting clear reads only:
on Man United 1-6 Man City and Man City 2-1 Liverpool the fainter reads (94 of 102) and the every-frame reads
(160 of 166, which includes a later check of labels added after the camera refit); on Man City 2-1 Liverpool
labels carried across a short gap (33 of 34, with only 34 of 100 strips readable, so most of that sample could
not be checked); on Chelsea 3-2 Arsenal labels where two reading methods agree (45 of 46). Each passed the 90%
bar fixed beforehand, so a weak result could not be called good after the check. On Chelsea 3-2 Arsenal the
fainter reads (36 of 41), every-frame reads (37 of 46) and labels carried across a track break (22 of 25) all
fell under that bar, so they are not used on their own. This check does not test whether a track switches
player between crops; a separate look at the crops on Man United 1-6 Man City found 1 switch and 3 unsure out
of 60.

### How good is the ball detection, and on which matches?

A first pass of the ball network ran on every fifth wide-shot frame of all seven matches, 141,904 frames. The
ball is drawn on five of them, and on those five it was then re-run on every frame: the ball shown on the map
comes from that rerun. Each drawn match passed a bar set beforehand, the marked spot on the ball in at least
85% of judgeable frames: 58 of 59 on Chelsea 3-2 Arsenal, 54 of 58 on Man United 1-6 Man City, 53 of 59 on Man
City 2-1 Liverpool, 59 of 59 on Chelsea 4-0 Man United and 52 of 60 on Chelsea 5-0 Huddersfield. Chelsea 3-2
Arsenal and Chelsea 4-0 Man United first failed at 43 of 60 and 45 of 60; both passed a second check limited
to frames where the ball network's confidence was 0.60 or more. Crystal Palace 0-3 Chelsea failed at 13 of 60,
so no ball is drawn there. The ball is placed where it meets the grass, so a high ball is drawn too far away.

### How are players named, and why do only some dots carry a name?

A track never crosses a camera cut: after every cut each player starts a new track, and a name comes back only
when his shirt number is read again (or, on one match, when a label is carried across a short break inside one
shot). The club and the name then come from the line-up that the read number fits. Because players are
followed in short spells, few dots carry a name: counted frame by frame over the whole match, 50% of player
dots on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal, 45% on Man City 2-1 Liverpool and 17% on Chelsea
5-0 Huddersfield, where only the strictest read is shown. On Man United 1-6 Man City, 19 of 22 starters are
named for 30 seconds or more; on Chelsea 3-2 Arsenal and Man City 2-1 Liverpool it is 17 of 22, and on Chelsea
5-0 Huddersfield 8 of 22. On that match the half-time point is known only to within 5.5 minutes, so 36 named
seconds near it are left out of average positions. Goalkeepers are not resolved yet.

## Where it breaks

### What share of a broadcast gets positions, and why not more?

Positions cover 26% of the Chelsea 3-2 Arsenal broadcast, 31% of Man United 1-6 Man City and 17% of Man City
2-1 Liverpool. Across all seven matches, players are placed on the pitch on 100.5 minutes. Three steps each
remove time: only the wide shot of live play is mapped, the camera has to be solved on it, and the frame then
has to pass the map filter. In the first half of Chelsea 3-2 Arsenal, for example, the broadcast is 47.7
minutes, the wide live view 34.4, frames with a camera solve 19.0 and frames on the map 11.7. The camera solve
holds on some views more than others. On Man City 2-1 Liverpool the picture is centred on the middle third in
44% of frames with a camera solve but in 17% of frames that pass the filter, so the map under-counts the
middle third there. Some dots near the touchline are not players: in a random sample of 148 dots within a
metre of it, 114 were warm-up substitutes, stewards or assistant referees. The map leaves nearly all of them
out. On Chelsea 3-2 Arsenal, Man City 2-1 Liverpool, Chelsea 5-0 Huddersfield and Crystal Palace 0-3 Chelsea
the minutes on the map and the shares of dots with a name leave them out too (a dot with a shirt number is
always kept); on Man United 1-6 Man City, Chelsea 4-0 Man United and Tottenham 5-3 Chelsea those figures still
include them.

### Why has position accuracy in metres not been scored, and what would it take?

Because there is nothing to score against yet: no test against held-back ground-truth positions has been run
on these matches. The camera checks compare drawn pitch lines with painted lines, which is not the same as
where a player's feet are. Two related numbers are not accuracy either: on Chelsea 3-2 Arsenal 99.58% of foot
points from tracks of 2 seconds or more sit inside the pitch plus 2 m (counted on its earlier cameras), which
is a sanity count, and on each of two matches a mapped player is within 5 m of the ball on 77% of frames with
the ball on the map, which is agreement between two detectors that share the same camera solve. Scoring it
needs hand-marked positions on some matches to compare against. Distances are also likely too high, because
frame-to-frame jitter adds metres.

### Where does the camera fit fail?

A refit of the cameras with a pitch-crown term (the near side of the pitch sits a little lower than a flat
plane) failed its check on three matches: Chelsea 5-0 Huddersfield read 24 on the lines, 5 close and 1 off;
Chelsea 4-0 Man United 4 on, 8 close and 17 off (1 could not be judged); Tottenham 5-3 Chelsea 0 on, 12 close
and 18 off. Those matches keep their earlier cameras. The stability check failed too: I repeated the refit 12,
12 and 11 times on the three main matches, each on a different random half of the fitting frames, scored on
held-back frames no fit used, and no repeat came within 2 percentage points of the full fit. On Man United 1-6
Man City the repeats passed the filter on 74.4 to 75.7% of held-back frames, against 88.6% for the full fit
and 74.0% for the earlier cameras. So the refit keeps only part of its gain on half the frames.

### Which results would carry to an unseen match, and which were tuned on the matches shown?

Only the detector result was a once-only test, on frames it never trained on: 511 of 556 people found; the
stadium of one of the two test matches also appears in training. The camera solves were tuned on the same
matches they are checked on, and the shirt and ball checks were run on those matches too. So none of the
camera, number or ball results show how the system would do on a new broadcast. All seven matches are Premier
League broadcasts with one TV feed each, so I would not assume any result holds for other leagues or feeds.

### How does this compare with commercial tracking?

No comparison with any commercial tracking data has been made, so I make no claim either way. It is also not
like for like: one broadcast feed per match, positions only where the camera can be solved, and no
player-level truth. A player is measured only while he is on screen and the frame passes the filter, so his
average position sits nearer to where the play was than a stadium tracking system would put it.

## What comes next

### Can it run live?

Not yet. It processes recorded matches and has not been run live. On the earlier runs that made these matches,
the main chain took between 55 and 130 minutes per full broadcast, not counting the camera solves and the ball
network, which ran separately; the hardware was not recorded. The football page gives a later, separate timing
of finding, following and sorting the players on one broadcast, measured once with other jobs running; its
ball time is an estimate at the rate I measured, not a timed run. Speeding it up toward live use is on the
list of next steps, and I have no live result to show.

### What would you do first with more time?

First, measure position error in metres against hand-marked positions, because it is the number a reader most
needs and the one I cannot give. Second, find out why the camera is lost on so much of live play and fix it,
to get positions on more of each broadcast, since coverage limits everything after it. Third, link each player
across camera cuts using shirt numbers and kit, so more dots carry a name. After that come people checking the
same samples the AI readers checked, and more matches from more broadcasts and stadiums. These are plans, not
results.

### What about other sports?

Football is the working sample, and nothing here shows that another sport works. The earlier basketball
pipeline is paused. A new one, built only on my own models, was started in December 2026 and has no public
result yet. So far it has a people detector trained on labels drawn by AI readers; on games it never saw, it
came close to its bar but has not passed it yet. Tennis and baseball are planned, not started. The plan by
sport is at https://neeljshah.github.io/court-vision/tracking/ .
