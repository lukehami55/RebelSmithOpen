# Fieldwork 3D browser evidence

Plymouth Creek Playfield is a public park in Plymouth, Minnesota. Kendall-Whittier Park is a neighborhood park in Tulsa, Oklahoma. These were fresh browser contexts with live provider responses, identical source rules, and zero location-specific scene overrides. Camera poses were held fixed across each pair. The optional amber diagnostic shows the area between the two road edges.

## Plymouth Creek Playfield

**Fernbrook Lane North** is the target of both comparisons. The measured change at the target road station is 3.40 m.

| View | Base geometry | Image-refined geometry |
| --- | --- | --- |
| Overhead | [Open capture](plymouth-overhead-base.png) | [Open capture](plymouth-overhead-refined.png) |
| Eye level | [Open capture](plymouth-eye-base.png) | [Open capture](plymouth-eye-refined.png) |

[Flyover](plymouth-flyover.png) · [Inferred pavement overlay](plymouth-pavement-overlay.png) · [Traversal](plymouth-traversal.png)

## Kendall-Whittier Park

**East 6th Street South** is the target of both comparisons. The measured change at the target road station is 2.67 m.

| View | Base geometry | Image-refined geometry |
| --- | --- | --- |
| Overhead | [Open capture](tulsa-overhead-base.png) | [Open capture](tulsa-overhead-refined.png) |
| Eye level | [Open capture](tulsa-eye-base.png) | [Open capture](tulsa-eye-refined.png) |

[Flyover](tulsa-flyover.png) · [Inferred pavement overlay](tulsa-pavement-overlay.png) · [Traversal](tulsa-traversal.png)

## Measurements

Cloud Chromium, 1280 × 760 at device pixel ratio 1, using SwiftShader software rendering. Scene timers start at the location request. Byte counts are upstream response bodies consumed by the worker, including PMTiles byte ranges, GeoTIFF byte ranges, and the bounded NAIP crops. They exclude HTTP headers, asset bytes, and abandoned responses. Frame intervals are sampled with requestAnimationFrame during a keyboard crossing.

| Measurement | Plymouth, MN | Tulsa, OK |
| --- | ---: | ---: |
| Coordinates | 45.0228345, -93.4638345 | 36.1538925, -95.9536921 |
| Time to flyable | 5.71 s | 17.19 s |
| Time to first image-refined mesh | 7.04 s | 17.31 s |
| Source response bodies after initial nine chunks | 17.44 MiB | 12.75 MiB |
| Vector / elevation / aerial bodies | 1.29 / 15.43 / 0.73 MiB | 4.60 / 7.59 / 0.56 MiB |
| Application assets loaded, uncompressed | 734 KiB | 734 KiB |
| 3DEP launch source | 1 m survey | ≈10 m fallback |
| Footprints rendered / returned | 581 / 582 | 1,906 / 1,911 |
| NAIP crops analyzed / requested | 9 / 9 | 7 / 9 |
| Road segments refined | 50 | 47 |
| Accepted directional edge samples | 236 | 365 |
| Mean confidence score | 0.721 | 0.719 |
| Mean absolute edge shift | 2.09 m | 1.70 m |
| Horizontal traversal distance | 64.0 m | 62.6 m |
| Traversal duration | 4.61 s | 4.88 s |
| Traversal frame interval p95 | 600 ms | 417 ms |
| Traversal frames over 50 ms | 12 | 12 |
| Chunk insertions after crossing | 3 | 3 |

Both sites reconstructed pavement. Two Tulsa crops could not be read on the final run and kept the mapped widths. Tulsa also used the ≈10 m launch terrain after a 1 m timeout. A separate source check successfully read the 1 m survey at both sites. The keyboard crossings succeeded with heavy stutter in the software renderer. Three new chunks were inserted at each crossing, and distant geometry appeared in stages with visible pop-in at the stream edge. Changes to inferred roads fade in when applied. These frame timings describe the Cloud test setup. Separate browser checks resolved numbered addresses in Chicago and Plymouth, accepted pasted coordinates, and verified mouse-look during rapid location changes.

## Provenance and remaining visual work

| Provenance | Rendered features |
| --- | --- |
| Mapped | Overture building footprints, available heights, road and path centerlines, and water and woodland outlines. OpenFreeMap contributes parks and supplies independent fallback geometry. Court and field outlines come from mapped sport features. Terrain comes from 3DEP. |
| Inferred from NAIP | Left and right pavement edge offsets on supported road stations. Each accepted side carries a separate heuristic score based on local color contrast and neighboring evidence. |
| Representative | Building heights where missing, roof shape and wall materials, dimensions of default road ribbons, tree spacing and species, tennis markings fit to eligible mapped footprints, shader-generated shoreline shading and sky/sun water reflection. |

The scenes still have simplified façades and foliage. The water reflects the sky and sun. Larger gains will come from validating canopy and court boundaries against labelled imagery at more sites, moving more mesh construction off-thread with distance-based geometry detail, and adding scale-correct vegetation and local water reflections.

[Machine-readable measurements](measurements.json) · [Earlier checkpoint](EARLY-PROOF.md) · [Attribution and licenses](../../public/ATTRIBUTION.txt)
