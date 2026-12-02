import {strict as assert} from 'node:assert';
import {mkdir, stat, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {preview} from 'vite';

const output = resolve(process.env.FIELDWORK_EVIDENCE ?? 'docs/fieldwork/immersive');
await mkdir(output, {recursive: true});
const server = await preview({preview: {host: '127.0.0.1', port: 0, open: false}});
const app = `http://127.0.0.1:${server.httpServer.address().port}`;
const proxy = process.env.FIELDWORK_PROXY;
const software = process.env.FIELDWORK_SOFTWARE === '1';
const args = [
  ...(proxy ? [`--proxy-server=${proxy}`, '--proxy-bypass-list=127.0.0.1;localhost'] : []),
  ...(software ? ['--enable-webgl', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : []),
];
const viewport = {width: 1280, height: 760};
const locations = {
  plymouth:{query:'site=plymouth',landmark:['playground','footbridge','boardwalk']},
  hoodRiver:{query:'at=45.71757,-121.51639',landmark:['breakwater','playground','beach']},
};
const results = {environment: {viewport: [viewport.width, viewport.height], deviceScaleFactor: 1, softwareRendering: software}, locations: {}};
const save = () => writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
const getStats = page => page.evaluate(() => window.fieldworkQA.snapshot());
const renderFrame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const screenshot = (page, name) => page.screenshot({path: resolve(output, `${name}.png`), timeout: 22000});

async function menuTab(page, name) {
  if (!await page.locator('#menu').evaluate(menu => menu.open)) await page.keyboard.press('Escape');
  await page.locator(`#menu [data-tab="${name}"]`).click();
}

const closeMenu = page => page.locator('#close-menu').click();
const diagnostic = async (page, action) => {
  await menuTab(page, 'diagnostics');
  await action();
  await closeMenu(page);
  await renderFrame(page);
};

async function verifyLocation(page, site, result) {
  const assetFiles = new Set();
  page.on('pageerror', error => result.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /Shader Error|VALIDATE_STATUS|WebGLProgram/.test(message.text())) {
      result.errors.push(message.text());
    }
  });
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === app && response.ok()) assetFiles.add(url.pathname === '/' ? '/index.html' : url.pathname);
  });

  const t0 = Date.now();
  await page.goto(`${app}/?qa=1&${locations[site].query}`, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => {
    const gate = document.querySelector('#world-gate');
    return window.fieldworkQA && (gate.hidden || gate.dataset.phase !== 'building');
  }, undefined, {timeout: 65000});
  result.launch = await page.locator('#world-gate').evaluate(gate => ({
    state: gate.hidden ? 'opened' : gate.dataset.phase,
    message: gate.hidden ? null : gate.querySelector('#gate-title').textContent,
  }));
  if (result.launch.state.startsWith('flat-') || ['no-imagery','no-features','delayed'].includes(result.launch.state)) {
    await screenshot(page, `${site}-launch-gate`);
    await page.locator('#open-map-only').click();
  } else if (result.launch.state !== 'opened') {
    result.status = 'launch-not-opened';
    result.baseline = await getStats(page);
    await screenshot(page, `${site}-launch-gate`);
    return;
  }

  await page.waitForFunction(() => {
    const snapshot = window.fieldworkQA.snapshot();
    return snapshot.completedChunks >= 9 && snapshot.aerialApplied + snapshot.aerialUnavailable >= 9;
  }, undefined, {timeout: 110000});
  result.baseline = await getStats(page);
  result.settledMs = Date.now() - t0;
  assert.equal(result.errors.length, 0, result.errors.join('\n'));
  assert.ok(result.baseline.footprintsRendered > 0, 'Mapped buildings must render');
  const landmark = await page.evaluate(kinds => window.fieldworkQA.landmarks()
    .filter(f => kinds.includes(f.kind) && f.box.every(coordinate => Math.abs(coordinate)<420))
    .sort((a,b) => kinds.indexOf(a.kind)-kinds.indexOf(b.kind) ||
      Math.hypot(a.box[0]+a.box[2],a.box[1]+a.box[3])-Math.hypot(b.box[0]+b.box[2],b.box[1]+b.box[3]))[0],
  locations[site].landmark);
  if (landmark) {
    result.landmark=landmark;
    const [w,n,e,s]=landmark.box;
    const [x,z]=landmark.anchor ?? [(w+e)*.5,(n+s)*.5];
    const side = e-w > s-n ? 1 : -1;
    const eye={x:x-13,z:z+side*20,agl:1.72,heading:Math.atan2(13,side*20)*180/Math.PI,pitch:-2.5};
    const aerial={x,z,agl:Math.max(72,Math.max(e-w,s-n)*1.28),heading:0,pitch:-89.9};
    for (const [view,pose] of Object.entries({overhead:aerial,eye})) {
      await page.evaluate(args=>window.fieldworkQA.pose(args),pose);
      for (const show of [false,true]) {
        await diagnostic(page,()=>page.locator('#show-landmarks').setChecked(show));
        await screenshot(page,`${site}-landmark-${view}-${show?'on':'off'}`);
      }
    }
  }
  assert.ok(result.landmark, 'The live map must supply a rendered landmark for the comparison');
  assert.ok(result.baseline.firstRefinementMs != null,
    'The starting scene must contain geometry reconstructed from NAIP');

  const picked = await page.evaluate(() => {
    const edits = window.fieldworkQA.edits().filter(({point, name}) => name && Math.max(...point.map(Math.abs)) < 238);
    return edits.sort((a, b) => {
      const score = edit => edit.shift - Math.hypot(...edit.point) / 390;
      return score(b) - score(a);
    })[0];
  });
  await screenshot(page, `${site}-flyover`);
  if (!picked && result.baseline.inferredCanopies) {
    for (const [view,pose] of Object.entries({
      overhead:{x:110,z:120,agl:67,heading:0,pitch:-89.9},
      eye:{x:110,z:120,agl:1.72,heading:0,pitch:-2.7},
    })) {
      await page.evaluate(args=>window.fieldworkQA.pose(args),pose);
      for (const mode of ['base','refined']) {
        await diagnostic(page,()=>page.locator(`[data-layer="${mode}"]`).click());
        await screenshot(page,`${site}-${view}-${mode}`);
      }
    }
  }
  if (picked) {
    const [x, z] = picked.point;
    const [nx, nz] = picked.next;
    const length = Math.hypot(nx - x, nz - z);
    const dx = (nx - x) / length;
    const dz = (nz - z) / length;
    const poses = {
      overhead: {x, z, agl: 64, heading: 0, pitch: -89.9},
      eye: {x: x - dx * 15 + dz * 5.8, z: z - dz * 15 - dx * 5.8, agl: 1.72,
        heading: Math.atan2(dx * 13 - dz * 5, -dz * 13 - dx * 5) * 180 / Math.PI, pitch: -2.7},
    };
    result.picked = picked;
    result.poses = poses;

    for (const [view, pose] of Object.entries(poses)) {
      await page.evaluate(pose => window.fieldworkQA.pose(pose), pose);
      for (const mode of ['base', 'refined']) {
        await diagnostic(page, () => page.locator(`[data-layer="${mode}"]`).click());
        await screenshot(page, `${site}-${view}-${mode}`);
      }
    }
    await page.evaluate(pose => window.fieldworkQA.pose(pose), poses.overhead);
    await diagnostic(page, () => page.locator('#highlight').check());
    await screenshot(page, `${site}-pavement-overlay`);
    await diagnostic(page, () => page.locator('#highlight').uncheck());
  }
  result.buildBytes = (await Promise.all([...assetFiles].map(path =>
    stat(resolve('dist', path.slice(1))).then(file => file.size).catch(() => 0)))).reduce((n, size) => n + size, 0);
  await menuTab(page, 'flight');
  await page.locator('#eye').click();
  await page.waitForFunction(() => {
    const qa = window.fieldworkQA;
    const position = qa.camera();
    return position.y - qa.height(position.x, position.z) < 2.1;
  }, undefined, {timeout: 22000});

  const moved = await page.evaluate(() => {
    const qa = window.fieldworkQA;
    qa.pose({x: 242, z: 0, agl: 71, heading: 90, pitch: -24});
    qa.motionStatsReset();
    const speed = document.querySelector('#speed');
    speed.value = 85;
    speed.dispatchEvent(new Event('input', {bubbles: true}));
    return qa.camera();
  });
  await page.locator('#scene').focus();
  const traverseStart = Date.now();
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.fieldworkQA.camera().x > 300, undefined, {timeout: 24000});
  } finally {
    await page.keyboard.up('w');
  }
  const elapsedMs = Date.now() - traverseStart;
  const end = await page.evaluate(() => window.fieldworkQA.camera());
  const movement = await getStats(page);
  await screenshot(page, `${site}-traversal`);
  await page.waitForFunction(() => window.fieldworkQA.snapshot().completedChunks >= 9, undefined, {timeout: 85000});
  result.traversal = {from: moved, to: end, elapsedMs, during: movement, afterStreaming: await getStats(page)};
  assert.equal(result.errors.length, 0, result.errors.join('\n'));
  result.status = 'verified';
}

async function verifySearch(page) {
  await page.goto(`${app}/?qa=1`, {waitUntil: 'domcontentloaded'});
  await menuTab(page, 'location');
  await page.locator('#query').fill('111 S Michigan Ave, Chicago IL');
  await page.locator('#search button[type=submit]').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#search-status').textContent;
    return new URL(location.href).searchParams.has('at') || !document.querySelector('#results').hidden ||
      (status && status !== 'Searching…');
  }, undefined, {timeout: 17000});
  if (await page.locator('#results').isHidden() && !new URL(page.url()).searchParams.has('at')) {
    throw new Error(await page.locator('#search-status').textContent());
  }
  if (await page.locator('#results').isVisible()) await page.locator('#results button').first().click();
  await page.waitForURL(url => url.searchParams.has('at'), {timeout: 19000});
  const address = await page.locator('#location').textContent();
  assert.match(address, /111 South Michigan Avenue/);

  await menuTab(page, 'location');
  await page.locator('#query').fill('36.15389, -95.95369');
  await page.locator('#search button[type=submit]').click();
  await page.waitForURL(url => url.searchParams.get('at') === '36.153890,-95.953690');
  return {status: 'verified', address, coordinate: await page.locator('#coords').textContent()};
}

let browser;
try {
  browser = await chromium.launch({executablePath: process.env.FIELDWORK_CHROMIUM || undefined, headless: true, args});
  for (const site of Object.keys(locations)) {
    const context = await browser.newContext({viewport, deviceScaleFactor: 1});
    const page = await context.newPage();
    const result = {status: 'pending', errors: []};
    results.locations[site] = result;
    try {
      await verifyLocation(page, site, result);
    } catch (error) {
      result.status = 'incomplete';
      result.reason = error.message;
      result.lastSnapshot = await getStats(page).catch(() => null);
      result.lastCamera = await page.evaluate(()=>window.fieldworkQA?.camera()).catch(()=>null);
    } finally {
      await context.close();
      await save();
      console.log(site, result.status, JSON.stringify(result));
    }
  }
  const page = await browser.newPage({viewport});
  try {
    results.search = await verifySearch(page);
  } catch (error) {
    results.search = {status: 'incomplete', reason: error.message, statusText: await page.locator('#search-status').textContent().catch(() => null)};
  } finally {
    await page.close();
    await save();
    console.log('Search', results.search);
  }
  if (Object.values(results.locations).some(result => result.status !== 'verified') || results.search.status !== 'verified') {
    process.exitCode = 1;
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
