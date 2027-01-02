# Simulator

`simulator.html` is a second entry point for a room with a projector screen and a ball tracker. It opens on its own setup screen: find a place,
drop the pins and play. It shares the world (`src/gen`, `src/world`, `src/render`) with the game. Players never need to steer or move the camera.
Driving (`index.html`), the four sports, Destruction, Getaway, Fire Brigade and Save the City use the same generation workers, world materials and lighting.
The simulator keeps pin-relative coordinates and summer conditions. Its intersection lights use the driving signal clock without starting civilian traffic.
Both entries accept `?hour=0` for midnight and fractional hours such as `?hour=17.5`.

Build and publish both pages together. Run `npm run check:world -- dist` on the final publication directory before deployment.
This follows the scripts referenced by each page and rejects a simulator staged with an older world, even when both generations of assets are present.

## For the launcher

Navigate WebView2 to

```
https://lukehami55.github.io/RebelSmithOpen/simulator.html
```

with `window.rebelsmith={whole:true,balls:true}` set before the page's own scripts. In the two games that need a ball, the target game and Destruction, the player chooses it on the setup;
none is chosen for them, and Play waits for it. The page then says which with `rs:ball:<projectile>`. For another ball the page opens itself again with `projectile` in its address and the
pins behind the `#`, so a launcher must allow that one navigation. A launcher that chooses the ball itself leaves `balls` out and names it:

| Launcher choice | `projectile` |
|---|---|
| Golf Ball (default) | `golf` |
| Frisbee | `frisbee` |
| Football | `football` |
| Soccer Ball | `soccer` |

The launcher's own labels work too, URL-encoded (`Soccer%20Ball`). Missing or unknown means golf.
`quality=low|balanced|high` may be added; otherwise it is chosen from the graphics card.

Shots go in with `CoreWebView2.PostWebMessageAsJson(json)` (`PostWebMessageAsString` is read too):

```json
{"type":"shot","x":0.53,"y":-0.025,"speed":62,"motion":[0.2,7,61.6],"depth":3.35,"height":0.11,"contactX":0.2}
```

`mode` chooses the game. Without it, or with one that does not exist, it is the target game above, unchanged.

| `mode` | Game | Also reads |
|---|---|---|
| (none) | One shot after another to a target | `projectile`, `quality` |
| `destruction` | The destruction sandbox, below | `projectile` (missing means frisbee here), `quality`, `at=lat,lon` to skip its setup screen |
| `disc-golf` | Single-player disc golf | Uses the Frisbee tracker. Accepts `quality` and `click`. |
| `chase` | Getaway, a truck-bed pursuit | `quality`. The launcher can use its beanbag setting. The game ignores `projectile`. |
| `fire` | Fire Brigade, saving a block from a fire engine's bucket | `quality`, `at=lat,lon` to skip its setup screen. Any projectile setting works. Dusk unless `hour` is given. |
| `monster` | Save the City, a stand against a giant | `quality`. Any object the launcher tracks will do. The game ignores `projectile`. |

Shots and tracker messages are the same in every mode.

Every mode opens on the same setup: a map over the whole window and one panel at its right (`src/sim/setup.js`, `setup.css`), with the game's name, a heading and picture cards for each choice, and Play. Its measures are those of
RebelSmith's other games: see [SETUP-LOOK.md](SETUP-LOOK.md). `node tools/look/setup.mjs` checks all of them, `node tools/look/setup-play.mjs` plays with one ball and then another.

Anything that is not a valid shot is ignored. The page posts strings (`TryGetWebMessageAsString`):

| Message | When |
|---|---|
| `tracker:connect` | A round begins, or play resumes. Getaway already asks when its route is chosen, so that the camera is awake for the first throw |
| `tracker:pause` | The menu opens, play finishes, the player returns to setup, or the page is hidden or left |
| `rs:whole` | Only where the launcher has set `window.rebelsmith={whole:true}` before the page's own scripts: the page has a header and a way out of its own, so the launcher may give it the whole window |
| `rs:exit` | Only there too: the player chose Exit, on the setup or in a menu |
| `rs:ball:golf` and the like | Only where `balls` is set as well: the ball the player chose, before `tracker:connect` |

`tracker:connect` and `tracker:pause` always alternate. A launcher that says nothing gets neither of the other two, and the page then shows no Exit. The tracker stays connected from shot to shot. In the target game and Destruction a shot that arrives while a ball is moving is ignored. Getaway and Fire Brigade accept successive throws while an earlier one is still in flight. Save the City keeps up to four shells in the air.

## Disc Golf USA

Open `simulator.html?mode=disc-golf`. Configure the launcher for a Frisbee. Outside WebView2, mouse and keyboard controls are available automatically.

1. Search by course name or state, or navigate to a park. Green dots have numbered OpenStreetMap holes. Gold dots use generated holes. Click open land at street zoom to plan a custom round. For a quick start, try Wabun Disc Golf Course in Minnesota.
2. Preview the tee numbers, gold baskets and routes. Choose 1, 3, 9, 18 or the available hole count, or click a tee to play that hole alone. An asterisk means the game estimated par from the route length. Start the round.
3. Throw at the screen, where the disc should go. The view faces along the hole where it bends. Only where a building or a wall stands in the way do two arrows appear to turn the view (the arrow keys always do). On desktop hold Space or the throw button for power, then release. Drag up or down while pressing the button to change launch angle. The bar shows what was measured or follows from it: speed, launch, carry, total.
   Under crowns the light of the sky is let in stronger, slowly, as an eye gets used to shade (`disc/shade.js`). The basket is drawn as lines wherever something stands before it (`disc/view.js`).
4. RHBH means right-hand backhand. It turns right at speed and fades left as it slows. Left-hand forehand (LHFH) has the same spin. Switch to LHBH / RHFH to reverse the curve. Hyzer tilts toward the fade, anhyzer away from it. Nose changes the pitch relative to the throw. The tracker measures motion and screen contact. The simulation estimates spin rate from release speed and lets you change it. The disc profiles are tuned approximations.
5. Play from the lie after each throw. A suspended disc is marked on the ground. Water or a lost disc adds a penalty throw. Centre the putt in the chains. Glancing or fast impacts can bounce out. The tracker pauses for the scorecard. Choose **Next hole** to resume. Best totals for each layout are saved locally when storage is available. Esc opens the menu.

The course index in `public/disc-courses.json` is built offline. Run `node tools/disc-survey.mjs` to refresh it or append `--cached` to reuse the survey inputs in `work/disc`. It associates numbered OSM paths with nearby sites, keeps a single variant per hole and stops at gaps. Course ownership, numbering and pars can be incomplete or stale. The world can shift an obstructed tee or basket slightly onto open ground. Generated rounds use mapped ground, roads, water and buildings. They can have fewer holes where space is limited.

Run `node tools/look/disc-golf.mjs` in the same Chrome test environment as the other simulator checks. It verifies a generated preview and a three-hole mapped round with simulated tracker messages and short test putts.

## Getaway

Open `simulator.html?mode=chase`. Choose Start and Finish on the map, review the green route and the time at its end, then choose **Play**. The loading view comes down to a robbery beside the road, follows whoever runs with the bag to the truck, goes on over the cab into the bed and turns toward the pursuit: one look from the first picture to the end title, without a cut or a fade. Behind the loading words the model gives way to the first picture itself; then only the words go. They name the town, never a door.

- **Opening.** What is robbed comes from the map about the start pin (`scene.js`): a shop or filling station, a home, a farm, a yard, an office, a school or church; where there is no door in reach, a security van on the verge. The truck waits up to 56 m along the route from the pin. A throw, **Space** or **Esc** makes all of it go by quickly.
- **Ending.** The look rises out of the bed, passes over the cab and leads the truck along the road, so that truck, driver and whoever is behind stay in the picture (`ending.js`).
- **Sound.** Feet, alarm, door, start and motorcycles are recordings (`public/assets/game/getaway`, with their sources and licences), each at its place in the world (`recordings.js`). A missing file is replaced by the synthesized sound or left out.

- **Pins.** Place them 250 m to 8 km apart. Each snaps to a drivable street within 150 m. The route must be at least 200 m long. The planner follows mapped connections and one-way directions. If it cannot find a route in the surrounding streets, move a pin. The time estimate assumes about 20 m/s. Corners, traffic and impacts can slow the truck.
- **Throws.** Use the usual WebView2 shot message. For example, `{"type":"shot","x":0.5,"y":0.45,"speed":12}` throws toward the cruiser in view. Screen contact shifts the throw left or right and controls hang time. Speed affects range. Every message with `type` `shot` is one strip, however soon it follows another, in slow motion too, and also when its speed could not be read. A strip comes down where it was thrown; only near a cruiser it is drawn toward it. Strips unfold after landing and never run out. Throws made while the road is waited for are kept. For a keyboard test press **Space** once per throw. **Esc** pauses or resumes.
- **Win.** Reach the finish with health remaining. Each ram damages the truck and knocks it off line before the driver recovers. Motorcycle officers weave between the cars, go round most strips and do less damage; a spiked one goes down on its side and the officer rolls clear. The score counts cruisers disabled, including pileups. Retry the same drive or return to the map to change the pins.
- **Bridges.** A bridge as built can be narrower than its road on the map. Its deck is read once from end to end (`deck.js`): everybody in the chase keeps to it, and a seam lets nobody fall.
- **Launcher.** Configure the tracker for the physical beanbag on the simulator computer. Getaway needs the same shot fields and connect/pause messages as the other games. No new projectile model or message type is required.

For a full browser check with simulated tracker messages, run `node tools/look/chase.mjs` on a machine with Chrome and internet access. `tools/look/chase-opening.mjs` shows the opening of any place as a strip of pictures, `tools/look/chase-frames.mjs` measures how even the picture is from its first moment, `tools/look/chase-end.mjs` in how much of the ending the truck is seen, `tools/look/chase-road.mjs` whether the road carries the truck all the way, and `tools/look/chase-sound.mjs` writes down, without a sound, what is heard when and how loudly. `tools/look/chase-parts.mjs` tells what the graphics card spends a picture on, and `tools/look/chase-same.mjs` whether a slow picture is a heavy one or the card was held up. `node tools/look/black.mjs` loads every simulator game on Best and says whether there is a picture: on 1 January 2027 a whole round of Getaway was black and every other check passed, because only the signs and the counters were looked at. Run it before every release.

## Fire Brigade

Open `simulator.html?mode=fire`, drop the pin on any street with buildings and start. The player stands in the raised bucket of a fire engine; every throw is a water bomb that bursts
where it lands. The engine drives itself between up to four stands as the fire moves. A round is one small fire to learn on, then about three and a half minutes: spread, a wind shift
with flare-ups, and a last stand from another place or higher up the ladder, with something about to blow and an ember storm. The learning fire waits for the first throw. The score is how many of the buildings marked above the play still stand.

- **Throws.** The usual shot message, with any soft projectile. Where the ball met the screen is what was aimed at; speed sets how flat and fast the water flies. The range is learned from
  the throws so far, so a soft thrower reaches the same homes. A near miss still wets what it lands on. Up to one throw a second is read, from any number of people. Without the launcher,
  point with the mouse, hold the button (or **Space**) and let go. **Esc** pauses.
- **Choices.** Wet roofs do not light for a while. Embers drift downwind and glow inside a closing ring for 8.5 s before they take. A hydrant in view can be hit, and soaks what is near it. A
  gas tank or a burning car gives the same kind of warning before it goes. The world's own are used where they are in the picture; where a stand has none, `fixtures` sets out a hydrant at the
  edge of a road or drive and gas bottles against the wall of a low building, if there is room.
- **Pace.** `round.js` reads how often and how well water lands and lights about as much as that player can nearly hold. It also keeps count of the harm done so far against what it should be by now for
  such a player (`TOLL`): when the street stands too well the fire runs and breaks out in more places, when it stands badly it holds back (`tide`). It never puts a fire out for them, and nobody who still throws loses more than half.
- **Views.** `block.js` scores every place along the road by what burns in view and near the middle of the picture, less what is bare roof and blank wall (`blank`), and turns the view so that none of the fire is cut off.
- **Places.** Homes, rows, city blocks, barns and forest edges use the same rules. `block.js` finds what can burn near the pin, where fire can sit on it and where the bucket sees it. Where fewer than
  three buildings stand near the pin it moves to the thickest group near by; without a road the engine stands on open ground.
  Up to three trees that split the view from a stand are left out, without a stump; they are there in every other game.
- **Light.** Dusk unless the page names an hour, with more sky light than the clock gives and the power out, so that fire is the only warm light. The light field takes a fire from `env.glows` with `high`
  over 60: such a light fades upward instead of being cut off at its lens as a lamp is.
- **Nobody is hurt.** Everyone is out from the start, on the pavement well clear. No address or name is ever shown.

`src/sim/fire`: `aim`, `blaze`, `edges`, `ride`, `round` and most of `block` and `replay` are pure and tested beside them. `houses`, `flames`, `facade`, `smoke` and `water` draw the fire and the water,
`engine`, `people` and `fixtures` what stands in the street; `pointer` is the mouse, `hud`, `sound` and `main` the rest. A lost building falls by the same `game/destruction` as everywhere. Play a whole round with
`node tools/look/fire.mjs [--bot slow|weak|wild|expert|pile] [--at lat,lon] [--hour 12]`.

## Save the City

Open `simulator.html?mode=monster`, click the building to protect, choose the monster and, if you like, drag its pin to where it should start. The map shows its way and about how long it takes. **Next** loads the place, and a flight over the live town ends in **Play**. A giant 58 m tall comes for that building through the real streets and wrecks what stands in its way. What the player throws goes out as a heavy shell from a helicopter's open door and has to bring the giant down first.

- **The way it comes.** Where its pin is not moved the game chooses it: about 700 to 1,000 m long, out of the water wherever there is a stretch to come out of, else from the far end of a wide street, else over open land. It keeps to wide streets where they lead there and goes through houses where they do not. Where a wide road would lead it past everything, it leaves it for the houses over the last 400 m. A bridge in its way breaks where it walks or falls through it; what is under the bridge is its ground. The map shows it, and the building in green, before play. Any building in the lower 48 states works. It stops 27 m before its wall: if it gets there, or falls on it, the round is lost. Nothing else harms the building until then. Dragged, it starts from the ground or water nearest to its pin and the way is worked out again as it moves, from the survey already read (`approach-source.js`).
- **The flight.** The picture flies once round the building, which is edged with light, out over the roofs to where the monster will come from, about that and back, for as long as it takes (`flight.js`), with only the building's name, **Play** and a small way back to the map over it (`choose.js`). There the road is cracked and trembles, or the water boils (`emerge.js`).
- **The way there.** After **Play** the same picture goes on without a cut: down to a helicopter that waits on the building's roof if one can stand there, else in the open near it (`boarding.js`, `helicopter.js`), across to it, in at its open side, up and away to the first stand. As it arrives the ground breaks open and the monster heaves itself out, or rises from the water, and roars; then the player may throw. A throw, a click, **Enter** or **Esc** on the way makes the helicopter hurry: it comes for the player at once and flies there fast, in the same picture, and the throw is not counted. What stands where it breaks out of the ground falls. **Try again** flies back to the first stand while the town is made whole out of sight, **Setup** leads back to the map.
- **One shot.** From the flight over the town to the end of the results nothing cuts, fades or jumps: the player sits in the helicopter's open side, and whatever is to be seen next is flown to. Every way is planned as a whole before it is flown (`passage.js`, over the heights in `roofs.js`): round or over what stands, with a slow start and a slow end. Losing sight of the monster costs a way more than anything else, being over its head comes next, and the stands themselves are chosen by what the flights between them cost (`stand-plan.js`), so where every way round loses sight of it a higher one is taken; between towers that may lead over the monster once, and then the helicopter is laid over toward its open door, and the player leans out as far as it takes (`ship.js` `leanOut`), so that the cabin does not cover it. In a lost round the picture stays on the monster until the helicopter is nearly there, and the blow waits until what it strikes can fall. `tools/look/oneshot.mjs` proves it.
- **In the helicopter.** The frame of the side door, a strip of the cabin and the edge of the rotor stay in the picture (`cabin.js`, `ship.js`); it banks, swings its tail and shakes, and the sun wanders through it. The seat is chosen anew at every moment so that the frame never comes further in than the edges of the picture, clear of the monster and of what is open.
- **What it throws.** A piece that is not shot down reaches the helicopter: the lamp flashes red, it strikes or passes close, and the machine lurches over, the horizon with it, is thrown round, drops and is caught within three seconds, harder for a large piece and a close one (`ship.js` `thrown`). It is the corner of a brick house at its true size (`masonry.js`). A throw made meanwhile goes where the picture showed when it was made, or to the monster where that was nowhere near it, and does not count if it goes wide. Two spins never follow each other: the next piece is a gust. Shot down in time, its pieces rush past. With less motion asked for there is a short shake and no turn.
- **What it goes through breaks.** Nothing of it passes through what stands. The way of every limb, its trunk, head and tail is looked at a third of a second ahead, and the bays of a building it is about to go into are broken out in the shape of that limb; what stood on them comes down after them (`wrecking.js` `limbs`, `destruction/buildings.js` `carve`). What it is up against holds it up until the way is open. Houses still fall whole as it arrives; of a tower its claws tear out what they strike, and its tail brings down the rest. Its road keeps to the middle between close walls (`approach.js` `centred`), and there it draws its arms in before its chest.
- **The town further off.** The game is seen from high up, so the distant blocks are not left plain here: within 1,500 m of the building they stand on their own outlines, with parapets and what stands on their roofs, and every wall out to 3 km has windows by its own measures (`gen/horizon.js` `blocks`, `world/horizon.js` `FACADES`; the stage's option `facades`).
- **The time.** The length of its road decides how long it takes to reach the building, from 2 to 8 minutes at a giant's stroll (`minutesFor` in `round.js`), and it is there when that time is up unless it is brought down first; the time left stands in the corner. All else follows (`createRound`): it walks as fast as the road and its own stops ask for, what a hit takes from it is worked out for a fight of that length, and it stops less often the less time there is. The rest follows the player: for one who is behind a hit does more and the ways in are larger and longer open, for one well ahead a little less of each, and one who hardly hits it is not helped.
- **Three parts, each with a bar of its own.** In the first it tears a piece out of the town and throws it, to be struck in the air, and shows its ways in: its chest as it draws breath (a hit there stops the fire), its knee as it lunges, its back as it turns on a building. In the second it throws more often. In the last it charges with its throat open. Only a way in that can be seen from the player's stand is offered. Each glows, with a ring about it that closes as its time runs out. Nothing on the picture says what to do; what has just happened stands for a moment in the strip at the bottom left (`main.js` `DONE`).
- **Where it falls.** Beaten, it sways. Nothing is written: the shadow of its fall lies over the street beforehand (`lane.js`), the ground about it lit green where it may fall, red where not, and the houses it would strike glow a deep red. The picture turns toward that place, and the two lamps by the door say what aircraft doors say: red, wait; green, go. The next hit brings it down there. A throw made under the red lamp is not lost: it waits, the monster staggers round to where it may fall, and as the lamp turns green the shell leaves and strikes (`fight.js` `lets`, `round.js` `ask`).
- **Stands.** The helicopter keeps low, 80 to 120 m before it, so that its head is over the roofs; it looks ahead along the monster's road and rises or moves before a wall comes between, but not while something is open to aim at. What it needs to know of a monster is written in `docs/MONSTER-VIEW.md`. For the fall it comes closer still.
- **Throws.** The usual shot message. Speed changes how soon a shell arrives and adds at most half again to what it does; a gentle throw counts. Points do not depend on how many objects the player has: a throw every ten seconds and a pile thrown at once are worth about the same per minute. A miss flies on into the town. Outside the launcher, aim with the mouse, hold and release (or hold **Space**). **Esc** pauses or resumes.
- **The end.** Won or lost, the card gives the share of the town that still stands, buildings lost, the hardest hit and a grade. The grade is made of what the player has in hand: 68 parts of 100 for throws on target, 14 for the ways in that were taken, 10 for the ground it fell on and 8 for the town that stands. Whoever hits with every throw has a B at least, but no win gets more than a B with less than half of its buildings standing, or more than a C with less than a quarter, and the headline says "City saved" only from half up ("Monster stopped" below it). **Watch the fall** flies to where it is seen best and shows it again from there. **Try again** gives the town back as it was, while the helicopter looks aside on its way, at a part of the town that still stands; where much is wrecked all about it rises until that lies beneath the picture (into the sky only where there is no such part: `stand.js` `level`, `skyward`).
- **Light.** Without `?hour=` the game picks the hour whose sun is on the giant's face for the way it comes. `?hour=19.2` gives dusk.

`node tools/look/monster.mjs --at LAT,LON --player usual|slow|weak|wild|expert|pile|none` plays a whole round in a browser with simulated tracker messages and checks the setup, the messages, the retry and the pause (`--from LAT,LON` drags the monster's pin there, `--minutes N` sets another time, `--skip`, `--until choose|board|play|end|retry`). `tools/look/oneshot.mjs` plays whole rounds step by step (`--plan full|win|lose|skip`) and fails if the picture jumps anywhere or anything lies over it; `--shots 0.2 --only fall` takes the pictures of a strip. It also fails if the eye comes within 6 m of the monster's body; `tools/look/falls.mjs --at LAT,LON --falls 12` brings it down all along its road in one loaded place and measures the same from the last blow to the results, and for how long the fall is out of sight (where it lies is not where it was foretold to: `lying.js`). `--only 10,11` takes some of them alone and `--trace` writes down where monster and helicopter are; a monster that flies is beaten only once it and the helicopter have come to where its road was set on to. `tools/look/falls-seen.mjs` does the same in the time a player has, with **Watch the fall** each time: how much of the body is seen, every tenth of a second. All of these take `--monster talon`. `tools/look/monster-view.mjs` measures over a whole round how much of the monster is in sight and how much of it, for how long, is inside what still stands (`in`). The picture on a monster's card is rendered from the monster by `tools/look/monster-cards.mjs`. The rules are in `src/sim/monster/round.js` and `throw.js`, which know nothing of the world and have their own tests.

## How a shot is read

- `motion` is the launch. Its forward axis is the line from the ball to the target (or where the player has turned the aim).
- Without a usable `motion`, the launch is the arc that leaves the tee (or the hand) at `speed` and passes through the contact:
  `contactX` to the side, `height` above the floor, `depth` ahead. Where those are missing too, `x` and `y` stand in on an ordinary
  room, with `y` up from the lower edge of the screen. A slow ball that met the screen at floor height rolled there.
- The ball is already `depth` metres into its flight when it appears.
- Spin is not measured. Golf flight assumes the backspin usual for that speed and launch and no side spin. A target-practice Frisbee flies flat along its line. Disc Golf models spin, turn and fade separately.
- The numbers are held to measurements (`node tools/look/physics-check.mjs` prints them): a tour driver (76.4 m/s, 10.4°, 2,545 rpm) carries 256 m with a 32 m apex against
  TrackMan's 258 m and 32 m, a 7-iron 159 m and 31 m against 161 m and 31 m; a frisbee at 14 m/s goes 26 m in 3.5 s (Hummel's flight model 25 m); dropped 2 m, a soccer ball
  comes back 0.61 m on grass and 1.23 m on concrete (FIFA: 0.6-1.0 m and 1.35 m), a golf ball 1.36 m on concrete; a putt at 1.83 m/s runs 3.3 m (Stimp 10.8 ft); a soccer
  ball rolled at 3.43 m/s runs 4.2 m on grass (FIFA: 4-10 m); a golf or soccer ball off a wall at 20 m/s keeps 60% of its speed. A ball's `bounce` is what a hard floor gives
  back; soft ground takes more, and more of a hard landing than of a soft one; an inflated ball (`give`) minds soft ground less.

## Rules of play

- The target is a cylinder 3 m across and 3 m high on whatever is at its pin: ground, water or a roof. A ball that passes through it at any speed, or stops in it, has hit it.
- The next shot is from where the ball stops. From water it is from where the ball crossed the edge, without a penalty. A ball struck that cannot move goes to open ground.
- A start pin on a building, water or a car moves to the nearest open ground. Pins must be 4 m to 8 km apart.
- Left and right (keys or buttons) turn the aim past something in the way. Escape opens the menu.

## Destruction sandbox

`simulator.html?mode=destruction`. One pin, no target, no score, no end. What the projectile is big enough for breaks and makes it bigger before it reaches
the next thing; the rest stops or turns it. The text says disc; golf ball, football and soccer ball start with a disc's power, grow by the same rules and differ in `FORMS` in
`sandbox/size.js`. It keeps its size from throw to throw, and what is broken stays broken, until *Start over* or *New location*.

- **Size.** Every thing the world generated has a size in metres from its box and its matter (`sandbox/size.js`): pieces and bodies through `world/matter.js`,
  plants, trees, parked cars and buildings by their own measures. A disc breaks what is no larger than 1.75 times its width. No kind and no place is listed.
- **Growth.** A break at the limit widens the disc by a fifth; the share falls with the 2.4th power of the thing's size against the limit, and is nothing below 0.16.
  A bigger disc is thrown faster and needs more air, so that it flies the same line at its own scale.
- **Slow motion.** A grown one is in slow motion from the hand until it stops: steady, slower the larger it is (0.65 of real time for a modest one down to 0.3).
  Where the ground ahead is not made yet it slows further for a while, and then eases back only to that steady pace, never to real time.
- **Flight.** The tracker's shot at the angle and speed it was thrown, struck or kicked, with a golf ball's usual backspin, at the projectile's scale. A frisbee leaves the hand at half its height and a football at 70%, because what is small enough to break stands low. No steering. Near misses of what can be
  broken are hits; what cannot be broken is met exactly.
- **Where it starts.** The nearest open ground to the pin from which small things stand within a throw, facing a line of them. After each throw it faces the best line again,
  rather ahead than behind; left and right turn it.
- **Open country.** Where the world has nearly nothing within 42 m, field stones and dry brush lie on open ground (`sandbox/scatter.js`), the same ones every time.
- **Nothing is passed through while it stands.** Its whole front is felt, not only its centre; shrubs stop what cannot break them, crowns catch it, firs are as wide as their boughs,
  a house opens along its path, and the flight waits while a house about to fall still stands. `tools/look/destruction.mjs --phase` counts frames with anything standing inside it.
- **The next shot is from where it stopped**, so a session is a trip across the place. Water or a lie where nothing gives moves it to the nearest open ground; nothing returns it to the start.
  A reload of the same page (same `at`) goes on from there at its size. `&diag=1` overlays a log of loads, starts, shots and lies (kept in the browser, survives reloads).
- Retaining walls, bridges and pool walls stand: it rides over low ones and is stopped by the rest. Fires are not lit, but a fuel pump still goes up.

`src/sim/sandbox`: `size`, `heading` and the plan of `scatter` are pure and tested in `sandbox.test.js`. `field` finds what is in the way, decides and hands it to
`game/destruction`; `wrecks` throws parked cars; `disc-view`, `camera`, `sound` and `hud` are what is seen and heard; `rehearse` draws it all once behind the loading screen; `main` is the sandbox.
Check it with `node tools/look/destruction.mjs --at lat,lon [--size metres] [--film throw]`. After a change in `src/game/destruction`, compare two builds with `node tools/look/wreck-falls.mjs --dist DIR --nobuild --out DIR [--time]`: the same throw at a house and at a tower, filmed from the side, with what hangs in the air by itself, or the frame times.

## The creature

`src/sim/monster/creature` is the giant of *Save the City*, 58 m tall. `index` is all a game needs: `createCreature`, then `place`, `update` each frame, `act`, `hit`, `setWeak`.
`gait` (where the feet go), `acts` (its poses), `rig` (bones, reach, springs) and `motion` (all of it together) know no scene and are tested in `creature.test.js`;
`material` is the one look with its embers, its wounds (which stay lit until `reset`) and `fill`, a light of its own for streets in shade, `grain` the finest layer laid over it, `rocks` what breaks off.
The pictures: colour with heat in its alpha (the molten part is cut out of it where it passes one half), the lie of the surface as x and y in
separate channels (together they come out of the encoder as blocks), shade with roughness in its alpha.

Its model is written, not drawn: `tools/creature` sculpts, paints and packs `public/assets/game/creature.glb` from scratch. In `tools/creature`,
`sh run.sh build.py OUT 4096 .145 95000` (a quarter of an hour, python 3.11 with bpy), then from the root `node tools/creature/pack.mjs OUT`. Look at it with
`npx vite` at `/tools/creature/viewer.html` (drag, wheel, keys 1-0, r and k the two blows, w walks) or in a street at `/tools/creature/street.html?at=lat,lon&heading=degrees&hour=12`;
`shoot.mjs` and `street.mjs` take pictures, `film.mjs` films, `slide.mjs` measures the feet and `time.mjs` the card.

### More than one monster

`foes.js` lists them. Each is a *kind* (what `creature/index` must know of a body: its file, what a shot can meet, the places that open; `creature/titan.js`, `flyer/kind.js`) and
one that plays it: `giant.js` walks, `flyer/mover.js` flies, and both answer the same questions. What the helicopter knows of it is its figure ([MONSTER-VIEW.md](MONSTER-VIEW.md)).
The names and pictures of the setup are in `choose.js`; a new card is drawn with `tools/look/monster-cards.mjs`.

*Talon*, the flyer, is 34 m tall and 70 m from tip to tip. `flyer/motion` is its body (wings, neck, feet, the fall), `flyer/path` its ways through the air and how high it has to fly along
its road, `flyer/mover` what it does: it circles over the roofs, tears one off and flings it, beats a gale at the player, comes down on a house and opens it with its beak, and stoops
at the helicopter. All of it is tested over a town of boxes (`flyer.test.js`, `bench.js`). Its model is `tools/creature/flyer`: the same build with `CREATURE=flyer` before both
commands, `viewer.html?kind=flyer`, and `node tools/creature/flyer/film.mjs OUT what,what` for strips of what it does.

## Files

`src/sim`: `shot` (messages to launches), `projectiles`, `ball` (physics) and `rules` are pure and tested in `sim.test.js`. `arena` answers the ball's questions
from the world, `stage` assembles the world, `follow` is the camera, `link` is the WebView2 line, `main` is the round, `entry` picks the mode.

Check it without a camera: `node tools/look/sim.mjs --projectile football --from lat,lon --to lat,lon --stress`. In an ordinary browser a *Test shot* button stands in for
the tracker; under the launcher it is hidden unless `test` is in the address.
