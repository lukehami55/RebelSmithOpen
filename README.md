# Fieldwork 3D

[Play Fieldwork 3D in your browser](https://lukehami55.github.io/RebelSmithOpen/)

An editable U.S. terrain flight prototype based on [World Explorer](https://github.com/axieyangb/world-explorer) at `c224d1f05ffc6b5a32343c2ecace2f6d5db36e7d`. The original [MIT notice](LICENSE) is retained. The viewer ships as a static site.

## Run and edit

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. WebGL and browser access to the data providers are required. Run `npm run build` to generate `dist/`. To check the production bundle locally, run `npm run preview`. Deploy the contents of `dist/` to an authenticated HTTPS static host. The hosted ChatGPT Site uses the same build directory.

Open the in-flight menu with **Esc**, the menu icon, or the Xbox **Menu** button. Enter a U.S. address or coordinates in **Location**, or use **Drop a pin** to choose a location from the live map. The viewer shows **Building your location…** while it prepares the starting area. When usable imagery or confident geometry is unavailable, the viewer explains the result and waits for you to choose **Open map-only view**. Coverage checks and reconstruction continue for new chunks during flight. If the starting chunk has no measured elevation, the launch screen asks before using flat ground.

Drag to look around. Use **WASD** or arrows to fly, **Space** to climb, **Shift** to descend, and **E** to descend to 1.72 m above terrain. With an Xbox controller, steer with the left stick and look with the right stick. **LT** descends, **RT** climbs, and holding **LB** boosts drone speed. Use the D-pad to navigate the menu, **A** to select, and **B** to close it.

The **Flight** tab contains speed, camera views, and browser fullscreen. Overhead and Eye level use your current horizontal position. Flyover returns to the launch view. In **Diagnostics**, **Base only** shows mapped geometry and **Image-refined** shows the rebuilt pavement, canopy, and supported recreation ground surfaces. The optional amber overlay marks differences at pavement edges. Toggle **Show reconstructed map landmarks** for a matched map-detail comparison. The coverage disclosure lists modeled features and observations still awaiting geometry.

**Diagnostics → Save visual audit** downloads the rendered scene as a PNG without the menu. The footer reports the camera location, height and active detail. The PNG embeds a Fieldwork audit metadata record with the replay URL, camera pose, build bundle, surface assets, and worker diagnostics. **Copy view link** reopens the same pose and comparison mode using current source data.

The interface lives in `index.html` and `fieldwork/style.css`. Edit flight and scene composition in `fieldwork/app.js`, mesh generation in `mesh.js`, materials in `materials.js`, and source and inference rules in `sources.js`, `elevation.js`, and `refinement.js`. The production build packages this entry point. The earlier World Explorer demos are available in upstream history.

## Data flow

| Stage | Implementation |
| --- | --- |
| Location | World Explorer's Photon and Nominatim lookup flow and local metre projection. Coordinates and provider windows wrap across the date line for the western Aleutians. Terrain and imagery remain subject to each provider’s coverage. The start points for both test locations pass through the same coordinate route as a search result. |
| Streaming | World Explorer's streaming and worker handoff manages nine nearby 512 m chunks. It can begin three base chunks along the expected flight path up to six seconds before crossing and defers their NAIP work until they enter the nearby area. Up to three settled chunks remain briefly available for a turn back. The source worker runs up to three base reads and two NAIP jobs at a time. A separate worker builds geometry and returns mesh buffers for installation between flight frames. Leaving an unfinished chunk cancels its reads and mesh work. Shared tile requests run while another active chunk needs them. |
| Vector | Bounded reads of the Overture Explorer PMTiles archives, using the current catalog release when available. The decoder keeps successful tiles when other tiles fail, reads both footprints and building parts, and merges nonduplicating OpenFreeMap footprints. Overture heights, roof shapes and minimum heights guide the geometry where present. Diagnostics reports the source coverage and release. |
| Scene kits | A shared chunk contract passes live features, metre coordinates, measured terrain, materials, and models to terrain, building, transportation, surface, recreation, landmark, and vegetation kits. The same kits render the launch area and chunks discovered in flight. Standing water and waterfront fixtures use a shared terrain-based level estimate where the source identifies the same water body. |
| Landmark discovery | Detect features from Overture base and supplementary OpenFreeMap geometry as chunks load. A mapped shape can become a terrain surface, elevated deck, wall, or fixture. Preserve source dimensions where usable and report representative detail and unsupported observations. Transmission supports use explicit structure and crossarm tags where available and align to a nearby mapped line. Benches, drinking-water points, information boards, fountains, and waste baskets use representative fixtures placed on mapped points. |
| Terrain | Query The National Map for 1 m 3DEP coverage, read bounded GeoTIFF ranges and resample onto a 4 m mesh. Use the 2 m overview where available. Nearby chunks share identical reads, and a worker keeps at most six range reads active, with two slots reserved for lower-resolution coverage. A transient failure gets one retry within the original time budget. A parallel ≈10 m or ≈30 m read can supply complete measured ground after a six-second preference window for 1 m data. Where a fine survey finishes with partial coverage, coarser data fills the remaining cells. A bounded 3DEP raster export is the final provider fallback. Diagnostics reports the chosen source and missing cells. |
| Aerial | Request a 640 × 640 USDA NAIP crop with its WGS84 bounds and a 15 m margin. In the worker, look for a pavement-to-vegetation transition around the mapped road. Adjacent samples must agree before either edge moves. Textured canopy candidates combine local RGB evidence and mapped woodland context, with exclusions for footprints, paved surfaces and water. Within mapped recreation areas that lack a surface tag, agreement between nearby NAIP samples can produce geometry for vegetated, mineral, and visibly colored surface patches. Accepted interpretations carry heuristic confidence scores. Strong chromatic agreement inside a mapped footprint can guide a representative roof finish. Explicit mapped paint takes precedence and ambiguous or neutral captures keep the base finish. |
| Rendering | Preserve the full DEM boundary while decreasing interior terrain triangles at distance. The geometry worker assembles terrain and building meshes, including footprint-fitted roof wings and valleys adapted from the GoAnywhere Quality Kit. The drone uses the rendered roof facets, grounded wall footprints, terrain, and tree trunks for collision. Drape road ribbons over terrain, and render accepted canopy records as instanced tree geometry. A worker builds four representative tree forms with successively reduced meshes from the same crown and trunk geometry. The existing tree art is available as a fallback. The model choice is fixed for every placement during a flight. Scans supply metre-scaled finish detail on vegetation, asphalt, soil, siding, and roofs. Surface classes and placement come from map and image evidence. View range, foliage detail, resolution, and shadow refreshes adapt automatically to flight and recent render time. The sky skips shading pixels already covered by opaque scene geometry. |

Nearby water can reflect the rendered scene through one mirrored camera pass at the selected water level. The viewer reuses the reflection while parked, limits refreshes, and fades out stale reflections when frame timing is already under load. Far water uses the same sun-aligned sky panorama as the backdrop and its own wave response. Procedural assets and sky remain available when the optional artwork fails to load. A coherent higher elevation band can guide the water level in standing bodies where two DEM bands disagree by less than 65 cm. Water color, waves, and bottom attenuation are representative.

The water kit partitions overlapping mapped polygons in the geometry worker so each point has one water surface. For example, coastal water takes precedence where an estuary and a stream overlap, and any uncovered stream geometry remains. The combined wet area defines shoreline shading and shore bands, including around mapped islands. Reflections choose from the planes that actually render.

Shore banks are sections of geometry trimmed against the measured terrain triangles. Where the local DEM puts the mapped shore slightly below its water plane, a narrow profile can connect the two and blend back to the ground. The kit checks for mapped waterfront structures, buildings, pavement, and neighboring water, and uses the measured grade for larger mismatches and incomplete elevation coverage. Beach and vegetation tags guide the representative finish. Diagnostics reports the length fitted to the water level separately from the terrain-following length.

Paved roads, paths, crossings, and parking lots follow the terrain triangles between elevation samples. Roads and paths have narrow, sloped shoulders where the map permits them. Crossing paint and mapped curbs use the road deck elevation. The aerial pass can adjust a path where consecutive NAIP cross sections resolve pavement against vegetation on both sides of the mapped alignment. The centreline and mapped junctions remain in place.

Connected at-grade paved streets can form representative rounded corners with shoulders that taper back to the local ground. The kit requires long enough approach edges and skips conflicts with mapped curbs, buildings, water, parking, courts, and barriers. It also keeps grass and low ground cover clear of the new pavement. Aerial road widths taper back to the mapped cross section around junctions. Diagnostics counts the rounded junctions separately from aerial edits.

The pavement pass favors high precision over broad coverage. It can miss shaded, worn, gravel, or curb-adjacent surfaces. Where the signal is ambiguous or NAIP has no coverage, the mapped width stays in use. Mapped driveways retain their mapped or representative width because the current aerial pass cannot verify both sides and the street connection through cars and shadows. The confidence score measures agreement with the rules and is heuristic. Rare source gaps can leave roads or buildings absent. Look at the footprint counters and source status in **Diagnostics**. A building parent can be replaced by its more detailed mapped parts when those parts cover the footprint. Tree crown width and height remain estimates.

Worldgen-derived grass uses a field-scale terrain material and terrain-seated instancing. Folded blades are visible at eye level and lighter grass geometry extends into low flight. Grass stays clear of paved surfaces, courts, buildings, water, and reconstructed crops. The original late-afternoon HDR and the six-band lake ripple model come from the supplied GoAnywhere Quality Kit. Both the sky and water use the same photographed sun direction.

Corn uses Worldgen's staggered row layout. The Cropland Data Layer or explicit corn tags can support its placement. When the crop classification is unavailable, mapped farmland and vegetation evidence from NAIP can support a clearly identified representative stand. Row direction, plant spacing, height, and growth stage are representative. The diagnostics menu reports the different evidence counts. See `public/ATTRIBUTION.txt` for sources and licenses.

Where NAIP shows continuous open turf, the vegetation kit clears representative trees that would otherwise fill the lawn. Mapped tree positions and woodland still supply vegetation. Diagnostics reports the cleared placeholders separately from inferred canopy placements.

The recreation kit uses mapped baseball and softball footprints to bound soil inferred from NAIP. It requires neighboring vegetation and a broad connected soil region. It then fits the soil boundary using finer aerial samples and builds terrain-following geometry with retained grass islands. Exposed soil uses a separate matte material with small-scale grain. Mapped turf blends into the surrounding terrain when its outline supplies only the field location. Explicit surface tags take precedence. Where two mapped field edges agree with the observed infield, the kit fits a representative diamond, terrain-following foul lines, home plate, and bases. When several placements are plausible or the infield is cropped, the viewer preserves the reconstructed soil without adding a layout. Diagnostics reports soil reconstruction and representative diamond fits separately.

Mapped wire fences use terrain-following mesh panels, round posts, and a repeating wire pattern in metres. A mapped fence with an unspecified finish can receive a representative wire panel near a mapped sports surface. Other known fence types retain their own profile. A missing height uses 1.4 m, and a sports footprint alone does not locate a fence or backstop.

Close to the ground, the viewer places representative grass blades in turf supported by the map or NAIP. It follows the terrain and leaves space for paved surfaces, water, buildings, courts, and reconstructed infields. The mesh fades with distance and altitude, and grass patches are released as the drone leaves their area.

The NAIP worker also classifies coherent grass signatures on a shared 8 m grid. Pale and variable signatures require mapped land context. The viewer blends green, pale, and rough finishes on the existing terrain mesh, and builds representative short grass or coarser seed heads nearby. Mapped hard surfaces and woodland limit the grass interpretation. The Base only comparison toggles both the terrain finish and the nearby growth. The material weights and growth are interpretations of the evidence, and terrain elevation comes from 3DEP.

Overture and OpenFreeMap can supply outlines for sand, exposed rock, scree, desert, and scrub. Fieldwork preserves 3DEP relief and uses the outlines to assign ground materials and limit representative vegetation. A bounded NAIP pass separates warm, neutral, and pale finishes within mapped mineral ground. It requires nearby agreement and skips ambiguous, shadowed, or obstructed samples. Low-altitude stone geometry uses measured ground slopes and stays inside mapped rock or scree. Shape, count, and position of individual stones are representative. Map gaps and coarser elevation can leave formations and shore details unresolved.

Mapped beaches use the same terrain surface. Fieldwork looks up USGS Seamless 1 m coverage through public, tile-sized listings and reads the GeoTIFF window by byte range. Project 1 m DEMs and coarser 3DEP products fill coverage gaps. The current terrain mesh samples elevations at 4 m intervals.

When a flight has measured terrain and an adjoining chunk has no elevation samples, the viewer can display an estimated ground continuation. It holds the surveyed edge in place and projects the nearby elevations outward over one chunk. Near the drone this also covers terrain awaiting a source response or mesh build. When the survey mesh arrives, rendered heights and flight sampling blend together into it. Grounded scenery builds on the settled survey. Diagnostics distinguishes pending estimates, unavailable coverage, and active transitions. The existing acknowledgement covers a starting area with unavailable elevation.

The vegetation kit generates tapered trunks, connected branches, and foliage sprays attached to branch forks. Rounded, upright, spreading, and conifer forms use reusable clusters. Near the drone, curved crown faces and branch sprays use different leaf textures. The middle tier retains major branches and adds staggered rings to the large crown lobes. Distant crowns use three closed 12-triangle clumps with staggered upper and lower rings. With the simplified trunk, each distant tree uses 54 triangles. Individual trees switch instanced detail by distance and crown size. Mapped leaf type can select a form where an individual tree or woodland has the tag. An individual tree may also supply mapped height or crown diameter. NAIP can support crown placement and horizontal dimensions. Untagged form, estimated height, bark, and branch structure remain representative. Diagnostics reports mapped foliage and dimensions separately.

Water towers have independently grounded supports and an elevated tank. A tightly matching generic building footprint is assigned to the tower instead of receiving a second building shell. The diagnostics still counts its footprint and identifies the tower that renders it. Tank and support details are representative where the vector source lacks measurements.

Eligible low-rise buildings render representative recessed glazing, trim and sills, and painted siding where consistent with the mapped finish. Compact unclassified footprints can receive a representative house form when clustered with similarly sized buildings on a mapped residential street. The kit retains the footprint, source roof tags, and mapped height limits. It adds a gable or hip where the outline supports one and a representative street-facing entrance where the terrain permits it. The viewer fits hips to selected irregular, nearly orthogonal footprints of mapped houses or explicitly hipped buildings. It keeps supplied roof heights as bounds and respects mapped flat roofs. A house tag or footprint can support a representative profile. It does not locate a particular window or establish the actual roof planes.

Small unclassified footprints close to marked playing areas use a plain, low-rise representative profile. The same profile applies to mapped sheds and garages. Supplied heights and footprints remain authoritative, and the model does not assign an exact use or window layout to these buildings.

## Shared reconstruction contract

The source worker retains geometry and provenance, then prepares renderer-independent records where a feature needs a construction plan. The scene adapter in `fieldwork/scene-kits.js` passes `{terrain, features, materials, models}` to staged builders and supplies separate image evidence for refinement. Each builder returns scene-owned objects and diagnostic records. All kits use east-positive X and south-positive Z in metres, the same terrain sampler for heights, and the same shared materials. The streamer owns cancellation, disposal, and presentation.

Roads, paths, and curbs use Citygen's lateral offsets, tangent arcs, and tight-bend protection on the mapped network. The junction kit retains mapped connections and checks clearance from nearby features. Lot surfaces follow mapped boundaries and cutouts. Citygen fits representative rows with nominal 2.6 × 5.2 m bays and 7 m aisles, curbed end islands, and lamps in suitable paved lots. Mapped entrances and obstructions stay clear. When repeated NAIP markings support one direction and spacing, Citygen uses that fit for the lot. The individual detected strokes remain evidence for the fit. Lots crossing a chunk edge keep a shared map-oriented layout. Diagnostics reports generated stripes, image-aligned layouts and paint observations.

Major roads and roads with mapped lane counts use selected three-roads stripe and dash geometry. Tokyo's width consistency check helps keep paint away from broad transitions. The street kit samples the same elevation triangles as the pavement and reserves clearance at mapped junctions. Paint patterns are representative. Ground-level tracks come from Overture and OpenFreeMap centerlines. Tokyo's section sampler follows the mapped curve, with dimensions taken from the recorded gauge where available. Eligible mapped bridges use Roamwright's frame planner and fit deck grade to surveyed banks. Rail and bridge fittings are representative.

The EZ-Tree worker constructs four seeded branch and crown forms from oak, aspen and pine presets, with levels of detail derived from the same tree. Canopy placement and size use the existing map and aerial evidence. Species and branch structure are representative. Fieldwork supplies its materials and retains its existing renderer. Source pins and notices for all four projects are in [Attribution and data terms](public/ATTRIBUTION.txt).

Worldgen-style grass uses folded, wind-driven 3D blades, a sparse clump tier for drone views, and a companion terrain shader with a metre-scaled Grass Ground scan from the Quality Kit. The kit's calibrated late-afternoon HDR, direct light and hemisphere fill set the scene lighting. The lake uses the kit's physical ripple material with bank directions from mapped shorelines and a local landscape reflection where available.

The first planning kits retain the mapped outline of an individual court, then fit a sport layout and standard-sized equipment where the geometry supports it. Marked crossings require source evidence, and standard paint dimensions are representative. Raised curb geometry requires a source indication and follows the mapped road and any supported aerial width correction. Where the terrain is measured, ground-level building foundations follow the DEM along the footprint, with level façade rows and representative window positions. Unknown details remain visible in source coverage diagnostics. The measured DEM grid remains the elevation authority at all viewing distances. Coarser terrain draw ranges keep every perimeter sample.

Court construction runs in the geometry worker. Shared aprons taper into the fitted court grade. Dark lines detected on both sides of a court end supply candidate alignments for representative fences. A mapped fence or path takes precedence. A representative ballfield backstop can be fitted behind home plate when the diamond and surrounding mapped space support it. Mapped floodlights and open shelter footprints use reusable models. Heights, construction details, and finishes remain estimates where they are unavailable from the sources.

A mapped pier or dock can receive a terrain-fitted entrance when a single shoreline crossing, measured bank grades, and the estimated host water level agree. The entrance can follow a bend and uses the same water coverage and priority as the rendered surface. The entrance and level deck stay within the mapped alignment and known or representative width. Diagnostics distinguishes these entrances from the generic deck profile used when the geometry or elevation is ambiguous.

For piers and docks, an Overture alignment takes precedence when it fully supports an overlapping OpenFreeMap centerline within map rounding tolerance. Parallel alignments, unsupported extensions, and geometry supplied only by OpenFreeMap remain available. Diagnostics reports the suppressed duplicate line records.

The attached Plymouth source snapshot was used to study planning, foundation alignment, role palettes, and evidence handling. Its example court location is used by the browser proof. Fieldwork does not read Plymouth files at runtime.

## Evidence and checkpoints

[Previous release’s live captures, measurements, and feature provenance](docs/fieldwork/RESULTS.md)
[Raw browser measurements](docs/fieldwork/measurements.json)
[Attribution and data terms](public/ATTRIBUTION.txt) · [Third-party notices](public/Third-Party-Licenses.txt)

Use `git switch --detach <tag>`, then `npm ci` and `npm run dev` to play-test a checkpoint.

| Tag | Milestone |
| --- | --- |
| `checkpoint-1-flyover` | Address and coordinate lookup, terrain, vector geometry, free flight |
| `checkpoint-2-naip` | Automatic pavement interpretation and base/refined comparison |
| `checkpoint-3-two-sites` | Live Plymouth and Tulsa proof through the same pipeline |
| `checkpoint-4-polish` | Shaped roofs, terrain-integrated land materials, foliage and shoreline pass, bounded shared reads |
| `checkpoint-5-immersive` | Full-viewport flight, launch acknowledgement, Xbox input, reconstructed canopy, and automatic detail |

## Reproduce the checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:immersive
npm run test:browser
node scripts/surface-proof.mjs
node scripts/kit-proof.mjs
```

The browser proof uses live services in Plymouth, Minnesota, and Hood River, Oregon, and saves screenshots and JSON in `docs/fieldwork/immersive`. Set `FIELDWORK_EVIDENCE` to use a different output directory. For system Chromium, set `FIELDWORK_CHROMIUM` to its executable path. `FIELDWORK_SOFTWARE=1` uses SwiftShader. `FIELDWORK_PROXY` is available in networks that require an HTTP proxy. The browser smoke tests verify real inferred geometry, matched captures, eye-level descent, keyboard flight across a chunk boundary, and both lookup routes.

The immersive browser check uses controlled data and simulated Xbox input to exercise both launch branches, menu navigation, full-viewport flight, analog motion, sprint, and background streaming. It runs independently of live providers and connected hardware.
