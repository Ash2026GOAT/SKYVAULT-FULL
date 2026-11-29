export type GameAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'sprint'
  | 'crouch'
  | 'attackMine'
  | 'placeBridge'
  | 'toggleView'
  | 'openSettings'
  | 'openSmpMenu'
  | 'openChat'
  | 'abilityDash'
  | 'abilitySlash'
  | 'abilitySlam'
  | 'abilityDomain'
  | 'slot1'
  | 'slot2'
  | 'slot3'
  | 'slot4'
  | 'slot5'
  | 'slot6'
  | 'slot7'
  | 'slot8'
  | 'slot9';

export type KeybindMap = Record<GameAction, string>;

export interface ActionMetadata {
  action: GameAction;
  label: string;
  category: 'Movement' | 'Combat & Building' | 'Abilities' | 'Camera & Interface' | 'Hotbar';
}

export const ACTION_METADATA: ActionMetadata[] = [
  { action: 'moveForward', label: 'Move Forward (also ↑)', category: 'Movement' },
  { action: 'moveBackward', label: 'Move Backward (also ↓)', category: 'Movement' },
  { action: 'moveLeft', label: 'Strafe Left (also ←)', category: 'Movement' },
  { action: 'moveRight', label: 'Strafe Right (also →)', category: 'Movement' },
  { action: 'jump', label: 'Jump', category: 'Movement' },
  { action: 'sprint', label: 'Sprint', category: 'Movement' },
  { action: 'crouch', label: 'Sneak / Safe Edge (also Ctrl)', category: 'Movement' },
  { action: 'attackMine', label: 'Attack / Mine / Chop', category: 'Combat & Building' },
  { action: 'placeBridge', label: 'Place / Fast Edge Bridge', category: 'Combat & Building' },
  { action: 'abilityDash', label: 'Skill 1: Shadow Dash', category: 'Abilities' },
  { action: 'abilitySlash', label: 'Skill 2: Void Slash', category: 'Abilities' },
  { action: 'abilitySlam', label: 'Skill 3: Meteor Slam', category: 'Abilities' },
  { action: 'abilityDomain', label: 'Skill 4: Sky Domain', category: 'Abilities' },
  { action: 'toggleView', label: 'Toggle 1st / 3rd Person', category: 'Camera & Interface' },
  { action: 'openSmpMenu', label: 'SMP Economy & Utilities (also E)', category: 'Camera & Interface' },
  { action: 'openChat', label: 'Open Chat (also Enter)', category: 'Camera & Interface' },
  { action: 'openSettings', label: 'Settings & Keybinds', category: 'Camera & Interface' },
  { action: 'slot1', label: 'Hotbar Slot 1', category: 'Hotbar' },
  { action: 'slot2', label: 'Hotbar Slot 2', category: 'Hotbar' },
  { action: 'slot3', label: 'Hotbar Slot 3', category: 'Hotbar' },
  { action: 'slot4', label: 'Hotbar Slot 4', category: 'Hotbar' },
  { action: 'slot5', label: 'Hotbar Slot 5', category: 'Hotbar' },
  { action: 'slot6', label: 'Hotbar Slot 6', category: 'Hotbar' },
  { action: 'slot7', label: 'Hotbar Slot 7', category: 'Hotbar' },
  { action: 'slot8', label: 'Hotbar Slot 8', category: 'Hotbar' },
  { action: 'slot9', label: 'Hotbar Slot 9', category: 'Hotbar' },
];

export const DEFAULT_BLOXD_KEYBINDS: KeybindMap = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  attackMine: 'Mouse0',
  placeBridge: 'Mouse2',
  abilityDash: 'KeyZ',
  abilitySlash: 'KeyX',
  abilitySlam: 'KeyR',
  abilityDomain: 'KeyF',
  toggleView: 'KeyP',
  openSmpMenu: 'KeyB',
  openChat: 'KeyT',
  openSettings: 'Tab',
  slot1: 'Digit1',
  slot2: 'Digit2',
  slot3: 'Digit3',
  slot4: 'Digit4',
  slot5: 'Digit5',
  slot6: 'Digit6',
  slot7: 'Digit7',
  slot8: 'Digit8',
  slot9: 'Digit9',
};

const STORAGE_KEY = 'skyvault_keybinds_v2';

export function loadKeybinds(): KeybindMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BLOXD_KEYBINDS };
    const parsed = JSON.parse(raw) as Partial<KeybindMap>;
    const merged: KeybindMap = { ...DEFAULT_BLOXD_KEYBINDS };
    for (const key of Object.keys(DEFAULT_BLOXD_KEYBINDS) as GameAction[]) {
      const val = parsed[key];
      if (typeof val === 'string' && val.length > 0 && val !== 'Escape') {
        merged[key] = val;
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_BLOXD_KEYBINDS };
  }
}

export function saveKeybinds(keybinds: KeybindMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keybinds));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetKeybinds(): KeybindMap {
  const fresh = { ...DEFAULT_BLOXD_KEYBINDS };
  saveKeybinds(fresh);
  return fresh;
}

export function formatKeyCode(code: string): string {
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code === 'Tab') return 'Tab';
  if (code.startsWith('Arrow')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export class InputState {
  public keybinds: KeybindMap;
  private held = new Set<string>();
  private justPressed = new Set<string>();
  public isRemapping = false;
  public isTypingChat = false;

  constructor(initialKeybinds?: KeybindMap) {
    this.keybinds = initialKeybinds ? { ...initialKeybinds } : loadKeybinds();
  }

  public setKeybinds(next: KeybindMap): void {
    this.keybinds = { ...next };
  }

  public pressCode(code: string): void {
    if (!this.held.has(code)) {
      this.justPressed.add(code);
    }
    this.held.add(code);
  }

  public releaseCode(code: string): void {
    this.held.delete(code);
  }

  public clearAll(): void {
    this.held.clear();
    this.justPressed.clear();
  }

  public endFrame(): void {
    this.justPressed.clear();
  }

  private matchesAction(action: GameAction, targetSet: Set<string>): boolean {
    const bound = this.keybinds[action];
    if (targetSet.has(bound)) return true;
    if (bound === 'ShiftLeft' && targetSet.has('ShiftRight')) return true;
    if (bound === 'ShiftRight' && targetSet.has('ShiftLeft')) return true;

    // Built-in Arrow Keys + Ctrl sneak support for trackpad/laptop comfort
    if (action === 'moveForward' && targetSet.has('ArrowUp')) return true;
    if (action === 'moveBackward' && targetSet.has('ArrowDown')) return true;
    if (action === 'moveLeft' && targetSet.has('ArrowLeft')) return true;
    if (action === 'moveRight' && targetSet.has('ArrowRight')) return true;
    if (action === 'crouch' && (targetSet.has('ControlLeft') || targetSet.has('ControlRight'))) {
      return true;
    }
    if (action === 'openSmpMenu' && targetSet.has('KeyE')) return true;
    if (action === 'openChat' && targetSet.has('Enter')) return true;

    return false;
  }

  public isHeld(action: GameAction): boolean {
    if (this.isRemapping || this.isTypingChat) return false;
    return this.matchesAction(action, this.held);
  }

  public wasJustPressed(action: GameAction): boolean {
    if (this.isRemapping || this.isTypingChat) return false;
    return this.matchesAction(action, this.justPressed);
  }
}
