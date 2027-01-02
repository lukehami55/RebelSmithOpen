# The setup panel

Every setup here is drawn with the numbers of RebelSmith's own setup screens (Cornhole, Dodgeball), read from their code. Lengths are those of a picture of 1440 by 810, scaled to the smaller side and centred; `--u` in `src/sim/setup.css` is one of them.

| Part | Value |
|---|---|
| Panel | x 735, width 670, centred on y 405; height 666 with two rows, 446 with one; three rows (Disc Golf USA): 782, cards 134 high, tighter headings |
| Plate | three nested shapes: 0 `#9cadb8`→`#677682`, inset 1.2 `#677682`→`#313c44`, inset 3 `#1e262b`→`#0d1114`; shadow 5 below, black .54→.69 |
| Corners | cut 26 at top left and bottom right, 45 % of that at the other two |
| Title | 60, Barlow Condensed ExtraBold Italic, `#f5f7fa`, x+31, y+10, height 76; its shadow 2 below, `#0d1114` |
| Rule | y+92 from x+26 to right−122, up to right−76 at y+3, on to right−13; 8 / 4.5 / 2.4 wide; `#5ee202` .08, .22, then `#9af11e`; a highlight crosses it for 1.15 s in every 6.5 s |
| Exit | 47 square, right−75, y+23; small plate |
| Small plate | cut 10 at top left and bottom right, `#6c7c88`→`#222b31`; inset 1.4, cut 9, `#222b31`→`#0d1114`; shadow 3 below, black .34→.52 |
| Heading | 43, height 37, y+103 (first row); slash 5 wide, 12 by 24, `#8bf718`; words start 20 further right |
| Cards | row 1 at y+144, 156 high; row 2 heading at y+319, cards at y+363, 174 high; a single row 162 high; sides 26, gap 10 |
| Card | radius 10, border 2, `#677682`→`#42515c`; chosen 3.3, `#c5fa34`→`#6ae100`; inside radius 7 |
| Card picture | fills the card from its top; not chosen: multiplied by .87 .91 .96 |
| Caption | 24, the lowest 41, centred; the dark behind it over 47 % of the card, to `#04080c` .9 |
| Check | at 16, 15 inside the card; radius 10, `#8bf718`, rim 1.4, tick 2.5 |
| Map credit | on a dark foot 50 high, so that no name of a town lies under it |
| Under the pointer, or the pin the next click drops | the whole edge in `#f5f7fa`, 3.3 wide; a chosen card keeps its green inside it. (The bar of 54 by 4 of the other games touched the heading here.) |
| Play | x+30, 106 above the foot, 78 high, sides 30, cut 12, `#c7fa32`→`#5ee202`; 61, `#0d1114`; shadow 4 below, black .5→.68. Not possible yet: the small plate |
| Dark round the panel | `side = smoothstep((1280u−464)/306)`, `rim = .34·smoothstep(((u−.248)²/.285² + (v−.49)²/.59² − .21)/1.12)`, `#0d1114` |
| After Play | the panel goes .56 of the width to the right, `x²(1.6−.6x)`, in .55 s; the dark goes .66 of it |
| Sounds | a choice `tap`, Play `open`, the way out `back`, at .46 |
| Keys | up and down change the row, left and right choose |
