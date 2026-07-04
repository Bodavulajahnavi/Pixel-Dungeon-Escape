import {
  LevelData,
  Chest,
  Enemy,
  Trap,
  Box,
  PressurePlate,
  SwitchButton,
  Door,
  NPC,
  Torch,
  ShopItem,
  InventoryItem,
  EnemyType,
  Weapon,
  Armor
} from './types';

// Helper to generate UUIDs
function uuid(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Generate a random integer between min and max inclusive
function randRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Default items definition
export const ITEM_POOL: Omit<InventoryItem, 'id'>[] = [
  { type: 'POTION', name: 'Health Potion', description: 'Restores 50 HP immediately.', quantity: 1, value: 15 },
  { type: 'BOMB', name: 'Bomb', description: 'Deals 60 damage in an explosion. Breaks walls.', quantity: 1, value: 10 },
  { type: 'RING', name: 'Magic Ring', description: '+5 Attack damage bonus.', quantity: 1, value: 40, damageBonus: 5 },
  { type: 'RING', name: 'Swift Ring', description: '+15% Move speed boost.', quantity: 1, value: 45, speedBonus: 1.15 },
  { type: 'SHIELD', name: 'Iron Shield', description: '+3 Defense reduction.', quantity: 1, value: 25, defense: 3 },
  { type: 'GEM', name: 'Ruby Gem', description: 'A sparkling red treasure. Worth 30 coins.', quantity: 1, value: 30 },
];

export const WEAPON_POOL = [
  { type: 'WEAPON' as const, name: 'Wooden Sword', description: 'A basic training sword.', quantity: 1, damage: 15, attackSpeed: 250, criticalChance: 0.05, value: 0 },
  { type: 'WEAPON' as const, name: 'Iron Sword', description: 'Forged steel. Solid blade.', quantity: 1, damage: 25, attackSpeed: 220, criticalChance: 0.10, value: 25 },
  { type: 'WEAPON' as const, name: 'Steel Sword', description: 'Glinting high-grade steel.', quantity: 1, damage: 38, attackSpeed: 190, criticalChance: 0.15, value: 60 },
  { type: 'WEAPON' as const, name: 'Golden Sword', description: 'Gilded and heavy. High critical rate.', quantity: 1, damage: 55, attackSpeed: 210, criticalChance: 0.30, value: 120 },
  { type: 'WEAPON' as const, name: 'Magic Sword', description: 'Crackling with arcane power.', quantity: 1, damage: 75, attackSpeed: 170, criticalChance: 0.25, value: 200 },
];

export const ARMOR_POOL = [
  { type: 'ARMOR' as const, name: 'Leather Armor', description: 'Flexible simple hide.', quantity: 1, defense: 5, value: 15 },
  { type: 'ARMOR' as const, name: 'Iron Armor', description: 'Heavy chest plate protection.', quantity: 1, defense: 12, value: 50 },
  { type: 'ARMOR' as const, name: 'Knight Armor', description: 'Plated royal steel guard.', quantity: 1, defense: 22, value: 100 },
  { type: 'ARMOR' as const, name: 'Magic Armor', description: 'Enchanted runes repel attacks.', quantity: 1, defense: 35, value: 180 },
];

export function getRandomLoot(): InventoryItem {
  const roll = Math.random();
  let baseItem: Omit<InventoryItem, 'id'>;

  if (roll < 0.4) {
    baseItem = ITEM_POOL[0]; // Health Potion
  } else if (roll < 0.6) {
    baseItem = ITEM_POOL[1]; // Bomb
  } else if (roll < 0.75) {
    // Shield or Ring
    baseItem = ITEM_POOL[randRange(2, 4)];
  } else if (roll < 0.9) {
    baseItem = ITEM_POOL[5]; // Gem
  } else {
    // Weapon or armor upgrade
    const pool = Math.random() < 0.5 ? WEAPON_POOL : ARMOR_POOL;
    // skip the starting wood sword (index 0)
    const idx = randRange(1, pool.length - 1);
    baseItem = pool[idx];
  }

  return {
    ...baseItem,
    id: uuid(),
  } as InventoryItem;
}

// Generate procedural floor data
export function generateDungeonFloor(floorNum: number): LevelData {
  const TILE_SIZE = 48; // 48x48 pixel tiles

  if (floorNum === 1) {
    // ============================================
    // FLOOR 1: TUTORIAL LEVEL (Predefined layout)
    // ============================================
    const width = 18;
    const height = 12;
    const tiles: number[][] = Array(height).fill(null).map(() => Array(width).fill(1));

    // Carve 3 simple rooms
    // Room A (Spawn): 2,2 to 5,8
    for (let y = 3; y <= 8; y++) {
      for (let x = 2; x <= 5; x++) tiles[y][x] = 0;
    }
    // Room B (Middle / Combat / Key Chest): 8,3 to 11,8
    for (let y = 3; y <= 8; y++) {
      for (let x = 8; x <= 11; x++) tiles[y][x] = 0;
    }
    // Room C (Portal / Locked Gate): 14,3 to 16,8
    for (let y = 3; y <= 8; y++) {
      for (let x = 14; x <= 16; x++) tiles[y][x] = 0;
    }

    // Connect them with corridors
    // Corrid 1: A to B
    for (let x = 5; x <= 8; x++) tiles[5][x] = 0;
    // Corrid 2: B to C
    for (let x = 11; x <= 14; x++) tiles[5][x] = 0;

    const spawnX = 3 * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = 5 * TILE_SIZE + TILE_SIZE / 2;

    const exitX = 15 * TILE_SIZE + TILE_SIZE / 2;
    const exitY = 5 * TILE_SIZE + TILE_SIZE / 2;

    // Doors
    const doorId = uuid();
    const doors: Door[] = [
      {
        id: doorId,
        x: 13 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        locked: true,
        opened: false,
        isBossDoor: false,
        type: 'VERTICAL',
      }
    ];

    // Chests
    const chests: Chest[] = [
      {
        id: uuid(),
        x: 9 * TILE_SIZE + 12,
        y: 4 * TILE_SIZE + 12,
        width: 24,
        height: 24,
        opened: false,
        locked: false,
        rewardType: 'KEY',
        rewardItem: {
          id: uuid(),
          type: 'KEY',
          name: 'Dungeon Key',
          description: 'Unlocks a regular wooden door.',
          quantity: 1,
        }
      }
    ];

    // Enemies: 1 Slime
    const enemies: Enemy[] = [
      {
        id: uuid(),
        type: 'SLIME',
        name: 'Tutorial Slime',
        x: 10 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        width: 32,
        height: 32,
        health: 30,
        maxHealth: 30,
        speed: 1.0,
        damage: 8,
        defense: 1,
        state: 'PATROL',
        patrolStartX: 9 * TILE_SIZE,
        patrolStartY: 6 * TILE_SIZE,
        patrolTargetX: 11 * TILE_SIZE,
        patrolTargetY: 6 * TILE_SIZE,
        patrolTimer: 0,
        lastAttackTime: 0,
        attackCooldown: 1500,
        hurtTimer: 0,
        knockbackX: 0,
        knockbackY: 0,
        direction: 1,
        animFrame: 0,
        animTimer: 0,
      }
    ];

    // Torches
    const torches: Torch[] = [
      { id: uuid(), x: 3 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
      { id: uuid(), x: 10 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
      { id: uuid(), x: 15 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
    ];

    // NPC: Old Wizard
    const npcs: NPC[] = [
      {
        id: uuid(),
        type: 'WIZARD',
        name: 'Gandar the Wise',
        x: 3 * TILE_SIZE + 12,
        y: 4 * TILE_SIZE,
        width: 32,
        height: 32,
        dialogue: [
          'Greetings, young traveler! Welcome to the Pixel Dungeon.',
          'You were found asleep. We do not know who brought you here.',
          'Move with WASD. Press SPACE to swing your Wooden Sword!',
          'To escape, you must find Keys to unlock doors (press F).',
          'Look! There is a chest in the next room. Stand close and press E to open it!',
          'Collect the key inside, defeat the Slime, unlock the door, and step into the Portal!',
          'Stay safe, and remember: Q drinks health potions!'
        ],
        currentDialogueIdx: 0,
        hasInteracted: false,
      }
    ];

    return {
      floor: 1,
      tiles,
      width,
      height,
      spawnX,
      spawnY,
      exitX,
      exitY,
      portalActivated: true, // Portal on Floor 1 is active once door is unlocked
      chests,
      enemies,
      traps: [],
      boxes: [],
      plates: [],
      switches: [],
      doors,
      npcs,
      torches,
      shopItems: [],
    };
  }

  if (floorNum === 5) {
    // ============================================
    // FLOOR 5: THE BOSS LAIR
    // ============================================
    const width = 18;
    const height = 18;
    const tiles: number[][] = Array(height).fill(null).map(() => Array(width).fill(1));

    // Lobby chamber (Shop / Preparation): 7,14 to 10,16
    for (let y = 13; y <= 16; y++) {
      for (let x = 6; x <= 11; x++) tiles[y][x] = 0;
    }

    // Boss Arena: 4,3 to 13,11
    for (let y = 3; y <= 11; y++) {
      for (let x = 3; x <= 14; x++) tiles[y][x] = 0;
    }

    // Connect lobby to boss room
    for (let y = 11; y <= 13; y++) {
      for (let x = 8; x <= 9; x++) tiles[y][x] = 0;
    }

    const spawnX = 8 * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = 15 * TILE_SIZE + TILE_SIZE / 2;

    const exitX = 8 * TILE_SIZE + TILE_SIZE / 2;
    const exitY = 4 * TILE_SIZE + TILE_SIZE / 2;

    // Boss Door: heavy gate at y=12
    const doors: Door[] = [
      {
        id: uuid(),
        x: 8 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 2,
        height: TILE_SIZE,
        locked: true,
        opened: false,
        isBossDoor: true,
        type: 'HORIZONTAL',
      }
    ];

    // Merchant in Lobby Room
    const npcs: NPC[] = [
      {
        id: uuid(),
        type: 'MERCHANT',
        name: 'Grynn the Merchant',
        x: 10 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        width: 32,
        height: 32,
        dialogue: [
          'Ah, you made it to the final layer!',
          'Beyond that massive metal door lies the Skeleton King.',
          'He carries the final Golden Key to escape this dungeon.',
          'Please, spend your hard-earned coins on my best upgrades!',
          'Good luck. Don\'t forget to dodge his massive slam!'
        ],
        currentDialogueIdx: 0,
        hasInteracted: false,
      }
    ];

    // Shop Items (Premium tier for boss fight)
    const shopItems: ShopItem[] = [
      {
        id: uuid(),
        price: 25,
        sold: false,
        item: { id: uuid(), type: 'POTION', name: 'Health Potion', description: 'Restores 50 HP immediately.', quantity: 1 }
      },
      {
        id: uuid(),
        price: 35,
        sold: false,
        item: { id: uuid(), type: 'BOMB', name: 'Bomb Bundle', description: 'Pack of 3 standard bombs.', quantity: 3 }
      },
      {
        id: uuid(),
        price: 130,
        sold: false,
        item: { id: uuid(), type: 'WEAPON', name: 'Magic Sword', description: 'Crackling blue runes. Deals massive 75 damage.', quantity: 1, damage: 75, attackSpeed: 170, criticalChance: 0.25 } as Weapon
      },
      {
        id: uuid(),
        price: 110,
        sold: false,
        item: { id: uuid(), type: 'ARMOR', name: 'Knight Armor', description: 'Heavy plate armor. +22 Defense reduction.', quantity: 1, defense: 22 } as Armor
      },
    ];

    // The Boss: Skeleton King
    const enemies: Enemy[] = [
      {
        id: 'BOSS_SKELETON_KING',
        type: 'BOSS',
        name: 'The Skeleton King',
        x: 8 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        width: 64,
        height: 64,
        health: 450,
        maxHealth: 450,
        speed: 1.4,
        damage: 18,
        defense: 10,
        state: 'PATROL',
        patrolStartX: 8 * TILE_SIZE,
        patrolStartY: 6 * TILE_SIZE,
        patrolTargetX: 8 * TILE_SIZE,
        patrolTargetY: 6 * TILE_SIZE,
        patrolTimer: 0,
        lastAttackTime: 0,
        attackCooldown: 2000,
        hurtTimer: 0,
        knockbackX: 0,
        knockbackY: 0,
        direction: 1,
        animFrame: 0,
        animTimer: 0,
        bossPhase: 1,
        summonTimer: 0,
      }
    ];

    // Boss Chest (initially hidden or locked, spawns upon Boss death)
    const chests: Chest[] = [];

    // Torches
    const torches: Torch[] = [
      { id: uuid(), x: 4 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
      { id: uuid(), x: 13 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
      { id: uuid(), x: 8 * TILE_SIZE + 24, y: 2 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
      { id: uuid(), x: 7 * TILE_SIZE + 24, y: 13 * TILE_SIZE + 40, flickerOffset: Math.random() * 100 },
    ];

    return {
      floor: 5,
      tiles,
      width,
      height,
      spawnX,
      spawnY,
      exitX,
      exitY,
      portalActivated: false, // Inactive until Boss dies!
      chests,
      enemies,
      traps: [],
      boxes: [],
      plates: [],
      switches: [],
      doors,
      npcs,
      torches,
      shopItems,
    };
  }

  // ============================================
  // PROCEDURAL GENERATION FOR FLOORS 2, 3, AND 4
  // ============================================
  const mapSizes = {
    2: { w: 18, h: 18, rooms: 5 },
    3: { w: 22, h: 22, rooms: 6 },
    4: { w: 24, h: 24, rooms: 7 },
  };

  const config = mapSizes[floorNum as 2 | 3 | 4] || { w: 20, h: 20, rooms: 5 };
  const width = config.w;
  const height = config.h;
  const tiles: number[][] = Array(height).fill(null).map(() => Array(width).fill(1));

  interface Room {
    x: number;
    y: number;
    w: number;
    h: number;
    id: string;
  }

  const rooms: Room[] = [];

  // Try placing rooms
  for (let i = 0; i < config.rooms * 2 && rooms.length < config.rooms; i++) {
    const rw = randRange(4, 7);
    const rh = randRange(4, 7);
    const rx = randRange(1, width - rw - 2);
    const ry = randRange(1, height - rh - 2);

    // Check overlap with safety margin
    let overlap = false;
    for (const r of rooms) {
      if (
        rx - 1 < r.x + r.w &&
        rx + rw + 1 > r.x &&
        ry - 1 < r.y + r.h &&
        ry + rh + 1 > r.y
      ) {
        overlap = true;
        break;
      }
    }

    if (!overlap) {
      rooms.push({ x: rx, y: ry, w: rw, h: rh, id: uuid() });
      // Carve room
      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          tiles[y][x] = 0;
        }
      }
    }
  }

  // Connect rooms with L-shaped corridors
  for (let i = 0; i < rooms.length - 1; i++) {
    const r1 = rooms[i];
    const r2 = rooms[i + 1];

    let cx = Math.floor(r1.x + r1.w / 2);
    let cy = Math.floor(r1.y + r1.h / 2);
    const tx = Math.floor(r2.x + r2.w / 2);
    const ty = Math.floor(r2.y + r2.h / 2);

    // Horiz first then Vert
    while (cx !== tx) {
      tiles[cy][cx] = 0;
      cx += cx < tx ? 1 : -1;
    }
    while (cy !== ty) {
      tiles[cy][cx] = 0;
      cy += cy < ty ? 1 : -1;
    }
  }

  // Assign rooms roles
  const spawnRoom = rooms[0];
  const exitRoom = rooms[rooms.length - 1];
  const shopRoom = rooms[1]; // separate shop room
  const keyRoom = rooms[2] || rooms[1];

  const spawnX = (spawnRoom.x + Math.floor(spawnRoom.w / 2)) * TILE_SIZE + TILE_SIZE / 2;
  const spawnY = (spawnRoom.y + Math.floor(spawnRoom.h / 2)) * TILE_SIZE + TILE_SIZE / 2;

  const exitX = (exitRoom.x + Math.floor(exitRoom.w / 2)) * TILE_SIZE + TILE_SIZE / 2;
  const exitY = (exitRoom.y + Math.floor(exitRoom.h / 2)) * TILE_SIZE + TILE_SIZE / 2;

  const doors: Door[] = [];
  const npcs: NPC[] = [];
  const shopItems: ShopItem[] = [];
  const chests: Chest[] = [];
  const enemies: Enemy[] = [];
  const traps: Trap[] = [];
  const boxes: Box[] = [];
  const plates: PressurePlate[] = [];
  const switches: SwitchButton[] = [];
  const torches: Torch[] = [];

  // Place exit door at portal entrance
  const doorId = uuid();
  const hDoorX = (exitRoom.x + Math.floor(exitRoom.w / 2)) * TILE_SIZE;
  const hDoorY = (exitRoom.y - 1) * TILE_SIZE;
  doors.push({
    id: doorId,
    x: hDoorX,
    y: hDoorY,
    width: TILE_SIZE,
    height: TILE_SIZE,
    locked: true,
    opened: false,
    isBossDoor: false,
    type: 'HORIZONTAL',
  });

  // Place Merchant in shop room
  const merchantX = shopRoom.x + Math.floor(shopRoom.w / 2);
  const merchantY = shopRoom.y + Math.floor(shopRoom.h / 2);
  npcs.push({
    id: uuid(),
    type: 'MERCHANT',
    name: 'Faelar the Trader',
    x: merchantX * TILE_SIZE + 8,
    y: merchantY * TILE_SIZE + 8,
    width: 32,
    height: 32,
    dialogue: [
      'A traveler! Welcome to my shop.',
      'Dungeons are dangerous, but my goods can save your skin.',
      'Check out these items! Buy whatever you need.',
      'I restock on every floor!'
    ],
    currentDialogueIdx: 0,
    hasInteracted: false,
  });

  // Shop Items based on floor level
  const shopWeapon = WEAPON_POOL[Math.min(floorNum - 1, WEAPON_POOL.length - 1)];
  const shopArmor = ARMOR_POOL[Math.min(floorNum - 1, ARMOR_POOL.length - 1)];
  shopItems.push(
    {
      id: uuid(),
      price: 15,
      sold: false,
      item: { id: uuid(), type: 'POTION', name: 'Health Potion', description: 'Restores 50 HP.', quantity: 1 }
    },
    {
      id: uuid(),
      price: 20,
      sold: false,
      item: { id: uuid(), type: 'BOMB', name: 'Bomb', description: 'Destructive explosive.', quantity: 1 }
    },
    {
      id: uuid(),
      price: shopWeapon.value,
      sold: false,
      item: { id: uuid(), ...shopWeapon } as Weapon
    },
    {
      id: uuid(),
      price: shopArmor.value,
      sold: false,
      item: { id: uuid(), ...shopArmor } as Armor
    }
  );

  // Place Wizard in Spawn Room
  npcs.push({
    id: uuid(),
    type: 'WIZARD',
    name: 'Gandar the Wise',
    x: (spawnRoom.x + 1) * TILE_SIZE,
    y: (spawnRoom.y + 1) * TILE_SIZE,
    width: 32,
    height: 32,
    dialogue: floorNum === 3
      ? [
          'Ah! Floor 3 is riddled with Spikes and Fire traps.',
          'They activate on a cyclic timer. Time your steps carefully!',
          'Haste will only lead to pain!'
        ]
      : floorNum === 4
        ? [
            'We entered the puzzle rooms!',
            'Do you see those heavy crates and gold pressure plates?',
            'Align each Crate directly onto a Plate (press E near them to push!).',
            'When all plates are pressed down, the chamber door will slide open!'
          ]
        : [
            'You are doing great, hero!',
            'More aggressive beasts lurk ahead.',
            'Keep upgrading your sword and armor at the merchant!'
          ],
    currentDialogueIdx: 0,
    hasInteracted: false,
  });

  // Place chests
  // 1 locked chest with key in the keyRoom
  chests.push({
    id: uuid(),
    x: (keyRoom.x + Math.floor(keyRoom.w / 2)) * TILE_SIZE + 12,
    y: (keyRoom.y + Math.floor(keyRoom.h / 2)) * TILE_SIZE + 12,
    width: 24,
    height: 24,
    opened: false,
    locked: false,
    rewardType: 'KEY',
    rewardItem: {
      id: uuid(),
      type: 'KEY',
      name: 'Dungeon Key',
      description: 'Used to unlock doors.',
      quantity: 1,
    }
  });

  // Random chests in other rooms
  rooms.forEach((room, idx) => {
    if (idx !== 0 && idx !== rooms.length - 1 && room !== keyRoom && room !== shopRoom) {
      if (Math.random() < 0.6) {
        chests.push({
          id: uuid(),
          x: (room.x + 1) * TILE_SIZE + 12,
          y: (room.y + 1) * TILE_SIZE + 12,
          width: 24,
          height: 24,
          opened: false,
          locked: Math.random() < 0.3,
          rewardType: 'POTION', // Random loot
          rewardItem: getRandomLoot(),
        });
      }
    }
  });

  // ============================================
  // TRAPS DESIGN FOR FLOOR 3+
  // ============================================
  if (floorNum >= 3) {
    rooms.forEach((room, rIdx) => {
      if (rIdx !== 0 && room !== shopRoom) {
        // Place some spike traps
        for (let k = 0; k < 2; k++) {
          const tx = randRange(room.x + 1, room.x + room.w - 2);
          const ty = randRange(room.y + 1, room.y + room.h - 2);
          traps.push({
            id: uuid(),
            type: 'SPIKE',
            x: tx * TILE_SIZE,
            y: ty * TILE_SIZE,
            width: TILE_SIZE,
            height: TILE_SIZE,
            state: 'IDLE',
            timer: Math.random() * 2000,
            cooldown: 3000,
            damage: 12,
          });
        }
      }
    });
  }

  // ============================================
  // PUZZLES DESIGN FOR FLOOR 4
  // ============================================
  if (floorNum === 4) {
    // We create a specific puzzle room (e.g. rooms[3])
    const puzzleRoom = rooms[3] || rooms[rooms.length - 2];
    if (puzzleRoom) {
      // Create 2 pressure plates
      const p1Id = uuid();
      const p2Id = uuid();

      const plate1: PressurePlate = {
        id: p1Id,
        x: (puzzleRoom.x + 1) * TILE_SIZE,
        y: (puzzleRoom.y + 1) * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        activated: false,
        targetId: 'PUZZLE_DOOR_4',
      };
      const plate2: PressurePlate = {
        id: p2Id,
        x: (puzzleRoom.x + puzzleRoom.w - 2) * TILE_SIZE,
        y: (puzzleRoom.y + 1) * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        activated: false,
        targetId: 'PUZZLE_DOOR_4',
      };

      plates.push(plate1, plate2);

      // Create 2 pushable boxes
      const box1: Box = {
        id: uuid(),
        x: (puzzleRoom.x + 2) * TILE_SIZE,
        y: (puzzleRoom.y + puzzleRoom.h - 2) * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        targetX: (puzzleRoom.x + 2) * TILE_SIZE,
        targetY: (puzzleRoom.y + puzzleRoom.h - 2) * TILE_SIZE,
        isMoving: false,
      };
      const box2: Box = {
        id: uuid(),
        x: (puzzleRoom.x + puzzleRoom.w - 3) * TILE_SIZE,
        y: (puzzleRoom.y + puzzleRoom.h - 2) * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        targetX: (puzzleRoom.x + puzzleRoom.w - 3) * TILE_SIZE,
        targetY: (puzzleRoom.y + puzzleRoom.h - 2) * TILE_SIZE,
        isMoving: false,
      };

      boxes.push(box1, box2);

      // Create a puzzle door blocking the room output
      doors.push({
        id: 'PUZZLE_DOOR_4',
        x: (puzzleRoom.x + Math.floor(puzzleRoom.w / 2)) * TILE_SIZE,
        y: (puzzleRoom.y + puzzleRoom.h) * TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        locked: true,
        opened: false,
        isBossDoor: false,
        type: 'HORIZONTAL',
      });
    }
  }

  // ============================================
  // SPAWN ENEMIES BASED ON FLOOR DIFFICULTY
  // ============================================
  rooms.forEach((room, rIdx) => {
    // Skip spawn room and shop room
    if (rIdx !== 0 && room !== shopRoom) {
      const isPuzzleRoom = (floorNum === 4 && room === rooms[3]);
      const spawnCount = isPuzzleRoom ? 1 : randRange(1, 3);

      for (let k = 0; k < spawnCount; k++) {
        const ex = randRange(room.x + 1, room.x + room.w - 2);
        const ey = randRange(room.y + 1, room.y + room.h - 2);

        // Determine Enemy Type
        let type: EnemyType = 'SLIME';
        let health = 30;
        let speed = 1.0;
        let damage = 8;
        let defense = 1;
        let name = 'Dungeon Slime';

        const enemyRoll = Math.random();
        if (floorNum === 2) {
          if (enemyRoll < 0.6) {
            type = 'SLIME';
          } else {
            type = 'BAT';
            name = 'Cave Bat';
            health = 20;
            speed = 1.8;
            damage = 5;
            defense = 0;
          }
        } else if (floorNum === 3) {
          if (enemyRoll < 0.35) {
            type = 'SLIME';
          } else if (enemyRoll < 0.7) {
            type = 'BAT';
            name = 'Screeching Bat';
            health = 25;
            speed = 2.0;
            damage = 6;
          } else {
            type = 'SKELETON';
            name = 'Skeleton Warrior';
            health = 50;
            speed = 1.2;
            damage = 12;
            defense = 3;
          }
        } else if (floorNum >= 4) {
          if (enemyRoll < 0.2) {
            type = 'SLIME';
          } else if (enemyRoll < 0.4) {
            type = 'BAT';
            name = 'Vampire Bat';
            health = 35;
            speed = 2.2;
            damage = 8;
          } else if (enemyRoll < 0.75) {
            type = 'SKELETON';
            name = 'Armored Skeleton';
            health = 65;
            speed = 1.3;
            damage = 14;
            defense = 5;
          } else {
            type = 'ARCHER';
            name = 'Skeleton Archer';
            health = 40;
            speed = 1.4;
            damage = 10;
            defense = 2;
          }
        }

        enemies.push({
          id: uuid(),
          type,
          name,
          x: ex * TILE_SIZE + 8,
          y: ey * TILE_SIZE + 8,
          width: 32,
          height: 32,
          health,
          maxHealth: health,
          speed,
          damage,
          defense,
          state: 'PATROL',
          patrolStartX: (ex - 1) * TILE_SIZE + 24,
          patrolStartY: ey * TILE_SIZE + 24,
          patrolTargetX: (ex + 1) * TILE_SIZE + 24,
          patrolTargetY: ey * TILE_SIZE + 24,
          patrolTimer: 0,
          lastAttackTime: 0,
          attackCooldown: type === 'ARCHER' ? 2500 : 1500,
          hurtTimer: 0,
          knockbackX: 0,
          knockbackY: 0,
          direction: 1,
          animFrame: 0,
          animTimer: 0,
          shootCooldown: type === 'ARCHER' ? 2000 : undefined,
        });
      }
    }
  });

  // Place decorative torches along room top walls
  rooms.forEach((room) => {
    // Place a torch on the top wall of each room
    const tx = room.x + Math.floor(room.w / 2);
    const ty = room.y - 1;
    torches.push({
      id: uuid(),
      x: tx * TILE_SIZE + 24,
      y: ty * TILE_SIZE + 40, // offset down slightly to align nicely on wall sprite
      flickerOffset: Math.random() * 100,
    });
  });

  return {
    floor: floorNum,
    tiles,
    width,
    height,
    spawnX,
    spawnY,
    exitX,
    exitY,
    portalActivated: true, // Portal on normal floors are active once unlocked
    chests,
    enemies,
    traps,
    boxes,
    plates,
    switches,
    doors,
    npcs,
    torches,
    shopItems,
  };
}
