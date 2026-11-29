import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, X, Trophy, Backpack, Settings, LogOut } from 'lucide-react';
import {
  ArmorSlotKey,
  ArmorState,
  EnchantmentsState,
  formatCash,
  GearTier,
  HotbarSlot,
  MATERIAL_META,
  MaterialId,
  SurvivalInventory,
  TIER_NAMES,
  WEAPON_META,
  WeaponClass,
} from '../engine/CombatAndVault';
import {
  ACTION_METADATA,
  formatKeyCode,
  GameAction,
  KeybindMap,
} from '../engine/Keybinds';

export type TabModalSection = 'settings' | 'leaderboard' | 'inventory';

interface SettingsModalProps {
  initialTab?: TabModalSection;
  inGame: boolean;
  keybinds: KeybindMap;
  onUpdateKeybind: (action: GameAction, code: string) => void;
  onResetKeybinds: () => void;
  onClose: () => void;
  onLeaveLobby: () => void;
  sensitivity: number;
  onSensitivityChange: (val: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  cameraLabel: string;
  onToggleView: () => void;
  onRemappingChange: (active: boolean) => void;
  username: string;
  awakeningRank: string;
  isSuperRank: boolean;
  bankedCash: number;
  bedwarsKills: number;
  skywarsKills: number;
  hotbar: HotbarSlot[];
  inventory: SurvivalInventory;
  hasWeapon: boolean;
  hasAxe: boolean;
  hasPickaxe: boolean;
  hasSpade: boolean;
  hasShears: boolean;
  isGolemPickaxe: boolean;
  weaponClass: WeaponClass;
  weaponTier: GearTier;
  axeTier: GearTier;
  pickTier: GearTier;
  spadeTier: GearTier;
  armor: ArmorState;
  armorReductionPct: number;
  enchantments: EnchantmentsState;
  onOpenForgeMenu: () => void;
}

const ARMOR_NAMES: Record<ArmorSlotKey, string> = {
  helmet: 'Helm',
  chestplate: 'Chest',
  gauntlets: 'Gloves',
  leggings: 'Legs',
  boots: 'Boots',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  initialTab = 'settings',
  inGame,
  keybinds,
  onUpdateKeybind,
  onResetKeybinds,
  onClose,
  onLeaveLobby,
  sensitivity,
  onSensitivityChange,
  muted,
  onToggleMute,
  cameraLabel,
  onToggleView,
  onRemappingChange,
  username,
  awakeningRank,
  isSuperRank,
  bankedCash,
  bedwarsKills,
  skywarsKills,
  hotbar,
  inventory,
  hasWeapon,
  hasAxe,
  hasPickaxe,
  hasSpade,
  hasShears,
  isGolemPickaxe,
  weaponClass,
  weaponTier,
  axeTier,
  pickTier,
  spadeTier,
  armor,
  armorReductionPct,
  enchantments,
  onOpenForgeMenu,
}) => {
  const [tab, setTab] = useState<TabModalSection>(initialTab);
  const [listeningAction, setListeningAction] = useState<GameAction | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    onRemappingChange(listeningAction !== null);
    return () => onRemappingChange(false);
  }, [listeningAction, onRemappingChange]);

  useEffect(() => {
    if (!listeningAction) return;

    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      onUpdateKeybind(listeningAction, e.code);
      setListeningAction(null);
    };

    const handleMouse = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const code = `Mouse${e.button}`;
      onUpdateKeybind(listeningAction, code);
      setListeningAction(null);
    };

    const preventContext = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('mousedown', handleMouse, true);
    window.addEventListener('contextmenu', preventContext, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('mousedown', handleMouse, true);
      window.removeEventListener('contextmenu', preventContext, true);
    };
  }, [listeningAction, onUpdateKeybind]);

  const categories: Array<'Movement' | 'Combat & Building' | 'Camera & Interface' | 'Hotbar'> = [
    'Movement',
    'Combat & Building',
    'Camera & Interface',
    'Hotbar',
  ];

  const nonZeroMaterials = (Object.keys(inventory) as MaterialId[]).filter(
    (id) => (inventory[id] || 0) > 0
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0f1929] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-[#0c1422]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
              Tab Menu · Settings, Leaderboard & Inventory
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Press Tab anytime to toggle · Esc is never used for pause
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#132238] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('settings')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'settings' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Keybinds</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('inventory')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'inventory' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Backpack className="w-3.5 h-3.5" />
                <span>Inventory</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('leaderboard')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'leaderboard' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Leaderboard</span>
              </button>
            </div>

            {inGame && (
              <button
                type="button"
                onClick={onLeaveLobby}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Leave Lobby</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Resume (Tab)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {tab === 'settings' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-5 border-b border-slate-800">
                <div className="bg-[#142236] border border-slate-700/60 rounded-lg p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-300">Mouse Sensitivity</span>
                    <span className="font-mono-tabular text-xs text-emerald-400">
                      {sensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={sensitivity}
                    onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={onToggleView}
                  className="flex items-center justify-between bg-[#142236] hover:bg-[#192b44] border border-slate-700/60 rounded-lg p-3.5 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-300">Camera Perspective</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {cameraLabel}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-sky-400">
                    {formatKeyCode(keybinds.toggleView)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center justify-between bg-[#142236] hover:bg-[#192b44] border border-slate-700/60 rounded-lg p-3.5 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-300">Sound Effects</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {muted ? 'Muted' : 'Web Audio Active'}
                    </div>
                  </div>
                  {muted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  )}
                </button>
              </div>

              {categories.map((cat) => {
                const items = ACTION_METADATA.filter((m) => m.category === cat);
                return (
                  <div key={cat}>
                    <h3 className="text-xs font-semibold text-slate-400 tracking-wide mb-3">
                      {cat}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {items.map((item) => {
                        const isListening = listeningAction === item.action;
                        return (
                          <div
                            key={item.action}
                            className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#142236] border border-slate-800"
                          >
                            <span className="text-sm text-slate-200 truncate pr-2">
                              {item.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => setListeningAction(item.action)}
                              className={`min-w-[82px] px-3 py-1.5 rounded-md font-mono-tabular text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isListening
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700'
                              }`}
                            >
                              {isListening ? 'Press Key...' : formatKeyCode(keybinds[item.action])}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'inventory' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#142236] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-400">Primary Weapon & Armor</div>
                  <div className="text-sm font-bold text-white mt-0.5 capitalize">
                    {hasWeapon ? `${TIER_NAMES[weaponTier]} ${WEAPON_META[weaponClass].name}` : 'Bare Fists'}
                  </div>
                  <div className="text-[11px] text-sky-300 mt-1">
                    Armor Block: {armorReductionPct}% ·{' '}
                    {(Object.keys(ARMOR_NAMES) as ArmorSlotKey[])
                      .filter((k) => armor[k] >= 0)
                      .map((k) => ARMOR_NAMES[k])
                      .join(', ') || 'Unarmored'}
                  </div>
                </div>
                <div className="bg-[#142236] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-400">Tools (Axe / Pick / Spade / Shears)</div>
                  <div className="text-xs font-bold text-sky-300 mt-1">
                    {hasAxe ? `${TIER_NAMES[axeTier]} Axe` : 'No Axe'} ·{' '}
                    {hasPickaxe ? (isGolemPickaxe ? 'Golem Pick' : `${TIER_NAMES[pickTier]} Pick`) : 'No Pick'}
                  </div>
                  <div className="text-xs font-bold text-lime-300 mt-0.5">
                    {hasSpade ? `${TIER_NAMES[spadeTier]} Spade` : 'No Spade'} ·{' '}
                    {hasShears ? 'Iron Shears' : 'No Shears'}
                  </div>
                </div>
                <div className="bg-[#142236] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-400">Monster Drops</div>
                  <div className="font-mono-tabular text-xs font-bold text-purple-300 mt-1">
                    {inventory.shadow_essence} Essence · {inventory.bone} Bone · {inventory.fur} Fur · {inventory.golem_eye} Golem Eye · {inventory.raider_steel} Steel
                  </div>
                </div>
              </div>

              <div className="bg-[#142236] border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-100">Hotbar & Survival Bag</h3>
                  <button
                    type="button"
                    onClick={onOpenForgeMenu}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Open Craft & Sell (B/E)
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
                  {hotbar.map((slot, idx) => (
                    <div
                      key={`${slot.id}_${idx}`}
                      className="bg-[#0d1829] border border-slate-800 rounded-lg p-2 flex flex-col justify-between min-h-[68px]"
                    >
                      <span className="font-mono-tabular text-[10px] text-slate-500">{idx + 1}</span>
                      <div className="text-[11px] font-semibold text-slate-200 truncate">
                        {slot.kind === 'empty' ? 'Empty' : slot.shortName}
                      </div>
                      <span className="font-mono-tabular text-[11px] font-bold text-amber-300 self-end">
                        {slot.kind === 'empty'
                          ? '-'
                          : slot.locked
                            ? 'Locked'
                            : slot.count ?? 'Equipped'}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">
                    Survival Materials, Ores & Consumables
                  </div>
                  {nonZeroMaterials.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Bag empty — punch trees with bare fists outside ±8 to gather Wood Logs!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {nonZeroMaterials.map((id) => (
                        <span
                          key={id}
                          className="px-2.5 py-1 rounded-md bg-[#0d1829] border border-slate-700 text-xs text-slate-200 font-mono-tabular"
                        >
                          {MATERIAL_META[id].name}: <strong className="text-emerald-300">{inventory[id]}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 text-xs pt-2 border-t border-slate-800">
                  {Object.entries(enchantments).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2.5 py-1 rounded-md bg-[#0d1829] border border-slate-700 text-purple-300 capitalize"
                    >
                      {k}: Lv.{v}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="bg-[#142236] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100">
                  Session Standings (Real Players)
                </h3>
                <span className="text-xs text-slate-400">Sorted by Banked Vault Cash</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3 rounded-lg border bg-emerald-500/15 border-emerald-400/60">
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-sm font-bold text-amber-300 w-6">
                    #1
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isSuperRank ? '[SUPER]' : `[${awakeningRank}]`} {username} (You)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Total Kills: {(bedwarsKills + skywarsKills).toLocaleString()} · Armor Block: {armorReductionPct}%
                    </div>
                  </div>
                </div>
                <span className="font-mono-tabular text-sm font-bold text-emerald-400">
                  {formatCash(bankedCash)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-[#0c1422]">
          <span className="text-xs text-slate-400">SKYVAULT · Created by PRANAV S</span>
          {tab === 'settings' && (
            <button
              type="button"
              onClick={onResetKeybinds}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Bloxd Defaults</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
