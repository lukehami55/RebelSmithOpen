import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {build, preview} from 'vite';
import {computeWorldOrigin, toWorld} from '../../src/data/geography.js';
import {cache} from './lib.mjs';
import {captureMapillary} from './street-mapillary.mjs';
import {serve} from './survey-server.mjs';

const repo = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const root = join(repo, 'work/p4-streetaudit');
const viewport = {width: 1280, height: 720};
const live = 'https://lukehami55.github.io/RebelSmithOpen/';
const allSites = JSON.parse(await readFile(new URL('street-sites.json', import.meta.url), 'utf8'));
const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const flag = name => process.argv.includes('--' + name);
const mode = arg('capture');
const choose = arg('sites', '').split(',').filter(Boolean);
const sites = choose.length ? choose.map(id => allSites.find(site => site.id === id)) : allSites;
const probeSites = arg('probe-sites', '').split(',').filter(Boolean);
const oldSites = arg('old-sites', '').split(',').filter(Boolean);
const scanMinTiles = Number(arg('scan-min-tiles', 0));
const gameTimeout = Number(arg('settle', 130)) * 1000;
const frameWait = Number(arg('frame-wait', 1200));
const expectedBundle = arg('expect-bundle');
const realDir = join(root, 'real');
const deployedDir = resolve(root, arg('deployed-dir', 'deployed'));
const expectedLiveBundle = arg('expect-live-bundle');
const aerialDir = join(root, 'aerial');
const json = value => JSON.stringify(value, null, 2) + '\n';
const siteMeta = (dir, site, suffix = '') => join(dir, site.id + suffix + '.json');
const siteImage = (dir, site, suffix = '') => join(dir, site.id + suffix + '.png');

function git(...args) {
  return execFileSync('git', args, {cwd: repo, encoding: 'utf8'}).trim();
}

function cameraKey(site) {
  return JSON.stringify([site.lat, site.lon, site.heading, site.pitch ?? 0, site.height ?? 1.7, site.alternates ?? []]);
}

async function metadata(dir, site, suffix) {
  try {
    const data = JSON.parse(await readFile(siteMeta(dir, site, suffix), 'utf8'));
    return data.key === cameraKey(site) ? data : null;
  } catch {
    return null;
  }
}

function offset(lat, lon, heading, metres) {
  const angle = heading * Math.PI / 180;
  return [lat + Math.cos(angle) * metres / 111320, lon + Math.sin(angle) * metres / (111320 * Math.cos(lat * Math.PI / 180))];
}

function cameraAt(site) {
  return {lat: site.lat, lon: site.lon, heading: site.heading, pitch: site.pitch ?? 0, height: site.height ?? 1.7};
}

function mapsPose(url) {
  const hit = decodeURI(url).match(/@(-?[\d.]+),(-?[\d.]+),(?:3|38)a,([\d.]+)y,([\d.]+)h,([\d.]+)t/);
  if (!hit) return null;
  const [, lat, lon, , heading, tilt] = hit.map(Number);
  return {lat, lon, heading, pitch: 90 - tilt};
}

const realCss = `
  #omnibox-container, #pane, #scene .widget-scene-controls,
  .widget-scene-compass, .widget-scene-steering, .widget-scene-navbar,
  .widget-scene-zoom, .widget-scene-minimap, .widget-minimap,
  .app-viewcard-strip, .widget-runway, .app-vertical-item,
  [aria-label="Keyboard shortcuts"], [aria-label="Exit Street View"],
  [aria-label="Zoom in"], [aria-label="Zoom out"] { visibility:hidden !important }
`;

async function captureGoogle(context, site) {
  const previous = await metadata(realDir, site);
  if (!flag('refresh') && previous?.ok && existsSync(siteImage(realDir, site))) return 'cached';
  const base = cameraAt(site);
  const candidates = [
    [base.lat, base.lon], ...(site.alternates ?? []),
    ...[24, -24, 48, -48].map(distance => offset(base.lat, base.lon, base.heading, distance)),
  ].slice(0, Number(arg('real-attempts', 5)));
  const page = await context.newPage();
  const attempts = [];
  try {
    for (const [lat, lon] of candidates) {
      const url = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}` +
        `&heading=${base.heading}&pitch=${base.pitch}&fov=90`;
      const responses = {metadata: [], tiles: []};
      const record = response => {
        if (/\/maps\/photometa\/si\//.test(response.url())) responses.metadata.push(response.status());
        if (/streetviewpixels[^/]*\/v1\/tile/.test(response.url())) responses.tiles.push(response.status());
      };
      page.on('response', record);
      try {
        await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 15000});
        const decline = page.getByRole('button', {name: /reject all/i}).first();
        if (await decline.isVisible()) await decline.click();
        await page.waitForFunction(() => /,(?:0|3|38)a,/.test(location.href), null, {timeout: 7500, polling: 250});
        const snapped = mapsPose(page.url());
        // The application can report a valid panorama position before any pixels arrive.
        if (snapped && !responses.tiles.some(status => status >= 200 && status < 300)) {
          await page.waitForResponse(r => /streetviewpixels[^/]*\/v1\/tile/.test(r.url()) && r.ok(), {timeout: 5000}).catch(() => {});
        } else {
          await page.waitForTimeout(400);
        }
        const body = await page.locator('body').innerText({timeout: 5000});
        const captureDate = body.match(/Image capture:\s*([A-Z][a-z]+\s+\d{4})/)?.[1] ?? null;
        const attempt = {lat, lon, snapped, captureDate, responses};
        attempts.push(attempt);
        if (!snapped || !responses.tiles.some(status => status >= 200 && status < 300) ||
            /no street view imagery available/i.test(body)) continue;
        await page.mouse.move(1279, 0);
        await page.addStyleTag({content: realCss});
        await page.waitForTimeout(1100);
        await page.screenshot({path: siteImage(realDir, site), timeout: 12000});
        const distanceM = +Math.hypot(...toWorld(snapped.lat, snapped.lon, computeWorldOrigin(site.lat, site.lon))).toFixed(1);
        await writeFile(siteMeta(realDir, site), json({ok: true, key: cameraKey(site), camera: {...base, ...snapped}, captureDate,
          source: 'Google Maps Street View', distanceM,
          requestedUrl: url, panoramaUrl: page.url(), attempts}));
        return captureDate ?? 'captured (date unavailable)';
      } catch (error) {
        attempts.push({lat, lon, responses, error: error.message.split('\n')[0]});
      } finally {
        page.off('response', record);
      }
    }
    const errors = [...new Set(attempts.flatMap(a => [...a.responses.metadata, ...a.responses.tiles]).filter(s => s >= 400))];
    const reason = errors.length ? `Panorama lookup or tiles returned HTTP ${errors.join(', ')}` : 'No rendered panorama on the nearby road';
    await writeFile(siteMeta(realDir, site), json({ok: false, key: cameraKey(site), reason, attempts}));
    return reason;
  } finally {
    await page.close();
  }
}

async function captureReal(context, site) {
  if (arg('provider', 'mapillary') === 'google') return captureGoogle(context, site);
  const previous = await metadata(realDir, site);
  if (!flag('refresh') && previous?.ok && existsSync(siteImage(realDir, site))) return 'cached';
  const excluded = arg('exclude-photos', '').split(',').filter(Boolean);
  const result = await captureMapillary(context, site, siteImage(realDir, site), excluded);
  const googleAttempts = previous?.googleAttempts ?? previous?.attempts ?? [];
  await writeFile(siteMeta(realDir, site), json({...result, key: cameraKey(site), googleAttempts}));
  return result.ok ? `${result.source}, ${result.captureDate ?? 'date unavailable'}, ${result.distanceM} m` : result.reason;
}

async function position(page, camera) {
  const from = [camera.lat, camera.lon];
  const to = offset(...from, camera.heading, 35);
  const origin = computeWorldOrigin(...from);
  const [x, z] = toWorld(...from, origin);
  const fov = 2 * Math.atan(viewport.height / viewport.width) * 180 / Math.PI;
  return page.evaluate(({from, to, camera, x, z, fov}) => {
    const r = window.rebel;
    if (r?.look) {
      r.begin?.();
      r.shell?.arrival?.cut?.();
      const playerCar = r.game?.garage?.hero?.model;
      const carGroup = playerCar?.group ?? r.scene?.getObjectByName?.('Player car');
      carGroup?.removeFromParent();
      playerCar?.contact?.removeFromParent();
      // The seated driver has a separate scene root from the player car.
      r.game?.character?.group?.removeFromParent();
      r.look(from, to, camera.height, camera.height);
      if (r.free) r.free.pitch = camera.pitch * Math.PI / 180;
      if (r.camera) {
        r.camera.fov = fov;
        r.camera.updateProjectionMatrix();
      }
      return {x: r.free?.x, z: r.free?.z, y: r.free?.y, state: r.state, hour: r.sky?.hour,
        playerCarHidden: Boolean(carGroup && !carGroup.parent),
        ground: r.free && r.world?.groundAt?.(r.free.x, r.free.z)?.y};
    }
    const q = window.fieldworkQA;
    q.pose({x, z, agl: camera.height, heading: camera.heading, pitch: camera.pitch, fov});
    return {x, z, ground: q.height?.(x, z)};
  }, {from, to, camera, x, z, fov});
}

async function captureGame(context, site, out, base, suffix = '') {
  const real = await metadata(realDir, site);
  const camera = real?.ok ? real.camera : cameraAt(site);
  const previous = await metadata(out, site, suffix);
  const requiredBundle = out === deployedDir ? expectedLiveBundle : expectedBundle;
  const matchesBundle = bundle => !requiredBundle || bundle?.endsWith('/' + requiredBundle);
  const reusable = previous?.settled || flag('reuse-street') && previous?.scene?.localTile;
  if (!flag('refresh') && previous?.ok && reusable && previous.scene?.localTile !== false &&
      matchesBundle(previous.bundle) && JSON.stringify(previous.camera) === JSON.stringify(camera) &&
      existsSync(siteImage(out, site, suffix))) {
    return 'cached';
  }
  const query = new URLSearchParams({qa: 1, at: `${camera.lat},${camera.lon}`, hour: 13});
  if (suffix) query.set('streets', suffix.slice(1));
  const url = base + '?' + query;
  const page = await context.newPage();
  const logs = new Set();
  const wasm = new Set();
  const imageryErrors = new Map();
  const aerialRequest = url => /imagery\.nationalmap\.gov|basemap\.nationalmap\.gov/i.test(url);
  const blockExports = flag('block-naip-export');
  const fullOutage = flag('imagery-outage') && !flag('survey-replay');
  if (blockExports || fullOutage) {
    await page.route(url => fullOutage ? aerialRequest(url.href) :
      url.hostname === 'imagery.nationalmap.gov' && url.pathname.endsWith('/exportImage'), route =>
      route.fulfill({status: 503, headers: {'access-control-allow-origin': '*'}, body: 'Street audit simulated imagery outage'}));
  }
  page.on('response', response => {
    if (response.url().includes('/assets/streets/') && response.url().endsWith('.wasm')) wasm.add(response.status());
    if (response.status() >= 400 && aerialRequest(response.url())) {
      imageryErrors.set(response.url(), response.status());
    }
  });
  page.on('pageerror', error => logs.add(error.message.slice(0, 320)));
  page.on('console', message => {
    if (message.type() === 'error' && !/X4122|X3595/.test(message.text())) logs.add(message.text().slice(0, 320));
  });
  try {
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 25000});
    await page.waitForFunction(() => Boolean(window.rebel?.look || window.fieldworkQA?.pose), null, {timeout: 40000, polling: 500});
    const info = await page.evaluate(() => {
      const r = window.rebel;
      const world = r?.world;
      if (world?.receive) {
        const receive = world.receive.bind(world);
        const failures = world.auditFailures = new Map();
        world.receive = data => {
          if (data.epoch === world.epoch && (data.type === 'failed' || data.type === 'horizon' && data.error)) {
            const message = data.message ?? data.error;
            const key = JSON.stringify([data.type, data.key, message]);
            const count = (failures.get(key)?.count ?? 0) + 1;
            failures.set(key, {type: data.type, key: data.key, message, count});
          }
          return receive(data);
        };
      }
      return {hook: r?.look ? 'rebel' : 'fieldworkQA', bundle: [...document.scripts].find(s => s.type === 'module' && s.src)?.src};
    });
    if (!matchesBundle(info.bundle)) {
      throw Object.assign(new Error('Unexpected game bundle: ' + info.bundle), {code: 'AUDIT_BUNDLE_MISMATCH'});
    }
    let settled = true;
    try {
      if (info.hook === 'rebel') {
        const ready = await page.waitForFunction(({near, heading}) => {
          const r = window.rebel;
          const playing = r.settled?.();
          if (!near) return playing ? 'play' : false;
          if (!r.world?.tileAt || !r.home) return playing ? 'play' : false;
          if (r.world.tiles.size < 12) return false;
          const {x, z} = r.home, a = heading * Math.PI / 180;
          const ahead = [x + 100 * Math.sin(a), z - 100 * Math.cos(a)];
          const required = [[x, z], ahead, [x - 32, z], [x + 32, z], [x, z - 32], [x, z + 32]];
          if (!required.every(([u, v]) => r.world.tileAt(u, v)?.shown)) return false;
          return playing ? 'play' : 'street';
        }, {near: flag('near-ready'), heading: camera.heading}, {timeout: gameTimeout, polling: 600});
        settled = await ready.jsonValue() === 'play';
        await ready.dispose();
      } else {
        await page.waitForFunction(() => {
          document.querySelector('#open-map-only:not([hidden])')?.click();
          return document.getElementById('world-gate')?.hidden;
        }, null, {timeout: gameTimeout, polling: 600});
        await page.waitForTimeout(4000);
      }
    } catch {
      settled = false;
    }
    const pose = await position(page, camera);
    await page.addStyleTag({content: '#flight-menu-button, #hud, .touch-controls { visibility:hidden !important }'});
    await page.waitForTimeout(frameWait);
    const scene = await page.evaluate(({heading}) => {
      const r = window.rebel;
      if (!r?.world?.tiles) return null;
      const tiles = [...r.world.tiles.values()];
      const localTile = r.free && r.world.tileAt?.(r.free.x, r.free.z);
      const cameraKey = r.free && `${Math.floor(r.free.x / 256)},${Math.floor(r.free.z / 256)}`;
      const a = heading * Math.PI / 180;
      const approach = r.free && [0, 32, 64, 100].map(distance => {
        const x = r.free.x + distance * Math.sin(a);
        const z = r.free.z - distance * Math.cos(a);
        const tile = r.world.tileAt?.(x, z);
        return {distance, key: `${Math.floor(x / 256)},${Math.floor(z / 256)}`, shown: Boolean(tile?.shown),
          covered: Boolean(tile?.shown || r.horizon?.heightAt?.(x, z) != null)};
      });
      const tileFailures = [...(r.world.failed ?? [])].map(([key, failure]) => ({
        key, count: failure.count, message: failure.message,
      }));
      const roadMeta = tiles.map(tile => tile.meta?.streets).filter(Boolean);
      const plannedEdges = roadMeta.flatMap(meta => meta.edges ?? []).filter(edge => edge.planned);
      const plannerFailureTiles = tiles.filter(tile => tile.meta?.streets?.error)
        .map(tile => ({key: tile.key, error: tile.meta.streets.error}));
      const garageCars = new Map();
      for (const car of r.game?.fleet?.cars ?? []) {
        if (!car.garage || Math.hypot(car.x-r.free.x, car.z-r.free.z) > 300) continue;
        const stats = garageCars.get(car.garage) ?? {covered: 0, uncovered: 0, occupiedCovered: 0};
        if (car.under) {
          stats.covered++;
          if (!car.hidden) stats.occupiedCovered++;
        } else stats.uncovered++;
        garageCars.set(car.garage, stats);
      }
      return {tiles: tiles.length, localTile: typeof r.world.tileAt === 'function' ? Boolean(localTile?.shown) : undefined,
        cameraTile: localTile?.key ?? cameraKey, approach, tileFailures, failureHistory: [...(r.world.auditFailures?.values() ?? [])],
        horizon: r.horizon?.patches && {near: [...r.horizon.patches.values()].filter(patch => patch.level === 0 && !patch.rest).length,
          far: [...r.horizon.patches.values()].filter(patch => patch.level === 1 && !patch.rest).length,
          failed: [...(r.horizon.failed?.entries() ?? [])], pending: [...(r.horizon.pending?.keys() ?? [])]},
        degraded: tiles.filter(tile => tile.degraded?.length || tile.lacks?.length)
          .map(tile => ({key: tile.key, sources: [...new Set([...(tile.degraded ?? []), ...(tile.lacks ?? [])])]})),
        pending: [...(r.world.pending?.keys() ?? [])], season: r.env?.season,
        garages: tiles.filter(tile => tile.meta?.garages?.garages > 0)
          .map(tile => ({key: tile.key, count: tile.meta.garages.garages})),
        garageCars: [...garageCars.entries()],
        lanes: r.world.network?.lanes?.length,
        plannedEdges: plannedEdges.length, plannerErrors: [...new Set(plannerFailureTiles.map(tile => tile.error))],
        plannerFailureTiles};
    }, {heading: camera.heading});
    const ground = Number.isFinite(pose.ground);
    const ok = ground || settled;
    if (ok) await page.screenshot({path: siteImage(out, site, suffix), timeout: 25000});
    const probe = !probeSites.length || probeSites.includes(site.id);
    const probeErrors = [];
    const probing = name => {
      const selected = arg(name + '-sites');
      return out !== deployedDir && (selected ? selected.split(',').includes(site.id) : probe && flag(name));
    };
    const probeImage = async label => {
      try {
        await page.screenshot({path: siteImage(out, site, suffix + '-' + label), timeout: 25000});
      } catch (error) {
        probeErrors.push({label, error: error.message.split('\n')[0]});
      }
    };
    const seasonCycle = [];
    if (scene?.localTile && probing('season-cycle')) {
      for (const [phase, label] of [[0.04, 'winter'], [0.54, 'summer-return']]) {
        const season = await page.evaluate(value => window.rebel?.setSeason?.(value), phase);
        if (!season) break;
        await page.waitForTimeout(frameWait);
        await probeImage(label);
        seasonCycle.push({label, season});
      }
    }
    const garageProbe = [];
    if (scene?.localTile && probing('garage-probe')) {
      for (const distance of [-12, -6, 6, 12]) {
        const [lat, lon] = offset(camera.lat, camera.lon, camera.heading, distance);
        await position(page, {...camera, lat, lon});
        await page.waitForTimeout(frameWait);
        const probe = await page.evaluate(() => {
          const r = window.rebel;
          const {x, z} = r.free;
          const tile = r.world.tileAt?.(x, z);
          const cars = [...(r.game?.fleet?.cars ?? [])].filter(car =>
            car.garage && car.under && !car.hidden && Math.hypot(x-car.x, z-car.z) < 300);
          return {cameraTile: tile?.key, occupiedCovered: cars.length};
        });
        const label = `garage-${distance < 0 ? 'back' : 'forward'}-${Math.abs(distance)}`;
        if (probe.cameraTile) {
          await probeImage(label);
        }
        garageProbe.push({label, ...probe});
      }
    }
    const streetScan = [];
    if (scene?.localTile && probing('street-scan')) {
      if (scanMinTiles) {
        await page.waitForFunction(count => window.rebel.world.tiles.size >= count, scanMinTiles,
          {timeout: gameTimeout, polling: 600}).catch(() => {});
      }
      const [lat, lon] = offset(camera.lat, camera.lon, camera.heading, 45);
      const views = [
        {label: 'junction', camera: {...camera, lat, lon, height: 87, pitch: -89}},
        {label: 'forward', camera: {...camera, lat, lon}},
      ];
      for (const view of views) {
        await position(page, view.camera);
        await page.waitForTimeout(frameWait);
        const diagnostic = await page.evaluate(() => {
          const r = window.rebel;
          const {x, z} = r.free;
          const tile = r.world.tileAt(x, z);
          const tiles = [...r.world.tiles.values()];
          const edges = tiles.flatMap(entry => (entry.meta?.streets?.edges ?? [])
            .filter(edge => Math.hypot(edge.mid[0] - x, edge.mid[1] - z) < 160)
            .map(edge => ({...edge, tile: entry.key})));
          const plannerFailures = tiles.filter(entry => entry.meta?.streets?.error)
            .map(entry => ({key: entry.key, error: entry.meta.streets.error,
              shown: Boolean(entry.shown), plannedEdges: (entry.meta.streets.edges ?? []).filter(edge => edge.planned).length}));
          return {cameraTile: tile?.key, shown: Boolean(tile?.shown), tiles: tiles.length,
            detailedTileKeys: tiles.filter(entry => entry.shown).map(entry => entry.key), edges, plannerFailures};
        });
        if (diagnostic.shown) await probeImage('scan-' + view.label);
        streetScan.push({...view, ...diagnostic});
      }
    }
    const motion = [];
    if (scene?.localTile && probing('motion-probe')) {
      for (const distance of [0, 6, 12, 24, 45, 90]) {
        const [lat, lon] = offset(camera.lat, camera.lon, camera.heading, distance);
        await position(page, {...camera, lat, lon});
        await page.waitForTimeout(frameWait);
        await probeImage('motion-' + distance);
        if (distance === 0 || distance === 45) await probeImage('motion-' + distance + '-repeat');
        motion.push({distance, lat, lon});
      }
    }
    const reason = ok ? undefined : 'Game failed to reach a loaded street';
    await writeFile(siteMeta(out, site, suffix), json({ok, settled, reason, key: cameraKey(site), camera, realAligned: Boolean(real?.ok),
      pose, frameWait, ...info, url, blockExports, scene, seasonCycle, garageProbe, streetScan, motion, probeErrors, wasm: [...wasm],
      imageryErrors: [...imageryErrors], logs: [...logs].slice(0, 15)}));
    return ok ? (settled ? 'captured' : 'captured before settle') : reason;
  } catch (error) {
    if (error.code === 'AUDIT_BUNDLE_MISMATCH') throw error;
    const reason = error.message.split('\n')[0];
    await writeFile(siteMeta(out, site, suffix), json({ok: false, key: cameraKey(site), reason, camera, url, imageryErrors: [...imageryErrors], logs: [...logs].slice(0, 15)}));
    return reason;
  } finally {
    await page.close();
  }
}

async function gameBuild() {
  const source = resolve(repo, arg('source', '.'));
  const dist = resolve(repo, arg('dist', join(root, 'dist-new')));
  const marker = join(dist, 'street-audit-build.json');
  if (!flag('nobuild')) {
    const sourceState = git('status', '--short', '--', 'src', 'public', 'index.html', 'vite.config.js');
    const tagMode = /get\(['"]streets['"]\)/.test(await readFile(join(source, 'src/world/world.js'), 'utf8'));
    // The second column is the other street mode: the old kit once the engine is the default, else the engine.
    const altMode = /options\.streets==='old'\?'old'/.test(await readFile(join(source, 'src/gen/streets2/block.js'), 'utf8')) ? 'old' : 'tags';
    const startedAt = new Date().toISOString();
    await build({root: source, logLevel: 'error', build: {outDir: dist, emptyOutDir: true}});
    const endState = git('status', '--short', '--', 'src', 'public', 'index.html', 'vite.config.js');
    await writeFile(marker, json({source: source === repo ? 'working tree' : source, head: git('rev-parse', 'HEAD'),
      sourceState, endState, tagMode, altMode, startedAt, completedAt: new Date().toISOString()}));
  }
  return {source, dist, manifest: JSON.parse(await readFile(marker, 'utf8'))};
}

function roundName() {
  const date = new Date();
  const pad = value => String(value).padStart(2, '0');
  return `new-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

async function currentRound() {
  if (arg('round')) return join(root, arg('round'));
  const dirs = (await readdir(root)).filter(name => /^new-\d{8}-\d{4}$/.test(name)).sort();
  if (!dirs.length) throw new Error('Capture NEW first or pass --round new-YYYYMMDD-HHMM');
  return join(root, dirs.at(-1));
}

async function captureAerial(site) {
  const real = await metadata(realDir, site);
  if (real?.ok && !flag('refresh')) return 'street-level reference available';
  const saved = await metadata(aerialDir, site);
  if (!flag('refresh') && saved?.ok && existsSync(siteImage(aerialDir, site))) return 'cached';
  const radius = 140;
  const [south, west] = offset(site.lat, site.lon, 225, Math.SQRT2 * radius);
  const [north, east] = offset(site.lat, site.lon, 45, Math.SQRT2 * radius);
  const url = new URL('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage');
  url.search = new URLSearchParams({bbox: [west, south, east, north].join(','), bboxSR: 4326, imageSR: 4326,
    size: '800,800', format: 'png', adjustAspectRatio: false, interpolation: 'RSP_BilinearInterpolation', f: 'image'});
  const data = {key: cameraKey(site), camera: cameraAt(site), source: 'USGS NAIP', widthM: radius * 2, url: url.href};
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(24000)});
      if (!response.ok || !response.headers.get('content-type')?.includes('image/png')) {
        throw new Error(`USGS HTTP ${response.status}, ${response.headers.get('content-type')}`);
      }
      await writeFile(siteImage(aerialDir, site), Buffer.from(await response.arrayBuffer()));
      await writeFile(siteMeta(aerialDir, site), json({...data, ok: true}));
      return 'captured USGS NAIP';
    } catch (error) {
      data.reason = error.message;
    }
  }
  await writeFile(siteMeta(aerialDir, site), json({...data, ok: false}));
  return data.reason;
}

async function capture() {
  await mkdir(root, {recursive: true});
  if (mode === 'aerial') {
    await mkdir(aerialDir, {recursive: true});
    for (const site of sites) console.log(site.id, await captureAerial(site));
    return;
  }
  let server, browser, survey;
  try {
    let out = mode === 'real' ? realDir : deployedDir;
    let base = live;
    let run;
    if (mode === 'new') {
      const {source, dist, manifest} = await gameBuild();
      if (flag('build-only')) {
        console.log('Built NEW into', dist);
        return;
      }
      const name = arg('round', roundName());
      if (!/^new-\d{8}-\d{4}$/.test(name)) throw new Error('Expected --round new-YYYYMMDD-HHMM');
      out = join(root, name);
      await mkdir(out, {recursive: true});
      const marker = join(out, 'run.json');
      if (existsSync(marker)) {
        const previous = JSON.parse(await readFile(marker, 'utf8'));
        if (previous.startedAt !== manifest.startedAt) throw new Error('Choose a fresh round name for a different build');
      }
      run = manifest;
      await writeFile(marker, json(run));
      server = await preview({root: source, logLevel: 'error', build: {outDir: dist}, preview: {port: 0, host: '127.0.0.1'}});
      base = `http://127.0.0.1:${server.httpServer.address().port}/index.html`;
    }
    await mkdir(out, {recursive: true});
    if (mode === 'new' && flag('with-deployed')) await mkdir(deployedDir, {recursive: true});
    const liveCommit = arg('live-commit');
    if (liveCommit && (mode === 'deployed' || mode === 'new' && flag('with-deployed'))) {
      const marker = join(deployedDir, 'run.json');
      const existing = existsSync(marker) ? JSON.parse(await readFile(marker, 'utf8')) : null;
      if (existing && (existing.commit !== liveCommit || existing.bundle !== expectedLiveBundle)) {
        throw new Error('Choose a separate deployed capture directory for a different release');
      }
      if (!existing) await writeFile(marker, json({commit: liveCommit, bundle: expectedLiveBundle,
        provenance: 'gh-pages tip and live HTML; bundle verified on each game capture',
        startedAt: new Date().toISOString()}));
    }
    const gpu = arg('gpu', 'nvidia');
    const vendor = {nvidia: 0x10de, radeon: 0x1002}[gpu];
    const adapters = process.platform === 'win32' ? JSON.parse(execFileSync('python',
      [fileURLToPath(new URL('dxgi-adapters.py', import.meta.url))], {encoding: 'utf8'})) : [];
    const adapter = adapters.find(a => a.vendor === vendor && !a.software);
    const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'];
    if (adapter) args.push(`--use-adapter-luid=${adapter.argument}`);
    if (mode !== 'real' && flag('survey-replay')) {
      survey = await serve({
        think: 0,
        fail: flag('imagery-outage') ? 'imagery.nationalmap.gov=1,basemap.nationalmap.gov=1' : '',
      });
      args.push(...survey.args);
    }
    browser = await chromium.launch({channel: 'chrome', headless: true, args});
    // A plain browser name: the Forest Service's photo server turns away 'HeadlessChrome' (players' browsers are let through).
    const context = await browser.newContext({viewport, locale: 'en-US', userAgent: (await browser.newBrowserCDPSession().then(c => c.send('Browser.getVersion'))).userAgent.replace('HeadlessChrome', 'Chrome')});
    const surveyCache = mode !== 'real' && flag('survey-cache') ? await cache(context) : null;
    console.log('Capturing', mode, 'into', out);
    for (const site of sites) {
      if (mode === 'new' && flag('with-deployed')) {
        console.log(site.id, 'DEPLOYED', await captureGame(context, site, deployedDir, live));
      }
      const result = mode === 'real' ? await captureReal(context, site) : await captureGame(context, site, out, base);
      console.log(site.id, result);
      const alt = run?.altMode ?? 'tags';
      const captureAlt = alt === 'old' ? oldSites.includes(site.id) : !flag('default-only');
      if (run?.tagMode && captureAlt) console.log(site.id, 'NEW+' + alt, await captureGame(context, site, out, base, '-' + alt));
    }
    if (surveyCache) console.log('Survey responses', {cached: surveyCache.hits, fetched: surveyCache.misses});
    if (survey) {
      const {held, missed, failed} = await survey.stats();
      console.log('Survey replay', {held, missed, failed});
    }
  } finally {
    await browser?.close();
    await server?.close();
    survey?.close();
  }
}

if (choose.some(id => !allSites.some(site => site.id === id))) throw new Error('Unknown site ID in --sites');
if (mode && !['real', 'deployed', 'new', 'aerial'].includes(mode)) throw new Error('Expected --capture real|deployed|new|aerial');
if (!mode && !flag('sheet')) throw new Error('Use --capture real|deployed|new|aerial, then --sheet [--round new-YYYYMMDD-HHMM]');
if (mode) await capture();
if (flag('sheet')) {
  const round = await currentRound();
  execFileSync('python', [fileURLToPath(new URL('street-sheets.py', import.meta.url)), round, deployedDir],
    {stdio: 'inherit', cwd: repo});
}
