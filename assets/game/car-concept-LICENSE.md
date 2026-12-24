# Car Concept attribution and source

`car-concept.glb` is made from the Car Concept binary of the official Khronos glTF Sample Assets collection, changed as listed below:
https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept

Model and textures: Eric Chadwick, Darmstadt Graphics Group GmbH, 2024.
License: Creative Commons Attribution 4.0 International (CC BY 4.0).
https://creativecommons.org/licenses/by/4.0/

The original source license is included in `car-concept-SOURCE-LICENSE.md`; the full CC BY 4.0 text is included in `car-concept-CC-BY-4.0.txt`.

Changes to the file: geometry compressed with meshopt; textures re-encoded; the Khronos and 3D Commerce marks painted out of the tyre side walls and the number plate, so the copy used here shows neither.

Khronos and 3D Commerce marks remain the property of the Khronos Group. The separate original mark notice is preserved in `car-concept-KHRONOS-MARK.txt`. The model's copyright license does not grant rights to those marks. This application makes no claim of affiliation or endorsement.

At runtime, the application normalizes the model to its vehicle track, wheelbase and tyre radius, rigs its original wheel meshes for steering/spinning/suspension, merges compatible body geometry, uses less expensive transparent glass, and adjusts paint metalness for outdoor rendering.

Source Git blob (before the changes): `c0f38c989a78cc4ba63253b5338705e0afb0142f`.
Retrieved from the official source on 2026-10-23.
