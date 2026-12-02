# First-person M4A1 and arms

The locally packaged `fps-m4a1-arms.glb` combines two independently published CC0 assets:

- [M4A1 Assault Rifle](https://opengameart.org/content/m4a1-assault-rifle), by nisu / 3DModelsCC0. Original FBX, base color, normal, roughness and metallic textures.
- [FPS arms (rigged only)](https://opengameart.org/content/fps-arms-rigged-only), by para, with MakeHuman base mesh and texture. Original anatomy, UVs and skin texture; hands/arms reposed locally using its armature.

Both primary source pages explicitly list CC0. The CC0 legal text is included in `CC0-FPS-assets.txt`. The source archives, hashes, transforms and final artifact hash are recorded in `fps-m4a1-arms.sources.json`. Credit is retained for provenance even though CC0 does not require attribution.

To reproduce: download the two linked archives, extract the rifle to `rifle-source/M4A1/` and the arms to `arms-source/` under a working source directory. Run Blender 4.5 in background mode with Python auto-execution disabled:

```powershell
& 'C:/Program Files/Blender Foundation/Blender 4.5/blender.exe' --background --disable-autoexec --python tools/prepare-first-person-assets.py -- --source-directory C:/path/to/source-directory --output C:/path/to/fps-m4a1-arms.glb
```

The conversion tool opens the source blend with `use_scripts=False`, poses and bakes the armature, imports the original FBX, retains its PBR textures, and writes GLB, editable Blend, and JSON geometry report files. Runtime uses one local 6.1 MB GLB (17,388 triangles across 15 meshes). Textured skin is representative; it is not derived from the civilian character. Reload movements are bounded viewmodel animation rather than a fully authored skeletal reload clip.
