# Basketball broadcast tracking: the checks one by one (December 2026)

Each check below says what I tried, the result, the pass mark, the games and what stays open. AI readers
judged them, or code compared my output with their labels. No person has checked a sample. Development games
are ones I trained, tuned or chose settings on. The [write-up](BASKETBALL_TRACKING.md) has the summary and how
the checks were made.

**Contents**

- [The court](#the-court)
- [The people](#the-people)
- [The ball](#the-ball)
- [The shirt numbers](#the-shirt-numbers)
- [The positions](#the-positions)
- [What has no check](#what-has-no-check)

## The court

### Court lines on FIBA and US college frames

**Verdict: Passed.**

My system placed a drawn court on still frames. AI readers judged whether the drawn lines sat on the painted
ones.

- **Result.** Placed on 55 of 62 frames. Two AI readings a frame gave 110: 98 fully on the painted lines, 10
  partly, 2 not.
- **Pass mark.** Main mark: 80% fully on.
- **Games.** Development, 9 games.
- **What it leaves open.** The share counts only frames where my system placed a court. If I counted both
  readings of every frame without a court as misses, the share would be under the pass mark. The check also
  gives no distance in metres.

Notes:

- In both checks, FIBA with college and NBA, I included 20 pictures without a normal court view. The system
  placed no court on any of them.
- FIBA and college courts: the network that finds the court had no labels from those nine games, but other
  parts of the system did. I also used earlier runs on them to help set one cut-off.
- Two earlier court versions did not pass: fully on in 8 of 68 readings, then 40 of 108. The games differed,
  some of them NBA, so the scores are not directly comparable.
- Readers judged only still frames where I placed a court. This says nothing about refused frames, or about
  metres. I tell the system which court markings each game uses.

### Court lines on NBA frames

**Verdict: Close.**

The same system and the same question, on NBA games I had not used. Four games had special floors: cup or
alternate designs with a recoloured lane or a pattern. I marked them from the bare pictures, before the system
placed any court, to count them apart. The smaller of the two shares decides, so this is not a pass.

- **Result.** Placed on 74 of 84 frames. Without four special floors, 94 of 118 readings were fully on
  (79.7%). With them: 119 of 148 (80.4%), 24 partly and 5 not. Two answer files covering 7 frames were
  identical. When both the four special floors and those two files are left out, the count of readings fully
  on is 80 of 104 (76.9%).
- **Pass mark.** Main mark: 80% fully on, with and without the four special floors.
- **Games.** New, 21 games, used once.
- **What it leaves open.** The share counts only frames where my system placed a court. If I counted both
  readings of every frame without a court as misses, the share would be under the pass mark. The check also
  gives no distance in metres.

Notes:

- Most of those videos were small, 640 by 360, and I took the four frames of a game from one short stretch.
- Two answer files covering 7 frames were identical, so those frames may have been judged only once. Without
  them: 80 of 104 (76.9%), or 105 of 134 (78.4%) with the special floors. A file holds one reader's answers.

## The people

### Finding people

**Verdict: Close.**

My third people detector ran on wide frames kept out of its training. Code compared its boxes with the labels.

- **Result.** 1113 of 1190 people found (93.5%). 2.12 extra boxes a frame, repeat boxes included.
- **Pass mark.** 90% found, at most 2 extra boxes a frame.
- **Games.** Kept out of training, 109 wide frames.
- **What it leaves open.** It met the first mark and missed the second. A box on a person says nothing about
  who the person is.

### Finding people: the two versions before

**Verdict: Close, both times.**

Each older version was scored once, on its own frames.

- **Result.** 240 of 267 found with 2.17 extra boxes a frame, then 352 of 405 with 1.31.
- **Pass mark.** 90% found, at most 2 extra boxes a frame.
- **Games.** Kept out of training, 24 and then 35 other wide frames from the same games, one set per version.
- **What it leaves open.** Each version met one mark at most. The frames differ from version to version, so
  these counts do not rank them.

### Following people in short clips

**Verdict: Passed, short clips only.**

AI readers looked at pictures along each track and judged whether it stayed on one person.

- **Result.** 98 of 102 clearly judged tracks stayed on one person. A person was split into about two to five
  tracks, on average, depending on the clip.
- **Pass mark.** 90%.
- **Games.** Development, three clips.
- **What it leaves open.** This is about one track staying on one person. It does not mean one person keeps
  one track: for that, the joins below would have to work.

Notes:

- I used an older people detector and left out tracks under one second.

### Joining broken tracks

**Verdict: Dropped.**

My code proposed which broken tracks belong to one person. AI readers judged each proposed pair.

- **Result.** A joiner is code that links broken tracks of one person. The joiner without court position got
  46 of 52 clearly judged joins right. Adding court position did not help in a later rerun; see the notes
  below.
- **Pass mark.** 95%.
- **Games.** Development, three clips of two games; older set, also development, three clips of three games.
- **What it leaves open.** Until this works, I cannot give a player one path through a possession.

Notes:

- I refitted both joiners on other games and reran the same clips. With court position: 40 right, 4 wrong.
  Without: 45 right, 3 wrong. The 46 of 52 above is from before the refit.
- In that rerun, only pairs joined without court position had labels, which favours that joiner. I left out
  five unlabelled joins of each.
- A different set, three older clips. With court position: 32 right, 0 wrong. Without: 30 right, 0 wrong. That
  is about level. I left out 14 and 16 more joins that had no label.

## The ball

### Finding the ball

**Verdict: Dropped.**

I trained new ball networks and compared them with my earlier, plain one on the same frames. A new one had to
meet both marks.

- **Result.** Best new network: right on 182 of 296 frames with a ball, against 166 for my earlier, plain
  network. Its first guess was on the ball 245 times, against 247. A second new network was right on 169
  frames, and its first guess was on the ball 241 times. A first guess counts even when the network then gives
  no answer.
- **Pass mark.** 15 more right than the plain network, and no fewer first guesses on the ball.
- **Games.** Development, 16 games.
- **What it leaves open.** No path of the ball through a play has been checked.

Notes:

- Only the plain network had trained on other moments of these games. That may favour it.
- I dropped two older ideas too. On a smaller set of frames, following the ball over time found 109 of 149,
  against 123 for the plain network.
- The other, a second model choosing among guesses, was right on 199 of the same 296 frames, more than any
  network above. I still dropped it, because its own mark, set earlier, was about 91% right.

## The shirt numbers

### Can the numbers be read at all?

**Verdict: Yes, worth building a reader.**

Before building a reader I asked whether TV pictures show the numbers. Two AI readers wrote down every number
they could read.

- **Result.** Two AI readers agreed on a number for 180 of 319 sampled player tracks. I drew the sample by
  track length, so this is not the share of all tracks. Weighting each length band back to all tracks and
  counting seconds gives an estimated 63.5% of player time.
- **Pass mark.** 35% of player time.
- **Games.** Development, 20 games.
- **What it leaves open.** This says that numbers can often be seen. It is an estimate about the footage, not
  a result of my system.

### My own number reader

**Verdict: Not good enough.**

I trained five versions of a number reader and tested each on the same games.

- **Result.** Best of five versions, the third: 47 of 138 readable tracks right. 2 of its 49 answers were
  wrong. The fifth and newest got 14 right, with 1 of 15 answers wrong. With two views of each picture
  averaged, the third got 56 right and 3 wrong, the fifth 18 right and 1 wrong. With one view or two, both
  versions miss the first two marks.
- **Pass mark.** Three marks: 75% of readable tracks right, 97% of answers right, and at most 3% false numbers
  on unreadable tracks. Only the third was met, on these five games.
- **Games.** Development, five games none of them trained on.
- **What it leaves open.** A wrong number would put a wrong name on a player, so the mark on right answers is
  high.

Notes:

- Two runs of one AI model can agree and still be wrong. With up to eight pictures a track, the share that can
  be read is a low estimate.
- One or two confident mistakes can move the count of right answers a lot, so the gap between versions is
  rough.

## The positions

### Players standing on a painted line

**Verdict: Measured once, with no pass mark for the distance.**

Two AI readers named the painted line a player stood on. Code then measured the distance from the player's
mapped feet to that line.

- **Result.** A case is one player on one still frame. In 184 cases both AI readers named the same painted
  line. The median distance to it was 0.37 metres. An error along the line does not show. 121 of 184 were
  within half a metre; about one in ten was over 0.82 metres.
- **Pass mark.** None on the distance. Set before the read: at least 40 cases on lines, 6 games with 3 or more
  each, and 100 control cases, which are players off the lines, for comparison. Measured to the nearest line,
  the control had to be farther in at least 75% of random pairs, one from each group, with a median at least
  0.30 metres higher.
- **Games.** Development, 15 games.
- **What it leaves open.** This is the only distance I have measured for players. It covers one direction, at
  the lines only.

<details>
<summary>More notes on this check</summary>

- I expected smaller gaps with both shoes on it. The median was 0.50 metres in 31 cases, against 0.34 in 140
  with one shoe. In the rest, the readers differed on it. I cannot explain it.
- One shoe on the paint counts, so the middle of the feet can sit off the line. A small gap can also hide a
  larger error.
- I cannot see an error along the line. A very large miss can land near a similar line and read smaller. These
  players do not stand for players elsewhere on the court.
- I counted only people I tracked in side views where the court fit passed. One player can count in several
  frames.
- Measured to the nearest line, the 589 control cases were farther off in 86% of random pairs, with a median
  0.77 metres higher. Still, 103 of them were within half a metre of a line.
- Two runs of one AI model judged by eye. In 240 cases at least one named a line, and in 184 both named the
  same one (77%). I had set at least 50% before the read.
- Before the read I capped the share of any one game at 40%. The largest had 11%. I assumed each court has the
  standard markings of its competition.
- My people detector had trained on other moments of some of these games. In two games, some frames that could
  be picked were close to frames the court-line network trained on.
- I cropped every picture around the player by one fixed rule. A reader who knew the rule could work out where
  the tracker saw the feet. I do not know whether any did.
- The foot rule and smoothing filter made no clear difference here. The median was 0.37 metres with them and
  0.36 without.

</details>

### Steadier feet on the court map

**Verdict: Kept for steadier paths, not a position check.**

Code counted very fast steps before and after I added a rule for the feet and a smoothing filter.

- **Result.** With a foot rule and a smoothing filter, steps faster than 10 metres a second fell from 151 to 9
  of 9253. The filter alone removes most of them. On the clip kept for checking, both together cut them from
  20 to 1 of 950.
- **Pass mark.** None set.
- **Games.** Development, five clips of 25 seconds, four from games the court-line network trained on.
- **What it leaves open.** Fewer jumps mean smoother paths. They do not mean that a path is in the right
  place.

## What has no check

### Teams, and the camera over time

**Verdict: Not checked.**

I built both parts and have not checked either one by itself.

- **Result.** Both built. Neither has its own check. The painted-line check relied on the camera followed over
  time.
- **Pass mark.** None yet.
- **Games.** None.
- **What it leaves open.** I cannot say how often either is wrong.

### Names, full games and position error

**Verdict: Not started.**

Nothing to report yet.

- **Result.** Player names: not built. Full games: not measured. Position error over the whole court: not
  measured. The painted-line check covers only the gap to that line.
- **Pass mark.** None yet.
- **Games.** None.
- **What it leaves open.** No other check in this document stands in for these three.
