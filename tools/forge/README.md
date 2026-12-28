# The car forge

Makes `public/assets/game/cars-r13.bin`: the four bodies (near, middle, low, far) of eighteen vehicle types, and two pictures
that go with them, read by `src/game/vehicles/forged.js`.
Nothing of this runs in the browser.

**Eleven classes of our own** (three crossovers, sedan, hatch, coupe, off-roader, two pickups, minivan, delivery van). `classes.py` holds the numbers of each class:
published sizes of several makes, averaged, and lines drawn for the class. `car.py` makes half a car from them as one solid (`field.py`: distances;
`panel.py`: seams, thickness, edges), once fine for the near body and once coarser, without the thin seams, for the middle one.
`slim.mjs` and `slimm.mjs` take away triangles; the middle one keeps the outlines of glass, lamps and grille.
The two farthest (`low.sh`) come from a closed skin that `wrap.py` lays round the middle one, a ray out every way from the car's axis: no wells and no
inside, so a few hundred triangles keep the true outline; mirrors and rails go on as boxes.

`side.py` looks at each near body square from the side and writes how the sheet leans and where it is dark (`cars-r13-sides.webp`): the bodies past
36 m, which have not the triangles for a shut line, take their flanks from it.

**Six lifted from packs under CC BY 4.0** (older sedan, older SUV, school bus, city bus, ambulance, box truck; see `public/assets/game/SOURCES.md`). `lift.py` takes one vehicle
out of the pack in Blender, `lifted.py` brings it to real size, reads its colours into our materials, leaves out lettering, badges and wheels,
cuts the lamps and closes the wheel wells. The box truck is the ambulance's cab with a frame and a box of our own.

**The garbage truck** is drawn by us from the first line to the last (`garbage.py`: cab, ribbed body, hopper); `lifted.py garbage` closes its wheel wells like the
others'. `spare.py` hangs the spare wheel on the off-roader's tailgate, after its bodies are baked.

**Box-shaped vehicles** past 36 m are a plain hull (`hull.mjs`: a few hundred triangles; load boxes as true boxes) that wears pictures of the near
body from its left, its right, from ahead and from behind (`coat.py`, `coats.sh`: `cars-r13-coats.webp`, 24 mm a place).

```sh
pip install numpy scipy numba shapely scikit-image pillow ; npm install --no-save meshoptimizer@1.3.0
mkdir -p out && node dump.mjs wheels:cuvm out/w.msh
bash one.sh cuvm                                   # a class of our own: all bodies, and a look at them in out/cuvm.jpg
python spare.py boxy                               # after one.sh boxy
python spec.py cuvm && python respec.py ../../src/game/vehicles/specs.js cuvm   # its numbers into the game's table
blender -b --factory-startup -P lift.py -- civil.glb out/schoolbus.npz '^school_bus'   # civil.glb '^taxi': oldsedan; passenger.glb '^SUV.Body': oldsuv
python lifted.py schoolbus && bash tiers.sh schoolbus 7800 3000 # LEAST=.12 bash tiers.sh oldsedan 6900 1250 290 128, and oldsuv the same way with 400
for n in oldsedan oldsuv; do PERM=Permissive WM=.1 WN=.04 node slimm.mjs out/${n}f.msh out/${n}hm.msh 1160; done # their middle bodies, at the weight of ours
for q in hn hm; do python front.py out/oldsedan$q.msh; done   # its grille, made anew
CAP=.3 WM=1 bash low.sh pickup "" 270 122          # both pickups: the light bumper stays whole; sedann: TOL=.045 LEAST=.12 CAP=.3 WM=.5 and 250 120; coupe and boxy (300): TOL=.03 LEAST=.12 CAP=.12 WM=1
python faras.py oldsuv cuvl                        # past 190 m the older SUV is the large crossover's skin, brought to its size
python side.py out/sides.png cuvm cuvs cuvl sedann hatch pickupn pickup minivan van sedan suv coupe boxy && cp out/sides.webp ../../public/assets/game/cars-r13-sides.webp
for n in schoolbus boxtruck citybus ambulance garbage; do PLAIN=1 GRID=.02 python wrap.py $n whole; for p in c420:420:.1 c200:230:.16 c100:110:.36; do
  IFS=: read a b c <<< "$p"; node hull.mjs $n $b $n$a.msh $c; done; done   # the city bus: .16 to .2 all through; garbage: 360, 200, 100; the ambulance first: node bare.mjs ambulancehn
bash coats.sh && cp out/coats.webp ../../public/assets/game/cars-r13-coats.webp
node pack.mjs ../../public/assets/game/cars-r13.bin cuvm cuvs cuvl sedann hatch pickupn pickup minivan van sedan suv coupe boxy schoolbus truck bus ambulance garbage
```

Metres, z forward, y up, x to the left. A `.msh` is a line of JSON and then arrays: place, normal, material (`MATS` in `msh.py`), lamp, triangles.
