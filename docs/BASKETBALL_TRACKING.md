# Basketball broadcast tracking: every check so far (December 2026)

I am building a system that turns TV footage of basketball into player positions on a drawn court. No full
game has gone through it yet, and I have not measured how far a player is from the true spot across the court.
In short clips a track mostly stays on one person, but each person is split into several tracks. Court lines
passed on international (FIBA) and US college frames and came close on NBA ones. Finding people came close.
Joining broken tracks, finding the ball and reading shirt numbers failed.

![Drawn court with tracks and their paths over one second](assets/basketball_tracking_map.svg)

One second of a US college game, drawn by my system. I have not checked these positions, and sharp turns are
likely errors. The 9 dots are 9 tracks with their paths, not 9 players: the dashed line joins two that are
boxes on one player. No dot has a name or a team here.

- [The checks one by one](BASKETBALL_TRACKING_CHECKS.md)
- Each check as a drawing: https://neeljshah.github.io/court-vision/tracking/basketball/
- Tracking plan by sport: https://neeljshah.github.io/court-vision/tracking/
- [Questions and answers](BASKETBALL_TRACKING_QA.md)
- The sport that runs on full broadcasts: [football](FOOTBALL_TRACKING.md)

**Contents**

- [Results at a glance](#results-at-a-glance)
- [How the chain works](#how-the-chain-works)
- [How the checks were made](#how-the-checks-were-made)
- [What it does not do yet](#what-it-does-not-do-yet)
- [What comes next](#what-comes-next)
- [The earlier basketball pipeline](#the-earlier-basketball-pipeline)
- [Where the code is](#where-the-code-is)

## Results at a glance

| Verdict | What was checked |
| --- | --- |
| Passed | Following people in short clips, development games: 98 of 102 clearly judged tracks of a second or longer stayed on one person. |
| Passed | Court lines on FIBA and US college frames, development games: 98 of 110 readings fully on the painted lines. |
| Close | Court lines on NBA frames: 94 of 118 readings fully on. That leaves out four games on special floors, cup or alternate designs with a recoloured lane or a pattern. |
| Close | Finding people: 2.12 extra boxes a frame, slightly too many. |
| Failed | Joining broken tracks: 46 of 52 clearly judged joins right. |
| Failed | Finding the ball: the first guess was on the ball in 245 of 296 frames, fewer than the 247 of my earlier network. It was right on 182 frames, which met the other mark. |
| Failed | Reading shirt numbers: 47 of 138 readable tracks right. |
| Measured, no pass mark | Players on a painted line: their mapped feet were a median 0.37 metres from it. |
| Built, not checked | Sorting teams by shirt colour, and following the camera over time. |
| Not measured | Full games, and position error over the whole court. Player names are not built. |

"Failed" means a missed pass mark. The steps below and the checks one by one say what I then did with the
part: "Dropped", or "Not good enough" to use.

### Results against their pass marks

```text
Tracks that stay on one person      ####################################|#..    98 of 102   met
Court lines, FIBA and college       ################################|##.....    98 of 110   met
Court lines, NBA, no special floors ###############################.|.......    94 of 118   missed
Court lines, NBA, all floors        ################################|#......   119 of 148   met
People found                        ####################################|#..  1113 of 1190  met
Joins that are right                ###################################...|.    46 of 52    missed
Ball: frames right                  ########################|#..............   182 of 296   met
Readable shirts read right          #############.................|.........    47 of 138   missed
Shirt answers that are right        ######################################|.    47 of 49    missed
```

Filled part: the result. Upright line: the pass mark. Each bar is rounded to one character, so the last word
decides. Not every result has a bar. Two more misses of current parts have none: the people detector drew 2.12
extra boxes a frame against at most 2, and the first guess of the new ball network was on the ball 245 times
against 247 for the plain one.

## How the chain works

The input is ordinary TV footage. The output, one day, is a position on the court for each player I can see.
The steps run in this order. Every network is my own: none starts from an outside pretrained model.

| Step | How it works | What it learned from | Where it stands |
| --- | --- | --- | --- |
| Pick the wide view | A small network of mine looks for the normal wide shot of the court. | Frames sorted by AI readers | Used to choose test pictures, not yet to run a game |
| Find the people | A detector draws a box around each person. | It starts from my own football detector. I continued it on basketball frames with boxes drawn by AI readers | Close |
| Follow them | Code predicts where each box goes next and links the boxes. One linked run is a track. | Nothing to train: motion and matching rules | Passed, short clips only |
| Join broken tracks | Code links pieces that look like one person. | A small appearance network that learned from my own tracks | Dropped |
| Sort the teams | Shirt colours split light, dark and referee, one clip at a time. | Nothing to train: a colour rule | Built, not checked |
| Place the court | A network finds known points and lines of the court. Code fits a camera to them. | Courts drawn in code, plus real frames that my own fit had labelled | Passed on FIBA and US college frames, close on NBA |
| Follow the camera | The camera is fitted frame by frame through a clip. | Nothing new to train | Built, not checked |
| Read the shirts | A network reads the number on pictures of one track, and the pictures vote. | Shirts read by AI readers, plus numbers my code painted on shirts | Not good enough |
| Find the ball | A network looks at neighbouring frames and marks its best guess. | Balls marked by AI readers. Newer versions also saw balls pasted in by code | Newer versions dropped |
| Name the players | A number and a team would point to a name on the roster. | - | Not built |

## How the checks were made

- No person has checked a sample. The judges were AI readers: a reader is a model that looks at a picture and
  writes what it sees. They are runs of one model, so they can share mistakes, and I do not know their own
  error rate.
- Where no reader is named, code compared my output with labels made by AI readers.
- A reading is one reader's answer on one frame. In the court checks each frame has two.
- Development games are ones I trained, tuned or chose settings on. A result there is not a test.
- Frames kept out of training were scored once for each version of the people detector.
- New games were not used for training or tuning. I compared them with my other games by title and name, not
  by video.
- A pass mark is the result a check had to reach.

## What it does not do yet

- No full game has run from end to end.
- I have no position error over the whole court.
- Player names are not built.
- Nothing here counts passes, shots, rebounds or possessions.
- No person has checked a sample.

## What comes next

- **Positions.** Nothing covers the whole court yet. Check whole-court player positions on development games.
- **NBA floors.** My court lines came just short. Count again how many readings are fully on the painted
  lines, with and without the special floors, against the same pass mark.
- **Joins.** Joining broken tracks failed. After any change, count again how many clearly judged joins are
  right, against its pass mark.
- **People, ball and shirts.** Each missed its pass mark. After any change, count again: people found and
  extra boxes, balls found, readable shirts read.

This is an order, not a schedule.

## The earlier basketball pipeline

An earlier basketball pipeline of mine ran until September 2026 and is paused. It used outside networks (YOLO
and OSNet). Its audit accepted no game as evidence of coordinate quality. The [frozen audit](TRACKING.md) and
the [description of that pipeline](CV_TRACKING.md) stay public. No figure in this document comes from it.

## Where the code is

The tracking code and the footage are not public. This document, the [checks one by
one](BASKETBALL_TRACKING_CHECKS.md), the [questions and answers](BASKETBALL_TRACKING_QA.md) and the [page with
every check drawn](https://neeljshah.github.io/court-vision/tracking/basketball/) are the public record. Read
access to the code on request: neeljshah22@gmail.com.
