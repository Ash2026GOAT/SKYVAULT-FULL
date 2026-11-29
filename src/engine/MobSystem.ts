import * as THREE from 'three';
import type { GameModeId, LobbyRiskRule } from './GameModes';
import { stepMobPhysics } from './Physics';
import type { PlayerPhysicsState } from './Physics';
import type { VoxelWorld } from './VoxelWorld';

export type OriginalMobKind =
  | 'meadow_woolly'
  | 'highland_horn'
  | 'cluckling'
  | 'dusk_stalker'
  | 'brimstone_golem';

export interface OriginalMob {
  id: number;
  kind: OriginalMobKind;
  name: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  alive: boolean;
  yaw: number;
  halfWidth: number;
  height: number;
  attackCooldown: number;
  attackAnimationTimer: number;
  hitFlashTimer: number;
  fleeTimer: number;
  fleeX: number;
  fleeZ: number;
  wanderTimer: number;
  wanderX: number;
  wanderZ: number;
  hopTimer: number;
  animationPhase: number;
}

interface MobPart {
  id: string;
  color: number;
  size: [number, number, number];
  offset: [number, number, number];
  pivot?: [number, number, number];
  texture?: 'woolly' | 'highland' | 'cluckling' | 'stalker' | 'golem';
  emissive?: number;
  emissiveIntensity?: number;
}

interface MobDefinition {
  name: string;
  hp: number;
  speed: number;
  halfWidth: number;
  height: number;
  hostile: boolean;
  damage: number;
  parts: MobPart[];
}

interface PartPool {
  kind: OriginalMobKind;
  part: MobPart;
  mesh: THREE.InstancedMesh;
}

export type MobAttackHandler = (
  damage: number,
  directionX: number,
  directionZ: number,
  player: PlayerPhysicsState
) => void;

const MAX_ACTIVE_MOBS = 18;
const MAX_MOB_DISTANCE = 72;
const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1);
const SHARED_FACE_PLANE = new THREE.PlaneGeometry(1, 1);
const SHARED_MATERIALS = new Map<string, THREE.MeshLambertMaterial>();
const SHARED_FACE_TEXTURES = new Map<string, THREE.CanvasTexture>();
const UP = new THREE.Vector3(0, 1, 0);
const UNIT_X = new THREE.Vector3(1, 0, 0);
const PART_POSITION = new THREE.Vector3();
const PART_OFFSET = new THREE.Vector3();
const PART_PIVOT = new THREE.Vector3();
const PART_CENTER = new THREE.Vector3();
const PART_SCALE = new THREE.Vector3();
const PART_ROTATION = new THREE.Quaternion();
const PART_LOCAL_ROTATION = new THREE.Quaternion();
const PART_ORIENTATION = new THREE.Quaternion();
const FACE_ROTATION = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
const PART_MATRIX = new THREE.Matrix4();
const WHITE_INSTANCE_COLOR = new THREE.Color(0xffffff);
const HIT_INSTANCE_COLOR = new THREE.Color(0xff3030);

const MOB_DEFINITIONS: Record<OriginalMobKind, MobDefinition> = {
  meadow_woolly: {
    name: 'Meadow Woolly',
    hp: 24,
    speed: 0.72,
    halfWidth: 0.68,
    height: 1.45,
    hostile: false,
    damage: 0,
    parts: [
      { id: 'body', color: 0xf3ead6, size: [0.92, 0.72, 1.08], offset: [0, 0.82, 0] },
      { id: 'wool_front', color: 0xfff8e9, size: [0.52, 0.54, 0.38], offset: [0, 1.04, -0.5] },
      { id: 'wool_left', color: 0xfff8e9, size: [0.3, 0.5, 0.56], offset: [-0.52, 0.88, 0] },
      { id: 'wool_right', color: 0xfff8e9, size: [0.3, 0.5, 0.56], offset: [0.52, 0.88, 0] },
      { id: 'wool_back', color: 0xf3ead6, size: [0.54, 0.5, 0.3], offset: [0, 0.9, 0.58] },
      { id: 'head', color: 0x443c36, size: [0.4, 0.48, 0.4], offset: [0, 1.08, -0.76] },
      { id: 'face', color: 0xffffff, size: [0.28, 0.34, 0.01], offset: [0, 1.08, -0.97], texture: 'woolly' },
      { id: 'eye_left', color: 0xffffff, size: [0.07, 0.07, 0.04], offset: [-0.12, 1.18, -0.97] },
      { id: 'eye_right', color: 0xffffff, size: [0.07, 0.07, 0.04], offset: [0.12, 1.18, -0.97] },
      { id: 'leg_front_left', color: 0x704b31, size: [0.16, 0.42, 0.16], offset: [-0.28, 0.22, -0.34], pivot: [-0.28, 0.43, -0.34] },
      { id: 'leg_front_right', color: 0x704b31, size: [0.16, 0.42, 0.16], offset: [0.28, 0.22, -0.34], pivot: [0.28, 0.43, -0.34] },
      { id: 'leg_back_left', color: 0x704b31, size: [0.16, 0.42, 0.16], offset: [-0.28, 0.22, 0.34], pivot: [-0.28, 0.43, 0.34] },
      { id: 'leg_back_right', color: 0x704b31, size: [0.16, 0.42, 0.16], offset: [0.28, 0.22, 0.34], pivot: [0.28, 0.43, 0.34] },
    ],
  },
  highland_horn: {
    name: 'Highland Horn',
    hp: 34,
    speed: 0.52,
    halfWidth: 0.62,
    height: 2.0,
    hostile: false,
    damage: 0,
    parts: [
      { id: 'body', color: 0x79502f, size: [1.08, 0.78, 1.35], offset: [0, 0.88, 0] },
      { id: 'shoulders', color: 0x9a6a3e, size: [0.96, 0.42, 0.62], offset: [0, 1.18, -0.35] },
      { id: 'head', color: 0xc49a63, size: [0.62, 0.62, 0.62], offset: [0, 1.38, -0.7] },
      { id: 'face', color: 0xffffff, size: [0.44, 0.44, 0.01], offset: [0, 1.38, -1.02], texture: 'highland' },
      { id: 'muzzle', color: 0x5c3827, size: [0.46, 0.3, 0.28], offset: [0, 1.18, -1.08] },
      { id: 'horn_left_base', color: 0xe7d2a4, size: [0.14, 0.22, 0.14], offset: [-0.38, 1.66, -0.68] },
      { id: 'horn_left_curve', color: 0xe7d2a4, size: [0.3, 0.12, 0.14], offset: [-0.5, 1.8, -0.68] },
      { id: 'horn_left_tip', color: 0xe7d2a4, size: [0.14, 0.18, 0.14], offset: [-0.62, 1.9, -0.68] },
      { id: 'horn_right_base', color: 0xe7d2a4, size: [0.14, 0.22, 0.14], offset: [0.38, 1.66, -0.68] },
      { id: 'horn_right_curve', color: 0xe7d2a4, size: [0.3, 0.12, 0.14], offset: [0.5, 1.8, -0.68] },
      { id: 'horn_right_tip', color: 0xe7d2a4, size: [0.14, 0.18, 0.14], offset: [0.62, 1.9, -0.68] },
      { id: 'leg_front_left', color: 0x493326, size: [0.2, 0.52, 0.2], offset: [-0.34, 0.26, -0.42], pivot: [-0.34, 0.52, -0.42] },
      { id: 'leg_front_right', color: 0x493326, size: [0.2, 0.52, 0.2], offset: [0.34, 0.26, -0.42], pivot: [0.34, 0.52, -0.42] },
      { id: 'leg_back_left', color: 0x493326, size: [0.2, 0.52, 0.2], offset: [-0.34, 0.26, 0.42], pivot: [-0.34, 0.52, 0.42] },
      { id: 'leg_back_right', color: 0x493326, size: [0.2, 0.52, 0.2], offset: [0.34, 0.26, 0.42], pivot: [0.34, 0.52, 0.42] },
    ],
  },
  cluckling: {
    name: 'Cluckling',
    hp: 12,
    speed: 1.0,
    halfWidth: 0.42,
    height: 1.3,
    hostile: false,
    damage: 0,
    parts: [
      { id: 'body', color: 0xf7f5eb, size: [0.62, 0.54, 0.78], offset: [0, 0.54, 0] },
      { id: 'head', color: 0xfffcf4, size: [0.42, 0.42, 0.42], offset: [0, 0.86, -0.38] },
      { id: 'face', color: 0xffffff, size: [0.28, 0.28, 0.01], offset: [0, 0.86, -0.6], texture: 'cluckling' },
      { id: 'beak', color: 0xf59e0b, size: [0.24, 0.16, 0.28], offset: [0, 0.79, -0.66] },
      { id: 'crest', color: 0xef6c35, size: [0.16, 0.24, 0.16], offset: [0, 1.16, -0.36] },
      { id: 'wing_left', color: 0xe8e3d6, size: [0.18, 0.34, 0.42], offset: [-0.35, 0.56, 0] },
      { id: 'wing_right', color: 0xe8e3d6, size: [0.18, 0.34, 0.42], offset: [0.35, 0.56, 0] },
      { id: 'leg_left', color: 0xe87932, size: [0.1, 0.24, 0.1], offset: [-0.14, 0.12, 0], pivot: [-0.14, 0.24, 0] },
      { id: 'leg_right', color: 0xe87932, size: [0.1, 0.24, 0.1], offset: [0.14, 0.12, 0], pivot: [0.14, 0.24, 0] },
    ],
  },
  dusk_stalker: {
    name: 'Dusk Stalker',
    hp: 76,
    speed: 2.65,
    halfWidth: 0.56,
    height: 1.9,
    hostile: true,
    damage: 12,
    parts: [
      { id: 'body', color: 0x155e63, size: [0.64, 0.9, 0.48], offset: [0, 0.94, 0] },
      { id: 'tunic', color: 0x172b45, size: [0.68, 0.58, 0.52], offset: [0, 0.96, -0.01] },
      { id: 'head', color: 0x718c55, size: [0.58, 0.56, 0.58], offset: [0, 1.55, -0.04] },
      { id: 'face', color: 0xffffff, size: [0.46, 0.44, 0.01], offset: [0, 1.55, -0.34], texture: 'stalker' },
      { id: 'eye_left', color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.85, size: [0.12, 0.1, 0.05], offset: [-0.15, 1.6, -0.34] },
      { id: 'eye_right', color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.85, size: [0.12, 0.1, 0.05], offset: [0.15, 1.6, -0.34] },
      { id: 'arm_left', color: 0x31204f, size: [0.2, 0.72, 0.22], offset: [-0.46, 0.92, 0], pivot: [-0.46, 1.28, 0] },
      { id: 'arm_right', color: 0x31204f, size: [0.2, 0.72, 0.22], offset: [0.46, 0.92, 0], pivot: [0.46, 1.28, 0] },
      { id: 'leg_left', color: 0x123d4a, size: [0.22, 0.48, 0.24], offset: [-0.18, 0.25, 0], pivot: [-0.18, 0.49, 0] },
      { id: 'leg_right', color: 0x123d4a, size: [0.22, 0.48, 0.24], offset: [0.18, 0.25, 0], pivot: [0.18, 0.49, 0] },
    ],
  },
  brimstone_golem: {
    name: 'Brimstone Golem',
    hp: 210,
    speed: 1.25,
    halfWidth: 0.92,
    height: 2.2,
    hostile: true,
    damage: 22,
    parts: [
      { id: 'body', color: 0x211c23, size: [1.12, 1.22, 0.86], offset: [0, 1.12, 0] },
      { id: 'armor', color: 0x8f2831, size: [1.24, 0.58, 0.92], offset: [0, 1.28, -0.02] },
      { id: 'head', color: 0x3a252a, size: [0.78, 0.64, 0.72], offset: [0, 1.86, -0.02] },
      { id: 'face', color: 0xffffff, size: [0.54, 0.42, 0.01], offset: [0, 1.86, -0.39], texture: 'golem' },
      { id: 'eye_left', color: 0xffb36b, emissive: 0xf97316, emissiveIntensity: 0.7, size: [0.14, 0.12, 0.05], offset: [-0.2, 1.91, -0.4] },
      { id: 'eye_right', color: 0xffb36b, emissive: 0xf97316, emissiveIntensity: 0.7, size: [0.14, 0.12, 0.05], offset: [0.2, 1.91, -0.4] },
      { id: 'magma_core', color: 0xf97316, emissive: 0xdc2626, emissiveIntensity: 0.8, size: [0.42, 0.36, 0.06], offset: [0, 1.14, -0.47] },
      { id: 'arm_left', color: 0x29232a, size: [0.34, 0.88, 0.42], offset: [-0.74, 0.92, 0], pivot: [-0.74, 1.36, 0] },
      { id: 'arm_right', color: 0x29232a, size: [0.34, 0.88, 0.42], offset: [0.74, 0.92, 0], pivot: [0.74, 1.36, 0] },
      { id: 'leg_left', color: 0x211c23, size: [0.38, 0.62, 0.38], offset: [-0.3, 0.31, 0], pivot: [-0.3, 0.62, 0] },
      { id: 'leg_right', color: 0x211c23, size: [0.38, 0.62, 0.38], offset: [0.3, 0.31, 0], pivot: [0.3, 0.62, 0] },
    ],
  },
};

const MOB_KINDS = Object.keys(MOB_DEFINITIONS) as OriginalMobKind[];

function getFaceTexture(kind: NonNullable<MobPart['texture']>): THREE.CanvasTexture {
  let texture = SHARED_FACE_TEXTURES.get(kind);
  if (texture) return texture;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(`Unable to create the ${kind} mob face texture`);

  const palettes: Record<NonNullable<MobPart['texture']>, { skin: string; hair: string; eye: string; mouth: string }> = {
    woolly: { skin: '#51443b', hair: '#51443b', eye: '#f5f0e5', mouth: '#211d1a' },
    highland: { skin: '#bd9564', hair: '#51372b', eye: '#251a14', mouth: '#593727' },
    cluckling: { skin: '#fffaf0', hair: '#ef6c35', eye: '#30251c', mouth: '#d97706' },
    stalker: { skin: '#849a58', hair: '#526540', eye: '#43e7f2', mouth: '#302c36' },
    golem: { skin: '#4b3438', hair: '#261f27', eye: '#ff9a4a', mouth: '#a8322e' },
  };
  const palette = palettes[kind];
  ctx.fillStyle = palette.skin;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = palette.hair;
  ctx.fillRect(1, 0, 14, 3);
  ctx.fillRect(0, 2, 2, 8);
  ctx.fillRect(14, 2, 2, 8);
  ctx.fillStyle = palette.eye;
  ctx.fillRect(3, 6, 3, 3);
  ctx.fillRect(10, 6, 3, 3);
  ctx.fillStyle = kind === 'stalker' || kind === 'golem' ? '#f8ffff' : '#171717';
  ctx.fillRect(4, 7, 1, 2);
  ctx.fillRect(11, 7, 1, 2);
  ctx.fillStyle = palette.mouth;
  ctx.fillRect(6, 11, 4, 2);
  if (kind === 'stalker') {
    ctx.fillRect(5, 11, 1, 1);
    ctx.fillRect(10, 11, 1, 1);
    ctx.fillRect(7, 10, 1, 1);
    ctx.fillRect(9, 10, 1, 1);
  }

  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  SHARED_FACE_TEXTURES.set(kind, texture);
  return texture;
}

function getSharedMaterial(part: MobPart): THREE.MeshLambertMaterial {
  const textureKey = part.texture ?? '';
  const key = `${part.color}:${part.emissive ?? 0}:${part.emissiveIntensity ?? 0}:${textureKey}`;
  let material = SHARED_MATERIALS.get(key);
  if (!material) {
    material = new THREE.MeshLambertMaterial({
      color: part.texture ? 0xffffff : part.color,
      map: part.texture ? getFaceTexture(part.texture) : null,
      emissive: part.emissive ?? 0,
      emissiveIntensity: part.emissiveIntensity ?? 0,
    });
    SHARED_MATERIALS.set(key, material);
  }
  return material;
}

function getPartAnimationAngle(mob: OriginalMob, part: MobPart): number {
  const isLeft = part.id.endsWith('left');
  const sidePhase = isLeft ? 0 : Math.PI;
  const attack = Math.sin(((0.38 - mob.attackAnimationTimer) / 0.38) * Math.PI);

  if (part.id.startsWith('leg_')) {
    const gaitPhase = mob.animationPhase + sidePhase + (part.id.includes('back') ? Math.PI : 0);
    return Math.sin(gaitPhase) * (mob.kind === 'cluckling' ? 0.22 : 0.48);
  }
  if (part.id.startsWith('arm_')) {
    if (mob.kind === 'dusk_stalker') {
      return -Math.PI * 0.45 - attack * 0.55;
    }
    if (mob.kind === 'brimstone_golem') {
      return Math.sin(mob.animationPhase * 0.65 + sidePhase) * 0.3 + attack * 0.62;
    }
  }
  if (part.id.startsWith('wing_') && mob.kind === 'cluckling') {
    return Math.sin(mob.animationPhase * 4.2 + sidePhase) * 0.62;
  }
  return 0;
}

export class MobSystem {
  public readonly mobs: OriginalMob[] = [];
  public readonly group = new THREE.Group();
  private readonly partPools: PartPool[] = [];
  private nextId = 1;
  private spawnTimer = 1.0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: VoxelWorld,
    private readonly onPlayerAttack: MobAttackHandler
  ) {
    for (const kind of MOB_KINDS) {
      for (const part of MOB_DEFINITIONS[kind].parts) {
        const mesh = new THREE.InstancedMesh(
          part.texture ? SHARED_FACE_PLANE : SHARED_BOX,
          getSharedMaterial(part),
          MAX_ACTIVE_MOBS
        );
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        this.group.add(mesh);
        this.partPools.push({ kind, part, mesh });
      }
    }
    this.scene.add(this.group);
  }

  public get activeCount(): number {
    return this.mobs.length;
  }

  public reset(): void {
    this.mobs.length = 0;
    this.spawnTimer = 1.0;
    this.updateMeshes();
  }

  public findMeleeTarget(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number,
    minDot: number
  ): OriginalMob | null {
    let best: OriginalMob | null = null;
    let bestDistanceSq = Number.POSITIVE_INFINITY;
    for (const mob of this.mobs) {
      if (!mob.alive) continue;
      const dx = mob.pos.x - origin.x;
      const dy = mob.pos.y + mob.height * 0.5 - origin.y;
      const dz = mob.pos.z - origin.z;
      const distanceSq = dx * dx + dy * dy + dz * dz;
      const reach = maxDistance + mob.halfWidth;
      if (distanceSq > reach * reach) continue;
      const distance = Math.sqrt(distanceSq);
      if (distance === 0 || (dx * direction.x + dy * direction.y + dz * direction.z) / distance < minDot) {
        continue;
      }
      best = mob;
      bestDistanceSq = distanceSq;
    }
    return best;
  }

  public findProjectileTarget(position: THREE.Vector3, radius = 0.9): OriginalMob | null {
    const radiusSq = radius * radius;
    for (const mob of this.mobs) {
      if (!mob.alive) continue;
      const dx = position.x - mob.pos.x;
      const dy = position.y - mob.pos.y;
      const dz = position.z - mob.pos.z;
      const closestX = Math.max(-mob.halfWidth, Math.min(mob.halfWidth, dx));
      const closestY = Math.max(0, Math.min(mob.height, dy));
      const closestZ = Math.max(-mob.halfWidth, Math.min(mob.halfWidth, dz));
      const hitX = dx - closestX;
      const hitY = dy - closestY;
      const hitZ = dz - closestZ;
      if (hitX * hitX + hitY * hitY + hitZ * hitZ <= radiusSq) return mob;
    }
    return null;
  }

  public damage(
    mob: OriginalMob,
    amount: number,
    attacker: THREE.Vector3,
    knockback: number,
    upwardForce: number
  ): boolean {
    if (!mob.alive) return false;
    mob.hp = Math.max(0, mob.hp - amount);
    mob.hitFlashTimer = 0.16;
    const dx = mob.pos.x - attacker.x;
    const dz = mob.pos.z - attacker.z;
    const length = Math.hypot(dx, dz) || 1;
    mob.vel.x = (dx / length) * knockback;
    mob.vel.z = (dz / length) * knockback;
    mob.vel.y = Math.max(mob.vel.y, upwardForce);
    if (!MOB_DEFINITIONS[mob.kind].hostile) {
      mob.fleeTimer = 2.8;
      mob.fleeX = dx / length;
      mob.fleeZ = dz / length;
    }
    if (mob.hp > 0) return false;
    mob.alive = false;
    return true;
  }

  public update(
    rawDt: number,
    player: PlayerPhysicsState,
    mode: GameModeId,
    risk: LobbyRiskRule,
    reservedMobSlots: number,
    playerCanBeAttacked: boolean
  ): void {
    const dt = Math.min(rawDt, 0.05);
    if (mode !== 'extraction_smp') {
      if (this.mobs.length > 0) this.reset();
      return;
    }

    this.spawnTimer -= dt;
    if (playerCanBeAttacked && this.spawnTimer <= 0) {
      this.spawnTimer = 2.0;
      this.trySpawn(player, risk, reservedMobSlots);
    }

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const mob = this.mobs[i];
      const definition = MOB_DEFINITIONS[mob.kind];
      const dx = player.position.x - mob.pos.x;
      const dz = player.position.z - mob.pos.z;
      const distanceSq = dx * dx + dz * dz;
      if (
        !mob.alive ||
        distanceSq > MAX_MOB_DISTANCE * MAX_MOB_DISTANCE ||
        mob.pos.y < -18
      ) {
        this.mobs.splice(i, 1);
        continue;
      }

      mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
      mob.attackAnimationTimer = Math.max(0, mob.attackAnimationTimer - dt);
      mob.hitFlashTimer = Math.max(0, mob.hitFlashTimer - dt);
      mob.fleeTimer = Math.max(0, mob.fleeTimer - dt);
      mob.wanderTimer -= dt;
      mob.hopTimer -= dt;

      let moveX = 0;
      let moveZ = 0;
      const distance = Math.sqrt(distanceSq) || 1;
      const canChase =
        definition.hostile &&
        risk !== 'peaceful' &&
        playerCanBeAttacked &&
        !this.world.isInSafeSpawnZone(player.position) &&
        distance <= 14 &&
        Math.abs(player.position.y - mob.pos.y) <= 5;

      if (canChase) {
        moveX = dx / distance;
        moveZ = dz / distance;
        mob.yaw = Math.atan2(-moveX, -moveZ);
        if (
          distance <= 1.75 &&
          Math.abs(player.position.y - mob.pos.y) <= 1.8 &&
          mob.attackCooldown <= 0
        ) {
          mob.attackCooldown = mob.kind === 'brimstone_golem' ? 1.55 : 1.15;
          mob.attackAnimationTimer = 0.38;
          this.onPlayerAttack(definition.damage, moveX, moveZ, player);
        }
      } else if (mob.fleeTimer > 0) {
        moveX = mob.fleeX;
        moveZ = mob.fleeZ;
      } else {
        if (mob.wanderTimer <= 0) {
          mob.wanderTimer = 1.2 + Math.random() * 2.2;
          const angle = Math.random() * Math.PI * 2;
          const wanderStrength = Math.random() > 0.28 ? 1 : 0;
          mob.wanderX = Math.cos(angle) * wanderStrength;
          mob.wanderZ = Math.sin(angle) * wanderStrength;
        }
        moveX = mob.wanderX;
        moveZ = mob.wanderZ;
      }

      const speed = definition.speed * (mob.fleeTimer > 0 ? 1.8 : 1);
      mob.vel.x = THREE.MathUtils.damp(mob.vel.x, moveX * speed, 5, dt);
      mob.vel.z = THREE.MathUtils.damp(mob.vel.z, moveZ * speed, 5, dt);
      if (!canChase && Math.hypot(mob.vel.x, mob.vel.z) > 0.08) {
        mob.yaw = Math.atan2(-mob.vel.x, -mob.vel.z);
      }
      if (mob.kind === 'cluckling' && mob.hopTimer <= 0 && mob.vel.y === 0) {
        mob.hopTimer = 0.7 + Math.random() * 0.7;
        mob.vel.y = 3.2;
      }

      stepMobPhysics(mob.pos, mob.vel, this.world, dt, mob.halfWidth, mob.height);
      mob.animationPhase += dt * (Math.hypot(mob.vel.x, mob.vel.z) + 0.3) * 4;
    }

    this.updateMeshes();
  }

  public dispose(): void {
    this.scene.remove(this.group);
    this.mobs.length = 0;
  }

  private trySpawn(
    player: PlayerPhysicsState,
    risk: LobbyRiskRule,
    reservedMobSlots: number
  ): void {
    const capacity = Math.max(0, MAX_ACTIVE_MOBS - reservedMobSlots);
    if (this.mobs.length >= capacity) return;

    const passiveCount = this.mobs.reduce(
      (count, mob) => count + (MOB_DEFINITIONS[mob.kind].hostile ? 0 : 1),
      0
    );
    const hostileCount = this.mobs.length - passiveCount;
    const inCave = this.world.isUnderground(player.position);
    const daytime = !inCave;
    const hostileZone =
      risk !== 'peaceful' && !this.world.isInSafeSpawnZone(player.position);

    if (daytime && passiveCount < 6 && this.spawnSurfaceMob(player)) return;
    if (hostileZone && hostileCount < 6 && this.spawnHostile(player, inCave)) return;
    if (daytime && passiveCount < 10) this.spawnSurfaceMob(player);
  }

  private spawnSurfaceMob(player: PlayerPhysicsState): boolean {
    const kinds: OriginalMobKind[] = ['meadow_woolly', 'highland_horn', 'cluckling'];
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 8 + Math.random() * 10;
      const x = player.position.x + Math.cos(angle) * distance;
      const z = player.position.z + Math.sin(angle) * distance;
      if (!this.world.isGrassSurfaceAt(x, z)) continue;
      const y = this.world.getGroundHeightAt(x, z);
      if (y === null || Math.abs(y - player.position.y) > 6) continue;
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.addMob(kind, x, y, z);
      return true;
    }
    return false;
  }

  private spawnHostile(player: PlayerPhysicsState, inCave: boolean): boolean {
    let x = 0;
    let y: number | null = null;
    let z = 0;
    if (inCave) {
      const caveSpot = this.findNearbyCaveSpawn(player);
      if (!caveSpot) return false;
      x = caveSpot.x;
      y = caveSpot.y;
      z = caveSpot.z;
    } else {
      for (let attempt = 0; attempt < 8; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 8 + Math.random() * 10;
        x = player.position.x + Math.cos(angle) * distance;
        z = player.position.z + Math.sin(angle) * distance;
        if (this.world.isInSafeSpawnZone(new THREE.Vector3(x, player.position.y, z))) continue;
        y = this.world.getGroundHeightAt(x, z);
        if (y !== null && Math.abs(y - player.position.y) <= 6) break;
        y = null;
      }
      if (y === null) return false;
    }

    const kind: OriginalMobKind =
      Math.random() < 0.22 ? 'brimstone_golem' : 'dusk_stalker';
    this.addMob(kind, x, y, z);
    return true;
  }

  private findNearbyCaveSpawn(player: PlayerPhysicsState): THREE.Vector3 | null {
    const cx = Math.round(player.position.x);
    const cz = Math.round(player.position.z);
    for (let attempt = 0; attempt < 32; attempt++) {
      const x = cx + Math.floor(Math.random() * 17) - 8;
      const z = cz + Math.floor(Math.random() * 17) - 8;
      const surface = this.world.getSmpSurfaceHeightAt(x + 0.5, z + 0.5);
      const startY = Math.min(Math.floor(player.position.y), surface - 2);
      for (let y = startY; y >= Math.max(-11, startY - 5); y--) {
        if (
          !this.world.hasBlock(x, y, z) &&
          !this.world.hasBlock(x, y + 1, z) &&
          this.world.hasSolidBlock(x, y - 1, z)
        ) {
          return new THREE.Vector3(x + 0.5, y, z + 0.5);
        }
      }
    }
    return null;
  }

  private addMob(kind: OriginalMobKind, x: number, y: number, z: number): void {
    const definition = MOB_DEFINITIONS[kind];
    this.mobs.push({
      id: this.nextId++,
      kind,
      name: definition.name,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      hp: definition.hp,
      maxHp: definition.hp,
      alive: true,
      yaw: Math.random() * Math.PI * 2,
      halfWidth: definition.halfWidth,
      height: definition.height,
      attackCooldown: 0,
      attackAnimationTimer: 0,
      hitFlashTimer: 0,
      fleeTimer: 0,
      fleeX: 0,
      fleeZ: 0,
      wanderTimer: 0,
      wanderX: 0,
      wanderZ: 0,
      hopTimer: 0.5 + Math.random(),
      animationPhase: 0,
    });
  }

  private updateMeshes(): void {
    const counts: Record<OriginalMobKind, number> = {
      meadow_woolly: 0,
      highland_horn: 0,
      cluckling: 0,
      dusk_stalker: 0,
      brimstone_golem: 0,
    };

    for (const mob of this.mobs) {
      const index = counts[mob.kind]++;
      const yawRotation = PART_ROTATION.setFromAxisAngle(UP, mob.yaw);
      const bob = Math.abs(Math.sin(mob.animationPhase)) * 0.035;
      for (const pool of this.partPools) {
        if (pool.kind !== mob.kind) continue;
        const [ox, oy, oz] = pool.part.offset;
        PART_LOCAL_ROTATION.setFromAxisAngle(
          UNIT_X,
          getPartAnimationAngle(mob, pool.part)
        );
        PART_CENTER.set(ox, oy + (pool.part.id === 'body' ? bob : 0), oz);
        if (pool.part.pivot) {
          PART_PIVOT.set(...pool.part.pivot);
          PART_OFFSET.copy(PART_CENTER)
            .sub(PART_PIVOT)
            .applyQuaternion(PART_LOCAL_ROTATION)
            .add(PART_PIVOT)
            .applyQuaternion(yawRotation);
        } else {
          PART_OFFSET.copy(PART_CENTER).applyQuaternion(yawRotation);
        }
        PART_POSITION.set(
          mob.pos.x + PART_OFFSET.x,
          mob.pos.y + PART_OFFSET.y,
          mob.pos.z + PART_OFFSET.z
        );
        PART_SCALE.set(...pool.part.size);
        PART_ORIENTATION.copy(yawRotation).multiply(PART_LOCAL_ROTATION);
        if (pool.part.texture) PART_ORIENTATION.multiply(FACE_ROTATION);
        PART_MATRIX.compose(PART_POSITION, PART_ORIENTATION, PART_SCALE);
        pool.mesh.setMatrixAt(index, PART_MATRIX);
        pool.mesh.setColorAt(index, mob.hitFlashTimer > 0 ? HIT_INSTANCE_COLOR : WHITE_INSTANCE_COLOR);
      }
    }

    for (const pool of this.partPools) {
      pool.mesh.count = counts[pool.kind];
      if (pool.mesh.count > 0) {
        pool.mesh.instanceMatrix.needsUpdate = true;
        if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
      }
    }
  }
}
