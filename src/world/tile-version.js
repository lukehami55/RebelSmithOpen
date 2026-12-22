// Names the generator that made a finished tile (vite.config.js works it out). Empty in development: nothing is kept.
export const VERSION=typeof __TILE_VERSION__==='string'?__TILE_VERSION__:'';
