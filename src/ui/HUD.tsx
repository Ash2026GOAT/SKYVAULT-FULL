import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  Eye,
  Volume2,
  VolumeX,
  Lock,
  ShoppingBag,
  Users,
  Send,
  Sparkles,
  Trophy,
  Clock,
  RotateCcw,
  LogOut,
  Shield,
} from 'lucide-react';
import {
  AbilityState,
  ARROW_META,
  ArrowType,
  DeathState,
  formatCash,
  HotbarSlot,
  MiningProgressState,
  VOID_KATANA_COST,
  WeaponClass,
} from '../engine/CombatAndVault';
import {
  BEDWARS_MAPS,
  BEDWARS_QUEUE_META,
  BEDWARS_ROLES,
  BedState,
  BedwarsMapPreset,
  BedwarsQueueSize,
  BedwarsRole,
  BedwarsUpgradeState,
  GameModeId,
  LobbyRiskRule,
  MODE_DEFINITIONS,
} from '../engine/GameModes';
import { formatKeyCode, KeybindMap } from '../engine/Keybinds';

export interface ChatMessage {
  id: string;
  prefix: string;
  sender: string;
  text: string;
  isSystem?: boolean;
}

export type CameraViewMode = 'first' | 'third' | 'selfie';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  carriedCash: number;
  bankedCash: number;
  fps: number;
  activeSlotIndex: number;
  hotbar: HotbarSlot[];
  cameraMode: CameraViewMode;
  isCreator: boolean;
  inSafeVault: boolean;
  inSafeSpawn: boolean;
  zoneBanner: { text: string; safe: boolean } | null;
  katanaUnlocked: boolean;
  comboCount: number;
  notice: string;
  isPointerLocked: boolean;
  rebirthLevel: number;
  awakeningRank: string;
  isSuperRank: boolean;
  customTitle: string;
  activeMode: GameModeId;
  activeRisk: LobbyRiskRule;
  abilities: AbilityState[];
  coords: { x: number; y: number; z: number };
  onlineCount: number;
  eventCountdown: number;
  miningProgress: MiningProgressState;
  deathState: DeathState;
  respawnTimer: number;
  beds: BedState[];
  protectorCount: number;
  armorReductionPct: number;
  hasteTimer: number;
  doubleJumpTimer: number;
  defenseTimer: number;
  weaponClass: WeaponClass;
  selectedArrow: ArrowType;
  arrowCount: number;
  bedwarsQueueSize: BedwarsQueueSize;
  bedwarsPhase: 'waiting' | 'active';
  bedwarsWaitTimer: number;
  bedwarsRole: BedwarsRole;
  bedwarsMap: BedwarsMapPreset;
  bedwarsUnfortifyTimer: number;
  bedwarsUpgrades: BedwarsUpgradeState;
  bedwarsOres: { iron: number; gold: number; diamond: number; moonstone: number };
}

interface HUDProps {
  data: HudSnapshot;
  keybinds: KeybindMap;
  muted: boolean;
  chatMessages: ChatMessage[];
  chatOpen: boolean;
  onSetChatOpen: (open: boolean) => void;
  onSendChat: (text: string) => void;
  onSelectSlot: (idx: number) => void;
  onTriggerAbility: (index: number) => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: () => void;
  onOpenSmpMenu: () => void;
  onOpenSocial: () => void;
  onLeaveLobby: () => void;
  onToggleView: () => void;
  onToggleMute: () => void;
  onRequestLock: () => void;
  onInstantRevive: (paid: boolean) => void;
  onPlayAgain: () => void;
  onSelectBedwarsRole: (role: BedwarsRole) => void;
  onVoteBedwarsMap: (map: BedwarsMapPreset) => void;
  onStartBedwarsNow: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const HUD: React.FC<HUDProps> = ({
  data,
  keybinds,
  muted,
  chatMessages,
  chatOpen,
  onSetChatOpen,
  onSendChat,
  onSelectSlot,
  onTriggerAbility,
  onOpenSettings,
  onOpenLeaderboard,
  onOpenSmpMenu,
  onOpenSocial,
  onLeaveLobby,
  onToggleView,
  onToggleMute,
  onRequestLock,
  onInstantRevive,
  onPlayAgain,
  onSelectBedwarsRole,
  onVoteBedwarsMap,
  onStartBedwarsNow,
}) => {
  const [chatInput, setChatInput] = useState('');
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (chatOpen) {
      chatInputRef.current?.focus();
    }
  }, [chatOpen]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (trimmed) {
      onSendChat(trimmed);
    }
    setChatInput('');
    onSetChatOpen(false);
  };

  const hpPct = Math.max(0, Math.min(100, (data.hp / data.maxHp) * 100));
  const katanaPct = Math.min(100, (data.bankedCash / VOID_KATANA_COST) * 100);
  const abilityKeys = [
    formatKeyCode(keybinds.abilityDash),
    formatKeyCode(keybinds.abilitySlash),
    formatKeyCode(keybinds.abilitySlam),
    formatKeyCode(keybinds.abilityDomain),
  ];

  const modeLabel = MODE_DEFINITIONS[data.activeMode].shortName;
  const mineRadius = 18;
  const mineCircumference = 2 * Math.PI * mineRadius;
  const mineOffset = mineCircumference * (1 - data.miningProgress.progress);
  const activeSlot = data.hotbar[data.activeSlotIndex];
  const holdingBow =
    activeSlot?.kind === 'weapon' && (data.weaponClass === 'bow' || data.weaponClass === 'crossbow');

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top-Left: Bloxd Mode Pill + Stats + Chat (T/Enter) */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 w-72 sm:w-80 pointer-events-auto">
        <div className="bg-[#0c1422]/90 border border-slate-700/80 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-white truncate">
            <span className="font-display tracking-wider">
              SKY<span className="text-emerald-400">VAULT</span>
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-sky-300 truncate">{modeLabel}</span>
          </div>
          <span className="font-mono-tabular text-[11px] font-semibold text-emerald-400 whitespace-nowrap shrink-0">
            {data.onlineCount} Online
          </span>
        </div>

        <div className="bg-[#0c1422]/88 border border-slate-700/80 rounded-xl px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 min-w-0">
              {data.isCreator && (
                <span className="rounded-full bg-gradient-to-r from-amber-300 via-orange-500 to-rose-700 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white shadow-sm">
                  [CREATOR]
                </span>
              )}
              <span className="text-[11px] font-semibold text-purple-300 truncate">
                [{data.isSuperRank ? 'SUPER' : data.awakeningRank}] · {data.customTitle}
              </span>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-emerald-400 shrink-0">
              {data.fps} FPS
            </span>
          </div>

          {data.activeMode === 'bedwars' ? (
            <>
              <div className="mt-2 grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-400">Team & Queue</div>
                  <div className="text-xs font-bold text-sky-400">
                    BLUE · {BEDWARS_QUEUE_META[data.bedwarsQueueSize].label}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Specialist</div>
                  <div className="text-xs font-bold text-emerald-300 capitalize">
                    {data.bedwarsRole}
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-800 grid grid-cols-4 gap-1.5 text-center">
                <div className="bg-[#08101c] border border-slate-800 rounded-md py-1">
                  <div className="text-[10px] text-slate-400">Iron</div>
                  <div className="font-mono-tabular text-xs font-bold text-slate-100">
                    {data.bedwarsOres.iron}
                  </div>
                </div>
                <div className="bg-[#08101c] border border-slate-800 rounded-md py-1">
                  <div className="text-[10px] text-amber-300">Gold</div>
                  <div className="font-mono-tabular text-xs font-bold text-amber-300">
                    {data.bedwarsOres.gold}
                  </div>
                </div>
                <div className="bg-[#08101c] border border-slate-800 rounded-md py-1">
                  <div className="text-[10px] text-cyan-300">Dia</div>
                  <div className="font-mono-tabular text-xs font-bold text-cyan-300">
                    {data.bedwarsOres.diamond}
                  </div>
                </div>
                <div className="bg-[#08101c] border border-slate-800 rounded-md py-1">
                  <div className="text-[10px] text-sky-300">Moon</div>
                  <div className="font-mono-tabular text-xs font-bold text-sky-300">
                    {data.bedwarsOres.moonstone}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mt-2 grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-400">Banked Cash</div>
                  <div className="font-mono-tabular text-sm font-bold text-emerald-400">
                    {formatCash(data.bankedCash)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Carried (Risk)</div>
                  <div className="font-mono-tabular text-sm font-bold text-amber-300">
                    {formatCash(data.carriedCash)}
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-purple-300 font-medium">50B Void Katana</span>
                  <span className="font-mono-tabular text-slate-300">
                    {data.katanaUnlocked ? 'UNLOCKED' : `${katanaPct.toFixed(2)}%`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-400 transition-all duration-200"
                    style={{ width: `${katanaPct}%` }}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {data.inSafeVault && (
          <div className="bg-emerald-950/90 border border-emerald-500/60 rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-300">
            Safe Vault Zone · +25% Sell Bonus Active
          </div>
        )}

        {/* Top-Left Chat Feed & T/Enter Input */}
        <div
          className="bg-[#0c1422]/82 border border-slate-700/70 rounded-xl p-2.5 text-xs"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
            {chatMessages.slice(-5).map((m) => (
              <div key={m.id} className="leading-snug break-words">
                {m.isSystem ? (
                  <span className="text-emerald-300 font-medium">{m.text}</span>
                ) : (
                  <>
                    <span className="text-purple-300 font-semibold">{m.prefix} </span>
                    {data.isCreator && m.sender.toUpperCase().replace(/\s+/g, '') === 'PRANAVS' && (
                      <span className="mr-1 rounded-full bg-gradient-to-r from-amber-300 via-orange-500 to-rose-700 px-1 py-0.5 text-[9px] font-extrabold text-white">
                        [CREATOR]
                      </span>
                    )}
                    <span className="text-sky-300 font-semibold">{m.sender}: </span>
                    <span className="text-slate-200">{m.text}</span>
                  </>
                )}
              </div>
            ))}
          </div>
          {chatOpen ? (
            <form onSubmit={handleChatSubmit} className="mt-2 flex items-center gap-1.5">
              <input
                ref={chatInputRef}
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    onSetChatOpen(false);
                  }
                }}
                placeholder="Chat or /rtp, /rebirth, /spawn, /home..."
                className="flex-1 bg-[#070d17] border border-emerald-500/60 rounded-md px-2.5 py-1 text-xs text-white focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send chat"
                className="p-1.5 rounded-md bg-emerald-500 text-slate-950 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => onSetChatOpen(true)}
              className="mt-1.5 w-full text-left text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Press {formatKeyCode(keybinds.openChat)} / Enter to chat or run /rtp
            </button>
          )}
        </div>
      </div>

      {/* Top-Center: Bedwars Beds Status, ±20 Zone Banner, & Notices */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {!data.isPointerLocked && !chatOpen && data.deathState === 'alive' && (
          <button
            type="button"
            onClick={onRequestLock}
            className="pointer-events-auto bg-[#0c1422]/90 hover:bg-[#16243a] border border-slate-600 rounded-lg px-4 py-1.5 text-xs text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Click viewport to lock aim · Hold LMB to mine · {formatKeyCode(keybinds.openSettings)} Settings
          </button>
        )}

        {data.activeMode === 'bedwars' && data.bedwarsPhase === 'waiting' && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="pointer-events-auto w-[92vw] max-w-xl bg-[#0c1422]/90 border border-sky-500/50 rounded-2xl p-4 shadow-2xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider">
                  Sky Waiting Room · {BEDWARS_QUEUE_META[data.bedwarsQueueSize].label}
                </div>
                <div className="font-display text-lg font-bold text-white">
                  Match starts in{' '}
                  <span className="font-mono-tabular text-amber-300">
                    {Math.max(1, Math.ceil(data.bedwarsWaitTimer))}s
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartBedwarsNow}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs tracking-wide cursor-pointer whitespace-nowrap"
              >
                Start Now
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {BEDWARS_ROLES.map((role) => {
                const selected = data.bedwarsRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => onSelectBedwarsRole(role.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-sky-500/20 border-sky-400'
                        : 'bg-[#121e33]/85 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div
                      className="text-xs font-bold"
                      style={{ color: role.accentHex }}
                    >
                      {role.name}
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">
                      {role.perk}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400">Map Vote:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {BEDWARS_MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onVoteBedwarsMap(m.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                      data.bedwarsMap === m.id
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-[#121e33] text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {data.zoneBanner && (
          <div
            className={`px-5 py-2 rounded-lg border font-display text-xs font-bold tracking-wide whitespace-nowrap ${
              data.zoneBanner.safe
                ? 'bg-emerald-950/92 border-emerald-400/70 text-emerald-300'
                : 'bg-rose-950/92 border-rose-400/70 text-rose-200'
            }`}
          >
            {data.zoneBanner.text}
          </div>
        )}

        {data.notice && (
          <div className="bg-[#0c1422]/92 border border-emerald-500/50 rounded-lg px-4 py-1.5 text-xs font-semibold text-emerald-300 whitespace-nowrap">
            {data.notice}
          </div>
        )}
      </div>

      {/* Top-Right: Leave Lobby + Quick Buttons + Live X, Y, Z Coordinates + Event Timer */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2 pointer-events-auto max-w-[58vw]">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onOpenSmpMenu}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-emerald-500/50 text-xs font-semibold text-emerald-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{data.activeMode === 'bedwars' ? 'Bedwars Shop (B/E)' : 'Craft & SMP (B/E)'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSocial}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-slate-700/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>Social</span>
          </button>

          <button
            type="button"
            onClick={onToggleView}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-slate-700/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            <span>
              {data.cameraMode === 'first'
                ? '1st'
                : data.cameraMode === 'third'
                  ? '3rd Back'
                  : '2nd Front'} ({formatKeyCode(keybinds.toggleView)})
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Leaderboard"
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-slate-700/80 text-xs font-medium text-amber-300 transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle Sound"
            className="p-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-slate-700/80 text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1422]/88 hover:bg-[#162338] border border-slate-700/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-emerald-400" />
            <span>{formatKeyCode(keybinds.openSettings)}</span>
          </button>

          <button
            type="button"
            onClick={onLeaveLobby}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Lobby</span>
          </button>
        </div>

        {/* Live X, Y, Z & Next Event / Free Lottery Ticket */}
        <div className="flex items-center gap-2">
          <div className="bg-[#0c1422]/88 border border-slate-700/80 rounded-lg px-3 py-1.5 font-mono-tabular text-xs text-slate-200">
            XYZ: <span className="text-emerald-400">{data.coords.x}</span>,{' '}
            <span className="text-sky-400">{data.coords.y}</span>,{' '}
            <span className="text-purple-300">{data.coords.z}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#0c1422]/88 border border-amber-500/40 rounded-lg px-3 py-1.5 text-xs">
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-slate-300">Supply Drop:</span>
            <span className="font-mono-tabular font-bold text-amber-300">
              {formatTimer(data.eventCountdown)}
            </span>
          </div>
        </div>
        {/* Right-Side Bedwars Team Bed Tracker */}
        {data.activeMode === 'bedwars' && data.beds.length > 0 && (
          <div className="w-44 bg-[#0c1422]/88 border border-slate-700/80 rounded-xl p-2.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-[11px] border-b border-slate-800 pb-1">
              <span className="font-semibold text-slate-300">Unfortify Beds</span>
              <span className="font-mono-tabular font-bold text-amber-300">
                {formatTimer(data.bedwarsUnfortifyTimer)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {data.beds.map((b) => (
                <div key={b.team} className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: b.colorHex }}
                    />
                    <span
                      className={`truncate text-[11px] ${
                        b.team === 'Blue' ? 'font-bold text-sky-300' : 'text-slate-200'
                      }`}
                    >
                      {b.team}
                    </span>
                  </div>
                  <span
                    className={`font-bold text-[11px] ${
                      b.alive ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {b.alive ? '✓' : '✗'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right-Side 4-Ability Cooldown Tracker */}
      <div className="absolute right-3 bottom-14 flex flex-col gap-2 pointer-events-auto">
        {data.abilities.map((ab, idx) => {
          const isReady = ab.cooldown <= 0;
          const isActive = ab.activeTimer > 0;
          return (
            <button
              key={ab.id}
              type="button"
              onClick={() => onTriggerAbility(idx)}
              className={`w-40 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-emerald-950/90 border-emerald-400'
                  : isReady
                    ? 'bg-[#0c1422]/90 hover:bg-[#15243b] border-slate-700/80'
                    : 'bg-[#0c1422]/75 border-slate-800 opacity-80'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tabular text-[11px] font-bold text-amber-300">
                    [{abilityKeys[idx]}]
                  </span>
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {ab.name}
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] mt-0.5">
                  {isActive ? (
                    <span className="text-emerald-300 font-semibold">
                      ACTIVE {ab.activeTimer.toFixed(1)}s
                    </span>
                  ) : isReady ? (
                    <span className="text-emerald-400 font-semibold">READY</span>
                  ) : (
                    <span className="text-slate-400">{ab.cooldown.toFixed(1)}s</span>
                  )}
                </div>
              </div>
              <Sparkles
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive || isReady ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Center Crosshair + Circular Hold-to-Mine Progress Ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex items-center justify-center">
          {data.miningProgress.active && (
            <svg className="absolute w-11 h-11 -rotate-90" viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r={mineRadius}
                fill="none"
                stroke="rgba(15, 23, 42, 0.7)"
                strokeWidth="3.5"
              />
              <circle
                cx="22"
                cy="22"
                r={mineRadius}
                fill="none"
                stroke="#34d399"
                strokeWidth="3.5"
                strokeDasharray={mineCircumference}
                strokeDashoffset={mineOffset}
                strokeLinecap="round"
              />
            </svg>
          )}
          <div className="w-4 h-0.5 bg-white/90 shadow-sm" />
          <div className="absolute w-0.5 h-4 bg-white/90 shadow-sm" />
        </div>
      </div>

      {data.miningProgress.active && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-7 bg-[#0c1422]/90 border border-slate-700 rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-emerald-300 whitespace-nowrap">
          Mining {data.miningProgress.blockName} · {data.miningProgress.remainingSeconds.toFixed(1)}s
        </div>
      )}

      {data.comboCount > 1 && !data.miningProgress.active && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-6 font-display text-sm font-bold text-amber-300 tracking-wider">
          COMBO x{data.comboCount}
        </div>
      )}

      {/* Death / Respawn / Skywars Spectator Overlays */}
      {data.deathState === 'smp_timer' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 pointer-events-auto p-4">
          <div className="w-full max-w-md bg-[#0f1929] border border-rose-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-rose-400">YOU DIED IN SMP</h2>
            <p className="text-xs text-slate-300">
              Respawn countdown active (5s respawn countdown).
            </p>
            <div className="font-mono-tabular text-4xl font-bold text-white">
              {formatTimer(data.respawnTimer)}
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={data.bankedCash < 1500}
                onClick={() => onInstantRevive(true)}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                Instant Revive ($1.5K Banked)
              </button>
              <button
                type="button"
                onClick={() => onInstantRevive(false)}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Use Free Revive Token (Instant Respawn)
              </button>
            </div>
          </div>
        </div>
      )}

      {data.deathState === 'bedwars_respawn' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 pointer-events-auto p-4">
          <div className="bg-[#0f1929] border border-sky-500/50 rounded-2xl px-8 py-6 text-center space-y-2">
            <h2 className="font-display text-xl font-bold text-sky-300">Respawning at Blue Base</h2>
            <div className="font-mono-tabular text-3xl font-bold text-white">
              {Math.max(1, Math.ceil(data.respawnTimer))}s
            </div>
          </div>
        </div>
      )}

      {data.deathState === 'skywars_spectator' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-4 bg-[#0f1929]/95 border border-amber-400/60 rounded-xl px-5 py-3 pointer-events-auto shadow-xl">
          <div>
            <div className="font-display text-sm font-bold text-amber-300">
              SPECTATOR MODE (Permadeath)
            </div>
            <div className="text-[11px] text-slate-300">
              Fly freely with WASD + Space / Shift
            </div>
          </div>
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      )}

      {/* Bottom-Center: Potion/Armor Strip + HP Bar + 9-Slot Hotbar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto">
        {(data.armorReductionPct > 0 ||
          data.hasteTimer > 0 ||
          data.doubleJumpTimer > 0 ||
          data.defenseTimer > 0 ||
          holdingBow) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
            {data.armorReductionPct > 0 && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#0c1422]/90 border border-sky-500/50 text-sky-300 font-semibold">
                <Shield className="w-3 h-3" />
                {data.armorReductionPct}% Armor
              </span>
            )}
            {data.hasteTimer > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-950/90 border border-amber-400/60 text-amber-300 font-mono-tabular font-semibold">
                Haste {data.hasteTimer.toFixed(0)}s
              </span>
            )}
            {data.doubleJumpTimer > 0 && (
              <span className="px-2 py-0.5 rounded bg-sky-950/90 border border-sky-400/60 text-sky-300 font-mono-tabular font-semibold">
                2x Jump {data.doubleJumpTimer.toFixed(0)}s
              </span>
            )}
            {data.defenseTimer > 0 && (
              <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-400/60 text-slate-200 font-mono-tabular font-semibold">
                Defense {data.defenseTimer.toFixed(0)}s
              </span>
            )}
            {holdingBow && (
              <span className="px-2 py-0.5 rounded bg-[#0c1422]/90 border border-emerald-400/60 text-emerald-300 font-semibold">
                {ARROW_META[data.selectedArrow].name} ({data.arrowCount})
              </span>
            )}
          </div>
        )}

        <div className="w-80 sm:w-96 bg-[#0c1422]/90 border border-slate-700/80 rounded-lg px-3 py-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium mb-1">
            <span className="text-slate-300">
              Health · <span className="text-slate-400">Tab: Inventory & Leave</span>
            </span>
            <span className="font-mono-tabular text-slate-100">
              {Math.ceil(data.hp)} / {data.maxHp}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#0c1422]/92 border border-slate-700/80 rounded-xl p-1.5">
          {data.hotbar.map((slot, idx) => {
            const active = idx === data.activeSlotIndex;
            const locked = Boolean(slot.locked);
            const isEmpty = slot.kind === 'empty';
            return (
              <button
                key={`${slot.id}_${idx}`}
                type="button"
                onClick={() => onSelectSlot(idx)}
                title={
                  isEmpty
                    ? `Slot ${idx + 1} (Bare Fist)`
                    : locked
                      ? `${slot.name} (Unlock at 50B Banked)`
                      : slot.name
                }
                className={`relative w-13 h-15 sm:w-14 sm:h-16 rounded-lg flex flex-col justify-between p-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-2 border-emerald-400'
                    : 'bg-[#132033] hover:bg-[#1a2b44] border border-slate-700/70'
                } ${locked || isEmpty ? 'opacity-75' : ''}`}
              >
                <div className="w-full flex items-center justify-between leading-none">
                  <span className="font-mono-tabular text-[10px] text-slate-400">
                    {idx + 1}
                  </span>
                  {locked && <Lock className="w-2.5 h-2.5 text-purple-300" />}
                </div>

                <div className="flex items-center justify-center my-auto">
                  {isEmpty ? null : slot.kind === 'weapon' || slot.kind === 'katana' ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                      <path
                        d="M19 3L10 12M10 12L7 15M10 12L12 14M6 14L10 18M4 20L7 17"
                        stroke={slot.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : slot.kind === 'axe' ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                      <path
                        d="M5 19L15 9M12 6C15 4 19 6 19 10C17 12 14 11 12 9"
                        stroke={slot.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : slot.kind === 'pickaxe' ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                      <path
                        d="M5 19L15 9M10 5C14 5 18 8 19 14"
                        stroke={slot.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : slot.kind === 'spade' ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                      <path
                        d="M5 19L14 10M14 10L18 4L20 6L14 10Z"
                        stroke={slot.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : slot.kind === 'shears' ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                      <path
                        d="M6 6L18 18M18 6L6 18"
                        stroke={slot.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : slot.kind === 'consumable' ? (
                    <div
                      className="w-4 h-5 rounded-full border border-white/40"
                      style={{ backgroundColor: slot.color }}
                    />
                  ) : slot.kind === 'workbench' ? (
                    <div
                      className="w-5 h-5 rounded-xs border border-amber-950 grid grid-cols-2 gap-px p-0.5"
                      style={{ backgroundColor: slot.color }}
                    >
                      <span className="bg-amber-950/60" />
                      <span className="bg-amber-950/60" />
                      <span className="bg-amber-950/60" />
                      <span className="bg-amber-950/60" />
                    </div>
                  ) : (
                    <div
                      className="w-5 h-5 rounded-xs border border-black/40"
                      style={{ backgroundColor: slot.color }}
                    />
                  )}
                </div>

                <div className="w-full flex items-end justify-between gap-0.5 leading-none">
                  <span className="text-[9px] text-slate-300 truncate">
                    {isEmpty ? '' : slot.shortName}
                  </span>
                  {!isEmpty && !locked && slot.count !== null && (
                    <span className="font-mono-tabular text-[10px] font-bold text-amber-300 shrink-0">
                      {slot.count}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right Watermark */}
      <div className="absolute bottom-3 right-3 text-xs font-medium tracking-wide text-slate-300/90 bg-[#0c1422]/82 border border-slate-800 rounded-md px-2.5 py-1">
        Created by PRANAV S
      </div>
    </div>
  );
};
