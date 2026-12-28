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
frames in all; players are found only on their wide main-camera shots, and placed on the pitch on six of the
seven matches. It also gives simple per-player and per-team measurements such as average position and team
length, but these measure the system's output; they are not verified football facts.

### Which parts are your own, and what did they learn from?

All of the main parts were written or trained for this project. The people detector, the shirt-number network
and the ball network were each trained from random weights, with no pretrained models. The detector's box
labels were drawn by AI vision models or made by my own code, the number network learned from synthetic shirt
images my code draws, and the ball network learned from frames labelled by AI vision models. The tracker is
classical motion prediction and matching, the team split groups a shirt-colour code per box, and the camera
solve fits the painted pitch lines and follows the picture between frames with classical image matching. Names
come from the public team sheet, not from a model.

### How were the checks made, and why did no person check them?

The checks were read by AI vision models or measured by code, never by a person. For the camera, ball and
shirt checks, frames or tracks were drawn at random and the reader was not told the answer. In the camera
check and the check of drawn ball marks, the reader did see the system's drawing on the picture. A different
model instance read each check and I did not measure how strict each was, so counts across matches are not a
ranking. Pass marks were fixed before these checks: at least 22 of 30 frames on the painted lines with none
off for a refitted camera, 85% of judgeable frames for the ball, and 90% for the extra shirt-number routes. No
player-level truth exists for these matches yet, so these checks show consistency; they are not a substitute
for human labels.

## How well it works

### How good is the player detector?

I tested it on two sets of wide-shot frames it never trained on, two matches each. On the newer 45 frames it
found 511 of 556 people (92%) at 0.80 false boxes a frame. On the earlier 54 frames it found 664 of 752 (88%)
at 1.59. On 35 close-ups of the newer test it found 21 of 120, so close-ups stay weak. In both tests the truth
boxes were drawn by AI vision models, two for each batch. In the newer one a batch was used only when the two
agreed and a control check passed. The stadium of one of its two matches also appears in training through
other matches. A newer version found 517 of 556 at 0.87 false boxes a frame, a difference within noise, so I
report the version that ran the matches.

### How often is the team on a dot right?

In one check, made before the three changes in the next answer, 271 of 286 sampled dots with a label carried
the right one: 254 of 268 club labels and 17 of 18 referee labels. I drew 300 dots at random, 60 from each of
the five matches on the moving map, with at most 1 dot from a frame and 2 frames from a camera shot. They come
from the whole matches, not only from the stretches the page plays. Two AI readers judged each dot without
being told its label, and they agreed with each other on all 300. They are the same model, so they could share
a mistake. Per match: 57 of 58 on Man United 1-6 Man City, 57 of 59 on Chelsea 3-2 Arsenal, 54 of 58 on Man
City 2-1 Liverpool, 56 of 56 on Chelsea 4-0 Man United and 47 of 55 on Chelsea 5-0 Huddersfield. Chelsea 5-0
Huddersfield was the weak one, under the 90% mark I set before the check. There, 4 dots showed the other club
and 4 were assistant referees shown as a club, because the labels then used for that match had no referee
class. Over all five matches 15 labels were wrong: 8 match officials shown as a club, 5 dots shown as the
other club, 1 mark that was neither a player nor an official, and 1 player shown as an official. The other 14
dots had no team label: 12 were players and 2 were officials. Of the 12 goalkeepers in the sample, 11 had no
team colour. This covers only dots from tracks of 2 seconds or more. The tracks of 1 to 2 seconds that the map
also shows were not checked. The limits on the draw mean that some dots were likelier to be picked, so this is
a result for the sample, not for every dot. I also used these five matches to tune the system, so it does not
show how a new broadcast would go. It says nothing about names or positions, and it is not a score for the
whole system.

### What changed after that team check?

Three things, and the moving map now uses all of them. First, I sorted Chelsea 5-0 Huddersfield again. The old
step removes grass by its colour, and Huddersfield's yellow shirts were close enough to be removed with it.
The new step reads the shirt colour from the video: yellow is Huddersfield, blue is Chelsea and dark is an
official. It changed the label of 208 of 1,930 tracks. I then drew 60 new random dots, all from tracks that
were not in the first check. Of their labels, 59 of 59 were right and 1 dot could not be judged. Second, all
five matches now have a goalkeeper rule. It gives a track a club's colour when the track stays mostly in one
penalty area, its shirt is close to that club's goalkeeper shirt, and that club defends that goal. Over the
whole matches it covers 404 tracks. Of those, 57 had shown the other club, and 39 of the 57 were Liverpool's
goalkeeper shown as Manchester City. I checked 60 of its labels, 12 a match: 59 of 59 were right and 1 could
not be judged. Third, on Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool I picked out
the match officials by their black shirts, because many of them had shown as a club. That changed 254 of
10,941 tracks over the whole matches, most of them from a club to official. Another 5 tracks would have
changed but carry a shirt number, so they keep their old label; by my own look 2 of those 5 are the referee. I
checked each match on 60 new dots, before those 5 were put back. Of the official labels, 19 of 20, 19 of 20
and 20 of 20 were right. Of all the labels, 55 of 56, 53 of 56 and 54 of 56 were right. These dots were drawn
by label, about a third of them officials, so the counts cannot be set beside the 271 of 286. On Chelsea 4-0
Man United the same step got 16 of 18 official labels right. That is under the 90% mark set before the check,
so the officials there keep their old labels. On the moving map the three changes are small. In the 20-second
stretches it plays, 33 tracks changed colour (685 dots). The officials change is 4 of those tracks (78 dots),
all on Chelsea 3-2 Arsenal. None of the 57 goalkeeper tracks above is among them. All these checks used two AI
readers that are the same model, and I set all three changes while looking at these same matches, including
the dots of the first check. No two of the changes were checked together on one match. The goalkeeper check
scores the labels the rule gives, not the goalkeepers it misses. Among 40 other tracks from the penalty areas,
which the rule had not labelled, the readers named 5 as goalkeepers: 4 had their own club's colour from the
first sorting and 1 had none. Some faults are left. Some officials still show in a club colour: 2 dots in the
new check of Chelsea 3-2 Arsenal, and by my own look 18 assistant tracks and 1 referee track there, 3 tracks
on Man City 2-1 Liverpool and 4 on Chelsea 5-0 Huddersfield. By the same look, some people became officials by
mistake: 3 Chelsea tracks (41 dots) on Chelsea 5-0 Huddersfield, and 2 players and 2 tracks of the goalkeeper
on Chelsea 3-2 Arsenal. The rule could not learn the shirt of Arsenal's goalkeeper, so if he shows as Chelsea
anywhere, that is not corrected. None of the changes touches tracks of 1 to 2 seconds. The new colours are
used on the moving map and in the counts of club players and unbroken paths. The shares of player time with a
name and the other figures still use the old labels.

### How good is the camera fit?

On the three main matches (Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool, the three
in the camera chart on the page), 82 of 90 randomly drawn frames that pass the map filter had the drawn pitch
lines within about 6 pixels of the painted lines, and the rest were within about 6 to 15 pixels; none were
further off. Per match that is 28, 26 and 28 of 30. The map filter is automatic: it keeps a frame only when,
on the nearest sampled frames before and after it in the same shot, at least 95% of the pitch lines the camera
solve predicts lie within 6 pixels of a painted line. This measures lines against paint, not where a player
stands, and the cameras were tuned on the same matches they were checked on. In 30-frame checks of the cameras
now in use, on every match but Tottenham 5-3 Chelsea, frames off the lines range from 0 of 30 to 6 of 30. On
Chelsea 5-0 Huddersfield it was 13 on, 14 close, 3 off. A larger, later check of three matches is in the next
answer. A check of that 95% bar, pooled over three matches on their earlier cameras, found 1 of 30 passing
frames off, against 9 of 30 at 90 to 95% and 15 of 30 at 80 to 90%. Separately, on Chelsea 4-0 Man United 6 of
30 passing frames were off, so the filter does not catch every miss.

### What did the later, larger camera check find?

It covered three other matches and is not added to the 82 of 90. For each match I drew 40 frames at random
from the frames the map filter keeps, at most 2 from one camera shot. Two AI readers judged every frame, so
each match has 80 readings, two of each frame. The limits were fixed before the check. Tottenham 5-3 Chelsea:
6 readings on the painted lines, 24 close and 50 off (62.5%). That is over the 30% limit, so its positions are
not used and its 1.3 minutes are left out of the total. Chelsea 4-0 Man United: 27 on, 35 close and 18 off
(22.5%). That is between the 15% and 30% limits, so its minutes stay and the page states the result as a
limit. The 30-frame check in the answer above, on the same cameras, gave 17 on, 7 close and 6 off. Crystal
Palace 0-3 Chelsea was the control, a match included to test the check itself: 38 on, 38 close and 4 off
(5.0%), under its 10% limit. So the check counts, and nothing changed for that match. I also tried a stricter
map filter. It was chosen on an earlier check that included some Tottenham 5-3 Chelsea frames, and fixed
before these results. On Chelsea 4-0 Man United it removed only 4 of the 18 off readings. On Tottenham 5-3
Chelsea it removed 40 of 50, but it would drop 71% of that match's mapped frames. So the filter was not
changed. The check compares drawn lines with painted ones. It does not say how many metres a player is from
his true spot.

### Are the dots in the right part of the pitch?

In one check, yes, on every clear case where the two readers agreed. I drew 300 TV pictures, 60 from each of
the five matches on the moving map, and marked one person in each. Two AI readers, who did not see the map,
answered three questions about where he stood. For people clear of a zone line whom both readers placed the
same way, the map agreed each time: 231 of 231 on penalty area, centre circle or elsewhere, 254 of 254 on
left, middle or right third, and 192 of 192 on near or far side. Five more clear cases are left out because
the readers differed: in four, one reader disagreed with the map; in the fifth, one could not tell. People
close to a zone line are counted apart, because either answer is fair there: 68 of 68, 32 of 32 and 69 of 69.
The readers gave the same answer on 99.7%, 95.7% and 93.7% of the pictures. On near or far side, both could
not tell on 20. This does not give an error in metres. If every position were 2 metres off, the hardest
question would still score 99.5%, and at 4 metres 94.4%, over the 90% pass mark. At 6 metres it would score
88.5% and fail. So the check rules out gross errors, not small ones. It also cannot see a map turned right
round together with its camera. Pictures were drawn so that penalty areas and the centre circle came up more
often than they do in play. Both readers are the same model, so they could share a mistake, and I tuned the
cameras on these same matches. It is not a result for a new broadcast.

### How good is shirt-number reading?

On four of the five matches with names an AI reader saw eight crops from each of 240 labelled tracks drawn at
random. It could read the number clearly on 215 and saw the claimed number on 212: 51 of 51 on Chelsea 3-2
Arsenal, 56 of 58 on Man United 1-6 Man City, 58 of 58 on Man City 2-1 Liverpool and 47 of 48 on Chelsea 5-0
Huddersfield. These are first reads by my number network. A first read is one number for a track, averaged
over the five shirt pictures the network was surest of. On Chelsea 5-0 Huddersfield the first check, with all
label types, did not meet the bar when reads with some doubt were counted as readable, so only first reads are
shown there, checked on a fresh draw. That draw used new tracks, but 5 of its player-and-shot pairs also
appear in the first draw, so the two draws are not fully independent. The first three matches also show other
label types, and each extra route was checked on its own, on strips drawn only from that type, counting clear
reads only: on Man United 1-6 Man City and Man City 2-1 Liverpool the fainter reads (94 of 102) and the
every-frame reads (160 of 166, which includes a later check of labels added after the camera refit); on Man
City 2-1 Liverpool labels carried across a short gap (33 of 34, with only 34 of 100 strips readable, so most
of that sample could not be checked); on Chelsea 3-2 Arsenal labels where two reading methods agree (45 of
46). Each passed the 90% bar fixed beforehand, so a weak result could not be called good after the check. On
Chelsea 3-2 Arsenal the fainter reads (36 of 41), every-frame reads (37 of 46) and labels carried across a
track break (22 of 25) all fell under that bar, so they are not used on their own. On Man United 1-6 Man City
the carried labels got 16 of 18, also under the bar, with only 18 of 60 strips readable, so they are not used.
This check does not test whether a track switches player between crops; a separate look at the crops on Man
United 1-6 Man City found 1 switch and 3 unsure out of 60.

### How was Chelsea 4-0 Man United checked, and what is held back there?

Here one check mixed all three kinds of label: first reads, fainter reads and reads of every frame. The AI
reader saw 60 labelled tracks drawn at random, 30 from each club, from labels not linked to an earlier sample.
It could read the number clearly on 56 and saw the claimed number on 55. By kind that is 35 of 36 first reads,
11 of 11 fainter reads and 9 of 9 reads of every frame. Because the draw mixed the kinds, these counts are not
added to the figures for the other four matches. An earlier check of this match gave 40 of 45 on clear reads,
under the 90% bar, so its names were not shown then. The new check passes the same bar with or without the
reads the AI reader marked as doubtful. In between I added a rule. It holds a label back when another number
in that club's line-up shares a digit with it and was read at least as often as the claimed number, on at
least 3 frames. A doubled read counts for the single digit: a read of 33 counts as a 3, unless the doubled
number is itself in the line-up. Here it holds back 64 of 1,100 labels. The rule was chosen partly on this
match's own earlier misses. On other earlier samples from this match and Chelsea 5-0 Huddersfield, read by a
different version of the number reader, it caught 0 of 12 wrong labels (reads with some doubt counted). So I
cannot say the rule is why the new check passed. Three labels known to be wrong are still in use: each says 27
where the AI reader saw 21, and the players with those two numbers both started the match. Only one of the
three reaches the map, on 2 frames (0.08 seconds), but there may be others like them. Of the 1,036 labels in
use on this match, only 597 have any frame on the map. So the check scores labels, not what a viewer sees. The
new check is one reader and one draw of 60: 37 first reads, 14 fainter reads and 9 reads of every frame. They
cover only 19 different players (10 Chelsea, 9 Man United), so many samples show the same player. On some of
the 60 the reader was not sure that every crop showed the same player. It is a development check on a match I
used to build the system, not a test on new footage. It is about shirt numbers, not about where the dots are:
positions on this match are rough, as the later camera check shows.

### How good is the ball detection, and on which matches?

A first pass of the ball network ran on every fifth wide-shot frame of all seven matches, 141,904 frames. The
ball is drawn on five of them, and on those five it was then re-run on every frame: the ball shown on the map
comes from that rerun. Each drawn match passed a bar set beforehand, the marked spot on the ball in at least
85% of judgeable frames: 58 of 59 on Chelsea 3-2 Arsenal, 54 of 58 on Man United 1-6 Man City, 53 of 59 on Man
City 2-1 Liverpool, 59 of 59 on Chelsea 4-0 Man United and 52 of 60 on Chelsea 5-0 Huddersfield. Chelsea 3-2
Arsenal and Chelsea 4-0 Man United first failed, with 43 and 45 right of the 60 frames drawn for each; both
passed a second check limited to frames where the ball network's confidence was 0.60 or more. Crystal Palace
0-3 Chelsea failed at 13 of 60, so no ball is drawn there. I also trained the network further on 467 labelled
frames from two of these matches, and tested it once on other wide-shot frames drawn at random from the same
two. It had to show the ball in the right place at least 10 percentage points more often on both. On Chelsea
3-2 Arsenal it did so on 14 of the 53 frames where the readers could see the ball, against 10 with the old
one. On Chelsea 4-0 Man United it was 14 of 65 with both, and the new one made 2 wrong marks where the old one
made 0. So I kept the old one. These counts also show that the page leaves the ball out on most frames where
it can be seen. The ball is placed where it meets the grass, so a high ball is drawn too far away.

### How are players named, and why do only some dots carry a name?

A track never crosses a camera cut: after every cut each player starts a new track, and a name comes back only
when his shirt number is read again (or, on one match, when a label is carried across a short break inside one
shot). The club and the name then come from the line-up that the read number fits. Because players are
followed in short spells, few dots carry a name: counted frame by frame over the whole match, 50% of player
dots on Man United 1-6 Man City, 26% on Chelsea 3-2 Arsenal, 45% on Man City 2-1 Liverpool, 31% on Chelsea 4-0
Man United and 17% on Chelsea 5-0 Huddersfield, where only the strictest read is shown. On Man United 1-6 Man
City, 19 of 22 starters are named for 30 seconds or more; on Chelsea 3-2 Arsenal and Man City 2-1 Liverpool it
is 17 of 22, on Chelsea 4-0 Man United 16 of 22 and on Chelsea 5-0 Huddersfield 8 of 22. On Chelsea 5-0
Huddersfield the half-time point is known only to within 5.5 minutes, so 36 named seconds near it are left out
of average positions. On Chelsea 4-0 Man United it is known to within 68 seconds, with no named seconds inside
that window; the substitutes' shirt numbers there come from one public team sheet. Goalkeepers are not
resolved yet.

## Where it breaks

### What share of a broadcast gets positions, and why not more?

Positions cover 26% of the Chelsea 3-2 Arsenal broadcast, 31% of Man United 1-6 Man City, 17% of Man City 2-1
Liverpool, 14% of Chelsea 4-0 Man United, 10% of Chelsea 5-0 Huddersfield and 4% of Crystal Palace 0-3
Chelsea. Across six matches, players are placed on the pitch on 99.2 minutes. Tottenham 5-3 Chelsea is left
out, because its cameras failed the later check described above. Three steps each remove time: only the wide
shot of live play is mapped, the camera has to be solved on it, and the frame then has to pass the map filter.
In the first half of Chelsea 3-2 Arsenal, for example, the broadcast is 47.7 minutes, the wide live view 34.4,
frames with a camera solve 19.0 and frames on the map 11.7. The camera solve holds on some views more than
others. On Man City 2-1 Liverpool the picture is centred on the middle third in 44% of frames with a camera
solve but in 17% of frames that pass the filter, so the map under-counts the middle third there. The same gap
is 18% against 6% on Chelsea 4-0 Man United and 17% against 8% on Chelsea 5-0 Huddersfield, so the page shows
no split by third for players on those three. The two matches that are not on the moving map have the same
kind of gap, but the page shows no shares by third for them. Some dots near the touchline are not players: in
a random sample of dots within a metre of it, two AI readers agreed on 148 of 180, and 114 of those were
warm-up substitutes, stewards or assistant referees. The map leaves nearly all of them out. On Chelsea 3-2
Arsenal, Man City 2-1 Liverpool, Chelsea 5-0 Huddersfield and Crystal Palace 0-3 Chelsea the minutes on the
map and the shares of dots with a name leave them out too (a dot with a shirt number is always kept); on Man
United 1-6 Man City and Chelsea 4-0 Man United those figures still include them. Crystal Palace 0-3 Chelsea
and Tottenham 5-3 Chelsea are not shown on the page's moving map and have no names.

### Why has position accuracy in metres not been scored, and what would it take?

Near the painted lines the map is typically 0.16 m off to the side, and 0.30 m at line crossings, on frames
the filter kept from six matches used for tuning. By match the first figure runs from 0.06 to 0.39 m and the
second from 0.10 to 0.50 m; 90% are within 0.66 m and 0.83 m. Nine in ten of the crossings are at the penalty
and goal areas. The check is not independent of the original camera, and only 57% of frames with tracked
positions pass the filter. That is the map near the painted lines; the error of a player's position is not
measured. There is nothing to score players against yet: no test against held-back ground-truth positions has
been run on these matches. The camera checks compare drawn pitch lines with painted lines, which is not the
same as where a player's feet are. Two related numbers are not accuracy either: on Chelsea 3-2 Arsenal 99.58%
of foot points from tracks of 2 seconds or more sit inside the pitch plus 2 m (counted on its earlier
cameras), which is a sanity count, and on each of two matches a mapped player is within 5 m of the ball on 77%
of frames with the ball on the map, which is agreement between two detectors that share the same camera solve.
Scoring it needs hand-marked positions on some matches to compare against. Distances are also likely too high,
because frame-to-frame jitter adds metres.

### Where does the camera fit fail?

A refit of the cameras with a pitch-crown term (the near side of the pitch sits a little lower than a flat
plane) failed its check on three matches: Chelsea 5-0 Huddersfield read 24 on the lines, 5 close and 1 off;
Chelsea 4-0 Man United 4 on, 8 close and 17 off (1 could not be judged); Tottenham 5-3 Chelsea 0 on, 12 close
and 18 off. Those matches keep their earlier cameras. On Tottenham 5-3 Chelsea the earlier cameras failed a
check too (the later camera check, above). The stability check failed too: I repeated the refit 12, 12 and 11
times on the three main matches, each on a different random half of the fitting frames, scored on held-back
frames no fit used, and no repeat came within 2 percentage points of the full fit. On Man United 1-6 Man City
the repeats passed the filter on 74.4 to 75.7% of held-back frames, against 88.6% for the full fit and 74.0%
for the earlier cameras. So the refit keeps only part of its gain on half the frames.

### Which results would carry to an unseen match, and which were tuned on the matches shown?

Only the detector was tested on frames it never trained on: 511 of 556 people found in one test, 664 of 752 in
an earlier one; the stadium of one of the four test matches also appears in training. The camera solves were
tuned on the same matches they are checked on, and the tracker, position, team, shirt and ball checks were run
on those matches too. So none of the camera, tracker, position, team, number or ball results show how the
system would do on a new broadcast. All seven matches are Premier League broadcasts with one TV feed each, so
I would not assume any result holds for other leagues or feeds.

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

First, measure player position error in metres against hand-marked positions on a new match, because it is the
number a reader most needs and the one I cannot give. Second, find out why the camera is lost on so much of
live play and fix it, to get positions on more of each broadcast, since coverage limits everything after it.
Third, link each player across camera cuts using shirt numbers and kit, so more dots carry a name. After that
come people checking the same samples the AI readers checked, and more matches from more broadcasts and
stadiums. These are plans, not results.

### What about other sports?

Football is the working sample, and nothing here shows that another sport works. The earlier basketball
pipeline is paused. A new one, built only on my own models, was started in December 2026 and is still in
development. Its first checks, passed and failed, are on the plan page. Tennis and baseball are planned, not
started. The plan by sport is at https://neeljshah.github.io/court-vision/tracking/ .
