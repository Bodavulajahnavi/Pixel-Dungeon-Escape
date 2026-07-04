export type GameScreen = 'MENU' | 'GAME' | 'GAMEOVER' | 'VICTORY' | 'CREDITS' | 'SETTINGS';

export interface Settings {
  musicVolume: number; // 0 to 100
  soundVolume: number; // 0 to 100
  fullscreen: boolean;
  language: 'EN' | 'ES' | 'FR';
}

export interface InventoryItem {
  id: string;
  type: 'POTION' | 'BOMB' | 'KEY' | 'COIN' | 'RING' | 'SCROLL' | 'SHIELD' | 'WEAPON' | 'ARMOR' | 'GEM';
  name: string;
  description: string;
  quantity: number;
  value?: number; // shop cost / sell value
  // Weapon stats
  damage?: number;
  attackSpeed?: number; // swing duration in ms or rate
  criticalChance?: number; // 0 to 1
  // Armor stats
  defense?: number;
  // Ring/Scroll stats
  speedBonus?: number;
  damageBonus?: number;
}

export interface Weapon extends InventoryItem {
  type: 'WEAPON';
  damage: number;
  attackSpeed: number;
  criticalChance: number;
}

export interface Armor extends InventoryItem {
  type: 'ARMOR';
  defense: number;
}

export interface SaveData {
  floor: number;
  health: number;
  maxHealth: number;
  coins: number;
  keys: number;
  bombs: number;
  potions: number;
  activeWeapon: string; // id
  activeArmor: string; // id
  inventory: InventoryItem[];
  highScore: {
    enemiesKilled: number;
    coinsCollected: number;
    treasuresFound: number;
    timePlayed: number; // seconds
  };
}

export interface PlayerStats {
  health: number;
  maxHealth: number;
  attack: number;
  defense: number;
  speed: number;
  coins: number;
  keys: number;
  bombs: number;
  potions: number;
  activeWeapon: Weapon;
  activeArmor: Armor;
  inventory: InventoryItem[];
}

export type EnemyType = 'SLIME' | 'BAT' | 'SKELETON' | 'ARCHER' | 'BOSS';

export interface Enemy {
  id: string;
  type: EnemyType;
  name: string;
  x: number; // pixel coords
  y: number;
  width: number;
  height: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  defense: number;
  state: 'PATROL' | 'CHASE' | 'ATTACK' | 'RETREAT';
  patrolStartX: number;
  patrolStartY: number;
  patrolTargetX: number;
  patrolTargetY: number;
  patrolTimer: number;
  lastAttackTime: number;
  attackCooldown: number;
  hurtTimer: number; // flash duration
  knockbackX: number;
  knockbackY: number;
  direction: 1 | -1; // facing left or right
  animFrame: number;
  animTimer: number;
  // Specific behaviors
  shootCooldown?: number;
  bossPhase?: number;
  summonTimer?: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  type: 'ARROW' | 'FIREBALL' | 'SPELL';
  life: number; // remaining frames/ms
}

export interface Chest {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  opened: boolean;
  locked: boolean;
  rewardType: 'COINS' | 'POTION' | 'WEAPON' | 'ARMOR' | 'RING' | 'BOMB' | 'GEM' | 'KEY';
  rewardItem?: InventoryItem;
}

export interface Box {
  id: string;
  x: number; // tile index coords or pixel coords (let's use pixel coords, snap to grid when stopped)
  y: number;
  width: number;
  height: number;
  targetX: number; // for grid movement interpolation
  targetY: number;
  isMoving: boolean;
}

export interface PressurePlate {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  activated: boolean;
  targetId: string; // e.g. door id to unlock
}

export interface SwitchButton {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  activated: boolean;
  targetId: string;
}

export interface Trap {
  id: string;
  type: 'SPIKE' | 'FIRE' | 'POISON' | 'BOULDER';
  x: number;
  y: number;
  width: number;
  height: number;
  state: 'IDLE' | 'WARNING' | 'ACTIVE';
  timer: number;
  cooldown: number;
  damage: number;
  // Boulder specific
  vx?: number;
  vy?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'DUST' | 'BLOOD' | 'SPARK' | 'FLAME' | 'SMOKE' | 'PORTAL';
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  isCritical: boolean;
}

export interface Torch {
  id: string;
  x: number;
  y: number;
  flickerOffset: number;
}

export interface NPC {
  id: string;
  type: 'WIZARD' | 'MERCHANT' | 'KNIGHT' | 'GHOST';
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  dialogue: string[];
  currentDialogueIdx: number;
  hasInteracted: boolean;
}

export interface ShopItem {
  id: string;
  item: InventoryItem;
  price: number;
  sold: boolean;
}

export interface Door {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  locked: boolean;
  opened: boolean;
  isBossDoor: boolean;
  type: 'HORIZONTAL' | 'VERTICAL';
}

export interface LevelData {
  floor: number;
  tiles: number[][]; // 2D array representing tiles (0: floor, 1: wall, 2: border/abyss)
  width: number; // in tiles
  height: number; // in tiles
  spawnX: number; // player spawn pixel coords
  spawnY: number;
  exitX: number; // portal pixel coords
  exitY: number;
  portalActivated: boolean;
  chests: Chest[];
  enemies: Enemy[];
  traps: Trap[];
  boxes: Box[];
  plates: PressurePlate[];
  switches: SwitchButton[];
  doors: Door[];
  npcs: NPC[];
  torches: Torch[];
  shopItems: ShopItem[];
}
