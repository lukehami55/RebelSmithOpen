# x3 restyle: first findings (25 December 2026, study still running)

Kit for an experiment; nothing here is part of the game. 17 places (A03 A05 A07 A11 A13 A18 A20 and ten ordinary ones), the game seen from each street photograph's own spot, lens and sun, 1600 x 900. The answer key is FLUX.2 klein 4B (Apache 2.0) repainting the game's frame with every shape kept (within 0.12 px). Two judges that do not know each other: DINOv2 with a reader trained on photographs and game frames (places left out), and CLIP asked "photograph or video game", never trained on ours.

1. **No part alone does it, and no pair.** The whole answer goes 70 % of the way to the photograph (1:1 crops 83 %). Best part alone: detail of 2-16 px, 8 %. Best pair: that with fine grain, 15-19 %. The parts multiply: take any one away and 10-70 points go.
2. **All that a smooth learned look could do (one curve, a colour per thing, soft local light): -4 %** whole, -7 % crops. Alone it is a dead end; it only pays once the detail is there.
3. **The road is not a carpet.** Its fine contrast equals the photographs' near, middle and far (x1.0 at 1-8 px, x1.7 below). The **lawn** is: 0.6 near, 0.4 far, at 2-16 px. Leaves are right within 10-15 %.
4. **Leaves are three times too dark** (median 0.028 against 0.083 linear), their dark tenth four times; lawn shade four times too dark. So it is not "blacks too weak" but blacks in the wrong place. Sky 1.5 times too dark and too blue. Road tone nearly right.
5. The answer key has habits: 3-7 times too much finest contrast, orange autumn, invented snow when asked for winter. It is read for direction only; amounts come from photographs.

Next: which detail (structure or mere noise, which things), the same causes changed in the game itself (lens softness, supersampling, light in leaves, sky, exposure), a first small network, flicker and cost.
