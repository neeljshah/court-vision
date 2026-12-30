# Football broadcast tracking: questions and answers

[Watch the tracking sample](https://neeljshah.github.io/court-vision/soccer-tracking/) or [read how I built it](FOOTBALL_TRACKING.md).

## What it is

### What exactly goes in, and what comes out?

One TV broadcast per match goes in: 1,920 by 1,080 pixels, 25 frames a second on six matches and 29.97 on Man
City 2-1 Liverpool. Out come positions on the pitch from the wide shots of live play, split into two teams,
with a shirt number and a name from the public team sheet where I read a number, and a ball position on five
of the seven matches. I have run seven full Premier League broadcasts. I look for people only in the wide
main-camera shots, and I placed them on the pitch map on six of the seven matches. The system also gives
simple measurements such as average position and team length, but these measure its own output. They are not
verified football facts.

### Which parts are your own, and what did they learn from?

I built the tracker and trained the networks for this project. I trained the people detector, the shirt-number
network and the ball network from scratch, with no pretrained models. The detector's box labels were drawn by
AI vision models or made by my own code. The number network learned from synthetic shirt images my code draws.
The ball network learned from frames labelled by AI vision models. The tracker is classical motion prediction
and matching. The team split groups a shirt-colour code per box. The camera solve fits the painted pitch lines
and follows the picture between frames with classical image matching. Names come from the public team sheet,
not from a model.

### Who checked the results, and what could they see?

I scored the checks with AI vision models or with code. Every reader was an AI model, not a person. Where I
mention a separate review of the pictures, that is an observation, not a scored check. For the camera, ball
and shirt checks I drew frames or tracks at random and did not tell the reader the answer. In the camera check
and the check of drawn ball marks, the reader did see my drawing on the picture. A different run of the model
read each check and I did not measure how strict each was, so counts across matches are not a ranking.

I fixed the pass marks before these checks: at least 22 of 30 frames on the painted lines with none off for a
refitted camera, 85% of the frames the reader could judge for the ball, and 90% for the extra shirt-number
routes. I have no independent set of player positions marked by people. Two runs of the same AI model can
share a mistake.

## How well it works

### How good is the player detector?

I tested it on two sets of wide-shot frames it never trained on, two matches each. On the newer 45 frames it
found 511 of 556 people (92%), with 0.80 extra boxes a frame against the AI labels. On the earlier 54 frames
it found 664 of 752 (88%), with 1.59. On 35 close-ups of the newer test it found 21 of 120, so close-ups stay
weak. In both tests I compared it with boxes drawn by AI vision models, two for each batch. In the newer one a
batch was used only when the two agreed and a control check passed. The stadium of one of its two matches also
appears in training through other matches. A newer version found 517 of 556, with 0.87 extra boxes a frame.
That difference is within noise, so I report the version that ran the matches.

### How often is the team on a dot right?

In one check, made before the three changes in the next answer, 271 of 286 sampled dots with a label carried
the right one: 254 of 268 club labels and 17 of 18 referee labels. I drew 300 dots at random, 60 from each of
the five matches on the moving map, with at most one dot from a frame and two frames from a camera shot. They
come from the whole matches, not only from the stretches the page plays. Two AI readers judged each dot
without being told its label, and they agreed with each other on all of them. They are the same model, so they
could share a mistake.

Per match: 57 of 58 on Man United 1-6 Man City, 57 of 59 on Chelsea 3-2 Arsenal, 54 of 58 on Man City 2-1
Liverpool, 56 of 56 on Chelsea 4-0 Man United and 47 of 55 on Chelsea 5-0 Huddersfield. Chelsea 5-0
Huddersfield was the weak one, under the 90% mark I set before the check. There, 4 dots showed the other club
and 4 were assistant referees shown as a club, because the labels then used for that match had no referee
class.

Over all five matches 15 labels were wrong: 8 match officials shown as a club, 5 dots shown as the other club,
1 mark that was neither a player nor an official, and 1 player shown as an official. The other 14 dots had no
team label: 12 were players and 2 were officials. Of the 12 goalkeepers in the sample, 11 had no team colour.

This covers only dots from tracks of 2 seconds or more. The tracks of 1 to 2 seconds that the map also shows
were not checked. The limits on the draw mean that some dots were likelier to be picked, so this is a result
for the sample, not for every dot. I also used these five matches to tune the system, so it does not show how
a new broadcast would go. It says nothing about names or positions, and it is not a score for the whole
system.

### What changed after that team check?

Three things, and the moving map now uses all of them.

First, I sorted Chelsea 5-0 Huddersfield again. The old step removes grass by its colour, and Huddersfield's
yellow shirts were close enough to be removed with it. The new step reads the shirt colour from the video:
yellow is Huddersfield, blue is Chelsea and dark is an official. It changed the label of 208 of 1,930 tracks.
I then drew 60 new random dots, all from tracks that were not in the first check. Of their labels, 59 of 59
were right and 1 dot could not be judged.

Second, all five matches now have a goalkeeper rule. It gives a track a club's colour when the track stays
mostly in one penalty area, its shirt is close to that club's goalkeeper shirt, and that club defends that
goal. Over the whole matches it covers 404 tracks. Of those, 57 had shown the other club, and on 39 of them
the rule changed Manchester City to Liverpool. I checked 60 of its labels, 12 a match: 59 of 59 were right and
1 could not be judged. The check scores the labels the rule gives, not the goalkeepers it misses. Among 40
other tracks from the penalty areas, which the rule had not labelled, the readers named 5 as goalkeepers: 4
had their own club's colour from the first sorting and 1 had none.

Third, on Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool I picked out the match
officials by their black shirts, because many of them had shown as a club. That changed 254 of 10,941 tracks
over the whole matches, most of them from a club to official. Another 5 tracks would have changed but carry a
shirt number, so they keep their old label. In a separate review of the pictures, 2 of those looked like the
referee. I checked each match on 60 new dots, before those tracks were put back. Of the official labels, 19 of
20, 19 of 20 and 20 of 20 were right. Of all the labels, 55 of 56, 53 of 56 and 54 of 56 were right. These
dots were drawn by label, about a third of them officials, so the counts cannot be set beside those of the
first team check. On Chelsea 4-0 Man United the same step got 16 of 18 official labels right. That is under
the 90% mark set before the check, so the officials there keep their old labels.

On the moving map the three changes are small. In the 20-second stretches it plays, 33 tracks changed colour
(685 dots). The officials change is 4 of those tracks (78 dots), all on Chelsea 3-2 Arsenal. None of the 57
goalkeeper tracks above is among them.

All these checks used two AI readers that are the same model, and I set all three changes while looking at
these same matches, including the dots of the first check. No two of the changes were checked together on one
match.

Some faults are left. In the new check of Chelsea 3-2 Arsenal, 2 officials still showed in a club colour. The
separate review of the pictures flagged more: 18 assistant tracks and 1 referee track there, 3 tracks on Man
City 2-1 Liverpool and 4 on Chelsea 5-0 Huddersfield. In that review some people also looked wrongly marked as
officials: 3 Chelsea tracks (41 dots) on Chelsea 5-0 Huddersfield, and 2 players and 2 tracks of the
goalkeeper on Chelsea 3-2 Arsenal. The rule could not learn the shirt of Arsenal's goalkeeper, so if he shows
as Chelsea anywhere, that is not corrected. None of the changes touches tracks of 1 to 2 seconds. The new
colours are used on the moving map and in the counts of dots in club colours and unbroken paths. The other
figures, including time under a name, still use the earlier labels.

### How good is the camera fit?

The three main matches are Man United 1-6 Man City, Chelsea 3-2 Arsenal and Man City 2-1 Liverpool, the three
in the first camera chart on the page. There, 82 of 90 randomly drawn frames that pass the map filter had the
drawn pitch lines within about 6 pixels of the painted lines. The rest were within about 6 to 15 pixels, and
none were further off. Per match that is 28, 26 and 28 of 30. This measures lines against paint, not where a
player stands, and I tuned the cameras on the same matches.

The map filter is automatic. It keeps a frame only when at least 95% of the points I sample along the
projected lines on grass fall within 6 pixels of paint. It looks at the nearest scored frames at or before and
at or after that frame, in the same shot. I checked that limit on three matches with their earlier cameras. Of
30 passing frames 1 was off, against 9 of 30 at 90 to 95% and 15 of 30 at 80 to 90%.

In 30-frame checks of the cameras now in use, on every match but Tottenham 5-3 Chelsea, frames off the lines
range from 0 of 30 to 6 of 30. The highest was Chelsea 4-0 Man United, so the filter does not catch every
miss. On Chelsea 5-0 Huddersfield it was 13 on, 14 close and 3 off. A larger, later check of three matches is
in the next answer.

### What did the later, larger camera check find?

It covered three other matches and is not added to the 82 of 90. For each match I drew 40 frames at random
from the frames the map filter keeps, at most two from one camera shot. Two AI readers judged every frame, so
each match has 80 readings, two of each frame. The limits were fixed before the check.

Tottenham 5-3 Chelsea: 6 readings on the painted lines, 24 close and 50 off (62.5%). That is over the 30%
limit, so its positions are not used and its 1.3 minutes are left out of the total.

Chelsea 4-0 Man United: 27 on, 35 close and 18 off (22.5%). That is between the 15% and 30% limits, so its
minutes stay and the page states the result as a limit. The 30-frame check in the answer above, on the same
cameras, gave 17 on, 7 close and 6 off.

Crystal Palace 0-3 Chelsea was the control, a match included to test the check itself: 38 on, 38 close and 4
off (5.0%), under its 10% limit. So the check counts, and nothing changed for that match.

I also tried a stricter map filter. It was chosen on an earlier check that included some Tottenham 5-3 Chelsea
frames, and fixed before these results. On Chelsea 4-0 Man United it removed only 4 of 18 off readings. On
Tottenham 5-3 Chelsea it removed 40 of 50, but it would drop 71% of that match's mapped frames. So the filter
was not changed. The check compares drawn lines with painted ones. It does not say how many metres a player is
from his true spot.

### Are the dots in the right part of the pitch?

In one check, yes, on every clear case where the two readers agreed. I drew 300 TV pictures, 60 from each of
the five matches on the moving map, and marked one person in each. Two AI readers, who did not see the map,
answered three questions about where he stood. I called a dot clear if over 2 metres from the line of the
penalty area or centre circle, 5 for thirds and 4 for sides. Where my dot was clear and both readers gave the
same answer, the map agreed each time: 231 of 231 on penalty area, centre circle or elsewhere, 254 of 254 on
left, middle or right third, and 192 of 192 on near or far side.

Five other answers about clear cases are left out because the readers differed: in four, one reader disagreed
with the map; in the fifth, one could not tell. Dots close to a zone line are counted apart, because either
answer is fair there: 68 of 68, 32 of 32 and 69 of 69. The readers gave the same answer on 99.7%, 95.7% and
93.7% of the pictures. On near or far side, both could not tell on 20.

This does not give an error in metres. I shifted the dots by the same distance in four directions. On average
the hardest question still scored 99.5% at 2 metres and 94.4% at 4 metres, over the 90% pass mark. At 6 metres
it scored 88.5%, which would fail. That tells me how the zone test responds to those shifts. It cannot tell me
how far each dot moved. It also cannot see a map turned right round together with its camera.

I drew the pictures so that penalty areas and the centre circle came up more often than they do in play. Both
readers are the same model, so they could share a mistake, and I tuned the cameras on these same matches. It
is not a result for a new broadcast.

### How good is shirt-number reading?

On four of the five matches with names an AI reader saw eight crops from each of 240 labelled tracks drawn at
random. It could read the number clearly on 215 and saw the claimed number on 212: 51 of 51 on Chelsea 3-2
Arsenal, 56 of 58 on Man United 1-6 Man City, 58 of 58 on Man City 2-1 Liverpool and 47 of 48 on Chelsea 5-0
Huddersfield. These are first reads by my number network. A first read is one number for a track, based on the
average scores from up to five pictures the network was surest of.

On Chelsea 5-0 Huddersfield a first check mixed all label types. It got 52 of 58 when doubtful reads counted.
That was below my 90% mark, so I show only first reads there and checked them on a fresh sample. I used new
tracks. In 5 pairs of old and new tracks, the same club and shirt number came up in the same camera shot. The
samples overlap.

The first three matches also show other label types. I checked each type on its own, counting clear reads
only. Each met the 90% mark I set before the check. On Man United 1-6 Man City and Man City 2-1 Liverpool,
fainter reads got 94 of 102 and reads of every frame 160 of 166, which includes a later check of labels added
after the camera refit. On Man City 2-1 Liverpool, labels carried across a short gap got 33 of 34. Only 34 of
100 samples could be read, so most were not checked. On Chelsea 3-2 Arsenal, labels where two reading methods
agree got 45 of 46.

Some types fell under the mark, so I do not use them on their own. On Chelsea 3-2 Arsenal those were fainter
reads (36 of 41), reads of every frame (37 of 46) and labels carried across a track break (22 of 25). On Man
United 1-6 Man City the carried labels got 16 of 18, with only 18 of 60 samples readable. This check does not
test whether a track switches player between crops. When the reader looked for that on Man United 1-6 Man
City, it found 1 switch and 3 unsure among the same 60 tracks.

### How was Chelsea 4-0 Man United checked, and what is held back there?

Here one check mixed all three kinds of label: first reads, fainter reads and reads of every frame. The AI
reader saw 60 labelled tracks drawn at random, 30 from each club, from labels not linked to an earlier sample.
Of the tracks it could read clearly, it saw the claimed number on 55 of 56. By kind that is 35 of 36 first
reads, 11 of 11 fainter reads and 9 of 9 reads of every frame. Because the draw mixed the kinds, these counts
are not added to the figures for the other four matches. An earlier check of this match gave 40 of 45 on clear
reads, under the 90% mark, so its names were not shown then. The new check passes the same mark with or
without the reads the AI reader marked as doubtful.

In between I added a rule. It holds a label back when another number in that club's line-up shares a digit
with it and was read at least as often as the claimed number, on at least 3 frames. A doubled read counts for
the single digit: a read of 33 counts as a 3, unless the doubled number is itself in the line-up. Here it
holds back 64 of 1,100 labels. The rule was chosen partly on this match's own earlier misses. On other earlier
samples from this match and Chelsea 5-0 Huddersfield, read by a different version of the number reader, it
caught 0 of 12 wrong labels (reads with some doubt counted). So I cannot say the rule is why the new check
passed.

Three labels known to be wrong are still in use: each says 27 where the AI reader saw 21, and the players with
those two numbers both started the match. Only one of the three reaches the map, on 2 frames (0.08 seconds),
but there may be others like them. Of the 1,036 labels in use on this match, only 597 have any frame on the
map. So the check scores labels, not what a viewer sees.

The new check is one reader and one draw: 37 first reads, 14 fainter reads and 9 reads of every frame. They
carry 19 different names (10 Chelsea, 9 Man United). Some names recur. On some of the samples the reader was
not sure that every crop showed the same player. It is a development check on a match I used to build the
system, not a test on new footage. It is about shirt numbers, not about where the dots are: positions on this
match are rough, as the later camera check shows.

### How good is the ball detection, and on which matches?

I ran the ball finder on every frame of the five matches where I show the ball. For the check of drawn marks I
sampled frames on each match. Each passed the mark I set beforehand, with my mark on the ball in at least 85%
of the frames the reader could judge: 58 of 59 on Chelsea 3-2 Arsenal, 54 of 58 on Man United 1-6 Man City, 53
of 59 on Man City 2-1 Liverpool, 59 of 59 on Chelsea 4-0 Man United and 52 of 60 on Chelsea 5-0 Huddersfield.
Together that is 276 of 295.

Chelsea 3-2 Arsenal and Chelsea 4-0 Man United failed a first check, with 43 of 60 and 45 of 60 on the ball.
The figures above come from a second check on new frames. For that check of drawn marks I sampled only marks
scoring at least 0.60. I also draw some weaker marks between strong ones. In separate checks of those weaker
marks I got 56 of 60 and 57 of 59. Crystal Palace 0-3 Chelsea failed at 13 of 60, so no ball is drawn there.

I miss most visible balls. I trained the network further on 467 labelled frames from two of these matches, and
tested it once on other wide-shot frames drawn at random from the same two. A mark counted when it was close
to the middle of the two readers' marks: within 12 pixels, or 60% of the ball's width if that was more. When I
counted visible balls I also allowed the weaker marks between strong ones. It had to find at least 10
percentage points more on both matches. On Chelsea 3-2 Arsenal it found 14 of 53 visible balls, against 10
with the old one. On Chelsea 4-0 Man United it was 14 of 65 with both, and the new one made 2 wrong marks
where the old one made 0. So I kept the old one.

I place the ball where it meets the grass. If I treat a high ball as one on the ground, I draw it too far from
the camera.

### Can I follow the same player by his track number through a move?

Sometimes. I followed one player per clip on three matches I used for tuning. I checked the video about every
half second in clips of about five seconds. In 26 of the 51 clips with more than one check, the same track
stayed close at every check. Across all 52 clips the number changed 15 times. In 13 of those the old number
was gone from the picture, and in 2 it was still in view. At 46 of 430 checks I found no track close enough.
In each clip I counted time from the first check the readers agreed on to the last. That came to 192 seconds
in all.

Two runs of the same AI model marked the player. I kept the old number if it was within 30 pixels, in pictures
1,568 pixels wide, even if another track was closer. That can hide a mix-up when players meet. I picked the
player nearest a random point, which favours players in open space. After a camera cut every player gets a new
number. I have no full-match count of how often a player gets a new track number (ID switches).

### How are players named, and why do only some dots carry a name?

A track never crosses a camera cut. After every cut each player starts a new track, and a name comes back only
when I read his shirt number again (or, on one match, when a label is carried across a short break inside one
shot). The club and the name then come from the line-up that the read number fits.

I follow players in short spells, so many dots carry no name. I counted dots in club colours frame by frame,
before I changed colours or hid dots well off the pitch. The share with a name was 50% on Man United 1-6 Man
City, 26% on Chelsea 3-2 Arsenal, 45% on Man City 2-1 Liverpool, 31% on Chelsea 4-0 Man United and 17% on
Chelsea 5-0 Huddersfield, where I show only the strictest read.

Starters named for 30 seconds or more: 19 of 22 on Man United 1-6 Man City, 17 of 22 on Chelsea 3-2 Arsenal,
17 of 22 on Man City 2-1 Liverpool, 16 of 22 on Chelsea 4-0 Man United and 8 of 22 on Chelsea 5-0
Huddersfield.

On Chelsea 5-0 Huddersfield I know the half-time point only to within 5.5 minutes. I excluded 36 named seconds
near it when I calculated average positions, and I do not publish those averages. On Chelsea 4-0 Man United I
know it to within 68 seconds, with no named seconds inside that window. The substitutes' shirt numbers there
come from one public team sheet. I give some goalkeepers their club's colour when the shirt and end of the
pitch fit. I do not label the role.

## Where it breaks

### What does a mapped minute count?

I add up the frames where I could place at least one person on the pitch map. That person can be an official.
It comes to 99.2 minutes across six matches, or 99.1 if I ask for at least one dot in club colours. For 52.8
minutes I had at least eleven dots in club colours, and for 9.4 at least sixteen. I never had all twenty-two
at once. I count dots, not known players: a colour can be wrong, and one player can have two tracks. Replays,
close-ups and frames where I lost the camera do not count. The median unbroken stretch of a club dot was 1.2
seconds, leaving out tracks under one second (two seconds on two matches).

### What share of a broadcast gets positions, and why not more?

I mapped at least one person for 99.2 of 587 minutes (17%) on six matches. By match that is 31% of Man United
1-6 Man City, 26% of Chelsea 3-2 Arsenal, 17% of Man City 2-1 Liverpool, 14% of Chelsea 4-0 Man United, 10% of
Chelsea 5-0 Huddersfield and 4% of Crystal Palace 0-3 Chelsea. Counting unused wide shots with at least three
visible markings gives an upper estimate of about 60%. In 53 wide shots on three matches I tracked 481 of 586
outfield sightings and mapped 45.

Three steps each remove time. I map only the wide shot of live play, I have to solve the camera on it, and the
frame then has to pass the map filter. In the first half of Chelsea 3-2 Arsenal, for example, the broadcast is
47.7 minutes, the wide live view 34.4, frames with a camera solve 19.0 and frames on the map 11.7. The camera
solve holds on some views more than others.

I lose many midfield views. On Man City 2-1 Liverpool the picture is centred on the middle third in 44% of
frames with a camera solve but in 17% of frames that pass the filter. The same gap is 18% against 6% on
Chelsea 4-0 Man United and 17% against 8% on Chelsea 5-0 Huddersfield, so the page shows no split by third for
players on those three.

Some dots near the touchline are not players. I picked 30 tracks at random per match on six matches, from
tracks whose median distance from the line joining the two goal centres was at least 33 metres. Two AI readers
checked one picture per track. They agreed on 148 of 180 and called 114 of those officials or other
non-players. On Chelsea 3-2 Arsenal, Man City 2-1 Liverpool, Chelsea 5-0 Huddersfield and Crystal Palace 0-3
Chelsea the minutes on the map and the shares of dots with a name leave them out too, unless the track carries
a shirt number. I do not use that rule everywhere: on Man United 1-6 Man City and Chelsea 4-0 Man United those
figures still include them.

Crystal Palace 0-3 Chelsea adds 4.1 minutes to the total. I excluded Tottenham 5-3 Chelsea after its camera
check. Neither has a moving clip or player names.

### How far is a player from the spot you show?

I have not measured that yet. I still need people to mark where players stood in a match I did not tune on.
What I have measured is the map near the paint, on frames I kept from six matches I used for tuning. The
median gap was 0.16 m sideways to a painted line and 0.30 m at a crossing. By match the first runs from 0.06
to 0.39 m and the second from 0.10 to 0.50 m. I gave each frame equal weight. Nine in ten points on lines were
within 0.66 m, and nine in ten crossings within 0.83 m. Nine in ten of the crossings are at the penalty and
goal areas.

I left the checked line out of only the last adjustment, to aim and zoom. My starting camera had used it, so
the check is partly circular, not independent. Only 57% of frames with tracked positions pass the filter. A
dot could slide along the touchline and stay on the paint the whole way. The camera checks compare drawn pitch
lines with painted lines, which is not the same as where a player's feet are.

I made two other checks. Neither tells me how far a player is from his true spot. On Chelsea 3-2 Arsenal,
99.58% of foot points from tracks of 2 seconds or more were inside the pitch plus 2 metres, on its earlier
cameras. That only catches gross faults. On each of two matches, a mapped player was within 5 metres of the
ball on 77% of the frames with the ball on the map. My player and ball marks use the same camera, so that
check cannot catch a camera mistake. A dot that wobbles between frames can also add metres to a run.

### Where does the camera fit fail?

I refitted the cameras with a pitch-crown term (the near side of the pitch sits a little lower than a flat
plane). That failed its check on three matches. Chelsea 5-0 Huddersfield read 24 on the lines, 5 close and 1
off. Chelsea 4-0 Man United read 4, 8 and 17, and one could not be judged. Tottenham 5-3 Chelsea read 0, 12
and 18. Those matches keep their earlier cameras. On Tottenham 5-3 Chelsea the earlier cameras failed a check
too (the later camera check, above).

The stability check failed too. I repeated the refit 12, 12 and 11 times on the three main matches, each on a
different random half of the fitting frames. On frames set aside, the share passing my map filter fell in all
35 repeats. The drops in percentage points were 12.9 to 14.2 on Man United 1-6 Man City, 2.1 to 2.7 on Chelsea
3-2 Arsenal and 4.3 to 4.8 on Man City 2-1 Liverpool. No repeat came within 2 percentage points of the full
fit, which was the limit I set. So the refit keeps only part of its gain on half the frames.

### Which results would carry to an unseen match, and which were tuned on the matches shown?

I tested the detector on frames it had never seen. It found 511 of 556 people in one test and 664 of 752 in an
earlier one. One stadium also appears in training. The camera solves were tuned on the same matches they are
checked on. I also used those matches to check tracks, pitch zones, teams, shirts and the ball. So none of the
camera, tracker, position, team, number or ball results show how the system would do on a new broadcast. All
seven matches are Premier League broadcasts with one TV feed each, so I would not assume any result holds for
other leagues or feeds.

### How does this compare with commercial tracking?

No comparison with any commercial tracking data has been made, so I make no claim either way. It is also not
like for like: one broadcast feed per match, positions only where the camera can be solved, and no player
positions marked by people. I only count a player when he is on screen and the map is on. That can pull his
average towards the play. I have no stadium data to measure the difference.

## What comes next

### Can it run live?

Not yet. It processes recorded matches and has not been run live. On one 97.8-minute broadcast I took 97.9
minutes to sort shots, find and follow people and sort teams. I measured it once, with other jobs running.
That leaves out the camera, shirts and ball. The write-up also gives a ball time. That is an estimate from
short runs of a retrained version of the ball network, not a timed match. The earlier runs that made these
matches took between 55 and 130 minutes per broadcast for the main chain, without the camera solves and the
ball network, and I did not record the hardware. Speeding it up toward live use is on the list of next steps,
and I have no live result to show.

### What would you do first with more time?

First I would ask people to mark player positions on a new match, including players away from the lines. I
would compare each dot with its mark in both directions. Second, find out why I lose the camera on wide shots
and fix it, to get positions on more of each broadcast. Third, test whether shirt numbers and kit colours can
link a player across a camera cut, so more dots carry a name. After that come people checking the same samples
the AI readers checked, and more matches from more broadcasts and stadiums. These are plans, not results.

### What about other sports?

Football is the working sample, and nothing here shows that another sport works. The earlier basketball
pipeline is paused. A new one, built only on my own models, was started in December 2026 and is still in
development. Its first checks, passed and failed, are on the plan page. I plan to try the football method on
tennis and baseball. The plan by sport is at https://neeljshah.github.io/court-vision/tracking/ .
