# Building assets

No files are shipped for buildings. Claddings, roofs, windows, doors, rooms and facades are computed in metres in the
shaders under `src/gen/buildings/shaders/`, and the lettering atlas is drawn at start-up from the system's Arial or Helvetica.

Interior mapping and the per-wall fitted window grid follow https://github.com/jeantimex/tokyo (MIT, see
`public/Tokyo-LICENSE.txt`). Shop names are invented and generic; a name present in the map data is shown as plain text.
