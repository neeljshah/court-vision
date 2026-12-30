# Basketball broadcast tracking: questions and answers

These answers are from December 2026 and are current. The tracker is still in development, and no full game
has gone through it. The [write-up](BASKETBALL_TRACKING.md) is the summary, the [checks one by
one](BASKETBALL_TRACKING_CHECKS.md) give every pass mark, and the [checks
page](https://neeljshah.github.io/court-vision/tracking/basketball/) draws them.

**Contents**

- [Where it stands](#where-it-stands)
- [How it is built](#how-it-is-built)
- [How it was checked](#how-it-was-checked)
- [Results that need explaining](#results-that-need-explaining)
- [The earlier pipeline and what comes next](#the-earlier-pipeline-and-what-comes-next)

## Where it stands

### What can it do today?

In short clips it puts boxes on people and follows them. On many still frames it also draws the court lines
where the painted ones are. From the two together I can draw people on a court map for a few seconds.

It cannot follow a player through a game, name him, or find the ball reliably. No full game has gone through
it.

### How far is it from one full NBA game?

Far. The parts have been tried one by one, on short clips and still frames. A full game needs one path per
player, and today a person is split into several tracks. It also needs names, the ball, and a check of
positions over the whole court. None of those is there.

### What is the weakest part?

Knowing who is who. The best number reader got 47 of 138 readable tracks right. Joining broken tracks got 46
of 52 clearly judged joins right, against a mark of 95%. Without those two, a path has no name and ends when
the track breaks.

### Can I use the positions for spacing, speed or defence numbers?

No. I have not measured the position error over the whole court, so I cannot say which of those numbers would
hold.

## How it is built

### Which parts are your own?

All the networks and the code that joins them. The people detector, the court network, the number reader, the
ball networks and the small appearance network are mine, and none starts from an outside pretrained model. I
use standard open libraries to train and run them.

The labels are mostly the answers of AI readers. Some come from my own code: drawn courts, painted numbers and
pasted balls. No person drew the labels.

### What does it share with the football tracker?

The method and several parts. The basketball people detector starts from my football detector. The tracker is
the football tracker with settings and a tail rule for basketball: it cuts the end of a track that is about to
hop onto a neighbour. The court network has the same design as the pitch network, trained again on basketball
courts.

### How does it know where the court is?

A network looks for known points and lines, such as the corners of the lane. Code then fits a camera that
agrees with as many of them as possible. When too few agree, or the camera is not plausible, it draws no
court: it placed one on 55 of 62 FIBA and college frames and on 74 of 84 NBA frames. I tell it which court
markings the game uses. It does not work that out.

### Why does one person get several tracks?

Players cross, hide each other and leave the picture. When the link is lost, the track ends. That gives about
two to five tracks a person in clips of a quarter of a minute. The pieces it keeps are clean: 98 of 102
clearly judged tracks stayed on one person.

## How it was checked

### Who judged the results?

AI readers, not people. A reader is a run of an AI model that looks at a picture and writes what it sees. Two
readers are two runs of one model, so they can agree and both be wrong. I do not know how often they are
wrong, because no person has checked a sample of their answers.

### Did the readers know what result you wanted?

For the court, track and join checks I looked at the instructions or at an audit of them: they give no pass
mark and no version of the system. I have not looked up the instructions of the other checks for this page. In
the court check the readers saw no drawing that was wrong on purpose, so I cannot say how strict they were.

### Which games were used?

The court checks used international (FIBA), US college and NBA games. All checks fall into three groups.
Development games are ones I trained, tuned or chose settings on. The FIBA and college court check, the clips,
the ball and the shirt numbers all used those. The people detector was scored on frames kept out of its
training. The NBA court check used 21 games that were new to the system.

I compared the new games with my other games by title and name, not by video. The list of games is in the
private records.

### Were the pass marks set before the results?

My dated records say so for the people detector, the joins, the NBA court check, the question whether numbers
can be read, and the painted-line check. The NBA marks themselves stayed the same. Some rules around them
changed once, after I had seen the bare pictures and before the system had placed a court on any of them:
which arenas were left out, and which floors count as special. The second count, without special floors, was
planned before I saw any picture, for cup floors only. I widened it to alternate designs. I also noted that
small pictures limit what a miss can tell, and lowered what I expected.

For the other checks I have not traced the order for this page.

### What does "Passed" mean here?

That a count reached a mark I had chosen, on the games named beside it. It does not mean the part is ready.
The two passes on tracks and on FIBA and college courts are on development games, so a new game could go
worse.

### Do the court results count the frames it refused?

No, and that matters. The shares count only frames where the system placed a court. If both readings of every
other frame counted as misses, the FIBA and college result and the NBA result would both fall under the 80%
mark. Refusing is the right behaviour on a poor view, but it leaves gaps in a game.

## Results that need explaining

### Is the NBA court result a pass or a miss?

I call it close. With all floors, 119 of 148 readings were fully on the lines (80.4%). Without four special
floors it was 94 of 118 (79.7%), against a mark of 80%. I had said that the lower one decides. One more
reading fully on the lines would have put it over the mark, so it is neither a firm pass nor a firm miss.

Two answer files covering 7 frames were identical, so those frames may have been judged only once. Without
them the counts are 105 of 134 (78.4%), and 80 of 104 (76.9%) without the special floors.

### Why was the best ball network dropped?

It had to meet two marks. It met the first: right on 182 frames of 296, against 166 for my earlier, plain
network. It missed the second: its first guess was on the ball 245 times, against 247. A second model that
chooses among guesses did better, 199 of 296, and missed a mark of its own that I had set earlier, about 91%.

In an earlier version, most of the misses I looked at were guesses on a head, a shoe, shorts, the crowd, the
rim or a logo.

### Why is the number reader weak if the numbers can be read?

AI readers agreed on a number for 180 of 319 sampled tracks, so the footage often shows it. My first version
had learned the shirts it trained on rather than numbers in general. The third version, trained on more
labelled games, is the best, with 47 of 138 readable tracks right and 2 of its 49 answers wrong. The fifth did
not beat it.

### Why do joins fail?

Most of the wrong ones linked two players in the same kit. Colour and movement look alike there, and the
number that would tell them apart is what the number reader cannot yet read well enough.

### How far is a player from the true spot?

I do not know for the whole court. I have one partial answer. In 184 cases where two readers named the painted
line a player stood on, his mapped feet were a median 0.37 metres from that line, and about one in ten was
over 0.82 metres off. An error along the line does not show, and players away from the lines may be worse.

## The earlier pipeline and what comes next

### Why was the earlier basketball pipeline paused?

I paused it on 17 September 2026 to wait for new hardware, and put the time into the forecasts and the public
record. An audit had accepted none of its games as evidence of coordinate quality, and I had found no measured
gain in the forecasts from its features. It also leaned on outside networks (YOLO and OSNet).

The new work started in December 2026 from my football tracker, with my own networks only. The old record
stays public: the [frozen audit](TRACKING.md) and the [description](CV_TRACKING.md).

### Do the forecasts on this site use this tracker?

No. Nothing in the forecasts reads its output.

### What would change the picture most?

Two things. First, a position error in metres, measured against points marked by people, on games the system
has never seen. Second, a count of how often a player changes track over a whole possession. Until both exist,
this is a set of parts and not a working tracker.

### What comes next?

In this order, without dates:

- **Positions.** Nothing covers the whole court yet. Check whole-court player positions on development games.
- **NBA floors.** My court lines came just short. Count again how many readings are fully on the painted
  lines, with and without the special floors, against the same pass mark.
- **Joins.** Joining broken tracks failed. After any change, count again how many clearly judged joins are
  right, against its pass mark.
- **People, ball and shirts.** Each missed its pass mark. After any change, count again: people found and
  extra boxes, balls found, readable shirts read.

### Can I see the code or the output?

The code and the footage are private. The [checks
page](https://neeljshah.github.io/court-vision/tracking/basketball/) shows one second of output as a drawing,
with a warning that I have not checked those positions. For read access to the code, write to
neeljshah22@gmail.com.
