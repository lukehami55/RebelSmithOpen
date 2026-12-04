# Build Kit Playground

A standalone visual inspector for RebelSmith's kit architecture. The examples are synthetic, so the view opens without addresses, aerial imagery, or LiDAR downloads. It runs the repository's actual planners, packet builders, or prototype geometry at the point noted for each example. The viewer uses simplified materials. Controls change fixture inputs or recipe parameters, not the production world or its defaults.

- Dev: `npm ci`, then `npx vite --config kit-playground/vite.config.js`.
- Build: `npx vite build --config kit-playground/vite.config.js`.
- Deploy the contents of `kit-playground/dist/` under `kit-playground/` on the existing GitHub Pages branch. No root app build or configuration changes are needed.

The piece list toggles geometry by piece or packet kind. Orbit, top view, zoom, reset and the URL's `?kit=` selection are independent of the main game.
