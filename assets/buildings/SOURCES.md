# Building assets

School points in `schools-2324.bin` come from the National Center for Education Statistics [EDGE school locations](https://nces.ed.gov/programs/edge/geographic/schoollocations), 2023–24.
Both the [public](https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2324/MapServer/0) and [private](https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PRIVATESCH_2324/MapServer/0) metadata state that the locations are public domain.
The primary flag uses public-use [CCD](https://nces.ed.gov/ccd/files.asp) grades 1–3 or [PSS](https://nces.ed.gov/surveys/pss/pssdata.asp) grades 1–2.
Run `python tools/school-points.py <directory>` with the four ZIP files named in that script.
Each record holds two 16-bit offsets in 1/50000 degrees and a school type byte. The ten-byte index entries hold signed whole degrees, byte offset and count. Only cells around requested tiles are read.


Claddings, roofs, windows, doors, rooms and facades are computed in metres in the
shaders under `src/gen/buildings/shaders/`, and the lettering atlas is drawn at start-up from the system's Arial or Helvetica.

Interior mapping and the per-wall fitted window grid follow https://github.com/jeantimex/tokyo (MIT, see
`public/Tokyo-LICENSE.txt`). Shop names are invented and generic; a name present in the map data is shown as plain text.

`panes.webp`: what windows mirror (`src/render/panes.js`), made by `tools/panes.py` from two Poly Haven panoramas, both CC0 1.0: the upper half, trees in
leaf, from "Pine Picnic", https://polyhaven.com/a/pine_picnic; the lower half, bare trees, from "Forest Grove", https://polyhaven.com/a/forest_grove.
Only the light in them is kept, as shares of the sky's.

`homes.bin`: census block groups of the lower 48: centre, state, median year built, spread of years built, and the shares of brick,
stucco, one-storey and split-level homes to expect there. Age and place are from the US Census Bureau's ACS 2022 5-year tables
B25034/B25035 and the 2020 block group centres of population. The shares are estimates from the detached homes of the US Energy
Information Administration's RECS 2020 microdata, weighted toward homes of the same state, years, kind of town and climate; the
climate of each group comes from NOAA's US Climate Normals 1991-2020. All are public domain. Built by `tools/housing/homes-table.py`.

The odds of a kind of apartment house by its years and floors, and of brick on houses and rows by region and decade, follow the US
Census Bureau's Survey of Construction (Characteristics of New Housing: exterior wall material, floors in multifamily buildings);
public domain. Only the shares are used, written into `src/gen/buildings/types.js` and `flats.js`.
