# Simulator

`simulator.html` is a second entry point for a room with a projector screen and a ball tracker. It opens on its own setup screen: find a place,
drop a start pin and a target pin, play. It shares the world (`src/gen`, `src/world`, `src/render`) with the game but loads none of the game's
player: there is nothing to walk, drive or fly. `index.html` is the ordinary game and is unchanged.

## For the launcher

Navigate WebView2 to

```
https://lukehami55.github.io/RebelSmithOpen/simulator.html?projectile=golf
```

| Launcher choice | `projectile` |
|---|---|
| Golf Ball (default) | `golf` |
| Frisbee | `frisbee` |
| Football | `football` |
| Soccer Ball | `soccer` |

The launcher's own labels work too, URL-encoded (`Soccer%20Ball`). Missing or unknown means golf. To change the projectile, navigate again.
`quality=low|balanced|high` may be added; otherwise it is chosen from the graphics card.

Shots go in with `CoreWebView2.PostWebMessageAsJson(json)` (`PostWebMessageAsString` is read too):

```json
{"type":"shot","x":0.53,"y":-0.025,"speed":62,"motion":[0.2,7,61.6],"depth":3.35,"height":0.11,"contactX":0.2}
```

Anything that is not a valid shot is ignored. The page posts strings (`TryGetWebMessageAsString`):

| Message | When |
|---|---|
| `tracker:connect` | A round begins, or play resumes |
| `tracker:pause` | The menu opens, the target is hit, the player returns to setup, or the page is hidden or left |

The two always alternate. The tracker stays connected from shot to shot; a shot that arrives while a ball is moving is ignored and not counted.

## How a shot is read

- `motion` is the launch. Its forward axis is the line from the ball to the target (or where the player has turned the aim).
- Without a usable `motion`, the launch is the arc that leaves the tee (or the hand) at `speed` and passes through the contact:
  `contactX` to the side, `height` above the floor, `depth` ahead. Where those are missing too, `x` and `y` stand in on an ordinary
  room, with `y` up from the lower edge of the screen. A slow ball that met the screen at floor height rolled there.
- The ball is already `depth` metres into its flight when it appears.
- Spin is not measured. Golf flight assumes the backspin usual for that speed and launch and no side spin. A frisbee flies flat along its line.

## Rules of play

- The target is a cylinder 3 m across and 3 m high on whatever is at its pin: ground, water or a roof. A ball that passes through it at any speed, or stops in it, has hit it.
- The next shot is from where the ball stops. From water it is from where the ball crossed the edge, without a penalty. A ball struck that cannot move goes to open ground.
- A start pin on a building, water or a car moves to the nearest open ground. Pins must be 4 m to 8 km apart.
- Left and right (keys or buttons) turn the aim past something in the way. Escape opens the menu.

## Files

`src/sim`: `shot` (messages to launches), `projectiles`, `ball` (physics) and `rules` are pure and tested in `sim.test.js`. `arena` answers the ball's questions
from the world, `stage` assembles the world, `follow` is the camera, `link` is the WebView2 line, `main` is the round.

Check it without a camera: `node tools/look/sim.mjs --projectile football --from lat,lon --to lat,lon --stress`. In an ordinary browser a *Test shot* button stands in for
the tracker; under the launcher it is hidden unless `test` is in the address.
