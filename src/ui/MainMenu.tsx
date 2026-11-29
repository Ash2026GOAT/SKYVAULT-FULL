import React, { useState } from 'react';
import {
  Play,
  Settings,
  ShieldCheck,
  Sword,
  Wind,
  Plus,
  Crown,
  Users,
  Gamepad2,
} from 'lucide-react';
import {
  CostumeId,
  CustomLobby,
  formatCash,
  VOID_KATANA_COST,
} from '../engine/CombatAndVault';
import {
  BEDWARS_QUEUE_META,
  BedwarsQueueSize,
  GameModeId,
  LobbyRiskRule,
  MODE_DEFINITIONS,
} from '../engine/GameModes';
import { formatKeyCode, KeybindMap } from '../engine/Keybinds';
import { FriendEntry, SocialPanel, SocialState } from './SocialModal';

export type HubTab = 'modes' | 'lobbies' | 'social' | 'super_rank';

interface MainMenuProps {
  username: string;
  customTitle: string;
  awakeningRank: string;
  isSuperRank: boolean;
  bankedCash: number;
  rebirthLevel: number;
  bedwarsKills: number;
  piratesKills: number;
  activeCostume: CostumeId;
  activeMode: GameModeId;
  activeRisk: LobbyRiskRule;
  customLobbies: CustomLobby[];
  social: SocialState;
  keybinds: KeybindMap;
  onPlayMode: (
    mode: GameModeId,
    risk: LobbyRiskRule,
    roomLabel?: string,
    queueSize?: BedwarsQueueSize
  ) => void;
  onCreateLobby: (lobby: CustomLobby) => void;
  onUpdateProfile: (username: string, customTitle: string, costume: CostumeId) => void;
  onOpenSettings: () => void;
  onAddFriend: (name: string) => void;
  onAcceptRequest: (name: string) => void;
  onDeclineRequest: (name: string) => void;
  onCreateParty: () => void;
  onJoinParty: (code: string) => void;
  onLeaveParty: () => void;
  onJoinFriend: (friend: FriendEntry) => void;
}

const MODE_CARDS: Array<{
  id: GameModeId;
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
  defaultRisk: LobbyRiskRule;
  icon: React.ReactNode;
}> = [
  {
    id: 'extraction_smp',
    title: MODE_DEFINITIONS.extraction_smp.name,
    subtitle: MODE_DEFINITIONS.extraction_smp.description,
    badge: '10,000x10,000 Mainland',
    accent: 'border-emerald-500/50 hover:border-emerald-400',
    defaultRisk: 'standard',
    icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
  },
  {
    id: 'bedwars',
    title: MODE_DEFINITIONS.bedwars.name,
    subtitle: MODE_DEFINITIONS.bedwars.description,
    badge: 'Solos–Squads · 3s Respawn',
    accent: 'border-sky-500/50 hover:border-sky-400',
    defaultRisk: 'standard',
    icon: <Sword className="w-6 h-6 text-sky-400" />,
  },
  {
    id: 'skywars',
    title: MODE_DEFINITIONS.skywars.name,
    subtitle: MODE_DEFINITIONS.skywars.description,
    badge: '8 Loot Islands · Permadeath',
    accent: 'border-amber-500/50 hover:border-amber-400',
    defaultRisk: 'high_risk',
    icon: <Wind className="w-6 h-6 text-amber-400" />,
  },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  username,
  customTitle,
  awakeningRank,
  isSuperRank,
  bankedCash,
  rebirthLevel,
  bedwarsKills,
  piratesKills,
  activeCostume,
  activeMode,
  activeRisk,
  customLobbies,
  social,
  keybinds,
  onPlayMode,
  onCreateLobby,
  onUpdateProfile,
  onOpenSettings,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onJoinFriend,
}) => {
  const [tab, setTab] = useState<HubTab>('modes');
  const [nameDraft, setNameDraft] = useState(username);
  const [bedwarsQueue, setBedwarsQueue] = useState<BedwarsQueueSize>('solos');

  const [roomName, setRoomName] = useState('Sky Grind Sanctuary');
  const [roomMode, setRoomMode] = useState<GameModeId>('extraction_smp');
  const [roomRisk, setRoomRisk] = useState<LobbyRiskRule>('peaceful');
  const [roomMaxPlayers, setRoomMaxPlayers] = useState(12);

  const handleNameBlur = () => {
    const clean = nameDraft.trim() || 'PranavS';
    setNameDraft(clean);
    onUpdateProfile(clean, customTitle, activeCostume);
  };

  const handleCreateAndJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const lobby: CustomLobby = {
      id: `lobby_${Date.now()}`,
      name: roomName.trim() || 'Custom Sky Room',
      host: nameDraft.trim() || username,
      mode: roomMode,
      risk: roomRisk,
      players: 1,
      maxPlayers: roomMaxPlayers,
    };
    onCreateLobby(lobby);
    onPlayMode(lobby.mode, lobby.risk, lobby.name, lobby.mode === 'bedwars' ? bedwarsQueue : undefined);
  };

  const superRequirements = [
    {
      label: 'Bedwars Kills',
      current: bedwarsKills,
      target: 10_000,
      display: `${bedwarsKills.toLocaleString()} / 10,000`,
      barClass: 'bg-sky-400',
    },
    {
      label: 'Skywars & Cave Kills',
      current: piratesKills,
      target: 2_000,
      display: `${piratesKills.toLocaleString()} / 2,000`,
      barClass: 'bg-amber-400',
    },
    {
      label: 'SMP Banked Cash',
      current: bankedCash,
      target: VOID_KATANA_COST,
      display: `${formatCash(bankedCash)} / $50.00B`,
      barClass: 'bg-emerald-400',
    },
    {
      label: 'Awakening Rebirth Tier',
      current: rebirthLevel,
      target: 5,
      display: `${awakeningRank} / Rebirth V`,
      barClass: 'bg-purple-400',
    },
  ];

  const costumes: Array<{ id: CostumeId; name: string; desc: string; swatch: string }> = [
    { id: 'sky_striker', name: 'Sky Striker', desc: 'Cobalt & Azure Armor', swatch: '#0ea5e9' },
    { id: 'emerald_warden', name: 'Emerald Warden', desc: 'Safe Vault Sentinel', swatch: '#10b981' },
    { id: 'void_sovereign', name: 'Void Sovereign', desc: 'Mythic Purple & Gold', swatch: '#9333ea' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#09111e]/82 p-4 md:p-6">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#0d1727]/95 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Bloxd-Style Hub Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0a1220]">
          <div className="flex items-center gap-4 min-w-0">
            <span className="font-display text-2xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
              SKY<span className="text-emerald-400">VAULT</span>
            </span>
            <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
              Created by PRANAV S
            </span>
          </div>

          <nav className="flex items-center gap-1 p-1 bg-[#132238] border border-slate-800 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'modes', label: 'Modes' },
                { id: 'lobbies', label: 'Custom Lobbies' },
                { id: 'social', label: 'Social & Party' },
                { id: 'super_rank', label: 'Free Super Rank' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-[#132238] border border-slate-700/70 rounded-lg px-3 py-1.5">
              <span className="text-[11px] font-semibold text-purple-300 whitespace-nowrap">
                {isSuperRank ? '[SUPER]' : `[${awakeningRank}]`}
              </span>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={handleNameBlur}
                maxLength={14}
                aria-label="Username"
                className="w-24 bg-transparent text-xs font-semibold text-white focus:outline-none border-b border-transparent focus:border-emerald-400"
              />
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-400" />
              <span>{formatKeyCode(keybinds.openSettings)}</span>
            </button>
          </div>
        </header>

        {/* Hub Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'modes' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#132238] border border-slate-700/70 rounded-xl p-5">
                <div>
                  <div className="text-xs text-emerald-400 font-semibold">
                    Active Vault: {formatCash(bankedCash)} · Title: {customTitle}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white mt-1">
                    Select Mode & Rebuild 3D World
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Each mode builds a distinct 3D map · Hold LMB to mine · C or Ctrl for edge-safe sneak · B or E for Forge & Market
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onPlayMode(
                      activeMode,
                      activeRisk,
                      undefined,
                      activeMode === 'bedwars' ? bedwarsQueue : undefined
                    )
                  }
                  className="flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Quick Play</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {MODE_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className={`text-left bg-[#132238] hover:bg-[#172943] border rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 ${card.accent}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        {card.icon}
                        <span className="text-[11px] font-semibold text-slate-400">
                          {card.id === 'bedwars'
                            ? `${BEDWARS_QUEUE_META[bedwarsQueue].label} · 3s`
                            : card.badge}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        {card.subtitle}
                      </p>

                      {card.id === 'bedwars' && (
                        <div className="mt-3 pt-3 border-t border-slate-800">
                          <div className="text-[11px] font-semibold text-sky-300 mb-1.5">
                            Queue Size
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(['solos', 'duos', 'trios', 'squads'] as BedwarsQueueSize[]).map((q) => {
                              const meta = BEDWARS_QUEUE_META[q];
                              return (
                                <button
                                  key={q}
                                  type="button"
                                  onClick={() => setBedwarsQueue(q)}
                                  className={`px-2 py-1.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    bedwarsQueue === q
                                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                                      : 'bg-[#0b1422] text-slate-300 border-slate-700 hover:border-slate-500'
                                  }`}
                                >
                                  {meta.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onPlayMode(
                          card.id,
                          card.defaultRisk,
                          undefined,
                          card.id === 'bedwars' ? bedwarsQueue : undefined
                        )
                      }
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/40 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Gamepad2 className="w-4 h-4" />
                      <span>
                        Launch {card.title}
                        {card.id === 'bedwars' ? ` (${BEDWARS_QUEUE_META[bedwarsQueue].id.toUpperCase()})` : ''}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'lobbies' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#132238] border border-slate-700/70 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    Custom Lobby Browser
                  </h2>
                  <span className="text-xs text-slate-400">
                    {customLobbies.length} active rooms
                  </span>
                </div>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {customLobbies.map((room) => (
                    <div
                      key={room.id}
                      className="flex items-center justify-between gap-3 bg-[#0d1829] border border-slate-800 rounded-lg px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {room.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          Host: {room.host} · {MODE_DEFINITIONS[room.mode].shortName} ·{' '}
                          <span
                            className={
                              room.risk === 'peaceful'
                                ? 'text-emerald-400'
                                : room.risk === 'high_risk'
                                  ? 'text-rose-400'
                                  : 'text-sky-400'
                            }
                          >
                            {room.risk === 'peaceful'
                              ? 'Peaceful Grind'
                              : room.risk === 'high_risk'
                                ? 'High-Risk PvP'
                                : 'Standard'}
                          </span>
                          {' · '}
                          <span className="font-mono-tabular">
                            {room.players}/{room.maxPlayers}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPlayMode(room.mode, room.risk, room.name)}
                        className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Join Room
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleCreateAndJoin}
                className="lg:col-span-5 bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Create Custom Lobby
                  </h2>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Room Name</label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    maxLength={28}
                    className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Mode</label>
                    <select
                      value={roomMode}
                      onChange={(e) => setRoomMode(e.target.value as GameModeId)}
                      className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="extraction_smp">Extraction SMP</option>
                      <option value="bedwars">Bedwars</option>
                      <option value="skywars">Skywars</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Max Players</label>
                    <input
                      type="number"
                      min={2}
                      max={32}
                      value={roomMaxPlayers}
                      onChange={(e) => setRoomMaxPlayers(Math.max(2, Math.min(32, Number(e.target.value))))}
                      className="w-full bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1.5">Rule Preset</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRoomRisk('peaceful')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        roomRisk === 'peaceful'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-[#0b1422] border-slate-700 text-slate-300'
                      }`}
                    >
                      Peaceful Grind
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomRisk('high_risk')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        roomRisk === 'high_risk'
                          ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                          : 'bg-[#0b1422] border-slate-700 text-slate-300'
                      }`}
                    >
                      High-Risk PvP (+60% Loot)
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  Create & Launch Lobby
                </button>
              </form>
            </div>
          )}

          {tab === 'social' && (
            <SocialPanel
              social={social}
              username={username}
              onAddFriend={onAddFriend}
              onAcceptRequest={onAcceptRequest}
              onDeclineRequest={onDeclineRequest}
              onCreateParty={onCreateParty}
              onJoinParty={onJoinParty}
              onLeaveParty={onLeaveParty}
              onJoinFriend={onJoinFriend}
            />
          )}

          {tab === 'super_rank' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-400" />
                    <h2 className="font-display text-lg font-bold text-white">
                      Skill-Unlocked [SUPER] Rank ($0 / Zero Pay-to-Win)
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">
                    {isSuperRank ? 'UNLOCKED' : 'In Progress'}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {superRequirements.map((req) => {
                    const pct = Math.min(100, (req.current / req.target) * 100);
                    return (
                      <div key={req.label} className="bg-[#0d1829] border border-slate-800 rounded-lg p-3">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-slate-200">{req.label}</span>
                          <span className="font-mono-tabular text-slate-300">{req.display}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${req.barClass}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#132238] border border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  <h3 className="font-display text-lg font-bold text-white">
                    Rank Costumes
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Equip your 3D armor style visible in 3rd-person view (P key).
                </p>
                <div className="space-y-2.5">
                  {costumes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateProfile(username, customTitle, c.id)}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        activeCostume === c.id
                          ? 'bg-emerald-500/15 border-emerald-400'
                          : 'bg-[#0d1829] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-6 h-6 rounded-md border border-white/20 shrink-0"
                          style={{ backgroundColor: c.swatch }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-white">{c.name}</div>
                          <div className="text-[11px] text-slate-400">{c.desc}</div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-emerald-400">
                        {activeCostume === c.id ? 'Equipped' : 'Select'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Hub Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 border-t border-slate-800 bg-[#0a1220] text-xs text-slate-400">
          <span>
            WASD / Arrows Move · Space Jump · Shift Sprint · C / Ctrl Safe Sneak · Z/X/R/F Skills · B/E Forge & SMP · T/Enter Chat
          </span>
          <span className="font-medium text-slate-300">Created by PRANAV S</span>
        </footer>
      </div>
    </div>
  );
};
