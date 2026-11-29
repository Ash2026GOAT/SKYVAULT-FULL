import * as THREE from 'three';
import {
  BedState,
  BedTeamName,
  BedwarsMapPreset,
  BedwarsQueueSize,
  BedwarsRole,
  BedwarsUpgradeState,
  GameModeId,
  LobbyRiskRule,
  ProtectorClaim,
} from './GameModes';
import {
  applyDirectionalKnockback,
  PlayerPhysicsState,
  respawnPlayerForMode,
  stepMobPhysics,
} from './Physics';
import {
  BLOCK_DISPLAY_NAMES,
  BLOCK_DROP_COLORS,
  BlockType,
  CRYSTAL_DATA,
  getMineDuration,
  VoxelWorld,
} from './VoxelWorld';
import { MobSystem } from './MobSystem';
import type { OriginalMob } from './MobSystem';

export const VOID_KATANA_COST = 50_000_000_000; // 50B

const PICKAXE_REQUIRED_BLOCKS = new Set<BlockType>([
  BlockType.STONE,
  BlockType.BLAST_STONE,
  BlockType.COAL_ORE,
  BlockType.IRON_ORE,
  BlockType.GOLD_ORE,
  BlockType.DIAMOND_ORE,
  BlockType.EMERALD_ORE,
  BlockType.LAPIS_ORE,
  BlockType.MOONSTONE_ORE,
]);

const MOONSTONE_SILK_BLOCKS = new Set(PICKAXE_REQUIRED_BLOCKS);

export type CostumeId = 'sky_striker' | 'emerald_warden' | 'void_sovereign';
export type WeaponClass =
  | 'sword'
  | 'knight_sword'
  | 'club'
  | 'dagger'
  | 'spear'
  | 'mace'
  | 'boomerang'
  | 'whip'
  | 'bow'
  | 'crossbow';

export type ArrowType = 'standard' | 'haste' | 'double_jump' | 'healing';
export type GearTier = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Wood, Stone, Iron, Gold, Diamond, Moonstone, Mythic Void
export type ArmorSlotKey = 'helmet' | 'chestplate' | 'gauntlets' | 'leggings' | 'boots';
export type ArmorState = Record<ArmorSlotKey, number>; // -1 = none, 0..6 = GearTier

export const TIER_NAMES = [
  'Wood',
  'Stone',
  'Iron',
  'Gold',
  'Diamond',
  'Moonstone',
  'Mythic Void',
] as const;

export const TIER_COLORS = [
  '#b45309',
  '#94a3b8',
  '#e2e8f0',
  '#facc15',
  '#22d3ee',
  '#7dd3fc',
  '#a855f7',
] as const;

export const TIER_SPEED_MULT = [1.5, 2.2, 3.2, 4.5, 5.8, 7.0, 8.0] as const;
export const TIER_DAMAGE_SCALE = [0.35, 0.5, 0.65, 0.8, 1.0, 1.25, 1.55] as const;

export const WEAPON_META: Record<
  WeaponClass,
  {
    name: string;
    shortName: string;
    diamondDamage: number;
    cooldown: number;
    range: number;
    kb: number;
    desc: string;
    isRanged?: boolean;
  }
> = {
  sword: { name: 'Sword', shortName: 'Sword', diamondDamage: 40, cooldown: 0.3, range: 4.0, kb: 8.5, desc: 'Balanced 3-Hit Combo (40)' },
  knight_sword: { name: 'Knight Sword', shortName: 'Knight', diamondDamage: 48, cooldown: 0.34, range: 4.3, kb: 10.5, desc: 'Heavy Chivalry Blade (48)' },
  club: { name: 'Club', shortName: 'Club', diamondDamage: 40, cooldown: 0.42, range: 3.7, kb: 12.5, desc: 'Heavy Smash + Stun (40)' },
  dagger: { name: 'Dagger', shortName: 'Dagger', diamondDamage: 36, cooldown: 0.18, range: 3.4, kb: 6.0, desc: 'Rapid Fast Hit (36)' },
  spear: { name: 'Spear', shortName: 'Spear', diamondDamage: 32, cooldown: 0.34, range: 5.6, kb: 9.0, desc: 'Long Reach + Lunge (32)' },
  mace: { name: 'Mace', shortName: 'Mace', diamondDamage: 20, cooldown: 0.44, range: 3.8, kb: 17.5, desc: 'Mega Knockback + AoE (20)' },
  boomerang: { name: 'Boomerang', shortName: 'Boom', diamondDamage: 20, cooldown: 0.48, range: 3.6, kb: 9.0, desc: 'Returning Throw (20)', isRanged: true },
  whip: { name: 'Whip', shortName: 'Whip', diamondDamage: 17, cooldown: 0.25, range: 5.2, kb: 7.5, desc: 'Long Lash Snap (17)' },
  bow: { name: 'Bow', shortName: 'Bow', diamondDamage: 62, cooldown: 0.52, range: 3.6, kb: 10.0, desc: 'High-Power Arrows (62)', isRanged: true },
  crossbow: { name: 'Crossbow', shortName: 'XBow', diamondDamage: 68, cooldown: 0.62, range: 3.6, kb: 11.5, desc: 'Precision Bolt (68)', isRanged: true },
};

export const ARROW_META: Record<ArrowType, { name: string; color: string; hex: number }> = {
  standard: { name: 'Standard Arrow', color: '#e2e8f0', hex: 0xe2e8f0 },
  haste: { name: 'Haste Arrow', color: '#facc15', hex: 0xfacc15 },
  double_jump: { name: 'Double Jump Arrow', color: '#38bdf8', hex: 0x38bdf8 },
  healing: { name: 'Healing Arrow', color: '#34d399', hex: 0x34d399 },
};

export type MaterialId =
  | 'wood_log'
  | 'plank'
  | 'stick'
  | 'workbench'
  | 'stone'
  | 'coal_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'iron_ingot'
  | 'gold_ingot'
  | 'lapis_ore'
  | 'emerald_ore'
  | 'diamond_ore'
  | 'moonstone_ore'
  | 'moonstone_bar'
  | 'cyan'
  | 'amethyst'
  | 'gold_core'
  | 'void_crystal'
  | 'obsidian'
  | 'protector'
  | 'shadow_essence'
  | 'bone'
  | 'fur'
  | 'golem_eye'
  | 'raider_steel'
  | 'knight_fragment'
  | 'arrow'
  | 'moonstone_orb'
  | 'fireball'
  | 'iceball'
  | 'ice_bridge'
  | 'blast_stone'
  | 'wool_blue'
  | 'wool_white'
  | 'raw_mutton'
  | 'leather'
  | 'raw_beef'
  | 'feather'
  | 'raw_poultry'
  | 'moonstone_shard'
  | 'apple'
  | 'bread'
  | 'bowl_of_rice'
  | 'potion_haste'
  | 'potion_double_jump'
  | 'potion_defense'
  | 'potion_healing'
  | 'crafted_goods';

export type SurvivalInventory = Record<MaterialId, number>;

const MOONSTONE_SILK_MATERIALS: Partial<Record<BlockType, MaterialId>> = {
  [BlockType.STONE]: 'stone',
  [BlockType.BLAST_STONE]: 'blast_stone',
  [BlockType.COAL_ORE]: 'coal_ore',
  [BlockType.IRON_ORE]: 'iron_ore',
  [BlockType.GOLD_ORE]: 'gold_ore',
  [BlockType.DIAMOND_ORE]: 'diamond_ore',
  [BlockType.EMERALD_ORE]: 'emerald_ore',
  [BlockType.LAPIS_ORE]: 'lapis_ore',
  [BlockType.MOONSTONE_ORE]: 'moonstone_ore',
};

export interface MaterialMeta {
  id: MaterialId;
  name: string;
  shortName: string;
  sellPrice: number;
  color: string;
  blockType?: BlockType;
  isConsumable?: boolean;
  isThrowable?: boolean;
  category: 'resource' | 'ore' | 'monster' | 'crafted' | 'consumable';
}

export const MATERIAL_META: Record<MaterialId, MaterialMeta> = {
  wood_log: { id: 'wood_log', name: 'Oak Wood Log', shortName: 'Log', sellPrice: 45, color: '#734b30', blockType: BlockType.WOOD_TRUNK, category: 'resource' },
  plank: { id: 'plank', name: 'Wood Planks', shortName: 'Plank', sellPrice: 18, color: '#b87d45', blockType: BlockType.OAK_PLANK, category: 'crafted' },
  stick: { id: 'stick', name: 'Wood Sticks', shortName: 'Stick', sellPrice: 12, color: '#a16207', category: 'crafted' },
  workbench: { id: 'workbench', name: 'Workbench', shortName: 'Bench', sellPrice: 120, color: '#c88d52', blockType: BlockType.WORKBENCH, category: 'crafted' },
  stone: { id: 'stone', name: 'Stone', shortName: 'Stone', sellPrice: 30, color: '#64748b', blockType: BlockType.STONE, category: 'resource' },
  coal_ore: { id: 'coal_ore', name: 'Coal Ore', shortName: 'Coal', sellPrice: 95, color: '#334155', blockType: BlockType.COAL_ORE, category: 'ore' },
  iron_ore: { id: 'iron_ore', name: 'Iron Ore', shortName: 'Iron', sellPrice: 280, color: '#cbd5e1', blockType: BlockType.IRON_ORE, category: 'ore' },
  gold_ore: { id: 'gold_ore', name: 'Gold Ore', shortName: 'GoldOre', sellPrice: 750, color: '#facc15', blockType: BlockType.GOLD_ORE, category: 'ore' },
  iron_ingot: { id: 'iron_ingot', name: 'Iron Ingot', shortName: 'IronBar', sellPrice: 420, color: '#f1f5f9', category: 'crafted' },
  gold_ingot: { id: 'gold_ingot', name: 'Gold Ingot', shortName: 'GoldBar', sellPrice: 1100, color: '#fde047', category: 'crafted' },
  lapis_ore: { id: 'lapis_ore', name: 'Lapis Lazuli Ore', shortName: 'Lapis', sellPrice: 950, color: '#3b82f6', blockType: BlockType.LAPIS_ORE, category: 'ore' },
  emerald_ore: { id: 'emerald_ore', name: 'Emerald Ore', shortName: 'Emerald', sellPrice: 1950, color: '#10b981', blockType: BlockType.EMERALD_ORE, category: 'ore' },
  diamond_ore: { id: 'diamond_ore', name: 'Diamond Ore', shortName: 'Diamond', sellPrice: 2600, color: '#22d3ee', blockType: BlockType.DIAMOND_ORE, category: 'ore' },
  moonstone_ore: { id: 'moonstone_ore', name: 'Moonstone Ore', shortName: 'Moon', sellPrice: 4200, color: '#7dd3fc', blockType: BlockType.MOONSTONE_ORE, category: 'ore' },
  moonstone_bar: { id: 'moonstone_bar', name: 'Moonstone Bar', shortName: 'MoonBar', sellPrice: 5800, color: '#bae6fd', category: 'crafted' },
  cyan: { id: 'cyan', name: 'Cyan Crystal', shortName: 'Cyan', sellPrice: 900, color: '#22d3ee', blockType: BlockType.CRYSTAL_CYAN, category: 'ore' },
  amethyst: { id: 'amethyst', name: 'Amethyst Shard', shortName: 'Ameth', sellPrice: 2800, color: '#c084fc', category: 'ore' },
  gold_core: { id: 'gold_core', name: 'Solar Gold Core', shortName: 'Solar', sellPrice: 6500, color: '#eab308', category: 'ore' },
  void_crystal: { id: 'void_crystal', name: 'Void Crystal', shortName: 'VoidC', sellPrice: 28000, color: '#a855f7', category: 'ore' },
  obsidian: { id: 'obsidian', name: 'Obsidian', shortName: 'Obsid', sellPrice: 1200, color: '#7c3aed', blockType: BlockType.OBSIDIAN, category: 'resource' },
  protector: { id: 'protector', name: 'Protector Block (15x15)', shortName: 'Claim', sellPrice: 3500, color: '#06b6d4', blockType: BlockType.PROTECTOR, category: 'crafted' },
  shadow_essence: { id: 'shadow_essence', name: 'Shadow Essence', shortName: 'Essence', sellPrice: 1400, color: '#a855f7', category: 'monster' },
  bone: { id: 'bone', name: 'Cave Bone', shortName: 'Bone', sellPrice: 220, color: '#e2e8f0', category: 'monster' },
  fur: { id: 'fur', name: 'Cave Fur', shortName: 'Fur', sellPrice: 340, color: '#a8a29e', category: 'monster' },
  golem_eye: { id: 'golem_eye', name: 'Golem Eye', shortName: 'GolemEye', sellPrice: 8500, color: '#38bdf8', category: 'monster' },
  raider_steel: { id: 'raider_steel', name: 'Raider Steel', shortName: 'RSteel', sellPrice: 650, color: '#fb7185', category: 'monster' },
  knight_fragment: { id: 'knight_fragment', name: 'Knight Fragment', shortName: 'KnightF', sellPrice: 2400, color: '#f472b6', category: 'monster' },
  arrow: { id: 'arrow', name: 'Arrows', shortName: 'Arrow', sellPrice: 25, color: '#cbd5e1', category: 'crafted' },
  moonstone_orb: { id: 'moonstone_orb', name: 'Moonstone Orb (TP · -15 HP)', shortName: 'MoonOrb', sellPrice: 3800, color: '#c084fc', isConsumable: true, isThrowable: true, category: 'consumable' },
  fireball: { id: 'fireball', name: 'Fireball (Explosive)', shortName: 'Fireball', sellPrice: 1600, color: '#f97316', isConsumable: true, isThrowable: true, category: 'consumable' },
  iceball: { id: 'iceball', name: 'Iceball (Frost Slow)', shortName: 'Iceball', sellPrice: 1400, color: '#38bdf8', isConsumable: true, isThrowable: true, category: 'consumable' },
  ice_bridge: { id: 'ice_bridge', name: 'Ice Bridge (6-Block Skybridge)', shortName: 'IceBrdg', sellPrice: 900, color: '#bae6fd', isConsumable: true, isThrowable: true, category: 'consumable' },
  blast_stone: { id: 'blast_stone', name: 'Blast-Proof Stone', shortName: 'BlastStn', sellPrice: 65, color: '#475569', blockType: BlockType.BLAST_STONE, category: 'crafted' },
  wool_blue: { id: 'wool_blue', name: 'Blue Wool', shortName: 'Wool', sellPrice: 12, color: '#3b82f6', blockType: BlockType.WOOL_BLUE, category: 'crafted' },
  wool_white: { id: 'wool_white', name: 'White Wool', shortName: 'Wool', sellPrice: 12, color: '#f8fafc', blockType: BlockType.WOOL_WHITE, category: 'crafted' },
  raw_mutton: { id: 'raw_mutton', name: 'Raw Mutton', shortName: 'Mutton', sellPrice: 35, color: '#fca5a5', category: 'resource' },
  leather: { id: 'leather', name: 'Leather', shortName: 'Leather', sellPrice: 55, color: '#a16207', category: 'resource' },
  raw_beef: { id: 'raw_beef', name: 'Raw Beef', shortName: 'Beef', sellPrice: 42, color: '#b91c1c', category: 'resource' },
  feather: { id: 'feather', name: 'Feather', shortName: 'Feather', sellPrice: 18, color: '#f1f5f9', category: 'resource' },
  raw_poultry: { id: 'raw_poultry', name: 'Raw Poultry', shortName: 'Poultry', sellPrice: 28, color: '#fb923c', category: 'resource' },
  moonstone_shard: { id: 'moonstone_shard', name: 'Moonstone Shard', shortName: 'Shard', sellPrice: 1800, color: '#bae6fd', category: 'monster' },
  apple: { id: 'apple', name: 'Apple (+12 HP)', shortName: 'Apple', sellPrice: 60, color: '#ef4444', isConsumable: true, category: 'consumable' },
  bread: { id: 'bread', name: 'Bread (+24 HP)', shortName: 'Bread', sellPrice: 140, color: '#f59e0b', isConsumable: true, category: 'consumable' },
  bowl_of_rice: { id: 'bowl_of_rice', name: 'Bowl of Rice (+26 HP)', shortName: 'Rice', sellPrice: 190, color: '#f8fafc', isConsumable: true, category: 'consumable' },
  potion_haste: { id: 'potion_haste', name: 'Haste Potion (25s)', shortName: 'HastePot', sellPrice: 480, color: '#facc15', isConsumable: true, category: 'consumable' },
  potion_double_jump: { id: 'potion_double_jump', name: 'Double Jump Potion (30s)', shortName: '2xJump', sellPrice: 520, color: '#38bdf8', isConsumable: true, category: 'consumable' },
  potion_defense: { id: 'potion_defense', name: 'Defense Potion (25s)', shortName: 'DefPot', sellPrice: 560, color: '#94a3b8', isConsumable: true, category: 'consumable' },
  potion_healing: { id: 'potion_healing', name: 'Instant Healing Potion (+45 HP)', shortName: 'HealPot', sellPrice: 620, color: '#fb7185', isConsumable: true, category: 'consumable' },
  crafted_goods: { id: 'crafted_goods', name: 'Crafted Gear Crate', shortName: 'Gear', sellPrice: 420, color: '#34d399', category: 'crafted' },
};

export function createEmptyInventory(): SurvivalInventory {
  return {
    wood_log: 0,
    plank: 0,
    stick: 0,
    workbench: 0,
    stone: 0,
    coal_ore: 0,
    iron_ore: 0,
    gold_ore: 0,
    iron_ingot: 0,
    gold_ingot: 0,
    lapis_ore: 0,
    emerald_ore: 0,
    diamond_ore: 0,
    moonstone_ore: 0,
    moonstone_bar: 0,
    cyan: 0,
    amethyst: 0,
    gold_core: 0,
    void_crystal: 0,
    obsidian: 0,
    protector: 0,
    shadow_essence: 0,
    bone: 0,
    fur: 0,
    golem_eye: 0,
    raider_steel: 0,
    knight_fragment: 0,
    arrow: 0,
    moonstone_orb: 0,
    fireball: 0,
    iceball: 0,
    ice_bridge: 0,
    blast_stone: 0,
    wool_blue: 0,
    wool_white: 0,
    raw_mutton: 0,
    leather: 0,
    raw_beef: 0,
    feather: 0,
    raw_poultry: 0,
    moonstone_shard: 0,
    apple: 0,
    bread: 0,
    bowl_of_rice: 0,
    potion_haste: 0,
    potion_double_jump: 0,
    potion_defense: 0,
    potion_healing: 0,
    crafted_goods: 0,
  };
}

export type RecipeCategory = 'quick' | 'weapons' | 'tools' | 'armor' | 'consumables';

export interface CraftingRecipe {
  id: string;
  name: string;
  description: string;
  category: RecipeCategory;
  requiresWorkbench: boolean;
  ingredients: Partial<Record<MaterialId, number>>;
  outputType: 'material' | 'gear' | 'armor' | 'golem_pickaxe';
  outputMaterial?: MaterialId;
  outputCount?: number;
  gearTarget?: 'weapon' | 'axe' | 'pickaxe' | 'spade' | 'shears';
  gearTier?: GearTier;
  armorSlot?: ArmorSlotKey;
}

const TIER_REQ_MAT: MaterialId[] = [
  'plank',
  'stone',
  'iron_ore',
  'gold_ore',
  'diamond_ore',
  'moonstone_ore',
  'void_crystal',
];

function buildTierRecipes(): CraftingRecipe[] {
  const out: CraftingRecipe[] = [];

  for (let t = 0; t <= 6; t++) {
    const tier = t as GearTier;
    const mat = TIER_REQ_MAT[tier];
    const tName = TIER_NAMES[tier];
    const speed = TIER_SPEED_MULT[tier];
    const extra: Partial<Record<MaterialId, number>> =
      tier === 6 ? { shadow_essence: 2 } : {};

    out.push({
      id: `craft_weapon_${tier}`,
      name: `${tName} Weapon`,
      description: `Equips active Blueprint (${Math.round(TIER_DAMAGE_SCALE[tier] * 100)}% scale)`,
      category: 'weapons',
      requiresWorkbench: true,
      ingredients: { [mat]: 2, stick: 1, ...extra },
      outputType: 'gear',
      gearTarget: 'weapon',
      gearTier: tier,
    });

    out.push({
      id: `craft_axe_${tier}`,
      name: `${tName} Axe`,
      description: `${speed}x Wood & Plank chop speed`,
      category: 'tools',
      requiresWorkbench: true,
      ingredients: { [mat]: 3, stick: 2, ...extra },
      outputType: 'gear',
      gearTarget: 'axe',
      gearTier: tier,
    });

    out.push({
      id: `craft_pickaxe_${tier}`,
      name: `${tName} Pickaxe`,
      description:
        tier === 4 || tier === 5
          ? `${speed}x mining speed (Obsidian 35s)`
          : `${speed}x stone & cave ore mining`,
      category: 'tools',
      requiresWorkbench: true,
      ingredients: { [mat]: 3, stick: 2, ...extra },
      outputType: 'gear',
      gearTarget: 'pickaxe',
      gearTier: tier,
    });

    out.push({
      id: `craft_spade_${tier}`,
      name: `${tName} Spade`,
      description: `${speed}x Dirt & Grass digging speed`,
      category: 'tools',
      requiresWorkbench: true,
      ingredients: { [mat]: 1, stick: 2, ...extra },
      outputType: 'gear',
      gearTarget: 'spade',
      gearTier: tier,
    });
  }

  out.push({
    id: 'craft_shears_iron',
    name: 'Iron Shears',
    description: 'Instant Leaves & Wool harvesting',
    category: 'tools',
    requiresWorkbench: true,
    ingredients: { iron_ore: 2 },
    outputType: 'gear',
    gearTarget: 'shears',
    gearTier: 2,
  });

  out.push({
    id: 'craft_golem_pickaxe',
    name: 'Golem Pickaxe (Endgame 8x)',
    description: 'Mined Cave Golem Eye core — fastest 8x mining',
    category: 'tools',
    requiresWorkbench: true,
    ingredients: { golem_eye: 1, moonstone_ore: 3, diamond_ore: 2, stick: 2 },
    outputType: 'golem_pickaxe',
    gearTarget: 'pickaxe',
    gearTier: 6,
  });

  const armorPieces: Array<{ slot: ArmorSlotKey; label: string; count: number }> = [
    { slot: 'helmet', label: 'Helmet', count: 5 },
    { slot: 'chestplate', label: 'Chestplate', count: 8 },
    { slot: 'gauntlets', label: 'Gauntlets', count: 4 },
    { slot: 'leggings', label: 'Leggings', count: 7 },
    { slot: 'boots', label: 'Boots', count: 4 },
  ];

  for (let t = 0; t <= 6; t++) {
    const tier = t as GearTier;
    const mat: MaterialId = tier === 0 ? 'fur' : TIER_REQ_MAT[tier];
    const tName = tier === 0 ? 'Leather' : TIER_NAMES[tier];
    const blk = ((tier + 1) * 2.2).toFixed(1);
    for (const p of armorPieces) {
      out.push({
        id: `craft_armor_${p.slot}_${tier}`,
        name: `${tName} ${p.label}`,
        description: `+${blk}% Damage Block`,
        category: 'armor',
        requiresWorkbench: true,
        ingredients:
          tier === 0
            ? { fur: Math.max(2, Math.floor(p.count / 2)), plank: 1 }
            : { [mat]: Math.max(2, Math.floor(p.count / 2)) },
        outputType: 'armor',
        armorSlot: p.slot,
        gearTier: tier,
      });
    }
  }

  return out;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Quick-Craft (Bare Hands)
  {
    id: 'craft_planks',
    name: '4x Wood Planks',
    description: 'Quick-craft planks from Oak Wood Logs',
    category: 'quick',
    requiresWorkbench: false,
    ingredients: { wood_log: 1 },
    outputType: 'material',
    outputMaterial: 'plank',
    outputCount: 4,
  },
  {
    id: 'craft_sticks',
    name: '4x Wood Sticks',
    description: 'Tool, arrow & weapon handles',
    category: 'quick',
    requiresWorkbench: false,
    ingredients: { plank: 2 },
    outputType: 'material',
    outputMaterial: 'stick',
    outputCount: 4,
  },
  {
    id: 'craft_workbench',
    name: '1x Workbench',
    description: 'Place & right-click to unlock full crafting tree',
    category: 'quick',
    requiresWorkbench: false,
    ingredients: { plank: 4 },
    outputType: 'material',
    outputMaterial: 'workbench',
    outputCount: 1,
  },
  ...buildTierRecipes(),
  // Arrows, Food, Potions & Protector
  {
    id: 'craft_arrows',
    name: '12x Arrows',
    description: 'Ammo for Bow & Crossbow',
    category: 'weapons',
    requiresWorkbench: true,
    ingredients: { stick: 2, stone: 1 },
    outputType: 'material',
    outputMaterial: 'arrow',
    outputCount: 12,
  },
  {
    id: 'craft_bread',
    name: '2x Bread (+24 HP)',
    description: 'Right-click or Eat in menu to restore +24 HP',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { apple: 1, stick: 2 },
    outputType: 'material',
    outputMaterial: 'bread',
    outputCount: 2,
  },
  {
    id: 'craft_rice',
    name: '2x Bowl of Rice (+26 HP)',
    description: 'Hearty survival dish (+26 HP)',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { apple: 1, plank: 2 },
    outputType: 'material',
    outputMaterial: 'bowl_of_rice',
    outputCount: 2,
  },
  {
    id: 'craft_pot_haste',
    name: '1x Haste Potion',
    description: '+60% mining & woodcutting speed for 25s',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { coal_ore: 1, lapis_ore: 1, bone: 1 },
    outputType: 'material',
    outputMaterial: 'potion_haste',
    outputCount: 1,
  },
  {
    id: 'craft_pot_djump',
    name: '1x Double Jump Potion',
    description: 'Mid-air 2nd jump enabled for 30s',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { emerald_ore: 1, fur: 1, stick: 1 },
    outputType: 'material',
    outputMaterial: 'potion_double_jump',
    outputCount: 1,
  },
  {
    id: 'craft_pot_defense',
    name: '1x Defense Potion',
    description: '-30% incoming damage for 25s',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { iron_ore: 1, lapis_ore: 1, bone: 1 },
    outputType: 'material',
    outputMaterial: 'potion_defense',
    outputCount: 1,
  },
  {
    id: 'craft_pot_heal',
    name: '1x Instant Healing Potion',
    description: 'Instantly restores +45 HP',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { apple: 1, gold_ore: 1, shadow_essence: 1 },
    outputType: 'material',
    outputMaterial: 'potion_healing',
    outputCount: 1,
  },
  {
    id: 'craft_protector',
    name: '1x Protector Block (15x15)',
    description: 'Claims a 15x15 SMP base radius (Max 8 claims)',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { stone: 4, iron_ore: 4, diamond_ore: 1 },
    outputType: 'material',
    outputMaterial: 'protector',
    outputCount: 1,
  },
  {
    id: 'craft_moonstone_orb',
    name: '2x Moonstone Orb (TP)',
    description: 'Throwable teleport pearl (costs 15 HP on throw)',
    category: 'consumables',
    requiresWorkbench: true,
    ingredients: { moonstone_bar: 1, shadow_essence: 1 },
    outputType: 'material',
    outputMaterial: 'moonstone_orb',
    outputCount: 2,
  },
  {
    id: 'craft_fireball',
    name: '2x Fireball',
    description: 'Explosive fireball with AoE knockback',
    category: 'weapons',
    requiresWorkbench: true,
    ingredients: { coal_ore: 2, gold_ingot: 1, shadow_essence: 1 },
    outputType: 'material',
    outputMaterial: 'fireball',
    outputCount: 2,
  },
  {
    id: 'craft_iceball',
    name: '2x Iceball',
    description: 'Frost projectile that damages & slows enemies',
    category: 'weapons',
    requiresWorkbench: true,
    ingredients: { lapis_ore: 2, iron_ingot: 1, bone: 1 },
    outputType: 'material',
    outputMaterial: 'iceball',
    outputCount: 2,
  },
  {
    id: 'craft_knight_sword_upgrade',
    name: 'Draugr Knight Sword (Diamond)',
    description: 'Forges a Diamond-tier Knight Sword from Draugr drops',
    category: 'weapons',
    requiresWorkbench: true,
    ingredients: { knight_fragment: 1, iron_ingot: 2, stick: 1 },
    outputType: 'gear',
    gearTarget: 'weapon',
    gearTier: 4,
  },
];

export interface SmeltingRecipe {
  id: string;
  name: string;
  description: string;
  inputs: Partial<Record<MaterialId, number>>;
  outputMaterial: MaterialId;
  outputCount: number;
}

export const SMELTING_RECIPES: SmeltingRecipe[] = [
  {
    id: 'smelt_charcoal',
    name: '2x Charcoal',
    description: 'Burn Oak Wood Logs into Coal fuel',
    inputs: { wood_log: 1 },
    outputMaterial: 'coal_ore',
    outputCount: 2,
  },
  {
    id: 'smelt_iron_ingot',
    name: '2x Iron Ingot',
    description: 'Smelt Iron Ore + Coal into pure Iron Ingots',
    inputs: { iron_ore: 1, coal_ore: 1 },
    outputMaterial: 'iron_ingot',
    outputCount: 2,
  },
  {
    id: 'smelt_gold_ingot',
    name: '2x Gold Ingot',
    description: 'Smelt Gold Ore + Coal into pure Gold Ingots',
    inputs: { gold_ore: 1, coal_ore: 1 },
    outputMaterial: 'gold_ingot',
    outputCount: 2,
  },
  {
    id: 'smelt_moonstone_bar',
    name: '2x Moonstone Bar',
    description: 'Refine Moonstone Ore + Coal for Moonstone Orbs',
    inputs: { moonstone_ore: 1, coal_ore: 1 },
    outputMaterial: 'moonstone_bar',
    outputCount: 2,
  },
];

export type SalvageTarget = 'weapon' | 'axe' | 'pickaxe' | 'spade' | 'shears' | ArmorSlotKey;

// Steep Enchantment Costs: $25K (Lvl I) -> $500M (Lvl V) + Shadow Essence
export const ENCHANT_CASH_COSTS = [25_000, 450_000, 8_500_000, 85_000_000, 500_000_000] as const;
export const ENCHANT_ESSENCE_COSTS = [2, 5, 10, 20, 35] as const;

// Steep Rebirth Costs: I: $1M -> II: $50M -> III: $2.5B -> IV: $15B -> V: $50B
export const REBIRTH_THRESHOLDS = [
  1_000_000,
  50_000_000,
  2_500_000_000,
  15_000_000_000,
  50_000_000_000,
];

export interface EnchantmentsState {
  sharpness: number;
  knockback: number;
  efficiency: number;
  unbreaking: number;
  looting: number;
}

export interface CustomLobby {
  id: string;
  name: string;
  host: string;
  mode: GameModeId;
  risk: LobbyRiskRule;
  players: number;
  maxPlayers: number;
}

export interface AbilityState {
  id: 'dash' | 'slash' | 'slam' | 'domain';
  name: string;
  cooldown: number;
  maxCooldown: number;
  activeTimer: number;
}

export interface HomeSlot {
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface MarketListing {
  id: string;
  seller: string;
  itemSlotId: MaterialId;
  itemName: string;
  quantity: number;
  totalPrice: number;
}

export interface BuyOrder {
  id: string;
  buyer: string;
  itemSlotId: MaterialId;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
}

export interface HotbarSlot {
  id: string;
  name: string;
  shortName: string;
  kind:
    | 'empty'
    | 'weapon'
    | 'axe'
    | 'pickaxe'
    | 'spade'
    | 'shears'
    | 'block'
    | 'workbench'
    | 'consumable'
    | 'katana';
  blockType?: BlockType;
  materialId?: MaterialId;
  count: number | null;
  sellPrice?: number;
  color: string;
  locked?: boolean;
}

export interface MiningProgressState {
  active: boolean;
  progress: number;
  blockName: string;
  remainingSeconds: number;
}

export type DeathState = 'alive' | 'smp_timer' | 'bedwars_respawn' | 'skywars_spectator';

export const AWAKENING_NAMES = [
  'Initiate',
  'Awakened I',
  'Awakened II',
  'Awakened III',
  'Awakened IV',
  'Awakened V',
];

export const CUSTOM_TITLE_PRESETS = [
  'King of the Vault',
  'Skybridge Legend',
  'Void Harvester',
  'Crystal Sovereign',
  'Raider Slayer',
];

export function formatCash(amount: number): string {
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return `$${Math.floor(amount)}`;
}

export function createEmptyHotbarSlot(index: number): HotbarSlot {
  return {
    id: `empty_${index}`,
    name: 'Bare Fist',
    shortName: '',
    kind: 'empty',
    count: null,
    color: '#475569',
  };
}

export function createInitialHotbar(
  katanaUnlocked: boolean,
  mode: GameModeId = 'extraction_smp',
  weaponClass: WeaponClass = 'sword',
  weaponTier: GearTier = 0,
  axeTier: GearTier = 0,
  pickTier: GearTier = 0,
  _ownedGear: { weapon: boolean; axe: boolean; pickaxe: boolean } = {
    weapon: false,
    axe: false,
    pickaxe: false,
  }
): HotbarSlot[] {
  if (mode === 'extraction_smp') {
    const slots: HotbarSlot[] = Array.from({ length: 9 }, (_, i) => createEmptyHotbarSlot(i));
    if (katanaUnlocked) {
      slots[8] = {
        id: 'void_katana',
        name: 'GOATed Void Katana',
        shortName: 'Katana',
        kind: 'katana',
        count: null,
        color: '#a855f7',
        locked: false,
      };
    }
    return slots;
  }

  const tierName = TIER_NAMES[weaponTier];
  const wMeta = WEAPON_META[weaponClass];
  const blockWool = mode === 'bedwars' ? BlockType.WOOL_BLUE : BlockType.OAK_PLANK;
  const blockName = mode === 'bedwars' ? 'Blue Wool' : 'Bridge Planks';
  const blockShort = mode === 'bedwars' ? 'Wool' : 'Plank';
  const blockColor = mode === 'bedwars' ? '#3b82f6' : '#b87d45';

  return [
    {
      id: 'weapon',
      name: `${tierName} ${wMeta.name}`,
      shortName: wMeta.shortName,
      kind: 'weapon',
      count: null,
      color: TIER_COLORS[weaponTier],
    },
    {
      id: 'axe',
      name: `${TIER_NAMES[axeTier]} Axe`,
      shortName: 'Axe',
      kind: 'axe',
      count: null,
      color: TIER_COLORS[axeTier],
    },
    {
      id: 'pickaxe',
      name: `${TIER_NAMES[pickTier]} Pickaxe`,
      shortName: 'Pick',
      kind: 'pickaxe',
      count: null,
      color: TIER_COLORS[pickTier],
    },
    {
      id: mode === 'bedwars' ? 'wool_blue' : 'plank',
      name: blockName,
      shortName: blockShort,
      kind: 'block',
      blockType: blockWool,
      materialId: mode === 'bedwars' ? 'wool_blue' : 'plank',
      count: mode === 'bedwars' ? 32 : 64,
      sellPrice: 18,
      color: blockColor,
    },
    {
      id: 'stone',
      name: 'Stone',
      shortName: 'Stone',
      kind: 'block',
      blockType: BlockType.STONE,
      materialId: 'stone',
      count: mode === 'bedwars' ? 16 : 32,
      sellPrice: 30,
      color: '#64748b',
    },
    mode === 'bedwars'
      ? createEmptyHotbarSlot(5)
      : {
          id: 'obsidian',
          name: 'Obsidian',
          shortName: 'Obsid',
          kind: 'block',
          blockType: BlockType.OBSIDIAN,
          materialId: 'obsidian',
          count: 0,
          sellPrice: 1200,
          color: '#7c3aed',
        },
    {
      id: 'apple',
      name: 'Apple (+12 HP)',
      shortName: 'Apple',
      kind: 'consumable',
      materialId: 'apple',
      count: 4,
      sellPrice: 60,
      color: '#ef4444',
    },
    mode === 'bedwars'
      ? {
          id: 'shears',
          name: 'Iron Shears',
          shortName: 'Shears',
          kind: 'shears',
          count: null,
          color: '#e2e8f0',
        }
      : createEmptyHotbarSlot(7),
    mode === 'bedwars' && !katanaUnlocked
      ? createEmptyHotbarSlot(8)
      : {
          id: 'void_katana',
          name: 'GOATed Void Katana',
          shortName: 'Katana',
          kind: 'katana',
          count: null,
          color: '#a855f7',
          locked: !katanaUnlocked,
        },
  ];
}

export class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playSwing(isKatana: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isKatana ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isKatana ? 520 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(isKatana ? 130 : 95, now + 0.13);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playHit(combo: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160 + combo * 55, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playMine(destroyed: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = destroyed ? [784, 1046.5, 1318.5] : [480];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.08);
      gain.gain.setValueAtTime(destroyed ? 0.11 : 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playPlace(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.05);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playDeposit(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playAbility(pitch = 440): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.6, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playHurt(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playVoidFall(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.35);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playUnlockKatana(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }
}

interface SparkParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 160;
const _pMat4 = new THREE.Matrix4();
const _pQuat = new THREE.Quaternion();
const _pScale = new THREE.Vector3();
const _zeroScale = new THREE.Vector3(0, 0, 0);

export class ParticleSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly particles: SparkParticle[] = [];
  private cursor = 0;

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.frustumCulled = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(MAX_PARTICLES * 3),
      3
    );

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        size: 0.12,
        color: new THREE.Color(0xffffff),
      });
      _pMat4.compose(this.particles[i].pos, _pQuat, _zeroScale);
      this.mesh.setMatrixAt(i, _pMat4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    scene.add(this.mesh);
  }

  public emit(
    x: number,
    y: number,
    z: number,
    hexColor: number,
    count = 10,
    speed = 5.5,
    size = 0.13
  ): void {
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      const p = this.particles[idx];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.pos.set(x, y, z);
      p.vel.set(
        (Math.random() - 0.5) * speed * 2,
        Math.random() * speed * 1.3 + 1.5,
        (Math.random() - 0.5) * speed * 2
      );
      p.maxLife = 0.26 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.size = size * (0.7 + Math.random() * 0.6);
      p.color.setHex(hexColor);
      this.mesh.setColorAt(idx, p.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _pMat4.compose(p.pos, _pQuat, _zeroScale);
        this.mesh.setMatrixAt(i, _pMat4);
        continue;
      }
      p.vel.y -= 16 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const s = p.size * (p.life / p.maxLife);
      _pScale.set(s, s, s);
      _pMat4.compose(p.pos, _pQuat, _pScale);
      this.mesh.setMatrixAt(i, _pMat4);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(scene: THREE.Scene): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    scene.remove(this.mesh);
  }
}

interface FloatingPlate {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
}

function createFloatingPlate(width = 360, height = 140): FloatingPlate {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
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
  sprite.scale.set(2.4, (2.4 * height) / width, 1);
  return { sprite, canvas, ctx, texture };
}

function createCreatorFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create the player face texture canvas');

  ctx.fillStyle = '#d99d72';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#211728';
  ctx.fillRect(1, 0, 14, 3);
  ctx.fillRect(0, 2, 3, 10);
  ctx.fillRect(13, 2, 3, 9);
  ctx.fillRect(3, 3, 4, 2);
  ctx.fillRect(10, 3, 4, 2);
  ctx.fillStyle = '#f2c091';
  ctx.fillRect(3, 5, 10, 7);
  ctx.fillStyle = '#241a27';
  ctx.fillRect(3, 5, 4, 1);
  ctx.fillRect(9, 5, 4, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, 7, 3, 2);
  ctx.fillRect(9, 7, 3, 2);
  ctx.fillStyle = '#2c5a80';
  ctx.fillRect(5, 7, 1, 2);
  ctx.fillRect(10, 7, 1, 2);
  ctx.fillStyle = '#382126';
  ctx.fillRect(7, 9, 2, 2);
  ctx.fillRect(8, 12, 4, 1);
  ctx.fillRect(11, 11, 2, 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function drawPlayerTitlePlate(
  plate: FloatingPlate,
  awakeningRank: string,
  isSuper: boolean,
  isCreator: boolean,
  username: string,
  customTitle: string,
  bankedCash: number
): void {
  const { ctx, canvas, texture } = plate;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(10, 17, 30, 0.75)';
  ctx.beginPath();
  ctx.roundRect(10, 8, canvas.width - 20, canvas.height - 16, 14);
  ctx.fill();
  ctx.strokeStyle = isSuper ? 'rgba(250, 204, 21, 0.85)' : 'rgba(52, 211, 153, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Chakra Petch", sans-serif';
  ctx.fillStyle = isSuper ? '#facc15' : '#6ee7b7';
  const prefix = isSuper ? `[SUPER] [${awakeningRank}]` : `[${awakeningRank}]`;
  if (isCreator) {
    const badgeGradient = ctx.createLinearGradient(canvas.width / 2 - 64, 0, canvas.width / 2 + 64, 0);
    badgeGradient.addColorStop(0, '#fbbf24');
    badgeGradient.addColorStop(0.52, '#f97316');
    badgeGradient.addColorStop(1, '#be123c');
    ctx.fillStyle = badgeGradient;
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 64, 12, 128, 24, 12);
    ctx.fill();
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('[CREATOR]', canvas.width / 2, 29);
  }
  ctx.font = 'bold 24px "Chakra Petch", sans-serif';
  ctx.fillStyle = isSuper ? '#facc15' : '#6ee7b7';
  ctx.fillText(`${prefix} ${username}`, canvas.width / 2, isCreator ? 59 : 42);

  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#c084fc';
  ctx.fillText(customTitle, canvas.width / 2, isCreator ? 84 : 74);

  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#34d399';
  ctx.fillText(`Vault: ${formatCash(bankedCash)}`, canvas.width / 2, isCreator ? 112 : 108);

  texture.needsUpdate = true;
}

function drawEnemyPlate(
  plate: FloatingPlate,
  tierLabel: string,
  name: string,
  subTitle: string,
  hp: number,
  maxHp: number,
  accentHex: string
): void {
  const { ctx, canvas, texture } = plate;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(12, 18, 30, 0.78)';
  ctx.beginPath();
  ctx.roundRect(12, 8, canvas.width - 24, canvas.height - 16, 12);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 21px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`[${tierLabel}] ${name}`, canvas.width / 2, 38);

  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText(subTitle, canvas.width / 2, 64);

  const barW = canvas.width - 68;
  const barX = 34;
  const barY = 82;
  const pct = Math.max(0, Math.min(1, hp / maxHp));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(barX, barY, barW, 18);
  ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(barX, barY, barW * pct, 18);

  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.max(0, Math.ceil(hp))} / ${maxHp} HP`, canvas.width / 2, 96);

  texture.needsUpdate = true;
}

export interface SkyRaider {
  id: number;
  name: string;
  tierLabel: string;
  subTitle: string;
  accentHex: string;
  mobKind: 'zombie' | 'draugr' | 'golem' | 'wraith' | 'arena';
  group: THREE.Group;
  plate: FloatingPlate;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  accentColor: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  hitFlashTimer: number;
  slowTimer: number;
  bodyMat: THREE.MeshLambertMaterial;
  teamTag?: BedTeamName;
}

interface ProjectileEntity {
  kind: 'arrow' | 'boomerang' | 'moonstone_orb' | 'fireball' | 'iceball';
  arrowType: ArrowType;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  dmg: number;
  kb: number;
  life: number;
  returning: boolean;
}

const GEAR_TIER_COLORS = [0x9a6b3e, 0x7c8594, 0xd1d5db, 0xfacc15, 0x22d3ee, 0xc084fc, 0x0f172a];

function replaceGroupModel(target: THREE.Group, source: THREE.Group): void {
  for (const child of [...target.children]) {
    target.remove(child);
    child.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
  }
  for (const child of [...source.children]) target.add(child);
}

export function buildSwordModel(isKatana: boolean, tier: GearTier = 0): THREE.Group {
  const group = new THREE.Group();
  const tierColor = GEAR_TIER_COLORS[tier];
  const voidKatana = isKatana && tier === 6;

  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.24, 0.06),
    new THREE.MeshLambertMaterial({ color: voidKatana ? 0x0f172a : tierColor })
  );
  grip.position.y = 0.06;
  group.add(grip);

  const guardMat = new THREE.MeshLambertMaterial({
    color: voidKatana ? 0xfacc15 : tierColor,
  });
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, 0.085), guardMat);
  pommel.position.y = -0.07;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(isKatana ? 0.16 : 0.24, 0.05, isKatana ? 0.16 : 0.09),
    guardMat
  );
  guard.position.y = 0.2;
  group.add(pommel, guard);
  if (tier >= 5) {
    const gem = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.07, 0.04),
      new THREE.MeshLambertMaterial({
        color: tier === 5 ? 0xf3e8ff : 0x38bdf8,
        emissive: tier === 5 ? 0xc084fc : 0x0ea5e9,
        emissiveIntensity: 0.6,
      })
    );
    gem.position.set(0, -0.07, -0.045);
    group.add(gem);
  }

  const bladeLength = isKatana ? 0.98 : 0.68;
  if (voidKatana) {
    for (let segment = 0; segment < 4; segment++) {
      const segmentLength = bladeLength / 4;
      const y = 0.22 + segmentLength * (segment + 0.5);
      const curve = segment * 0.018;
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, segmentLength + 0.015, 0.07),
        new THREE.MeshLambertMaterial({ color: 0x0f172a })
      );
      spine.position.set(curve, y, 0);
      spine.rotation.z = -segment * 0.035;
      const plasma = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, segmentLength * 0.94, 0.025),
        new THREE.MeshLambertMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.8,
        })
      );
      plasma.position.set(curve + 0.035, y, -0.006);
      plasma.rotation.z = -segment * 0.035;
      group.add(spine, plasma);
    }
  } else {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(isKatana ? 0.045 : 0.075, bladeLength, isKatana ? 0.09 : 0.03),
      new THREE.MeshLambertMaterial({ color: tierColor })
    );
    blade.position.y = 0.22 + bladeLength / 2;
    if (isKatana) blade.rotation.x = -0.06;
    group.add(blade);

    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, bladeLength * 0.92, isKatana ? 0.03 : 0.095),
      new THREE.MeshLambertMaterial({ color: tierColor })
    );
    edge.position.y = 0.24 + bladeLength / 2;
    if (isKatana) {
      edge.position.z = -0.042;
      edge.rotation.x = -0.06;
    }
    group.add(edge);
  }

  return group;
}

export function buildToolModel(
  kind: 'axe' | 'pickaxe' | 'spade' | 'shears' | 'mace' | 'spear' | 'club' | 'dagger' | 'whip' | 'bow' | 'crossbow' | 'boomerang',
  tier: GearTier = 0
): THREE.Group {
  const group = new THREE.Group();
  const tierColor = GEAR_TIER_COLORS[tier];
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, kind === 'spear' ? 1.15 : kind === 'dagger' ? 0.42 : 0.68, 0.05),
    new THREE.MeshLambertMaterial({ color: tier >= 5 ? tierColor : 0x9a6b3e })
  );
  shaft.position.y = kind === 'spear' ? 0.48 : 0.25;

  const headMat = new THREE.MeshLambertMaterial({
    color: tierColor,
    emissive: tier === 6 ? 0x38bdf8 : tier === 5 ? 0xc084fc : 0x000000,
    emissiveIntensity: tier >= 5 ? 0.45 : 0,
  });

  if (kind === 'axe') {
    group.add(shaft);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.22), headMat);
    head.position.set(0, 0.52, -0.08);
    group.add(head);
    if (tier >= 5) {
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.2, 0.2),
        new THREE.MeshLambertMaterial({
          color: tier === 6 ? 0x38bdf8 : 0xf3e8ff,
          emissive: tier === 6 ? 0x0ea5e9 : 0xc084fc,
          emissiveIntensity: 0.6,
        })
      );
      edge.position.set(0.055, 0.52, -0.08);
      group.add(edge);
    }
  } else if (kind === 'pickaxe') {
    group.add(shaft);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.48), headMat);
    crossbar.position.set(0, 0.56, 0);
    group.add(crossbar);
    if (tier >= 5) {
      const crystal = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.12, 0.13),
        new THREE.MeshLambertMaterial({
          color: tier === 6 ? 0x38bdf8 : 0xf3e8ff,
          emissive: tier === 6 ? 0x0ea5e9 : 0xc084fc,
          emissiveIntensity: 0.65,
        })
      );
      crystal.position.set(0, 0.63, 0);
      group.add(crystal);
    }
  } else if (kind === 'spade') {
    group.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), headMat);
    blade.position.set(0, 0.62, 0);
    group.add(blade);
  } else if (kind === 'shears') {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.08), headMat);
    b1.position.set(-0.04, 0.26, 0);
    b1.rotation.z = 0.14;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.08), headMat);
    b2.position.set(0.04, 0.26, 0);
    b2.rotation.z = -0.14;
    group.add(b1, b2);
  } else if (kind === 'mace') {
    group.add(shaft);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), headMat);
    head.position.set(0, 0.6, 0);
    group.add(head);
  } else if (kind === 'club') {
    const heavy = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), headMat);
    heavy.position.set(0, 0.35, 0);
    group.add(shaft, heavy);
  } else if (kind === 'dagger') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.03), headMat);
    blade.position.set(0, 0.45, 0);
    group.add(shaft, blade);
  } else if (kind === 'whip') {
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, 0.03), headMat);
    lash.position.set(0, 0.62, -0.05);
    lash.rotation.x = -0.25;
    group.add(shaft, lash);
  } else if (kind === 'boomerang') {
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.08), headMat);
    arm1.position.set(0, 0.34, 0);
    arm1.rotation.z = 0.5;
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.08), headMat);
    arm2.position.set(0.14, 0.22, 0);
    arm2.rotation.z = -0.5;
    group.add(arm1, arm2);
  } else if (kind === 'bow' || kind === 'crossbow') {
    const limb = new THREE.Mesh(
      new THREE.BoxGeometry(kind === 'crossbow' ? 0.56 : 0.08, kind === 'crossbow' ? 0.08 : 0.72, 0.08),
      shaft.material
    );
    limb.position.set(0, 0.32, 0);
    group.add(limb);
    if (kind === 'crossbow') {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.52), headMat);
      stock.position.set(0, 0.28, -0.18);
      group.add(stock);
    }
  } else {
    group.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), headMat);
    tip.position.set(0, 1.14, 0);
    group.add(tip);
  }

  return group;
}

export class CombatAndVaultController {
  private readonly scene: THREE.Scene;
  private readonly world: VoxelWorld;
  public readonly sound = new SoundFX();
  public readonly particles: ParticleSystem;
  public readonly raiders: SkyRaider[] = [];
  public readonly mobSystem: MobSystem;
  private readonly onBlockyMobAttack = (
    damage: number,
    directionX: number,
    directionZ: number,
    player: PlayerPhysicsState
  ): void => {
    if (this.deathState !== 'alive' || this.world.isInSafeSpawnZone(player.position)) return;
    const mitigatedDamage = Math.max(
      1,
      Math.round(damage * (1 - this.armorReductionPct / 100))
    );
    this.hp = Math.max(0, this.hp - mitigatedDamage);
    this.sound.playHurt();
    applyDirectionalKnockback(player, directionX, directionZ, 7.2, 4.2);
    this.particles.emit(player.position.x, player.position.y + 1, player.position.z, 0x22d3ee, 10, 4);
    if (this.hp <= 0) this.triggerPlayerDeath(player, 'Slain by a blocky mob');
  };
  private readonly projectiles: ProjectileEntity[] = [];

  // Economy & Progression (True survival start: $0 & 0 items)
  public hp = 100;
  public maxHp = 100;
  public carriedCash = 0;
  public bankedCash = 0;
  public katanaUnlocked = false;
  public rebirthLevel = 0;
  public bedwarsKills = 0;
  public piratesKills = 0;
  public username = 'PranavS';
  public customTitle = 'King of the Vault';
  public activeCostume: CostumeId = 'sky_striker';
  public activeMode: GameModeId = 'extraction_smp';
  public activeRisk: LobbyRiskRule = 'standard';

  // Gear Ownership, Classes, Tiers, Armor & Potions
  public hasWeapon = false;
  public hasAxe = false;
  public hasPickaxe = false;
  public hasSpade = false;
  public hasShears = false;
  public isGolemPickaxe = false;

  public weaponClass: WeaponClass = 'sword';
  public selectedArrow: ArrowType = 'standard';
  public weaponTier: GearTier = 0;
  public axeTier: GearTier = 0;
  public pickTier: GearTier = 0;
  public spadeTier: GearTier = 0;
  public shearsTier: GearTier = 0;
  public workbenchPlaced = false;

  public armor: ArmorState = {
    helmet: -1,
    chestplate: -1,
    gauntlets: -1,
    leggings: -1,
    boots: -1,
  };

  public hasteTimer = 0;
  public doubleJumpPotionTimer = 0;
  public defenseTimer = 0;

  public enchantments: EnchantmentsState = {
    sharpness: 0,
    knockback: 0,
    efficiency: 0,
    unbreaking: 0,
    looting: 0,
  };

  // Full Survival Materials Inventory
  public inventory: SurvivalInventory = createEmptyInventory();

  // Anti-dupe transaction lock
  private txLocked = false;
  public txNonce = 0;

  // Market & Buy Orders & Homes
  public homes: Array<HomeSlot | null> = [null, null, null];
  public marketListings: MarketListing[] = [
    { id: 'm1', seller: 'TimberGuild', itemSlotId: 'plank', itemName: 'Wood Planks', quantity: 16, totalPrice: 360 },
    { id: 'm2', seller: 'IronFoundry', itemSlotId: 'iron_ore', itemName: 'Iron Ore', quantity: 4, totalPrice: 1350 },
    { id: 'm3', seller: 'VaultExchange', itemSlotId: 'cyan', itemName: 'Cyan Crystal', quantity: 3, totalPrice: 3200 },
  ];
  public buyOrders: BuyOrder[] = [
    { id: 'b1', buyer: 'LumberOrder', itemSlotId: 'wood_log', itemName: 'Oak Wood Log', quantity: 8, pricePerUnit: 65 },
    { id: 'b2', buyer: 'ForgeWorks', itemSlotId: 'iron_ore', itemName: 'Iron Ore', quantity: 4, pricePerUnit: 380 },
    { id: 'b3', buyer: 'CrystalGuild', itemSlotId: 'amethyst', itemName: 'Amethyst Shard', quantity: 2, pricePerUnit: 3500 },
  ];

  // Combat, Mining Progress & Respawn / Events
  public comboCount = 0;
  public comboResetTimer = 0;
  public swingTimer = 0;
  public attackCooldown = 0;
  public vaultDepositCooldown = 0;
  public placeCooldown = 0;
  public generatorTickTimer = 0;
  public eventCountdown = 75.0;
  public lastActionNotice = '';
  public noticeTimer = 0;

  // Death / Respawn State
  public deathState: DeathState = 'alive';
  public respawnTimer = 0;

  // Hold-LMB Progressive Mining
  public miningTarget: {
    x: number;
    y: number;
    z: number;
    elapsed: number;
    duration: number;
    blockName: string;
    tickSoundTimer: number;
  } | null = null;

  public readonly abilities: AbilityState[] = [
    { id: 'dash', name: 'Shadow Dash', cooldown: 0, maxCooldown: 4.0, activeTimer: 0 },
    { id: 'slash', name: 'Void Slash', cooldown: 0, maxCooldown: 6.0, activeTimer: 0 },
    { id: 'slam', name: 'Meteor Slam', cooldown: 0, maxCooldown: 9.0, activeTimer: 0 },
    { id: 'domain', name: 'Sky Domain', cooldown: 0, maxCooldown: 15.0, activeTimer: 0 },
  ];

  public readonly playerAvatar = new THREE.Group();
  private playerLeftLeg!: THREE.Group;
  private playerRightLeg!: THREE.Group;
  private playerLeftArm!: THREE.Group;
  private playerRightArm!: THREE.Group;
  private playerTorso!: THREE.Group;
  private playerHead!: THREE.Group;
  private creatorArmor!: THREE.Group;
  private creatorCrown!: THREE.Group;
  private creatorWings: THREE.Group[] = [];
  private playerArmorMat!: THREE.MeshLambertMaterial;
  private playerVisorMat!: THREE.MeshLambertMaterial;
  private playerFaceTexture!: THREE.CanvasTexture;
  private avatarSkyblade!: THREE.Group;
  private avatarAxe!: THREE.Group;
  private avatarPickaxe!: THREE.Group;
  private avatarSpade!: THREE.Group;
  private avatarShears!: THREE.Group;
  private avatarKatana!: THREE.Group;
  private playerTitlePlate!: FloatingPlate;

  private skyDomainRing!: THREE.Mesh;

  public readonly fpWeaponAnchor = new THREE.Group();
  private fpFistMesh!: THREE.Group;
  private fpSleeveMat!: THREE.MeshLambertMaterial;
  private fpSkyblade!: THREE.Group;
  private fpKnightSword!: THREE.Group;
  private fpMace!: THREE.Group;
  private fpSpear!: THREE.Group;
  private fpClub!: THREE.Group;
  private fpDagger!: THREE.Group;
  private fpWhip!: THREE.Group;
  private fpBow!: THREE.Group;
  private fpCrossbow!: THREE.Group;
  private fpBoomerang!: THREE.Group;
  private fpAxe!: THREE.Group;
  private fpPickaxe!: THREE.Group;
  private fpSpade!: THREE.Group;
  private fpShears!: THREE.Group;
  private fpKatana!: THREE.Group;
  private fpBlockMesh!: THREE.Mesh;

  // Bedwars Queue, Waiting Room & Team Upgrades
  public bedwarsQueueSize: BedwarsQueueSize = 'squads';
  public bedwarsPhase: 'waiting' | 'active' = 'active';
  public bedwarsWaitTimer = 10.0;
  public bedwarsRole: BedwarsRole = 'rusher';
  public bedwarsMap: BedwarsMapPreset = 'sky_sanctum';
  public bedwarsUnfortifyTimer = 180.0;
  public moonstoneGenTimer = 18.0;
  public bedwarsUpgrades: BedwarsUpgradeState = {
    sharpness: 0,
    protection: 0,
    forge: 0,
    haste: 0,
  };

  private walkPhase = 0;
  private tierModelSignature = '';
  private avatarAnimationTime = 0;
  private wingFlare = 0;
  private lastPlateKey = '';
  private caveSpawnCheckTimer = 0;

  constructor(scene: THREE.Scene, world: VoxelWorld) {
    this.scene = scene;
    this.world = world;
    this.particles = new ParticleSystem(scene);
    this.mobSystem = new MobSystem(scene, world, this.onBlockyMobAttack);

    this.loadPersistentState();
    this.buildPlayerAvatar();
    this.buildFirstPersonViewmodel();
    this.buildSkyDomainRing();
    this.spawnEnemiesForMode('extraction_smp');
    this.refreshPlayerTitlePlate(true);
  }

  public get isSuperRank(): boolean {
    return (
      this.bedwarsKills >= 10_000 &&
      this.piratesKills >= 2_000 &&
      this.bankedCash >= VOID_KATANA_COST &&
      this.rebirthLevel >= 5
    );
  }

  public get isCreator(): boolean {
    return this.username.replace(/\s+/g, '').toUpperCase() === 'PRANAVS';
  }

  public get awakeningRankLabel(): string {
    return AWAKENING_NAMES[Math.min(5, Math.max(0, this.rebirthLevel))];
  }

  public get armorReductionPct(): number {
    let total = 0;
    for (const slot of Object.values(this.armor)) {
      if (slot >= 0) total += (slot + 1) * 2.2;
    }
    if (this.activeMode === 'bedwars') {
      total += this.bedwarsUpgrades.protection * 7.5;
    }
    if (this.defenseTimer > 0) total += 30;
    return Math.min(82, Math.round(total));
  }

  public get powerMultiplier(): number {
    const domainBonus = this.abilities[3].activeTimer > 0 ? 1.5 : 1.0;
    const sharpBonus =
      1 +
      this.enchantments.sharpness * 0.18 +
      (this.activeMode === 'bedwars' ? this.bedwarsUpgrades.sharpness * 0.15 : 0);
    const roleBonus =
      this.activeMode === 'bedwars' && this.bedwarsRole === 'attacker' ? 1.25 : 1.0;
    const tierBonus = this.hasWeapon ? TIER_DAMAGE_SCALE[this.weaponTier] : 0.35;
    return (1 + this.rebirthLevel * 0.15) * domainBonus * sharpBonus * roleBonus * tierBonus;
  }

  public get cashMultiplier(): number {
    const riskBonus =
      this.activeRisk === 'high_risk' ? 1.6 : this.activeRisk === 'peaceful' ? 0.85 : 1.0;
    const lootingBonus = 1 + this.enchantments.looting * 0.25;
    return (1 + this.rebirthLevel * 0.15) * riskBonus * lootingBonus;
  }

  public get nextRebirthThreshold(): number | null {
    if (this.rebirthLevel >= 5) return null;
    return REBIRTH_THRESHOLDS[this.rebirthLevel];
  }

  public get miningProgressSnapshot(): MiningProgressState {
    if (!this.miningTarget) {
      return { active: false, progress: 0, blockName: '', remainingSeconds: 0 };
    }
    const progress = Math.min(1, this.miningTarget.elapsed / this.miningTarget.duration);
    const remainingSeconds = Math.max(0, this.miningTarget.duration - this.miningTarget.elapsed);
    return {
      active: true,
      progress,
      blockName: this.miningTarget.blockName,
      remainingSeconds,
    };
  }

  private loadPersistentState(): void {
    try {
      const savedBanked = Number(localStorage.getItem('skyvault_banked_v3') || '0');
      if (Number.isFinite(savedBanked) && savedBanked >= 0) this.bankedCash = savedBanked;
      const savedRebirth = Number(localStorage.getItem('skyvault_rebirth_v3') || '0');
      if (Number.isFinite(savedRebirth)) this.rebirthLevel = Math.min(5, Math.max(0, savedRebirth));
      const savedBw = Number(localStorage.getItem('skyvault_bw_kills_v3') || '0');
      if (Number.isFinite(savedBw)) this.bedwarsKills = Math.max(0, savedBw);
      const savedPir = Number(localStorage.getItem('skyvault_pir_kills_v3') || '0');
      if (Number.isFinite(savedPir)) this.piratesKills = Math.max(0, savedPir);
      const savedUser = localStorage.getItem('skyvault_username_v3');
      if (savedUser) this.username = savedUser;
      const savedTitle = localStorage.getItem('skyvault_title_v3');
      if (savedTitle) this.customTitle = savedTitle;
      const savedCostume = localStorage.getItem('skyvault_costume_v3') as CostumeId | null;
      if (savedCostume) this.activeCostume = savedCostume;
      const savedHomes = localStorage.getItem('skyvault_homes_v3');
      if (savedHomes) {
        const parsed = JSON.parse(savedHomes) as Array<HomeSlot | null>;
        if (Array.isArray(parsed) && parsed.length === 3) this.homes = parsed;
      }
      if (this.bankedCash >= VOID_KATANA_COST) this.katanaUnlocked = true;
    } catch {
      // Ignore storage errors
    }
  }

  public saveProgress(): void {
    try {
      localStorage.setItem('skyvault_banked_v3', String(Math.floor(this.bankedCash)));
      localStorage.setItem('skyvault_rebirth_v3', String(this.rebirthLevel));
      localStorage.setItem('skyvault_bw_kills_v3', String(this.bedwarsKills));
      localStorage.setItem('skyvault_pir_kills_v3', String(this.piratesKills));
      localStorage.setItem('skyvault_username_v3', this.username);
      localStorage.setItem('skyvault_title_v3', this.customTitle);
      localStorage.setItem('skyvault_costume_v3', this.activeCostume);
      localStorage.setItem('skyvault_homes_v3', JSON.stringify(this.homes));
    } catch {
      // Ignore
    }
  }

  public setProfile(username: string, customTitle: string, costume: CostumeId): void {
    this.username = username.trim().slice(0, 16) || 'PranavS';
    this.customTitle = customTitle.trim().slice(0, 24) || 'King of the Vault';
    this.activeCostume = costume;
    this.applyCostumeColors();
    this.refreshPlayerTitlePlate(true);
    this.saveProgress();
  }

  private clearProjectiles(): void {
    for (const p of this.projectiles) {
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
      this.scene.remove(p.mesh);
    }
    this.projectiles.length = 0;
  }

  public leaveLobbyCleanup(): void {
    this.miningTarget = null;
    this.clearProjectiles();
    this.hasteTimer = 0;
    this.doubleJumpPotionTimer = 0;
    this.defenseTimer = 0;
    this.deathState = 'alive';
    this.respawnTimer = 0;
  }

  public configureMode(
    mode: GameModeId,
    risk: LobbyRiskRule,
    options?: { queueSize?: BedwarsQueueSize; skipWaiting?: boolean }
  ): void {
    this.activeMode = mode;
    this.activeRisk = risk;
    this.deathState = 'alive';
    this.respawnTimer = 0;
    this.hp = this.maxHp;
    this.carriedCash = 0;
    this.miningTarget = null;
    this.workbenchPlaced = false;
    this.hasteTimer = 0;
    this.doubleJumpPotionTimer = 0;
    this.defenseTimer = 0;
    this.clearProjectiles();
    this.mobSystem.reset();

    if (mode === 'extraction_smp') {
      // True Bare-Hands Survival Start: $0, 0 items
      this.hasWeapon = false;
      this.hasAxe = false;
      this.hasPickaxe = false;
      this.hasSpade = false;
      this.hasShears = false;
      this.isGolemPickaxe = false;
      this.weaponTier = 0;
      this.axeTier = 0;
      this.pickTier = 0;
      this.spadeTier = 0;
      this.shearsTier = 0;
      this.armor = { helmet: -1, chestplate: -1, gauntlets: -1, leggings: -1, boots: -1 };
      this.inventory = createEmptyInventory();
      this.world.rebuildWorld(mode);
    } else if (mode === 'bedwars') {
      this.bedwarsQueueSize = options?.queueSize ?? this.bedwarsQueueSize;
      this.bedwarsPhase = options?.skipWaiting ? 'active' : 'waiting';
      this.bedwarsWaitTimer = 10.0;
      this.bedwarsUnfortifyTimer = 180.0;
      this.moonstoneGenTimer = 18.0;
      this.bedwarsUpgrades = { sharpness: 0, protection: 0, forge: 0, haste: 0 };
      this.inventory = createEmptyInventory();
      this.inventory.wool_blue = 32;
      this.inventory.stone = 16;
      this.inventory.iron_ore = 6;
      this.inventory.apple = 4;
      this.hasWeapon = true;
      this.weaponTier = 0;
      this.hasAxe = true;
      this.axeTier = 0;
      this.hasPickaxe = true;
      this.pickTier = 0;
      this.hasSpade = false;
      this.hasShears = true;
      this.shearsTier = 2;
      this.armor = { helmet: -1, chestplate: -1, gauntlets: -1, leggings: -1, boots: -1 };
      this.world.rebuildWorld(mode, {
        queueSize: this.bedwarsQueueSize,
        mapPreset: this.bedwarsMap,
        includeWaitingBox: !options?.skipWaiting,
      });
    } else {
      this.hasWeapon = true;
      this.hasAxe = true;
      this.hasPickaxe = true;
      this.hasSpade = false;
      this.hasShears = true;
      this.shearsTier = 2;
      this.world.rebuildWorld(mode);
    }

    this.world.crystalRespawnMultiplier = risk === 'peaceful' ? 0.65 : 1.0;
    this.spawnEnemiesForMode(mode);
  }

  public setBedwarsRole(role: BedwarsRole): void {
    this.bedwarsRole = role;
    this.setNotice(`Specialist Selected: ${role.toUpperCase()}`, 1.8);
  }

  public setBedwarsMap(mapPreset: BedwarsMapPreset): void {
    this.bedwarsMap = mapPreset;
    if (this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting') {
      this.world.rebuildWorld('bedwars', {
        queueSize: this.bedwarsQueueSize,
        mapPreset,
        includeWaitingBox: true,
      });
      this.spawnEnemiesForMode('bedwars');
    }
    this.setNotice(`Voted Map: ${mapPreset.replace('_', ' ')}`, 1.8);
  }

  public startBedwarsMatch(hotbar: HotbarSlot[], player: PlayerPhysicsState): void {
    if (this.activeMode !== 'bedwars' || this.bedwarsPhase === 'active') return;
    this.bedwarsPhase = 'active';
    this.bedwarsWaitTimer = 0;
    this.bedwarsUnfortifyTimer = 180.0;
    this.moonstoneGenTimer = 18.0;
    this.world.clearWaitingRoomBox();

    if (this.bedwarsRole === 'rusher') {
      this.addMaterial('wool_blue', 32, hotbar);
      this.addMaterial('ice_bridge', 2, hotbar);
      this.setNotice('Rusher Deployed: +32 Blue Wool & 2x Ice Bridge!', 3.2);
    } else if (this.bedwarsRole === 'defender') {
      this.addMaterial('blast_stone', 24, hotbar);
      this.addMaterial('plank', 24, hotbar);
      this.setNotice('Defender Deployed: +24 Blast-Proof Stone & +24 Planks!', 3.2);
    } else {
      this.weaponTier = 1; // Stone Sword
      this.equipGearSlot('weapon', 1, hotbar);
      this.setNotice('Attacker Deployed: Stone Sword & +25% Melee Damage!', 3.2);
    }

    respawnPlayerForMode(player, 'bedwars', false);
    this.sound.playUnlockKatana();
  }

  private clearRaiders(): void {
    for (const r of this.raiders) {
      r.plate.texture.dispose();
      this.scene.remove(r.group);
    }
    this.raiders.length = 0;
  }

  public spawnEnemiesForMode(mode: GameModeId): void {
    this.clearRaiders();

    if (mode === 'extraction_smp') {
      if (this.activeRisk === 'peaceful') return;
      const caveSpots = this.world.findDarkCaveSpawns(0, 0, 6);
      const fallbackSpots = [
        new THREE.Vector3(25.5, -5, 25.5),
        new THREE.Vector3(-25.5, -5, -25.5),
        new THREE.Vector3(34.5, -5, -34.5),
        new THREE.Vector3(-34.5, -5, 34.5),
      ];
      const spots = caveSpots.length >= 2 ? caveSpots : fallbackSpots;
      spots.forEach((pt, idx) => {
        const mod = idx % 4;
        const cfg =
          mod === 3
            ? {
                name: 'Magma Golem',
                tierLabel: 'DEEP CAVE · GOLEM',
                subTitle: 'Drops Golem Eye & Fur',
                mobKind: 'golem' as const,
                hp: 195,
                color: 0xf97316,
                armorColor: 0x451a03,
                accentHex: '#fb923c',
              }
            : mod === 1
              ? {
                  name: 'Draugr Knight',
                  tierLabel: 'DARK CAVE · DRAUGR',
                  subTitle: 'Drops Knight Fragment & Steel',
                  mobKind: 'draugr' as const,
                  hp: 125,
                  color: 0xf472b6,
                  armorColor: 0x334155,
                  accentHex: '#f472b6',
                }
              : mod === 2
                ? {
                    name: 'Frost Wraith',
                    tierLabel: 'DARK CAVE · WRAITH',
                    subTitle: 'Drops Lapis & Shadow Essence',
                    mobKind: 'wraith' as const,
                    hp: 95,
                    color: 0x38bdf8,
                    armorColor: 0x0c4a6e,
                    accentHex: '#38bdf8',
                  }
                : {
                    name: 'Cave Zombie',
                    tierLabel: 'DARK CAVE · UNDEAD',
                    subTitle: 'Drops Bone & Essence',
                    mobKind: 'zombie' as const,
                    hp: 75,
                    color: 0x22c55e,
                    armorColor: 0x15803d,
                    accentHex: '#4ade80',
                  };
        this.createRaiderEntity(idx, {
          ...cfg,
          x: pt.x,
          y: pt.y,
          z: pt.z,
        });
      });
    } else if (mode === 'bedwars') {
      const teamColors: Record<BedTeamName, { color: number; armor: number }> = {
        Red: { color: 0xf87171, armor: 0xdc2626 },
        Blue: { color: 0x60a5fa, armor: 0x2563eb },
        Green: { color: 0x4ade80, armor: 0x16a34a },
        Yellow: { color: 0xfde047, armor: 0xca8a04 },
        Aqua: { color: 0x22d3ee, armor: 0x0891b2 },
        Pink: { color: 0xf472b6, armor: 0xdb2777 },
        White: { color: 0xf8fafc, armor: 0x94a3b8 },
        Orange: { color: 0xfb923c, armor: 0xea580c },
      };
      const enemyBeds = this.world.beds.filter((b) => b.team !== 'Blue');
      enemyBeds.forEach((b, idx) => {
        const pal = teamColors[b.team];
        const mag = Math.hypot(b.x, b.z) || 1;
        const inwardX = b.x - (b.x / mag) * 1.8;
        const inwardZ = b.z - (b.z / mag) * 1.8;
        this.createRaiderEntity(idx, {
          name: `${b.team} Defender`,
          tierLabel: `${b.team.toUpperCase()} TEAM`,
          subTitle: 'Bed Guardian',
          mobKind: 'arena',
          x: inwardX + 0.5,
          y: 4,
          z: inwardZ + 0.5,
          hp: 95,
          color: pal.color,
          armorColor: pal.armor,
          accentHex: b.colorHex,
          teamTag: b.team,
        });
      });
    } else {
      const spots = [
        { name: 'Sky Contender', x: -23.5, z: 0.5, color: 0x22d3ee, armor: 0x0284c7, hex: '#22d3ee' },
        { name: 'Storm Duelist', x: 0.5, z: -23.5, color: 0xfacc15, armor: 0xd97706, hex: '#facc15' },
        { name: 'Center Warlord', x: 0.5, z: 0.5, color: 0xc084fc, armor: 0x7e22ce, hex: '#c084fc' },
        { name: 'Void Hunter', x: 0.5, z: 23.5, color: 0xf43f5e, armor: 0xbe123c, hex: '#fb7185' },
      ];
      spots.forEach((s, idx) => {
        this.createRaiderEntity(idx, {
          name: s.name,
          tierLabel: 'SKYWARS RIVAL',
          subTitle: 'Last Standing Wins',
          mobKind: 'arena',
          x: s.x,
          y: 4,
          z: s.z,
          hp: idx === 2 ? 150 : 85,
          color: s.color,
          armorColor: s.armor,
          accentHex: s.hex,
        });
      });
    }
  }

  private createRaiderEntity(
    id: number,
    cfg: {
      name: string;
      tierLabel: string;
      subTitle: string;
      mobKind: 'zombie' | 'draugr' | 'golem' | 'wraith' | 'arena';
      x: number;
      y: number;
      z: number;
      hp: number;
      color: number;
      armorColor: number;
      accentHex: string;
      teamTag?: BedTeamName;
    }
  ): void {
    const group = new THREE.Group();
    const scale = cfg.mobKind === 'golem' ? 1.25 : 1.0;
    const bodyMat = new THREE.MeshLambertMaterial({
      color: cfg.armorColor,
      emissive: cfg.armorColor,
      emissiveIntensity: 0.25,
    });
    const glowMat = new THREE.MeshLambertMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: 0.9,
    });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.52 * scale, 0.62 * scale, 0.32 * scale), bodyMat);
    legs.position.y = 0.31 * scale;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72 * scale, 0.66 * scale, 0.42 * scale), bodyMat);
    torso.position.y = 0.94 * scale;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.32 * scale, 0.46 * scale), glowMat);
    core.position.y = 0.96 * scale;
    const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.24 * scale, 0.46 * scale), glowMat);
    pauldronL.position.set(-0.46 * scale, 1.18 * scale, 0);
    const pauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.24 * scale, 0.46 * scale), glowMat);
    pauldronR.position.set(0.46 * scale, 1.18 * scale, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48 * scale, 0.44 * scale, 0.48 * scale), bodyMat);
    head.position.y = 1.52 * scale;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.14 * scale, 0.5 * scale), glowMat);
    visor.position.y = 1.54 * scale;

    const plate = createFloatingPlate(340, 118);
    plate.sprite.position.set(0, 2.38 * scale, 0);
    drawEnemyPlate(plate, cfg.tierLabel, cfg.name, cfg.subTitle, cfg.hp, cfg.hp, cfg.accentHex);

    group.add(legs, torso, core, pauldronL, pauldronR, head, visor, plate.sprite);
    group.position.set(cfg.x, cfg.y, cfg.z);
    this.scene.add(group);

    this.raiders.push({
      id,
      name: cfg.name,
      tierLabel: cfg.tierLabel,
      subTitle: cfg.subTitle,
      accentHex: cfg.accentHex,
      mobKind: cfg.mobKind,
      group,
      plate,
      homePos: new THREE.Vector3(cfg.x, cfg.y, cfg.z),
      pos: new THREE.Vector3(cfg.x, cfg.y, cfg.z),
      vel: new THREE.Vector3(),
      hp: cfg.hp,
      maxHp: cfg.hp,
      accentColor: cfg.color,
      alive: true,
      respawnTimer: 0,
      attackCooldown: 0,
      hitFlashTimer: 0,
      slowTimer: 0,
      bodyMat,
      teamTag: cfg.teamTag,
    });
  }

  private applyCostumeColors(): void {
    if (!this.playerArmorMat || !this.playerVisorMat) return;
    if (this.isCreator) {
      this.playerArmorMat.color.setHex(0x17131f);
      this.playerVisorMat.color.setHex(0x67e8f9);
      this.playerVisorMat.emissive.setHex(0x7c3aed);
    } else if (this.activeCostume === 'emerald_warden') {
      this.playerArmorMat.color.setHex(0x10b981);
      this.playerVisorMat.color.setHex(0x6ee7b7);
      this.playerVisorMat.emissive.setHex(0x059669);
    } else if (this.activeCostume === 'void_sovereign') {
      this.playerArmorMat.color.setHex(0x9333ea);
      this.playerVisorMat.color.setHex(0xfacc15);
      this.playerVisorMat.emissive.setHex(0x7e22ce);
    } else {
      this.playerArmorMat.color.setHex(0x0ea5e9);
      this.playerVisorMat.color.setHex(0x38bdf8);
      this.playerVisorMat.emissive.setHex(0x0284c7);
    }
  }

  private syncTierModelVisuals(): void {
    const signature = [
      this.weaponTier,
      this.axeTier,
      this.pickTier,
      this.spadeTier,
      this.shearsTier,
    ].join(':');
    if (signature === this.tierModelSignature) return;
    this.tierModelSignature = signature;

    replaceGroupModel(this.avatarSkyblade, buildSwordModel(false, this.weaponTier));
    replaceGroupModel(this.avatarAxe, buildToolModel('axe', this.axeTier));
    replaceGroupModel(this.avatarPickaxe, buildToolModel('pickaxe', this.pickTier));
    replaceGroupModel(this.avatarSpade, buildToolModel('spade', this.spadeTier));
    replaceGroupModel(this.avatarShears, buildToolModel('shears', this.shearsTier));
    replaceGroupModel(this.avatarKatana, buildSwordModel(true, 6));

    replaceGroupModel(this.fpSkyblade, buildSwordModel(false, this.weaponTier));
    replaceGroupModel(this.fpKnightSword, buildSwordModel(false, this.weaponTier));
    replaceGroupModel(this.fpMace, buildToolModel('mace', this.weaponTier));
    replaceGroupModel(this.fpSpear, buildToolModel('spear', this.weaponTier));
    replaceGroupModel(this.fpClub, buildToolModel('club', this.weaponTier));
    replaceGroupModel(this.fpDagger, buildToolModel('dagger', this.weaponTier));
    replaceGroupModel(this.fpWhip, buildToolModel('whip', this.weaponTier));
    replaceGroupModel(this.fpBow, buildToolModel('bow', this.weaponTier));
    replaceGroupModel(this.fpCrossbow, buildToolModel('crossbow', this.weaponTier));
    replaceGroupModel(this.fpBoomerang, buildToolModel('boomerang', this.weaponTier));
    replaceGroupModel(this.fpAxe, buildToolModel('axe', this.axeTier));
    replaceGroupModel(this.fpPickaxe, buildToolModel('pickaxe', this.pickTier));
    replaceGroupModel(this.fpSpade, buildToolModel('spade', this.spadeTier));
    replaceGroupModel(this.fpShears, buildToolModel('shears', this.shearsTier));
    replaceGroupModel(this.fpKatana, buildSwordModel(true, 6));
    this.fpKnightSword.scale.set(1.18, 1.15, 1.18);
  }

  private buildPlayerAvatar(): void {
    const suitMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    this.playerArmorMat = new THREE.MeshLambertMaterial({ color: 0x0ea5e9 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
    this.playerVisorMat = new THREE.MeshLambertMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
    });
    this.playerFaceTexture = createCreatorFaceTexture();

    const addBox = (
      parent: THREE.Object3D,
      size: [number, number, number],
      material: THREE.Material,
      position: [number, number, number]
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    };

    const goldMat = new THREE.MeshLambertMaterial({
      color: 0xfbbf24,
      emissive: 0x8a4b08,
      emissiveIntensity: 0.28,
    });
    const obsidianMat = new THREE.MeshLambertMaterial({ color: 0x17131f });
    const wingMat = new THREE.MeshLambertMaterial({
      color: 0x67e8f9,
      emissive: 0x0e7490,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const wingGoldMat = new THREE.MeshLambertMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });

    this.playerLeftLeg = new THREE.Group();
    this.playerLeftLeg.position.set(-0.13, 0.68, 0);
    addBox(this.playerLeftLeg, [0.22, 0.68, 0.24], suitMat, [0, -0.34, 0]);
    this.playerRightLeg = new THREE.Group();
    this.playerRightLeg.position.set(0.13, 0.68, 0);
    addBox(this.playerRightLeg, [0.22, 0.68, 0.24], suitMat, [0, -0.34, 0]);
    this.playerAvatar.add(this.playerLeftLeg, this.playerRightLeg);

    this.playerTorso = new THREE.Group();
    this.playerTorso.position.y = 1.0;
    addBox(this.playerTorso, [0.5, 0.64, 0.28], suitMat, [0, 0, 0]);
    addBox(this.playerTorso, [0.54, 0.42, 0.32], this.playerArmorMat, [0, 0.06, 0]);

    this.creatorArmor = new THREE.Group();
    addBox(this.creatorArmor, [0.56, 0.46, 0.08], obsidianMat, [0, 0.04, -0.18]);
    addBox(this.creatorArmor, [0.58, 0.045, 0.1], goldMat, [0, 0.275, -0.17]);
    addBox(this.creatorArmor, [0.58, 0.045, 0.1], goldMat, [0, -0.19, -0.17]);
    addBox(this.creatorArmor, [0.045, 0.43, 0.1], goldMat, [-0.28, 0.04, -0.17]);
    addBox(this.creatorArmor, [0.045, 0.43, 0.1], goldMat, [0.28, 0.04, -0.17]);
    addBox(this.creatorArmor, [0.22, 0.22, 0.07], this.playerVisorMat, [0, 0.04, -0.235]);
    addBox(this.creatorArmor, [0.26, 0.3, 0.3], obsidianMat, [-0.34, 0.27, 0]);
    addBox(this.creatorArmor, [0.26, 0.3, 0.3], obsidianMat, [0.34, 0.27, 0]);
    addBox(this.creatorArmor, [0.3, 0.055, 0.32], goldMat, [-0.34, 0.13, 0]);
    addBox(this.creatorArmor, [0.3, 0.055, 0.32], goldMat, [0.34, 0.13, 0]);
    this.playerTorso.add(this.creatorArmor);
    this.playerAvatar.add(this.playerTorso);

    this.playerHead = new THREE.Group();
    this.playerHead.position.y = 1.54;
    addBox(this.playerHead, [0.42, 0.42, 0.42], skinMat, [0, 0, 0]);
    const faceMat = new THREE.MeshLambertMaterial({ map: this.playerFaceTexture });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), faceMat);
    face.position.set(0, 0, -0.214);
    face.rotation.y = Math.PI;
    this.playerHead.add(face);
    this.playerAvatar.add(this.playerHead);

    this.playerLeftArm = new THREE.Group();
    this.playerLeftArm.position.set(-0.36, 1.24, 0);
    addBox(this.playerLeftArm, [0.18, 0.6, 0.2], this.playerArmorMat, [0, -0.22, 0]);
    this.playerAvatar.add(this.playerLeftArm);
    this.playerRightArm = new THREE.Group();
    this.playerRightArm.position.set(0.36, 1.24, 0);
    addBox(this.playerRightArm, [0.18, 0.6, 0.2], this.playerArmorMat, [0, -0.22, 0]);

    this.avatarSkyblade = buildSwordModel(false);
    this.avatarSkyblade.position.set(0, -0.46, -0.14);
    this.avatarSkyblade.rotation.x = -Math.PI / 2.6;
    this.avatarAxe = buildToolModel('axe');
    this.avatarAxe.position.set(0, -0.46, -0.14);
    this.avatarAxe.rotation.x = -Math.PI / 2.6;
    this.avatarAxe.visible = false;
    this.avatarPickaxe = buildToolModel('pickaxe');
    this.avatarPickaxe.position.set(0, -0.46, -0.14);
    this.avatarPickaxe.rotation.x = -Math.PI / 2.6;
    this.avatarPickaxe.visible = false;
    this.avatarSpade = buildToolModel('spade');
    this.avatarSpade.position.set(0, -0.46, -0.14);
    this.avatarSpade.rotation.x = -Math.PI / 2.6;
    this.avatarSpade.visible = false;
    this.avatarShears = buildToolModel('shears');
    this.avatarShears.position.set(0, -0.46, -0.14);
    this.avatarShears.rotation.x = -Math.PI / 2.6;
    this.avatarShears.visible = false;
    this.avatarKatana = buildSwordModel(true, 6);
    this.avatarKatana.position.set(0, -0.46, -0.14);
    this.avatarKatana.rotation.x = -Math.PI / 2.6;
    this.avatarKatana.visible = false;
    this.playerRightArm.add(
      this.avatarSkyblade,
      this.avatarAxe,
      this.avatarPickaxe,
      this.avatarSpade,
      this.avatarShears,
      this.avatarKatana
    );
    this.playerAvatar.add(this.playerRightArm);

    this.creatorCrown = new THREE.Group();
    this.creatorCrown.position.set(0, 1.84, 0);
    addBox(this.creatorCrown, [0.48, 0.07, 0.34], goldMat, [0, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.095;
      addBox(this.creatorCrown, [0.07, 0.18, 0.08], goldMat, [x, 0.11, 0]);
    }
    addBox(this.creatorCrown, [0.08, 0.09, 0.04], this.playerVisorMat, [0, 0.03, -0.18]);
    this.playerAvatar.add(this.creatorCrown);

    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.23, 1.18, 0.18);
      addBox(wing, [0.72, 0.12, 0.07], wingMat, [side * 0.35, 0, 0]);
      for (let feather = 0; feather < 3; feather++) {
        const x = side * (0.32 + feather * 0.12);
        const y = -0.1 - feather * 0.11;
        const primary = addBox(wing, [0.32, 0.075, 0.06], wingMat, [x, y, 0]);
        primary.rotation.z = side * -0.24;
        const tip = addBox(wing, [0.12, 0.045, 0.065], wingGoldMat, [x + side * 0.12, y - 0.025, -0.008]);
        tip.rotation.z = side * -0.24;
      }
      this.creatorWings.push(wing);
      this.playerAvatar.add(wing);
    }

    this.playerTitlePlate = createFloatingPlate(380, 130);
    this.playerTitlePlate.sprite.position.set(0, 2.48, 0);
    this.playerAvatar.add(this.playerTitlePlate.sprite);

    this.applyCostumeColors();
    this.scene.add(this.playerAvatar);
  }

  private buildFirstPersonViewmodel(): void {
    // Crisp 3D blocky right arm (sleeve + forearm + hand) visibly held in bottom-right viewport
    this.fpFistMesh = new THREE.Group();
    this.fpSleeveMat = new THREE.MeshLambertMaterial({
      color: 0x0ea5e9,
      emissive: 0x073047,
      emissiveIntensity: 0.35,
    });
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.18),
      this.fpSleeveMat
    );
    sleeve.position.set(0.06, -0.02, -0.02);
    const forearm = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.28, 0.17),
      new THREE.MeshLambertMaterial({
        color: 0xf1c27d,
        emissive: 0x4a2d12,
        emissiveIntensity: 0.2,
      })
    );
    forearm.position.set(0.06, 0.16, -0.06);
    this.fpFistMesh.add(sleeve, forearm);
    this.fpFistMesh.rotation.set(0.45, -0.25, 0.12);

    this.fpSkyblade = buildSwordModel(false);
    this.fpKnightSword = buildSwordModel(false);
    this.fpKnightSword.scale.set(1.18, 1.15, 1.18);
    this.fpMace = buildToolModel('mace');
    this.fpSpear = buildToolModel('spear');
    this.fpClub = buildToolModel('club');
    this.fpDagger = buildToolModel('dagger');
    this.fpWhip = buildToolModel('whip');
    this.fpBow = buildToolModel('bow');
    this.fpCrossbow = buildToolModel('crossbow');
    this.fpBoomerang = buildToolModel('boomerang');
    this.fpAxe = buildToolModel('axe');
    this.fpPickaxe = buildToolModel('pickaxe');
    this.fpSpade = buildToolModel('spade');
    this.fpShears = buildToolModel('shears');
    this.fpKatana = buildSwordModel(true);

    const allTools = [
      this.fpSkyblade,
      this.fpKnightSword,
      this.fpMace,
      this.fpSpear,
      this.fpClub,
      this.fpDagger,
      this.fpWhip,
      this.fpBow,
      this.fpCrossbow,
      this.fpBoomerang,
      this.fpAxe,
      this.fpPickaxe,
      this.fpSpade,
      this.fpShears,
      this.fpKatana,
    ];
    allTools.forEach((g) => {
      g.visible = false;
    });

    const blockMat = new THREE.MeshLambertMaterial({
      color: 0xb87d45,
      emissive: 0x38200c,
      emissiveIntensity: 0.2,
    });
    this.fpBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), blockMat);
    this.fpBlockMesh.position.set(0.04, 0.14, -0.08);
    this.fpBlockMesh.visible = false;

    this.fpWeaponAnchor.add(this.fpFistMesh, ...allTools, this.fpBlockMesh);
  }

  private buildSkyDomainRing(): void {
    const geo = new THREE.RingGeometry(3.2, 3.6, 36);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.skyDomainRing = new THREE.Mesh(geo, mat);
    this.skyDomainRing.rotation.x = -Math.PI / 2;
    this.skyDomainRing.visible = false;
    this.scene.add(this.skyDomainRing);
  }

  public refreshPlayerTitlePlate(force = false): void {
    const key = `${this.awakeningRankLabel}|${this.isSuperRank}|${this.isCreator}|${this.username}|${this.customTitle}|${formatCash(this.bankedCash)}`;
    if (!force && key === this.lastPlateKey) return;
    this.lastPlateKey = key;
    drawPlayerTitlePlate(
      this.playerTitlePlate,
      this.awakeningRankLabel,
      this.isSuperRank,
      this.isCreator,
      this.username,
      this.customTitle,
      this.bankedCash
    );
  }

  public setNotice(text: string, duration = 2.4): void {
    this.lastActionNotice = text;
    this.noticeTimer = duration;
  }

  public addMaterial(matId: MaterialId, qty: number, hotbar: HotbarSlot[]): void {
    if (qty <= 0) return;
    this.inventory[matId] = (this.inventory[matId] || 0) + qty;
    const meta = MATERIAL_META[matId];
    const shouldPutInHotbar =
      (meta.blockType !== undefined && matId !== 'wood_log') || meta.isConsumable;

    if (shouldPutInHotbar) {
      const slot = hotbar.find((s) => s.materialId === matId);
      if (slot) {
        slot.count = this.inventory[matId];
      } else {
        const emptyIdx = hotbar.findIndex((s) => s.kind === 'empty');
        if (emptyIdx !== -1) {
          hotbar[emptyIdx] = {
            id: matId,
            name: meta.name,
            shortName: meta.shortName,
            kind: meta.isConsumable
              ? 'consumable'
              : matId === 'workbench'
                ? 'workbench'
                : 'block',
            blockType: meta.blockType,
            materialId: matId,
            count: this.inventory[matId],
            sellPrice: meta.sellPrice,
            color: meta.color,
          };
        }
      }
    }
  }

  private equipGearSlot(
    target: 'weapon' | 'axe' | 'pickaxe' | 'spade' | 'shears',
    tier: GearTier,
    hotbar: HotbarSlot[],
    golemSpecial = false
  ): string {
    const tierName = TIER_NAMES[tier];
    let label = '';
    let shortName = '';
    if (target === 'weapon') {
      this.hasWeapon = true;
      this.weaponTier = tier;
      const wMeta = WEAPON_META[this.weaponClass];
      label = `${tierName} ${wMeta.name}`;
      shortName = wMeta.shortName;
    } else if (target === 'axe') {
      this.hasAxe = true;
      this.axeTier = tier;
      label = `${tierName} Axe`;
      shortName = 'Axe';
    } else if (target === 'pickaxe') {
      this.hasPickaxe = true;
      this.pickTier = tier;
      if (golemSpecial) {
        this.isGolemPickaxe = true;
        label = 'Golem Pickaxe';
        shortName = 'GolemP';
      } else {
        label = `${tierName} Pickaxe`;
        shortName = 'Pick';
      }
    } else if (target === 'spade') {
      this.hasSpade = true;
      this.spadeTier = tier;
      label = `${tierName} Spade`;
      shortName = 'Spade';
    } else {
      this.hasShears = true;
      this.shearsTier = tier;
      label = `${tierName} Shears`;
      shortName = 'Shears';
    }

    const slotData: HotbarSlot = {
      id: target,
      name: label,
      shortName,
      kind: target,
      count: null,
      color: golemSpecial ? '#38bdf8' : TIER_COLORS[tier],
    };

    const existingIdx = hotbar.findIndex((s) => s.kind === target);
    if (existingIdx !== -1) {
      hotbar[existingIdx] = slotData;
    } else {
      const preferredIdx =
        target === 'weapon' ? 0 : target === 'axe' ? 1 : target === 'pickaxe' ? 2 : 3;
      if (hotbar[preferredIdx]?.kind === 'empty') {
        hotbar[preferredIdx] = slotData;
      } else {
        const emptyIdx = hotbar.findIndex((s) => s.kind === 'empty');
        if (emptyIdx !== -1) hotbar[emptyIdx] = slotData;
        else hotbar[preferredIdx] = slotData;
      }
    }
    return label;
  }

  public syncHotbarPlaceableCounts(hotbar: HotbarSlot[]): void {
    for (let i = 0; i < hotbar.length; i++) {
      const s = hotbar[i];
      if (s.materialId) {
        const amt = this.inventory[s.materialId] ?? 0;
        if (amt <= 0 && (this.activeMode === 'extraction_smp' || s.kind === 'consumable')) {
          hotbar[i] = createEmptyHotbarSlot(i);
        } else {
          s.count = amt;
        }
      }
    }
  }

  public useConsumable(
    matId: MaterialId,
    hotbar: HotbarSlot[]
  ): { ok: boolean; message: string } {
    if ((this.inventory[matId] || 0) <= 0) {
      return { ok: false, message: `No ${MATERIAL_META[matId].name} left` };
    }

    this.inventory[matId] -= 1;
    this.syncHotbarPlaceableCounts(hotbar);
    this.sound.playDeposit();

    let msg = '';
    if (matId === 'apple') {
      this.hp = Math.min(this.maxHp, this.hp + 12);
      msg = 'Ate Apple (+12 HP)';
    } else if (matId === 'bread') {
      this.hp = Math.min(this.maxHp, this.hp + 24);
      msg = 'Ate Bread (+24 HP)';
    } else if (matId === 'bowl_of_rice') {
      this.hp = Math.min(this.maxHp, this.hp + 26);
      msg = 'Ate Bowl of Rice (+26 HP)';
    } else if (matId === 'potion_haste') {
      this.hasteTimer = 25.0;
      msg = 'Drank Haste Potion (+60% Mine Speed for 25s)';
    } else if (matId === 'potion_double_jump') {
      this.doubleJumpPotionTimer = 30.0;
      msg = 'Drank Double Jump Potion (30s)';
    } else if (matId === 'potion_defense') {
      this.defenseTimer = 25.0;
      msg = 'Drank Defense Potion (+30% Damage Block for 25s)';
    } else if (matId === 'potion_healing') {
      this.hp = Math.min(this.maxHp, this.hp + 45);
      msg = 'Drank Instant Healing Potion (+45 HP)';
    }
    this.setNotice(msg, 2.2);
    this.saveProgress();
    return { ok: true, message: msg };
  }

  public craftRecipe(
    recipeId: string,
    hotbar: HotbarSlot[]
  ): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return { ok: false, message: 'Unknown recipe' };

      if (recipe.requiresWorkbench && !this.workbenchPlaced && this.activeMode === 'extraction_smp') {
        return {
          ok: false,
          message: 'Craft & place a Workbench first, then Right-Click it!',
        };
      }

      for (const [mat, req] of Object.entries(recipe.ingredients) as Array<[MaterialId, number]>) {
        if ((this.inventory[mat] || 0) < req) {
          return {
            ok: false,
            message: `Need ${req}x ${MATERIAL_META[mat].name}`,
          };
        }
      }

      for (const [mat, req] of Object.entries(recipe.ingredients) as Array<[MaterialId, number]>) {
        this.inventory[mat] -= req;
      }
      this.syncHotbarPlaceableCounts(hotbar);

      if (recipe.outputType === 'material' && recipe.outputMaterial) {
        const count = recipe.outputCount ?? 1;
        this.addMaterial(recipe.outputMaterial, count, hotbar);
        this.sound.playPlace();
        this.saveProgress();
        const msg = `Crafted ${count}x ${MATERIAL_META[recipe.outputMaterial].name}!`;
        this.setNotice(msg, 2.2);
        return { ok: true, message: msg };
      }

      if (recipe.outputType === 'armor' && recipe.armorSlot && recipe.gearTier !== undefined) {
        const slot = recipe.armorSlot;
        const tier = recipe.gearTier;
        if (this.armor[slot] >= tier) {
          this.inventory.crafted_goods += tier + 1;
          this.sound.playPlace();
          this.saveProgress();
          const msg = `Crafted ${recipe.name} -> +${tier + 1}x Sellable Gear Crate!`;
          this.setNotice(msg, 2.2);
          return { ok: true, message: msg };
        }
        this.armor[slot] = tier;
        this.sound.playUnlockKatana();
        this.saveProgress();
        const msg = `Equipped ${recipe.name}! (Total Block: ${this.armorReductionPct}%)`;
        this.setNotice(msg, 2.5);
        return { ok: true, message: msg };
      }

      if (recipe.outputType === 'golem_pickaxe') {
        const label = this.equipGearSlot('pickaxe', 6, hotbar, true);
        this.sound.playUnlockKatana();
        this.saveProgress();
        const msg = `Forged Endgame ${label}!`;
        this.setNotice(msg, 2.8);
        return { ok: true, message: msg };
      }

      if (recipe.outputType === 'gear' && recipe.gearTarget && recipe.gearTier !== undefined) {
        const target = recipe.gearTarget;
        const tier = recipe.gearTier;
        if (recipe.id === 'craft_knight_sword_upgrade') {
          this.weaponClass = 'knight_sword';
        }
        const alreadyHasBetterOrEqual =
          (target === 'weapon' && this.hasWeapon && this.weaponTier >= tier && recipe.id !== 'craft_knight_sword_upgrade') ||
          (target === 'axe' && this.hasAxe && this.axeTier >= tier) ||
          (target === 'pickaxe' && this.hasPickaxe && this.pickTier >= tier) ||
          (target === 'spade' && this.hasSpade && this.spadeTier >= tier) ||
          (target === 'shears' && this.hasShears && this.shearsTier >= tier);

        if (alreadyHasBetterOrEqual) {
          const crateValue = Math.max(1, tier + 1);
          this.inventory.crafted_goods += crateValue;
          this.sound.playPlace();
          this.saveProgress();
          const msg = `Crafted ${recipe.name} -> +${crateValue}x Sellable Gear Crate!`;
          this.setNotice(msg, 2.2);
          return { ok: true, message: msg };
        }

        const label = this.equipGearSlot(target, tier, hotbar);
        this.sound.playUnlockKatana();
        this.saveProgress();
        const msg = `Crafted & Equipped ${label}!`;
        this.setNotice(msg, 2.5);
        return { ok: true, message: msg };
      }

      return { ok: false, message: 'Crafting error' };
    } finally {
      this.txLocked = false;
    }
  }

  public smeltRecipe(recipeId: string, hotbar: HotbarSlot[]): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const recipe = SMELTING_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return { ok: false, message: 'Unknown smelting recipe' };
      for (const [mat, req] of Object.entries(recipe.inputs) as Array<[MaterialId, number]>) {
        if ((this.inventory[mat] || 0) < req) {
          return { ok: false, message: `Need ${req}x ${MATERIAL_META[mat].name}` };
        }
      }
      for (const [mat, req] of Object.entries(recipe.inputs) as Array<[MaterialId, number]>) {
        this.inventory[mat] -= req;
      }
      this.addMaterial(recipe.outputMaterial, recipe.outputCount, hotbar);
      this.syncHotbarPlaceableCounts(hotbar);
      this.sound.playDeposit();
      this.saveProgress();
      const msg = `Smelted ${recipe.outputCount}x ${MATERIAL_META[recipe.outputMaterial].name}!`;
      this.setNotice(msg, 2.2);
      return { ok: true, message: msg };
    } finally {
      this.txLocked = false;
    }
  }

  public salvageGear(target: SalvageTarget, hotbar: HotbarSlot[]): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      let tier = -1;
      let label = '';
      if (target === 'weapon' && this.hasWeapon) {
        tier = this.weaponTier;
        label = `${TIER_NAMES[tier]} ${WEAPON_META[this.weaponClass].name}`;
        this.hasWeapon = false;
        this.weaponTier = 0;
      } else if (target === 'axe' && this.hasAxe) {
        tier = this.axeTier;
        label = `${TIER_NAMES[tier]} Axe`;
        this.hasAxe = false;
        this.axeTier = 0;
      } else if (target === 'pickaxe' && this.hasPickaxe) {
        tier = this.pickTier;
        label = this.isGolemPickaxe ? 'Golem Pickaxe' : `${TIER_NAMES[tier]} Pickaxe`;
        this.hasPickaxe = false;
        this.isGolemPickaxe = false;
        this.pickTier = 0;
      } else if (target === 'spade' && this.hasSpade) {
        tier = this.spadeTier;
        label = `${TIER_NAMES[tier]} Spade`;
        this.hasSpade = false;
        this.spadeTier = 0;
      } else if (target === 'shears' && this.hasShears) {
        tier = this.shearsTier;
        label = 'Iron Shears';
        this.hasShears = false;
        this.shearsTier = 0;
      } else if (
        (target === 'helmet' ||
          target === 'chestplate' ||
          target === 'gauntlets' ||
          target === 'leggings' ||
          target === 'boots') &&
        this.armor[target] >= 0
      ) {
        tier = this.armor[target];
        label = `${tier === 0 ? 'Leather' : TIER_NAMES[tier]} ${target}`;
        this.armor[target] = -1;
      } else {
        return { ok: false, message: `No ${target} equipped to salvage` };
      }

      if (target === 'weapon' || target === 'axe' || target === 'pickaxe' || target === 'spade' || target === 'shears') {
        const idx = hotbar.findIndex((s) => s.kind === target);
        if (idx !== -1) hotbar[idx] = createEmptyHotbarSlot(idx);
      }

      const safeTier = Math.max(0, Math.min(6, tier));
      const mat: MaterialId =
        target === 'helmet' ||
        target === 'chestplate' ||
        target === 'gauntlets' ||
        target === 'leggings' ||
        target === 'boots'
          ? safeTier === 0
            ? 'fur'
            : TIER_REQ_MAT[safeTier]
          : TIER_REQ_MAT[safeTier];
      const matAmt = target === 'spade' ? 1 : 2;
      this.addMaterial(mat, matAmt, hotbar);
      if (target === 'weapon' || target === 'axe' || target === 'pickaxe' || target === 'spade') {
        this.addMaterial('stick', 1, hotbar);
      }
      this.sound.playMine(true);
      this.saveProgress();
      const msg = `Salvaged ${label} -> +${matAmt} ${MATERIAL_META[mat].shortName}`;
      this.setNotice(msg, 2.4);
      return { ok: true, message: msg };
    } finally {
      this.txLocked = false;
    }
  }

  public switchWeaponClass(cls: WeaponClass, hotbar: HotbarSlot[]): string {
    this.weaponClass = cls;
    if (this.hasWeapon) {
      const label = this.equipGearSlot('weapon', this.weaponTier, hotbar);
      this.sound.playPlace();
      return `Switched weapon class to ${label}`;
    }
    this.sound.playPlace();
    return `Selected ${WEAPON_META[cls].name} blueprint — craft a Weapon at Workbench`;
  }

  public setSelectedArrow(arrow: ArrowType): void {
    this.selectedArrow = arrow;
    this.setNotice(`Selected ${ARROW_META[arrow].name}`, 1.8);
  }

  public upgradeEnchantment(key: keyof EnchantmentsState): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const lvl = this.enchantments[key];
      if (lvl >= 5) return { ok: false, message: `${key} is already Level V` };
      const cashCost = ENCHANT_CASH_COSTS[lvl];
      const essenceCost = ENCHANT_ESSENCE_COSTS[lvl];
      if (this.bankedCash < cashCost) {
        return { ok: false, message: `Need ${formatCash(cashCost)} Banked for Level ${lvl + 1}` };
      }
      if (this.inventory.shadow_essence < essenceCost) {
        return {
          ok: false,
          message: `Need ${essenceCost}x Shadow Essence (slay Cave Zombies/Raiders/Golems)`,
        };
      }
      this.bankedCash -= cashCost;
      this.inventory.shadow_essence -= essenceCost;
      this.enchantments[key] += 1;
      this.sound.playUnlockKatana();
      this.refreshPlayerTitlePlate();
      this.saveProgress();
      return { ok: true, message: `Enchanted ${key} to Level ${lvl + 1}!` };
    } finally {
      this.txLocked = false;
    }
  }

  public buyBedwarsItem(
    item:
      | 'wool'
      | 'blast_stone'
      | 'plank'
      | 'obsidian'
      | 'ice_bridge'
      | 'fireball'
      | 'diamond_sword'
      | 'iron_armor'
      | 'protector',
    hotbar: HotbarSlot[]
  ): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      if (this.activeMode === 'bedwars') {
        const payOre = (ore: 'iron_ore' | 'gold_ore' | 'diamond_ore' | 'moonstone_ore', amt: number, label: string) => {
          if ((this.inventory[ore] || 0) < amt) {
            return { ok: false, message: `Need ${amt}x ${label}` };
          }
          this.inventory[ore] -= amt;
          return null;
        };

        if (item === 'wool') {
          const err = payOre('iron_ore', 4, 'Iron');
          if (err) return err;
          this.addMaterial('wool_blue', 16, hotbar);
        } else if (item === 'plank') {
          const err = payOre('gold_ore', 4, 'Gold');
          if (err) return err;
          this.addMaterial('plank', 16, hotbar);
        } else if (item === 'blast_stone') {
          const err = payOre('iron_ore', 12, 'Iron');
          if (err) return err;
          this.addMaterial('blast_stone', 12, hotbar);
        } else if (item === 'obsidian') {
          const err = payOre('moonstone_ore', 2, 'Moonstone');
          if (err) return err;
          this.addMaterial('obsidian', 4, hotbar);
        } else if (item === 'ice_bridge') {
          const err = payOre('gold_ore', 6, 'Gold');
          if (err) return err;
          this.addMaterial('ice_bridge', 1, hotbar);
        } else if (item === 'fireball') {
          const err = payOre('gold_ore', 8, 'Gold');
          if (err) return err;
          this.addMaterial('fireball', 1, hotbar);
        } else if (item === 'diamond_sword') {
          const err = payOre('moonstone_ore', 2, 'Moonstone');
          if (err) return err;
          this.equipGearSlot('weapon', 4, hotbar);
        } else if (item === 'iron_armor') {
          const err = payOre('gold_ore', 10, 'Gold');
          if (err) return err;
          this.armor = { helmet: 2, chestplate: 2, gauntlets: 2, leggings: 2, boots: 2 };
        } else if (item === 'protector') {
          const err = payOre('diamond_ore', 2, 'Diamond');
          if (err) return err;
          this.addMaterial('protector', 1, hotbar);
        }

        this.sound.playPlace();
        this.saveProgress();
        return { ok: true, message: `Bought ${item.replace('_', ' ')}!` };
      }

      const cost = item === 'wool' ? 400 : item === 'obsidian' ? 3500 : 5000;
      if (this.bankedCash < cost) return { ok: false, message: `Need ${formatCash(cost)} Banked` };
      this.bankedCash -= cost;
      if (item === 'wool') {
        this.addMaterial('plank', 32, hotbar);
      } else if (item === 'obsidian') {
        this.addMaterial('obsidian', 8, hotbar);
      } else {
        this.addMaterial('protector', 1, hotbar);
      }
      this.sound.playPlace();
      this.saveProgress();
      return { ok: true, message: `Purchased ${item} bundle!` };
    } finally {
      this.txLocked = false;
    }
  }

  public buyBedwarsTeamUpgrade(
    key: keyof BedwarsUpgradeState
  ): { ok: boolean; message: string } {
    const lvl = this.bedwarsUpgrades[key];
    const maxLvl = key === 'sharpness' ? 2 : 3;
    if (lvl >= maxLvl) return { ok: false, message: `${key} is at Max Level!` };
    const diamondCost = key === 'sharpness' ? (lvl + 1) * 4 : (lvl + 1) * 2;
    if ((this.inventory.diamond_ore || 0) < diamondCost) {
      return { ok: false, message: `Need ${diamondCost}x Diamond Ore` };
    }
    this.inventory.diamond_ore -= diamondCost;
    this.bedwarsUpgrades[key] += 1;
    if (key === 'haste') {
      this.hasteTimer = 999;
    }
    this.sound.playUnlockKatana();
    this.setNotice(`Team Upgrade: ${key.toUpperCase()} Tier ${lvl + 1}!`, 2.4);
    return { ok: true, message: `Upgraded ${key} to Tier ${lvl + 1}!` };
  }

  public attemptRebirth(): { ok: boolean; message: string } {
    const threshold = this.nextRebirthThreshold;
    if (threshold === null) return { ok: false, message: 'Already at max Rebirth V!' };
    if (this.bankedCash < threshold) {
      return {
        ok: false,
        message: `Need ${formatCash(threshold)} Banked to reach ${AWAKENING_NAMES[this.rebirthLevel + 1]}`,
      };
    }
    if (this.txLocked) return { ok: false, message: 'Transaction busy' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      this.bankedCash -= threshold;
      this.rebirthLevel += 1;
      this.sound.playUnlockKatana();
      this.refreshPlayerTitlePlate(true);
      this.saveProgress();
      const msg = `REBIRTH COMPLETE! Now [${this.awakeningRankLabel}] (+${this.rebirthLevel * 15}% Power & Cash)`;
      this.setNotice(msg, 3.6);
      return { ok: true, message: msg };
    } finally {
      this.txLocked = false;
    }
  }

  public saveHome(slotIndex: number, pos: THREE.Vector3): string {
    if (slotIndex < 0 || slotIndex > 2) return 'Invalid home slot';
    this.homes[slotIndex] = {
      label: `Home ${slotIndex + 1}`,
      x: Math.round(pos.x * 10) / 10,
      y: Math.round(pos.y * 10) / 10,
      z: Math.round(pos.z * 10) / 10,
    };
    this.saveProgress();
    const msg = `Saved Home ${slotIndex + 1} at (${Math.round(pos.x)}, ${Math.round(pos.y)}, ${Math.round(pos.z)})`;
    this.setNotice(msg, 2.2);
    return msg;
  }

  public teleportToHome(slotIndex: number, player: PlayerPhysicsState): boolean {
    const h = this.homes[slotIndex];
    if (!h) {
      this.setNotice(`Home ${slotIndex + 1} is empty — set it first`, 2.2);
      return false;
    }
    player.position.set(h.x, h.y + 0.5, h.z);
    player.velocity.set(0, 0, 0);
    player.knockback.set(0, 0, 0);
    this.world.maybeStreamSmp(h.x, h.z);
    this.sound.playAbility(620);
    this.setNotice(`Teleported to ${h.label}`, 2.0);
    return true;
  }

  public randomTeleport(player: PlayerPhysicsState): string {
    if (this.activeMode !== 'extraction_smp') {
      return '/rtp is available in Extraction SMP';
    }
    const rx = Math.round((Math.random() - 0.5) * 4200);
    const rz = Math.round((Math.random() - 0.5) * 4200);
    this.world.streamSmpWindow(rx, rz);
    const sy =
      this.world.getGroundHeightAt(rx + 0.5, rz + 0.5) ??
      this.world.getSmpSurfaceHeightAt(rx, rz);
    player.position.set(rx + 0.5, sy, rz + 0.5);
    player.velocity.set(0, 0, 0);
    player.knockback.set(0, 0, 0);
    player.isGrounded = true;
    player.coyoteTimer = 0.11;
    player.doubleJumpUsed = false;
    this.spawnEnemiesForMode('extraction_smp');
    this.sound.playAbility(540);
    const msg = `RTP to (${rx}, ${sy}, ${rz})`;
    this.setNotice(msg, 2.8);
    return msg;
  }

  public removeProtectorClaim(id: string): void {
    const claim = this.world.protectorClaims.find((c) => c.id === id);
    if (claim) {
      this.world.breakBlockCompletely(claim.x, claim.y, claim.z);
    }
    this.world.protectorClaims = this.world.protectorClaims.filter((c) => c.id !== id);
  }

  public instantSellAll(
    hotbar: HotbarSlot[],
    inSafeVault = false
  ): { ok: boolean; earned: number; message: string } {
    if (this.txLocked) return { ok: false, earned: 0, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      let totalEarned = 0;

      for (const matId of Object.keys(this.inventory) as MaterialId[]) {
        const qty = this.inventory[matId] || 0;
        if (qty <= 0) continue;
        totalEarned += qty * MATERIAL_META[matId].sellPrice;
        this.inventory[matId] = 0;
      }

      if (totalEarned <= 0) {
        return {
          ok: false,
          earned: 0,
          message: 'Gather wood, ores, monster drops, or craft items to sell!',
        };
      }

      this.syncHotbarPlaceableCounts(hotbar);
      const vaultBonus = inSafeVault ? 1.25 : 1.0;
      const scaled = Math.round(totalEarned * this.cashMultiplier * vaultBonus);
      this.bankedCash += scaled;
      this.sound.playDeposit();
      this.refreshPlayerTitlePlate();
      this.checkKatanaUnlock();
      this.saveProgress();
      const msg = inSafeVault
        ? `Safe Vault Sale (+25% Bonus) -> +${formatCash(scaled)} Banked`
        : `Instant Sold Inventory -> +${formatCash(scaled)} Banked`;
      this.setNotice(msg, 2.8);
      return { ok: true, earned: scaled, message: msg };
    } finally {
      this.txLocked = false;
    }
  }

  public buyMarketListing(listingId: string, hotbar: HotbarSlot[]): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const idx = this.marketListings.findIndex((m) => m.id === listingId);
      if (idx === -1) return { ok: false, message: 'Listing no longer exists' };
      const listing = this.marketListings[idx];
      if (this.bankedCash < listing.totalPrice) return { ok: false, message: 'Insufficient Banked Cash' };
      this.bankedCash -= listing.totalPrice;
      this.addMaterial(listing.itemSlotId, listing.quantity, hotbar);
      this.marketListings.splice(idx, 1);
      this.sound.playDeposit();
      this.refreshPlayerTitlePlate();
      this.saveProgress();
      return { ok: true, message: `Bought ${listing.quantity}x ${listing.itemName}` };
    } finally {
      this.txLocked = false;
    }
  }

  public createMarketListing(
    matId: MaterialId,
    quantity: number,
    totalPrice: number,
    hotbar: HotbarSlot[]
  ): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const qty = Math.floor(quantity);
      const price = Math.floor(totalPrice);
      if (qty <= 0 || price <= 0) return { ok: false, message: 'Invalid quantity or price' };

      if ((this.inventory[matId] || 0) < qty) {
        return { ok: false, message: `Not enough ${MATERIAL_META[matId].name}` };
      }
      this.inventory[matId] -= qty;
      this.syncHotbarPlaceableCounts(hotbar);

      const itemName = MATERIAL_META[matId].name;
      this.marketListings.unshift({
        id: `m_${Date.now()}_${this.txNonce}`,
        seller: this.username,
        itemSlotId: matId,
        itemName,
        quantity: qty,
        totalPrice: price,
      });
      this.sound.playPlace();
      this.saveProgress();
      return { ok: true, message: `Listed ${qty}x ${itemName} for ${formatCash(price)}` };
    } finally {
      this.txLocked = false;
    }
  }

  public fulfillBuyOrder(orderId: string, hotbar: HotbarSlot[]): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const idx = this.buyOrders.findIndex((b) => b.id === orderId);
      if (idx === -1) return { ok: false, message: 'Buy order expired' };
      const order = this.buyOrders[idx];
      if ((this.inventory[order.itemSlotId] || 0) < order.quantity) {
        return { ok: false, message: `Need ${order.quantity}x ${order.itemName}` };
      }
      this.inventory[order.itemSlotId] -= order.quantity;
      this.syncHotbarPlaceableCounts(hotbar);

      const payout = Math.round(order.quantity * order.pricePerUnit * this.cashMultiplier);
      this.bankedCash += payout;
      this.buyOrders.splice(idx, 1);
      this.sound.playDeposit();
      this.refreshPlayerTitlePlate();
      this.checkKatanaUnlock();
      this.saveProgress();
      return { ok: true, message: `Fulfilled order -> +${formatCash(payout)} Banked` };
    } finally {
      this.txLocked = false;
    }
  }

  public placeBulkBuyOrder(
    matId: MaterialId,
    quantity: number,
    pricePerUnit: number
  ): { ok: boolean; message: string } {
    if (this.txLocked) return { ok: false, message: 'Transaction locked' };
    this.txLocked = true;
    try {
      this.txNonce += 1;
      const qty = Math.floor(quantity);
      const unit = Math.floor(pricePerUnit);
      const total = qty * unit;
      if (qty <= 0 || unit <= 0) return { ok: false, message: 'Invalid order values' };
      if (this.bankedCash < total) return { ok: false, message: 'Insufficient Banked Cash' };

      this.bankedCash -= total;
      this.buyOrders.unshift({
        id: `b_${Date.now()}_${this.txNonce}`,
        buyer: this.username,
        itemSlotId: matId,
        itemName: MATERIAL_META[matId].name,
        quantity: qty,
        pricePerUnit: unit,
      });
      this.refreshPlayerTitlePlate();
      this.saveProgress();
      return { ok: true, message: `Escrowed ${formatCash(total)} for ${qty}x ${MATERIAL_META[matId].name}` };
    } finally {
      this.txLocked = false;
    }
  }

  private checkKatanaUnlock(): void {
    if (!this.katanaUnlocked && this.bankedCash >= VOID_KATANA_COST) {
      this.katanaUnlocked = true;
      this.sound.playUnlockKatana();
      this.setNotice('UNLOCKED: 50B GOATed Void Katana!', 4.5);
    }
  }

  private hotbarBlockCount(hotbar: HotbarSlot[], blockType: BlockType): number {
    return hotbar.reduce((count, slot) => {
      if (
        (slot.kind !== 'block' && slot.kind !== 'workbench') ||
        slot.blockType !== blockType
      ) {
        return count;
      }
      return count + (slot.count === null ? Number.POSITIVE_INFINITY : slot.count);
    }, 0);
  }

  private addMinedBlockToHotbar(blockType: BlockType, hotbar: HotbarSlot[]): boolean {
    const existing = hotbar.find(
      (slot) =>
        (slot.kind === 'block' || slot.kind === 'workbench') &&
        slot.blockType === blockType
    );
    if (existing) {
      if (existing.count === null) return true;
      existing.count += 1;
      if (existing.materialId) {
        this.inventory[existing.materialId] = (this.inventory[existing.materialId] || 0) + 1;
      }
      return true;
    }

    const materialId = (Object.keys(MATERIAL_META) as MaterialId[]).find(
      (id) => id !== 'wood_log' && MATERIAL_META[id].blockType === blockType
    );
    if (materialId) {
      this.addMaterial(materialId, 1, hotbar);
      return hotbar.some((slot) => slot.materialId === materialId);
    }

    const emptyIndex = hotbar.findIndex((slot) => slot.kind === 'empty');
    if (emptyIndex === -1) return false;

    const name =
      BLOCK_DISPLAY_NAMES[blockType] || BlockType[blockType].replace(/_/g, ' ');
    const color = BLOCK_DROP_COLORS[blockType] ?? 0x94a3b8;
    hotbar[emptyIndex] = {
      id: `block_${blockType}`,
      name,
      shortName: name.slice(0, 8),
      kind: 'block',
      blockType,
      count: 1,
      color: `#${color.toString(16).padStart(6, '0')}`,
    };
    return true;
  }

  public triggerPlayerDeath(player: PlayerPhysicsState, reason: string): void {
    this.sound.playVoidFall();
    const dropped = Math.floor(this.carriedCash * 0.6);
    this.carriedCash = Math.max(0, this.carriedCash - dropped);
    this.comboCount = 0;
    this.miningTarget = null;

    if (this.activeMode === 'skywars') {
      this.deathState = 'skywars_spectator';
      player.isSpectator = true;
      player.position.y = Math.max(8, player.position.y + 6);
      this.setNotice(`Eliminated in Skywars (${reason}) — Spectator Mode`, 4.0);
    } else if (this.activeMode === 'bedwars') {
      if (this.bedwarsPhase === 'waiting') {
        respawnPlayerForMode(player, 'bedwars', true);
        return;
      }
      const blueBed = this.world.beds.find((b) => b.team === 'Blue');
      if (blueBed && !blueBed.alive) {
        this.deathState = 'skywars_spectator';
        player.isSpectator = true;
        player.position.y = 12;
        this.setNotice('Blue Bed Broken — Eliminated!', 4.0);
      } else {
        this.deathState = 'bedwars_respawn';
        this.respawnTimer = 3.0;
        this.setNotice('Respawning at Blue Base in 3s...', 3.0);
      }
    } else {
      this.deathState = 'smp_timer';
      this.respawnTimer = 5.0;
      this.setNotice(
        dropped > 0
          ? `${reason} — Dropped 60% loot (${formatCash(dropped)})`
          : `${reason} — 5s Respawn Timer`,
        3.5
      );
    }
  }

  public instantRevive(player: PlayerPhysicsState, usePaidToken: boolean): boolean {
    if (this.deathState === 'alive') return false;
    if (usePaidToken) {
      if (this.bankedCash < 1500) return false;
      this.bankedCash -= 1500;
    }
    this.deathState = 'alive';
    this.respawnTimer = 0;
    this.hp = this.maxHp;
    respawnPlayerForMode(player, this.activeMode);
    this.world.maybeStreamSmp(player.position.x, player.position.z);
    this.sound.playDeposit();
    this.setNotice('Revived at Spawn!', 2.0);
    this.saveProgress();
    return true;
  }

  public triggerAbility(
    index: number,
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    hotbar: HotbarSlot[]
  ): void {
    if (this.deathState !== 'alive') return;
    const ab = this.abilities[index];
    if (!ab || ab.cooldown > 0) return;

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();

    if (ab.id === 'dash') {
      ab.cooldown = ab.maxCooldown;
      const hLen = Math.hypot(dir.x, dir.z) || 1;
      player.knockback.x += (dir.x / hLen) * 16.5;
      player.knockback.z += (dir.z / hLen) * 16.5;
      player.velocity.y = Math.max(player.velocity.y, 4.2);
      this.sound.playAbility(480);
      this.particles.emit(player.position.x, player.position.y + 0.9, player.position.z, 0x38bdf8, 16, 6);
      this.setNotice('Shadow Dash!', 1.3);
    } else if (ab.id === 'slash') {
      ab.cooldown = ab.maxCooldown;
      this.swingTimer = 0.28;
      this.sound.playAbility(640);
      this.particles.emit(
        player.position.x + dir.x * 2,
        player.position.y + 1.2,
        player.position.z + dir.z * 2,
        0xd946ef,
        20,
        8
      );
      const dmg = Math.round(48 * this.powerMultiplier);
      for (const r of this.raiders) {
        if (!r.alive) continue;
        if (r.pos.distanceTo(player.position) <= 6.2) {
          this.damageRaider(r, dmg, player, 13.5, 6.2, true, hotbar);
        }
      }
      for (const mob of this.mobSystem.mobs) {
        if (mob.alive && mob.pos.distanceTo(player.position) <= 6.2) {
          this.damageBlockyMob(mob, dmg, player, 13.5, 6.2, hotbar, true);
        }
      }
      const near = this.world.getCrystalsNear(
        player.position.x + dir.x * 2.5,
        player.position.y + 1,
        player.position.z + dir.z * 2.5,
        3.2
      );
      for (const c of near) {
        this.completeBlockBreak(c.x, c.y, c.z, true, hotbar);
      }
      this.setNotice('Void Slash!', 1.5);
    } else if (ab.id === 'slam') {
      ab.cooldown = ab.maxCooldown;
      player.velocity.y = -18;
      this.sound.playAbility(210);
      this.particles.emit(player.position.x, player.position.y + 0.3, player.position.z, 0xfacc15, 24, 9.5, 0.16);
      const dmg = Math.round(62 * this.powerMultiplier);
      for (const r of this.raiders) {
        if (!r.alive) continue;
        if (r.pos.distanceTo(player.position) <= 7.0) {
          this.damageRaider(r, dmg, player, 16, 8.5, false, hotbar);
        }
      }
      for (const mob of this.mobSystem.mobs) {
        if (mob.alive && mob.pos.distanceTo(player.position) <= 7.0) {
          this.damageBlockyMob(mob, dmg, player, 16, 8.5, hotbar, false);
        }
      }
      this.setNotice('Meteor Slam!', 1.6);
    } else if (ab.id === 'domain') {
      ab.cooldown = ab.maxCooldown;
      ab.activeTimer = 6.5;
      this.sound.playUnlockKatana();
      this.particles.emit(player.position.x, player.position.y + 1, player.position.z, 0x34d399, 22, 7);
      this.setNotice('Sky Domain Activated (+50% Power & Speed)!', 2.4);
    }
  }

  private damageRaider(
    hitRaider: SkyRaider,
    dmg: number,
    player: PlayerPhysicsState,
    kbForce: number,
    upForce: number,
    isKatana: boolean,
    hotbar: HotbarSlot[]
  ): void {
    hitRaider.hp -= dmg;
    hitRaider.hitFlashTimer = 0.14;
    hitRaider.bodyMat.emissive.setHex(0xffffff);
    hitRaider.bodyMat.emissiveIntensity = 0.95;

    const kbMult = 1 + this.enchantments.knockback * 0.22;
    const kdx = hitRaider.pos.x - player.position.x;
    const kdz = hitRaider.pos.z - player.position.z;
    const kLen = Math.hypot(kdx, kdz) || 1;
    hitRaider.vel.x = (kdx / kLen) * kbForce * kbMult;
    hitRaider.vel.z = (kdz / kLen) * kbForce * kbMult;
    hitRaider.vel.y = upForce;

    drawEnemyPlate(
      hitRaider.plate,
      hitRaider.tierLabel,
      hitRaider.name,
      hitRaider.subTitle,
      hitRaider.hp,
      hitRaider.maxHp,
      hitRaider.accentHex
    );

    this.particles.emit(
      hitRaider.pos.x,
      hitRaider.pos.y + 1.0,
      hitRaider.pos.z,
      isKatana ? 0xd946ef : 0xfacc15,
      isKatana ? 16 : 12,
      6.5
    );

    if (hitRaider.hp <= 0) {
      hitRaider.alive = false;
      hitRaider.group.visible = false;
      if (this.activeMode === 'bedwars' && hitRaider.teamTag) {
        const bed = this.world.beds.find((b) => b.team === hitRaider.teamTag);
        hitRaider.respawnTimer = bed && bed.alive ? 3.5 : 99999;
      } else if (this.activeMode === 'skywars') {
        hitRaider.respawnTimer = 99999;
      } else {
        hitRaider.respawnTimer = 14.0;
      }

      // True Survival Economy: Mobs drop monster materials ONLY ($0 direct cash)
      const lootingExtra = Math.random() < this.enchantments.looting * 0.2 ? 1 : 0;
      const essenceDrop = 1 + lootingExtra;
      this.addMaterial('shadow_essence', essenceDrop, hotbar);

      let secondaryDropLabel = '';
      if (hitRaider.mobKind === 'golem') {
        this.addMaterial('golem_eye', 1, hotbar);
        this.addMaterial('fur', 2 + lootingExtra, hotbar);
        secondaryDropLabel = `+1 Golem Eye & +${2 + lootingExtra} Fur`;
      } else if (hitRaider.mobKind === 'draugr') {
        const fragDrop = 1 + (Math.random() > 0.65 ? 1 : 0);
        this.addMaterial('knight_fragment', fragDrop, hotbar);
        this.addMaterial('raider_steel', 1 + lootingExtra, hotbar);
        secondaryDropLabel = `+${fragDrop} Knight Fragment & +${1 + lootingExtra} Steel`;
      } else if (hitRaider.mobKind === 'wraith') {
        const lapisDrop = 2 + lootingExtra;
        this.addMaterial('lapis_ore', lapisDrop, hotbar);
        secondaryDropLabel = `+${lapisDrop} Lapis Lazuli`;
      } else if (hitRaider.mobKind === 'zombie') {
        const boneDrop = 1 + (Math.random() > 0.5 ? 1 : 0) + lootingExtra;
        this.addMaterial('bone', boneDrop, hotbar);
        secondaryDropLabel = `+${boneDrop} Bone`;
      } else {
        this.addMaterial('iron_ore', 2, hotbar);
        secondaryDropLabel = '+2 Iron Ore';
      }

      if (this.activeMode === 'bedwars') this.bedwarsKills += 1;
      else if (this.activeMode === 'skywars' || this.activeMode === 'extraction_smp') {
        this.piratesKills += 1;
      }
      this.saveProgress();
      this.particles.emit(
        hitRaider.pos.x,
        hitRaider.pos.y + 1.0,
        hitRaider.pos.z,
        hitRaider.accentColor,
        20,
        7.5,
        0.18
      );
      this.setNotice(`Slain ${hitRaider.name}! +${essenceDrop} Shadow Essence & ${secondaryDropLabel}`);
    }
  }

  private damageBlockyMob(
    mob: OriginalMob,
    damage: number,
    player: PlayerPhysicsState,
    knockback: number,
    upwardForce: number,
    hotbar: HotbarSlot[],
    isKatana: boolean
  ): void {
    const defeated = this.mobSystem.damage(mob, damage, player.position, knockback, upwardForce);
    this.particles.emit(
      mob.pos.x,
      mob.pos.y + 0.9,
      mob.pos.z,
      isKatana ? 0xd946ef : 0xfacc15,
      10,
      5.5
    );
    if (!defeated) return;

    let lootLabel = '';
    if (mob.kind === 'meadow_woolly') {
      this.addMaterial('wool_white', 1, hotbar);
      this.addMaterial('raw_mutton', 1, hotbar);
      lootLabel = '+1 White Wool & +1 Raw Mutton';
    } else if (mob.kind === 'highland_horn') {
      this.addMaterial('leather', 1, hotbar);
      this.addMaterial('raw_beef', 1, hotbar);
      lootLabel = '+1 Leather & +1 Raw Beef';
    } else if (mob.kind === 'cluckling') {
      this.addMaterial('feather', 1, hotbar);
      this.addMaterial('raw_poultry', 1, hotbar);
      lootLabel = '+1 Feather & +1 Raw Poultry';
    } else if (mob.kind === 'dusk_stalker') {
      this.addMaterial('shadow_essence', 1, hotbar);
      this.addMaterial('iron_ore', 1, hotbar);
      this.carriedCash += 15;
      lootLabel = '+1 Shadow Essence, +1 Iron & $15';
    } else {
      this.addMaterial('gold_ingot', 2, hotbar);
      this.addMaterial('moonstone_shard', 1, hotbar);
      this.carriedCash += 80;
      lootLabel = '+2 Gold & +1 Moonstone Shard';
    }

    this.piratesKills += 1;
    this.saveProgress();
    this.sound.playMine(true);
    this.particles.emit(mob.pos.x, mob.pos.y + 0.9, mob.pos.z, 0x34d399, 20, 7.5, 0.16);
    this.setNotice(`Defeated ${mob.name}! ${lootLabel}`, 2.8);
  }

  private completeBlockBreak(
    x: number,
    y: number,
    z: number,
    _isKatana: boolean,
    hotbar: HotbarSlot[],
    activeSlot?: HotbarSlot,
    toolTier = 0
  ): void {
    const preCell = this.world.getBlock(x, y, z);
    if (!preCell) return;

    const removed = this.world.breakBlockCompletely(x, y, z);
    if (!removed) return;

    const blockCountBefore = this.hotbarBlockCount(hotbar, removed.type);
    const crystalInfo = CRYSTAL_DATA[removed.type];
    const unbreakingBonus = Math.random() < this.enchantments.unbreaking * 0.12 ? 1 : 0;
    this.particles.emit(
      x + 0.5,
      y + 0.5,
      z + 0.5,
      BLOCK_DROP_COLORS[removed.type] ?? 0x94a3b8,
      8,
      4.0
    );

    if (removed.type === BlockType.WILD_FLOWER) {
      this.sound.playMine(true);
      return;
    }

    if (PICKAXE_REQUIRED_BLOCKS.has(removed.type) && activeSlot?.kind !== 'pickaxe') {
      this.sound.playMine(true);
      this.setNotice('Requires Pickaxe!', 1.8);
      return;
    }

    if (
      removed.type === BlockType.OBSIDIAN &&
      (activeSlot?.kind !== 'pickaxe' || (toolTier !== 4 && toolTier !== 5))
    ) {
      this.sound.playMine(true);
      this.setNotice('Requires Diamond or Moonstone Pickaxe!', 2.0);
      return;
    }

    if (
      MOONSTONE_SILK_BLOCKS.has(removed.type) &&
      activeSlot?.kind === 'pickaxe' &&
      toolTier === 5
    ) {
      this.sound.playMine(true);
      const materialId = MOONSTONE_SILK_MATERIALS[removed.type];
      if (!materialId) {
        this.setNotice('Could not collect this block.', 1.8);
        return;
      }
      this.addMaterial(materialId, 1, hotbar);
      const itemName = BLOCK_DISPLAY_NAMES[removed.type] || 'Block';
      if (hotbar.some((slot) => slot.materialId === materialId)) {
        this.setNotice(`Mined +1 ${itemName}`, 1.8);
      } else {
        this.setNotice(`Mined +1 ${itemName} (inventory; hotbar full)`, 2.2);
      }
      return;
    }

    let choppedTrunks = 0;
    if (removed.type === BlockType.WOOD_TRUNK && activeSlot?.kind === 'axe' && toolTier === 5) {
      for (let offset = 1; offset <= 6; offset++) {
        const above = this.world.getBlock(x, y + offset, z);
        if (!above || above.type !== BlockType.WOOD_TRUNK) break;
        const chopped = this.world.breakBlockCompletely(x, y + offset, z);
        if (!chopped) break;
        choppedTrunks += 1;
        this.particles.emit(
          chopped.x + 0.5,
          chopped.y + 0.5,
          chopped.z + 0.5,
          BLOCK_DROP_COLORS[chopped.type] ?? 0x734b30,
          8,
          4.0
        );
      }
    }

    if (crystalInfo) {
      this.sound.playMine(true);
      const count = 1 + unbreakingBonus;
      this.addMaterial(crystalInfo.materialId as MaterialId, count, hotbar);
      this.setNotice(`Mined +${count} ${crystalInfo.name} (Sell in B/E or Vault!)`);
    } else if (removed.type === BlockType.WOOD_TRUNK) {
      this.sound.playMine(true);
      const gained = 1 + choppedTrunks + unbreakingBonus;
      this.addMaterial('wood_log', gained, hotbar);
      this.setNotice(`Gathered +${gained} Oak Wood Log (Press B/E to Craft Planks)`, 2.2);
    } else if (removed.type === BlockType.LEAVES) {
      this.sound.playMine(true);
      const r = Math.random();
      if (r < 0.28) {
        this.addMaterial('apple', 1, hotbar);
        this.setNotice('Dropped +1 Apple (+12 HP Food)', 1.8);
      } else if (r < 0.7) {
        this.addMaterial('stick', 1, hotbar);
        this.setNotice('Dropped +1 Wood Stick', 1.6);
      } else {
        this.addMaterial('wood_log', 1, hotbar);
        this.setNotice('Dropped +1 Oak Wood Log', 1.6);
      }
    } else if (removed.type === BlockType.OAK_PLANK) {
      this.sound.playMine(true);
      this.addMaterial('plank', 1, hotbar);
    } else if (removed.type === BlockType.WORKBENCH) {
      this.sound.playMine(true);
      this.addMaterial('workbench', 1, hotbar);
      this.setNotice('Picked up Workbench', 1.6);
    } else if (removed.type === BlockType.STONE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('stone', gained, hotbar);
      this.setNotice(`Mined +${gained} Stone`, 1.5);
    } else if (removed.type === BlockType.COAL_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('coal_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Coal`, 1.8);
    } else if (removed.type === BlockType.IRON_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('iron_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Iron Ore!`, 2.0);
    } else if (removed.type === BlockType.GOLD_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('gold_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Gold Ore!`, 2.0);
    } else if (removed.type === BlockType.LAPIS_ORE) {
      this.sound.playMine(true);
      const gained = 2 + unbreakingBonus;
      this.addMaterial('lapis_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Lapis Lazuli!`, 2.0);
    } else if (removed.type === BlockType.EMERALD_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('emerald_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Emerald!`, 2.2);
    } else if (removed.type === BlockType.DIAMOND_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('diamond_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Diamond!`, 2.2);
    } else if (removed.type === BlockType.MOONSTONE_ORE) {
      this.sound.playMine(true);
      const gained = 1 + unbreakingBonus;
      this.addMaterial('moonstone_ore', gained, hotbar);
      this.setNotice(`Mined +${gained} Moonstone / Lunite!`, 2.4);
    } else if (removed.type === BlockType.LOOT_CHEST) {
      this.sound.playDeposit();
      this.addMaterial('plank', 16, hotbar);
      this.addMaterial('iron_ore', 4, hotbar);
      this.addMaterial('diamond_ore', 2, hotbar);
      this.addMaterial('apple', 2, hotbar);
      const nextTier = Math.min(5, this.weaponTier + 1) as GearTier;
      this.equipGearSlot('weapon', nextTier, hotbar);
      this.setNotice('Loot Chest: +16 Planks, +4 Iron, +2 Diamond & Weapon Upgrade!', 2.6);
    } else if (removed.type === BlockType.BED_BLOCK) {
      this.sound.playUnlockKatana();
      this.addMaterial('diamond_ore', 4, hotbar);
      this.setNotice('BED DESTROYED! +4 Diamond Ore', 3.0);
    } else if (removed.type === BlockType.OBSIDIAN) {
      this.sound.playMine(true);
      this.addMaterial('obsidian', 1, hotbar);
      this.setNotice('Mined +1 Obsidian!', 2.0);
    } else {
      this.sound.playPlace();
    }

    if (this.hotbarBlockCount(hotbar, removed.type) <= blockCountBefore) {
      if (!this.addMinedBlockToHotbar(removed.type, hotbar)) {
        this.setNotice(`Hotbar full — couldn't keep ${BLOCK_DISPLAY_NAMES[removed.type] || 'block'}.`, 2.2);
      }
    }
  }

  private fireRangedProjectile(
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera
  ): boolean {
    if (this.attackCooldown > 0) return false;
    if (this.world.isInSafeSpawnZone(player.position)) {
      this.setNotice('Safe Spawn Zone (±20) — Combat Disabled', 1.6);
      this.attackCooldown = 0.4;
      return true;
    }

    const cls = this.weaponClass;
    const wMeta = WEAPON_META[cls];
    const isBoomerang = cls === 'boomerang';

    if (!isBoomerang && (this.inventory.arrow || 0) <= 0 && this.activeMode === 'extraction_smp') {
      this.setNotice('Out of Arrows! Craft 12x Arrows at Workbench', 2.0);
      this.attackCooldown = 0.4;
      return true;
    }

    if (!isBoomerang && this.activeMode === 'extraction_smp') {
      this.inventory.arrow = Math.max(0, (this.inventory.arrow || 0) - 1);
    }

    this.attackCooldown = wMeta.cooldown;
    this.swingTimer = 0.24;
    this.sound.playSwing(false);

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const spawnPos = new THREE.Vector3(
      player.position.x,
      player.position.y + player.eyeHeight - 0.1,
      player.position.z
    ).addScaledVector(dir, 0.7);

    const arrowInfo = ARROW_META[this.selectedArrow];
    const geo = isBoomerang
      ? new THREE.BoxGeometry(0.45, 0.08, 0.28)
      : new THREE.BoxGeometry(0.08, 0.08, 0.55);
    const mat = new THREE.MeshBasicMaterial({
      color: isBoomerang ? 0xf59e0b : arrowInfo.hex,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(spawnPos);
    mesh.lookAt(spawnPos.clone().add(dir));
    this.scene.add(mesh);

    const speed = cls === 'crossbow' ? 40 : cls === 'bow' ? 32 : 22;
    const dmg = Math.round(wMeta.diamondDamage * this.powerMultiplier);

    this.projectiles.push({
      kind: isBoomerang ? 'boomerang' : 'arrow',
      arrowType: this.selectedArrow,
      mesh,
      pos: spawnPos,
      vel: dir.clone().multiplyScalar(speed),
      dmg,
      kb: wMeta.kb,
      life: isBoomerang ? 1.4 : 2.2,
      returning: false,
    });

    if (!isBoomerang && this.selectedArrow === 'healing') {
      this.hp = Math.min(this.maxHp, this.hp + 10);
      this.setNotice('Healing Arrow Fired (+10 HP)', 1.4);
    } else if (!isBoomerang && this.selectedArrow === 'haste') {
      this.hasteTimer = Math.max(this.hasteTimer, 6.0);
    } else if (!isBoomerang && this.selectedArrow === 'double_jump') {
      this.doubleJumpPotionTimer = Math.max(this.doubleJumpPotionTimer, 8.0);
    }
    return true;
  }

  public tryHoldAttackOrMine(
    dt: number,
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    activeSlot: HotbarSlot,
    hotbar: HotbarSlot[]
  ): void {
    if (this.deathState !== 'alive') return;
    if (this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting') return;

    const isKatana = activeSlot.kind === 'katana' && !activeSlot.locked;
    const isWeapon = activeSlot.kind === 'weapon';
    const wMeta = WEAPON_META[this.weaponClass];

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const eyePos = new THREE.Vector3(
      player.position.x,
      player.position.y + player.eyeHeight,
      player.position.z
    );

    if (isWeapon && wMeta.isRanged) {
      const rayBlock = this.world.raycastVoxel(eyePos, dir, 4.6);
      if (!rayBlock) {
        this.miningTarget = null;
        this.fireRangedProjectile(player, camera);
        return;
      }
    }

    const meleeRange = isKatana ? 5.0 : isWeapon ? wMeta.range : 3.6;
    let hitRaider: SkyRaider | null = null;
    let bestDist = meleeRange;

    for (const r of this.raiders) {
      if (!r.alive) continue;
      const center = new THREE.Vector3(r.pos.x, r.pos.y + 0.95, r.pos.z);
      const toMob = center.clone().sub(eyePos);
      const dist = toMob.length();
      if (dist <= bestDist) {
        toMob.normalize();
        if (dir.dot(toMob) > (isKatana || (isWeapon && this.weaponClass === 'whip') ? 0.5 : 0.66)) {
          bestDist = dist;
          hitRaider = r;
        }
      }
    }

    const hitBlockyMob = this.mobSystem.findMeleeTarget(
      eyePos,
      dir,
      meleeRange,
      isKatana || (isWeapon && this.weaponClass === 'whip') ? 0.5 : 0.66
    );
    if (hitBlockyMob) {
      const mobCenterY = hitBlockyMob.pos.y + hitBlockyMob.height * 0.56;
      const mobDistance = Math.hypot(
        hitBlockyMob.pos.x - eyePos.x,
        mobCenterY - eyePos.y,
        hitBlockyMob.pos.z - eyePos.z
      );
      if (mobDistance < bestDist) hitRaider = null;
    }

    if (hitBlockyMob && !hitRaider) {
      this.miningTarget = null;
      if (this.attackCooldown > 0) return;
      this.attackCooldown = isKatana ? 0.22 : isWeapon ? wMeta.cooldown : 0.34;
      this.swingTimer = 0.24;
      this.sound.playSwing(isKatana);
      this.comboCount = (this.comboCount % 3) + 1;
      this.comboResetTimer = 1.6;

      const baseDmg =
        activeSlot.kind === 'empty'
          ? 12
          : isKatana
            ? 75
            : isWeapon
              ? wMeta.diamondDamage
              : 16;
      const dmg = Math.round((baseDmg + (this.comboCount === 3 ? 6 : 0)) * this.powerMultiplier);
      const kbForce =
        (isKatana ? 13 : isWeapon ? wMeta.kb : 7.5) *
        (this.comboCount === 3 ? 1.35 : 1.0);
      this.sound.playHit(this.comboCount);
      this.damageBlockyMob(
        hitBlockyMob,
        dmg,
        player,
        kbForce,
        isWeapon && this.weaponClass === 'mace' ? 8.2 : 5.4,
        hotbar,
        isKatana
      );

      if (isWeapon && this.weaponClass === 'mace') {
        for (const other of this.mobSystem.mobs) {
          if (!other.alive || other.id === hitBlockyMob.id) continue;
          if (other.pos.distanceTo(hitBlockyMob.pos) <= 3.2) {
            this.damageBlockyMob(other, Math.round(dmg * 0.65), player, kbForce * 0.85, 6.4, hotbar, false);
          }
        }
      }
      return;
    }

    if (hitRaider) {
      this.miningTarget = null;
      if (this.attackCooldown > 0) return;

      if (this.world.isInSafeSpawnZone(player.position)) {
        this.setNotice('Safe Spawn Zone (±20) — PvP Disabled', 1.6);
        this.attackCooldown = 0.4;
        return;
      }

      this.attackCooldown = isKatana ? 0.22 : isWeapon ? wMeta.cooldown : 0.34;
      this.swingTimer = 0.24;
      this.sound.playSwing(isKatana);
      this.comboCount = (this.comboCount % 3) + 1;
      this.comboResetTimer = 1.6;

      if (isWeapon && this.weaponClass === 'spear') {
        const hLen = Math.hypot(dir.x, dir.z) || 1;
        player.knockback.x += (dir.x / hLen) * 4.5;
        player.knockback.z += (dir.z / hLen) * 4.5;
      }

      const baseDmg =
        activeSlot.kind === 'empty'
          ? 12
          : isKatana
            ? 75
            : isWeapon
              ? wMeta.diamondDamage
              : 16;

      const dmg = Math.round((baseDmg + (this.comboCount === 3 ? 6 : 0)) * this.powerMultiplier);
      const kbForce = (isKatana ? 13 : isWeapon ? wMeta.kb : 7.5) * (this.comboCount === 3 ? 1.35 : 1.0);
      this.sound.playHit(this.comboCount);
      this.damageRaider(
        hitRaider,
        dmg,
        player,
        kbForce,
        isWeapon && this.weaponClass === 'mace' ? 8.2 : 5.4,
        isKatana,
        hotbar
      );

      if (isWeapon && this.weaponClass === 'mace') {
        for (const other of this.raiders) {
          if (!other.alive || other.id === hitRaider.id) continue;
          if (other.pos.distanceTo(hitRaider.pos) <= 3.2) {
            this.damageRaider(other, Math.round(dmg * 0.65), player, kbForce * 0.85, 6.4, false, hotbar);
          }
        }
      }
      return;
    }

    const hit = this.world.raycastVoxel(eyePos, dir, 5.4);
    if (!hit) {
      this.miningTarget = null;
      return;
    }

    if (
      hit.cell.type === BlockType.VAULT_PAD ||
      hit.cell.type === BlockType.VAULT_PILLAR ||
      hit.cell.type === BlockType.GENERATOR_PAD
    ) {
      this.miningTarget = null;
      return;
    }

    if (
      this.activeMode === 'extraction_smp' &&
      Math.max(Math.abs(hit.x), Math.abs(hit.z)) <= 8 &&
      !hit.cell.isPlayerPlaced
    ) {
      this.miningTarget = null;
      this.setNotice('Vault Plaza (±8) is protected — chop trees outside ±8!', 1.5);
      return;
    }

    if (hit.cell.type === BlockType.WILD_FLOWER) {
      this.miningTarget = null;
      this.swingTimer = 0.16;
      this.completeBlockBreak(hit.x, hit.y, hit.z, false, hotbar, activeSlot);
      return;
    }

    const toolTier =
      activeSlot.kind === 'pickaxe'
        ? this.isGolemPickaxe
          ? 6
          : this.pickTier
        : activeSlot.kind === 'axe'
          ? this.axeTier
          : activeSlot.kind === 'spade'
            ? this.spadeTier
            : activeSlot.kind === 'shears'
              ? this.shearsTier
              : activeSlot.kind === 'katana'
                ? 6
                : activeSlot.kind === 'weapon'
                  ? this.weaponTier
                  : 0;

    const toolSpeedMult =
      activeSlot.kind === 'pickaxe' ||
      activeSlot.kind === 'axe' ||
      activeSlot.kind === 'spade' ||
      activeSlot.kind === 'shears'
        ? TIER_SPEED_MULT[Math.min(6, toolTier)]
        : 1.0;

    const duration = getMineDuration(
      hit.cell.type,
      activeSlot.kind,
      toolSpeedMult,
      toolTier,
      this.enchantments.efficiency,
      this.hasteTimer > 0
    );

    const blockName =
      CRYSTAL_DATA[hit.cell.type]?.name ||
      BLOCK_DISPLAY_NAMES[hit.cell.type] ||
      BlockType[hit.cell.type].replace('_', ' ');

    if (
      !this.miningTarget ||
      this.miningTarget.x !== hit.x ||
      this.miningTarget.y !== hit.y ||
      this.miningTarget.z !== hit.z
    ) {
      this.miningTarget = {
        x: hit.x,
        y: hit.y,
        z: hit.z,
        elapsed: 0,
        duration,
        blockName,
        tickSoundTimer: 0,
      };
    } else {
      this.miningTarget.duration = duration;
    }

    this.miningTarget.elapsed += dt;
    this.miningTarget.tickSoundTimer -= dt;
    if (this.miningTarget.tickSoundTimer <= 0) {
      this.miningTarget.tickSoundTimer = 0.34;
      this.swingTimer = 0.2;
      this.sound.playMine(false);
      this.particles.emit(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, 0xcbd5e1, 4, 2.8, 0.08);
    }

    if (this.miningTarget.elapsed >= this.miningTarget.duration) {
      const { x, y, z } = this.miningTarget;
      this.miningTarget = null;
      this.completeBlockBreak(x, y, z, isKatana, hotbar, activeSlot, toolTier);
    }
  }

  public stopMining(): void {
    this.miningTarget = null;
  }

  private throwIceBridge(
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    hotbar: HotbarSlot[]
  ): void {
    if ((this.inventory.ice_bridge || 0) <= 0) return;
    this.inventory.ice_bridge -= 1;
    this.syncHotbarPlaceableCounts(hotbar);
    this.swingTimer = 0.22;
    this.sound.playAbility(820);

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
    dir.normalize();

    const baseX = Math.floor(player.position.x);
    const baseY = Math.floor(player.position.y - 0.1);
    const baseZ = Math.floor(player.position.z);

    let placed = 0;
    for (let step = 1; step <= 6; step++) {
      const bx = Math.round(baseX + dir.x * step);
      const bz = Math.round(baseZ + dir.z * step);
      if (!this.world.hasSolidBlock(bx, baseY, bz)) {
        if (this.world.setBlock(bx, baseY, bz, BlockType.ICE, true)) {
          placed += 1;
          this.particles.emit(bx + 0.5, baseY + 0.9, bz + 0.5, 0x7dd3fc, 6, 3.5);
        }
      }
    }
    this.setNotice(`Ice Bridge Deployed (${placed} Ice Blocks)!`, 2.0);
  }

  private throwOrbProjectile(
    orbKind: 'moonstone_orb' | 'fireball' | 'iceball',
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    hotbar: HotbarSlot[]
  ): void {
    if ((this.inventory[orbKind] || 0) <= 0) return;

    if (orbKind === 'moonstone_orb' && this.hp <= 15) {
      this.setNotice('Need >15 HP to throw Moonstone Orb!', 1.8);
      return;
    }

    this.inventory[orbKind] -= 1;
    this.syncHotbarPlaceableCounts(hotbar);
    if (orbKind === 'moonstone_orb') {
      this.hp = Math.max(1, this.hp - 15);
    }

    this.attackCooldown = 0.3;
    this.swingTimer = 0.22;
    this.sound.playAbility(orbKind === 'fireball' ? 240 : orbKind === 'iceball' ? 760 : 620);

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const spawnPos = new THREE.Vector3(
      player.position.x,
      player.position.y + player.eyeHeight - 0.1,
      player.position.z
    ).addScaledVector(dir, 0.7);

    const color =
      orbKind === 'fireball' ? 0xf97316 : orbKind === 'iceball' ? 0x38bdf8 : 0xc084fc;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.copy(spawnPos);
    this.scene.add(mesh);

    this.projectiles.push({
      kind: orbKind,
      arrowType: 'standard',
      mesh,
      pos: spawnPos,
      vel: dir.clone().multiplyScalar(orbKind === 'moonstone_orb' ? 30 : 25),
      dmg: orbKind === 'fireball' ? 52 : orbKind === 'iceball' ? 28 : 0,
      kb: orbKind === 'fireball' ? 15 : 8,
      life: 2.8,
      returning: false,
    });
  }

  public tryPlaceOrFastBridge(
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    activeSlot: HotbarSlot,
    hotbar: HotbarSlot[],
    onOpenWorkbench?: () => void
  ): void {
    if (this.deathState !== 'alive' || this.placeCooldown > 0) return;
    if (this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting') return;

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const eyePos = new THREE.Vector3(
      player.position.x,
      player.position.y + player.eyeHeight,
      player.position.z
    );

    const hit = this.world.raycastVoxel(eyePos, dir, 5.4);
    if (hit && hit.cell.type === BlockType.WORKBENCH) {
      this.workbenchPlaced = true;
      this.placeCooldown = 0.25;
      this.sound.playPlace();
      onOpenWorkbench?.();
      return;
    }

    // Throw Moonstone Orb / Fireball / Iceball / Ice Bridge or consume food / potion on Right-Click
    if (activeSlot.kind === 'consumable' && activeSlot.materialId) {
      if (activeSlot.materialId === 'ice_bridge') {
        this.placeCooldown = 0.45;
        this.throwIceBridge(player, camera, hotbar);
        return;
      }
      if (
        activeSlot.materialId === 'moonstone_orb' ||
        activeSlot.materialId === 'fireball' ||
        activeSlot.materialId === 'iceball'
      ) {
        this.placeCooldown = 0.35;
        this.throwOrbProjectile(activeSlot.materialId, player, camera, hotbar);
        return;
      }
      this.placeCooldown = 0.35;
      this.useConsumable(activeSlot.materialId, hotbar);
      return;
    }

    // Right-click fires Bow / Crossbow / Boomerang anytime
    if (activeSlot.kind === 'weapon' && WEAPON_META[this.weaponClass].isRanged) {
      this.placeCooldown = 0.2;
      this.fireRangedProjectile(player, camera);
      return;
    }

    let blockSlot: HotbarSlot | undefined =
      activeSlot.kind === 'block' || activeSlot.kind === 'workbench' ? activeSlot : undefined;

    if (!blockSlot && this.activeMode !== 'extraction_smp') {
      blockSlot = hotbar.find((s) => s.kind === 'block' && (s.count === null || s.count > 0));
    }

    if (!blockSlot || !blockSlot.blockType) return;
    if (blockSlot.count !== null && blockSlot.count <= 0) return;

    if (
      blockSlot.blockType === BlockType.PROTECTOR &&
      this.activeMode === 'extraction_smp' &&
      this.world.protectorClaims.length >= 8
    ) {
      this.placeCooldown = 0.4;
      this.setNotice('Max 8 Protector Claims reached — remove one in B/E Utilities!', 2.6);
      return;
    }

    let placeX: number | null = null;
    let placeY: number | null = null;
    let placeZ: number | null = null;

    const footY = Math.floor(player.position.y - 0.05);
    const bridgeTarget = this.computeFastBridgeTarget(player, dir);
    if (bridgeTarget && (!hit || (hit.y < footY && hit.distance > 3.0))) {
      placeX = bridgeTarget.x;
      placeY = bridgeTarget.y;
      placeZ = bridgeTarget.z;
    } else if (hit) {
      placeX = hit.x + Math.round(hit.nx);
      placeY = hit.y + Math.round(hit.ny);
      placeZ = hit.z + Math.round(hit.nz);
    }

    if (placeX === null || placeY === null || placeZ === null) return;

    const pMinX = Math.floor(player.position.x - 0.25);
    const pMaxX = Math.floor(player.position.x + 0.25);
    const pMinY = Math.floor(player.position.y + 0.05);
    const pMaxY = Math.floor(player.position.y + 1.65);
    const pMinZ = Math.floor(player.position.z - 0.25);
    const pMaxZ = Math.floor(player.position.z + 0.25);
    if (
      placeX >= pMinX &&
      placeX <= pMaxX &&
      placeY >= pMinY &&
      placeY <= pMaxY &&
      placeZ >= pMinZ &&
      placeZ <= pMaxZ
    ) {
      return;
    }

    if (this.world.setBlock(placeX, placeY, placeZ, blockSlot.blockType, true)) {
      this.sound.playPlace();
      this.placeCooldown = 0.08;

      if (blockSlot.blockType === BlockType.WORKBENCH) {
        this.workbenchPlaced = true;
        this.setNotice('Workbench Placed! Right-Click it or press B/E to craft tools!', 3.0);
      }

      if (blockSlot.blockType === BlockType.PROTECTOR) {
        const claim: ProtectorClaim = {
          id: `claim_${Date.now()}`,
          owner: this.username,
          x: placeX,
          y: placeY,
          z: placeZ,
          radius: 7,
        };
        this.world.protectorClaims.push(claim);
        this.particles.emit(placeX + 0.5, placeY + 1, placeZ + 0.5, 0x06b6d4, 20, 6);
        this.setNotice(`Protector Placed (${this.world.protectorClaims.length}/8)! 15x15 Claimed`, 2.8);
      }

      if (blockSlot.materialId) {
        this.inventory[blockSlot.materialId] = Math.max(0, (this.inventory[blockSlot.materialId] || 1) - 1);
        this.syncHotbarPlaceableCounts(hotbar);
      } else if (blockSlot.count !== null && blockSlot.count > 0) {
        blockSlot.count -= 1;
        if (blockSlot.count === 0) {
          const usedIndex = hotbar.indexOf(blockSlot);
          if (usedIndex !== -1) hotbar[usedIndex] = createEmptyHotbarSlot(usedIndex);
        }
      }
    }
  }

  public computeFastBridgeTarget(
    player: PlayerPhysicsState,
    lookDir: THREE.Vector3
  ): { x: number; y: number; z: number } | null {
    const footY = Math.floor(player.position.y - 0.05);
    const curX = Math.floor(player.position.x);
    const curZ = Math.floor(player.position.z);

    // If center of player is over air at footY while edge-crouching or jumping, place directly under feet if adjacent block supports
    if (!this.world.hasBlock(curX, footY, curZ)) {
      if (
        this.world.hasBlock(curX + 1, footY, curZ) ||
        this.world.hasBlock(curX - 1, footY, curZ) ||
        this.world.hasBlock(curX, footY, curZ + 1) ||
        this.world.hasBlock(curX, footY, curZ - 1) ||
        this.world.hasBlock(curX, footY - 1, curZ)
      ) {
        return { x: curX, y: footY, z: curZ };
      }
    }

    const hx = lookDir.x;
    const hz = lookDir.z;
    const sx = hx >= 0 ? 1 : -1;
    const sz = hz >= 0 ? 1 : -1;
    const primary: [number, number] = Math.abs(hx) >= Math.abs(hz) ? [sx, 0] : [0, sz];
    const secondary: [number, number] = Math.abs(hx) >= Math.abs(hz) ? [0, sz] : [sx, 0];

    const candidates: Array<[number, number]> = [
      [curX + primary[0], curZ + primary[1]],
      [curX + secondary[0], curZ + secondary[1]],
    ];

    for (const [cx, cz] of candidates) {
      if (this.world.hasBlock(cx, footY, cz)) continue;
      const supported =
        this.world.hasBlock(cx - 1, footY, cz) ||
        this.world.hasBlock(cx + 1, footY, cz) ||
        this.world.hasBlock(cx, footY, cz - 1) ||
        this.world.hasBlock(cx, footY, cz + 1) ||
        this.world.hasBlock(cx, footY - 1, cz);
      if (supported) {
        return { x: cx, y: footY, z: cz };
      }
    }

    return null;
  }

  private updateProjectiles(dt: number, player: PlayerPhysicsState, hotbar: HotbarSlot[]): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'boomerang') {
        pr.mesh.rotation.y += dt * 16;
        if (pr.life < 0.7 && !pr.returning) {
          pr.returning = true;
        }
        if (pr.returning) {
          const toPlayer = new THREE.Vector3(
            player.position.x - pr.pos.x,
            player.position.y + 1.1 - pr.pos.y,
            player.position.z - pr.pos.z
          );
          if (toPlayer.length() < 1.2) {
            pr.life = 0;
          } else {
            toPlayer.normalize().multiplyScalar(24);
            pr.vel.copy(toPlayer);
          }
        }
      } else {
        pr.vel.y -= (pr.kind === 'fireball' ? 4 : 14) * dt;
      }

      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);

      let hit = false;
      let hitMob: SkyRaider | null = null;
      let hitBlockyMob: OriginalMob | null = null;
      for (const r of this.raiders) {
        if (!r.alive) continue;
        const centerY = r.pos.y + 0.95;
        const dSq =
          (pr.pos.x - r.pos.x) ** 2 + (pr.pos.y - centerY) ** 2 + (pr.pos.z - r.pos.z) ** 2;
        if (dSq <= 1.25) {
          hit = true;
          hitMob = r;
          break;
        }
      }
      if (!hitMob) {
        hitBlockyMob = this.mobSystem.findProjectileTarget(pr.pos);
        if (hitBlockyMob) hit = true;
      }

      const hitBlock = this.world.hasBlock(
        Math.floor(pr.pos.x),
        Math.floor(pr.pos.y),
        Math.floor(pr.pos.z)
      );
      if (!hit && pr.kind !== 'boomerang' && hitBlock) {
        hit = true;
      }

      if (hit || pr.life <= 0) {
        if (pr.kind === 'moonstone_orb') {
          const tx = pr.pos.x - pr.vel.x * dt * 1.4;
          const ty = Math.max(-10, pr.pos.y + 0.4);
          const tz = pr.pos.z - pr.vel.z * dt * 1.4;
          player.position.set(tx, ty, tz);
          player.velocity.set(0, 1.5, 0);
          this.world.maybeStreamSmp(tx, tz);
          this.particles.emit(tx, ty + 0.8, tz, 0xc084fc, 20, 6.5);
          this.sound.playAbility(700);
          this.setNotice('Moonstone Orb Teleport (-15 HP)', 1.8);
        } else if (pr.kind === 'fireball' && hit) {
          this.particles.emit(pr.pos.x, pr.pos.y, pr.pos.z, 0xf97316, 26, 9.5, 0.18);
          this.sound.playHit(3);
          for (const r of this.raiders) {
            if (!r.alive) continue;
            if (r.pos.distanceTo(pr.pos) <= 4.5) {
              this.damageRaider(
                r,
                Math.round(pr.dmg * this.powerMultiplier),
                player,
                pr.kb,
                7.2,
                false,
                hotbar
              );
            }
          }
          for (const mob of this.mobSystem.mobs) {
            if (mob.alive && mob.pos.distanceTo(pr.pos) <= 4.5) {
              this.damageBlockyMob(
                mob,
                Math.round(pr.dmg * this.powerMultiplier),
                player,
                pr.kb,
                7.2,
                hotbar,
                false
              );
            }
          }
          const bx = Math.floor(pr.pos.x);
          const by = Math.floor(pr.pos.y);
          const bz = Math.floor(pr.pos.z);
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dz = -1; dz <= 1; dz++) {
                const cell = this.world.getBlock(bx + dx, by + dy, bz + dz);
                if (
                  cell &&
                  (cell.type === BlockType.WOOL_RED ||
                    cell.type === BlockType.WOOL_BLUE ||
                    cell.type === BlockType.WOOL_GREEN ||
                    cell.type === BlockType.WOOL_YELLOW ||
                    cell.type === BlockType.OAK_PLANK ||
                    cell.type === BlockType.LEAVES)
                ) {
                  this.world.breakBlockCompletely(bx + dx, by + dy, bz + dz);
                }
              }
            }
          }
        } else if (pr.kind === 'iceball' && hit) {
          this.particles.emit(pr.pos.x, pr.pos.y, pr.pos.z, 0x38bdf8, 22, 7.5, 0.16);
          this.sound.playAbility(820);
          for (const r of this.raiders) {
            if (!r.alive) continue;
            if (r.pos.distanceTo(pr.pos) <= 3.2) {
              r.slowTimer = 4.5;
              this.damageRaider(
                r,
                Math.round(pr.dmg * this.powerMultiplier),
                player,
                pr.kb,
                4.2,
                false,
                hotbar
              );
            }
          }
          for (const mob of this.mobSystem.mobs) {
            if (mob.alive && mob.pos.distanceTo(pr.pos) <= 3.2) {
              this.damageBlockyMob(
                mob,
                Math.round(pr.dmg * this.powerMultiplier),
                player,
                pr.kb,
                4.2,
                hotbar,
                false
              );
            }
          }
        } else if (hitMob) {
          this.sound.playHit(2);
          this.damageRaider(hitMob, pr.dmg, player, pr.kb, 5.2, false, hotbar);
        } else if (hitBlockyMob) {
          this.sound.playHit(2);
          this.damageBlockyMob(hitBlockyMob, pr.dmg, player, pr.kb, 5.2, hotbar, false);
        }

        pr.mesh.geometry.dispose();
        (pr.mesh.material as THREE.Material).dispose();
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  public update(
    dt: number,
    player: PlayerPhysicsState,
    camera: THREE.PerspectiveCamera,
    isThirdPerson: boolean,
    activeSlot: HotbarSlot,
    hotbar: HotbarSlot[]
  ): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.vaultDepositCooldown = Math.max(0, this.vaultDepositCooldown - dt);

    if (this.hasteTimer > 0) this.hasteTimer = Math.max(0, this.hasteTimer - dt);
    if (this.doubleJumpPotionTimer > 0) this.doubleJumpPotionTimer = Math.max(0, this.doubleJumpPotionTimer - dt);
    if (this.defenseTimer > 0) this.defenseTimer = Math.max(0, this.defenseTimer - dt);
    player.canDoubleJump = this.doubleJumpPotionTimer > 0;

    this.eventCountdown -= dt;
    if (this.eventCountdown <= 0) {
      this.eventCountdown = 75.0;
      this.addMaterial('plank', 4, hotbar);
      this.addMaterial('iron_ore', 1, hotbar);
      this.sound.playDeposit();
      this.saveProgress();
      this.setNotice('Supply Drop Won: +4 Wood Planks & +1 Iron Ore!', 3.2);
    }

    if (this.deathState === 'smp_timer' || this.deathState === 'bedwars_respawn') {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.instantRevive(player, false);
      }
    }

    for (const ab of this.abilities) {
      if (ab.cooldown > 0) ab.cooldown = Math.max(0, ab.cooldown - dt);
      if (ab.activeTimer > 0) ab.activeTimer = Math.max(0, ab.activeTimer - dt);
    }

    const domainActive = this.abilities[3].activeTimer > 0;
    player.speedMultiplier = domainActive ? 1.28 : 1.0;
    this.skyDomainRing.visible = domainActive && this.deathState === 'alive';
    if (this.skyDomainRing.visible) {
      this.skyDomainRing.position.set(player.position.x, player.position.y + 0.08, player.position.z);
      this.skyDomainRing.rotation.z += dt * 1.4;
      this.hp = Math.min(this.maxHp, this.hp + dt * 8);
    }

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.lastActionNotice = '';
    }

    if (this.activeMode === 'bedwars' && this.deathState === 'alive') {
      if (this.bedwarsPhase === 'waiting') {
        this.bedwarsWaitTimer -= dt;
        if (this.bedwarsWaitTimer <= 0) {
          this.startBedwarsMatch(hotbar, player);
        }
      } else {
        this.bedwarsUnfortifyTimer = Math.max(0, this.bedwarsUnfortifyTimer - dt);
        this.moonstoneGenTimer -= dt;
        if (this.moonstoneGenTimer <= 0) {
          this.moonstoneGenTimer = 18.0;
          const centerPad = this.world.generatorPads.find((p) => p.kind === 'center');
          if (centerPad) {
            const d2 =
              (player.position.x - (centerPad.x + 0.5)) ** 2 +
              (player.position.z - (centerPad.z + 0.5)) ** 2;
            if (d2 <= 12.25) {
              this.addMaterial('moonstone_ore', 1, hotbar);
              this.sound.playDeposit();
              this.setNotice('Moonstone Gen: +1 Moonstone!', 2.0);
            }
          }
        }

        const forgeRate = Math.max(0.9, 2.2 - this.bedwarsUpgrades.forge * 0.4);
        this.generatorTickTimer += dt;
        this.world.updateBedwarsGeneratorLabels(
          Math.max(0, forgeRate - this.generatorTickTimer),
          this.moonstoneGenTimer
        );

        if (this.generatorTickTimer >= forgeRate) {
          this.generatorTickTimer = 0;
          for (const pad of this.world.generatorPads) {
            const d2 =
              (player.position.x - (pad.x + 0.5)) ** 2 + (player.position.z - (pad.z + 0.5)) ** 2;
            if (d2 <= 6.25) {
              if (pad.kind === 'center') {
                this.addMaterial('moonstone_ore', 1, hotbar);
                this.setNotice('Center Generator: +1 Moonstone', 1.4);
              } else if (pad.kind === 'diamond') {
                this.addMaterial('diamond_ore', 1, hotbar);
                this.setNotice('Sub-Island Generator: +1 Diamond', 1.4);
              } else {
                this.addMaterial('iron_ore', 2, hotbar);
                this.addMaterial('gold_ore', 1, hotbar);
                this.setNotice('Base Gen: +2 Iron & +1 Gold', 1.4);
              }
              this.sound.playMine(false);
              break;
            }
          }
        }
      }
    }

    if (this.world.isInSafeVault(player.position) && this.deathState === 'alive') {
      this.hp = Math.min(this.maxHp, this.hp + dt * 14);
      if (this.carriedCash > 0 && this.vaultDepositCooldown <= 0) {
        const bonusTotal = Math.round(this.carriedCash * 1.25);
        this.bankedCash += bonusTotal;
        this.carriedCash = 0;
        this.vaultDepositCooldown = 0.6;
        this.sound.playDeposit();
        this.particles.emit(player.position.x, player.position.y + 1.0, player.position.z, 0x34d399, 18, 6.0);
        this.setNotice(`Vault Deposit (+25% Bonus): +${formatCash(bonusTotal)}`, 3.0);
        this.refreshPlayerTitlePlate();
        this.checkKatanaUnlock();
        this.saveProgress();
      }
    }

    if (this.activeMode === 'extraction_smp') {
      this.caveSpawnCheckTimer += dt;
      if (this.caveSpawnCheckTimer >= 5.0) {
        this.caveSpawnCheckTimer = 0;
        const farCount = this.raiders.filter(
          (r) => r.pos.distanceTo(player.position) > 48
        ).length;
        if (farCount >= 3) {
          const spots = this.world.findDarkCaveSpawns(player.position.x, player.position.z, 3);
          spots.forEach((sp, i) => {
            const r = this.raiders[i];
            if (r) {
              r.homePos.copy(sp);
              r.pos.copy(sp);
              r.vel.set(0, 0, 0);
              r.hp = r.maxHp;
              r.alive = true;
              r.group.visible = true;
            }
          });
        }
      }
    }

    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const eyePos = new THREE.Vector3(
      player.position.x,
      player.position.y + player.eyeHeight,
      player.position.z
    );
    const rayHit = this.world.raycastVoxel(eyePos, lookDir, 5.4);
    const holdingPlaceable = activeSlot.kind === 'block' || activeSlot.kind === 'workbench';
    const footY = Math.floor(player.position.y - 0.05);
    const canInteractWorld =
      this.deathState === 'alive' && !(this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting');
    const bridgeTarget =
      holdingPlaceable && canInteractWorld
        ? this.computeFastBridgeTarget(player, lookDir)
        : null;

    if (rayHit && canInteractWorld) {
      this.world.selectionBox.visible = true;
      this.world.selectionBox.position.set(rayHit.x + 0.5, rayHit.y + 0.5, rayHit.z + 0.5);
      if (holdingPlaceable && (activeSlot.count === null || activeSlot.count > 0)) {
        if (bridgeTarget && rayHit.y < footY && rayHit.distance > 3.0) {
          this.world.bridgePreviewMesh.visible = true;
          this.world.bridgePreviewMesh.position.set(
            bridgeTarget.x + 0.5,
            bridgeTarget.y + 0.5,
            bridgeTarget.z + 0.5
          );
        } else {
          this.world.bridgePreviewMesh.visible = true;
          this.world.bridgePreviewMesh.position.set(
            rayHit.x + rayHit.nx + 0.5,
            rayHit.y + rayHit.ny + 0.5,
            rayHit.z + rayHit.nz + 0.5
          );
        }
      } else {
        this.world.bridgePreviewMesh.visible = false;
      }
    } else {
      this.world.selectionBox.visible = false;
      if (bridgeTarget && (activeSlot.count === null || activeSlot.count > 0)) {
        this.world.bridgePreviewMesh.visible = true;
        this.world.bridgePreviewMesh.position.set(
          bridgeTarget.x + 0.5,
          bridgeTarget.y + 0.5,
          bridgeTarget.z + 0.5
        );
      } else {
        this.world.bridgePreviewMesh.visible = false;
      }
    }

    const hSpeed = Math.hypot(player.velocity.x, player.velocity.z);
    if (hSpeed > 0.4 && player.isGrounded) {
      this.walkPhase += dt * hSpeed * 2.1;
    } else {
      this.walkPhase = THREE.MathUtils.damp(this.walkPhase, 0, 8, dt);
    }

    this.swingTimer = Math.max(0, this.swingTimer - dt);
    const swingProgress = this.swingTimer > 0 ? 1 - this.swingTimer / 0.24 : 0;
    const swingAngle = Math.sin(swingProgress * Math.PI) * 1.45;

    const showKatana = activeSlot.kind === 'katana' && !activeSlot.locked;
    const showAxe = activeSlot.kind === 'axe';
    const showPick = activeSlot.kind === 'pickaxe';
    const showSpade = activeSlot.kind === 'spade';
    const showShears = activeSlot.kind === 'shears';
    const showBlock =
      activeSlot.kind === 'block' ||
      activeSlot.kind === 'workbench' ||
      activeSlot.kind === 'consumable';
    const showWep = activeSlot.kind === 'weapon';
    const showFist = activeSlot.kind === 'empty' || (activeSlot.kind === 'katana' && Boolean(activeSlot.locked));

    this.syncTierModelVisuals();
    this.playerAvatar.visible = isThirdPerson && this.deathState === 'alive';
    this.playerTitlePlate.sprite.visible = isThirdPerson && this.deathState === 'alive';
    this.playerAvatar.position.copy(player.position);
    this.playerAvatar.rotation.y = player.yaw;
    this.avatarAnimationTime += dt;
    const legSwing = Math.sin(this.walkPhase) * 0.55;
    const jumpPose = player.isGrounded ? 0 : 0.32;
    const bodyBob = player.isGrounded ? Math.abs(Math.sin(this.walkPhase)) * 0.025 : 0;
    this.playerLeftLeg.rotation.x = legSwing - jumpPose * 0.35;
    this.playerRightLeg.rotation.x = -legSwing - jumpPose * 0.35;
    this.playerLeftArm.rotation.x = -legSwing * 0.35 - jumpPose;
    this.playerRightArm.rotation.x = -swingAngle - legSwing * 0.5 - jumpPose * 0.55;
    this.playerTorso.position.y = 1.0 + bodyBob;
    this.playerTorso.rotation.x = player.isGrounded ? 0 : -0.06;
    this.playerHead.position.y = 1.54 + bodyBob * 0.6;
    this.creatorArmor.visible = this.isCreator;
    this.creatorCrown.visible = this.isCreator;
    const moving = hSpeed > 0.4 ? 1 : 0;
    this.wingFlare = THREE.MathUtils.damp(
      this.wingFlare,
      player.isGrounded ? moving * 0.38 : 1,
      7,
      dt
    );
    this.creatorCrown.position.y = 1.84 + Math.sin(this.avatarAnimationTime * 2.4) * 0.035;
    this.creatorCrown.rotation.y = Math.sin(this.avatarAnimationTime * 0.8) * 0.08;
    this.creatorWings.forEach((wing, index) => {
      const side = index === 0 ? -1 : 1;
      wing.visible = this.isCreator;
      wing.rotation.z =
        side * (0.25 - this.wingFlare * 0.16) +
        Math.sin(this.avatarAnimationTime * (moving ? 5.2 : 2.4) + index) * 0.08;
      wing.rotation.y = side * (0.12 + this.wingFlare * 0.42);
    });
    this.avatarSkyblade.visible = showWep;
    this.avatarAxe.visible = showAxe;
    this.avatarPickaxe.visible = showPick;
    this.avatarSpade.visible = showSpade;
    this.avatarShears.visible = showShears;
    this.avatarKatana.visible = showKatana;

    this.fpWeaponAnchor.visible = !isThirdPerson && this.deathState === 'alive';
    this.fpFistMesh.visible = showFist;
    if (this.fpSleeveMat) {
      this.fpSleeveMat.color.setHex(
        this.activeMode === 'bedwars'
          ? 0x2563eb
          : this.activeCostume === 'emerald_warden'
            ? 0x10b981
            : this.activeCostume === 'void_sovereign'
              ? 0x9333ea
              : 0x0ea5e9
      );
    }
    this.fpSkyblade.visible = showWep && this.weaponClass === 'sword';
    this.fpKnightSword.visible = showWep && this.weaponClass === 'knight_sword';
    this.fpMace.visible = showWep && this.weaponClass === 'mace';
    this.fpSpear.visible = showWep && this.weaponClass === 'spear';
    this.fpClub.visible = showWep && this.weaponClass === 'club';
    this.fpDagger.visible = showWep && this.weaponClass === 'dagger';
    this.fpWhip.visible = showWep && this.weaponClass === 'whip';
    this.fpBow.visible = showWep && this.weaponClass === 'bow';
    this.fpCrossbow.visible = showWep && this.weaponClass === 'crossbow';
    this.fpBoomerang.visible = showWep && this.weaponClass === 'boomerang';
    this.fpAxe.visible = showAxe;
    this.fpPickaxe.visible = showPick;
    this.fpSpade.visible = showSpade;
    this.fpShears.visible = showShears;
    this.fpKatana.visible = showKatana;
    this.fpBlockMesh.visible = showBlock;
    if (showBlock && activeSlot.color) {
      (this.fpBlockMesh.material as THREE.MeshLambertMaterial).color.set(activeSlot.color);
    }

    const bobX = Math.cos(this.walkPhase * 0.5) * 0.022;
    const bobY = Math.abs(Math.sin(this.walkPhase)) * 0.026;
    this.fpWeaponAnchor.position.set(0.40 + bobX, -0.32 - bobY, -0.56);
    this.fpWeaponAnchor.rotation.set(
      -0.25 - swingAngle * 0.9,
      0.32 + swingAngle * 0.4,
      0.12 + swingAngle * 0.5
    );

    this.updateProjectiles(dt, player, hotbar);

    this.mobSystem.update(
      dt,
      player,
      this.activeMode,
      this.activeRisk,
      this.raiders.length,
      this.deathState === 'alive' &&
        !(this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting')
    );

    // Update AI enemies (Dark Cave Zombies, Draugr Knights, Frost Wraiths & Magma Golems)
    const aggroAllowed =
      this.activeRisk !== 'peaceful' &&
      this.deathState === 'alive' &&
      !(this.activeMode === 'bedwars' && this.bedwarsPhase === 'waiting');
    const baseAggroSpeed = this.activeRisk === 'high_risk' ? 4.4 : 3.4;

    for (const r of this.raiders) {
      if (!r.alive) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.alive = true;
          r.hp = r.maxHp;
          r.slowTimer = 0;
          r.pos.copy(r.homePos);
          r.vel.set(0, 0, 0);
          drawEnemyPlate(r.plate, r.tierLabel, r.name, r.subTitle, r.hp, r.maxHp, r.accentHex);
          r.group.visible = true;
        }
        continue;
      }

      if (r.slowTimer > 0) {
        r.slowTimer = Math.max(0, r.slowTimer - dt);
      }

      if (r.hitFlashTimer > 0) {
        r.hitFlashTimer -= dt;
        if (r.hitFlashTimer <= 0) {
          r.bodyMat.emissive.setHex(r.slowTimer > 0 ? 0x0284c7 : 0x000000);
          r.bodyMat.emissiveIntensity = r.slowTimer > 0 ? 0.55 : 0.2;
        }
      } else if (r.slowTimer > 0) {
        r.bodyMat.emissive.setHex(0x0284c7);
        r.bodyMat.emissiveIntensity = 0.55;
      }

      const aggroSpeed = r.slowTimer > 0 ? baseAggroSpeed * 0.45 : baseAggroSpeed;
      r.attackCooldown = Math.max(0, r.attackCooldown - dt);

      const dx = player.position.x - r.pos.x;
      const dz = player.position.z - r.pos.z;
      const distSq = dx * dx + dz * dz;
      const dy = Math.abs(player.position.y - r.pos.y);

      if (aggroAllowed && distSq < 120 && dy < 5.0 && !this.world.isInSafeSpawnZone(player.position)) {
        const dist = Math.sqrt(distSq) || 1;
        r.vel.x = THREE.MathUtils.damp(r.vel.x, (dx / dist) * aggroSpeed, 5, dt);
        r.vel.z = THREE.MathUtils.damp(r.vel.z, (dz / dist) * aggroSpeed, 5, dt);
        r.group.rotation.y = Math.atan2(-dx, -dz);

        if (dist < 1.85 && dy < 1.8 && r.attackCooldown <= 0) {
          r.attackCooldown = 1.1;
          const rawDmg = r.mobKind === 'golem' ? 22 : r.mobKind === 'draugr' ? 15 : this.activeRisk === 'high_risk' ? 16 : 11;
          const mitigatedDmg = Math.max(1, Math.round(rawDmg * (1 - this.armorReductionPct / 100)));
          this.hp = Math.max(0, this.hp - mitigatedDmg);
          this.sound.playHurt();
          applyDirectionalKnockback(player, dx, dz, 7.2, 4.2);
          this.particles.emit(player.position.x, player.position.y + 1.0, player.position.z, 0xf43f5e, 10, 4);
          if (this.hp <= 0) {
            this.triggerPlayerDeath(player, `Slain by ${r.name}`);
          }
        }
      } else {
        const hdx = r.homePos.x - r.pos.x;
        const hdz = r.homePos.z - r.pos.z;
        const hDist = Math.hypot(hdx, hdz);
        if (hDist > 1.6) {
          r.vel.x = THREE.MathUtils.damp(r.vel.x, (hdx / hDist) * 2.2, 4, dt);
          r.vel.z = THREE.MathUtils.damp(r.vel.z, (hdz / hDist) * 2.2, 4, dt);
        } else {
          r.vel.x = THREE.MathUtils.damp(r.vel.x, 0, 5, dt);
          r.vel.z = THREE.MathUtils.damp(r.vel.z, 0, 5, dt);
        }
      }

      const mobStep = stepMobPhysics(r.pos, r.vel, this.world, dt);
      if (mobStep.voidFell) {
        r.alive = false;
        r.group.visible = false;
        r.respawnTimer = 8;
      } else {
        r.group.position.copy(r.pos);
      }
    }

    this.particles.update(dt);
  }

  public dispose(): void {
    this.particles.dispose(this.scene);
    this.clearRaiders();
    this.clearProjectiles();
    this.mobSystem.dispose();
    this.playerTitlePlate.texture.dispose();
    this.playerFaceTexture.dispose();
    this.scene.remove(this.playerAvatar);
    this.scene.remove(this.skyDomainRing);
  }
}
