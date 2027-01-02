# Save the City: what the helicopter must know of a monster

The player sits in one helicopter from the boarding to the end of the round, and the picture is one shot. Its pilot plans ahead: where to
stand along the monster's road, which way to fly so that no roof is in the way, where the fall is seen from. For that it asks a monster for a
handful of measures, its **figure** (`src/sim/monster/figure.js`), and nothing else. A new monster needs no change in the camera.

## Give it

`giant.figure` returns the figure of the monster that is out (missing: `TITAN`). Make one with `figureOf({...})`: what you leave out is as
`PLAIN` has it, which is a walker 58 m tall. Metres, up from its foot; `at` is `{x,y,z,yaw}`, the live `giant.at`.

| Measure | What it is | Flyer | Squid | Spider |
|---|---|---|---|---|
| `tall`, `wide` | What the picture is made to hold | its height with wings half up, its span | what stands over the water | low: 25 to 30, and wide: 60 |
| `middle` | Where along `tall` the picture's middle is | .5 | .4 | .45 |
| `shows` | `[up, aside, weight]`: must be in sight from a stand, weights add up to 1 | head, body, both wing roots | head, two arms | head, body, two knees |
| `watch` | four `[up, aside]`, looked at four times a second; two hidden and the helicopter moves | same places | same | same |
| `near`, `far`, `best` | metres to the helicopter: never less, never more, and best at the start and the end of its road | larger `near` | | smaller `best` |
| `low` | how high over its foot a stand may be before it counts against it | its height of flight less some | 26 | 20 |
| `above(s)` | metres its foot usually is above the ground at `s` metres of its road; only for choosing places beforehand | its height of flight | 0 | 0 |
| `roam` | metres it swings off its road; stands are chosen for the road with this much more room | 35 to 60 | 0 | 0 |
| `room` | `{r, top}`: what the helicopter flies round or over | wings out | arms out | legs out |
| `fall` | seconds from the last blow until it is down | | | |
| `length`, `half` | the strip it comes down on: from its foot, and half its breadth | | | |
| `falls(at, yaw)` | `[x, y, z, weight]` while it goes down toward `yaw` | | | |
| `lies(at, yaw)` | `[{x, y, z, weight, face}]` as it will lie; `face` is the head | | | |

## What the camera reads besides

- `giant.at`, `giant.s`, `giant.along(s)`: where it is, how far along its road, and its road. `giant.at.y` is its real foot height at every
  moment, in the air too; the picture follows `giant.at` smoothly, at up to 30 m/s.
- `giant.close` (missing: false): true while it comes nearer than `near` on purpose (a stoop). The helicopter then holds its place and turns
  after it; it does not flee and does not look for another stand.
- `giant.body` (`creature.volumes()`): `[{part, ax, ay, az, bx, by, bz, r}]`. A part called `head` is what must be seen when it lies.
- `creature.weak()`: the places that open, each with `x, y, z`. The cabin's frame is kept off them.
- `giant.landing`: set once it is down.

## What it gives back

- `stand.position`, `stand.goal`: where the helicopter is, and where it will be in a moment. Aim at `eye()` as before.
- **Something thrown at the player** goes through `hurled.loose(to, seconds)`; `to()` is worked out in `fight.js` (`passing`). It reaches the
  helicopter by itself: `stand.knock({k, side, gust, from})`, k 0…1, side −1 or 1, `from` where it came from; `gust`: only wind, no spin. Anything
  else that should shake it (wing beats, a jet of water, a web) may call `stand.knock` with `gust`, or `stand.shock` for the ground's trembling. Two spins never follow each other: `knock` returns what it did.
