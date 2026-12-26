# The car forge

Makes `public/assets/game/cars-r9.bin`: the four bodies (near, middle, low, far) of the twelve vehicle types, read by `src/game/vehicles/forged.js`.
Nothing of this runs in the browser.

**Nine classes of our own** (three crossovers, sedan, hatch, two pickups, minivan, delivery van). `classes.py` holds the numbers of each class:
published sizes of several makes, averaged, and lines drawn for the class. `car.py` makes half a car from them as one solid (`field.py`: distances;
`panel.py`: seams, thickness, edges), once fine for the near body and once coarser, without the thin seams, for the middle one.
`slim.mjs` and `slimm.mjs` take away triangles; the middle one keeps the outlines of glass, lamps and grille.
The two farthest (`low.sh`) come from a closed skin that `wrap.py` lays round the middle one, a ray out every way from the car's axis: no wells and no
inside, so a few hundred triangles keep the true outline; mirrors and rails go on as boxes.
The two farthest (`low.sh`) come from a closed skin that `wrap.py` lays round the middle one, a ray out every way from the car's axis: no wells and no
inside, so a few hundred triangles keep the true outline; mirrors and rails go on as boxes.
The two farthest (`low.sh`) come from a closed skin that `wrap.py` lays round the middle one, a ray out every way from the car's axis: no wells and no
inside, so a few hundred triangles keep the true outline; mirrors and rails go on as boxes.
The two farthest (`low.sh`) come from a closed skin that `wrap.py` lays round the middle one, a ray out every way from the car's axis: no wells and no
inside, so a few hundred triangles keep the true outline; mirrors and rails go on as boxes.

**Three lifted from packs under CC BY 4.0** (older sedan, older SUV, school bus; see `public/assets/game/SOURCES.md`). `lift.py` takes one vehicle
out of the pack in Blender, `lifted.py` brings it to real size, reads its colours into our materials, leaves out lettering, badges and wheels,
cuts the lamps and closes the wheel wells.

```sh
pip install numpy scipy numba shapely scikit-image pillow ; npm install --no-save meshoptimizer@1.3.0
mkdir -p out && node dump.mjs wheels:cuvm out/w.msh
bash one.sh cuvm                                   # a class of our own: all bodies, and a look at them in out/cuvm.jpg
python spec.py cuvm && python respec.py ../../src/game/vehicles/specs.js cuvm   # its numbers into the game's table
blender -b --factory-startup -P lift.py -- civil.glb out/schoolbus.npz '^school_bus'   # civil.glb '^taxi': oldsedan; passenger.glb '^SUV.Body': oldsuv
python lifted.py schoolbus && bash tiers.sh schoolbus 7800 3000 # oldsedan and oldsuv: bash tiers.sh oldsedan 6900 1250
node pack.mjs ../../public/assets/game/cars-r9.bin cuvm cuvs cuvl sedann hatch pickupn pickup minivan van sedan suv schoolbus
```

Metres, z forward, y up, x to the left. A `.msh` is a line of JSON and then arrays: place, normal, material (`MATS` in `msh.py`), lamp, triangles.
