# Two-location checkpoint

Chromium with SwiftShader rendered live worker results. Both test sites used the same coordinate search path and the same vector, elevation, and NAIP sources.

| | Plymouth Creek Playfield, MN | Kendall-Whittier Park, OK |
| --- | ---: | ---: |
| Coordinates | 45.0228345, −93.4638345 | 36.1538925, −95.9536921 |
| Time to flyable | 5.69 s | 12.25 s |
| Time to image-derived geometry | 7.91 s | 20.08 s |
| Source response bytes | 18,640,374 | 29,044,684 |
| Footprints rendered / returned | 581 / 582 | 1906 / 1911 |
| Road segments refined | 39 | 54 |
| Accepted pavement-edge samples | 190 | 395 |
| NAIP crops analyzed | 9 / 9 | 7 / 9 |
| Launch terrain source | 1 m | ≈10 m fallback |

The Tulsa run fell back to the next DEM source after a 1 m read was aborted. Two local NAIP crops timed out, and their mapped geometry stayed visible. The browser held the same camera-independent scene pipeline for both locations. Results are from cloud Chromium and reflect the network and software renderer in that run.
