# When the halls of universities were built

The map gives a year to one hall in twenty. The game took most halls built since 1986 for halls of the fifties to the eighties. These tools
work out the age of all 53,130 halls of the lower 48, as `old` (to 1945), `mid` (to 1985) or `new`, and add it to `homes.bin`.

What tells it: the sheets of the US Geological Survey's Historical Topographic Map Collection (1:24,000 and thereabouts, 1938 to 2006, public
domain) draw large buildings one by one. Ink inside today's outline on a sheet of 1968 means that the hall stood then; none means that it came later.
Purple is what was added from later photographs. Outline, name, kind, height and the age of the homes around it say the rest.

## Rebuild

In an empty working directory, about 1.5 GB, half a day at a polite pace:

1. `all1.json` … `all5.json`, `camp.json`: halls and campuses of OpenStreetMap from an Overpass server, in five strips of the country (`way` and
   `relation` with `building~^(university|college|dormitory)$`, and all with `name` and `start_date`; `amenity~^(university|college)$`), `out tags geom`.
   `wd1.csv`, `wd2.csv`: buildings with a place and a year of building or opening from Wikidata (columns `i,iLabel,c,y`): halls by kind, and all that belong to a university.
   `topo.zip`: the list of sheets, https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/Metadata/historicaltopo.zip
2. `python halls.py` → `halls.json`; `node shapes.mjs` → `shapes.json`, `shapes-dated.json`; `python sheets.py` → `sheets.json`
3. `python ink.py halls.json ink.txt three` reads two or three sheets of each place, only the tiles under the halls (needs pyproj and Pillow)
4. `python ages.py` is the test; `python table.py homes.bin new.bin` writes the file. Then set `EDITION` in `src/data/housing.js`.

Behind the head of `homes.bin` stand two lists of offsets by one-degree cell, homes and halls, then the homes (10 bytes each), then the halls:
latitude and longitude in the cell (uint16/65536), and a byte with the age (0 old, 1 mid, 2 new; two bits) and how sure it is (/63; six bits).

## How often it is right

3,225 halls with a known year, whole places of a quarter degree left out together (ten folds):

|                          | right | wrong by two ages | halls since 1986 found | of those called `new`, right |
|--------------------------|------:|------:|------:|------:|
| the rule by shape alone  | 46 %  | 10 %  | 34 %  | 42 %  |
| a better fit of shape and name | 52 % | | | |
| with the sheets          | 61 %  | 6 %   | 67 %  | 61 %  |

Where it is more than 80 % sure it is right 83 times in 100. Some of the "known" years are of the college and not of the hall, so it does a little better than that.

## What halls look like by age

Counted on photographs of dated halls, labelled before any rule was tried:

- **Glass on halls since 1986.** Of 87 halls 44 have windows in a wall, 27 one tall piece of glass, 16 are of glass all over. Those named a centre,
  complex, commons, union or institute, without a pitched roof, have it two times in three; the rest one in three. From 19 m up it is mostly the whole hall.
  In the game, ages worked out as above, 72 halls on 47 campuses: glass drawn rightly 18, wrongly 9, missed 16; before it was 7, 13 and 27.
  The names were chosen on 60 of them; on the 12 of 11 other campuses it is 3, 2 and 3; before 1, 1 and 5.
- **Unions of 1950 to 1985** had the glass corner too: 2 right and 4 wrong of 6. They no longer do.
- **Columns before old halls**, by the step in the outline and the survey's height of it: 4 right, 4 wrong, 18 missed at least. No better than none: taken out.
  What would tell it is the style a register names, not the outline.
- **Storeys.** The taller a hall of today, the higher its storeys: 4.1 m up to 13 m, 4.8 at 22 m, 5.1 from 26 m. Of 103 halls of 19 m and more with
  height and floors on the map 37 get the right number, before 19; one or more too many 34, before 66.
- **Halls under a pitched roof** have single windows in a wall of masonry whatever their year: 50 of 54 on photographs no rule was set on (43 from before 1946,
  9 to 1985, 2 later). So a later year that is only likely does not outweigh an old shape there. Halls drawn as they look: by
  shape alone 34, by the table 44, by both 48.
- **Halls since 1986 that are not of glass**, and the schools, clinics, offices and halls of towns of those years: 26 on 24 campuses and 38 in towns, a
  random draw of dated ones with a photograph (Wikidata, Wikimedia Commons). A photograph shows one side or two, so these are low counts.

  |                                             | campus, 26 | town, 38 | together | the kit draws it for |
  |---------------------------------------------|----:|----:|-----:|-----:|
  | flat roof with a thin edge                   | 20 | 28 | 75 % | all with a flat roof |
  | way in higher than the rest, or before it    |  9 | 21 | 47 % | 46 to 62 % |
  | a second stuff on a part of the walls        | 11 | 14 | 39 % | 50 % of long walls |
  | a foot of stone, dark or pale                |  9 | 15 | 38 % | 52 % |
  | windows in groups or pairs, wall between     |  6 | 14 | 31 % | 38 % |
  | pale bands through the wall                  |  6 | 12 | 28 % | 25 % |
  | bands of windows                             |  7 |  9 | 25 % | 8 % |
  | stair or corner tower                        |  7 |  8 | 23 % | 32 % of two floors and more |
  | upright strips of windows                    |  5 |  4 | 14 % | 20 % |
  | screens on the roof                          |  2 |  4 |  9 % | no |
  | top floor set back                           |  1 |  2 |  5 % | no |
- **When a school was built, from the homes about it** (5,898 with a year in Wikidata): since 1986 are 15 in 100 where the homes are older than 1975, 31 at
  1985 to 1995, 56 where half the homes are since 1995. The year is often that of the school and not of its building, so the true shares are higher.
- **Bands of windows** are drawn less often than they stand. On 16 places not used for the kit it was no better than the even rows before it (closer 5,
  further off 5): four of the five losses were bands of glass where the photograph has single windows or blank brick. With few of them it was judged
  again on other places.
- **Sloped roofs of halls** (165 university buildings with a mapped roof shape on 44 campuses, the word of the map hidden). Where the survey says
  "sloped", though of too few returns to be trusted with the planes, the map says so too: 8 of 8. They were drawn flat, and so were those whose mapped floors do not fit
  under the eaves.
- **Halls the survey never saw.** Each of 186 well surveyed halls of 37 campuses hidden in turn, its age guessed without its roof: sloped when it is under
  1500 m2 and half or more of the halls within 250 m are, gives 139 right, before (some old narrow ones by lot) 126; on the ten campuses the
  share was not chosen on 35 of 48, before 30. The size was chosen on all of them. Large unnamed ones stay flat.
- **Which wall has the main door** (`wallWorth` in campus.js). Truth: main doors mapped in OpenStreetMap, 3,447 halls on 703 campuses with one or two. By the shape of the
  outline alone (2,708 halls of 675 campuses, fitted on half and tried on the rest) the right wall of about 18 is found for 30 in 100, the longest is it for 24. With the
  walks, fitted on 105 halls of 52 campuses, and the whole planner run: the main door within 8 to 14 m of the mapped one for 65 of 126 halls, before 51. On
  60 other campuses, looked at once when the rule stood, 67 of 121 (55 %), before 52 (43 %): 27 won, 12 lost. Tried and of no use: the side of the street, parking in front, steps.
  39 % of main doors stand in a piece of wall under 14 m, 15 % in one that lies back, 57 % within a tenth of the middle of their wall.
- **The twelve halls lost there** (both halves have been seen since and are no blind test any more): eight were drawn away by the weight on the middle of a side, to a short wall
  there, half of them where no walk helps. Each weight made smaller or larger in turn, and five narrower forms of the middle one: the best change wins
  one hall of 126 on one half and three of 121 on the other, which is chance. Left as it is.
- **Tall columns before old halls, tried a second time.** A middle part 9 to 20 m wide that steps out alike on both sides had them on 5 of 7 halls where this was found; on
  73 others with a photograph, judged before their outlines were looked at, 4 of 12, and 8 of the other 61. Two wrong for one right: not built. The laser does not tell either:
  ground seen inside the outline, as under a porch, is as common along plain walls, for outlines lie a metre or two off.
- **Loading docks**: none for certain on some 360 photographs of campus buildings (taken from walks and streets, mostly of the fronts), a delivery or garage door on 55 of 1,754 halls
  with five or more mapped doors. Not built.
- **What stands about the main door**, 52 dated halls with a photograph of it. Before 1950 (32): tall columns 11, a low porch on columns or an arcade 7, an arch or a deep
  recess 7, a flat surround 7, a canopy none. Photographs lean to show pieces, columns most of all. Since 1986 (20): under an overhang or set back 7, a canopy 6, plain doors 4, a
  porch 3. The kit draws a canopy for 35 in 100 of today and 50 of 1950 to 1985 (not counted: too few photographs), else doors in a deep frame or under a thin lip.
  A low porch on columns was drawn for 30 in 100 old halls for a while and taken out: of the ten photographed old halls that drew one none has it, the four that have one did not
  draw it, and only some 15 of 139 further photographs show one. An old hall keeps its pediment or entablature until something tells the porch.
- **Real places.** 44 photographed halls on campuses no rule was set on, main door by the map: the wall was right on 19 before the walk's worth was counted and on 29 after (12 won,
  2 lost). In the running game, 14 of them beside their photograph: the wall closer 3, farther 1, the same 10 (right on 6, then 8). The kind of door, judged on 12 without knowing
  which was which: closer 3, farther 3, the same 6; two of the three farther were that porch.
- **The mix of parts on old halls.** 161 photographs with open licences (118 campuses, none more than four times), noted before any picture of the kit was seen; then the kit's own
  pictures of the same halls. In 100 halls built to 1945 (96 of them):

  | part | photographs | kit before | kit now |
  |---|--:|--:|--:|
  | projecting middle | 43 | 41 | 44 |
  | arched door | 39 | 29 | 30 |
  | raised base of stone | 39 | 32 | 32 |
  | row of arched openings | 33 | 0 | 14 |
  | tower or cupola | 33 | 6 | 6 |
  | hip roof / other steep roof | 30 / 29 | 9 / 24 | 14 / 26 |
  | chimneys | 23 | 0 | 5 |
  | tall columns | 22 | 0 | 0 |
  | pediment | 22 | 0 | 8 |
  | dormers | 21 | 6 | 6 |
  | clay tile / cross gables | 15 / 15 | 8 / 14 | 9 / 17 |
  | battlements / balustrade | 10 / 9 | 1 / 0 | 1 / 0 |

  Photographs lean to show pieces. Against 41 halls of campuses where a quarter or more of the halls about have a picture: tower 20, middle 27, arched rows 24, columns 15, pediment 17,
  chimneys 27. Over all 671 old halls of the same campuses the kit now lays arched rows on 24, hips on 27, dormers on 21, chimneys on 16, towers on 5. Halls of 1946 to 1985 have
  next to none of these on 32 photographs, and halls since 1986 much glass on 42 (kit 45), stone trim on 27, a round-headed row on 15.
- **What was built of it.** Round heads over the windows of the ground floor or of the top one: a quarter of the old halls in the Northeast and West, a sixth elsewhere. On 32
  photographs with such rows 14 have them on the ground floor, 6 on top, 6 on every floor; the last was laid too for a while and made two unseen places worse. The distant shell rounds the same rows, in its shader, without a triangle more. Chimneys on steep roofs (NE 9 of 15,
  elsewhere 11 of 42). A gable over the projecting middle of half the flat halls and of every long front under a hip roof with nothing in its roof.
- **Tall columns, a third time.** By shares of age and region, and for certain where the survey saw a middle part reach the eaves: right 2, wrong 6, missed 18 on the counted
  halls (2 right would be chance), and clearly worse on 3 of 12 unseen campuses. Not built. Towers neither: nothing on the map tells which hall has one.
- **Unseen places** (52 campuses set aside, 94 halls, 25 of them drawn differently): beside the photograph, old and new by lot, nearer 12, even 13, farther 0. Ten of the twelve
  are owed to mended faults and not to new parts: slopes turned into a gable over a whole long side, arched roofs over halls that have none (19 of 19 looked at), fronts with no windows above
  the eaves of a low wing. Two rules were changed after these pictures had been seen (arches on every floor out, the middle under hip roofs in): for those two they are no blind test. The
  arched rows themselves came up twice, both even.
