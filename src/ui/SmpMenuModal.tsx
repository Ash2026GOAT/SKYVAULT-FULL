import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Home,
  Send,
  Coins,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Hammer,
  Wand2,
  Compass,
  Shield,
  Trash2,
  Flame,
  Recycle,
} from 'lucide-react';
import {
  ARROW_META,
  ArmorSlotKey,
  ArmorState,
  ArrowType,
  AWAKENING_NAMES,
  BuyOrder,
  CRAFTING_RECIPES,
  CUSTOM_TITLE_PRESETS,
  ENCHANT_CASH_COSTS,
  ENCHANT_ESSENCE_COSTS,
  EnchantmentsState,
  formatCash,
  GearTier,
  HomeSlot,
  MarketListing,
  MATERIAL_META,
  MaterialId,
  RecipeCategory,
  SalvageTarget,
  SMELTING_RECIPES,
  SurvivalInventory,
  TIER_COLORS,
  TIER_NAMES,
  WEAPON_META,
  WeaponClass,
} from '../engine/CombatAndVault';
import { BedwarsUpgradeState, GameModeId, ProtectorClaim } from '../engine/GameModes';
import { FriendEntry } from './SocialModal';

export type SmpModalTab =
  | 'bedwars_shop'
  | 'craft'
  | 'furnace'
  | 'utilities'
  | 'enchants'
  | 'market'
  | 'orders';

interface SmpMenuModalProps {
  initialTab?: SmpModalTab;
  activeMode: GameModeId;
  inSafeVault: boolean;
  bankedCash: number;
  rebirthLevel: number;
  nextRebirthCost: number | null;
  awakeningRank: string;
  customTitle: string;
  homes: Array<HomeSlot | null>;
  protectorClaims: ProtectorClaim[];
  inventory: SurvivalInventory;
  workbenchPlaced: boolean;
  hasWeapon: boolean;
  hasAxe: boolean;
  hasPickaxe: boolean;
  hasSpade: boolean;
  hasShears: boolean;
  isGolemPickaxe: boolean;
  weaponClass: WeaponClass;
  selectedArrow: ArrowType;
  weaponTier: GearTier;
  axeTier: GearTier;
  pickTier: GearTier;
  spadeTier: GearTier;
  shearsTier: GearTier;
  armor: ArmorState;
  armorReductionPct: number;
  enchantments: EnchantmentsState;
  marketListings: MarketListing[];
  buyOrders: BuyOrder[];
  friends: FriendEntry[];
  txNonce: number;
  onClose: () => void;
  onTeleportSpawn: () => void;
  onRandomTp: () => string;
  onSetHome: (index: number) => void;
  onTeleportHome: (index: number) => void;
  onTeleportClaim: (claim: ProtectorClaim) => void;
  onRemoveClaim: (id: string) => void;
  onSendTpa: (targetName: string) => void;
  onRebirth: () => { ok: boolean; message: string };
  onSetCustomTitle: (title: string) => void;
  onSwitchWeaponClass: (cls: WeaponClass) => string;
  onSelectArrow: (arrow: ArrowType) => void;
  onConsumeItem: (matId: MaterialId) => { ok: boolean; message: string };
  onCraftRecipe: (recipeId: string) => { ok: boolean; message: string };
  onSmeltRecipe: (recipeId: string) => { ok: boolean; message: string };
  onSalvageGear: (target: SalvageTarget) => { ok: boolean; message: string };
  onUpgradeEnchantment: (key: keyof EnchantmentsState) => { ok: boolean; message: string };
  onBuyBedwarsBundle: (
    item:
      | 'wool'
      | 'blast_stone'
      | 'plank'
      | 'obsidian'
      | 'ice_bridge'
      | 'fireball'
      | 'diamond_sword'
      | 'iron_armor'
      | 'protector'
  ) => { ok: boolean; message: string };
  bedwarsUpgrades: BedwarsUpgradeState;
  onBuyBedwarsUpgrade: (key: keyof BedwarsUpgradeState) => { ok: boolean; message: string };
  onInstantSell: () => { ok: boolean; earned: number; message: string };
  onBuyListing: (id: string) => { ok: boolean; message: string };
  onCreateListing: (matId: MaterialId, qty: number, totalPrice: number) => { ok: boolean; message: string };
  onFulfillBuyOrder: (id: string) => { ok: boolean; message: string };
  onPlaceBuyOrder: (matId: MaterialId, qty: number, unitPrice: number) => { ok: boolean; message: string };
}

const ENCHANT_META: Array<{
  key: keyof EnchantmentsState;
  label: string;
  effect: string;
}> = [
  { key: 'sharpness', label: 'Sharpness', effect: '+18% Melee & Ranged Damage per level' },
  { key: 'knockback', label: 'Knockback', effect: '+22% Knockback Impulse per level' },
  { key: 'efficiency', label: 'Efficiency', effect: '+16% Mining Speed per level' },
  { key: 'unbreaking', label: 'Unbreaking', effect: '+12% Bonus Drop Chance per level' },
  { key: 'looting', label: 'Looting', effect: '+25% Sell & Mob Drop Bonus per level' },
];

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V'];

const SELLABLE_IDS: MaterialId[] = [
  'wood_log',
  'plank',
  'stick',
  'workbench',
  'stone',
  'coal_ore',
  'iron_ore',
  'gold_ore',
  'iron_ingot',
  'gold_ingot',
  'lapis_ore',
  'emerald_ore',
  'diamond_ore',
  'moonstone_ore',
  'moonstone_bar',
  'cyan',
  'amethyst',
  'gold_core',
  'void_crystal',
  'obsidian',
  'shadow_essence',
  'bone',
  'fur',
  'golem_eye',
  'raider_steel',
  'knight_fragment',
  'arrow',
  'moonstone_orb',
  'fireball',
  'iceball',
  'apple',
  'bread',
  'bowl_of_rice',
  'potion_haste',
  'potion_double_jump',
  'potion_defense',
  'potion_healing',
  'crafted_goods',
];

const CONSUMABLE_IDS: MaterialId[] = [
  'apple',
  'bread',
  'bowl_of_rice',
  'potion_haste',
  'potion_double_jump',
  'potion_defense',
  'potion_healing',
];

const ARMOR_LABELS: Record<ArmorSlotKey, string> = {
  helmet: 'Helmet',
  chestplate: 'Chestplate',
  gauntlets: 'Gauntlets',
  leggings: 'Leggings',
  boots: 'Boots',
};

export const SmpMenuModal: React.FC<SmpMenuModalProps> = ({
  initialTab = 'craft',
  activeMode,
  inSafeVault,
  bankedCash,
  rebirthLevel,
  nextRebirthCost,
  awakeningRank,
  customTitle,
  homes,
  protectorClaims,
  inventory,
  workbenchPlaced,
  hasWeapon,
  hasAxe,
  hasPickaxe,
  hasSpade,
  hasShears,
  isGolemPickaxe,
  weaponClass,
  selectedArrow,
  weaponTier,
  axeTier,
  pickTier,
  spadeTier,
  shearsTier,
  armor,
  armorReductionPct,
  enchantments,
  marketListings,
  buyOrders,
  friends,
  txNonce,
  onClose,
  onTeleportSpawn,
  onRandomTp,
  onSetHome,
  onTeleportHome,
  onTeleportClaim,
  onRemoveClaim,
  onSendTpa,
  onRebirth,
  onSetCustomTitle,
  onSwitchWeaponClass,
  onSelectArrow,
  onConsumeItem,
  onCraftRecipe,
  onSmeltRecipe,
  onSalvageGear,
  onUpgradeEnchantment,
  onBuyBedwarsBundle,
  bedwarsUpgrades,
  onBuyBedwarsUpgrade,
  onInstantSell,
  onBuyListing,
  onCreateListing,
  onFulfillBuyOrder,
  onPlaceBuyOrder,
}) => {
  const [tab, setTab] = useState<SmpModalTab>(initialTab);
  const [recipeCat, setRecipeCat] = useState<RecipeCategory | 'all'>('all');
  const [feedback, setFeedback] = useState('');
  const [tpaTarget, setTpaTarget] = useState(friends[0]?.username || '');

  const [listSlotId, setListSlotId] = useState<MaterialId>('plank');
  const [listQty, setListQty] = useState(4);
  const [listPrice, setListPrice] = useState(120);

  const [orderSlotId, setOrderSlotId] = useState<MaterialId>('iron_ore');
  const [orderQty, setOrderQty] = useState(5);
  const [orderUnitPrice, setOrderUnitPrice] = useState(350);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleAction = (res: { message: string }) => {
    setFeedback(res.message);
  };

  const quickCraftRecipes = CRAFTING_RECIPES.filter((r) => !r.requiresWorkbench);
  const benchRecipes = CRAFTING_RECIPES.filter(
    (r) => r.requiresWorkbench && (recipeCat === 'all' || r.category === recipeCat)
  );
  const workbenchActive = workbenchPlaced || activeMode !== 'extraction_smp';

  const ownedMaterialsSummary = SELLABLE_IDS.filter((id) => (inventory[id] || 0) > 0);
  const estimatedSellValue = SELLABLE_IDS.reduce(
    (sum, id) => sum + (inventory[id] || 0) * MATERIAL_META[id].sellPrice,
    0
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-[#0f1929] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-[#0c1422]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
              {activeMode === 'bedwars'
                ? 'Bedwars Items & Team Upgrades Shop'
                : 'Survival Crafting, Armor, Potions & Economy'}
            </h2>
            {activeMode === 'bedwars' ? (
              <p className="text-xs text-slate-400 mt-0.5">
                Iron: <strong className="font-mono-tabular text-slate-100">{inventory.iron_ore || 0}</strong>
                {' · '}Gold: <strong className="font-mono-tabular text-amber-300">{inventory.gold_ore || 0}</strong>
                {' · '}Diamond: <strong className="font-mono-tabular text-cyan-300">{inventory.diamond_ore || 0}</strong>
                {' · '}Moonstone: <strong className="font-mono-tabular text-sky-300">{inventory.moonstone_ore || 0}</strong>
                {' · '}Armor Block: <strong className="font-mono-tabular text-emerald-300">{armorReductionPct}%</strong>
              </p>
            ) : (
              <p className="text-xs text-slate-400 mt-0.5">
                Banked: <strong className="font-mono-tabular text-emerald-400">{formatCash(bankedCash)}</strong>
                {' · '}Rank: <strong className="text-purple-300">[{awakeningRank}]</strong>
                {' · '}Armor Block: <strong className="font-mono-tabular text-sky-300">{armorReductionPct}%</strong>
                {' · '}Essence: <strong className="font-mono-tabular text-purple-300">{inventory.shadow_essence}</strong>
                {' · '}Lock #{txNonce}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#132238] border border-slate-800 rounded-lg overflow-x-auto">
              {(activeMode === 'bedwars'
                ? ([
                    { id: 'bedwars_shop', label: 'Bedwars Shop & Upgrades' },
                    { id: 'craft', label: 'Quick Craft' },
                  ] as const)
                : ([
                    { id: 'craft', label: 'Craft & Workbench' },
                    { id: 'furnace', label: 'Furnace & Salvage' },
                    { id: 'market', label: 'Sell & Market' },
                    { id: 'orders', label: 'Buy Orders' },
                    { id: 'enchants', label: 'Enchantments' },
                    { id: 'utilities', label: 'Utilities & Rebirth' },
                  ] as const)
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    tab === t.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close (B/E)</span>
            </button>
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div className="px-6 py-2 bg-emerald-950/70 border-b border-emerald-700/50 text-xs font-medium text-emerald-300 flex items-center justify-between">
            <span>{feedback}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'bedwars_shop' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Items Shop (Iron, Gold, Moonstone) */}
              <div className="lg:col-span-7 bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Bedwars Items Shop (Spend Base & Mid Ores)
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        id: 'wool',
                        title: '16x Blue Wool',
                        desc: 'Fast bridging & light bed layer',
                        costText: '4 Iron',
                        canAfford: (inventory.iron_ore || 0) >= 4,
                        btnClass: 'bg-slate-200 hover:bg-white text-slate-950',
                      },
                      {
                        id: 'blast_stone',
                        title: '12x Blast-Proof Stone',
                        desc: 'Hardened defensive wall against rushes',
                        costText: '12 Iron',
                        canAfford: (inventory.iron_ore || 0) >= 12,
                        btnClass: 'bg-slate-200 hover:bg-white text-slate-950',
                      },
                      {
                        id: 'plank',
                        title: '16x Wood Planks',
                        desc: 'Sturdy bed fortification layer',
                        costText: '4 Gold',
                        canAfford: (inventory.gold_ore || 0) >= 4,
                        btnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
                      },
                      {
                        id: 'ice_bridge',
                        title: '1x Ice Bridge',
                        desc: 'Right-click to spawn 6-block ice bridge',
                        costText: '6 Gold',
                        canAfford: (inventory.gold_ore || 0) >= 6,
                        btnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
                      },
                      {
                        id: 'fireball',
                        title: '1x Fireball',
                        desc: 'Right-click to launch explosive blast',
                        costText: '8 Gold',
                        canAfford: (inventory.gold_ore || 0) >= 8,
                        btnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
                      },
                      {
                        id: 'iron_armor',
                        title: 'Full Iron Armor Set',
                        desc: 'Permanent Bedwars armor damage block',
                        costText: '10 Gold',
                        canAfford: (inventory.gold_ore || 0) >= 10,
                        btnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
                      },
                      {
                        id: 'obsidian',
                        title: '4x Obsidian',
                        desc: 'Endgame bed defense (35s break)',
                        costText: '2 Moonstone',
                        canAfford: (inventory.moonstone_ore || 0) >= 2,
                        btnClass: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
                      },
                      {
                        id: 'diamond_sword',
                        title: 'Diamond Sword',
                        desc: 'High-DPS melee blade upgrade',
                        costText: '2 Moonstone',
                        canAfford: (inventory.moonstone_ore || 0) >= 2,
                        btnClass: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2.5 bg-[#0d1829] border border-slate-800 rounded-lg px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!item.canAfford}
                        onClick={() => handleAction(onBuyBedwarsBundle(item.id))}
                        className={`px-3 py-1.5 rounded-md disabled:opacity-35 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${item.btnClass}`}
                      >
                        {item.costText}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Team Upgrades Shop (Diamond Ore) */}
              <div className="lg:col-span-5 bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Team Upgrades (Diamonds)
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-cyan-300">
                    {inventory.diamond_ore || 0} Diamonds
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(
                    [
                      {
                        key: 'sharpness' as keyof BedwarsUpgradeState,
                        label: 'Sharpened Swords',
                        desc: '+18% Melee Damage per Tier',
                        max: 2,
                      },
                      {
                        key: 'protection' as keyof BedwarsUpgradeState,
                        label: 'Reinforced Armor',
                        desc: '+8% Damage Reduction per Tier',
                        max: 3,
                      },
                      {
                        key: 'forge' as keyof BedwarsUpgradeState,
                        label: 'Iron & Gold Forge',
                        desc: 'Faster Base Generator drops',
                        max: 3,
                      },
                      {
                        key: 'haste' as keyof BedwarsUpgradeState,
                        label: 'Maniac Miner (Haste)',
                        desc: '+60% Block Break Speed',
                        max: 3,
                      },
                    ] as const
                  ).map((u) => {
                    const lvl = bedwarsUpgrades[u.key];
                    const cost = u.key === 'sharpness' ? (lvl + 1) * 4 : (lvl + 1) * 2;
                    const maxed = lvl >= u.max;
                    const canAfford = !maxed && (inventory.diamond_ore || 0) >= cost;
                    return (
                      <div
                        key={u.key}
                        className="flex items-center justify-between gap-3 bg-[#0d1829] border border-slate-800 rounded-lg px-3.5 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-white">{u.label}</span>
                            <span className="font-mono-tabular text-[11px] text-cyan-300">
                              Lv.{lvl}/{u.max}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{u.desc}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford || maxed}
                          onClick={() => handleAction(onBuyBedwarsUpgrade(u.key))}
                          className="px-3 py-1.5 rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-35 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {maxed ? 'MAX' : `${cost} Dia`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'craft' && (
            <div className="space-y-5">
              {/* Material Bag & Armor Strip */}
              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-200">
                    Ores, Resources & Cave Monster Drops
                  </div>
                  <div className="text-xs text-slate-400">
                    Gear:{' '}
                    <span className="text-emerald-300 font-semibold">
                      {hasWeapon ? `${TIER_NAMES[weaponTier]} ${WEAPON_META[weaponClass].name}` : 'Bare Fists'}
                    </span>
                    {' · '}
                    <span className="text-sky-300 font-semibold">
                      {hasAxe ? `${TIER_NAMES[axeTier]} Axe` : 'No Axe'}
                    </span>
                    {' · '}
                    <span className="text-amber-300 font-semibold">
                      {hasPickaxe ? (isGolemPickaxe ? 'Golem Pick' : `${TIER_NAMES[pickTier]} Pick`) : 'No Pick'}
                    </span>
                    {' · '}
                    <span className="text-lime-300 font-semibold">
                      {hasSpade ? `${TIER_NAMES[spadeTier]} Spade` : 'No Spade'}
                    </span>
                    {hasShears && (
                      <span className="text-slate-200 font-semibold"> · Iron Shears</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'wood_log',
                      'plank',
                      'stick',
                      'workbench',
                      'stone',
                      'coal_ore',
                      'iron_ore',
                      'gold_ore',
                      'iron_ingot',
                      'gold_ingot',
                      'lapis_ore',
                      'emerald_ore',
                      'diamond_ore',
                      'moonstone_ore',
                      'moonstone_bar',
                      'void_crystal',
                      'shadow_essence',
                      'bone',
                      'fur',
                      'golem_eye',
                      'raider_steel',
                      'knight_fragment',
                      'arrow',
                      'moonstone_orb',
                      'fireball',
                      'iceball',
                    ] as MaterialId[]
                  ).map((id) => (
                    <div
                      key={id}
                      className="flex items-center gap-1.5 bg-[#0d1829] border border-slate-800 rounded-md px-2 py-1 text-[11px]"
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: MATERIAL_META[id].color }}
                      />
                      <span className="text-slate-300">{MATERIAL_META[id].shortName}:</span>
                      <span className="font-mono-tabular font-bold text-white">
                        {inventory[id] || 0}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 5-Piece Armor Strip + Consumables Use Bar */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-400 font-semibold mr-1">
                      5-Piece Armor ({armorReductionPct}% Block):
                    </span>
                    {(Object.keys(ARMOR_LABELS) as ArmorSlotKey[]).map((slot) => {
                      const t = armor[slot];
                      return (
                        <span
                          key={slot}
                          className="px-2 py-0.5 rounded bg-[#0d1829] border border-slate-800 text-slate-200"
                        >
                          {ARMOR_LABELS[slot]}:{' '}
                          <strong style={{ color: t >= 0 ? TIER_COLORS[t] : '#64748b' }}>
                            {t >= 0 ? (t === 0 ? 'Leather' : TIER_NAMES[t]) : 'None'}
                          </strong>
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {CONSUMABLE_IDS.filter((id) => (inventory[id] || 0) > 0).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleAction(onConsumeItem(id))}
                        className="px-2.5 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/50 text-emerald-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Use {MATERIAL_META[id].shortName} ({inventory[id]})
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Quick-Craft + 9 Weapon Blueprints + Arrow Selector */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Hammer className="w-4 h-4 text-emerald-400" />
                        <h3 className="text-sm font-semibold text-slate-100">
                          Quick-Craft (Hands)
                        </h3>
                      </div>
                      <span className="text-[11px] text-emerald-400">No Workbench Needed</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      1. Punch trees outside ±8 (~2.5s) → 2. Craft Wood Planks & Sticks → 3. Craft & Place Workbench → Right-Click it!
                    </p>
                    <div className="space-y-2">
                      {quickCraftRecipes.map((r) => {
                        const canCraft = Object.entries(r.ingredients).every(
                          ([m, req]) => (inventory[m as MaterialId] || 0) >= (req || 0)
                        );
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between gap-3 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                          >
                            <div>
                              <div className="text-xs font-semibold text-white">{r.name}</div>
                              <div className="text-[11px] text-slate-400">
                                Cost:{' '}
                                {Object.entries(r.ingredients)
                                  .map(([m, req]) => `${req}x ${MATERIAL_META[m as MaterialId].name}`)
                                  .join(' + ')}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canCraft}
                              onClick={() => handleAction(onCraftRecipe(r.id))}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Craft
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 9 Bloxdhub Weapon Archetypes */}
                  <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-100">
                        Weapon Blueprints (Diamond Base Dmg)
                      </h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(Object.keys(WEAPON_META) as WeaponClass[]).map((cls) => {
                        const meta = WEAPON_META[cls];
                        return (
                          <button
                            key={cls}
                            type="button"
                            onClick={() => setFeedback(onSwitchWeaponClass(cls))}
                            className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                              weaponClass === cls
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-[#0d1829] border-slate-800 hover:border-slate-600 text-slate-300'
                            }`}
                          >
                            <div className="text-xs font-bold">{meta.name}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                              {meta.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Arrow Selector */}
                    <div className="pt-2 border-t border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-300 mb-1.5">
                        Bow / Crossbow Arrow Type ({inventory.arrow} Arrows)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {(Object.keys(ARROW_META) as ArrowType[]).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => onSelectArrow(a)}
                            className={`px-2 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer truncate ${
                              selectedArrow === a
                                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                : 'bg-[#0d1829] border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {ARROW_META[a].name.replace(' Arrow', '')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {activeMode === 'bedwars' && (
                    <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-2.5">
                      <h3 className="text-sm font-semibold text-slate-100">Bedwars Arena Shop</h3>
                      <div className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2">
                        <span className="text-xs text-slate-200">32x Bridge Wool</span>
                        <button
                          type="button"
                          onClick={() => handleAction(onBuyBedwarsBundle('wool'))}
                          className="px-3 py-1.5 rounded-md bg-sky-500 text-slate-950 text-xs font-semibold cursor-pointer"
                        >
                          $400
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2">
                        <span className="text-xs text-purple-300">8x Obsidian (35s vs Diamond)</span>
                        <button
                          type="button"
                          onClick={() => handleAction(onBuyBedwarsBundle('obsidian'))}
                          className="px-3 py-1.5 rounded-md bg-purple-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          $3.5K
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Full Workbench Progression Tree */}
                <div className="lg:col-span-7 bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      Workbench Tree (Wood → Stone → Iron → Gold → Diamond → Moonstone → Mythic Void)
                    </h3>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                        workbenchActive
                          ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                          : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                      }`}
                    >
                      {workbenchActive
                        ? 'Workbench Active'
                        : 'Place Workbench & Right-Click to Unlock'}
                    </span>
                  </div>

                  {/* Category Filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Recipes' },
                        { id: 'weapons', label: 'Weapons & Arrows' },
                        { id: 'tools', label: 'Tools & Golem Pick' },
                        { id: 'armor', label: '5-Piece Armor' },
                        { id: 'consumables', label: 'Food, Potions & Claims' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setRecipeCat(cat.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          recipeCat === cat.id
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-[#0d1829] text-slate-300 hover:text-white border border-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[430px] overflow-y-auto pr-1">
                    {benchRecipes.map((r) => {
                      const hasMaterials = Object.entries(r.ingredients).every(
                        ([m, req]) => (inventory[m as MaterialId] || 0) >= (req || 0)
                      );
                      const canCraft = workbenchActive && hasMaterials;
                      const tierColor =
                        r.gearTier !== undefined ? TIER_COLORS[r.gearTier] : '#34d399';
                      return (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2.5 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-xs shrink-0"
                                style={{ backgroundColor: tierColor }}
                              />
                              <span className="text-xs font-semibold text-white truncate">
                                {r.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {Object.entries(r.ingredients)
                                .map(([m, req]) => `${req} ${MATERIAL_META[m as MaterialId].shortName}`)
                                .join(' + ')}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">{r.description}</div>
                          </div>
                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => handleAction(onCraftRecipe(r.id))}
                            className="px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Craft
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'furnace' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Furnace Smelting */}
              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <h3 className="text-sm font-semibold text-slate-100">Furnace Smelting</h3>
                  </div>
                  <span className="text-xs font-mono-tabular text-amber-300">
                    Coal: {inventory.coal_ore || 0}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Smelt raw cave ores with Coal into refined Ingots & Bars for higher market value, Knight Swords, Moonstone Orbs, Fireballs, and Iceballs.
                </p>
                <div className="space-y-2.5">
                  {SMELTING_RECIPES.map((sr) => {
                    const canSmelt = Object.entries(sr.inputs).every(
                      ([m, req]) => (inventory[m as MaterialId] || 0) >= (req || 0)
                    );
                    return (
                      <div
                        key={sr.id}
                        className="flex items-center justify-between gap-3 bg-[#0d1829] border border-slate-800 rounded-lg px-3.5 py-2.5"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{sr.name}</div>
                          <div className="text-[11px] text-amber-300">
                            Requires:{' '}
                            {Object.entries(sr.inputs)
                              .map(([m, req]) => `${req}x ${MATERIAL_META[m as MaterialId].name}`)
                              .join(' + ')}
                          </div>
                          <div className="text-[10px] text-slate-400">{sr.description}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!canSmelt}
                          onClick={() => handleAction(onSmeltRecipe(sr.id))}
                          className="px-3.5 py-1.5 rounded-md bg-orange-500 hover:bg-orange-400 disabled:opacity-35 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Smelt
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Salvaging Table */}
              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Recycle className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-semibold text-slate-100">Salvaging Table</h3>
                  </div>
                  <span className="text-[11px] text-slate-400">Recycle Gear → Materials</span>
                </div>
                <p className="text-xs text-slate-400">
                  Recycle equipped weapons, tools, or armor back into base materials when upgrading your loadout.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      {
                        target: 'weapon' as SalvageTarget,
                        label: hasWeapon ? `${TIER_NAMES[weaponTier]} ${WEAPON_META[weaponClass].name}` : 'No Weapon',
                        owned: hasWeapon,
                      },
                      {
                        target: 'axe' as SalvageTarget,
                        label: hasAxe ? `${TIER_NAMES[axeTier]} Axe` : 'No Axe',
                        owned: hasAxe,
                      },
                      {
                        target: 'pickaxe' as SalvageTarget,
                        label: hasPickaxe ? (isGolemPickaxe ? 'Golem Pickaxe' : `${TIER_NAMES[pickTier]} Pickaxe`) : 'No Pickaxe',
                        owned: hasPickaxe,
                      },
                      {
                        target: 'spade' as SalvageTarget,
                        label: hasSpade ? `${TIER_NAMES[spadeTier]} Spade` : 'No Spade',
                        owned: hasSpade,
                      },
                      {
                        target: 'shears' as SalvageTarget,
                        label: hasShears ? 'Iron Shears' : 'No Shears',
                        owned: hasShears,
                      },
                      ...(Object.keys(ARMOR_LABELS) as ArmorSlotKey[]).map((slot) => ({
                        target: slot as SalvageTarget,
                        label:
                          armor[slot] >= 0
                            ? `${armor[slot] === 0 ? 'Leather' : TIER_NAMES[armor[slot]]} ${ARMOR_LABELS[slot]}`
                            : `No ${ARMOR_LABELS[slot]}`,
                        owned: armor[slot] >= 0,
                      })),
                    ]
                  ).map((item) => (
                    <div
                      key={item.target}
                      className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2"
                    >
                      <span
                        className={`text-xs truncate ${
                          item.owned ? 'font-semibold text-slate-100' : 'text-slate-500'
                        }`}
                      >
                        {item.label}
                      </span>
                      <button
                        type="button"
                        disabled={!item.owned}
                        onClick={() => handleAction(onSalvageGear(item.target))}
                        className="px-2.5 py-1 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-30 text-slate-950 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Salvage
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'market' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#132238] border border-emerald-500/40 rounded-xl p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    1-Click Instant Sell Inventory {inSafeVault && '(+25% Safe Vault Bonus Active!)'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {ownedMaterialsSummary.length > 0
                      ? ownedMaterialsSummary
                          .slice(0, 6)
                          .map((id) => `${inventory[id]}x ${MATERIAL_META[id].shortName}`)
                          .join(' · ')
                      : 'Gather wood, mine cave ores, craft items, or slay cave mobs to sell!'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(onInstantSell())}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Coins className="w-4 h-4" />
                  <span>
                    Instant Sell ({formatCash(Math.round(estimatedSellValue * (inSafeVault ? 1.25 : 1)))})
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <ShoppingBag className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-semibold text-slate-100">Market Listings</h3>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {marketListings.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-100">
                            {m.quantity}x {m.itemName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Seller: {m.seller} ·{' '}
                            <span className="font-mono-tabular text-emerald-400">
                              {formatCash(m.totalPrice)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAction(onBuyListing(m.id))}
                          className="px-3 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Buy
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-100">Create Market Listing</h3>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Item</label>
                    <select
                      value={listSlotId}
                      onChange={(e) => setListSlotId(e.target.value as MaterialId)}
                      className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100"
                    >
                      {SELLABLE_IDS.map((id) => (
                        <option key={id} value={id}>
                          {MATERIAL_META[id].name} (Owned: {inventory[id] || 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        value={listQty}
                        onChange={(e) => setListQty(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Total Price ($)</label>
                      <input
                        type="number"
                        min={10}
                        step={50}
                        value={listPrice}
                        onChange={(e) => setListPrice(Math.max(10, Number(e.target.value)))}
                        className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-slate-100"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAction(onCreateListing(listSlotId, listQty, listPrice))}
                    className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Post Market Listing
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
                <h3 className="text-sm font-semibold text-slate-100 mb-3">Open Bulk Buy Orders</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {buyOrders.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-100">
                          Want {b.quantity}x {b.itemName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Buyer: {b.buyer} ·{' '}
                          <span className="font-mono-tabular text-amber-300">
                            {formatCash(b.pricePerUnit)}/ea
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAction(onFulfillBuyOrder(b.id))}
                        className="px-3 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Fulfill
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-100">Place Bulk Buy Order</h3>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Resource</label>
                  <select
                    value={orderSlotId}
                    onChange={(e) => setOrderSlotId(e.target.value as MaterialId)}
                    className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100"
                  >
                    {SELLABLE_IDS.map((id) => (
                      <option key={id} value={id}>
                        {MATERIAL_META[id].name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Bulk Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={orderQty}
                      onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Price / Unit ($)</label>
                    <input
                      type="number"
                      min={10}
                      step={50}
                      value={orderUnitPrice}
                      onChange={(e) => setOrderUnitPrice(Math.max(10, Number(e.target.value)))}
                      className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-slate-100"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(onPlaceBuyOrder(orderSlotId, orderQty, orderUnitPrice))}
                  className="w-full py-2.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-semibold text-xs cursor-pointer"
                >
                  Escrow {formatCash(orderQty * orderUnitPrice)} & Post Order
                </button>
              </div>
            </div>
          )}

          {tab === 'enchants' && (
            <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-purple-400" />
                  <h3 className="text-sm font-semibold text-slate-100">
                    High-Tier Enchantment Table ($25K → $500M + Shadow Essence)
                  </h3>
                </div>
                <span className="text-xs font-mono-tabular text-purple-300">
                  Shadow Essence Owned: {inventory.shadow_essence}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ENCHANT_META.map((enc) => {
                  const lvl = enchantments[enc.key];
                  const nextCash = lvl < 5 ? ENCHANT_CASH_COSTS[lvl] : 0;
                  const nextEssence = lvl < 5 ? ENCHANT_ESSENCE_COSTS[lvl] : 0;
                  const canAfford =
                    lvl < 5 && bankedCash >= nextCash && inventory.shadow_essence >= nextEssence;
                  return (
                    <div
                      key={enc.key}
                      className="flex items-center justify-between gap-3 bg-[#0d1829] border border-slate-800 rounded-lg px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-purple-300">
                            {enc.label} {lvl > 0 ? ROMAN[lvl] : '0'}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-slate-400">
                            ({lvl}/5)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{enc.effect}</div>
                        {lvl < 5 && (
                          <div className="text-[11px] font-mono-tabular text-amber-300 mt-0.5">
                            Cost: {formatCash(nextCash)} + {nextEssence} Shadow Essence
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={lvl >= 5 || !canAfford}
                        onClick={() => handleAction(onUpgradeEnchantment(enc.key))}
                        className="px-3.5 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {lvl >= 5 ? 'Max V' : `Enchant Lv.${lvl + 1}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'utilities' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">Teleportation & Homes</h3>
                  <div className="flex items-center gap-2">
                    {activeMode === 'extraction_smp' && (
                      <button
                        type="button"
                        onClick={() => {
                          onRandomTp();
                          onClose();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>/rtp Wild</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onTeleportSpawn();
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Spawn</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {homes.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                          <Home className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Home Slot {i + 1}</span>
                        </div>
                        <div className="font-mono-tabular text-[11px] text-slate-400 mt-0.5">
                          {h ? `(${h.x}, ${h.y}, ${h.z})` : 'Not set yet'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onSetHome(i);
                            setFeedback(`Saved Home Slot ${i + 1}`);
                          }}
                          className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 cursor-pointer"
                        >
                          Set
                        </button>
                        <button
                          type="button"
                          disabled={!h}
                          onClick={() => {
                            onTeleportHome(i);
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
                        >
                          TP
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-800">
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Teleport Request (/tpa)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tpaTarget}
                      onChange={(e) => setTpaTarget(e.target.value)}
                      placeholder="Enter friend username..."
                      className="flex-1 bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!tpaTarget.trim()) {
                          setFeedback('Enter a player username for /tpa');
                          return;
                        }
                        onSendTpa(tpaTarget.trim());
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send /tpa</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-cyan-400" />
                      <h3 className="text-sm font-semibold text-slate-100">
                        Protector 15x15 Claims ({protectorClaims.length}/8)
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400">Craft at Workbench</span>
                  </div>
                  {protectorClaims.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-[#0d1829] border border-slate-800 rounded-lg p-3">
                      No active Protector blocks placed. Craft one at a Workbench and right-click to claim a 15x15 base!
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                      {protectorClaims.map((claim, idx) => (
                        <div
                          key={claim.id}
                          className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2"
                        >
                          <div className="text-xs">
                            <div className="font-semibold text-cyan-300">
                              Claim #{idx + 1} (15x15 Base)
                            </div>
                            <div className="font-mono-tabular text-[11px] text-slate-400">
                              ({claim.x}, {claim.y}, {claim.z})
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onTeleportClaim(claim);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer"
                            >
                              TP
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveClaim(claim.id);
                                setFeedback(`Removed Claim #${idx + 1}`);
                              }}
                              aria-label="Remove claim"
                              className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-500 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-100">Rebirth & Awakening</h3>
                    <span className="font-mono-tabular text-xs font-bold text-amber-300">
                      +{rebirthLevel * 15}% Power & Cash
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Tier: <strong className="text-emerald-400">{awakeningRank}</strong>
                    {nextRebirthCost !== null
                      ? ` · Next (${AWAKENING_NAMES[rebirthLevel + 1]}): ${formatCash(nextRebirthCost)}`
                      : ' · Maximum Awakening Achieved'}
                  </p>
                  <button
                    type="button"
                    disabled={nextRebirthCost === null}
                    onClick={() => handleAction(onRebirth())}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {nextRebirthCost !== null
                        ? `Rebirth to ${AWAKENING_NAMES[rebirthLevel + 1]} (${formatCash(nextRebirthCost)})`
                        : 'Max Awakening V Unlocked'}
                    </span>
                  </button>

                  <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
                    {CUSTOM_TITLE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onSetCustomTitle(preset);
                          setFeedback(`Title set to "${preset}"`);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                          customTitle === preset
                            ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                            : 'bg-[#0d1829] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
