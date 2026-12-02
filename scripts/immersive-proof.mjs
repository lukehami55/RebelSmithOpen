import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {preview} from 'vite';

const viewport = {width: 1280, height: 760};
const args = process.env.FIELDWORK_SOFTWARE === '1'
  ? ['--enable-webgl', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [];
const server = await preview({preview: {host: '127.0.0.1', port: 0, open: false}});
const app = `http://127.0.0.1:${server.httpServer.address().port}`;
const timeout = 20000;
const evidence = process.env.FIELDWORK_EVIDENCE;
if (evidence) await mkdir(evidence, {recursive: true});
const capture = (page, name) => evidence && page.screenshot({path: resolve(evidence, `fixture-${name}.png`)});

function installFixtures() {
  const pad = {
    connected: true,
    index: 0,
    id: 'Standard Xbox test pad',
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({length: 17}, () => ({pressed: false, value: 0})),
  };
  Object.defineProperty(Navigator.prototype, 'getGamepads', {
    configurable: true,
    value() { return [pad]; },
  });

  const pendingAerial = [];
  const requests = new Map();
  let released = false;
  let aerial = 'usable';
  let elevationAvailable=true;

  const emitAerial = (worker, id) => {
    const request = requests.get(id);
    const result = aerial === 'usable' ? {
      roads: [{id: 'fixture-road', records: [[1, 5.5, 5, 0.85, 0.85]]}],
      canopies: [[request.x + 65, request.z - 30, 4.8, 12.9, 0.85]],
      roofFinishes: [{index:0,finish:'blue',confidence:.9}],
      groundFinish:{west:request.x-268,north:request.z-268,columns:68,rows:68,
        cells:new Uint8Array(68*68).fill(2*64+58),counts:[0,4096,0]},
      candidates: 1,
      edited: 2,
      meanConfidence: 0.85,
      meanAdjustment: 0.5,
      maxAdjustment: 0.75,
    } : {
      roads: [], canopies: [], candidates: 1, edited: 0, meanConfidence: null,
      meanAdjustment: null, maxAdjustment: 0,
    };
    worker.onmessage?.({data: aerial === 'unavailable'
      ? {type: 'aerial', id, error: 'Fixture imagery is unavailable'}
      : {type: 'aerial', id, result}});
  };

  const NativeWorker=window.Worker;
  class FixtureWorker {
    constructor(url,options) {
      // Replace provider inputs while keeping production geometry jobs.
      if (String(url).includes('geometry.worker')) return new NativeWorker(url,options);
    }

    postMessage({type, id, bounds}) {
      if (type === 'reset') {
        pendingAerial.length = 0;
        requests.clear();
        return;
      }
      if (type === 'cancel') {
        const index = pendingAerial.findIndex(([, queued]) => queued === id);
        if (index !== -1) pendingAerial.splice(index, 1);
        return;
      }
      if (type !== 'load') return;

      const x = (bounds[0] + bounds[2]) / 2;
      const z = (bounds[1] + bounds[3]) / 2;
      requests.set(id, {x, z, cameraX: window.fieldworkQA?.camera().x});
      const stations = [[x, z - 74], [x, z], [x, z + 78]];
      const rectangle = (west, north, east, south) => ({
        outer: [[west, north], [east, north], [east, south], [west, south]],
        holes: [],
        box: [west, north, east, south],
      });
      const vectors = {
        roads: [{
          id: 'fixture-road',
          name: 'Fixture Road',
          kind: 'tertiary',
          width: 9.5,
          points: stations,
          stations,
          box: [x - 5, z - 74, x + 5, z + 78],
          walk: false,
          paved: true,
        }],
        buildings: [{...rectangle(x - 35, z + 12, x - 18, z + 25), id: 'house',
          height: 8.4, levels: 2, kind: 'house'}],
        water: [rectangle(x - 88, z - 58, x - 13, z - 7)],
        woods: [rectangle(x + 34, z - 78, x + 96, z - 12)],
        land: [], parking: [], courts: [], trees: [], landmarks: [], crossings: [],
        returned: 1,
        errors: [],
        sources: ['Fixture vector data'],
      };
      const terrain = {
        bounds,
        side: 3,
        heights: new Float32Array(9).fill(elevationAvailable?242:0),
        elevation: elevationAvailable?'Fixture terrain':'flat fallback',
        missing: elevationAvailable?0:9,
        errors: [],
      };
      queueMicrotask(() => {
        this.onmessage?.({data: {type: 'base', id, vectors, terrain}});
        if (released) emitAerial(this, id);
        else pendingAerial.push([this, id]);
      });
    }
  }

  window.Worker = FixtureWorker;
  window.fieldworkFixture = {
    pad,
    loadCount: () => requests.size,
    requests: () => [...requests.values()],
    pendingCount: () => pendingAerial.length,
    hold(kind,measured=true) {
      elevationAvailable=measured;
      aerial = kind;
      released = false;
    },
    release() {
      released = true;
      for (const job of pendingAerial.splice(0)) emitAerial(...job);
    },
  };
}

const camera = page => page.evaluate(() => window.fieldworkQA.camera());
const pressPad = (page, index, value) => page.evaluate(([index, value]) => {
  window.fieldworkFixture.pad.buttons[index] = {value, pressed: value === 1};
}, [index, value]);
const waitFrames = (page, count = 3) => page.evaluate(count => new Promise(resolve => {
  const next = () => (--count <= 0 ? resolve() : requestAnimationFrame(next));
  requestAnimationFrame(next);
}), count);

async function assertMenu(page, isOpen) {
  await page.waitForFunction(open => document.querySelector('#menu').open === open, isOpen, {timeout});
}

async function fly(page, {axes = [0, 0, 0, 0], sprint = false, lt = 0, rt = 0, x = 0, heading = 0} = {}) {
  return page.evaluate(async input => {
    const {pad} = window.fieldworkFixture;
    const {camera, pose} = window.fieldworkQA;
    const frame = () => new Promise(requestAnimationFrame);
    const setButton = (index, value) => { pad.buttons[index] = {value, pressed: value === 1}; };
    pose({x: input.x, z: 0, agl: 106, heading: input.heading, pitch: 0});
    let time = await frame();
    pad.axes = input.axes;
    setButton(4, Number(input.sprint));
    setButton(6, input.lt);
    setButton(7, input.rt);
    const before = camera();
    let seconds = 0;
    for (let i = 0; i < 12; i++) {
      const next = await frame();
      seconds += Math.min((next - time) / 1000, 0.06);
      time = next;
    }
    const after = camera();
    pad.axes = [0, 0, 0, 0];
    for (const index of [4, 6, 7]) setButton(index, 0);
    return {before, after, seconds};
  }, {axes, sprint, lt, rt, x, heading});
}

const speed = ({before, after, seconds}) => Math.hypot(after.x - before.x, after.z - before.z) / seconds;
const altitudeDelta = ({before, after}) => after.y - before.y;
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.FIELDWORK_CHROMIUM || undefined,
    headless: true,
    args,
  });
  const page = await browser.newPage({viewport});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /Shader Error|VALIDATE_STATUS|WebGLProgram/.test(message.text())) {
      errors.push(message.text());
    }
  });
  await page.addInitScript(installFixtures);
  await page.route('https://photon.komoot.io/api/**', route => route.fulfill({
    headers: {'access-control-allow-origin': '*'},
    json: {features: [{
      geometry: {coordinates: [-87.6243, 41.8796]},
      properties: {
        street: 'South Michigan Avenue', housenumber: '111',
        city: 'Chicago', state: 'Illinois',
      },
    }]},
  }));

  await page.goto(`${app}/?qa=1&site=plymouth`, {waitUntil: 'domcontentloaded'});
  const gate = page.locator('#world-gate');
  const building = gate.getByText('Building your location…', {exact: true});
  await building.waitFor({state: 'visible', timeout});
  await page.waitForFunction(() => window.fieldworkFixture.pendingCount() > 0, undefined, {timeout});
  assert.ok(await gate.isVisible(), 'Background work must not reveal the flight scene while imagery is pending');
  await capture(page, 'building');
  await page.evaluate(() => window.fieldworkFixture.release());
  await gate.waitFor({state: 'hidden', timeout});
  await assertMenu(page, false);
  const canvas = await page.locator('#scene').boundingBox();
  assert.ok(canvas && Math.abs(canvas.x) < 1 && Math.abs(canvas.y) < 1 &&
    Math.abs(canvas.width - viewport.width) < 1 && Math.abs(canvas.height - viewport.height) < 1,
    'Flight canvas fills the viewport');
  assert.equal(await page.locator('#stats').isVisible(), false, 'Statistics stay out of flight');
  const audit=await page.evaluate(async ()=>{
    const blob=await window.fieldworkQA.captureAudit();
    const bitmap=await createImageBitmap(blob);
    const sample=document.createElement('canvas');
    sample.width=sample.height=16;
    const context=sample.getContext('2d');
    context.drawImage(bitmap,0,0,bitmap.width,bitmap.height-52,0,0,16,16);
    const {data}=context.getImageData(0,0,16,16);
    const colors=new Set();
    for (let i=0;i<data.length;i+=4) colors.add(data[i]*65536+data[i+1]*256+data[i+2]);
    const metadata=await blob.text();
    return {
      variedScene:colors.size>12,
      poseIncluded:metadata.includes('Fieldwork audit\u0000') && metadata.includes('"replay":'),
    };
  });
  assert.ok(audit.variedScene && audit.poseIncluded,'Visual audit saves a rendered frame and its replay link');
  const world = await page.evaluate(() => window.fieldworkQA.snapshot());
  assert.ok(world.inferredCanopies > 0 && world.refinedRoads > 0 && world.inferredRoofFinishes > 0,
    'Aerial records created trees, adjusted roads, and applied estimated roof finishes');
  assert.ok(world.mapped.water > 0 && world.mapped.woods > 0 && world.footprintsRendered > 0,
    'Mapped scenery exercises water, woodland, and building materials');
  assert.ok(world.inferredGrassArea[1]>0,'The browser installs the decoded grass finish');
  assert.ok(world.kits.fittedShoreMetres>0, 'The geometry worker installs shore banks against the measured water plane');
  assert.ok(world.treeDetail.trees.reduce((sum,n)=>sum+n,0)>0, 'The viewer installs visible tree instances from the map and NAIP');
  await waitFrames(page);
  await capture(page, 'flight');

  await page.locator('#flight-menu-button').click();
  await assertMenu(page, true);
  await page.locator('#menu [data-tab="flight"]').click();
  assert.equal(await page.locator('#menu').getByLabel(/render distance/i).count(), 0);
  await capture(page, 'menu');
  await page.keyboard.press('Escape');
  await assertMenu(page, false);

  const beforeFastExit=await camera(page);
  await page.evaluate(()=>{
    document.getElementById('flight-menu-button').click();
    document.getElementById('eye').click();
    document.getElementById('scene').dispatchEvent(new KeyboardEvent('keydown',{key:'w',bubbles:true}));
  });
  await waitFrames(page,8);
  await page.keyboard.up('w');
  const afterFastExit=await camera(page);
  assert.ok(Math.hypot(afterFastExit.x-beforeFastExit.x,afterFastExit.z-beforeFastExit.z)>.35,
    'Keyboard input accepted immediately after closing the menu stays active');

  await pressPad(page, 9, 1);
  await assertMenu(page, true);
  await waitFrames(page);
  assert.ok(await page.locator('#menu').evaluate(menu => menu.open), 'Holding Menu must not retrigger it');
  await pressPad(page, 15, 1);
  await page.waitForFunction(() => document.querySelector('#tab-controls').getAttribute('aria-selected') === 'true',
    undefined, {timeout});
  await pressPad(page, 15, 0);
  await pressPad(page, 9, 0);
  await waitFrames(page);
  await pressPad(page, 9, 1);
  await assertMenu(page, false);
  await pressPad(page, 9, 0);
  await waitFrames(page);
  await pressPad(page, 9, 1);
  await assertMenu(page, true);
  await pressPad(page, 9, 0);
  await pressPad(page, 1, 1);
  await assertMenu(page, false);
  await pressPad(page, 1, 0);

  await page.evaluate(()=>{
    document.getElementById('flight-menu-button').click();
    document.getElementById('flyover').click();
  });
  const cruising = await fly(page, {axes: [0, -0.7, 0, 0]});
  assert.ok(cruising.after.z < cruising.before.z - 0.5, 'The left stick moves the drone forward');
  const sprinting = await fly(page, {axes: [0, -0.7, 0, 0], sprint: true});
  assert.ok(speed(sprinting) > speed(cruising) * 1.6, 'Holding LB increases drone flight speed');
  const looking = await fly(page, {axes: [0, 0, 0.75, -0.55]});
  assert.ok(looking.after.yaw < looking.before.yaw - 0.05 && looking.after.pitch > looking.before.pitch + 0.05,
    'The right stick looks right and up');
  assert.ok(altitudeDelta(await fly(page, {rt: 0.7})) > 0.5, 'RT ascends');
  assert.ok(altitudeDelta(await fly(page, {lt: 0.7})) < -0.5, 'LT descends');

  const loads = await page.evaluate(() => window.fieldworkFixture.loadCount());
  await fly(page, {axes: [0, -1, 0, 0], sprint: true, x: 220, heading: 90});
  const requests = await page.evaluate(() => window.fieldworkFixture.requests());
  assert.ok(requests.some(({x, cameraX}) => x > 512 && cameraX < 256),
    'Flight requests the next row ahead of the drone before the chunk boundary');
  const crossing = await fly(page, {axes: [0, -1, 0, 0], sprint: true, x: 254, heading: 90});
  assert.ok(crossing.after.x > 256, 'The drone flies across a chunk boundary');
  await page.waitForFunction(loads => window.fieldworkFixture.loadCount() > loads, loads, {timeout});
  await page.locator('#scene').focus();
  const beforeKeys = await camera(page);
  await page.keyboard.down('w');
  await waitFrames(page, 8);
  await page.keyboard.up('w');
  const afterKeys = await camera(page);
  assert.ok(Math.hypot(afterKeys.x - beforeKeys.x, afterKeys.z - beforeKeys.z) > 0.5,
    'Keyboard flight remains active with a connected pad');
  const beforeMouse = await camera(page);
  await page.mouse.move(430, 330);
  await page.mouse.down();
  await page.mouse.move(520, 330);
  await page.mouse.up();
  assert.notEqual((await camera(page)).yaw, beforeMouse.yaw, 'Mouse look remains active with a connected pad');

  await page.locator('#flight-menu-button').click();
  await assertMenu(page, true);
  await page.locator('#menu [data-tab="location"]').click();
  await page.evaluate(() => window.fieldworkFixture.hold('unavailable'));
  await page.locator('#query').fill('111 S Michigan Ave, Chicago IL');
  await page.locator('#search button[type=submit]').click();
  await building.waitFor({state: 'visible', timeout});
  await page.waitForFunction(() => window.fieldworkFixture.pendingCount() > 0, undefined, {timeout});
  await page.evaluate(() => window.fieldworkFixture.release());
  const mapOnly = page.locator('#open-map-only');
  await mapOnly.waitFor({state: 'visible', timeout});
  assert.ok(await gate.isVisible(), 'Map-only fallback requires acknowledgement');
  assert.match(await gate.innerText(), /imagery|aerial|NAIP/i);
  await capture(page, 'map-only');
  const blocked = await camera(page);
  await page.keyboard.down('w');
  await waitFrames(page, 6);
  await page.keyboard.up('w');
  const stillBlocked = await camera(page);
  assert.equal(stillBlocked.x, blocked.x);
  assert.equal(stillBlocked.z, blocked.z);
  await mapOnly.focus();
  await pressPad(page, 0, 1);
  await gate.waitFor({state: 'hidden', timeout});
  await pressPad(page, 0, 0);
  assert.match(await page.evaluate(() => window.fieldworkQA.snapshot().location), /111 South Michigan Avenue/);

  await page.locator('#flight-menu-button').click();
  await page.locator('#tab-location').click();
  await page.evaluate(()=>window.fieldworkFixture.hold('usable',false));
  await page.locator('[data-place="tulsa"]').click();
  await page.waitForFunction(()=>window.fieldworkFixture.pendingCount()>0,undefined,{timeout});
  await page.evaluate(()=>window.fieldworkFixture.release());
  const flat=gate.getByRole('button',{name:'Continue on flat ground'});
  await flat.waitFor({timeout});
  assert.match(await gate.innerText(),/measured elevation unavailable/i);
  assert.equal(await gate.getAttribute('data-phase'),'flat-ready');
  await flat.click();
  await gate.waitFor({state:'hidden',timeout});

  await page.setViewportSize({width: 390, height: 780});
  await waitFrames(page);
  const mobile = await page.locator('#scene').boundingBox();
  assert.ok(mobile && Math.abs(mobile.width - 390) < 1 && Math.abs(mobile.height - 780) < 1,
    'Mobile flight canvas remains full screen');
  assert.deepEqual(errors, [], 'There are no browser runtime or shader errors');
  console.log('Immersive launch, map-only acknowledgement, Xbox and mouse input, streaming, and mobile viewport verified with fixtures.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
