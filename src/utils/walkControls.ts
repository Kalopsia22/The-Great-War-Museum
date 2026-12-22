export interface WalkInputVector {
  /** Forward/backward input in [-1, 1] (+1 forward, -1 backward) */
  forward: number;
  /** Left/right strafe input in [-1, 1] (+1 right, -1 left) */
  strafe: number;
  /** Optional yaw turning input in [-1, 1] (+1 turn left/CCW, -1 turn right/CW) */
  turn?: number;
  /** Sprint multiplier active */
  sprint: boolean;
}

export interface WalkVelocityState {
  vx: number;
  vz: number;
  yawRate: number;
}

export const WALK_BASE_SPEED = 4.4;
export const WALK_SPRINT_SPEED = 6.9;
export const WALK_MAX_YAW_RATE = 1.45; // rad/s
export const WALK_ACCEL_LAMBDA = 11.5;
export const WALK_DECEL_LAMBDA = 9.0;
export const WALK_DEADZONE = 0.08;

/**
 * Normalizes diagonal keyboard or analog joystick input and applies a small deadzone
 * so movement speed stays consistent in all directions.
 */
export function normalizeWalkInput(rawX: number, rawY: number, deadzone = WALK_DEADZONE): {
  x: number;
  y: number;
  magnitude: number;
} {
  const safeX = Number.isFinite(rawX) ? rawX : 0;
  const safeY = Number.isFinite(rawY) ? rawY : 0;
  const mag = Math.hypot(safeX, safeY);
  if (mag <= deadzone) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const clampedMag = Math.min(1, mag);
  const rescaled = (clampedMag - deadzone) / (1 - deadzone);
  const nx = (safeX / mag) * rescaled;
  const ny = (safeY / mag) * rescaled;
  return {
    x: Number(nx.toFixed(4)),
    y: Number(ny.toFixed(4)),
    magnitude: Number(rescaled.toFixed(4)),
  };
}

/**
 * Computes frame-rate independent exponential smoothing toward the desired world-space
 * horizontal velocity vector and optional yaw turning rate.
 */
export function stepWalkVelocity(params: {
  current: WalkVelocityState;
  input: WalkInputVector;
  forwardDirX: number;
  forwardDirZ: number;
  dt: number;
  baseSpeed?: number;
  sprintSpeed?: number;
}): WalkVelocityState {
  const {
    current,
    input,
    forwardDirX,
    forwardDirZ,
    dt,
    baseSpeed = WALK_BASE_SPEED,
    sprintSpeed = WALK_SPRINT_SPEED,
  } = params;

  const safeDt = Math.max(0.001, Math.min(0.12, dt));
  const norm = normalizeWalkInput(input.strafe, input.forward);

  const fLen = Math.hypot(forwardDirX, forwardDirZ);
  const fx = fLen > 0.0001 ? forwardDirX / fLen : 0;
  const fz = fLen > 0.0001 ? forwardDirZ / fLen : -1;
  // Right-hand basis on XZ plane: right = forward x up(0,1,0) = (-fz, fx)
  const rx = -fz;
  const rz = fx;

  const maxSpeed = input.sprint ? sprintSpeed : baseSpeed;
  const targetVx = (fx * norm.y + rx * norm.x) * maxSpeed;
  const targetVz = (fz * norm.y + rz * norm.x) * maxSpeed;
  const targetYawRate =
    input.turn && Math.abs(input.turn) > 0.01 ? Math.max(-1, Math.min(1, input.turn)) * WALK_MAX_YAW_RATE : 0;

  const isMoving = norm.magnitude > 0.001;
  const moveAlpha = 1 - Math.exp(-(isMoving ? WALK_ACCEL_LAMBDA : WALK_DECEL_LAMBDA) * safeDt);
  const yawAlpha = 1 - Math.exp(-(Math.abs(targetYawRate) > 0.001 ? WALK_ACCEL_LAMBDA : WALK_DECEL_LAMBDA) * safeDt);

  let vx = current.vx + (targetVx - current.vx) * moveAlpha;
  let vz = current.vz + (targetVz - current.vz) * moveAlpha;
  let yawRate = current.yawRate + (targetYawRate - current.yawRate) * yawAlpha;

  if (!isMoving && Math.hypot(vx, vz) < 0.02) {
    vx = 0;
    vz = 0;
  }
  if (Math.abs(targetYawRate) < 0.001 && Math.abs(yawRate) < 0.005) {
    yawRate = 0;
  }

  return { vx, vz, yawRate };
}

export function isWalkVelocityActive(v: WalkVelocityState): boolean {
  return Math.hypot(v.vx, v.vz) > 0.02 || Math.abs(v.yawRate) > 0.005;
}

/**
 * Rotates an XZ offset vector around the vertical Y axis by deltaYaw radians.
 */
export function rotateOffsetYaw(
  offsetX: number,
  offsetZ: number,
  deltaYaw: number
): { x: number; z: number } {
  const cosY = Math.cos(deltaYaw);
  const sinY = Math.sin(deltaYaw);
  return {
    x: offsetX * cosY + offsetZ * sinY,
    z: -offsetX * sinY + offsetZ * cosY,
  };
}

/**
 * Computes normalized analog stick output from pointer coordinates relative to pad center.
 */
export function computeJoystickVector(params: {
  clientX: number;
  clientY: number;
  centerX: number;
  centerY: number;
  maxRadius: number;
}): { strafe: number; forward: number; knobX: number; knobY: number } {
  const { clientX, clientY, centerX, centerY, maxRadius } = params;
  const r = Math.max(12, maxRadius);
  const dx = clientX - centerX;
  const dy = clientY - centerY;
  const dist = Math.hypot(dx, dy);
  const clampedDist = Math.min(r, dist);
  const angle = dist > 0.0001 ? Math.atan2(dy, dx) : 0;
  const knobX = dist > 0.0001 ? Math.cos(angle) * clampedDist : 0;
  const knobY = dist > 0.0001 ? Math.sin(angle) * clampedDist : 0;

  return {
    strafe: Number((knobX / r).toFixed(4)),
    forward: Number((-knobY / r).toFixed(4)),
    knobX: Number(knobX.toFixed(2)),
    knobY: Number(knobY.toFixed(2)),
  };
}
