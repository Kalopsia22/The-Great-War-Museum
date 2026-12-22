import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJoystickVector,
  isWalkVelocityActive,
  normalizeWalkInput,
  rotateOffsetYaw,
  stepWalkVelocity,
} from './walkControls';

test('normalizeWalkInput zeroes small deadzone noise and normalizes diagonals', () => {
  const dead = normalizeWalkInput(0.03, -0.02);
  assert.equal(dead.magnitude, 0);
  assert.equal(dead.x, 0);
  assert.equal(dead.y, 0);

  const diag = normalizeWalkInput(1, 1);
  assert.equal(diag.magnitude, 1);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 0.001);
});

test('stepWalkVelocity accelerates smoothly forward and decelerates toward zero', () => {
  const v1 = stepWalkVelocity({
    current: { vx: 0, vz: 0, yawRate: 0 },
    input: { forward: 1, strafe: 0, sprint: false },
    forwardDirX: 0,
    forwardDirZ: -1,
    dt: 0.05,
  });
  assert.ok(v1.vz < 0, 'moving forward along -Z should produce negative vz');
  assert.ok(Math.abs(v1.vx) < 0.001);
  assert.equal(isWalkVelocityActive(v1), true);

  const vSprint = stepWalkVelocity({
    current: { vx: 0, vz: 0, yawRate: 0 },
    input: { forward: 1, strafe: 0, sprint: true },
    forwardDirX: 0,
    forwardDirZ: -1,
    dt: 0.05,
  });
  assert.ok(Math.abs(vSprint.vz) > Math.abs(v1.vz), 'sprint accelerates faster to higher speed');

  let coast = v1;
  for (let i = 0; i < 40; i++) {
    coast = stepWalkVelocity({
      current: coast,
      input: { forward: 0, strafe: 0, sprint: false },
      forwardDirX: 0,
      forwardDirZ: -1,
      dt: 0.05,
    });
  }
  assert.equal(coast.vz, 0);
  assert.equal(isWalkVelocityActive(coast), false);
});

test('rotateOffsetYaw rotates camera offset accurately around Y axis', () => {
  const rotated = rotateOffsetYaw(0, 10, Math.PI / 2);
  assert.ok(Math.abs(rotated.x - 10) < 0.001);
  assert.ok(Math.abs(rotated.z) < 0.001);
});

test('computeJoystickVector clamps handle radius and maps upward drag to positive forward', () => {
  const up = computeJoystickVector({
    clientX: 100,
    clientY: 0,
    centerX: 100,
    centerY: 100,
    maxRadius: 40,
  });
  assert.equal(up.knobY, -40);
  assert.equal(up.forward, 1);
  assert.equal(up.strafe, 0);
});
