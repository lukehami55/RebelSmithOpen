# CesiumDrone model attribution

`drone-cesium.glb` is the CesiumDrone sample model from the official CesiumJS repository:
https://github.com/CesiumGS/cesium/blob/main/Apps/SampleData/models/CesiumDrone/CesiumDrone.glb

The model's embedded glTF `asset.copyright` states:

> Copyright 2017, 2018 Analytical Graphics, Inc., CC-BY 4.0 https://creativecommons.org/licenses/by/4.0/ - Mesh and textures by Ed Mackey.

License: Creative Commons Attribution 4.0 International (CC BY 4.0).
https://creativecommons.org/licenses/by/4.0/

The full license text is preserved in `drone-CC-BY-4.0.txt` alongside this file.

Changes made for this game: the geometry is compressed (meshopt), and the hull is repainted. The maker's name and round mark are painted over in the colour, normal and occlusion/roughness/metalness textures (`bench/game-assets/repaint-drone.py`), and those textures are re-encoded. The authors of the model have not endorsed these changes or this game. The application scales and recenters the model at runtime, plays its supplied Fly propeller animation, adds a subtle rotor blur, and tilts the containing group during flight.

Original source Git blob identifier: `22dbdc0b23378f98bb61c50444cb4780b4a86f55`.
Retrieved from the official source on 2026-10-23.

The accompanying GLTFLoader and SkeletonUtils code is Three.js code under the MIT license preserved in `vendor/THREE-LICENSE.txt`.
