# Roof check: does a new version stand up as the survey saw it?

    node tools/look/roof-check.mjs <repo A> <repo B> --inputs <folder>

One command for before a release: A is what is live, B what is to go out. It builds the buildings of real places with both, in node, from kept inputs, with nothing fetched and no
browser, and reads the triangles that are drawn, whichever kit made them. More repos can be given; the last is judged against the first. A repo needs only `src` and `public/assets/wallstock.json`
(`git archive <commit> src public/assets/wallstock.json | tar -x -C <folder>`).

It prints for every kind of building: roofs over 2 and over 4 m above the survey, roofs turned the short way over a long side, fronts bare for 5 m or more under their eave, fronts over 20 m without a
window, garages as high as three storeys, arched roofs on halls that are no gym, the mean distance of the roof from the survey, and the ten buildings that got most worse, with their place. It ends with OK or WORSE (exit code 1): a count up by more than two
and a tenth, or the roofs a twentieth farther from the survey. OK is not enough by itself: look at the ten worst. Numbers miss what they were not made for: garages drawn as windowless
towers matched the survey better than before and were only found by looking at pictures, which is why they are counted now.

- `--sites 60` is the default. The places are sorted by how many faults they caught in the past; the first 60 of 274 hold five sixths of them. `--sites all` before a large release.
- `--jobs 4`: processes. `--all`: every worse building. `--json <file>`: all figures.

It is there because release 19 passed 3,543 tests with brick gables twice as high as the building over 47 of 447 surveyed halls. Every rule had its test; none looked at the finished roof of a real place.

**The inputs** are outside the repo: `sites.json` and a packed file for each of 219 university sites and 55 tiles of ordinary streets beside them (map, ground, survey, photo colours; free
nationwide sources, 340 MB). They are test places, no product rule reads them. They were written by the game's own readers; the page that does it is kept beside them in `make/`. Read them anew only
when what a reader hands on changes.
