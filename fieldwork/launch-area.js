const MAX_START_MS = 47000;
const AERIAL_WAIT_MS = 12500;

export function launchPhase(startTiles, elapsed) {
  const [center, ...surrounding] = startTiles;
  if (!center?.complete) return center?.failed || elapsed >= MAX_START_MS ? 'failed' : 'building';

  const nearbyBuilt = surrounding.every(tile => tile?.complete || tile?.failed);
  const aerialSettled = startTiles.every(tile => tile?.failed || (tile?.complete &&
    (tile.aerial === 'unavailable' || (tile.aerial === 'interpreted' && tile.aerialApplied))));
  const elapsedSinceBase = elapsed - center.baseReadyMs;
  const deadline = elapsed >= MAX_START_MS || elapsedSinceBase >= AERIAL_WAIT_MS;
  if ((!nearbyBuilt || !aerialSettled) && !deadline) return 'building';
  const aerial=startTiles.some(tile=>tile?.refinementBuilt && !tile.terrainWithheld) ? 'ready' :
    !aerialSettled ? 'delayed' : startTiles.some(tile=>tile?.aerial==='interpreted') ? 'no-features' : 'no-imagery';
  const flat=center.terrain && center.terrain.missing===center.terrain.heights.length;
  return flat ? `flat-${aerial}` : aerial;
}
