import * as THREE from 'three';
import { GameModeId } from './GameModes';
import { InputState } from './Keybinds';
import { VoxelWorld, worldToVoxelIndex } from './VoxelWorld';

export interface PlayerPhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  knockback: THREE.Vector3;
  yaw: number;
  pitch: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  eyeHeight: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  speedMultiplier: number;
  isSpectator: boolean;
  canDoubleJump: boolean;
  doubleJumpUsed: boolean;
}

export interface PhysicsStepEvents {
  jumped: boolean;
  landed: boolean;
  voidFell: boolean;
}

export const PLAYER_HALF_WIDTH = 0.28;
export const PLAYER_HEIGHT_STAND = 1.75;
export const PLAYER_HEIGHT_CROUCH = 1.35;
export const EYE_HEIGHT_STAND = 1.62;
export const EYE_HEIGHT_CROUCH = 1.18;

const GRAVITY = -29.0;
const JUMP_VELOCITY = 9.9;
const WALK_SPEED = 5.8;
const SPRINT_SPEED = 8.6;
const CROUCH_SPEED = 3.2;
const GROUND_ACCEL = 42.0;
const AIR_ACCEL = 16.0;
const VOID_Y = -18.0;

const _wishDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function collidesAABB(
  world: VoxelWorld,
  cx: number,
  by: number,
  cz: number,
  halfW: number,
  height: number
): boolean {
  const minX = worldToVoxelIndex(cx - halfW);
  const maxX = worldToVoxelIndex(cx + halfW);
  const minY = worldToVoxelIndex(by + 0.0001);
  const maxY = worldToVoxelIndex(by + height - 0.0001);
  const minZ = worldToVoxelIndex(cz - halfW);
  const maxZ = worldToVoxelIndex(cz + halfW);

  for (let x = minX; x <= maxX; x++) {
    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (world.hasSolidBlock(x, y, z)) {
          return true;
        }
      }
    }
  }
  return false;
}

function findHighestFloorTop(
  world: VoxelWorld,
  cx: number,
  cz: number,
  halfW: number,
  prevFeetY: number,
  nextFeetY: number
): number | null {
  const minX = worldToVoxelIndex(cx - halfW);
  const maxX = worldToVoxelIndex(cx + halfW);
  const minZ = worldToVoxelIndex(cz - halfW);
  const maxZ = worldToVoxelIndex(cz + halfW);

  const minBlockY = worldToVoxelIndex(nextFeetY - 0.001);
  const maxBlockY = worldToVoxelIndex(prevFeetY + 0.14);
  let highestTop: number | null = null;

  for (let by = maxBlockY; by >= minBlockY; by--) {
    const blockTopY = by + 1;
    if (blockTopY > prevFeetY + 0.14) continue;
    if (blockTopY < nextFeetY - 0.001) continue;

    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (world.hasSolidBlock(x, by, z)) {
          if (highestTop === null || blockTopY > highestTop) {
            highestTop = blockTopY;
          }
        }
      }
    }
    if (highestTop !== null) break;
  }

  return highestTop;
}

function hasGroundSupport(
  world: VoxelWorld,
  cx: number,
  by: number,
  cz: number,
  halfW: number
): boolean {
  const minX = worldToVoxelIndex(cx - halfW);
  const maxX = worldToVoxelIndex(cx + halfW);
  const minZ = worldToVoxelIndex(cz - halfW);
  const maxZ = worldToVoxelIndex(cz + halfW);
  const checkY = worldToVoxelIndex(by - 0.14);

  for (let x = minX; x <= maxX; x++) {
    for (let z = minZ; z <= maxZ; z++) {
      if (world.hasSolidBlock(x, checkY, z)) {
        return true;
      }
    }
  }
  return false;
}

export function getSpawnForMode(mode: GameModeId, bedwarsWaiting = false): THREE.Vector3 {
  if (mode === 'bedwars') {
    return bedwarsWaiting ? new THREE.Vector3(0.5, 29.0, 0.5) : new THREE.Vector3(0.5, 5.0, 28.5);
  }
  if (mode === 'skywars') return new THREE.Vector3(23.5, 5.0, 0.5);
  return new THREE.Vector3(0.5, 3.0, 5.5);
}

export function createPlayerState(): PlayerPhysicsState {
  return {
    position: new THREE.Vector3(0.5, 3.0, 5.5),
    velocity: new THREE.Vector3(),
    knockback: new THREE.Vector3(),
    yaw: 0,
    pitch: -0.08,
    isGrounded: true,
    isSprinting: false,
    isCrouching: false,
    eyeHeight: EYE_HEIGHT_STAND,
    coyoteTimer: 0.11,
    jumpBufferTimer: 0,
    speedMultiplier: 1.0,
    isSpectator: false,
    canDoubleJump: false,
    doubleJumpUsed: false,
  };
}

export function applyDirectionalKnockback(
  state: PlayerPhysicsState,
  dirX: number,
  dirZ: number,
  horizontalForce: number,
  upwardForce: number
): void {
  const len = Math.hypot(dirX, dirZ) || 1;
  state.knockback.x += (dirX / len) * horizontalForce;
  state.knockback.z += (dirZ / len) * horizontalForce;
  state.velocity.y = Math.max(state.velocity.y, upwardForce);
  state.isGrounded = false;
}

export function respawnPlayerForMode(
  state: PlayerPhysicsState,
  mode: GameModeId,
  bedwarsWaiting = false
): void {
  const sp = getSpawnForMode(mode, bedwarsWaiting);
  state.position.copy(sp);
  state.velocity.set(0, 0, 0);
  state.knockback.set(0, 0, 0);
  state.yaw = 0;
  state.pitch = -0.08;
  state.isGrounded = true;
  state.isSpectator = false;
  state.doubleJumpUsed = false;
}

export function stepPlayerPhysics(
  state: PlayerPhysicsState,
  world: VoxelWorld,
  input: InputState,
  rawDt: number
): PhysicsStepEvents {
  const dt = Math.min(rawDt, 0.05);
  const events: PhysicsStepEvents = {
    jumped: false,
    landed: false,
    voidFell: false,
  };

  _forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
  _right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  _wishDir.set(0, 0, 0);

  if (input.isHeld('moveForward')) _wishDir.add(_forward);
  if (input.isHeld('moveBackward')) _wishDir.sub(_forward);
  if (input.isHeld('moveRight')) _wishDir.add(_right);
  if (input.isHeld('moveLeft')) _wishDir.sub(_right);
  if (_wishDir.lengthSq() > 0) _wishDir.normalize();

  // Spectator fly mode for Skywars permadeath
  if (state.isSpectator) {
    const flySpeed = input.isHeld('sprint') ? 16 : 10;
    state.position.addScaledVector(_wishDir, flySpeed * dt);
    if (input.isHeld('jump')) state.position.y += flySpeed * dt;
    if (input.isHeld('crouch')) state.position.y -= flySpeed * dt;
    state.position.y = THREE.MathUtils.clamp(state.position.y, -5, 45);
    const lim = world.worldBorder - 1;
    state.position.x = THREE.MathUtils.clamp(state.position.x, -lim, lim);
    state.position.z = THREE.MathUtils.clamp(state.position.z, -lim, lim);
    return events;
  }

  const wantCrouch = input.isHeld('crouch');
  const wantSprint = input.isHeld('sprint') && !wantCrouch;
  state.isCrouching = wantCrouch;
  state.isSprinting = wantSprint;

  const currentHeight = wantCrouch ? PLAYER_HEIGHT_CROUCH : PLAYER_HEIGHT_STAND;
  const targetEye = wantCrouch ? EYE_HEIGHT_CROUCH : EYE_HEIGHT_STAND;
  state.eyeHeight = THREE.MathUtils.damp(state.eyeHeight, targetEye, 16, dt);

  // Un-sink safety: if feet ever overlap a solid block, snap cleanly onto blockTopY
  if (collidesAABB(world, state.position.x, state.position.y, state.position.z, PLAYER_HALF_WIDTH, currentHeight)) {
    const footBlockY = worldToVoxelIndex(state.position.y + 0.0001);
    const candidateTop = footBlockY + 1;
    if (
      candidateTop - state.position.y <= 1.15 &&
      !collidesAABB(world, state.position.x, candidateTop, state.position.z, PLAYER_HALF_WIDTH, currentHeight)
    ) {
      state.position.y = candidateTop;
      state.velocity.y = Math.max(0, state.velocity.y);
      state.isGrounded = true;
    }
  }

  if (
    state.isGrounded &&
    !hasGroundSupport(world, state.position.x, state.position.y, state.position.z, PLAYER_HALF_WIDTH)
  ) {
    state.isGrounded = false;
  }

  const inWater = world.isWaterBlock(
    worldToVoxelIndex(state.position.x),
    worldToVoxelIndex(state.position.y + 0.35),
    worldToVoxelIndex(state.position.z)
  );

  const baseSpeed = wantCrouch
    ? CROUCH_SPEED
    : wantSprint && _wishDir.lengthSq() > 0
      ? SPRINT_SPEED
      : WALK_SPEED;
  const maxSpeed = baseSpeed * (state.speedMultiplier || 1.0) * (inWater ? 0.72 : 1.0);

  const accel = state.isGrounded ? GROUND_ACCEL : AIR_ACCEL;
  state.velocity.x = THREE.MathUtils.damp(state.velocity.x, _wishDir.x * maxSpeed, accel * 0.35, dt);
  state.velocity.z = THREE.MathUtils.damp(state.velocity.z, _wishDir.z * maxSpeed, accel * 0.35, dt);

  const kbDecay = state.isGrounded ? 10 : 4.5;
  state.knockback.x = THREE.MathUtils.damp(state.knockback.x, 0, kbDecay, dt);
  state.knockback.z = THREE.MathUtils.damp(state.knockback.z, 0, kbDecay, dt);

  if (state.isGrounded || inWater) {
    state.coyoteTimer = 0.11;
    state.doubleJumpUsed = false;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  const justPressedJump = input.wasJustPressed('jump');
  if (justPressedJump || (input.isHeld('jump') && (state.isGrounded || inWater))) {
    state.jumpBufferTimer = 0.11;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  if (inWater && input.isHeld('jump')) {
    state.velocity.y = 5.4;
    state.isGrounded = false;
  } else if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.velocity.y = JUMP_VELOCITY;
    state.isGrounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    events.jumped = true;
  } else if (justPressedJump && !state.isGrounded && state.canDoubleJump && !state.doubleJumpUsed) {
    state.velocity.y = JUMP_VELOCITY * 0.96;
    state.doubleJumpUsed = true;
    state.jumpBufferTimer = 0;
    events.jumped = true;
  }

  state.velocity.y += (inWater ? GRAVITY * 0.25 : GRAVITY) * dt;
  if (inWater && state.velocity.y < -3.2) state.velocity.y = -3.2;
  if (state.velocity.y < -42) state.velocity.y = -42;

  const totalVx = state.velocity.x + state.knockback.x;
  const totalVz = state.velocity.z + state.knockback.z;
  const borderLimit = world.worldBorder - 0.6;

  // X axis
  const nextX = THREE.MathUtils.clamp(state.position.x + totalVx * dt, -borderLimit, borderLimit);
  if (!collidesAABB(world, nextX, state.position.y, state.position.z, PLAYER_HALF_WIDTH, currentHeight)) {
    if (
      !(
        wantCrouch &&
        state.isGrounded &&
        !hasGroundSupport(world, nextX, state.position.y, state.position.z, PLAYER_HALF_WIDTH)
      )
    ) {
      state.position.x = nextX;
    } else {
      state.velocity.x = 0;
    }
  } else {
    state.velocity.x = 0;
    state.knockback.x = 0;
  }

  // Z axis
  const nextZ = THREE.MathUtils.clamp(state.position.z + totalVz * dt, -borderLimit, borderLimit);
  if (!collidesAABB(world, state.position.x, state.position.y, nextZ, PLAYER_HALF_WIDTH, currentHeight)) {
    if (
      !(
        wantCrouch &&
        state.isGrounded &&
        !hasGroundSupport(world, state.position.x, state.position.y, nextZ, PLAYER_HALF_WIDTH)
      )
    ) {
      state.position.z = nextZ;
    } else {
      state.velocity.z = 0;
    }
  } else {
    state.velocity.z = 0;
    state.knockback.z = 0;
  }

  // Y axis: Exact swept blockTopY alignment so feet never sink into grass or placed blocks
  const wasGrounded = state.isGrounded;
  const prevY = state.position.y;
  const nextY = prevY + state.velocity.y * dt;

  if (state.velocity.y <= 0) {
    const floorTop = findHighestFloorTop(
      world,
      state.position.x,
      state.position.z,
      PLAYER_HALF_WIDTH,
      prevY,
      nextY
    );
    if (floorTop !== null) {
      state.position.y = floorTop;
      state.velocity.y = 0;
      if (!wasGrounded) events.landed = true;
      state.isGrounded = true;
    } else if (!collidesAABB(world, state.position.x, nextY, state.position.z, PLAYER_HALF_WIDTH, currentHeight)) {
      state.position.y = nextY;
      state.isGrounded = false;
    } else {
      const snappedTop = Math.floor(nextY) + 1;
      state.position.y = snappedTop;
      state.velocity.y = 0;
      if (!wasGrounded) events.landed = true;
      state.isGrounded = true;
    }
  } else {
    if (!collidesAABB(world, state.position.x, nextY, state.position.z, PLAYER_HALF_WIDTH, currentHeight)) {
      state.position.y = nextY;
      state.isGrounded = false;
    } else {
      state.position.y = Math.floor(nextY + currentHeight) - currentHeight - 0.001;
      state.velocity.y = 0;
    }
  }

  // Stream SMP terrain chunks around player seamlessly
  world.maybeStreamSmp(state.position.x, state.position.z);

  if (world.currentMode === 'extraction_smp' && state.position.y < -15) {
    const groundY = world.getGroundHeightAt(state.position.x, state.position.z);
    if (groundY !== null) {
      state.position.y = groundY;
      state.velocity.set(0, 0, 0);
      state.knockback.set(0, 0, 0);
      state.isGrounded = true;
      state.coyoteTimer = 0.11;
      state.doubleJumpUsed = false;
      events.landed = true;
    }
  }

  if (state.position.y < VOID_Y) {
    events.voidFell = true;
  }

  return events;
}

export function stepMobPhysics(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  world: VoxelWorld,
  rawDt: number,
  halfW = 0.32,
  height = 1.65
): { grounded: boolean; voidFell: boolean } {
  const dt = Math.min(rawDt, 0.05);
  vel.y += GRAVITY * dt;
  if (vel.y < -36) vel.y = -36;

  const nextX = pos.x + vel.x * dt;
  if (!collidesAABB(world, nextX, pos.y, pos.z, halfW, height)) {
    pos.x = nextX;
  } else {
    vel.x = 0;
  }

  const nextZ = pos.z + vel.z * dt;
  if (!collidesAABB(world, pos.x, pos.y, nextZ, halfW, height)) {
    pos.z = nextZ;
  } else {
    vel.z = 0;
  }

  let grounded = false;
  const prevY = pos.y;
  const nextY = prevY + vel.y * dt;
  if (vel.y <= 0) {
    const floorTop = findHighestFloorTop(world, pos.x, pos.z, halfW, prevY, nextY);
    if (floorTop !== null) {
      pos.y = floorTop;
      vel.y = 0;
      grounded = true;
    } else if (!collidesAABB(world, pos.x, nextY, pos.z, halfW, height)) {
      pos.y = nextY;
    } else {
      pos.y = Math.floor(nextY) + 1;
      vel.y = 0;
      grounded = true;
    }
  } else {
    if (!collidesAABB(world, pos.x, nextY, pos.z, halfW, height)) {
      pos.y = nextY;
    } else {
      vel.y = 0;
    }
  }

  return { grounded, voidFell: pos.y < VOID_Y };
}
