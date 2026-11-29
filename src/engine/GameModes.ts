export type GameModeId = 'extraction_smp' | 'bedwars' | 'skywars';
export type LobbyRiskRule = 'peaceful' | 'standard' | 'high_risk';

export type BedwarsQueueSize = 'solos' | 'duos' | 'trios' | 'squads';
export type BedwarsRole = 'rusher' | 'defender' | 'attacker';
export type BedwarsMapPreset = 'sky_sanctum' | 'crystal_bridges' | 'obsidian_spire';

export interface BedwarsQueueMeta {
  id: BedwarsQueueSize;
  label: string;
  teams: number;
  perTeam: number;
}

export const BEDWARS_QUEUE_META: Record<BedwarsQueueSize, BedwarsQueueMeta> = {
  solos: { id: 'solos', label: 'Solos (8x1)', teams: 8, perTeam: 1 },
  duos: { id: 'duos', label: 'Duos (8x2)', teams: 8, perTeam: 2 },
  trios: { id: 'trios', label: 'Trios (4x3)', teams: 4, perTeam: 3 },
  squads: { id: 'squads', label: 'Squads (4x4)', teams: 4, perTeam: 4 },
};

export interface BedwarsRoleMeta {
  id: BedwarsRole;
  name: string;
  perk: string;
  accentHex: string;
}

export const BEDWARS_ROLES: BedwarsRoleMeta[] = [
  {
    id: 'rusher',
    name: 'Rusher',
    perk: '+32 Blue Wool & 2x Ice Bridge (6-block skybridge)',
    accentHex: '#38bdf8',
  },
  {
    id: 'defender',
    name: 'Defender',
    perk: '+24 Blast-Proof Stone & +24 Wood Planks',
    accentHex: '#34d399',
  },
  {
    id: 'attacker',
    name: 'Attacker',
    perk: 'Stone Sword +25% Bonus Melee Damage',
    accentHex: '#fb7185',
  },
];

export const BEDWARS_MAPS: Array<{
  id: BedwarsMapPreset;
  name: string;
  theme: string;
}> = [
  { id: 'sky_sanctum', name: 'Sky Sanctum', theme: 'Emerald & Stone Arches' },
  { id: 'crystal_bridges', name: 'Crystal Bridges', theme: 'Amethyst Mid & Crystal Rings' },
  { id: 'obsidian_spire', name: 'Obsidian Spire', theme: 'Dark Basalt & Gold Spires' },
];

export interface BedwarsUpgradeState {
  sharpness: number;
  protection: number;
  forge: number;
  haste: number;
}

export interface ModeDefinition {
  id: GameModeId;
  name: string;
  shortName: string;
  description: string;
  respawnSeconds: number; // 300 for SMP, 3 for Bedwars, -1 for Skywars permadeath
  worldBorder: number; // 5000 for SMP, 85 for sky-island arenas
  spawnProtectionRadius: number;
  hasSafeVault: boolean;
}

export const MODE_DEFINITIONS: Record<GameModeId, ModeDefinition> = {
  extraction_smp: {
    id: 'extraction_smp',
    name: 'Extraction SMP',
    shortName: 'Extraction SMP',
    description:
      '10,000x10,000 multi-biome mainland (±5000 border) with Grass Plains, Snow Mountains, Water Lakes, dark cave mobs, ±20 Safe Spawn, Green Vault (+25%), and 5-minute death timer.',
    respawnSeconds: 300,
    worldBorder: 5000,
    spawnProtectionRadius: 20,
    hasSafeVault: true,
  },
  bedwars: {
    id: 'bedwars',
    name: 'Bedwars',
    shortName: 'Bedwars',
    description:
      'Solos, Duos, Trios, or Squads across layered sky-islands with Specialist Roles, physical Beds, Iron/Gold/Moonstone generators, and 3s respawns until your Bed breaks.',
    respawnSeconds: 3,
    worldBorder: 85,
    spawnProtectionRadius: 0,
    hasSafeVault: false,
  },
  skywars: {
    id: 'skywars',
    name: 'Skywars',
    shortName: 'Skywars',
    description:
      '8 small loot-chest sky islands orbiting a rich Center Island. Zero respawns — permadeath sends you to Spectator Mode with instant Play Again.',
    respawnSeconds: -1,
    worldBorder: 85,
    spawnProtectionRadius: 0,
    hasSafeVault: false,
  },
};

export type BedTeamName =
  | 'Red'
  | 'Blue'
  | 'Green'
  | 'Yellow'
  | 'Aqua'
  | 'White'
  | 'Pink'
  | 'Orange';

export interface BedState {
  team: BedTeamName;
  colorHex: string;
  x: number;
  y: number;
  z: number;
  alive: boolean;
}

export interface ProtectorClaim {
  id: string;
  owner: string;
  x: number;
  y: number;
  z: number;
  radius: number; // 7 => 15x15
}

