import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CombatAndVaultController,
  CostumeId,
  createEmptyInventory,
  createInitialHotbar,
  CustomLobby,
  HotbarSlot,
} from './engine/CombatAndVault';
import {
  BedwarsQueueSize,
  GameModeId,
  LobbyRiskRule,
  MODE_DEFINITIONS,
} from './engine/GameModes';
import {
  GameAction,
  InputState,
  KeybindMap,
  loadKeybinds,
  resetKeybinds,
  saveKeybinds,
} from './engine/Keybinds';
import {
  createPlayerState,
  PlayerPhysicsState,
  respawnPlayerForMode,
  stepPlayerPhysics,
} from './engine/Physics';
import { VoxelWorld } from './engine/VoxelWorld';
import { CameraViewMode, ChatMessage, HUD, HudSnapshot } from './ui/HUD';
import { MainMenu } from './ui/MainMenu';
import { SettingsModal, TabModalSection } from './ui/SettingsModal';
import { SmpMenuModal, SmpModalTab } from './ui/SmpMenuModal';
import {
  createInitialSocialState,
  FriendEntry,
  SocialModal,
  SocialState,
} from './ui/SocialModal';

const _camDir = new THREE.Vector3();
const _camOrigin = new THREE.Vector3();
const _cameraTargetPos = new THREE.Vector3();
const _cameraLookAt = new THREE.Vector3();
const _cameraTargetQuat = new THREE.Quaternion();
const _cameraLookAtMatrix = new THREE.Matrix4();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

function nextCameraMode(mode: CameraViewMode): CameraViewMode {
  if (mode === 'first') return 'third';
  if (mode === 'third') return 'selfie';
  return 'first';
}

const INITIAL_LOBBIES: CustomLobby[] = [
  {
    id: 'l1',
    name: 'Peaceful Grind Room',
    host: 'PranavS',
    mode: 'extraction_smp',
    risk: 'peaceful',
    players: 8,
    maxPlayers: 16,
  },
  {
    id: 'l2',
    name: 'Bedwars 4-Island Clash',
    host: 'SkyOps',
    mode: 'bedwars',
    risk: 'standard',
    players: 12,
    maxPlayers: 16,
  },
  {
    id: 'l3',
    name: 'Skywars Loot Rush',
    host: 'VoidArena',
    mode: 'skywars',
    risk: 'high_risk',
    players: 8,
    maxPlayers: 8,
  },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [inMenu, setInMenu] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<TabModalSection>('settings');
  const [smpMenuOpen, setSmpMenuOpen] = useState(false);
  const [smpTab, setSmpTab] = useState<SmpModalTab>('craft');
  const [socialOpen, setSocialOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const [keybinds, setKeybinds] = useState<KeybindMap>(() => loadKeybinds());
  const [sensitivity, setSensitivity] = useState(1.0);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [customLobbies, setCustomLobbies] = useState<CustomLobby[]>(INITIAL_LOBBIES);
  const [social, setSocial] = useState<SocialState>(() => createInitialSocialState('PranavS'));
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'sys_1',
      prefix: '',
      sender: 'SKYVAULT',
      text: 'Welcome to SKYVAULT! Extraction SMP (±5000 mainland), Bedwars, & Skywars ready. Press B/E for Forge & Market.',
      isSystem: true,
    },
  ]);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    hp: 100,
    maxHp: 100,
    carriedCash: 0,
    bankedCash: 0,
    fps: 60,
    activeSlotIndex: 0,
    hotbar: createInitialHotbar(false),
    cameraMode: 'first',
    isCreator: false,
    inSafeVault: true,
    inSafeSpawn: true,
    zoneBanner: null,
    katanaUnlocked: false,
    comboCount: 0,
    notice: '',
    isPointerLocked: false,
    rebirthLevel: 0,
    awakeningRank: 'Initiate',
    isSuperRank: false,
    customTitle: 'King of the Vault',
    activeMode: 'extraction_smp',
    activeRisk: 'standard',
    abilities: [
      { id: 'dash', name: 'Shadow Dash', cooldown: 0, maxCooldown: 4, activeTimer: 0 },
      { id: 'slash', name: 'Void Slash', cooldown: 0, maxCooldown: 6, activeTimer: 0 },
      { id: 'slam', name: 'Meteor Slam', cooldown: 0, maxCooldown: 9, activeTimer: 0 },
      { id: 'domain', name: 'Sky Domain', cooldown: 0, maxCooldown: 15, activeTimer: 0 },
    ],
    coords: { x: 0, y: 1, z: 5 },
    onlineCount: 1,
    eventCountdown: 75,
    miningProgress: { active: false, progress: 0, blockName: '', remainingSeconds: 0 },
    deathState: 'alive',
    respawnTimer: 0,
    beds: [],
    protectorCount: 0,
    armorReductionPct: 0,
    hasteTimer: 0,
    doubleJumpTimer: 0,
    defenseTimer: 0,
    weaponClass: 'sword',
    selectedArrow: 'standard',
    arrowCount: 0,
    bedwarsQueueSize: 'solos',
    bedwarsPhase: 'waiting',
    bedwarsWaitTimer: 10,
    bedwarsRole: 'rusher',
    bedwarsMap: 'sky_sanctum',
    bedwarsUnfortifyTimer: 180,
    bedwarsUpgrades: { sharpness: 0, protection: 0, forge: 0, haste: 0 },
    bedwarsOres: { iron: 0, gold: 0, diamond: 0, moonstone: 0 },
  }));

  const gameRefs = useRef<{
    inMenu: boolean;
    modalOpen: boolean;
    activeModal: 'none' | 'settings' | 'smp' | 'social';
    chatOpen: boolean;
    sensitivity: number;
    cameraMode: CameraViewMode;
    activeSlotIndex: number;
    hotbar: HotbarSlot[];
    input: InputState;
    combat: CombatAndVaultController | null;
    world: VoxelWorld | null;
    player: PlayerPhysicsState | null;
    camera: THREE.PerspectiveCamera | null;
    renderer: THREE.WebGLRenderer | null;
    onlineCount: number;
    wasInSafeSpawn: boolean;
    zoneBanner: { text: string; safe: boolean } | null;
    zoneBannerTimer: number;
  }>({
    inMenu: true,
    modalOpen: false,
    activeModal: 'none',
    chatOpen: false,
    sensitivity: 1.0,
    cameraMode: 'first',
    activeSlotIndex: 0,
    hotbar: createInitialHotbar(false),
    input: new InputState(keybinds),
    combat: null,
    world: null,
    player: null,
    camera: null,
    renderer: null,
    onlineCount: 1,
    wasInSafeSpawn: true,
    zoneBanner: null,
    zoneBannerTimer: 0,
  });

  const anyModalOpen = settingsOpen || smpMenuOpen || socialOpen;

  useEffect(() => {
    gameRefs.current.inMenu = inMenu;
  }, [inMenu]);

  useEffect(() => {
    gameRefs.current.modalOpen = anyModalOpen;
    gameRefs.current.activeModal = settingsOpen
      ? 'settings'
      : smpMenuOpen
        ? 'smp'
        : socialOpen
          ? 'social'
          : 'none';
    if (anyModalOpen) {
      gameRefs.current.input.clearAll();
      gameRefs.current.combat?.stopMining();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }, [anyModalOpen, settingsOpen, smpMenuOpen, socialOpen]);

  useEffect(() => {
    gameRefs.current.chatOpen = chatOpen;
    gameRefs.current.input.isTypingChat = chatOpen;
    if (chatOpen) {
      gameRefs.current.input.clearAll();
      gameRefs.current.combat?.stopMining();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }, [chatOpen]);

  useEffect(() => {
    gameRefs.current.sensitivity = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    gameRefs.current.input.setKeybinds(keybinds);
  }, [keybinds]);

  useEffect(() => {
    if (gameRefs.current.combat) {
      gameRefs.current.combat.sound.muted = muted;
    }
  }, [muted]);

  const appendSystemChat = useCallback((text: string) => {
    setChatMessages((prev) => [
      ...prev.slice(-24),
      { id: `sys_${Date.now()}_${Math.random()}`, prefix: '', sender: 'SKYVAULT', text, isSystem: true },
    ]);
  }, []);

  const requestPointerLock = useCallback(() => {
    const canvas = gameRefs.current.renderer?.domElement;
    if (canvas && document.pointerLockElement !== canvas) {
      try {
        canvas.requestPointerLock?.();
      } catch {
        // Ignore in headless/non-interactive contexts
      }
    }
  }, []);

  const syncHudImmediate = useCallback(() => {
    const combat = gameRefs.current.combat;
    const player = gameRefs.current.player;
    const world = gameRefs.current.world;
    if (!combat || !world) return;
    setHud((prev) => ({
      ...prev,
      hp: combat.hp,
      maxHp: combat.maxHp,
      carriedCash: combat.carriedCash,
      bankedCash: combat.bankedCash,
      activeSlotIndex: gameRefs.current.activeSlotIndex,
      hotbar: gameRefs.current.hotbar.map((s) => ({ ...s })),
      cameraMode: gameRefs.current.cameraMode,
      isCreator: combat.isCreator,
      katanaUnlocked: combat.katanaUnlocked,
      comboCount: combat.comboCount,
      notice: combat.lastActionNotice,
      rebirthLevel: combat.rebirthLevel,
      awakeningRank: combat.awakeningRankLabel,
      isSuperRank: combat.isSuperRank,
      customTitle: combat.customTitle,
      activeMode: combat.activeMode,
      activeRisk: combat.activeRisk,
      abilities: combat.abilities.map((a) => ({ ...a })),
      inSafeVault: player ? world.isInSafeVault(player.position) : prev.inSafeVault,
      inSafeSpawn: player ? world.isInSafeSpawnZone(player.position) : prev.inSafeSpawn,
      zoneBanner: gameRefs.current.zoneBanner,
      coords: player
        ? {
            x: Math.round(player.position.x),
            y: Math.round(player.position.y),
            z: Math.round(player.position.z),
          }
        : prev.coords,
      onlineCount: gameRefs.current.onlineCount,
      eventCountdown: combat.eventCountdown,
      miningProgress: combat.miningProgressSnapshot,
      deathState: combat.deathState,
      respawnTimer: combat.respawnTimer,
      beds: world.beds.map((b) => ({ ...b })),
      protectorCount: world.protectorClaims.length,
      armorReductionPct: combat.armorReductionPct,
      hasteTimer: combat.hasteTimer,
      doubleJumpTimer: combat.doubleJumpPotionTimer,
      defenseTimer: combat.defenseTimer,
      weaponClass: combat.weaponClass,
      selectedArrow: combat.selectedArrow,
      arrowCount: combat.inventory.arrow || 0,
      bedwarsQueueSize: combat.bedwarsQueueSize,
      bedwarsPhase: combat.bedwarsPhase,
      bedwarsWaitTimer: combat.bedwarsWaitTimer,
      bedwarsRole: combat.bedwarsRole,
      bedwarsMap: combat.bedwarsMap,
      bedwarsUnfortifyTimer: combat.bedwarsUnfortifyTimer,
      bedwarsUpgrades: { ...combat.bedwarsUpgrades },
      bedwarsOres: {
        iron: combat.inventory.iron_ore || 0,
        gold: combat.inventory.gold_ore || 0,
        diamond: combat.inventory.diamond_ore || 0,
        moonstone: combat.inventory.moonstone_ore || 0,
      },
    }));
  }, []);

  const handleLeaveLobby = useCallback(() => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    gameRefs.current.input.clearAll();
    gameRefs.current.combat?.leaveLobbyCleanup();
    setSettingsOpen(false);
    setSmpMenuOpen(false);
    setSocialOpen(false);
    setChatOpen(false);
    setInMenu(true);
    syncHudImmediate();
  }, [syncHudImmediate]);

  const handlePlayMode = useCallback(
    (mode: GameModeId, risk: LobbyRiskRule, roomLabel?: string, queueSize?: BedwarsQueueSize) => {
      const combat = gameRefs.current.combat;
      const player = gameRefs.current.player;
      if (combat) {
        combat.configureMode(mode, risk, { queueSize });
        gameRefs.current.hotbar = createInitialHotbar(
          combat.katanaUnlocked,
          mode,
          combat.weaponClass,
          combat.weaponTier,
          combat.axeTier,
          combat.pickTier,
          { weapon: combat.hasWeapon, axe: combat.hasAxe, pickaxe: combat.hasPickaxe }
        );
        const modeTitle = MODE_DEFINITIONS[mode].shortName;
        combat.setNotice(roomLabel ? `Joined ${roomLabel}` : `Loaded ${modeTitle}`, 2.6);
        appendSystemChat(
          `${combat.username} joined ${roomLabel || modeTitle} (${risk.replace('_', ' ')}).`
        );
      }
      if (player) {
        respawnPlayerForMode(player, mode, mode === 'bedwars');
        gameRefs.current.wasInSafeSpawn = mode === 'extraction_smp';
        gameRefs.current.zoneBanner = null;
        gameRefs.current.zoneBannerTimer = 0;
      }
      setInMenu(false);
      setSettingsOpen(false);
      setSmpMenuOpen(false);
      setSocialOpen(false);
      syncHudImmediate();
      if (mode !== 'bedwars') {
        requestPointerLock();
      }
    },
    [appendSystemChat, requestPointerLock, syncHudImmediate]
  );

  const handleCreateLobby = useCallback((lobby: CustomLobby) => {
    setCustomLobbies((prev) => [lobby, ...prev]);
  }, []);

  const handleUpdateProfile = useCallback(
    (username: string, customTitle: string, costume: CostumeId) => {
      const combat = gameRefs.current.combat;
      if (combat) {
        combat.setProfile(username, customTitle, costume);
        syncHudImmediate();
      }
    },
    [syncHudImmediate]
  );

  const handleUpdateKeybind = useCallback((action: GameAction, code: string) => {
    setKeybinds((prev) => {
      const next = { ...prev, [action]: code };
      saveKeybinds(next);
      return next;
    });
  }, []);

  const handleResetKeybinds = useCallback(() => {
    setKeybinds(resetKeybinds());
  }, []);

  const handleToggleView = useCallback(() => {
    gameRefs.current.cameraMode = nextCameraMode(gameRefs.current.cameraMode);
    setHud((prev) => ({
      ...prev,
      cameraMode: gameRefs.current.cameraMode,
    }));
  }, []);

  const handleSelectSlot = useCallback((idx: number) => {
    if (idx < 0 || idx > 8) return;
    gameRefs.current.activeSlotIndex = idx;
    gameRefs.current.combat?.stopMining();
    setHud((prev) => ({ ...prev, activeSlotIndex: idx }));
  }, []);

  const handleTriggerAbility = useCallback(
    (index: number) => {
      const combat = gameRefs.current.combat;
      const player = gameRefs.current.player;
      const camera = gameRefs.current.camera;
      if (combat && player && camera) {
        combat.triggerAbility(index, player, camera, gameRefs.current.hotbar);
        syncHudImmediate();
      }
    },
    [syncHudImmediate]
  );

  const handleRemappingChange = useCallback((active: boolean) => {
    gameRefs.current.input.isRemapping = active;
  }, []);

  const handleSendTpa = useCallback(
    (targetName: string) => {
      const clean = targetName.trim();
      if (!clean) return;
      appendSystemChat(`Sent /tpa request to ${clean}...`);
      const player = gameRefs.current.player;
      const combat = gameRefs.current.combat;
      const world = gameRefs.current.world;
      setTimeout(() => {
        if (player && combat && world) {
          world.maybeStreamSmp(1.5, -23.5);
          player.position.set(1.5, world.getSmpSurfaceHeightAt(1, -23) + 2.0, -23.5);
          player.velocity.set(0, 0, 0);
          combat.sound.playAbility(580);
          combat.setNotice(`${clean} accepted /tpa! Teleported`, 2.4);
          appendSystemChat(`${clean} accepted your teleport request!`);
        }
      }, 650);
    },
    [appendSystemChat]
  );

  const handleSendChat = useCallback(
    (text: string) => {
      const combat = gameRefs.current.combat;
      const player = gameRefs.current.player;
      if (!combat || !player) return;

      if (text.startsWith('/')) {
        const parts = text.slice(1).trim().split(/\s+/);
        const cmd = parts[0].toLowerCase();
        if (cmd === 'rebirth') {
          const res = combat.attemptRebirth();
          appendSystemChat(res.message);
          syncHudImmediate();
          return;
        }
        if (cmd === 'rtp') {
          const msg = combat.randomTeleport(player);
          appendSystemChat(msg);
          syncHudImmediate();
          return;
        }
        if (cmd === 'spawn') {
          respawnPlayerForMode(player, combat.activeMode);
          combat.setNotice('Teleported to Spawn', 2.0);
          appendSystemChat('Teleported to Spawn.');
          return;
        }
        if (cmd === 'tpa' && parts[1]) {
          handleSendTpa(parts[1]);
          return;
        }
        if (cmd === 'home') {
          const slot = Math.max(0, Math.min(2, (Number(parts[1]) || 1) - 1));
          combat.teleportToHome(slot, player);
          return;
        }
        appendSystemChat('Commands: /rtp · /rebirth · /spawn · /tpa <name> · /home <1-3>');
        return;
      }

      const prefix = combat.isSuperRank
        ? `[SUPER] [${combat.awakeningRankLabel}]`
        : `[${combat.awakeningRankLabel}]`;
      setChatMessages((prev) => [
        ...prev.slice(-24),
        {
          id: `chat_${Date.now()}`,
          prefix,
          sender: combat.username,
          text,
        },
      ]);
    },
    [appendSystemChat, handleSendTpa, syncHudImmediate]
  );

  const handleAddFriend = useCallback(
    (name: string) => {
      setSocial((prev) => {
        if (prev.friends.some((f) => f.username.toLowerCase() === name.toLowerCase())) {
          return prev;
        }
        return {
          ...prev,
          friends: [
            {
              username: name,
              rank: 'Awakened I',
              roomName: 'Extraction SMP',
              mode: 'extraction_smp',
              online: true,
            },
            ...prev.friends,
          ],
        };
      });
      appendSystemChat(`Added ${name} to Friends.`);
    },
    [appendSystemChat]
  );

  const handleAcceptRequest = useCallback(
    (name: string) => {
      setSocial((prev) => {
        const req = prev.requests.find((r) => r.username === name);
        return {
          ...prev,
          requests: prev.requests.filter((r) => r.username !== name),
          friends: req
            ? [
                {
                  username: req.username,
                  rank: req.rank,
                  roomName: 'Extraction SMP',
                  mode: 'extraction_smp',
                  online: true,
                },
                ...prev.friends,
              ]
            : prev.friends,
        };
      });
      appendSystemChat(`Accepted friend request from ${name}.`);
    },
    [appendSystemChat]
  );

  const handleDeclineRequest = useCallback((name: string) => {
    setSocial((prev) => ({
      ...prev,
      requests: prev.requests.filter((r) => r.username !== name),
    }));
  }, []);

  const handleCreateParty = useCallback(() => {
    const username = gameRefs.current.combat?.username || 'PranavS';
    setSocial((prev) => ({
      ...prev,
      partyCode: '#SKY1',
      partyMembers: [username],
    }));
    appendSystemChat('Created Party #SKY1.');
  }, [appendSystemChat]);

  const handleJoinParty = useCallback(
    (code: string) => {
      const username = gameRefs.current.combat?.username || 'PranavS';
      setSocial((prev) => ({
        ...prev,
        partyCode: code,
        partyMembers: prev.partyMembers.includes(username)
          ? prev.partyMembers
          : [username, ...prev.partyMembers],
      }));
      appendSystemChat(`Joined Party ${code}.`);
    },
    [appendSystemChat]
  );

  const handleLeaveParty = useCallback(() => {
    const username = gameRefs.current.combat?.username || 'PranavS';
    setSocial((prev) => ({
      ...prev,
      partyCode: null,
      partyMembers: [username],
    }));
  }, []);

  const handleJoinFriend = useCallback(
    (friend: FriendEntry) => {
      const risk: LobbyRiskRule = friend.roomName.toLowerCase().includes('peaceful')
        ? 'peaceful'
        : friend.roomName.toLowerCase().includes('high-risk')
          ? 'high_risk'
          : 'standard';
      handlePlayMode(friend.mode, risk, `${friend.username}'s ${friend.roomName}`);
    },
    [handlePlayMode]
  );

  // Main Three.js setup & 60 FPS game loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(1);
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    gameRefs.current.renderer = renderer;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      190
    );
    scene.add(camera);
    gameRefs.current.camera = camera;

    const hemiLight = new THREE.HemisphereLight(0xd2f1ff, 0x456b43, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e0, 1.55);
    keyLight.position.set(28, 42, 22);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88ccff, 0.35);
    rimLight.position.set(-24, 16, -26);
    scene.add(rimLight);

    const world = new VoxelWorld(scene, isSoftwareGl);
    const player = createPlayerState();
    const combat = new CombatAndVaultController(scene, world);
    combat.sound.muted = muted;
    camera.add(combat.fpWeaponAnchor);
    gameRefs.current.world = world;
    gameRefs.current.combat = combat;
    gameRefs.current.player = player;
    gameRefs.current.hotbar = createInitialHotbar(
      combat.katanaUnlocked,
      combat.activeMode,
      combat.weaponClass,
      combat.weaponTier,
      combat.axeTier,
      combat.pickTier
    );

    setHud((prev) => ({
      ...prev,
      bankedCash: combat.bankedCash,
      katanaUnlocked: combat.katanaUnlocked,
      rebirthLevel: combat.rebirthLevel,
      awakeningRank: combat.awakeningRankLabel,
      isSuperRank: combat.isSuperRank,
      customTitle: combat.customTitle,
      hotbar: gameRefs.current.hotbar.map((s) => ({ ...s })),
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onKeyDown = (e: KeyboardEvent) => {
      if (gameRefs.current.input.isRemapping) return;

      if (e.code === gameRefs.current.input.keybinds.openSettings || e.code === 'Tab') {
        e.preventDefault();
        setSmpMenuOpen(false);
        setSocialOpen(false);
        setChatOpen(false);
        setSettingsTab('settings');
        setSettingsOpen((open) => {
          const next = !open;
          if (!next && !gameRefs.current.inMenu) requestPointerLock();
          return next;
        });
        return;
      }

      if (gameRefs.current.chatOpen) return;

      if (
        !gameRefs.current.inMenu &&
        (gameRefs.current.activeModal === 'none' || gameRefs.current.activeModal === 'smp') &&
        (e.code === gameRefs.current.input.keybinds.openSmpMenu || e.code === 'KeyE')
      ) {
        e.preventDefault();
        setSocialOpen(false);
        setSmpTab(combat.activeMode === 'bedwars' ? 'bedwars_shop' : 'craft');
        setSmpMenuOpen((open) => {
          const next = !open;
          if (!next) requestPointerLock();
          return next;
        });
        return;
      }

      if (
        !gameRefs.current.inMenu &&
        !gameRefs.current.modalOpen &&
        (e.code === gameRefs.current.input.keybinds.openChat || e.code === 'Enter')
      ) {
        e.preventDefault();
        setChatOpen(true);
        return;
      }

      if (e.code === 'Space' && !gameRefs.current.inMenu && !gameRefs.current.modalOpen) {
        e.preventDefault();
      }

      gameRefs.current.input.pressCode(e.code);

      if (!gameRefs.current.inMenu && !gameRefs.current.modalOpen) {
        const kb = gameRefs.current.input.keybinds;
        if (e.code === kb.toggleView) {
          gameRefs.current.cameraMode = nextCameraMode(gameRefs.current.cameraMode);
          setHud((prev) => ({
            ...prev,
            cameraMode: gameRefs.current.cameraMode,
          }));
        }
        if (e.code === kb.abilityDash) {
          combat.triggerAbility(0, player, camera, gameRefs.current.hotbar);
        } else if (e.code === kb.abilitySlash) {
          combat.triggerAbility(1, player, camera, gameRefs.current.hotbar);
        } else if (e.code === kb.abilitySlam) {
          combat.triggerAbility(2, player, camera, gameRefs.current.hotbar);
        } else if (e.code === kb.abilityDomain) {
          combat.triggerAbility(3, player, camera, gameRefs.current.hotbar);
        }

        for (let i = 0; i < 9; i++) {
          const slotAction = `slot${i + 1}` as GameAction;
          if (e.code === kb[slotAction]) {
            gameRefs.current.activeSlotIndex = i;
            combat.stopMining();
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      gameRefs.current.input.releaseCode(e.code);
    };

    let dragLooking = false;
    const onMouseDown = (e: MouseEvent) => {
      if (
        gameRefs.current.inMenu ||
        gameRefs.current.modalOpen ||
        gameRefs.current.chatOpen ||
        gameRefs.current.input.isRemapping
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('button') || target.closest('input'))) return;

      const code = `Mouse${e.button}`;
      gameRefs.current.input.pressCode(code);

      if (document.pointerLockElement !== renderer.domElement) {
        requestPointerLock();
        dragLooking = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      gameRefs.current.input.releaseCode(`Mouse${e.button}`);
      if (e.button === 0) combat.stopMining();
      dragLooking = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (gameRefs.current.inMenu || gameRefs.current.modalOpen || gameRefs.current.chatOpen) {
        return;
      }
      const isLocked = document.pointerLockElement === renderer.domElement;
      if (!isLocked && !dragLooking) return;

      const sens = 0.0022 * gameRefs.current.sensitivity;
      player.yaw -= e.movementX * sens;
      player.pitch = THREE.MathUtils.clamp(
        player.pitch - e.movementY * sens,
        -Math.PI * 0.47,
        Math.PI * 0.47
      );
    };

    const onWheel = (e: WheelEvent) => {
      if (gameRefs.current.inMenu || gameRefs.current.modalOpen || gameRefs.current.chatOpen) {
        return;
      }
      const dir = e.deltaY > 0 ? 1 : -1;
      gameRefs.current.activeSlotIndex = (gameRefs.current.activeSlotIndex + dir + 9) % 9;
      combat.stopMining();
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onBlur = () => {
      gameRefs.current.input.clearAll();
      combat.stopMining();
      dragLooking = false;
    };
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setHud((prev) => ({ ...prev, isPointerLocked: locked }));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let fpsFrames = 0;
    let fpsAccum = 0;
    let currentFps = 60;
    let hudSyncAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = clock.elapsedTime;

      fpsFrames += 1;
      fpsAccum += rawDt;
      if (fpsAccum >= 0.5) {
        currentFps = Math.max(1, Math.round(fpsFrames / fpsAccum));
        fpsFrames = 0;
        fpsAccum = 0;
      }

      if (gameRefs.current.inMenu) {
        const angle = elapsed * 0.16;
        camera.position.set(Math.cos(angle) * 26, 13.5, Math.sin(angle) * 26);
        camera.lookAt(0, 2.2, 0);
        combat.fpWeaponAnchor.visible = false;
        combat.playerAvatar.visible = true;
        combat.playerAvatar.position.set(0.5, 1.0, 5.5);
        world.update(dt, elapsed);
      } else if (!gameRefs.current.modalOpen) {
        if (combat.deathState === 'alive' || combat.deathState === 'skywars_spectator') {
          const stepEvents = stepPlayerPhysics(player, world, gameRefs.current.input, dt);
          if (stepEvents.voidFell && combat.deathState === 'alive') {
            combat.triggerPlayerDeath(player, 'Fell into the Sky Void');
          }
        }

        // Dynamic ±20 Spawn Protection Zone Banner
        if (world.currentMode === 'extraction_smp') {
          const nowSafe = world.isInSafeSpawnZone(player.position);
          if (nowSafe !== gameRefs.current.wasInSafeSpawn) {
            gameRefs.current.wasInSafeSpawn = nowSafe;
            gameRefs.current.zoneBanner = nowSafe
              ? { text: 'Entering Safe Spawn Zone (±20)', safe: true }
              : { text: 'Entering Wilderness — PvP Active', safe: false };
            gameRefs.current.zoneBannerTimer = 3.0;
          }
        }
        if (gameRefs.current.zoneBannerTimer > 0) {
          gameRefs.current.zoneBannerTimer -= dt;
          if (gameRefs.current.zoneBannerTimer <= 0) {
            gameRefs.current.zoneBanner = null;
          }
        }

        if (combat.katanaUnlocked && gameRefs.current.hotbar[8].kind !== 'katana') {
          gameRefs.current.hotbar[8] = {
            id: 'void_katana',
            name: 'GOATed Void Katana',
            shortName: 'Katana',
            kind: 'katana',
            count: null,
            color: '#a855f7',
            locked: false,
          };
        } else if (combat.katanaUnlocked && gameRefs.current.hotbar[8].locked) {
          gameRefs.current.hotbar[8].locked = false;
        }

        const activeSlot = gameRefs.current.hotbar[gameRefs.current.activeSlotIndex];

        _euler.set(player.pitch, player.yaw, 0, 'YXZ');
        _cameraTargetQuat.setFromEuler(_euler);

        const targetFov = player.isSprinting ? 83 : 75;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
          camera.updateProjectionMatrix();
        }

        _camOrigin.set(player.position.x, player.position.y + player.eyeHeight, player.position.z);
        const cameraMode = gameRefs.current.cameraMode;
        if (cameraMode === 'third') {
          _camDir.set(0, 0, 1).applyQuaternion(_cameraTargetQuat).normalize();
          const hitBack = world.raycastVoxel(_camOrigin, _camDir, 4.6);
          const distBack = hitBack ? Math.max(0.8, hitBack.distance - 0.35) : 4.6;
          _cameraTargetPos.copy(_camOrigin).addScaledVector(_camDir, distBack);
          _cameraTargetPos.y += 0.35;
        } else if (cameraMode === 'selfie') {
          _camDir.set(0, 0, -1).applyQuaternion(_cameraTargetQuat).normalize();
          const hitFront = world.raycastVoxel(_camOrigin, _camDir, 3.8);
          const distFront = hitFront ? Math.max(0.8, hitFront.distance - 0.35) : 3.8;
          _cameraTargetPos.copy(_camOrigin).addScaledVector(_camDir, distFront);
          _cameraLookAt.set(player.position.x, player.position.y + 1.48, player.position.z);
          _cameraLookAtMatrix.lookAt(_cameraTargetPos, _cameraLookAt, _worldUp);
          _cameraTargetQuat.setFromRotationMatrix(_cameraLookAtMatrix);
        } else {
          _cameraTargetPos.copy(_camOrigin);
        }
        const cameraBlend = 1 - Math.exp(-16 * dt);
        camera.position.lerp(_cameraTargetPos, cameraBlend);
        camera.quaternion.slerp(_cameraTargetQuat, cameraBlend);
        if (cameraMode !== 'first') {
          _camDir.copy(camera.position).sub(_camOrigin);
          const currentDistance = _camDir.length();
          _camDir.normalize();
          const currentHit = world.raycastVoxel(_camOrigin, _camDir, currentDistance);
          if (currentHit) {
            camera.position.copy(_camOrigin).addScaledVector(
              _camDir,
              Math.max(0.55, currentHit.distance - 0.35)
            );
          }
        }

        if (gameRefs.current.input.isHeld('attackMine')) {
          combat.tryHoldAttackOrMine(dt, player, camera, activeSlot, gameRefs.current.hotbar);
        } else {
          combat.stopMining();
        }
        if (gameRefs.current.input.isHeld('placeBridge')) {
          combat.tryPlaceOrFastBridge(player, camera, activeSlot, gameRefs.current.hotbar, () => {
            setSmpTab('craft');
            setSmpMenuOpen(true);
          });
        }

        world.updateAtmosphere(player.position, hemiLight, keyLight, dt);
        world.update(dt, elapsed);
        combat.update(
          dt,
          player,
          camera,
          gameRefs.current.cameraMode !== 'first',
          activeSlot,
          gameRefs.current.hotbar
        );
      }

      gameRefs.current.input.endFrame();
      renderer.render(scene, camera);

      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.12) {
        hudSyncAccum = 0;
        setHud({
          hp: combat.hp,
          maxHp: combat.maxHp,
          carriedCash: combat.carriedCash,
          bankedCash: combat.bankedCash,
          fps: currentFps,
          activeSlotIndex: gameRefs.current.activeSlotIndex,
          hotbar: gameRefs.current.hotbar.map((s) => ({ ...s })),
          cameraMode: gameRefs.current.cameraMode,
          isCreator: combat.isCreator,
          inSafeVault: world.isInSafeVault(player.position),
          inSafeSpawn: world.isInSafeSpawnZone(player.position),
          zoneBanner: gameRefs.current.zoneBanner,
          katanaUnlocked: combat.katanaUnlocked,
          comboCount: combat.comboCount,
          notice: combat.lastActionNotice,
          isPointerLocked: document.pointerLockElement === renderer.domElement,
          rebirthLevel: combat.rebirthLevel,
          awakeningRank: combat.awakeningRankLabel,
          isSuperRank: combat.isSuperRank,
          customTitle: combat.customTitle,
          activeMode: combat.activeMode,
          activeRisk: combat.activeRisk,
          abilities: combat.abilities.map((a) => ({ ...a })),
          coords: {
            x: Math.round(player.position.x),
            y: Math.round(player.position.y),
            z: Math.round(player.position.z),
          },
          onlineCount: gameRefs.current.onlineCount,
          eventCountdown: combat.eventCountdown,
          miningProgress: combat.miningProgressSnapshot,
          deathState: combat.deathState,
          respawnTimer: combat.respawnTimer,
          beds: world.beds.map((b) => ({ ...b })),
          protectorCount: world.protectorClaims.length,
          armorReductionPct: combat.armorReductionPct,
          hasteTimer: combat.hasteTimer,
          doubleJumpTimer: combat.doubleJumpPotionTimer,
          defenseTimer: combat.defenseTimer,
          weaponClass: combat.weaponClass,
          selectedArrow: combat.selectedArrow,
          arrowCount: combat.inventory.arrow || 0,
          bedwarsQueueSize: combat.bedwarsQueueSize,
          bedwarsPhase: combat.bedwarsPhase,
          bedwarsWaitTimer: combat.bedwarsWaitTimer,
          bedwarsRole: combat.bedwarsRole,
          bedwarsMap: combat.bedwarsMap,
          bedwarsUnfortifyTimer: combat.bedwarsUnfortifyTimer,
          bedwarsUpgrades: { ...combat.bedwarsUpgrades },
          bedwarsOres: {
            iron: combat.inventory.iron_ore || 0,
            gold: combat.inventory.gold_ore || 0,
            diamond: combat.inventory.diamond_ore || 0,
            moonstone: combat.inventory.moonstone_ore || 0,
          },
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      combat.dispose();
      world.dispose();
      renderer.dispose();
    };
  }, [requestPointerLock]);

  const combatRef = gameRefs.current.combat;
  const playerRef = gameRefs.current.player;
  const worldRef = gameRefs.current.world;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0d1726]">
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1422]/90 text-slate-200 text-sm">
          Restoring 3D graphics context...
        </div>
      )}

      {/* Bloxd-Style Hub */}
      {inMenu && !settingsOpen && (
        <MainMenu
          username={combatRef?.username || 'PranavS'}
          customTitle={combatRef?.customTitle || hud.customTitle}
          awakeningRank={hud.awakeningRank}
          isSuperRank={hud.isSuperRank}
          bankedCash={hud.bankedCash}
          rebirthLevel={hud.rebirthLevel}
          bedwarsKills={combatRef?.bedwarsKills || 0}
          piratesKills={combatRef?.piratesKills || 0}
          activeCostume={combatRef?.activeCostume || 'sky_striker'}
          activeMode={hud.activeMode}
          activeRisk={hud.activeRisk}
          customLobbies={customLobbies}
          social={social}
          keybinds={keybinds}
          onPlayMode={handlePlayMode}
          onCreateLobby={handleCreateLobby}
          onUpdateProfile={handleUpdateProfile}
          onOpenSettings={() => {
            setSettingsTab('settings');
            setSettingsOpen(true);
          }}
          onAddFriend={handleAddFriend}
          onAcceptRequest={handleAcceptRequest}
          onDeclineRequest={handleDeclineRequest}
          onCreateParty={handleCreateParty}
          onJoinParty={handleJoinParty}
          onLeaveParty={handleLeaveParty}
          onJoinFriend={handleJoinFriend}
        />
      )}

      {/* In-Game HUD */}
      {!inMenu && (
        <HUD
          data={hud}
          keybinds={keybinds}
          muted={muted}
          chatMessages={chatMessages}
          chatOpen={chatOpen}
          onSetChatOpen={(open) => {
            setChatOpen(open);
            if (!open) requestPointerLock();
          }}
          onSendChat={handleSendChat}
          onSelectSlot={handleSelectSlot}
          onTriggerAbility={handleTriggerAbility}
          onOpenSettings={() => {
            setSettingsTab('settings');
            setSettingsOpen(true);
          }}
          onOpenLeaderboard={() => {
            setSettingsTab('leaderboard');
            setSettingsOpen(true);
          }}
          onOpenSmpMenu={() => {
            setSmpTab(combatRef?.activeMode === 'bedwars' ? 'bedwars_shop' : 'craft');
            setSmpMenuOpen(true);
          }}
          onOpenSocial={() => setSocialOpen(true)}
          onLeaveLobby={handleLeaveLobby}
          onToggleView={handleToggleView}
          onToggleMute={() => setMuted((m) => !m)}
          onRequestLock={requestPointerLock}
          onInstantRevive={(paid) => {
            if (combatRef && playerRef) {
              combatRef.instantRevive(playerRef, paid);
              syncHudImmediate();
              requestPointerLock();
            }
          }}
          onPlayAgain={() => {
            handlePlayMode(hud.activeMode, hud.activeRisk, undefined, hud.bedwarsQueueSize);
          }}
          onSelectBedwarsRole={(role) => {
            combatRef?.setBedwarsRole(role);
            syncHudImmediate();
          }}
          onVoteBedwarsMap={(map) => {
            combatRef?.setBedwarsMap(map);
            syncHudImmediate();
          }}
          onStartBedwarsNow={() => {
            if (combatRef && playerRef) {
              combatRef.startBedwarsMatch(gameRefs.current.hotbar, playerRef);
              syncHudImmediate();
              requestPointerLock();
            }
          }}
        />
      )}

      {/* SMP Crafting, Economy, Enchantments & Utilities Menu (B / E) */}
      {smpMenuOpen && combatRef && playerRef && worldRef && (
        <SmpMenuModal
          initialTab={smpTab}
          activeMode={combatRef.activeMode}
          inSafeVault={worldRef.isInSafeVault(playerRef.position)}
          bankedCash={combatRef.bankedCash}
          rebirthLevel={combatRef.rebirthLevel}
          nextRebirthCost={combatRef.nextRebirthThreshold}
          awakeningRank={combatRef.awakeningRankLabel}
          customTitle={combatRef.customTitle}
          homes={combatRef.homes}
          protectorClaims={worldRef.protectorClaims}
          inventory={combatRef.inventory}
          workbenchPlaced={combatRef.workbenchPlaced}
          hasWeapon={combatRef.hasWeapon}
          hasAxe={combatRef.hasAxe}
          hasPickaxe={combatRef.hasPickaxe}
          hasSpade={combatRef.hasSpade}
          hasShears={combatRef.hasShears}
          isGolemPickaxe={combatRef.isGolemPickaxe}
          weaponClass={combatRef.weaponClass}
          selectedArrow={combatRef.selectedArrow}
          weaponTier={combatRef.weaponTier}
          axeTier={combatRef.axeTier}
          pickTier={combatRef.pickTier}
          spadeTier={combatRef.spadeTier}
          shearsTier={combatRef.shearsTier}
          armor={combatRef.armor}
          armorReductionPct={combatRef.armorReductionPct}
          enchantments={combatRef.enchantments}
          marketListings={combatRef.marketListings}
          buyOrders={combatRef.buyOrders}
          friends={social.friends}
          txNonce={combatRef.txNonce}
          onClose={() => {
            setSmpMenuOpen(false);
            if (!inMenu) requestPointerLock();
          }}
          onTeleportSpawn={() => {
            respawnPlayerForMode(playerRef, combatRef.activeMode);
            combatRef.setNotice('Teleported to Spawn', 2.0);
          }}
          onRandomTp={() => {
            const msg = combatRef.randomTeleport(playerRef);
            appendSystemChat(msg);
            syncHudImmediate();
            return msg;
          }}
          onSetHome={(i) => {
            combatRef.saveHome(i, playerRef.position);
            syncHudImmediate();
          }}
          onTeleportHome={(i) => {
            combatRef.teleportToHome(i, playerRef);
          }}
          onTeleportClaim={(claim) => {
            playerRef.position.set(claim.x + 0.5, claim.y + 2.5, claim.z + 1.5);
            playerRef.velocity.set(0, 0, 0);
            worldRef.maybeStreamSmp(claim.x, claim.z);
            combatRef.setNotice('Teleported to Protector Base', 2.0);
          }}
          onRemoveClaim={(id) => {
            combatRef.removeProtectorClaim(id);
            syncHudImmediate();
          }}
          onSendTpa={handleSendTpa}
          onRebirth={() => {
            const res = combatRef.attemptRebirth();
            if (res.ok) appendSystemChat(res.message);
            syncHudImmediate();
            return res;
          }}
          onSetCustomTitle={(title) => {
            combatRef.setProfile(combatRef.username, title, combatRef.activeCostume);
            syncHudImmediate();
          }}
          onSwitchWeaponClass={(cls) => {
            const msg = combatRef.switchWeaponClass(cls, gameRefs.current.hotbar);
            syncHudImmediate();
            return msg;
          }}
          onSelectArrow={(arrow) => {
            combatRef.setSelectedArrow(arrow);
            syncHudImmediate();
          }}
          onConsumeItem={(matId) => {
            const res = combatRef.useConsumable(matId, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onCraftRecipe={(recipeId) => {
            const res = combatRef.craftRecipe(recipeId, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onSmeltRecipe={(recipeId) => {
            const res = combatRef.smeltRecipe(recipeId, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onSalvageGear={(target) => {
            const res = combatRef.salvageGear(target, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onUpgradeEnchantment={(key) => {
            const res = combatRef.upgradeEnchantment(key);
            syncHudImmediate();
            return res;
          }}
          onBuyBedwarsBundle={(item) => {
            const res = combatRef.buyBedwarsItem(item, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          bedwarsUpgrades={combatRef.bedwarsUpgrades}
          onBuyBedwarsUpgrade={(key) => {
            const res = combatRef.buyBedwarsTeamUpgrade(key);
            syncHudImmediate();
            return res;
          }}
          onInstantSell={() => {
            const res = combatRef.instantSellAll(
              gameRefs.current.hotbar,
              worldRef.isInSafeVault(playerRef.position)
            );
            syncHudImmediate();
            return res;
          }}
          onBuyListing={(id) => {
            const res = combatRef.buyMarketListing(id, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onCreateListing={(matId, qty, totalPrice) => {
            const res = combatRef.createMarketListing(
              matId,
              qty,
              totalPrice,
              gameRefs.current.hotbar
            );
            syncHudImmediate();
            return res;
          }}
          onFulfillBuyOrder={(id) => {
            const res = combatRef.fulfillBuyOrder(id, gameRefs.current.hotbar);
            syncHudImmediate();
            return res;
          }}
          onPlaceBuyOrder={(matId, qty, unitPrice) => {
            const res = combatRef.placeBulkBuyOrder(matId, qty, unitPrice);
            syncHudImmediate();
            return res;
          }}
        />
      )}

      {/* Social & Party Modal (In-game) */}
      {socialOpen && (
        <SocialModal
          social={social}
          username={combatRef?.username || 'PranavS'}
          onAddFriend={handleAddFriend}
          onAcceptRequest={handleAcceptRequest}
          onDeclineRequest={handleDeclineRequest}
          onCreateParty={handleCreateParty}
          onJoinParty={handleJoinParty}
          onLeaveParty={handleLeaveParty}
          onJoinFriend={handleJoinFriend}
          onClose={() => {
            setSocialOpen(false);
            if (!inMenu) requestPointerLock();
          }}
        />
      )}

      {/* Tab Modal: Settings, Leaderboard & Inventory */}
      {settingsOpen && (
        <SettingsModal
          initialTab={settingsTab}
          inGame={!inMenu}
          keybinds={keybinds}
          onUpdateKeybind={handleUpdateKeybind}
          onResetKeybinds={handleResetKeybinds}
          onClose={() => {
            setSettingsOpen(false);
            if (!inMenu) requestPointerLock();
          }}
          onLeaveLobby={handleLeaveLobby}
          sensitivity={sensitivity}
          onSensitivityChange={setSensitivity}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          cameraLabel={
            hud.cameraMode === 'first'
              ? '1st-Person View'
              : hud.cameraMode === 'third'
                ? '3rd-Person Back'
                : '2nd-Person Front'
          }
          onToggleView={handleToggleView}
          onRemappingChange={handleRemappingChange}
          username={combatRef?.username || 'PranavS'}
          awakeningRank={hud.awakeningRank}
          isSuperRank={hud.isSuperRank}
          bankedCash={hud.bankedCash}
          bedwarsKills={combatRef?.bedwarsKills || 0}
          skywarsKills={combatRef?.piratesKills || 0}
          hotbar={hud.hotbar}
          inventory={combatRef?.inventory || createEmptyInventory()}
          hasWeapon={combatRef?.hasWeapon ?? false}
          hasAxe={combatRef?.hasAxe ?? false}
          hasPickaxe={combatRef?.hasPickaxe ?? false}
          hasSpade={combatRef?.hasSpade ?? false}
          hasShears={combatRef?.hasShears ?? false}
          isGolemPickaxe={combatRef?.isGolemPickaxe ?? false}
          weaponClass={combatRef?.weaponClass || 'sword'}
          weaponTier={combatRef?.weaponTier ?? 0}
          axeTier={combatRef?.axeTier ?? 0}
          pickTier={combatRef?.pickTier ?? 0}
          spadeTier={combatRef?.spadeTier ?? 0}
          armor={
            combatRef?.armor || {
              helmet: -1,
              chestplate: -1,
              gauntlets: -1,
              leggings: -1,
              boots: -1,
            }
          }
          armorReductionPct={combatRef?.armorReductionPct ?? 0}
          enchantments={
            combatRef?.enchantments || {
              sharpness: 0,
              knockback: 0,
              efficiency: 0,
              unbreaking: 0,
              looting: 0,
            }
          }
          onOpenForgeMenu={() => {
            setSettingsOpen(false);
            setSmpTab('craft');
            setSmpMenuOpen(true);
          }}
        />
      )}
    </main>
  );
}
