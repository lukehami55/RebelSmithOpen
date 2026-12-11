# K1 road kit on the timing rig (Mac)

Branch `perf-k1`. Every command runs from the repo root after `npm install`. Nothing here needs an account or a token.

## 1. Settled time, kit off and on (9 alternating runs, native and laptop)

```sh
node tools/kit/mactime.mjs --places seattle,denver,cary,katy,iowa --runs 9 --modes native,laptop \
     --cores 4 --throttle 2 --shim <rig worker-stretch shim>
```

- `off` is the game as it is; `on` adds `?roadkit=tiled`. Order alternates each round, and one warm visit per place and mode comes first.
- Without `--shim`, only the page main thread is slowed (CDP cannot throttle dedicated workers). The report's `workersShimmed` count says whether the shim took; report it.
- Output: `work/k1/mactime/<stamp>.md` (medians, quartiles, on/off change, kit ms per tile) and `.json` (every run).

## 2. Motion check: no visible swap at car and drone speed

The kit builds only loaded near tiles, and every loaded tile is within the view radius (512 / 640 / 768 m by tier). Beyond it the game's far surface draws, as it does with the kit off. So the kit adds no swap of its own. The kit takes over a near tile when that tile is built, in the same frame as the tile's own surface. What remains to show is that kit tiles are not later than game tiles at speed.

Build once with `mactime.mjs` (it leaves `work/dist-k1-time`), then:

```sh
D=work/dist-k1-time
# car, 45 m/s, on the drivable network
node tools/look/route.mjs --place 47.6205,-122.3212 --path car --road --speed 45 --passes 3 --warm 1 \
     --dists off=$D,on=$D@roadkit=tiled --out work/k1/motion-seattle-car.json
node tools/look/route.mjs --place 39.7254,-104.9873 --path car --road --speed 45 --passes 3 --warm 1 \
     --dists off=$D,on=$D@roadkit=tiled --out work/k1/motion-denver-car.json
# drone, 58 m/s, straight
node tools/look/route.mjs --place iowa --path straight --speed 58 --passes 3 --warm 1 \
     --dists off=$D,on=$D@roadkit=tiled --out work/k1/motion-iowa-drone.json
node tools/look/route.mjs --place cary --path straight --speed 58 --passes 3 --warm 1 \
     --dists off=$D,on=$D@roadkit=tiled --out work/k1/motion-cary-drone.json
node tools/look/band.mjs work/k1/motion-iowa-drone.json
node tools/look/band.mjs work/k1/motion-cary-drone.json
```

Repeat each with `--cores 4` for laptop mode. Pass: the late-tile count with the kit on is no higher than off (straight routes, `band.mjs`). For the car routes, compare the recorded frame times and tile `first` times with off and on.

## 3. Privacy

Before anything leaves the PC, run the repo's privacy grep (the owner's address, street name and personal paths; the lead
holds the pattern) over the tree and the commit messages: it must print nothing. Never ship `work/p4-traffic/nets/*.json`.
