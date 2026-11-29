import * as THREE from 'three';
import {
  BedState,
  BedTeamName,
  BedwarsMapPreset,
  BedwarsQueueSize,
  GameModeId,
  ProtectorClaim,
} from './GameModes';

export enum BlockType {
  GRASS = 1,
  STONE = 2,
  VAULT_PAD = 3,
  VAULT_PILLAR = 4,
  OAK_PLANK = 5,
  CRYSTAL_CYAN = 6,
  CRYSTAL_AMETHYST = 7,
  CRYSTAL_GOLD = 8,
  CRYSTAL_VOID = 9,
  WOOD_TRUNK = 10,
  LEAVES = 11,
  OBSIDIAN = 12,
  DIRT = 13,
  WOOL_RED = 14,
  WOOL_BLUE = 15,
  WOOL_GREEN = 16,
  WOOL_YELLOW = 17,
  BED_BLOCK = 18,
  LOOT_CHEST = 19,
  PROTECTOR = 20,
  GENERATOR_PAD = 21,
  IRON_ORE = 22,
  GOLD_ORE = 23,
  DIAMOND_ORE = 24,
  WORKBENCH = 25,
  COAL_ORE = 26,
  EMERALD_ORE = 27,
  LAPIS_ORE = 28,
  MOONSTONE_ORE = 29,
  SNOW = 30,
  WATER = 31,
  ICE = 32,
  BLAST_STONE = 33,
  WOOL_AQUA = 34,
  WOOL_PINK = 35,
  WOOL_WHITE = 36,
  WOOL_ORANGE = 37,
  SAND = 38,
  WILD_FLOWER = 39,
}

export interface VoxelCell {
  x: number;
  y: number;
  z: number;
  type: BlockType;
  instanceIndex: number;
  isPlayerPlaced?: boolean;
}

// Instanced unit blocks are centered at their integer cell origin plus 0.5.
export function worldToVoxelIndex(position: number): number {
  return Math.round(position - 0.5);
}

export interface CrystalInfo {
  name: string;
  materialId: string;
  particleColor: number;
}

export const CRYSTAL_DATA: Partial<Record<BlockType, CrystalInfo>> = {
  [BlockType.CRYSTAL_CYAN]: {
    name: 'Cyan Crystal',
    materialId: 'cyan',
    particleColor: 0x22d3ee,
  },
  [BlockType.CRYSTAL_AMETHYST]: {
    name: 'Amethyst Shard',
    materialId: 'amethyst',
    particleColor: 0xc084fc,
  },
  [BlockType.CRYSTAL_GOLD]: {
    name: 'Solar Gold Core',
    materialId: 'gold_core',
    particleColor: 0xfacc15,
  },
  [BlockType.CRYSTAL_VOID]: {
    name: 'Void Crystal',
    materialId: 'void_crystal',
    particleColor: 0xa855f7,
  },
};

export const BLOCK_DISPLAY_NAMES: Partial<Record<BlockType, string>> = {
  [BlockType.GRASS]: 'Grass Block',
  [BlockType.DIRT]: 'Dirt',
  [BlockType.STONE]: 'Cobblestone',
  [BlockType.OAK_PLANK]: 'Wood Planks',
  [BlockType.WOOD_TRUNK]: 'Oak Wood Log',
  [BlockType.LEAVES]: 'Oak Leaves',
  [BlockType.OBSIDIAN]: 'Obsidian',
  [BlockType.SNOW]: 'Snow Block',
  [BlockType.SAND]: 'Sand',
  [BlockType.WILD_FLOWER]: 'Wildflower',
  [BlockType.WATER]: 'Water',
  [BlockType.ICE]: 'Ice Bridge Block',
  [BlockType.BLAST_STONE]: 'Blast-Proof Stone',
  [BlockType.WOOL_RED]: 'Red Wool',
  [BlockType.WOOL_BLUE]: 'Blue Wool',
  [BlockType.WOOL_GREEN]: 'Green Wool',
  [BlockType.WOOL_YELLOW]: 'Yellow Wool',
  [BlockType.WOOL_AQUA]: 'Aqua Wool',
  [BlockType.WOOL_PINK]: 'Pink Wool',
  [BlockType.WOOL_WHITE]: 'White Wool',
  [BlockType.WOOL_ORANGE]: 'Orange Wool',
  [BlockType.COAL_ORE]: 'Coal Ore',
  [BlockType.IRON_ORE]: 'Iron Ore',
  [BlockType.GOLD_ORE]: 'Gold Ore',
  [BlockType.LAPIS_ORE]: 'Lapis Ore',
  [BlockType.EMERALD_ORE]: 'Emerald Ore',
  [BlockType.DIAMOND_ORE]: 'Diamond Ore',
  [BlockType.MOONSTONE_ORE]: 'Moonstone Ore',
  [BlockType.WORKBENCH]: 'Workbench',
  [BlockType.PROTECTOR]: 'Protector Block',
  [BlockType.LOOT_CHEST]: 'Loot Chest',
  [BlockType.BED_BLOCK]: 'Team Bed',
};

export const BLOCK_DROP_COLORS: Partial<Record<BlockType, number>> = {
  [BlockType.GRASS]: 0x5cb83c,
  [BlockType.DIRT]: 0x7a5436,
  [BlockType.STONE]: 0x8999aa,
  [BlockType.VAULT_PAD]: 0x10b981,
  [BlockType.VAULT_PILLAR]: 0x6ee7b7,
  [BlockType.OAK_PLANK]: 0xb87d45,
  [BlockType.CRYSTAL_CYAN]: 0x22d3ee,
  [BlockType.CRYSTAL_AMETHYST]: 0xc084fc,
  [BlockType.CRYSTAL_GOLD]: 0xfacc15,
  [BlockType.CRYSTAL_VOID]: 0xa855f7,
  [BlockType.WOOD_TRUNK]: 0x734b30,
  [BlockType.LEAVES]: 0x43a047,
  [BlockType.OBSIDIAN]: 0x7c3aed,
  [BlockType.WOOL_RED]: 0xef4444,
  [BlockType.WOOL_BLUE]: 0x3b82f6,
  [BlockType.WOOL_GREEN]: 0x22c55e,
  [BlockType.WOOL_YELLOW]: 0xeab308,
  [BlockType.BED_BLOCK]: 0xef4444,
  [BlockType.LOOT_CHEST]: 0xfacc15,
  [BlockType.PROTECTOR]: 0x06b6d4,
  [BlockType.GENERATOR_PAD]: 0xfacc15,
  [BlockType.IRON_ORE]: 0xcbd5e1,
  [BlockType.GOLD_ORE]: 0xfacc15,
  [BlockType.DIAMOND_ORE]: 0x22d3ee,
  [BlockType.WORKBENCH]: 0xc88d52,
  [BlockType.COAL_ORE]: 0x334155,
  [BlockType.EMERALD_ORE]: 0x10b981,
  [BlockType.LAPIS_ORE]: 0x3b82f6,
  [BlockType.MOONSTONE_ORE]: 0x7dd3fc,
  [BlockType.SNOW]: 0xeaf4ff,
  [BlockType.SAND]: 0xd6a64f,
  [BlockType.WILD_FLOWER]: 0xf472b6,
  [BlockType.WATER]: 0x38bdf8,
  [BlockType.ICE]: 0x7dd3fc,
  [BlockType.BLAST_STONE]: 0x8999aa,
  [BlockType.WOOL_AQUA]: 0x22d3ee,
  [BlockType.WOOL_PINK]: 0xf472b6,
  [BlockType.WOOL_WHITE]: 0xf8fafc,
  [BlockType.WOOL_ORANGE]: 0xfb923c,
};

export interface VoxelRaycastHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  distance: number;
  cell: VoxelCell;
}

interface RespawnEntry {
  x: number;
  y: number;
  z: number;
  type: BlockType;
  timer: number;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _unitScale = new THREE.Vector3(1, 1, 1);
const _cloudScale = new THREE.Vector3(1, 1, 1);
const _instanceColor = new THREE.Color();

const DAY_SKY_COLOR = new THREE.Color(0x82d4ff);
const CAVE_SKY_COLOR = new THREE.Color(0x060a12);
const DAY_HEMI_SKY = new THREE.Color(0xd2f1ff);
const CAVE_HEMI_SKY = new THREE.Color(0x1e293b);
const DAY_HEMI_GROUND = new THREE.Color(0x456b43);
const CAVE_HEMI_GROUND = new THREE.Color(0x090d16);

function hashSeed(x: number, y: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function smoothNoise2D(x: number, z: number, scale: number, seed: number): number {
  const sx = x / scale;
  const sz = z / scale;
  const ix = Math.floor(sx);
  const iz = Math.floor(sz);
  const fx = sx - ix;
  const fz = sz - iz;
  const tx = fx * fx * (3 - 2 * fx);
  const tz = fz * fz * (3 - 2 * fz);
  const a = THREE.MathUtils.lerp(hashSeed(ix, seed, iz), hashSeed(ix + 1, seed, iz), tx);
  const b = THREE.MathUtils.lerp(hashSeed(ix, seed, iz + 1), hashSeed(ix + 1, seed, iz + 1), tx);
  return THREE.MathUtils.lerp(a, b, tz);
}

function smoothStep(edge0: number, edge1: number, value: number): number {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function darkenHexColor(hex: string, amount: number): string {
  const color = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((color >> shift) & 0xff) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

function create16x16Texture(
  palette: string[],
  drawPixel: (x: number, y: number, rng: (salt: number) => number) => number,
  seedOffset = 1,
  edgeDarken = 0.12
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const edgePalette = edgeDarken > 0 ? palette.map((color) => darkenHexColor(color, edgeDarken)) : palette;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const idx = drawPixel(x, y, (salt) => hashSeed(x + seedOffset * 17, y + salt * 31, seedOffset));
      const safeIndex = Math.max(0, Math.min(palette.length - 1, idx));
      const isEdge = x === 0 || x === 15 || y === 0 || y === 15;
      ctx.fillStyle = isEdge ? edgePalette[safeIndex] : palette[safeIndex];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Bloxd-style 3-Tone Directional Face + Corner Crevice AO Shading baked into BoxGeometry:
// +Y (Top): 100% | +Z/-Z (North/South): 85% | +X/-X (East/West): 68% | -Y (Bottom): 56%
// Side-bottom vertices (py < 0) are crevice-darkened (0.84x) so staircases, cliffs & ledges pop in 3D.
function buildShadedBoxGeometry(): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const colors = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    let shade = 0.85; // North / South (+Z / -Z)
    if (ny > 0.5) {
      shade = 1.0; // Top (+Y)
    } else if (ny < -0.5) {
      shade = 0.56; // Bottom (-Y)
    } else {
      if (Math.abs(nx) > 0.5) shade = 0.68; // East / West (+X / -X)
      if (py < 0) shade *= 0.84; // Darkened bottom corner crevice where blocks meet
    }

    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildFlowerGeometry(): THREE.BufferGeometry {
  const parts: Array<{
    size: [number, number, number];
    position: [number, number, number];
    color: number;
  }> = [
    { size: [0.04, 0.34, 0.04], position: [0, -0.32, 0], color: 0x3f8f3a },
    { size: [0.13, 0.045, 0.06], position: [-0.045, -0.33, 0], color: 0x4ca443 },
    { size: [0.13, 0.045, 0.06], position: [0.045, -0.27, 0], color: 0x4ca443 },
    { size: [0.19, 0.07, 0.09], position: [0, -0.11, 0], color: 0xffffff },
    { size: [0.09, 0.07, 0.19], position: [0, -0.11, 0], color: 0xffffff },
    { size: [0.08, 0.08, 0.08], position: [0, -0.08, 0], color: 0xfacc15 },
  ];
  const positions: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color();

  for (const part of parts) {
    const box = new THREE.BoxGeometry(...part.size).toNonIndexed();
    box.translate(...part.position);
    color.setHex(part.color);
    const position = box.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      colors.push(color.r, color.g, color.b);
    }
    box.dispose();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const FLOWER_GEOMETRY = buildFlowerGeometry();

function createSkyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, '#1e6fe8');
  grad.addColorStop(0.32, '#3db8ff');
  grad.addColorStop(0.55, '#86dbff');
  grad.addColorStop(0.75, '#c2eeff');
  grad.addColorStop(1.0, '#8ad8ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

type BlockMaterialValue = THREE.MeshLambertMaterial | THREE.MeshLambertMaterial[];

const tileTextureLoader = new THREE.TextureLoader();
const tileTextureCache = new Map<string, THREE.Texture>();

function loadTileTexture(filename: string): THREE.Texture {
  const cached = tileTextureCache.get(filename);
  if (cached) return cached;

  const url = `/Textures/Tiles/${filename}`;
  const texture = tileTextureLoader.load(url, undefined, undefined, (error) => {
    console.error(`Failed to load block texture "${url}"`, error);
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  tileTextureCache.set(filename, texture);
  return texture;
}

function tileMaterial(
  filename: string,
  options: Omit<THREE.MeshLambertMaterialParameters, 'map' | 'vertexColors'> = {}
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    ...options,
    map: loadTileTexture(filename),
    vertexColors: true,
  });
}

function buildTileBlockMaterial(type: BlockType): BlockMaterialValue | undefined {
  switch (type) {
    case BlockType.GRASS: {
      const side = tileMaterial('dirt_grass.png');
      return [
        side,
        side,
        tileMaterial('grass_top.png'),
        tileMaterial('dirt.png'),
        side,
        side,
      ];
    }
    case BlockType.DIRT:
      return tileMaterial('dirt.png');
    case BlockType.STONE:
      return tileMaterial('greystone.png');
    case BlockType.OAK_PLANK:
      return tileMaterial('wood.png');
    case BlockType.WOOD_TRUNK: {
      const side = tileMaterial('trunk_side.png');
      return [
        side,
        side,
        tileMaterial('trunk_top.png'),
        tileMaterial('trunk_bottom.png'),
        side,
        side,
      ];
    }
    case BlockType.LEAVES:
      return tileMaterial('leaves.png');
    case BlockType.SAND:
      return tileMaterial('sand.png');
    case BlockType.SNOW:
      return tileMaterial('snow.png');
    case BlockType.ICE:
      return tileMaterial('ice.png', {
        transparent: true,
        opacity: 0.88,
        emissive: 0x0284c7,
        emissiveIntensity: 0.18,
      });
    case BlockType.WATER:
      return tileMaterial('water.png', {
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
    case BlockType.OBSIDIAN:
      return tileMaterial('rock.png', { color: 0x43305c });
    case BlockType.WOOL_RED:
      return tileMaterial('cotton_red.png');
    case BlockType.WOOL_BLUE:
      return tileMaterial('cotton_blue.png');
    case BlockType.WOOL_GREEN:
      return tileMaterial('cotton_green.png');
    case BlockType.WOOL_YELLOW:
      return tileMaterial('cotton_tan.png', { color: 0xffd52a });
    case BlockType.WOOL_AQUA:
      return tileMaterial('cotton_blue.png', { color: 0x45dce9 });
    case BlockType.WOOL_PINK:
      return tileMaterial('cotton_red.png', { color: 0xf472b6 });
    case BlockType.WOOL_WHITE:
      return tileMaterial('cotton_tan.png', { color: 0xf8fafc });
    case BlockType.WOOL_ORANGE:
      return tileMaterial('cotton_red.png', { color: 0xfb923c });
    case BlockType.COAL_ORE:
      return tileMaterial('stone_coal.png');
    case BlockType.IRON_ORE:
      return tileMaterial('stone_iron.png');
    case BlockType.GOLD_ORE:
      return tileMaterial('stone_gold.png', {
        emissive: 0xca8a04,
        emissiveIntensity: 0.25,
      });
    case BlockType.LAPIS_ORE:
      return tileMaterial('stone_silver.png', {
        color: 0x2868d9,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.22,
      });
    case BlockType.EMERALD_ORE:
      return tileMaterial('redstone_emerald.png', {
        emissive: 0x10b981,
        emissiveIntensity: 0.35,
      });
    case BlockType.DIAMOND_ORE:
      return tileMaterial('stone_diamond.png', {
        emissive: 0x06b6d4,
        emissiveIntensity: 0.38,
      });
    case BlockType.MOONSTONE_ORE:
      return tileMaterial('stone_silver.png', {
        color: 0x82cfff,
        emissive: 0x6366f1,
        emissiveIntensity: 0.48,
      });
    default:
      return undefined;
  }
}

function makeOreTexture(
  veinPalette: [string, string, string],
  seed: number
): THREE.CanvasTexture {
  return create16x16Texture(
    ['#4b5563', '#64748b', '#77889e', veinPalette[0], veinPalette[1], veinPalette[2]],
    (x, y, rng) => {
      if ((x + y * 2) % 7 === 0 && rng(1) > 0.65) return 0;
      const isVein =
        ((x >= 2 && x <= 5 && y >= 2 && y <= 5) ||
          (x >= 9 && x <= 13 && y >= 4 && y <= 7) ||
          (x >= 4 && x <= 8 && y >= 10 && y <= 13) ||
          (x >= 11 && x <= 14 && y >= 11 && y <= 14)) &&
        rng(2) > 0.34;
      if (isVein) {
        const r = rng(3);
        return r > 0.66 ? 5 : r > 0.3 ? 4 : 3;
      }
      const r = rng(4);
      return r > 0.55 ? 2 : r > 0.2 ? 1 : 0;
    },
    seed
  );
}

function buildBlockMaterial(type: BlockType): BlockMaterialValue {
  const tileMaterialValue = buildTileBlockMaterial(type);
  if (tileMaterialValue) return tileMaterialValue;

  switch (type) {
    case BlockType.GRASS: {
      const topTex = create16x16Texture(
        ['#5cb83c', '#66c443', '#54ab36'],
        (_x, _y, rng) => {
          const variation = rng(31);
          return variation > 0.94 ? 2 : variation > 0.78 ? 1 : 0;
        },
        11,
        0.12
      );
      const sideTex = create16x16Texture(
        ['#5f412b', '#7a5436', '#8e6849', '#4b9734', '#5cb83c', '#66c443'],
        (x, y, rng) => {
          if (y === 0) return x % 5 === 0 ? 5 : 4;
          if (y === 1) return x % 7 === 0 ? 3 : 4;
          if (y === 2 && (x % 4 !== 1 || rng(32) > 0.32)) return x % 3 === 0 ? 3 : 4;
          const grain = rng(33);
          return grain > 0.88 ? 2 : grain > 0.24 ? 1 : 0;
        },
        12
      );
      const bottomTex = create16x16Texture(
        ['#7a5436'],
        () => 0,
        13
      );
      const topMat = new THREE.MeshLambertMaterial({ map: topTex, vertexColors: true });
      const sideMat = new THREE.MeshLambertMaterial({ map: sideTex, vertexColors: true });
      const bottomMat = new THREE.MeshLambertMaterial({ map: bottomTex, vertexColors: true });
      return [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
    }
    case BlockType.DIRT: {
      const tex = create16x16Texture(
        ['#7a5436', '#69462c', '#8a6140', '#5c3d26'],
        (x, y, rng) => {
          if ((x * 7 + y * 11) % 19 === 0 && rng(20) > 0.38) return 3;
          const r = rng(21);
          return r > 0.94 ? 2 : r > 0.45 ? 0 : r > 0.18 ? 1 : 0;
        },
        18,
        0.12
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.SAND: {
      const tex = create16x16Texture(
        ['#b77935', '#d6a64f', '#f1d27a', '#8f5a2c'],
        (x, y, rng) => {
          const grain = rng(23);
          if ((x * 5 + y * 3) % 13 === 0 && grain > 0.28) return 3;
          return grain > 0.76 ? 2 : grain > 0.18 ? 1 : 0;
        },
        148,
        0.12
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.STONE: {
      // Crisp cobblestone grain
      const tex = create16x16Texture(
        ['#475569', '#718096', '#aab6c4', '#dbe3eb', '#17212c'],
        (x, y, rng) => {
          if (y === 0 || y === 7 || y === 15) return 4;
          if ((y < 7 && (x === 0 || x === 8)) || (y > 7 && (x === 4 || x === 12))) return 4;
          const r = rng(4);
          return r > 0.8 ? 3 : r > 0.4 ? 2 : r > 0.15 ? 1 : 0;
        },
        22,
        0.12
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.COAL_ORE: {
      const tex = makeOreTexture(['#111827', '#1f2937', '#090d16'], 148);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.IRON_ORE: {
      const tex = makeOreTexture(['#c29b7e', '#e2c4ab', '#f8fafc'], 150);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.GOLD_ORE: {
      const tex = makeOreTexture(['#ca8a04', '#facc15', '#fef08a'], 151);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xca8a04,
        emissiveIntensity: 0.25,
        vertexColors: true,
      });
    }
    case BlockType.LAPIS_ORE: {
      const tex = makeOreTexture(['#1d4ed8', '#3b82f6', '#93c5fd'], 153);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.22,
        vertexColors: true,
      });
    }
    case BlockType.EMERALD_ORE: {
      const tex = makeOreTexture(['#059669', '#10b981', '#6ee7b7'], 154);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x10b981,
        emissiveIntensity: 0.35,
        vertexColors: true,
      });
    }
    case BlockType.DIAMOND_ORE: {
      const tex = makeOreTexture(['#0891b2', '#22d3ee', '#a5f3fc'], 152);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.38,
        vertexColors: true,
      });
    }
    case BlockType.MOONSTONE_ORE: {
      const tex = makeOreTexture(['#4f46e5', '#818cf8', '#e0e7ff'], 157);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x6366f1,
        emissiveIntensity: 0.48,
        vertexColors: true,
      });
    }
    case BlockType.WORKBENCH: {
      const topTex = create16x16Texture(
        ['#613c1e', '#9c6635', '#c88d52', '#382214', '#e2c08d'],
        (x, y) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 3;
          if (x === 1 || y === 1 || x === 14 || y === 14) return 0;
          if (x === 5 || x === 10 || y === 5 || y === 10) return 3;
          return (x + y) % 2 === 0 ? 2 : 4;
        },
        155
      );
      const sideTex = create16x16Texture(
        ['#613c1e', '#9c6635', '#c88d52', '#382214', '#94a3b8'],
        (x, y) => {
          if (y <= 3) return y === 0 || y === 3 ? 3 : 2;
          if (x === 0 || x === 15 || y === 15) return 3;
          if ((x === 4 || x === 5) && y >= 5 && y <= 11) return 4;
          if ((x === 10 || x === 11) && y >= 6 && y <= 11) return 4;
          return (x + y) % 3 === 0 ? 0 : 1;
        },
        156
      );
      const topMat = new THREE.MeshLambertMaterial({ map: topTex, vertexColors: true });
      const sideMat = new THREE.MeshLambertMaterial({ map: sideTex, vertexColors: true });
      const bottomMat = new THREE.MeshLambertMaterial({ color: 0x784c27, vertexColors: true });
      return [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
    }
    case BlockType.VAULT_PAD: {
      const tex = create16x16Texture(
        ['#065f46', '#10b981', '#34d399', '#a7f3d0', '#047857'],
        (x, y) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
          if (x === 2 || y === 2 || x === 13 || y === 13) return 3;
          if (x >= 5 && x <= 10 && y >= 5 && y <= 10) return (x + y) % 2 === 0 ? 3 : 2;
          return (x + y) % 3 === 0 ? 2 : 1;
        },
        33
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
        vertexColors: true,
      });
    }
    case BlockType.VAULT_PILLAR: {
      const tex = create16x16Texture(
        ['#111827', '#1f2937', '#10b981', '#6ee7b7'],
        (x, y) => {
          if (x === 0 || x === 15 || y === 0 || y === 15) return 0;
          if (x === 7 || x === 8) return y % 4 === 0 ? 3 : 2;
          return 1;
        },
        44
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x059669,
        emissiveIntensity: 0.25,
        vertexColors: true,
      });
    }
    case BlockType.OAK_PLANK: {
      const tex = create16x16Texture(
        ['#5c3518', '#9c5f2d', '#d28a43', '#f5bd68', '#271307'],
        (x, y, rng) => {
          if (y % 4 === 0) return 4;
          if ((x === 0 || x === 15) && y % 8 < 4) return 0;
          if (x === 8 && y % 8 >= 4) return 0;
          const r = rng(5);
          return r > 0.7 ? 3 : r > 0.25 ? 2 : 1;
        },
        55,
        0.12
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.CRYSTAL_CYAN: {
      const tex = create16x16Texture(
        ['#0891b2', '#06b6d4', '#22d3ee', '#a5f3fc', '#155e75'],
        (x, y, rng) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 4;
          if (Math.abs(x - y) <= 1 || (x >= 5 && x <= 10 && y >= 5 && y <= 10 && rng(6) > 0.5)) return 3;
          return rng(7) > 0.5 ? 2 : 1;
        },
        66
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.45,
        vertexColors: true,
      });
    }
    case BlockType.CRYSTAL_AMETHYST: {
      const tex = create16x16Texture(
        ['#6b21a8', '#9333ea', '#c084fc', '#f3e8ff', '#581c87'],
        (x, y, rng) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 4;
          if (x + y === 15 || (x >= 4 && x <= 11 && y >= 4 && y <= 11 && rng(8) > 0.55)) return 3;
          return rng(9) > 0.45 ? 2 : 1;
        },
        77
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x9333ea,
        emissiveIntensity: 0.48,
        vertexColors: true,
      });
    }
    case BlockType.CRYSTAL_GOLD: {
      const tex = create16x16Texture(
        ['#b45309', '#d97706', '#facc15', '#fef08a', '#92400e'],
        (x, y, rng) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 4;
          if ((x === y || x + y === 15) && rng(10) > 0.25) return 3;
          return rng(11) > 0.4 ? 2 : 1;
        },
        88
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xeab308,
        emissiveIntensity: 0.42,
        vertexColors: true,
      });
    }
    case BlockType.CRYSTAL_VOID: {
      const tex = create16x16Texture(
        ['#1e1033', '#581c87', '#a855f7', '#f0abfc', '#0f071c'],
        (x, y, rng) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 4;
          if ((x >= 5 && x <= 10 && y >= 5 && y <= 10) || rng(12) > 0.86) return 3;
          return rng(13) > 0.45 ? 2 : 1;
        },
        99
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xa855f7,
        emissiveIntensity: 0.58,
        vertexColors: true,
      });
    }
    case BlockType.WOOD_TRUNK: {
      const sideTex = create16x16Texture(
        ['#3b2110', '#70421f', '#a86b36', '#e0a05c', '#160b05'],
        (x, y, rng) => {
          if (x % 4 === 0) return rng(14) > 0.3 ? 4 : 0;
          if (x % 4 === 2 && (y + x) % 5 === 0) return 3;
          return rng(15) > 0.55 ? 2 : 1;
        },
        101
      );
      const ringTex = create16x16Texture(
        ['#241307', '#9c5f2d', '#f0b35b', '#593014'],
        (x, y) => {
          const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          if (dist > 6.6) return 0;
          if (Math.floor(dist) % 2 === 0) return 2;
          return dist < 2.2 ? 3 : 1;
        },
        102
      );
      const sideMat = new THREE.MeshLambertMaterial({ map: sideTex, vertexColors: true });
      const endMat = new THREE.MeshLambertMaterial({ map: ringTex, vertexColors: true });
      return [sideMat, sideMat, endMat, endMat, sideMat, sideMat];
    }
    case BlockType.LEAVES: {
      const tex = create16x16Texture(
        ['#10451b', '#238636', '#4ade80', '#bbf7d0'],
        (_x, _y, rng) => {
          const r = rng(16);
          return r > 0.76 ? 3 : r > 0.4 ? 2 : r > 0.15 ? 1 : 0;
        },
        112
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_RED: {
      const tex = create16x16Texture(['#450a0a', '#b91c1c', '#ef4444', '#fecaca'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(1) > 0.5 ? 2 : 1) : r(2) > 0.65 ? 3 : 1;
      }, 130);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_BLUE: {
      const tex = create16x16Texture(['#172554', '#1d4ed8', '#3b82f6', '#bfdbfe'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(2) > 0.5 ? 2 : 1) : r(3) > 0.65 ? 3 : 1;
      }, 131);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_GREEN: {
      const tex = create16x16Texture(['#052e16', '#15803d', '#4ade80', '#bbf7d0'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(3) > 0.5 ? 2 : 1) : r(4) > 0.65 ? 3 : 1;
      }, 132);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_YELLOW: {
      const tex = create16x16Texture(['#422006', '#a16207', '#facc15', '#fef9c3'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(4) > 0.5 ? 2 : 1) : r(5) > 0.65 ? 3 : 1;
      }, 133);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_AQUA: {
      const tex = create16x16Texture(['#083344', '#0e7490', '#22d3ee', '#cffafe'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(5) > 0.5 ? 2 : 1) : r(6) > 0.65 ? 3 : 1;
      }, 134);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_PINK: {
      const tex = create16x16Texture(['#500724', '#be185d', '#f472b6', '#fce7f3'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(6) > 0.5 ? 2 : 1) : r(7) > 0.65 ? 3 : 1;
      }, 135);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_WHITE: {
      const tex = create16x16Texture(['#64748b', '#cbd5e1', '#f8fafc', '#ffffff'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(7) > 0.5 ? 2 : 1) : r(8) > 0.65 ? 3 : 1;
      }, 136);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WOOL_ORANGE: {
      const tex = create16x16Texture(['#431407', '#c2410c', '#fb923c', '#ffedd5'], (x, y, r) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        return (x + y) % 2 === 0 ? (r(8) > 0.5 ? 2 : 1) : r(9) > 0.65 ? 3 : 1;
      }, 137);
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.SNOW: {
      const tex = create16x16Texture(
        ['#c5d9ef', '#eaf4ff', '#ffffff', '#a9c8e8'],
        (x, y, r) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
          const v = r(9);
          return v > 0.72 ? 2 : v > 0.35 ? 1 : v > 0.14 ? 3 : 0;
        },
        144,
        0.12
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.WATER: {
      const tex = create16x16Texture(
        ['#075985', '#0284c7', '#38bdf8', '#bae6fd'],
        (x, y, r) => {
          if (y % 5 === 1 && (x + (y % 2) * 2) % 7 < 3) return 3;
          if ((x + y * 2) % 7 === 0 && r(10) > 0.55) return 3;
          return r(11) > 0.5 ? 2 : 1;
        },
        145
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        vertexColors: true,
      });
    }
    case BlockType.ICE: {
      const tex = create16x16Texture(
        ['#38bdf8', '#7dd3fc', '#e0f7ff', '#0ea5e9'],
        (x, y, r) => {
          if (Math.abs(x - y) <= 1 || (x + y) % 9 === 0) return 2;
          return r(12) > 0.45 ? 1 : 0;
        },
        146
      );
      return new THREE.MeshLambertMaterial({
        map: tex,
        transparent: true,
        opacity: 0.88,
        emissive: 0x0284c7,
        emissiveIntensity: 0.18,
        vertexColors: true,
      });
    }
    case BlockType.BLAST_STONE: {
      const tex = create16x16Texture(
        ['#263341', '#536477', '#8999aa', '#d3dde6', '#111a24'],
        (x, y, r) => {
          if (y === 0 || y === 7 || y === 15) return 4;
          if ((y < 7 && (x === 0 || x === 8)) || (y > 7 && (x === 4 || x === 12))) return 4;
          const shade = r(13);
          return shade > 0.84 ? 3 : shade > 0.48 ? 2 : shade > 0.14 ? 1 : 0;
        },
        147
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
    case BlockType.BED_BLOCK: {
      const tex = create16x16Texture(['#ffffff', '#ef4444', '#7f1d1d', '#cbd5e1'], (x, y) => {
        if (y < 5) return 0;
        if (y === 5) return 3;
        return x === 0 || x === 15 ? 2 : 1;
      }, 140);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xef4444,
        emissiveIntensity: 0.22,
        vertexColors: true,
      });
    }
    case BlockType.LOOT_CHEST: {
      const tex = create16x16Texture(['#78350f', '#b45309', '#facc15', '#1e293b'], (x, y) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 3;
        if (y === 7 && x >= 6 && x <= 9) return 2;
        if (y === 6) return 3;
        return (x + y) % 2 === 0 ? 1 : 0;
      }, 141);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xd97706,
        emissiveIntensity: 0.2,
        vertexColors: true,
      });
    }
    case BlockType.PROTECTOR: {
      const tex = create16x16Texture(['#0f172a', '#06b6d4', '#facc15', '#ecfeff'], (x, y) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        if (x === 7 || x === 8 || y === 7 || y === 8) return 2;
        if (x >= 4 && x <= 11 && y >= 4 && y <= 11) return 3;
        return 1;
      }, 142);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.55,
        vertexColors: true,
      });
    }
    case BlockType.GENERATOR_PAD: {
      const tex = create16x16Texture(['#334155', '#94a3b8', '#facc15', '#fef08a'], (x, y) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
        if (x >= 5 && x <= 10 && y >= 5 && y <= 10) return 3;
        if (x === 3 || y === 3 || x === 12 || y === 12) return 2;
        return 1;
      }, 143);
      return new THREE.MeshLambertMaterial({
        map: tex,
        emissive: 0xeab308,
        emissiveIntensity: 0.35,
        vertexColors: true,
      });
    }
    case BlockType.WILD_FLOWER:
      return new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    case BlockType.OBSIDIAN:
    default: {
      const tex = create16x16Texture(
        ['#0a0b12', '#171429', '#2b1e4a', '#4f3382'],
        (x, y, rng) => {
          if (x === 0 || y === 0 || x === 15 || y === 15) return 0;
          const r = rng(17);
          return r > 0.86 ? 3 : r > 0.52 ? 2 : 1;
        },
        123
      );
      return new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }
  }
}

const MAX_INSTANCES: Record<BlockType, number> = {
  [BlockType.GRASS]: 12000,
  [BlockType.DIRT]: 20000,
  [BlockType.STONE]: 24000,
  [BlockType.VAULT_PAD]: 140,
  [BlockType.VAULT_PILLAR]: 160,
  [BlockType.OAK_PLANK]: 1400,
  [BlockType.CRYSTAL_CYAN]: 200,
  [BlockType.CRYSTAL_AMETHYST]: 200,
  [BlockType.CRYSTAL_GOLD]: 200,
  [BlockType.CRYSTAL_VOID]: 200,
  [BlockType.WOOD_TRUNK]: 1200,
  [BlockType.LEAVES]: 2400,
  [BlockType.OBSIDIAN]: 1600,
  [BlockType.WOOL_RED]: 500,
  [BlockType.WOOL_BLUE]: 500,
  [BlockType.WOOL_GREEN]: 500,
  [BlockType.WOOL_YELLOW]: 500,
  [BlockType.WOOL_AQUA]: 400,
  [BlockType.WOOL_PINK]: 400,
  [BlockType.WOOL_WHITE]: 400,
  [BlockType.WOOL_ORANGE]: 400,
  [BlockType.SNOW]: 4000,
  [BlockType.SAND]: 3000,
  [BlockType.WATER]: 3000,
  [BlockType.ICE]: 300,
  [BlockType.BLAST_STONE]: 600,
  [BlockType.BED_BLOCK]: 32,
  [BlockType.LOOT_CHEST]: 64,
  [BlockType.PROTECTOR]: 64,
  [BlockType.GENERATOR_PAD]: 32,
  [BlockType.COAL_ORE]: 1200,
  [BlockType.IRON_ORE]: 1200,
  [BlockType.GOLD_ORE]: 900,
  [BlockType.LAPIS_ORE]: 800,
  [BlockType.EMERALD_ORE]: 700,
  [BlockType.DIAMOND_ORE]: 700,
  [BlockType.MOONSTONE_ORE]: 600,
  [BlockType.WORKBENCH]: 64,
  [BlockType.WILD_FLOWER]: 1800,
};

export function getMineDuration(
  type: BlockType,
  toolKind: string,
  toolSpeedMult: number,
  toolTierLevel: number,
  efficiencyLevel: number,
  hasteActive = false
): number {
  if (type === BlockType.WILD_FLOWER) return 0.06;

  let base = 2.5;
  const effMult = 1 + efficiencyLevel * 0.16;
  const hasteMult = hasteActive ? 1.6 : 1.0;

  if (type === BlockType.WOOD_TRUNK) {
    base = toolKind === 'axe' ? 2.4 / Math.max(1, toolSpeedMult * 0.45) : 2.5;
  } else if (type === BlockType.LEAVES) {
    base = toolKind === 'shears' ? 0.35 : toolKind === 'axe' ? 0.65 / Math.max(1, toolSpeedMult * 0.3) : 1.15;
  } else if (type === BlockType.OAK_PLANK || type === BlockType.WORKBENCH) {
    base = toolKind === 'axe' ? 1.2 / Math.max(1, toolSpeedMult * 0.35) : 1.25;
  } else if (type === BlockType.DIRT || type === BlockType.GRASS || type === BlockType.SNOW) {
    base = toolKind === 'spade' ? 0.9 / Math.max(1, toolSpeedMult * 0.55) : 1.0;
  } else if (type === BlockType.ICE) {
    base = toolKind === 'pickaxe' ? 0.45 : 0.75;
  } else if (
    type === BlockType.WOOL_RED ||
    type === BlockType.WOOL_BLUE ||
    type === BlockType.WOOL_GREEN ||
    type === BlockType.WOOL_YELLOW ||
    type === BlockType.WOOL_AQUA ||
    type === BlockType.WOOL_PINK ||
    type === BlockType.WOOL_WHITE ||
    type === BlockType.WOOL_ORANGE
  ) {
    base = toolKind === 'shears' ? 0.4 : 1.2;
  } else if (type === BlockType.BLAST_STONE) {
    base = toolKind === 'pickaxe' ? 4.4 / Math.max(1, toolSpeedMult * 0.32) : 8.5;
  } else if (type === BlockType.STONE) {
    base = toolKind === 'pickaxe' ? 2.5 / Math.max(1, toolSpeedMult * 0.4) : 5.5;
  } else if (type === BlockType.COAL_ORE) {
    base = toolKind === 'pickaxe' ? 2.6 / Math.max(1, toolSpeedMult * 0.4) : 6.0;
  } else if (type === BlockType.IRON_ORE) {
    base = toolKind === 'pickaxe' ? 3.1 / Math.max(1, toolSpeedMult * 0.38) : 7.5;
  } else if (type === BlockType.GOLD_ORE || type === BlockType.LAPIS_ORE) {
    base = toolKind === 'pickaxe' ? 3.5 / Math.max(1, toolSpeedMult * 0.35) : 9.0;
  } else if (type === BlockType.EMERALD_ORE || type === BlockType.DIAMOND_ORE) {
    base = toolKind === 'pickaxe' ? 4.5 / Math.max(1, toolSpeedMult * 0.25) : 11.5;
  } else if (type === BlockType.MOONSTONE_ORE) {
    base = toolKind === 'pickaxe' ? 5.0 / Math.max(1, toolSpeedMult * 0.24) : 13.5;
  } else if (CRYSTAL_DATA[type]) {
    base = toolKind === 'pickaxe' ? 4.2 / Math.max(1, toolSpeedMult * 0.28) : 9.0;
  } else if (type === BlockType.OBSIDIAN) {
    // Obsidian takes exact 35s even with Diamond (tier 4) or Moonstone (tier 5) Pickaxe
    if (toolKind === 'pickaxe') {
      if (toolTierLevel >= 6) base = 28.0; // Mythic Void / Golem Pickaxe
      else if (toolTierLevel >= 4) base = 35.0; // Diamond / Moonstone Pickaxe = 35s
      else if (toolTierLevel === 3) base = 45.0;
      else base = 60.0;
    } else {
      base = 85.0;
    }
  } else if (type === BlockType.BED_BLOCK) {
    base = 1.6;
  } else if (type === BlockType.LOOT_CHEST) {
    base = 0.8;
  } else if (type === BlockType.PROTECTOR) {
    base = 3.2;
  }

  return Math.max(0.22, base / (effMult * hasteMult));
}

const SMP_CHUNK_SIZE = 12;
const SMP_RADIUS = SMP_CHUNK_SIZE * 4 + 1;
const SMP_PURGE_RADIUS = 72;
const SMP_SPAN = SMP_RADIUS * 2 + 1;
const SMP_MIN_Y = -12;
const SMP_MAX_Y = 20;
const SMP_Y_SPAN = SMP_MAX_Y - SMP_MIN_Y + 1; // 33
const TREE_CELL_SIZE = 14;
const MAX_TERRAIN_CACHE_ENTRIES = 24_000;

type SmpBiome =
  | 'empty_grasslands'
  | 'cherry_forest'
  | 'pine_forest'
  | 'maple_forest'
  | 'jungle_forest'
  | 'snow_forest'
  | 'snowlands'
  | 'mountains'
  | 'lake';

interface SmpClimate {
  temperature: number;
  moisture: number;
  elevation: number;
}

export class VoxelWorld {
  public readonly scene: THREE.Scene;
  public readonly group = new THREE.Group();
  public currentMode: GameModeId = 'extraction_smp';
  public worldBorder = 5000;

  private readonly sharedBoxGeo: THREE.BoxGeometry;
  private readonly materials = new Map<BlockType, BlockMaterialValue>();
  private readonly meshes = new Map<BlockType, THREE.InstancedMesh>();
  private readonly instanceCoords = new Map<BlockType, VoxelCell[]>();
  private readonly cellMap = new Map<string, VoxelCell>();
  private readonly modifiedBlocks = new Map<string, BlockType | null>();
  private readonly respawnQueue: RespawnEntry[] = [];
  private readonly dirtyTypes = new Set<BlockType>();
  private readonly smpClimateCache = new Map<string, SmpClimate>();
  private readonly smpSurfaceCache = new Map<string, number>();

  // Flat voxel buffer for a four-chunk SMP streaming radius.
  private readonly smpGrid = new Uint8Array(SMP_SPAN * SMP_Y_SPAN * SMP_SPAN);
  private streamCenterX = 0;
  private streamCenterZ = 0;
  private caveBlend = 0;
  private readonly caveTorchLight: THREE.PointLight;

  public beds: BedState[] = [];
  public protectorClaims: ProtectorClaim[] = [];
  public generatorPads: Array<{ x: number; y: number; z: number; kind: 'base' | 'diamond' | 'center' }> = [];
  public bedwarsQueueSize: BedwarsQueueSize = 'squads';
  public bedwarsMapPreset: BedwarsMapPreset = 'sky_sanctum';
  private waitingBoxBlocks: Array<{ x: number; y: number; z: number }> = [];
  private worldLabels: Array<{
    sprite: THREE.Sprite;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    texture: THREE.CanvasTexture;
    kind: 'static' | 'moonstone' | 'base_gen';
    lastText: string;
  }> = [];

  public readonly vaultBeaconGroup = new THREE.Group();
  private vaultCoreMesh!: THREE.Mesh;
  private vaultRingMesh!: THREE.Mesh;
  private vaultRingOuterMesh!: THREE.Mesh;
  private skyDomeMesh!: THREE.Mesh;
  private skyDomeTex!: THREE.CanvasTexture;
  private skyCloudsMesh!: THREE.InstancedMesh;

  public readonly vaultCenter = new THREE.Vector3(0, 1, 0);
  public readonly vaultRadius = 3.6;

  public readonly selectionBox: THREE.LineSegments;
  public readonly bridgePreviewMesh: THREE.Mesh;
  public crystalRespawnMultiplier = 1.0;

  constructor(scene: THREE.Scene, _isSoftwareGl: boolean) {
    this.scene = scene;
    this.sharedBoxGeo = buildShadedBoxGeometry();

    scene.background = DAY_SKY_COLOR.clone();
    scene.fog = new THREE.Fog(DAY_SKY_COLOR.getHex(), 18, 44);

    const blockTypes = Object.values(BlockType).filter(
      (v): v is BlockType => typeof v === 'number'
    );
    for (const type of blockTypes) {
      const mat = buildBlockMaterial(type);
      const maxCount = MAX_INSTANCES[type];
      const geometry = type === BlockType.WILD_FLOWER ? FLOWER_GEOMETRY : this.sharedBoxGeo;
      const inst = new THREE.InstancedMesh(geometry, mat, maxCount);
      inst.count = 0;
      inst.frustumCulled = true;
      inst.castShadow = false;
      inst.receiveShadow = false;
      this.materials.set(type, mat);
      this.meshes.set(type, inst);
      this.instanceCoords.set(type, []);
      this.group.add(inst);
    }

    this.buildSkyDome();
    this.buildVaultBeacon();
    this.group.add(this.vaultBeaconGroup);
    this.buildSkyClouds();

    // High-contrast wireframe outline highlighting the aimed voxel
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.selectionBox = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 1 })
    );
    this.selectionBox.visible = false;
    this.group.add(this.selectionBox);

    // Crisp translucent white ghost-block placement preview
    this.bridgePreviewMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.99, 0.99, 0.99),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const ghostEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    this.bridgePreviewMesh.add(ghostEdges);
    this.bridgePreviewMesh.visible = false;
    this.group.add(this.bridgePreviewMesh);

    scene.add(this.group);
    this.caveTorchLight = new THREE.PointLight(0xffd28a, 1.4, 18);
    this.caveTorchLight.intensity = 0;
    this.caveTorchLight.visible = false;
    scene.add(this.caveTorchLight);
    this.rebuildWorld('extraction_smp');
  }

  private buildSkyDome(): void {
    this.skyDomeTex = createSkyDomeTexture();
    const domeGeo = new THREE.SphereGeometry(135, 16, 10);
    const domeMat = new THREE.MeshBasicMaterial({
      map: this.skyDomeTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDomeMesh = new THREE.Mesh(domeGeo, domeMat);
    this.group.add(this.skyDomeMesh);
  }

  private key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  private updateInstancedBounds(centerX: number, centerZ: number, radius: number): void {
    const sphere = new THREE.Sphere(new THREE.Vector3(centerX, 4, centerZ), radius);
    for (const mesh of this.meshes.values()) mesh.boundingSphere = sphere.clone();
  }

  public isUnderground(pos: THREE.Vector3): boolean {
    if (this.currentMode !== 'extraction_smp') return false;
    const surf = this.getSmpSurfaceY(Math.round(pos.x), Math.round(pos.z));
    return pos.y < surf - 1.5;
  }

  public updateAtmosphere(
    playerPos: THREE.Vector3,
    hemiLight: THREE.HemisphereLight,
    keyLight: THREE.DirectionalLight,
    dt: number
  ): void {
    this.caveTorchLight.position.set(playerPos.x, playerPos.y + 1.2, playerPos.z);
    this.caveTorchLight.intensity = THREE.MathUtils.damp(
      this.caveTorchLight.intensity,
      playerPos.y < 2 ? 1.4 : 0,
      5.5,
      dt
    );
    this.caveTorchLight.visible = this.caveTorchLight.intensity > 0.01;

    const target = this.isUnderground(playerPos) ? 1 : 0;
    this.caveBlend = THREE.MathUtils.damp(this.caveBlend, target, 6.0, dt);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(DAY_SKY_COLOR).lerp(CAVE_SKY_COLOR, this.caveBlend);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(DAY_SKY_COLOR).lerp(CAVE_SKY_COLOR, this.caveBlend);
      this.scene.fog.near = THREE.MathUtils.lerp(18, 6, this.caveBlend);
      this.scene.fog.far = THREE.MathUtils.lerp(44, 24, this.caveBlend);
    }

    hemiLight.color.copy(DAY_HEMI_SKY).lerp(CAVE_HEMI_SKY, this.caveBlend);
    hemiLight.groundColor.copy(DAY_HEMI_GROUND).lerp(CAVE_HEMI_GROUND, this.caveBlend);
    hemiLight.intensity = THREE.MathUtils.lerp(1.05, 0.25, this.caveBlend);
    keyLight.intensity = THREE.MathUtils.lerp(1.55, 0.16, this.caveBlend);

    if (this.skyDomeMesh) {
      this.skyDomeMesh.position.set(playerPos.x, 0, playerPos.z);
      this.skyDomeMesh.visible = this.caveBlend < 0.72;
    }
    if (this.skyCloudsMesh) {
      this.skyCloudsMesh.position.set(playerPos.x, 0, playerPos.z);
      this.skyCloudsMesh.visible = this.currentMode === 'extraction_smp' && this.caveBlend < 0.72;
    }
  }

  private clearWorldLabels(): void {
    for (const lbl of this.worldLabels) {
      lbl.texture.dispose();
      (lbl.sprite.material as THREE.Material).dispose();
      this.group.remove(lbl.sprite);
    }
    this.worldLabels.length = 0;
  }

  private drawWorldLabelCanvas(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    texture: THREE.CanvasTexture,
    title: string,
    subtitle: string,
    accentHex: string
  ): void {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(10, 17, 30, 0.84)';
    ctx.beginPath();
    ctx.roundRect(10, 8, canvas.width - 20, canvas.height - 16, 14);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.fillStyle = accentHex;
    ctx.fillText(title, canvas.width / 2, 44);

    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(subtitle, canvas.width / 2, 78);
    texture.needsUpdate = true;
  }

  private addWorldLabel(
    x: number,
    y: number,
    z: number,
    title: string,
    subtitle: string,
    accentHex: string,
    kind: 'static' | 'moonstone' | 'base_gen' = 'static'
  ): void {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 102;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(2.8, 0.8, 1);
    this.drawWorldLabelCanvas(canvas, ctx, texture, title, subtitle, accentHex);
    this.group.add(sprite);
    this.worldLabels.push({ sprite, canvas, ctx, texture, kind, lastText: subtitle });
  }

  public updateBedwarsGeneratorLabels(baseSec: number, moonstoneSec: number): void {
    for (const lbl of this.worldLabels) {
      if (lbl.kind === 'moonstone') {
        const next = `Spawns in ${Math.max(0, Math.ceil(moonstoneSec))}s`;
        if (next !== lbl.lastText) {
          lbl.lastText = next;
          this.drawWorldLabelCanvas(lbl.canvas, lbl.ctx, lbl.texture, 'MOONSTONE GEN', next, '#7dd3fc');
        }
      } else if (lbl.kind === 'base_gen') {
        const next = `Iron/Gold · ${Math.max(0, Math.ceil(baseSec))}s`;
        if (next !== lbl.lastText) {
          lbl.lastText = next;
          this.drawWorldLabelCanvas(lbl.canvas, lbl.ctx, lbl.texture, 'BASE GEN', next, '#facc15');
        }
      }
    }
  }

  public rebuildWorld(
    mode: GameModeId,
    bedwarsOptions?: { queueSize?: BedwarsQueueSize; mapPreset?: BedwarsMapPreset; includeWaitingBox?: boolean }
  ): void {
    this.currentMode = mode;
    if (bedwarsOptions?.queueSize) this.bedwarsQueueSize = bedwarsOptions.queueSize;
    if (bedwarsOptions?.mapPreset) this.bedwarsMapPreset = bedwarsOptions.mapPreset;

    this.clearAllVoxels();
    this.clearWorldLabels();
    this.waitingBoxBlocks.length = 0;
    this.modifiedBlocks.clear();
    this.respawnQueue.length = 0;
    this.beds = [];
    this.protectorClaims = [];
    this.generatorPads = [];
    this.caveBlend = 0;
    if (this.skyCloudsMesh) {
      this.skyCloudsMesh.visible = mode === 'extraction_smp';
    }

    if (mode === 'extraction_smp') {
      this.worldBorder = 5000;
      this.updateInstancedBounds(0, 0, Math.SQRT2 * SMP_RADIUS + 20);
      this.vaultBeaconGroup.visible = true;
      this.streamCenterX = 0;
      this.streamCenterZ = 0;
      this.streamSmpWindow(0, 0);
    } else if (mode === 'bedwars') {
      this.worldBorder = 85;
      this.updateInstancedBounds(0, 8, 145);
      this.vaultBeaconGroup.visible = false;
      this.generateBedwarsMap(bedwarsOptions?.includeWaitingBox ?? false);
      this.flushInstanceUpdates();
    } else {
      this.worldBorder = 85;
      this.updateInstancedBounds(0, 8, 145);
      this.vaultBeaconGroup.visible = false;
      this.generateSkywarsMap();
      this.flushInstanceUpdates();
    }
  }

  public clearWaitingRoomBox(): void {
    if (this.waitingBoxBlocks.length === 0) return;
    for (const b of this.waitingBoxBlocks) {
      this.removeBlock(b.x, b.y, b.z, false);
    }
    this.waitingBoxBlocks.length = 0;
    this.flushInstanceUpdates();
  }

  private clearAllVoxels(): void {
    this.cellMap.clear();
    for (const [type, list] of this.instanceCoords.entries()) {
      list.length = 0;
      const inst = this.meshes.get(type);
      if (inst) {
        inst.count = 0;
        inst.instanceMatrix.needsUpdate = true;
      }
    }
    this.dirtyTypes.clear();
  }

  private getSmpClimate(x: number, z: number): SmpClimate {
    const key = this.key(x, 0, z);
    const cached = this.smpClimateCache.get(key);
    if (cached) return cached;

    const latitudeCooling = Math.min(
      0.38,
      Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 180) / 12_500
    );
    const temperature = THREE.MathUtils.clamp(
      0.58 + (smoothNoise2D(x, z, 260, 17) - 0.5) * 0.9 - latitudeCooling,
      0,
      1
    );
    const moisture = THREE.MathUtils.clamp(
      0.5 + (smoothNoise2D(x, z, 210, 29) - 0.5) * 0.95,
      0,
      1
    );
    const elevation =
      smoothNoise2D(x, z, 240, 41) * 0.58 +
      smoothNoise2D(x, z, 92, 43) * 0.28 +
      smoothNoise2D(x, z, 34, 47) * 0.14;
    const climate = { temperature, moisture, elevation };
    if (this.smpClimateCache.size >= MAX_TERRAIN_CACHE_ENTRIES) this.smpClimateCache.clear();
    this.smpClimateCache.set(key, climate);
    return climate;
  }

  public getSmpBiome(x: number, z: number): SmpBiome {
    const distance = Math.max(Math.abs(x), Math.abs(z));
    if (distance <= 22) return 'empty_grasslands';

    const { temperature, moisture, elevation } = this.getSmpClimate(x, z);
    if (elevation > 0.74) return 'mountains';
    if (elevation < 0.16 && moisture > 0.84 && temperature >= 0.24 && distance > 26) {
      return 'lake';
    }
    if (temperature < 0.24) return moisture > 0.48 ? 'snow_forest' : 'snowlands';
    if (temperature > 0.7 && moisture > 0.57) return 'jungle_forest';
    if (moisture > 0.68 && temperature < 0.6) return 'pine_forest';
    if (moisture > 0.61 && temperature >= 0.4 && temperature < 0.72) {
      return 'cherry_forest';
    }
    if (temperature > 0.34 && moisture > 0.34 && moisture <= 0.68) {
      return 'maple_forest';
    }
    return 'empty_grasslands';
  }

  public getSmpSurfaceY(x: number, z: number): number {
    const key = this.key(x, 0, z);
    const cached = this.smpSurfaceCache.get(key);
    if (cached !== undefined) return cached;

    const distance = Math.max(Math.abs(x), Math.abs(z));
    if (distance <= 16) return 0;
    const blend = smoothStep(16, 54, distance);
    const climate = this.getSmpClimate(x, z);
    const rolling =
      (smoothNoise2D(x, z, 42, 59) - 0.5) * 5.2 +
      (smoothNoise2D(x, z, 16, 61) - 0.5) * 1.6;
    const upland = (climate.elevation - 0.5) * 3.5;
    const mountainLift = Math.max(0, climate.elevation - 0.62) * 34;
    const rawHeight = 1.8 + rolling + upland + mountainLift;
    let surface = Math.max(0, Math.min(16, Math.round(rawHeight * blend)));
    if (this.getSmpBiome(x, z) === 'lake') surface = 0;

    if (this.smpSurfaceCache.size >= MAX_TERRAIN_CACHE_ENTRIES) this.smpSurfaceCache.clear();
    this.smpSurfaceCache.set(key, surface);
    return surface;
  }

  private isSmpShoreline(x: number, z: number, surfaceY: number): boolean {
    if (surfaceY > 1) return false;
    return (
      this.getSmpBiome(x + 1, z) === 'lake' ||
      this.getSmpBiome(x - 1, z) === 'lake' ||
      this.getSmpBiome(x, z + 1) === 'lake' ||
      this.getSmpBiome(x, z - 1) === 'lake'
    );
  }

  private isSmpCaveAir(x: number, y: number, z: number, surfaceY: number): boolean {
    if (Math.max(Math.abs(x), Math.abs(z)) <= 20) return false;
    if (y <= -12) return false; // Solid obsidian bottom
    if (y > surfaceY) return true;

    // Approachable starter cave shafts outside ±20 Safe Spawn
    const shaftA = (x - 24) * (x - 24) + (z - 24) * (z - 24) <= 6;
    const shaftB = (x + 24) * (x + 24) + (z + 24) * (z + 24) <= 6;
    if ((shaftA || shaftB) && y >= -10) return true;

    const caveField =
      Math.sin(x * 0.13) * Math.cos(z * 0.13) + Math.sin(y * 0.34 + x * 0.07) * 0.55;
    if (y <= surfaceY - 3 && caveField > 0.36) return true;
    if (y > surfaceY - 4 && caveField > 0.85) return true;
    return false;
  }

  private getSmpTreeBlock(x: number, y: number, z: number): BlockType | null {
    const cellX = Math.floor(x / TREE_CELL_SIZE);
    const cellZ = Math.floor(z / TREE_CELL_SIZE);
    for (let cx = cellX - 1; cx <= cellX + 1; cx++) {
      for (let cz = cellZ - 1; cz <= cellZ + 1; cz++) {
        const tx = cx * TREE_CELL_SIZE + 6 + (hashSeed(cx, 71, cz) > 0.5 ? 1 : 0);
        const tz = cz * TREE_CELL_SIZE + 6 + (hashSeed(cx, 73, cz) > 0.5 ? 1 : 0);
        if (Math.max(Math.abs(tx), Math.abs(tz)) <= 24) continue;

        const biome = this.getSmpBiome(tx, tz);
        const forest =
          biome === 'cherry_forest' ||
          biome === 'pine_forest' ||
          biome === 'maple_forest' ||
          biome === 'jungle_forest' ||
          biome === 'snow_forest';
        if (!forest) continue;

        const groundY = this.getSmpSurfaceY(tx, tz);
        const slope = Math.max(
          Math.abs(this.getSmpSurfaceY(tx + 1, tz) - groundY),
          Math.abs(this.getSmpSurfaceY(tx - 1, tz) - groundY),
          Math.abs(this.getSmpSurfaceY(tx, tz + 1) - groundY),
          Math.abs(this.getSmpSurfaceY(tx, tz - 1) - groundY)
        );
        if (slope > 2) continue;

        const dx = x - tx;
        const dz = z - tz;
        const dy = y - groundY;
        const trunkHeight =
          biome === 'pine_forest' || biome === 'snow_forest'
            ? 6
            : biome === 'jungle_forest'
              ? 7
              : biome === 'maple_forest'
                ? 5
                : 4;
        if (dx === 0 && dz === 0 && dy >= 1 && dy <= trunkHeight) {
          return BlockType.WOOD_TRUNK;
        }

        const ax = Math.abs(dx);
        const az = Math.abs(dz);
        if (biome === 'pine_forest' || biome === 'snow_forest') {
          if (dy < 2 || dy > trunkHeight + 1) continue;
          const tier = Math.floor((dy - 2) / 2);
          const radius = Math.max(1, 3 - tier);
          if (Math.max(ax, az) <= radius && (ax + az <= radius * 2 - 1 || dy === trunkHeight + 1)) {
            if (
              biome === 'snow_forest' &&
              (dy >= trunkHeight || Math.max(ax, az) === radius) &&
              hashSeed(x, y + 501, z) > 0.58
            ) {
              return BlockType.SNOW;
            }
            return BlockType.LEAVES;
          }
        } else if (biome === 'cherry_forest') {
          if (dy >= 3 && dy <= 5) {
            const radius = dy === 4 ? 3 : 2;
            if (Math.max(ax, az) <= radius && !(ax === radius && az === radius)) {
              return BlockType.LEAVES;
            }
          }
        } else if (biome === 'maple_forest') {
          if (dy >= 3 && dy <= 6) {
            const radius = dy === 4 || dy === 5 ? 3 : 2;
            if (Math.max(ax, az) <= radius && ax + az <= radius * 2) {
              return BlockType.LEAVES;
            }
          }
        } else if (biome === 'jungle_forest') {
          if (dy >= 6 && dy <= 9 && Math.max(ax, az) <= 3 && ax + az <= 5) {
            return BlockType.LEAVES;
          }
        }
      }
    }
    return null;
  }

  private getDeterministicSmpBlock(x: number, y: number, z: number): BlockType | null {
    if (Math.abs(x) > 5000 || Math.abs(z) > 5000) return null;

    const adx = Math.abs(x);
    const adz = Math.abs(z);
    if (adx <= 3 && adz <= 3 && y === 0 && x * x + z * z <= 10) {
      return BlockType.VAULT_PAD;
    }
    if (adx === 3 && adz === 3 && y >= 1 && y <= 3) {
      return BlockType.VAULT_PILLAR;
    }
    // ±20 Safe Spawn perimeter pillars
    if ((adx === 20 || adz === 20) && adx <= 20 && adz <= 20 && adx % 10 === 0 && adz % 10 === 0 && y >= 1 && y <= 2) {
      return BlockType.VAULT_PILLAR;
    }

    const surfaceY = this.getSmpSurfaceY(x, z);
    const biome = this.getSmpBiome(x, z);

    if (y > surfaceY) {
      if (biome === 'lake' && y <= 1) return BlockType.WATER;
      const treeBlock = this.getSmpTreeBlock(x, y, z);
      if (treeBlock) return treeBlock;
      if (y === surfaceY + 1) {
        const flowerRate =
          biome === 'cherry_forest' || biome === 'maple_forest'
            ? 0.08
            : biome === 'jungle_forest'
              ? 0.1
              : biome === 'pine_forest' || biome === 'snow_forest'
                ? 0.05
                : biome === 'empty_grasslands'
                  ? 0.065
                  : 0;
        if (flowerRate > 0 && hashSeed(x, 211, z) < flowerRate) {
          return BlockType.WILD_FLOWER;
        }
      }
      if (y === surfaceY + 1 && surfaceY >= 0 && Math.max(adx, adz) > 18) {
        const r = hashSeed(x, 77, z);
        if (r > 0.994) return BlockType.CRYSTAL_AMETHYST;
        if (r > 0.986) return BlockType.CRYSTAL_CYAN;
      }
      return null;
    }

    if (y === -12) return BlockType.OBSIDIAN;
    if (y === surfaceY) {
      if (biome === 'lake' || this.isSmpShoreline(x, z, surfaceY)) {
        return BlockType.SAND;
      }
      if (biome === 'snowlands' || biome === 'snow_forest') return BlockType.SNOW;
      if (biome === 'mountains') {
        return surfaceY >= 12 ? BlockType.SNOW : BlockType.STONE;
      }
      if (surfaceY < 0) return BlockType.DIRT;
      return BlockType.GRASS;
    }
    if (y >= surfaceY - 2) return BlockType.DIRT;
    if (y === surfaceY - 3) return BlockType.STONE;

    if (this.isSmpCaveAir(x, y, z, surfaceY)) {
      if (y === -11 && hashSeed(x, y, z) > 0.972) {
        const r = hashSeed(x + 3, y, z - 5);
        if (r > 0.84) return BlockType.CRYSTAL_VOID;
        if (r > 0.5) return BlockType.CRYSTAL_GOLD;
        return BlockType.CRYSTAL_AMETHYST;
      }
      return null;
    }

    // Layered Cave Ores: Coal -> Iron -> Gold -> Lapis -> Emerald -> Diamond -> Moonstone/Lunite
    if (y <= -9 && hashSeed(x, y + 11, z) > 0.968) return BlockType.MOONSTONE_ORE;
    if (y <= -7 && hashSeed(x, y + 19, z) > 0.96) return BlockType.DIAMOND_ORE;
    if (y <= -6 && hashSeed(x, y + 29, z) > 0.958) return BlockType.EMERALD_ORE;
    if (y <= -4 && hashSeed(x, y + 43, z) > 0.946) return BlockType.LAPIS_ORE;
    if (y <= -3 && hashSeed(x, y + 37, z) > 0.938) return BlockType.GOLD_ORE;
    if (y <= surfaceY - 3 && hashSeed(x, y + 53, z) > 0.915) return BlockType.IRON_ORE;
    if (y <= surfaceY - 2 && hashSeed(x, y + 67, z) > 0.895) return BlockType.COAL_ORE;

    return BlockType.STONE;
  }

  public getSmpSurfaceHeightAt(x: number, z: number): number {
    const ix = worldToVoxelIndex(x);
    const iz = worldToVoxelIndex(z);
    const surf = this.getSmpSurfaceY(ix, iz);
    for (let y = surf + 6; y >= -12; y--) {
      if (this.hasSolidBlock(ix, y, iz)) return y + 1;
    }
    return Math.max(0, surf) + 1;
  }

  public getGroundHeightAt(x: number, z: number): number | null {
    const ix = worldToVoxelIndex(x);
    const iz = worldToVoxelIndex(z);
    for (let y = 128; y >= SMP_MIN_Y; y--) {
      if (this.hasSolidBlock(ix, y, iz)) return y + 1;
    }
    return null;
  }

  public isGrassSurfaceAt(x: number, z: number): boolean {
    const groundHeight = this.getGroundHeightAt(x, z);
    if (groundHeight === null) return false;
    const ix = worldToVoxelIndex(x);
    const iz = worldToVoxelIndex(z);
    return this.getBlockTypeAt(ix, Math.floor(groundHeight - 0.01), iz) === BlockType.GRASS;
  }

  public findDarkCaveSpawns(cx: number, cz: number, count: number): THREE.Vector3[] {
    const results: THREE.Vector3[] = [];
    const ix = Math.round(cx);
    const iz = Math.round(cz);
    for (let attempt = 0; attempt < 260 && results.length < count; attempt++) {
      const rx = ix + Math.floor((Math.random() - 0.5) * 42);
      const rz = iz + Math.floor((Math.random() - 0.5) * 42);
      if (Math.max(Math.abs(rx), Math.abs(rz)) <= 21) continue;
      const surf = this.getSmpSurfaceY(rx, rz);
      for (let y = surf - 3; y >= -11; y--) {
        if (
          !this.hasBlock(rx, y, rz) &&
          !this.hasBlock(rx, y + 1, rz) &&
          this.hasBlock(rx, y - 1, rz)
        ) {
          results.push(new THREE.Vector3(rx + 0.5, y, rz + 0.5));
          break;
        }
      }
    }
    return results;
  }

  public maybeStreamSmp(playerX: number, playerZ: number): void {
    if (this.currentMode !== 'extraction_smp') return;
    const chunkX = Math.floor(playerX / SMP_CHUNK_SIZE) * SMP_CHUNK_SIZE;
    const chunkZ = Math.floor(playerZ / SMP_CHUNK_SIZE) * SMP_CHUNK_SIZE;
    if (chunkX !== this.streamCenterX || chunkZ !== this.streamCenterZ) {
      this.streamSmpWindow(chunkX, chunkZ, playerX, playerZ);
    }
  }

  public streamSmpWindow(cx: number, cz: number, playerX = cx + 0.5, playerZ = cz + 0.5): void {
    this.streamCenterX = Math.floor(cx / SMP_CHUNK_SIZE) * SMP_CHUNK_SIZE;
    this.streamCenterZ = Math.floor(cz / SMP_CHUNK_SIZE) * SMP_CHUNK_SIZE;
    this.updateInstancedBounds(playerX, playerZ, Math.SQRT2 * SMP_RADIUS + 20);

    const r = SMP_RADIUS;
    const minX = Math.floor(playerX) - r;
    const maxX = Math.floor(playerX) + r;
    const minZ = Math.floor(playerZ) - r;
    const maxZ = Math.floor(playerZ) + r;
    const grid = this.smpGrid;
    const strideX = SMP_Y_SPAN * SMP_SPAN;
    const strideY = SMP_SPAN;
    const candidateIndices: number[] = [];
    grid.fill(0);

    const addGeneratedBlock = (wx: number, wy: number, wz: number): void => {
      if (
        wx < minX ||
        wx > maxX ||
        wz < minZ ||
        wz > maxZ ||
        wy < SMP_MIN_Y ||
        wy > SMP_MAX_Y
      ) {
        return;
      }
      const type = this.getDeterministicSmpBlock(wx, wy, wz);
      if (type === null) return;
      const gx = wx - minX;
      const gy = wy - SMP_MIN_Y;
      const gz = wz - minZ;
      const idx = gx * strideX + gy * strideY + gz;
      if (grid[idx] === 0) {
        const existing = this.cellMap.get(this.key(wx, wy, wz));
        if (!existing || existing.type !== type) candidateIndices.push(idx);
      }
      grid[idx] = type;
    };

    for (let gx = 0; gx < SMP_SPAN; gx++) {
      const wx = minX + gx;
      for (let gz = 0; gz < SMP_SPAN; gz++) {
        const wz = minZ + gz;
        if (Math.abs(wx) > 5000 || Math.abs(wz) > 5000) {
          continue;
        }

        const surfaceY = this.getSmpSurfaceY(wx, wz);
        addGeneratedBlock(wx, surfaceY, wz);
        for (const [dxNeighbor, dzNeighbor] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const neighborSurfaceY = this.getSmpSurfaceY(wx + dxNeighbor, wz + dzNeighbor);
          for (let wy = neighborSurfaceY + 1; wy < surfaceY; wy++) {
            addGeneratedBlock(wx, wy, wz);
          }
        }

        for (let wy = surfaceY + 1; wy <= surfaceY + 9; wy++) {
          addGeneratedBlock(wx, wy, wz);
        }

        const adx = Math.abs(wx);
        const adz = Math.abs(wz);
        if (adx <= 3 && adz <= 3) {
          for (let wy = 0; wy <= 3; wy++) addGeneratedBlock(wx, wy, wz);
        }
        if (
          (adx === 20 || adz === 20) &&
          adx <= 20 &&
          adz <= 20 &&
          adx % 10 === 0 &&
          adz % 10 === 0
        ) {
          for (let wy = 1; wy <= 2; wy++) addGeneratedBlock(wx, wy, wz);
        }
      }
    }

    for (const [k, modType] of this.modifiedBlocks.entries()) {
      const c1 = k.indexOf(',');
      const c2 = k.indexOf(',', c1 + 1);
      const bx = Number(k.slice(0, c1));
      const by = Number(k.slice(c1 + 1, c2));
      const bz = Number(k.slice(c2 + 1));
      if (bx >= minX && bx <= maxX && bz >= minZ && bz <= maxZ && by >= SMP_MIN_Y && by <= SMP_MAX_Y) {
        const gx = bx - minX;
        const gy = by - SMP_MIN_Y;
        const gz = bz - minZ;
        const idx = gx * strideX + gy * strideY + gz;
        if (grid[idx] === 0 && modType !== null) candidateIndices.push(idx);
        grid[idx] = modType ?? 0;
      }
    }

    const isOpen = (x: number, y: number, z: number): boolean => {
      const modifiedType = this.modifiedBlocks.get(this.key(x, y, z));
      const type =
        modifiedType !== undefined ? modifiedType : this.getDeterministicSmpBlock(x, y, z);
      return type === null || type === BlockType.WATER;
    };

    candidateIndices.sort((a, b) => {
      const aX = Math.floor(a / strideX);
      const aRemainder = a - aX * strideX;
      const aZ = aRemainder % strideY;
      const bX = Math.floor(b / strideX);
      const bRemainder = b - bX * strideX;
      const bZ = bRemainder % strideY;
      const aDx = minX + aX + 0.5 - playerX;
      const aDz = minZ + aZ + 0.5 - playerZ;
      const bDx = minX + bX + 0.5 - playerX;
      const bDz = minZ + bZ + 0.5 - playerZ;
      return aDx * aDx + aDz * aDz - (bDx * bDx + bDz * bDz);
    });

    for (const idx of candidateIndices) {
      const t = grid[idx];
      if (t === 0) continue;
      const gx = Math.floor(idx / strideX);
      const remainder = idx - gx * strideX;
      const gy = Math.floor(remainder / strideY);
      const gz = remainder - gy * strideY;
      const wx = minX + gx;
      const wy = SMP_MIN_Y + gy;
      const wz = minZ + gz;

      const exposed =
        isOpen(wx + 1, wy, wz) ||
        isOpen(wx - 1, wy, wz) ||
        isOpen(wx, wy, wz + 1) ||
        isOpen(wx, wy, wz - 1) ||
        isOpen(wx, wy + 1, wz) ||
        isOpen(wx, wy - 1, wz);

      if (exposed) {
        const key = this.key(wx, wy, wz);
        const existing = this.cellMap.get(key);
        if (existing?.type === t) continue;
        if (existing) this.removeBlock(wx, wy, wz, false);
        this.pushInstanceOnly(wx, wy, wz, t as BlockType, this.modifiedBlocks.has(key));
      }
    }

    for (const [k, modType] of this.modifiedBlocks.entries()) {
      if (modType !== null) continue;
      const c1 = k.indexOf(',');
      const c2 = k.indexOf(',', c1 + 1);
      const bx = Number(k.slice(0, c1));
      const by = Number(k.slice(c1 + 1, c2));
      const bz = Number(k.slice(c2 + 1));
      if (bx >= minX && bx <= maxX && bz >= minZ && bz <= maxZ) {
        this.addDiggingNeighbors(bx, by, bz);
      }
    }

    for (const [k, t] of this.modifiedBlocks.entries()) {
      if (t === null) continue;
      if (this.cellMap.has(k)) continue;
      const c1 = k.indexOf(',');
      const c2 = k.indexOf(',', c1 + 1);
      const bx = Number(k.slice(0, c1));
      const by = Number(k.slice(c1 + 1, c2));
      const bz = Number(k.slice(c2 + 1));
      if (
        bx >= minX - 4 &&
        bx <= maxX + 4 &&
        bz >= minZ - 4 &&
        bz <= maxZ + 4
      ) {
        this.pushInstanceOnly(bx, by, bz, t, true);
      }
    }

    const purgeRadiusSq = SMP_PURGE_RADIUS * SMP_PURGE_RADIUS;
    for (const cell of this.cellMap.values()) {
      const dx = cell.x + 0.5 - playerX;
      const dz = cell.z + 0.5 - playerZ;
      if (dx * dx + dz * dz > purgeRadiusSq) {
        this.removeBlock(cell.x, cell.y, cell.z, false);
      }
    }

    this.flushInstanceUpdates();
  }

  private addDiggingNeighbors(x: number, y: number, z: number): void {
    if (this.currentMode !== 'extraction_smp') return;

    const ensureNeighbor = (nx: number, ny: number, nz: number, fillWithDirt: boolean): void => {
      if (
        Math.abs(nx) > this.worldBorder ||
        Math.abs(nz) > this.worldBorder ||
        ny < SMP_MIN_Y ||
        ny > SMP_MAX_Y
      ) {
        return;
      }

      const key = this.key(nx, ny, nz);
      if (this.cellMap.has(key)) return;
      const modifiedType = this.modifiedBlocks.get(key);
      if (modifiedType === null) return;
      const type =
        modifiedType !== undefined ? modifiedType : this.getDeterministicSmpBlock(nx, ny, nz);

      if (type !== null) {
        this.pushInstanceOnly(nx, ny, nz, type, modifiedType !== undefined);
      } else if (fillWithDirt) {
        this.modifiedBlocks.set(key, BlockType.DIRT);
        this.pushInstanceOnly(nx, ny, nz, BlockType.DIRT, false);
      }
    };

    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    ensureNeighbor(ix, iy - 1, iz, true);
    ensureNeighbor(ix, iy + 1, iz, false);

    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = ix + dx;
      const nz = iz + dz;
      const surfaceY = this.getSmpSurfaceY(nx, nz);
      ensureNeighbor(nx, iy, nz, iy <= surfaceY);
      ensureNeighbor(nx, iy - 1, nz, iy - 1 <= surfaceY);
    }
  }

  private pushInstanceOnly(
    ix: number,
    iy: number,
    iz: number,
    type: BlockType,
    isPlayerPlaced: boolean
  ): boolean {
    const inst = this.meshes.get(type);
    const list = this.instanceCoords.get(type);
    if (!inst || !list) return false;
    if (list.length >= MAX_INSTANCES[type]) return false;

    const k = this.key(ix, iy, iz);
    const idx = list.length;
    const cell: VoxelCell = { x: ix, y: iy, z: iz, type, instanceIndex: idx, isPlayerPlaced };
    list.push(cell);
    this.cellMap.set(k, cell);

    _pos.set(ix + 0.5, iy + 0.5, iz + 0.5);
    _mat4.compose(_pos, _quat, _unitScale);
    inst.setMatrixAt(idx, _mat4);
    const tint = this.getInstanceTint(type, ix, iz);
    if (tint !== null) {
      inst.setColorAt(idx, _instanceColor.setHex(tint));
    }
    inst.count = list.length;
    this.dirtyTypes.add(type);
    return true;
  }

  private getInstanceTint(type: BlockType, x: number, z: number): number | null {
    if (type !== BlockType.GRASS && type !== BlockType.WOOD_TRUNK &&
        type !== BlockType.LEAVES && type !== BlockType.WILD_FLOWER) {
      return null;
    }
    if (this.currentMode !== 'extraction_smp') return 0xffffff;

    const biome = this.getSmpBiome(x, z);
    const variation = hashSeed(x, type + 301, z);
    if (type === BlockType.GRASS) {
      if (biome === 'pine_forest') return 0x86a96e;
      if (biome === 'maple_forest') return 0xbfa56a;
      if (biome === 'jungle_forest') return 0x6ab85a;
      return 0xffffff;
    }
    if (type === BlockType.WOOD_TRUNK) {
      if (biome === 'cherry_forest') return 0x57403e;
      if (biome === 'pine_forest' || biome === 'snow_forest') return 0x73563c;
      if (biome === 'jungle_forest') return 0x64462e;
      return 0xffffff;
    }
    if (type === BlockType.LEAVES) {
      if (biome === 'cherry_forest') return variation > 0.5 ? 0xf9a8d4 : 0xf472b6;
      if (biome === 'pine_forest' || biome === 'snow_forest') {
        return variation > 0.5 ? 0x14532d : 0x166534;
      }
      if (biome === 'maple_forest') {
        return variation > 0.66 ? 0xea580c : variation > 0.33 ? 0xdc2626 : 0xf59e0b;
      }
      if (biome === 'jungle_forest') return variation > 0.5 ? 0x15803d : 0x22c55e;
      return 0xffffff;
    }

    const flowerChoice = hashSeed(x, 401, z);
    if (biome === 'cherry_forest') return flowerChoice > 0.5 ? 0xf9a8d4 : 0xffffff;
    if (biome === 'pine_forest') return flowerChoice > 0.5 ? 0x166534 : 0xf5c542;
    if (biome === 'maple_forest') return flowerChoice > 0.5 ? 0xf59e0b : 0xdc2626;
    if (biome === 'jungle_forest') return flowerChoice > 0.5 ? 0xf472b6 : 0xfacc15;
    if (biome === 'snow_forest' || biome === 'snowlands') return 0x93c5fd;
    return flowerChoice > 0.66 ? 0xf472b6 : flowerChoice > 0.33 ? 0xfacc15 : 0xffffff;
  }

  public getBlock(x: number, y: number, z: number): VoxelCell | undefined {
    return this.cellMap.get(this.key(x, y, z));
  }

  public hasBlock(x: number, y: number, z: number): boolean {
    const k = this.key(x, y, z);
    if (this.cellMap.has(k)) return true;
    if (this.currentMode === 'extraction_smp') {
      const mod = this.modifiedBlocks.get(k);
      if (mod !== undefined) return mod !== null;
      if (y >= SMP_MIN_Y && y <= SMP_MAX_Y) {
        return this.getDeterministicSmpBlock(x, y, z) !== null;
      }
    }
    return false;
  }

  public getBlockTypeAt(x: number, y: number, z: number): BlockType | null {
    const cell = this.cellMap.get(this.key(x, y, z));
    if (cell) return cell.type;
    if (this.currentMode === 'extraction_smp') {
      const k = this.key(x, y, z);
      const mod = this.modifiedBlocks.get(k);
      if (mod !== undefined) return mod;
      if (y >= SMP_MIN_Y && y <= SMP_MAX_Y) {
        return this.getDeterministicSmpBlock(x, y, z);
      }
    }
    return null;
  }

  public hasSolidBlock(x: number, y: number, z: number): boolean {
    const t = this.getBlockTypeAt(x, y, z);
    return t !== null && t !== BlockType.WATER && t !== BlockType.WILD_FLOWER;
  }

  public isWaterBlock(x: number, y: number, z: number): boolean {
    return this.getBlockTypeAt(x, y, z) === BlockType.WATER;
  }

  public setBlock(
    x: number,
    y: number,
    z: number,
    type: BlockType,
    isPlayerPlaced = false
  ): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (Math.abs(ix) > this.worldBorder || Math.abs(iz) > this.worldBorder) return false;

    const k = this.key(ix, iy, iz);
    if (this.cellMap.has(k)) {
      this.removeBlock(ix, iy, iz, false);
    }

    if (isPlayerPlaced && this.currentMode === 'extraction_smp') {
      this.modifiedBlocks.set(k, type);
    }

    const list = this.instanceCoords.get(type);
    if (list && list.length >= MAX_INSTANCES[type]) {
      const oldestIdx = list.findIndex((c) => c.isPlayerPlaced);
      if (oldestIdx !== -1) {
        const old = list[oldestIdx];
        this.removeBlock(old.x, old.y, old.z, false);
      } else {
        return false;
      }
    }

    const ok = this.pushInstanceOnly(ix, iy, iz, type, isPlayerPlaced);
    if (ok) this.flushInstanceUpdates();
    return ok;
  }

  public removeBlock(
    x: number,
    y: number,
    z: number,
    recordModification = true
  ): VoxelCell | undefined {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    const k = this.key(ix, iy, iz);
    const cell = this.cellMap.get(k);
    if (!cell) return undefined;

    if (recordModification && this.currentMode === 'extraction_smp') {
      this.modifiedBlocks.set(k, null);
    }

    const inst = this.meshes.get(cell.type);
    const list = this.instanceCoords.get(cell.type);
    if (!inst || !list) return undefined;

    const lastIdx = list.length - 1;
    const removeIdx = cell.instanceIndex;
    if (removeIdx !== lastIdx) {
      const moved = list[lastIdx];
      list[removeIdx] = moved;
      moved.instanceIndex = removeIdx;
      _pos.set(moved.x + 0.5, moved.y + 0.5, moved.z + 0.5);
      _mat4.compose(_pos, _quat, _unitScale);
      inst.setMatrixAt(removeIdx, _mat4);
      if (inst.instanceColor) {
        inst.getColorAt(lastIdx, _instanceColor);
        inst.setColorAt(removeIdx, _instanceColor);
      }
    }

    list.pop();
    this.cellMap.delete(k);
    inst.count = list.length;
    this.dirtyTypes.add(cell.type);
    return cell;
  }

  public breakBlockCompletely(x: number, y: number, z: number): VoxelCell | undefined {
    const cell = this.getBlock(x, y, z);
    if (!cell) return undefined;
    if (
      cell.type === BlockType.VAULT_PAD ||
      cell.type === BlockType.VAULT_PILLAR ||
      cell.type === BlockType.GENERATOR_PAD
    ) {
      return undefined;
    }

    const removed = this.removeBlock(x, y, z, true);
    if (!removed) return undefined;

    this.addDiggingNeighbors(removed.x, removed.y, removed.z);

    if (CRYSTAL_DATA[removed.type]) {
      this.respawnQueue.push({
        x: removed.x,
        y: removed.y,
        z: removed.z,
        type: removed.type,
        timer: 10.0 * this.crystalRespawnMultiplier,
      });
    } else if (removed.type === BlockType.WOOD_TRUNK || removed.type === BlockType.LEAVES) {
      this.respawnQueue.push({
        x: removed.x,
        y: removed.y,
        z: removed.z,
        type: removed.type,
        timer: 18.0,
      });
    }

    if (removed.type === BlockType.BED_BLOCK) {
      for (const b of this.beds) {
        if (b.x === removed.x && b.y === removed.y && b.z === removed.z) {
          b.alive = false;
        }
      }
    }

    if (removed.type === BlockType.PROTECTOR) {
      this.protectorClaims = this.protectorClaims.filter(
        (c) => !(c.x === removed.x && c.y === removed.y && c.z === removed.z)
      );
    }

    this.flushInstanceUpdates();
    return removed;
  }

  public getCrystalsNear(cx: number, cy: number, cz: number, radius: number): VoxelCell[] {
    const found: VoxelCell[] = [];
    const r = Math.ceil(radius);
    const r2 = radius * radius;
    for (let x = Math.floor(cx - r); x <= Math.floor(cx + r); x++) {
      for (let y = Math.floor(cy - r); y <= Math.floor(cy + r); y++) {
        for (let z = Math.floor(cz - r); z <= Math.floor(cz + r); z++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const dz = z + 0.5 - cz;
          if (dx * dx + dy * dy + dz * dz <= r2) {
            const cell = this.getBlock(x, y, z);
            if (cell && CRYSTAL_DATA[cell.type]) found.push(cell);
          }
        }
      }
    }
    return found;
  }

  public flushInstanceUpdates(): void {
    if (this.dirtyTypes.size === 0) return;
    for (const type of this.dirtyTypes) {
      const inst = this.meshes.get(type);
      if (inst) {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      }
    }
    this.dirtyTypes.clear();
  }

  public update(dt: number, elapsed: number): void {
    if (this.vaultBeaconGroup.visible) {
      if (this.vaultCoreMesh) {
        this.vaultCoreMesh.rotation.y = elapsed * 1.1;
        this.vaultCoreMesh.position.y = 3.2 + Math.sin(elapsed * 2.2) * 0.25;
      }
      if (this.vaultRingMesh) {
        this.vaultRingMesh.rotation.z = elapsed * 0.7;
        this.vaultRingMesh.rotation.x = Math.sin(elapsed * 0.8) * 0.35;
      }
      if (this.vaultRingOuterMesh) {
        this.vaultRingOuterMesh.rotation.y = -elapsed * 0.5;
        this.vaultRingOuterMesh.rotation.z = Math.cos(elapsed * 0.6) * 0.25;
      }
    }

    if (this.respawnQueue.length > 0) {
      let spawned = false;
      for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
        this.respawnQueue[i].timer -= dt;
        if (this.respawnQueue[i].timer <= 0) {
          const entry = this.respawnQueue[i];
          if (!this.hasBlock(entry.x, entry.y, entry.z)) {
            this.modifiedBlocks.delete(this.key(entry.x, entry.y, entry.z));
            this.pushInstanceOnly(entry.x, entry.y, entry.z, entry.type, false);
            spawned = true;
          }
          this.respawnQueue.splice(i, 1);
        }
      }
      if (spawned) this.flushInstanceUpdates();
    }

    if (this.skyCloudsMesh) {
      this.skyCloudsMesh.rotation.y = elapsed * 0.008;
    }
  }

  public isInSafeVault(pos: THREE.Vector3): boolean {
    if (this.currentMode !== 'extraction_smp') return false;
    const dx = pos.x - this.vaultCenter.x;
    const dz = pos.z - this.vaultCenter.z;
    return dx * dx + dz * dz <= this.vaultRadius * this.vaultRadius && pos.y >= 0 && pos.y <= 5.5;
  }

  public isInSafeSpawnZone(pos: THREE.Vector3): boolean {
    if (this.currentMode !== 'extraction_smp') return false;
    return Math.abs(pos.x) <= 20 && Math.abs(pos.z) <= 20;
  }

  public raycastVoxel(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number
  ): VoxelRaycastHit | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const dx = direction.x;
    const dy = direction.y;
    const dz = direction.z;

    const stepX = dx >= 0 ? 1 : -1;
    const stepY = dy >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;

    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

    let tMaxX = dx !== 0 ? (dx > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX : 1e9;
    let tMaxY = dy !== 0 ? (dy > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY : 1e9;
    let tMaxZ = dz !== 0 ? (dz > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ : 1e9;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 48; i++) {
      let cell = this.getBlock(x, y, z);
      if (!cell && i > 0 && this.hasBlock(x, y, z)) {
        const mod = this.modifiedBlocks.get(this.key(x, y, z));
        const fallbackType =
          mod !== undefined && mod !== null
            ? mod
            : this.currentMode === 'extraction_smp'
              ? this.getDeterministicSmpBlock(x, y, z)
              : null;
        if (fallbackType !== null) {
          this.pushInstanceOnly(x, y, z, fallbackType, mod !== undefined);
          this.flushInstanceUpdates();
          cell = this.getBlock(x, y, z);
        }
      }
      if (cell && cell.type !== BlockType.WATER && (dist > 0 || i > 0)) {
        return { x, y, z, nx, ny, nz, distance: dist, cell };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX;
          if (dist > maxDistance) break;
          x += stepX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          dist = tMaxZ;
          if (dist > maxDistance) break;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY;
          if (dist > maxDistance) break;
          y += stepY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          dist = tMaxZ;
          if (dist > maxDistance) break;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }
    }

    return null;
  }

  private generateBedwarsMap(includeWaitingBox = false): void {
    const eightTeams = this.bedwarsQueueSize === 'solos' || this.bedwarsQueueSize === 'duos';
    const preset = this.bedwarsMapPreset;
    const baseTop =
      preset === 'obsidian_spire'
        ? BlockType.STONE
        : preset === 'crystal_bridges'
          ? BlockType.GRASS
          : BlockType.GRASS;
    const baseUnder =
      preset === 'obsidian_spire' ? BlockType.OBSIDIAN : BlockType.STONE;

    const fourBases: Array<{
      team: BedTeamName;
      colorHex: string;
      x: number;
      z: number;
      wool: BlockType;
      dx: number;
      dz: number;
    }> = [
      { team: 'Blue', colorHex: '#3b82f6', x: 0, z: 28, wool: BlockType.WOOL_BLUE, dx: 0, dz: -1 },
      { team: 'Red', colorHex: '#ef4444', x: 0, z: -28, wool: BlockType.WOOL_RED, dx: 0, dz: 1 },
      { team: 'Green', colorHex: '#22c55e', x: 28, z: 0, wool: BlockType.WOOL_GREEN, dx: -1, dz: 0 },
      { team: 'Yellow', colorHex: '#eab308', x: -28, z: 0, wool: BlockType.WOOL_YELLOW, dx: 1, dz: 0 },
    ];

    const extraBases: Array<{
      team: BedTeamName;
      colorHex: string;
      x: number;
      z: number;
      wool: BlockType;
      dx: number;
      dz: number;
    }> = [
      { team: 'Aqua', colorHex: '#06b6d4', x: 22, z: 22, wool: BlockType.WOOL_AQUA, dx: -1, dz: -1 },
      { team: 'Pink', colorHex: '#ec4899', x: -22, z: -22, wool: BlockType.WOOL_PINK, dx: 1, dz: 1 },
      { team: 'White', colorHex: '#e2e8f0', x: 22, z: -22, wool: BlockType.WOOL_WHITE, dx: -1, dz: 1 },
      { team: 'Orange', colorHex: '#f97316', x: -22, z: 22, wool: BlockType.WOOL_ORANGE, dx: 1, dz: -1 },
    ];

    const activeBases = eightTeams ? [...fourBases, ...extraBases] : fourBases;

    for (const b of activeBases) {
      // Layered tapered sky island + wool trim
      this.buildIsland(b.x, 2, b.z, 5, 4, baseTop, baseUnder);
      for (let ox = -3; ox <= 3; ox++) {
        for (let oz = -3; oz <= 3; oz++) {
          if (Math.abs(ox) === 3 || Math.abs(oz) === 3) {
            this.setInstancedBlockSilent(b.x + ox, 2, b.z + oz, b.wool);
          }
        }
      }

      // Small decorative stone arch behind base
      const ax = b.x - b.dx * 4;
      const az = b.z - b.dz * 4;
      const px = b.dz !== 0 ? 0 : 1;
      const pz = b.dx !== 0 ? 0 : 1;
      for (let h = 3; h <= 5; h++) {
        this.setInstancedBlockSilent(ax - px * 2, h, az - pz * 2, BlockType.STONE);
        this.setInstancedBlockSilent(ax + px * 2, h, az + pz * 2, BlockType.STONE);
      }
      for (let s = -2; s <= 2; s++) {
        this.setInstancedBlockSilent(ax + px * s, 6, az + pz * s, b.wool);
      }

      const bedX = b.x - b.dx * 2;
      const bedZ = b.z - b.dz * 2;
      const genX = b.x - b.dx * 3;
      const genZ = b.z - b.dz * 3;

      this.setInstancedBlockSilent(bedX, 3, bedZ, BlockType.BED_BLOCK);
      this.setInstancedBlockSilent(genX, 3, genZ, BlockType.GENERATOR_PAD);

      this.beds.push({
        team: b.team,
        colorHex: b.colorHex,
        x: bedX,
        y: 3,
        z: bedZ,
        alive: true,
      });
      this.generatorPads.push({ x: genX, y: 3, z: genZ, kind: 'base' });

      if (b.team === 'Blue') {
        const shopX = b.x - 3;
        const shopZ = b.z;
        const upgX = b.x + 3;
        const upgZ = b.z;
        this.setInstancedBlockSilent(shopX, 3, shopZ, BlockType.WORKBENCH);
        this.setInstancedBlockSilent(upgX, 3, upgZ, BlockType.PROTECTOR);
        this.addWorldLabel(genX + 0.5, 5.1, genZ + 0.5, 'BASE GEN', 'Iron/Gold · 2s', '#facc15', 'base_gen');
        this.addWorldLabel(shopX + 0.5, 5.1, shopZ + 0.5, 'ITEMS SHOP', 'Press B / E', '#34d399', 'static');
        this.addWorldLabel(upgX + 0.5, 5.1, upgZ + 0.5, 'UPGRADES SHOP', 'Team Perks (B)', '#38bdf8', 'static');
      }
    }

    // Layered Center Island + Moonstone Generator
    this.buildIsland(
      0,
      3,
      0,
      7,
      5,
      preset === 'obsidian_spire' ? BlockType.OBSIDIAN : BlockType.STONE,
      BlockType.OBSIDIAN
    );
    this.setInstancedBlockSilent(0, 4, 0, BlockType.GENERATOR_PAD);
    this.setInstancedBlockSilent(2, 4, 2, BlockType.CRYSTAL_CYAN);
    this.setInstancedBlockSilent(-2, 4, -2, BlockType.CRYSTAL_CYAN);
    this.setInstancedBlockSilent(2, 4, -2, BlockType.CRYSTAL_GOLD);
    this.setInstancedBlockSilent(-2, 4, 2, BlockType.CRYSTAL_GOLD);
    this.generatorPads.push({ x: 0, y: 4, z: 0, kind: 'center' });
    this.addWorldLabel(0.5, 6.4, 0.5, 'MOONSTONE GEN', 'Spawns in 18s', '#7dd3fc', 'moonstone');

    // Intermediate Diamond & Moonstone Sub-Islands
    const mids = [
      [14, -14],
      [-14, 14],
      [14, 14],
      [-14, -14],
    ];
    for (const [mx, mz] of mids) {
      this.buildIsland(
        mx,
        2,
        mz,
        3,
        3,
        preset === 'crystal_bridges' ? BlockType.CRYSTAL_AMETHYST : BlockType.GRASS,
        BlockType.STONE
      );
      this.setInstancedBlockSilent(mx, 3, mz, BlockType.GENERATOR_PAD);
      this.setInstancedBlockSilent(mx + 1, 3, mz, BlockType.CRYSTAL_AMETHYST);
      this.generatorPads.push({ x: mx, y: 3, z: mz, kind: 'diamond' });
      this.addWorldLabel(mx + 0.5, 5.2, mz + 0.5, 'DIAMOND GEN', 'Tier II Ores', '#22d3ee', 'static');
    }

    // Floating Pre-Match Waiting Sky-Lobby above map (removed cleanly on match start)
    if (includeWaitingBox) {
      const waitY = 27;
      for (let x = -5; x <= 5; x++) {
        for (let z = -5; z <= 5; z++) {
          const isBorder = Math.abs(x) === 5 || Math.abs(z) === 5;
          const pad =
            x < -1 && z < -1
              ? BlockType.WOOL_RED
              : x > 1 && z < -1
                ? BlockType.WOOL_GREEN
                : x < -1 && z > 1
                  ? BlockType.WOOL_YELLOW
                  : x > 1 && z > 1
                    ? BlockType.WOOL_BLUE
                    : isBorder
                      ? BlockType.ICE
                      : BlockType.STONE;
          this.setInstancedBlockSilent(x, waitY, z, pad);
          this.waitingBoxBlocks.push({ x, y: waitY, z });
          if (isBorder && (Math.abs(x) + Math.abs(z)) % 2 === 0) {
            this.setInstancedBlockSilent(x, waitY + 1, z, BlockType.ICE);
            this.waitingBoxBlocks.push({ x, y: waitY + 1, z });
          }
        }
      }
    }
  }

  private setInstancedBlockSilent(x: number, y: number, z: number, type: BlockType): void {
    const k = this.key(x, y, z);
    if (this.cellMap.has(k)) {
      this.removeBlock(x, y, z, false);
    }
    this.pushInstanceOnly(x, y, z, type, false);
  }

  private generateSkywarsMap(): void {
    const ringRadius = 23;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const ix = Math.round(Math.cos(angle) * ringRadius);
      const iz = Math.round(Math.sin(angle) * ringRadius);
      this.buildIsland(ix, 2, iz, 4, 3, BlockType.GRASS, BlockType.STONE);
      this.pushInstanceOnly(ix, 3, iz + 1, BlockType.LOOT_CHEST, false);
      this.pushInstanceOnly(ix + 1, 3, iz, BlockType.LOOT_CHEST, false);
      this.buildTree(ix - 2, 3, iz - 1);
    }

    this.buildIsland(0, 2, 0, 7, 4, BlockType.STONE, BlockType.OBSIDIAN);
    this.pushInstanceOnly(2, 3, 0, BlockType.LOOT_CHEST, false);
    this.pushInstanceOnly(-2, 3, 0, BlockType.LOOT_CHEST, false);
    this.pushInstanceOnly(0, 3, 2, BlockType.LOOT_CHEST, false);
    this.pushInstanceOnly(0, 3, -2, BlockType.LOOT_CHEST, false);
    this.pushInstanceOnly(0, 3, 0, BlockType.CRYSTAL_VOID, false);
    this.pushInstanceOnly(3, 3, 3, BlockType.CRYSTAL_GOLD, false);
    this.pushInstanceOnly(-3, 3, -3, BlockType.CRYSTAL_GOLD, false);
  }

  private buildSquarePlatform(
    cx: number,
    topY: number,
    cz: number,
    halfSize: number,
    depth: number,
    topType: BlockType,
    subType: BlockType
  ): void {
    for (let dy = 0; dy >= -depth; dy--) {
      const shrink = Math.abs(dy);
      const lim = Math.max(1, halfSize - shrink);
      for (let dx = -lim; dx <= lim; dx++) {
        for (let dz = -lim; dz <= lim; dz++) {
          this.pushInstanceOnly(cx + dx, topY + dy, cz + dz, dy === 0 ? topType : subType, false);
        }
      }
    }
  }

  private buildIsland(
    cx: number,
    topY: number,
    cz: number,
    radius: number,
    depth: number,
    topType: BlockType,
    subType: BlockType
  ): void {
    for (let dy = 0; dy >= -depth; dy--) {
      const layerRadius = Math.max(1.5, radius - Math.abs(dy) * 1.45);
      const r2 = layerRadius * layerRadius;
      const limit = Math.ceil(layerRadius);
      for (let dx = -limit; dx <= limit; dx++) {
        for (let dz = -limit; dz <= limit; dz++) {
          const dist2 = dx * dx + dz * dz;
          const jitter = hashSeed(cx + dx, topY + dy, cz + dz) * 1.4;
          if (dist2 <= r2 - (dy < 0 ? jitter : 0)) {
            this.pushInstanceOnly(cx + dx, topY + dy, cz + dz, dy === 0 ? topType : subType, false);
          }
        }
      }
    }
  }

  private buildTree(x: number, baseY: number, z: number): void {
    for (let h = 0; h < 3; h++) {
      this.pushInstanceOnly(x, baseY + h, z, BlockType.WOOD_TRUNK, false);
    }
    for (let lx = -1; lx <= 1; lx++) {
      for (let lz = -1; lz <= 1; lz++) {
        this.pushInstanceOnly(x + lx, baseY + 3, z + lz, BlockType.LEAVES, false);
        if (Math.abs(lx) + Math.abs(lz) <= 1) {
          this.pushInstanceOnly(x + lx, baseY + 4, z + lz, BlockType.LEAVES, false);
        }
      }
    }
  }

  private buildVaultBeacon(): void {
    this.vaultBeaconGroup.position.set(0.5, 0.5, 0.5);

    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.35, 0.35, 8),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
    );
    baseMesh.position.y = 0.68;
    this.vaultBeaconGroup.add(baseMesh);

    const emeraldGlow = new THREE.MeshLambertMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.1,
    });
    const trimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.12, 8), emeraldGlow);
    trimMesh.position.y = 0.92;
    this.vaultBeaconGroup.add(trimMesh);

    this.vaultCoreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.58, 0),
      new THREE.MeshLambertMaterial({
        color: 0x6ee7b7,
        emissive: 0x059669,
        emissiveIntensity: 0.9,
      })
    );
    this.vaultCoreMesh.position.y = 3.2;
    this.vaultBeaconGroup.add(this.vaultCoreMesh);

    this.vaultRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.055, 6, 18),
      new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4 })
    );
    this.vaultRingMesh.position.y = 3.2;
    this.vaultBeaconGroup.add(this.vaultRingMesh);

    this.vaultRingOuterMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.045, 6, 20),
      emeraldGlow
    );
    this.vaultRingOuterMesh.position.y = 3.2;
    this.vaultBeaconGroup.add(this.vaultRingOuterMesh);

    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 24, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamMesh.position.y = 13;
    this.vaultBeaconGroup.add(beamMesh);
  }

  private buildSkyClouds(): void {
    const count = 24;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    this.skyCloudsMesh = new THREE.InstancedMesh(geo, mat, count);
    this.skyCloudsMesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + hashSeed(i, 1, 2) * 0.4;
      const dist = 28 + hashSeed(i, 3, 4) * 34;
      const y = 17 + hashSeed(i, 5, 6) * 11;
      _pos.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      _cloudScale.set(
        4.2 + hashSeed(i, 7, 8) * 5.5,
        0.85 + hashSeed(i, 9, 10) * 0.9,
        3.2 + hashSeed(i, 11, 12) * 4.5
      );
      _mat4.compose(_pos, _quat, _cloudScale);
      this.skyCloudsMesh.setMatrixAt(i, _mat4);
    }
    this.skyCloudsMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.skyCloudsMesh);
  }

  public dispose(): void {
    this.clearWorldLabels();
    this.sharedBoxGeo.dispose();
    this.selectionBox.geometry.dispose();
    (this.selectionBox.material as THREE.Material).dispose();
    this.bridgePreviewMesh.geometry.dispose();
    (this.bridgePreviewMesh.material as THREE.Material).dispose();
    if (this.skyDomeMesh) {
      this.skyDomeMesh.geometry.dispose();
      (this.skyDomeMesh.material as THREE.Material).dispose();
      this.skyDomeTex.dispose();
    }
    for (const mat of this.materials.values()) {
      if (Array.isArray(mat)) {
        for (const m of mat) {
          m.map?.dispose();
          m.dispose();
        }
      } else {
        mat.map?.dispose();
        mat.dispose();
      }
    }
    if (this.skyCloudsMesh) {
      this.skyCloudsMesh.geometry.dispose();
      (this.skyCloudsMesh.material as THREE.Material).dispose();
    }
    this.scene.remove(this.group);
  }
}
