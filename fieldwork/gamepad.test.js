import test from 'node:test';
import assert from 'node:assert/strict';
import {createGamepadInput, DRONE_SPRINT_MULTIPLIER} from './gamepad.js';

function xbox(index = 0) {
  return {
    connected: true,
    mapping: 'standard',
    index,
    id: `Xbox ${index}`,
    axes: [0, 0, 0, 0],
    buttons: Array.from({length: 17}, () => ({pressed: false, value: 0})),
  };
}

function press(pad, index, value = 1) {
  pad.buttons[index] = {pressed: value === 1, value};
}

test('Xbox sticks preserve proportional flight and apply radial dead zones', () => {
  const pad = xbox();
  const input = createGamepadInput(() => [pad]);
  pad.axes = [0.05, -0.08, 0.14, 0.09];
  let state = input.read();
  assert.deepEqual([state.moveX, state.moveZ, state.lookX, state.lookY], [0, 0, 0, 0]);

  pad.axes = [0, -0.58, 0.65, -0.45];
  state = input.read();
  assert.ok(Math.abs(state.moveZ + 0.5) < 1e-10);
  assert.ok(state.lookX > 0 && state.lookY < 0);
  assert.ok(Math.abs(state.lookX / state.lookY - 0.65 / -0.45) < 1e-10);

  pad.axes = [1, -1, 0, 0];
  state = input.read();
  assert.ok(Math.abs(Math.hypot(state.moveX, state.moveZ) - 1) < 1e-10);
});

test('Xbox triggers combine analog altitude and LB sustains drone sprint', () => {
  const pad = xbox();
  const input = createGamepadInput(() => [pad]);
  press(pad, 6, 0.55);
  press(pad, 7, 0.2);
  press(pad, 4);
  assert.ok(input.read().vertical < 0);
  assert.ok(input.read().sprint);
  assert.ok(DRONE_SPRINT_MULTIPLIER > 1);

  press(pad, 6, 0);
  press(pad, 7);
  assert.equal(input.read().vertical, 1);
  press(pad, 4, 0);
  assert.equal(input.read().sprint, false);
  press(pad, 7, 0);
  press(pad, 6);
  assert.equal(input.read().vertical, -1);
});

test('Xbox Menu, A, B, and D-pad report one action per press', () => {
  const pad = xbox();
  const input = createGamepadInput(() => [pad]);
  for (const index of [0, 1, 9, 13, 14]) press(pad, index);
  let state = input.read();
  assert.equal(state.menuPressed, true);
  assert.equal(state.confirmPressed, true);
  assert.equal(state.backPressed, true);
  assert.deepEqual([state.navigateX, state.navigateY], [-1, 1]);

  state = input.read();
  assert.equal(state.menuPressed, false);
  assert.equal(state.confirmPressed, false);
  assert.equal(state.backPressed, false);
  assert.deepEqual([state.navigateX, state.navigateY], [0, 0]);

  press(pad, 9, 0);
  input.read();
  press(pad, 9);
  assert.equal(input.read().menuPressed, true);
});

test('Controller selection survives sparse lists, replacement, disconnect and restricted access', () => {
  const pad = xbox(1);
  const wrongMapping = {...xbox(), mapping: ''};
  let pads = [wrongMapping, pad];
  const input = createGamepadInput(() => pads);
  press(pad, 9);
  assert.equal(input.read().menuPressed, true);

  const second = xbox();
  pads = [second, pad];
  assert.equal(input.read().connected, true);
  assert.equal(input.read().menuPressed, false);

  pad.connected = false;
  press(second, 9);
  assert.equal(input.read().menuPressed, true);
  pads = [null, null];
  const disconnected = input.read();
  assert.deepEqual([disconnected.connected, disconnected.moveX, disconnected.menuPressed], [false, 0, false]);

  pads = [second];
  assert.equal(input.read().menuPressed, true);
  const restricted = createGamepadInput(() => { throw new Error('Permission restricted'); });
  assert.equal(restricted.read().connected, false);
});
