import vector from '@mapbox/vector-tile';
import Pbf from 'pbf';

const {VectorTile} = vector;
const zoom = 17;
const viewer = 'https://www.mapillary.com/app/';
const tilesPath = /\/maps\/vtp\/mly2\/2\/(\d+)\/(\d+)\/(\d+)/;

const meters = (a, b) => 111320 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
const lateral = (site, point) => {
  const a = site.heading * Math.PI / 180;
  const north = (point.lat - site.lat) * 111320, east = (point.lon - site.lon) * 111320 * Math.cos(site.lat * Math.PI / 180);
  return Math.abs(east * Math.cos(a) - north * Math.sin(a));
};
const angle = (to, from) => ((to - from + 540) % 360) - 180;
const mercator = ({lat, lon}) => [(lon + 180) / 360, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2];
const permalink = (site, id = '') => viewer + '?' + new URLSearchParams({
  lat: site.lat, lng: site.lon, z: zoom, ...(id ? {pKey: id} : {}),
});

async function imagesIn(response, site) {
  const url = new URL(response.url()), match = url.pathname.match(tilesPath);
  if (url.hostname !== 'tiles.mapillary.com' || !match || !response.ok()) return [];
  const [, z, x, y] = match.map(Number);
  const layer = new VectorTile(new Pbf(await response.body())).layers.image;
  if (!layer) return [];
  const result = [];
  for (let i = 0; i < layer.length; i++) {
    const feature = layer.feature(i), geo = feature.toGeoJSON(x, y, z);
    if (geo.geometry.type !== 'Point') continue;
    const [lon, lat] = geo.geometry.coordinates;
    const distance = meters(site, {lat, lon});
    if (distance > 60) continue;
    const {id, compass_angle: heading, captured_at: date, is_pano: pano, quality_score: quality, foot} = geo.properties;
    if (id && Number.isFinite(heading)) result.push({id: String(id), lat, lon, heading, distance, date, pano, quality: Number(quality) || 0, foot});
  }
  return result;
}

function priority(site, image) {
  const headingError = image.pano ? 0 : Math.abs(angle(site.heading, image.heading));
  const yearsOld = Math.max(0, (Date.now() - (image.date || 0)) / (365.25 * 86400000));
  const d = new Date(image.date), hour = (d.getUTCHours() + d.getUTCMinutes() / 60 + site.lon / 15 + 24) % 24;
  const night = hour < 8 || hour >= 17.5;
  return image.distance + lateral(site, image) + headingError + 10 * (1 - image.quality) + .8 * yearsOld + (night ? 45 : 0) +
    (image.foot && site.height > 2 ? 8 : 0);
}

async function nearestImages(page, site) {
  const pending = [];
  const collect = response => {
    if (response.url().includes('/mly2/2/')) pending.push(imagesIn(response, site).catch(() => []));
  };
  page.on('response', collect);
  try {
    await page.goto(permalink(site), {waitUntil: 'domcontentloaded', timeout: 20000});
    const map = page.locator('canvas.maplibregl-canvas');
    await map.waitFor({timeout: 12000});
    await page.waitForFunction(() => {
      return performance.getEntriesByType('resource').some(entry => entry.name.includes('/mly2/2/'));
    }, null, {timeout: 8000, polling: 250}).catch(() => {});
    await page.waitForTimeout(750);
    const images = new Map((await Promise.all(pending)).flat().map(image => [image.id, image]));
    return {images, map: await map.boundingBox()};
  } finally {
    page.off('response', collect);
  }
}

async function reachedCanvas(page) {
  const canvas = page.locator('canvas.mapillary-canvas').first();
  await canvas.waitFor({timeout: 6500});
  await page.waitForTimeout(1100);
  return canvas;
}

async function enlarge(page, canvas) {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Image pane is hidden');
  if (box.width < 700) {
    await page.mouse.click(box.x + box.width - 18, box.y + 18);
    await page.waitForTimeout(700);
  }
  const enlarged = await canvas.boundingBox();
  if (!enlarged || enlarged.width < 650) throw new Error('Image pane could not be expanded');
  return enlarged;
}

async function compass(page) {
  return page.evaluate(() => {
    const shell = document.querySelector('.mapillary-bearing-indicator-container');
    const north = document.querySelector('.mapillary-bearing-north-container');
    if (!shell || !north) return null;
    const a = shell.getBoundingClientRect(), b = north.getBoundingClientRect();
    const x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2;
    return (-Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  });
}

async function turnPanorama(page, box, desired) {
  let bearing = await compass(page), pixelsPerDegree = -5;
  for (let i = 0; i < 4 && bearing !== null && Math.abs(angle(desired, bearing)) > 5; i++) {
    const shift = Math.max(-box.width * .35, Math.min(box.width * .35, angle(desired, bearing) * pixelsPerDegree));
    const x = box.x + box.width * .5, y = box.y + box.height * .46;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + shift, y, {steps: 8});
    await page.mouse.up();
    await page.waitForTimeout(360);
    const next = await compass(page);
    if (next === null) return null;
    const delta = angle(next, bearing);
    if (Math.abs(delta) > 2 && Math.abs(delta) < 135) pixelsPerDegree = shift / delta;
    bearing = next;
  }
  return bearing;
}

const hide = 'body * { visibility:hidden !important } canvas.mapillary-canvas { visibility:visible !important }';

export async function captureMapillary(context, site, destination, excluded = []) {
  const page = await context.newPage();
  try {
    const {images, map} = await nearestImages(page, site);
    const options = [...images.values()]
      .filter(image => !excluded.includes(image.id) && lateral(site, image) <= 14 &&
        (image.pano || Math.abs(angle(site.heading, image.heading)) <= 15))
      .sort((a, b) => priority(site, a) - priority(site, b));
    if (!options.length) return {ok: false, reason: images.size
      ? 'Mapillary has no matching heading within 60 m' : 'Mapillary has no image within 60 m'};
    const errors = [];
    for (const [i, target] of options.slice(0, 3).entries()) {
      try {
        if (i === 0 && map) {
          const [x, y] = mercator(site), [u, v] = mercator(target), scale = 512 * 2 ** zoom;
          await page.mouse.click(map.x + map.width / 2 + scale * (u - x), map.y + map.height / 2 + scale * (v - y));
          await page.waitForTimeout(1000);
        }
        let pickedUrl = new URL(page.url());
        const picked = images.get(pickedUrl.searchParams.get('pKey'));
        if (i || !picked || !options.includes(picked) || priority(site, picked) > priority(site, target) + 9) {
          await page.goto(permalink(target, target.id), {waitUntil: 'domcontentloaded', timeout: 20000});
          pickedUrl = new URL(page.url());
        }
        const canvas = await reachedCanvas(page);
        pickedUrl = new URL(page.url());
        const frame = images.get(pickedUrl.searchParams.get('pKey')) ?? target;
        const gps = {lat: +pickedUrl.searchParams.get('lat'), lon: +pickedUrl.searchParams.get('lng')};
        const position = meters(frame, gps) < 15 ? gps : {lat: frame.lat, lon: frame.lon};
        if (meters(site, position) > 60) throw new Error('Selected photo is outside the 60 m search radius');
        if (lateral(site, position) > 14) throw new Error('Selected photo is away from the road being audited');
        const bounds = await enlarge(page, canvas);
        const heading = frame.pano ? await turnPanorama(page, bounds, site.heading) : frame.heading;
        if (heading === null || Math.abs(angle(site.heading, heading)) > 15) throw new Error('Image heading could not be aligned');
        const text = await page.locator('body').innerText();
        if (!/Image by|\b\w{3} \d{1,2}, \d{4}\b/.test(text)) throw new Error('Photo viewer did not finish loading');
        await page.addStyleTag({content: hide});
        await page.mouse.move(0, 0);
        await canvas.screenshot({path: destination, timeout: 15000});
        return {ok: true, source: 'Mapillary', distanceM: +meters(site, position).toFixed(1),
          captureDate: frame.date ? new Date(frame.date).toISOString().slice(0, 10) : text.match(/\b\w{3} \d{1,2}, \d{4}\b/)?.[0],
          panoramaUrl: pickedUrl.href, pano: frame.pano, camera: {...position, heading: +heading.toFixed(2), pitch: site.pitch ?? 0, height: site.height ?? 1.7}};
      } catch (error) {
        errors.push(error.message.split('\n')[0]);
      }
    }
    return {ok: false, reason: [...new Set(errors)].join(' | ')};
  } catch (error) {
    return {ok: false, reason: error.message.split('\n')[0]};
  } finally {
    await page.close();
  }
}
