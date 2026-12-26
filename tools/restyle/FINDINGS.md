# x3 restyle: what still separates our picture from a photograph (25 December 2026)

An experiment's kit; nothing here is part of the game. Set `QA_HOME` to a folder that holds `BUSY` and the work folders.

**Method.** 17 places, the game drawn from each street photograph's own spot, lens and sun at 1600 x 900. Answer key: FLUX.2 klein 4B
(Apache 2.0) repaints the game's frame, shapes kept to 0.12 px (one place measured). Judges: CLIP asked "photograph or video game" (never
taught on ours) and a DINOv2 reader taught on 68 photographs and 102 frames, places left out. 0 % = game, 100 % = the photographs.

## Shares (CLIP, all 64 mixtures of the parts, 8 places; whole view / 1:1 crops)

| part | fair share | alone | lost when taken away |
|---|---|---|---|
| detail 2-16 px | 42 / 25 | 21 / 12 | 65 / 29 |
| finest grain | 11 / 36 | 0 / 9 | 18 / 52 |
| edges | 5 / 15 | 2 / 1 | 6 / 20 |
| one curve | 6 / 8 | -1 / -3 | 13 / 16 |
| colour per thing | 6 / 5 | 0 / 0 | 15 / 10 |
| soft local light | 3 / 1 | 1 / 0 | 5 / 2 |
| all: the answer key | 73 / 90 | | |

Best pair: detail + finest grain, 42 / 40. Curve + colour + light together: -1 / -2 (all places). The DINOv2 reader is harder to please:
the whole key gets 35 % there, and no part or pair does it either.

* **Structure, not strength.** Noise as strong, in every place and size, as the key's detail: 9 / 8. The detail itself: 75 / 90. Half of it is
  worth 43 / 55, a quarter 8 / 12: a cliff, not a slope. Sharpening the game: 0.
* **Every surface, not one.** Same boxes in photograph and game, no key involved: road, building, lawn and leaf all read as a game
  (-4 to -5; photographs +0.4 to +2.2; never above 0 in any place). The sky reads half right.
* **Fine contrast on the road is already right** at 1-8 px (x1.0 of the photographs, near to far); it was tuned to photographs, but with
  noise. Lawn is x0.6 near and x0.4 far at 2-16 px.
* **Tone.** Leaves are three times too dark (0.028 against 0.083 linear), lawn shade four times, the sky 1.5 times too dark and too blue.

## Tried in the game itself (8 places, both judges)

Lens softness off; 4x samples; lighter leaves with paler sky and wider exposure; those together; CC0 asphalt and grass scans; scans and
light. All between -5 and +2 %. To the eye the scans do look more like asphalt. No partial set crosses the cliff.

## Learned look

48 pairs from 12 places; 5 places kept out. Milliseconds at 1920 x 1080 in WebGL2 on an Apple M5 Pro; an RTX 3060 was not measured.

| | way | slow flicker, x game | cost |
|---|---|---|---|
| hand-made grade per thing | -1 / 0 | 1.0 | not measured |
| grid of colour turns (HDRNet kind) | 2 / 2 | 6-21 | 0.28 |
| the same + 5 small layers for detail | 4 / 2 | 3-8 | 2.5 |

It does not beat the hand-made grade by anything that matters, and it pumps. The last one was trained for 2400 steps only.

**Licences.** Trained on game frames and FLUX.2 klein 4B output (Apache 2.0), with DINOv2 (Apache 2.0) in the loss; no street photograph in
the training. Street photographs (Mapillary, CC BY-SA 4.0) only measured, but the hand-made grade's numbers were read off them. Scans: Poly
Haven, CC0.

## Unproven

* That real scans on every surface at once cross the cliff in the game. Only the key, a painted-over picture, has done it.
* The key has habits: 3 times the finest contrast of a photograph, bluish shade, orange autumn. The share of the finest grain is therefore
  too high, and so is part of the road's.
* CLIP likes crisp pictures; photographs through a windscreen score lower. No person has judged.
* One frame (oly_2) shows the driver sitting without the car, a fault of this kit's captures. It is in the all-places figures and in the
  training, not in the 8 places of the shares and the in-game trials.
