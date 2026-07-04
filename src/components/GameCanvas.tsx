import React, { useRef, useEffect, useState } from 'react';
import {
  PlayerStats,
  LevelData,
  Enemy,
  Chest,
  Door,
  Box,
  PressurePlate,
  Trap,
  Particle,
  FloatingText,
  Projectile,
  NPC,
  InventoryItem,
  Weapon,
  Armor
} from '../types';
import { SpriteSheetGenerator } from '../sprites';
import { sounds } from '../sound';

// Helper utilities
function uuid(): string {
  return Math.random().toString(36).substring(2, 9);
}

function randRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

interface GameCanvasProps {
  playerStats: PlayerStats;
  levelData: LevelData;
  isPaused: boolean;
  onUpdateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onLevelComplete: () => void;
  onPlayerDeath: (stats: { enemiesKilled: number; coinsCollected: number; treasuresFound: number; time: number }) => void;
  onOpenShop: (npcs: NPC) => void;
  onShowDialogue: (npc: NPC) => void;
  timePlayed: number;
  setTimePlayed: React.Dispatch<React.SetStateAction<number>>;
  enemiesKilled: number;
  setEnemiesKilled: React.Dispatch<React.SetStateAction<number>>;
  treasuresFound: number;
  setTreasuresFound: React.Dispatch<React.SetStateAction<number>>;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  playerStats,
  levelData,
  isPaused,
  onUpdateStats,
  onLevelComplete,
  onPlayerDeath,
  onOpenShop,
  onShowDialogue,
  timePlayed,
  setTimePlayed,
  enemiesKilled,
  setEnemiesKilled,
  treasuresFound,
  setTreasuresFound,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Core internal coordinate systems
  const playerX = useRef<number>(levelData.spawnX);
  const playerY = useRef<number>(levelData.spawnY);
  const playerW = 32;
  const playerH = 32;
  const playerDir = useRef<1 | -1>(1);

  // Movement & Animation States
  const playerAnimState = useRef<'IDLE' | 'WALK' | 'ATTACK' | 'HURT' | 'DEAD'>('IDLE');
  const playerAnimFrame = useRef<number>(0);
  const playerAnimTimer = useRef<number>(0);
  const playerAttackTimer = useRef<number>(0);
  const playerHurtTimer = useRef<number>(0);
  const playerKnockbackX = useRef<number>(0);
  const playerKnockbackY = useRef<number>(0);

  // Keyboard States
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Level Entities (make mutable references for smooth physics loop)
  const enemies = useRef<Enemy[]>([...levelData.enemies]);
  const chests = useRef<Chest[]>([...levelData.chests]);
  const doors = useRef<Door[]>([...levelData.doors]);
  const boxes = useRef<Box[]>([...levelData.boxes]);
  const plates = useRef<PressurePlate[]>([...levelData.plates]);
  const traps = useRef<Trap[]>([...levelData.traps]);
  const npcs = useRef<NPC[]>([...levelData.npcs]);
  const projectiles = useRef<Projectile[]>([]);

  // Visual Effects
  const particles = useRef<Particle[]>([]);
  const floatingTexts = useRef<FloatingText[]>([]);
  const cameraX = useRef<number>(levelData.spawnX);
  const cameraY = useRef<number>(levelData.spawnY);
  const screenShake = useRef<number>(0);

  // Time tracker for ticking
  const lastTime = useRef<number>(0);

  // Sync references when levelData changes
  useEffect(() => {
    playerX.current = levelData.spawnX;
    playerY.current = levelData.spawnY;
    enemies.current = [...levelData.enemies];
    chests.current = [...levelData.chests];
    doors.current = [...levelData.doors];
    boxes.current = [...levelData.boxes];
    plates.current = [...levelData.plates];
    traps.current = [...levelData.traps];
    npcs.current = [...levelData.npcs];
    projectiles.current = [];
    particles.current = [];
    floatingTexts.current = [];
    cameraX.current = levelData.spawnX;
    cameraY.current = levelData.spawnY;
    playerAnimState.current = 'IDLE';
    playerAnimFrame.current = 0;
  }, [levelData]);

  // Handle keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const code = e.code;
      keysPressed.current[key] = true;
      keysPressed.current[code] = true;

      if (isPaused) return;

      // Quick hotkey handlers (non-repeating triggers)
      if (e.key === 'q' || e.key === 'Q') {
        // Potion
        drinkPotion();
      } else if (e.key === 'e' || e.key === 'E') {
        // Interact (Chest, Shop, NPC, Box push)
        interact();
      } else if (e.key === 'f' || e.key === 'F') {
        // Door unlock
        unlockDoor();
      } else if (e.key === ' ') {
        // Attack
        attack();
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const code = e.code;
      keysPressed.current[key] = false;
      keysPressed.current[code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [playerStats, isPaused]);

  // Game timer tracking
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setTimePlayed((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused, setTimePlayed]);

  // Actions
  const drinkPotion = () => {
    if (playerStats.health >= playerStats.maxHealth) {
      addFloatingText(playerX.current, playerY.current - 20, 'Health Full!', '#ffffff');
      return;
    }
    if (playerStats.potions > 0) {
      sounds.playPotion();
      onUpdateStats((prev) => {
        const nextHealth = Math.min(prev.health + 50, prev.maxHealth);
        return {
          ...prev,
          health: nextHealth,
          potions: prev.potions - 1,
        };
      });
      // Heal float text
      addFloatingText(playerX.current, playerY.current - 20, '+50 HP', '#5cff30');
      // Green heal spark particles
      spawnParticles(playerX.current, playerY.current, '#5cff30', 12, 'SPARK');
    } else {
      addFloatingText(playerX.current, playerY.current - 20, 'No Potions!', '#ff2c41');
    }
  };

  const attack = () => {
    if (playerAnimState.current === 'ATTACK' || playerHurtTimer.current > 0) return;

    sounds.playSwing();
    playerAnimState.current = 'ATTACK';
    playerAnimFrame.current = 0;
    playerAnimTimer.current = 0;
    playerAttackTimer.current = playerStats.activeWeapon.attackSpeed;

    // Check hit cone in front of player
    const weaponRange = 40;
    const damage = playerStats.attack;
    const critChance = playerStats.activeWeapon.criticalChance;
    const faceDir = playerDir.current;

    // Sword slash center box
    const slashX = playerX.current + faceDir * 24;
    const slashY = playerY.current;

    // Spawn slash particles
    spawnParticles(slashX, slashY, '#ffffff', 8, 'SPARK');

    enemies.current.forEach((enemy) => {
      if (enemy.health <= 0) return;

      // Distance checking
      const dx = enemy.x + enemy.width / 2 - playerX.current;
      const dy = enemy.y + enemy.height / 2 - playerY.current;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Verify enemy is in front direction
      const isCorrectDirection = faceDir === 1 ? dx > -10 : dx < 10;

      if (distance < weaponRange + 15 && isCorrectDirection) {
        // Roll crit
        const isCrit = Math.random() < critChance;
        const rawDamage = isCrit ? damage * 2.0 : damage;
        const finalDamage = Math.max(Math.floor(rawDamage - enemy.defense), 1);

        enemy.health -= finalDamage;
        enemy.hurtTimer = 10; // flash frame duration

        // Knockback away from player
        const angle = Math.atan2(enemy.y - playerY.current, enemy.x - playerX.current);
        enemy.knockbackX = Math.cos(angle) * 8;
        enemy.knockbackY = Math.sin(angle) * 8;

        sounds.playEnemyHit();
        screenShake.current = isCrit ? 8 : 4;

        // Visual feedback
        addFloatingText(
          enemy.x + enemy.width / 2,
          enemy.y,
          isCrit ? `${finalDamage}! CRIT` : `${finalDamage}`,
          isCrit ? '#ffc825' : '#ff2c41',
          isCrit ? 14 : 11,
          isCrit
        );

        spawnParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff2c41', 8, 'BLOOD');

        // Check death
        if (enemy.health <= 0) {
          sounds.playExplosion();
          setEnemiesKilled((k) => k + 1);

          // Spawn reward coins / potion
          const coinCount = randRange(3, 8);
          for (let c = 0; c < coinCount; c++) {
            setTimeout(() => {
              onUpdateStats((prev) => ({ ...prev, coins: prev.coins + 1 }));
              sounds.playCoin();
              // Spawn coin sparkle floating at enemy death spot
              addFloatingText(enemy.x + randRange(-10, 10), enemy.y + randRange(-10, 10), '+1 Coin', '#ffc825', 9);
            }, c * 100);
          }

          if (enemy.type === 'BOSS') {
            // Summon portal active!
            levelData.portalActivated = true;
            // Spawn mega chests in the boss center!
            chests.current.push({
              id: uuid(),
              x: levelData.exitX - 12,
              y: levelData.exitY + 60,
              width: 24,
              height: 24,
              opened: false,
              locked: false,
              rewardType: 'GEM',
              rewardItem: {
                id: uuid(),
                type: 'GEM',
                name: 'King\'s Ruby Gem',
                description: 'A valuable ruby from the King\'s Crown. Escape to claim victory!',
                quantity: 1,
              }
            });
            sounds.playBossScream();
            sounds.startMusic('VICTORY');
            addFloatingText(enemy.x, enemy.y - 30, 'BOSS SLAIN!', '#ffc825', 18, true);
          }
        }
      }
    });
  };

  const interact = () => {
    // Check nearest Chest or NPC
    const range = 45;

    // 1. NPC interactions
    let foundNpc = false;
    npcs.current.forEach((npc) => {
      const dx = npc.x + npc.width / 2 - playerX.current;
      const dy = npc.y + npc.height / 2 - playerY.current;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < range) {
        foundNpc = true;
        sounds.playSwitch();
        if (npc.type === 'MERCHANT') {
          onOpenShop(npc);
        } else {
          onShowDialogue(npc);
        }
      }
    });
    if (foundNpc) return;

    // 2. Chests
    let foundChest = false;
    chests.current.forEach((chest) => {
      if (chest.opened) return;
      const dx = chest.x + chest.width / 2 - playerX.current;
      const dy = chest.y + chest.height / 2 - playerY.current;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < range) {
        foundChest = true;
        if (chest.locked) {
          addFloatingText(chest.x, chest.y - 15, 'Locked! Press F to Unlock', '#ffc825');
          sounds.playSynth({ frequencyStart: 250, frequencyEnd: 150, duration: 0.1, type: 'triangle' });
        } else {
          chest.opened = true;
          sounds.playChestOpen();
          setTreasuresFound((t) => t + 1);

          // Grant Reward
          const reward = chest.rewardItem;
          if (reward) {
            onUpdateStats((prev) => {
              // Add to inventory
              const existing = prev.inventory.find((i) => i.name === reward.name);
              let nextInv = [...prev.inventory];
              if (existing) {
                existing.quantity += reward.quantity;
              } else {
                nextInv.push({ ...reward });
              }

              let nextPotions = prev.potions;
              let nextKeys = prev.keys;
              let nextBombs = prev.bombs;

              if (reward.type === 'POTION') nextPotions += reward.quantity;
              if (reward.type === 'KEY') nextKeys += reward.quantity;
              if (reward.type === 'BOMB') nextBombs += reward.quantity;

              return {
                ...prev,
                inventory: nextInv,
                potions: nextPotions,
                keys: nextKeys,
                bombs: nextBombs,
              };
            });

            addFloatingText(chest.x, chest.y - 20, `Found: ${reward.name}!`, '#ffc825');
          }
        }
      }
    });
    if (foundChest) return;

    // 3. Moveable boxes push!
    const TILE_SIZE = 48;
    boxes.current.forEach((box) => {
      if (box.isMoving) return;
      const dx = box.x + box.width / 2 - playerX.current;
      const dy = box.y + box.height / 2 - playerY.current;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < range + 10) {
        // Push in the direction player is facing or walking
        let pushX = 0;
        let pushY = 0;

        if (Math.abs(dx) > Math.abs(dy)) {
          pushX = dx > 0 ? TILE_SIZE : -TILE_SIZE;
        } else {
          pushY = dy > 0 ? TILE_SIZE : -TILE_SIZE;
        }

        const targetX = box.x + pushX;
        const targetY = box.y + pushY;

        // Check wall collision for box
        const tx = Math.floor(targetX / TILE_SIZE);
        const ty = Math.floor(targetY / TILE_SIZE);

        if (
          tx >= 0 &&
          tx < levelData.width &&
          ty >= 0 &&
          ty < levelData.height &&
          levelData.tiles[ty][tx] === 0
        ) {
          // Verify no other box is there
          const boxBlocked = boxes.current.some(
            (b) => b !== box && Math.floor(b.x / TILE_SIZE) === tx && Math.floor(b.y / TILE_SIZE) === ty
          );

          if (!boxBlocked) {
            box.targetX = targetX;
            box.targetY = targetY;
            box.isMoving = true;
            sounds.playPressurePlate();
            spawnParticles(box.x + 24, box.y + 24, '#c8b496', 6, 'DUST');
          }
        }
      }
    });
  };

  const unlockDoor = () => {
    const range = 55;
    doors.current.forEach((door) => {
      if (!door.locked || door.opened) return;
      const dx = door.x + door.width / 2 - playerX.current;
      const dy = door.y + door.height / 2 - playerY.current;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < range) {
        if (door.isBossDoor) {
          // Requires boss key or boss killed
          const bossDead = !enemies.current.some((e) => e.type === 'BOSS' && e.health > 0);
          if (bossDead) {
            door.locked = false;
            door.opened = true;
            sounds.playUnlock();
            addFloatingText(door.x + 24, door.y, 'Lair Unlocked!', '#ffc825');
          } else {
            addFloatingText(door.x + 24, door.y, 'Defeat the Skeleton King first!', '#ff2c41');
          }
        } else {
          if (playerStats.keys > 0) {
            onUpdateStats((prev) => ({ ...prev, keys: prev.keys - 1 }));
            door.locked = false;
            door.opened = true;
            sounds.playUnlock();
            addFloatingText(door.x + 24, door.y, 'Door Unlocked!', '#5cff30');
          } else {
            addFloatingText(door.x + 24, door.y, 'Needs Dungeon Key!', '#ff2c41');
          }
        }
      }
    });

    // Also try unlocking locked chests
    chests.current.forEach((chest) => {
      if (!chest.locked || chest.opened) return;
      const dx = chest.x + chest.width / 2 - playerX.current;
      const dy = chest.y + chest.height / 2 - playerY.current;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < range) {
        if (playerStats.keys > 0) {
          onUpdateStats((prev) => ({ ...prev, keys: prev.keys - 1 }));
          chest.locked = false;
          chest.opened = true;
          sounds.playChestOpen();
          setTreasuresFound((t) => t + 1);

          const reward = chest.rewardItem;
          if (reward) {
            onUpdateStats((prev) => {
              const existing = prev.inventory.find((i) => i.name === reward.name);
              let nextInv = [...prev.inventory];
              if (existing) {
                existing.quantity += reward.quantity;
              } else {
                nextInv.push({ ...reward });
              }
              return {
                ...prev,
                inventory: nextInv,
                potions: reward.type === 'POTION' ? prev.potions + reward.quantity : prev.potions,
                keys: reward.type === 'KEY' ? prev.keys + reward.quantity : prev.keys,
                bombs: reward.type === 'BOMB' ? prev.bombs + reward.quantity : prev.bombs,
              };
            });
            addFloatingText(chest.x, chest.y - 20, `Unlocks: ${reward.name}!`, '#ffc825');
          }
        } else {
          addFloatingText(chest.x, chest.y - 15, 'Need Key to Unlock!', '#ff2c41');
        }
      }
    });
  };

  // Helper particles
  const spawnParticles = (x: number, y: number, color: string, count: number, type: Particle['type']) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2 + 1;
      particles.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: type === 'BLOOD' ? randRange(2, 4) : randRange(1, 3),
        alpha: 1.0,
        life: 0,
        maxLife: randRange(20, 45),
        type,
      });
    }
  };

  const addFloatingText = (
    x: number,
    y: number,
    text: string,
    color: string,
    size: number = 10,
    isCritical: boolean = false
  ) => {
    floatingTexts.current.push({
      id: uuid(),
      x,
      y,
      text,
      color,
      size,
      alpha: 1.0,
      life: 0,
      maxLife: 50,
      isCritical,
    });
  };

  // Physics & Mechanics ticks
  useEffect(() => {
    let animationId: number;

    const gameTick = (timestamp: number) => {
      if (!lastTime.current) lastTime.current = timestamp;
      const delta = timestamp - lastTime.current;
      lastTime.current = timestamp;

      if (!isPaused && canvasRef.current) {
        updatePhysics(delta);
        renderGame();
      }

      animationId = requestAnimationFrame(gameTick);
    };

    animationId = requestAnimationFrame(gameTick);
    return () => cancelAnimationFrame(animationId);
  }, [playerStats, isPaused, levelData]);

  const updatePhysics = (delta: number) => {
    const TILE_SIZE = 48;

    // ============================================
    // PLAYER MOVEMENT & COLLISION
    // ============================================
    if (playerStats.health > 0) {
      let dx = 0;
      let dy = 0;

      if (keysPressed.current['W'] || keysPressed.current['ARROWUP']) dy = -1;
      if (keysPressed.current['S'] || keysPressed.current['ARROWDOWN']) dy = 1;
      if (keysPressed.current['A'] || keysPressed.current['ARROWLEFT']) dx = -1;
      if (keysPressed.current['D'] || keysPressed.current['ARROWRIGHT']) dx = 1;

      // Handle running state
      if (dx !== 0 || dy !== 0) {
        playerAnimState.current = 'WALK';
        if (dx !== 0) {
          playerDir.current = dx > 0 ? 1 : -1;
        }

        // Apply Player Speed
        const diagonalFactor = dx !== 0 && dy !== 0 ? 0.7071 : 1;
        const currentSpeed = playerStats.speed * diagonalFactor;

        // Try moving X
        const nextX = playerX.current + dx * currentSpeed + playerKnockbackX.current;
        if (!checkTileCollision(nextX, playerY.current, playerW, playerH)) {
          playerX.current = nextX;
        }

        // Try moving Y
        const nextY = playerY.current + dy * currentSpeed + playerKnockbackY.current;
        if (!checkTileCollision(playerX.current, nextY, playerW, playerH)) {
          playerY.current = nextY;
        }

        // Emit foot dust particles
        if (Math.random() < 0.15) {
          sounds.playWalk();
          spawnParticles(playerX.current, playerY.current + 12, '#626775', 2, 'DUST');
        }
      } else {
        if (playerAnimState.current === 'WALK') {
          playerAnimState.current = 'IDLE';
        }
      }

      // De-escalate active animations
      if (playerAnimState.current === 'ATTACK') {
        playerAttackTimer.current -= delta;
        if (playerAttackTimer.current <= 0) {
          playerAnimState.current = 'IDLE';
        }
      }

      // Handle knockbacks
      playerKnockbackX.current *= 0.8;
      playerKnockbackY.current *= 0.8;
      if (Math.abs(playerKnockbackX.current) < 0.1) playerKnockbackX.current = 0;
      if (Math.abs(playerKnockbackY.current) < 0.1) playerKnockbackY.current = 0;

      // Check exit portal trigger
      const eDx = levelData.exitX - playerX.current;
      const eDy = levelData.exitY - playerY.current;
      const portalDist = Math.sqrt(eDx * eDx + eDy * eDy);

      if (portalDist < 30 && levelData.portalActivated) {
        onLevelComplete();
      }
    } else {
      playerAnimState.current = 'DEAD';
    }

    // ============================================
    // BOX PHYSICS & INTERPOLATION
    // ============================================
    boxes.current.forEach((box) => {
      if (box.isMoving) {
        const step = 2.5;
        const dx = box.targetX - box.x;
        const dy = box.targetY - box.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist <= step) {
          box.x = box.targetX;
          box.y = box.targetY;
          box.isMoving = false;
          sounds.playSwitch();
          // Spawn dust particles
          spawnParticles(box.x + 24, box.y + 24, '#c8b496', 8, 'DUST');
        } else {
          box.x += (dx / dist) * step;
          box.y += (dy / dist) * step;
        }
      }
    });

    // ============================================
    // PUZZLE PRESSURE PLATE TRIGGERS
    // ============================================
    plates.current.forEach((plate) => {
      // Check if Player or any Box is over this plate
      const px = plate.x + TILE_SIZE / 2;
      const py = plate.y + TILE_SIZE / 2;

      let isPressed = false;

      // Check player
      const pDx = playerX.current - px;
      const pDy = playerY.current - py;
      if (Math.abs(pDx) < 22 && Math.abs(pDy) < 22) {
        isPressed = true;
      }

      // Check boxes
      boxes.current.forEach((box) => {
        const bDx = box.x + 24 - px;
        const bDy = box.y + 24 - py;
        if (Math.abs(bDx) < 8 && Math.abs(bDy) < 8) {
          isPressed = true;
        }
      });

      if (isPressed && !plate.activated) {
        plate.activated = true;
        sounds.playPressurePlate();
        addFloatingText(plate.x + 24, plate.y, 'CLICK!', '#5cff30');
        spawnParticles(plate.x + 24, plate.y + 24, '#ffc825', 5, 'SPARK');

        // Check if all plates in level are activated to unlock door
        const allActive = plates.current.every((p) => p.activated);
        if (allActive) {
          doors.current.forEach((door) => {
            if (door.id === plate.targetId) {
              door.locked = false;
              door.opened = true;
              sounds.playUnlock();
              addFloatingText(door.x + 24, door.y, 'Chamber Opened!', '#5cff30');
            }
          });
        }
      } else if (!isPressed && plate.activated) {
        plate.activated = false;
        sounds.playPressurePlate();
        // Check if door needs to close/lock again
        const allActive = plates.current.every((p) => p.activated);
        if (!allActive) {
          doors.current.forEach((door) => {
            if (door.id === plate.targetId) {
              door.locked = true;
              door.opened = false;
              addFloatingText(door.x + 24, door.y, 'Chamber Locked!', '#ff2c41');
            }
          });
        }
      }
    });

    // ============================================
    // TRAP PHYSICS
    // ============================================
    traps.current.forEach((trap) => {
      trap.timer -= delta;
      if (trap.timer <= 0) {
        trap.timer = trap.cooldown;
        trap.state = trap.state === 'IDLE' ? 'ACTIVE' : 'IDLE';

        if (trap.state === 'ACTIVE' && trap.type === 'SPIKE') {
          // Play low click
          sounds.playSynth({ frequencyStart: 300, frequencyEnd: 100, duration: 0.15, type: 'sawtooth', volume: 0.1 });
        }
      }

      // Deal damage to player if standing on active trap
      if (trap.state === 'ACTIVE') {
        const dx = playerX.current - (trap.x + TILE_SIZE / 2);
        const dy = playerY.current - (trap.y + TILE_SIZE / 2);
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20 && playerStats.health > 0) {
          damagePlayer(trap.damage);
        }
      }
    });

    // ============================================
    // ENEMY AI PHYSICS
    // ============================================
    enemies.current.forEach((enemy) => {
      if (enemy.health <= 0) return;

      // Cool hurt timers
      if (enemy.hurtTimer > 0) enemy.hurtTimer--;

      // Distance to Player
      const dx = playerX.current - enemy.x - enemy.width / 2;
      const dy = playerY.current - enemy.y - enemy.height / 2;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Patrol / Chase state transitions
      const visionRange = enemy.type === 'BOSS' ? 350 : 200;

      if (distance < visionRange && playerStats.health > 0) {
        enemy.state = 'CHASE';
      } else {
        enemy.state = 'PATROL';
      }

      // Enemy logic
      if (enemy.state === 'CHASE') {
        // Move towards player
        let mx = dx / distance;
        let my = dy / distance;

        // Skeletons try to get close, Archers try to stand at 140px range
        if (enemy.type === 'ARCHER') {
          if (distance < 130) {
            // Backup!
            mx = -mx;
            my = -my;
          } else if (distance > 180) {
            // Approach
          } else {
            // Rest and shoot
            mx = 0;
            my = 0;
          }
        }

        const exSpeed = enemy.speed + (enemy.type === 'BOSS' && enemy.health < 200 ? 0.4 : 0); // Boss speedup in phase 2

        const nextEx = enemy.x + mx * exSpeed + enemy.knockbackX;
        if (!checkTileCollision(nextEx, enemy.y, enemy.width, enemy.height, true)) {
          enemy.x = nextEx;
        }

        const nextEy = enemy.y + my * exSpeed + enemy.knockbackY;
        if (!checkTileCollision(enemy.x, nextEy, enemy.width, enemy.height, true)) {
          enemy.y = nextEy;
        }

        if (mx !== 0) {
          enemy.direction = mx > 0 ? 1 : -1;
        }

        // Skeletons / Slimes melee attacks
        if (enemy.type !== 'ARCHER') {
          const attackReach = enemy.type === 'BOSS' ? 55 : 30;
          if (distance < attackReach) {
            const now = timestamp();
            if (now - enemy.lastAttackTime > enemy.attackCooldown) {
              enemy.lastAttackTime = now;
              if (enemy.type === 'BOSS') {
                sounds.playBossSlam();
                screenShake.current = 15;
                spawnParticles(enemy.x + 32, enemy.y + 48, '#705030', 15, 'DUST');
                damagePlayer(enemy.damage * 1.5); // high boss damage
              } else {
                damagePlayer(enemy.damage);
              }
            }
          }
        } else {
          // Archers shoot arrows!
          if (enemy.shootCooldown !== undefined) {
            enemy.shootCooldown -= delta;
            if (enemy.shootCooldown <= 0 && distance < 250) {
              enemy.shootCooldown = 2200; // Reset
              // Fire Arrow Projectile
              sounds.playSynth({ frequencyStart: 500, frequencyEnd: 200, duration: 0.15, type: 'triangle' });
              const angle = Math.atan2(dy, dx);
              projectiles.current.push({
                id: uuid(),
                x: enemy.x + 16,
                y: enemy.y + 16,
                vx: Math.cos(angle) * 3.5,
                vy: Math.sin(angle) * 3.5,
                radius: 4,
                damage: enemy.damage,
                fromPlayer: false,
                type: 'ARROW',
                life: 3000,
              });
            }
          }
        }

        // Boss Special Abilities
        if (enemy.type === 'BOSS' && enemy.summonTimer !== undefined) {
          enemy.summonTimer += delta;
          if (enemy.summonTimer > 7000) {
            enemy.summonTimer = 0;
            // Summon 2 Slimes!
            sounds.playBossScream();
            sounds.playExplosion();
            screenShake.current = 8;
            addFloatingText(enemy.x + 32, enemy.y - 10, 'RISE MY SLIMES!', '#ff5cd4', 11, true);

            for (let i = 0; i < 2; i++) {
              enemies.current.push({
                id: uuid(),
                type: 'SLIME',
                name: 'Summoned Slime',
                x: enemy.x + (i === 0 ? -60 : 60),
                y: enemy.y + 50,
                width: 32,
                height: 32,
                health: 20,
                maxHealth: 20,
                speed: 1.2,
                damage: 6,
                defense: 0,
                state: 'CHASE',
                patrolStartX: enemy.x,
                patrolStartY: enemy.y,
                patrolTargetX: enemy.x,
                patrolTargetY: enemy.y,
                patrolTimer: 0,
                lastAttackTime: 0,
                attackCooldown: 1500,
                hurtTimer: 0,
                knockbackX: 0,
                knockbackY: 0,
                direction: 1,
                animFrame: 0,
                animTimer: 0,
              });
            }
          }
        }
      } else {
        // Patrol behavior
        enemy.patrolTimer -= delta;
        if (enemy.patrolTimer <= 0) {
          enemy.patrolTimer = randRange(2000, 4000);
          // Toggle patrol direction
          const destX = enemy.x === enemy.patrolStartX ? enemy.patrolTargetX : enemy.patrolStartX;
          const destY = enemy.y === enemy.patrolStartY ? enemy.patrolTargetY : enemy.patrolStartY;

          enemy.patrolTargetX = destX;
          enemy.patrolTargetY = destY;
        }

        const angle = Math.atan2(enemy.patrolTargetY - enemy.y, enemy.patrolTargetX - enemy.x);
        const dist = Math.sqrt(
          Math.pow(enemy.patrolTargetX - enemy.x, 2) + Math.pow(enemy.patrolTargetY - enemy.y, 2)
        );

        if (dist > 5) {
          const mx = Math.cos(angle);
          const my = Math.sin(angle);
          enemy.x += mx * (enemy.speed * 0.5);
          enemy.y += my * (enemy.speed * 0.5);
          enemy.direction = mx > 0 ? 1 : -1;
        }
      }

      // Enemy knockback reduction
      enemy.knockbackX *= 0.8;
      enemy.knockbackY *= 0.8;
    });

    // ============================================
    // PROJECTILES PHYSICS
    // ============================================
    projectiles.current.forEach((proj, idx) => {
      proj.x += proj.vx;
      proj.y += proj.vy;
      proj.life -= delta;

      // Wall collision
      const tx = Math.floor(proj.x / TILE_SIZE);
      const ty = Math.floor(proj.y / TILE_SIZE);

      let hitWall = false;
      if (
        tx < 0 ||
        tx >= levelData.width ||
        ty < 0 ||
        ty >= levelData.height ||
        levelData.tiles[ty][tx] === 1
      ) {
        hitWall = true;
      }

      // Check player collision
      const dx = playerX.current - proj.x;
      const dy = playerY.current - proj.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 18 && !proj.fromPlayer && playerStats.health > 0) {
        damagePlayer(proj.damage);
        projectiles.current.splice(idx, 1);
        spawnParticles(proj.x, proj.y, '#ff2c41', 4, 'BLOOD');
      } else if (hitWall || proj.life <= 0) {
        projectiles.current.splice(idx, 1);
        // sparks
        spawnParticles(proj.x, proj.y, '#c8b496', 3, 'SPARK');
      }
    });

    // ============================================
    // EFFECTS UPDATE (PARTICLES & FLOATS)
    // ============================================
    particles.current.forEach((part, idx) => {
      part.x += part.vx;
      part.y += part.vy;
      part.life += 1;
      part.alpha = 1.0 - part.life / part.maxLife;

      if (part.life >= part.maxLife) {
        particles.current.splice(idx, 1);
      }
    });

    floatingTexts.current.forEach((text, idx) => {
      text.y -= 0.5; // Drift up
      text.life += 1;
      text.alpha = 1.0 - text.life / text.maxLife;

      if (text.life >= text.maxLife) {
        floatingTexts.current.splice(idx, 1);
      }
    });

    // Handle screen shake decay
    if (screenShake.current > 0) {
      screenShake.current *= 0.85;
      if (screenShake.current < 0.2) screenShake.current = 0;
    }
  };

  const checkTileCollision = (x: number, y: number, w: number, h: number, isEnemy = false): boolean => {
    const TILE_SIZE = 48;
    const padding = 6;

    // Check 4 bounding corners of the entity
    const corners = [
      { x: x - w / 2 + padding, y: y - h / 2 + padding },
      { x: x + w / 2 - padding, y: y - h / 2 + padding },
      { x: x - w / 2 + padding, y: y + h / 2 - padding },
      { x: x + w / 2 - padding, y: y + h / 2 - padding },
    ];

    for (const pt of corners) {
      const tx = Math.floor(pt.x / TILE_SIZE);
      const ty = Math.floor(pt.y / TILE_SIZE);

      if (tx < 0 || tx >= levelData.width || ty < 0 || ty >= levelData.height) {
        return true;
      }

      // 1. Wall blocks
      if (levelData.tiles[ty][tx] === 1) {
        return true;
      }

      // 2. Door collisions
      for (const door of doors.current) {
        if (!door.opened) {
          const dTx = Math.floor(door.x / TILE_SIZE);
          const dTy = Math.floor(door.y / TILE_SIZE);

          if (door.type === 'HORIZONTAL') {
            // horizontal double-wide door
            if (ty === dTy && (tx === dTx || tx === dTx + 1)) return true;
          } else {
            if (tx === dTx && ty === dTy) return true;
          }
        }
      }

      // 3. Moveable Box collision for player/enemies
      for (const box of boxes.current) {
        const bTx = Math.floor(box.x / TILE_SIZE);
        const bTy = Math.floor(box.y / TILE_SIZE);
        if (tx === bTx && ty === bTy) return true;
      }
    }

    return false;
  };

  const damagePlayer = (dmg: number) => {
    if (playerStats.health <= 0 || playerHurtTimer.current > 0) return;

    sounds.playPlayerDamage();
    playerHurtTimer.current = 20; // damage flash frames
    screenShake.current = 10;

    const finalDamage = Math.max(Math.floor(dmg - playerStats.activeArmor.defense), 1);

    onUpdateStats((prev) => {
      const nextHealth = Math.max(prev.health - finalDamage, 0);
      if (nextHealth <= 0) {
        // Player Died!
        setTimeout(() => {
          onPlayerDeath({
            enemiesKilled,
            coinsCollected: prev.coins,
            treasuresFound,
            time: timePlayed,
          });
        }, 1200);
      }
      return {
        ...prev,
        health: nextHealth,
      };
    });

    // Floating text feedback
    addFloatingText(playerX.current, playerY.current - 20, `-${finalDamage} HP`, '#ff2c41', 12, true);
    spawnParticles(playerX.current, playerY.current, '#ff2c41', 10, 'BLOOD');
  };

  const timestamp = () => new Date().getTime();

  // ============================================
  // RENDER GRAPHICS ONTO CANVAS
  // ============================================
  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    // 1. Resize canvas smoothly
    const dW = canvas.parentElement?.clientWidth || 960;
    const dH = (dW * 9) / 16;
    canvas.width = dW;
    canvas.height = dH;

    // We'll draw at a native pixel resolution 640x360 then stretch!
    const virtualW = 640;
    const virtualH = 360;

    const bufferCanvas = document.createElement('canvas');
    bufferCanvas.width = virtualW;
    bufferCanvas.height = virtualH;
    const bCtx = bufferCanvas.getContext('2d')!;
    bCtx.imageSmoothingEnabled = false;

    // Center camera on player with smooth lag
    const camTargetX = playerX.current - virtualW / 2;
    const camTargetY = playerY.current - virtualH / 2;

    cameraX.current += (camTargetX - cameraX.current) * 0.08;
    cameraY.current += (camTargetY - cameraY.current) * 0.08;

    // Boundaries clamping
    const TILE_SIZE = 48;
    const mapW = levelData.width * TILE_SIZE;
    const mapH = levelData.height * TILE_SIZE;

    if (cameraX.current < 0) cameraX.current = 0;
    if (cameraY.current < 0) cameraY.current = 0;
    if (cameraX.current > mapW - virtualW) cameraX.current = mapW - virtualW;
    if (cameraY.current > mapH - virtualH) cameraY.current = mapH - virtualH;

    // Handle screen shake translation
    bCtx.save();
    if (screenShake.current > 0) {
      const shakeX = (Math.random() - 0.5) * screenShake.current;
      const shakeY = (Math.random() - 0.5) * screenShake.current;
      bCtx.translate(shakeX, shakeY);
    }

    // DRAW BASE TILES
    const startTx = Math.max(Math.floor(cameraX.current / TILE_SIZE), 0);
    const startTy = Math.max(Math.floor(cameraY.current / TILE_SIZE), 0);
    const endTx = Math.min(Math.floor((cameraX.current + virtualW) / TILE_SIZE) + 1, levelData.width);
    const endTy = Math.min(Math.floor((cameraY.current + virtualH) / TILE_SIZE) + 1, levelData.height);

    for (let ty = startTy; ty < endTy; ty++) {
      for (let tx = startTx; tx < endTx; tx++) {
        const xPos = tx * TILE_SIZE - cameraX.current;
        const yPos = ty * TILE_SIZE - cameraY.current;

        const tileType = levelData.tiles[ty][tx];
        if (tileType === 0) {
          // Floor
          bCtx.drawImage(SpriteSheetGenerator.get('FLOOR'), xPos, yPos, TILE_SIZE, TILE_SIZE);
        } else {
          // Wall
          bCtx.drawImage(SpriteSheetGenerator.get('WALL'), xPos, yPos, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // DRAW PUZZLE PRESSURE PLATES
    plates.current.forEach((plate) => {
      const px = plate.x - cameraX.current;
      const py = plate.y - cameraY.current;
      const sprite = SpriteSheetGenerator.get(
        plate.activated ? 'PRESSURE_PLATE_DOWN' : 'PRESSURE_PLATE_UP'
      );
      bCtx.drawImage(sprite, px, py, TILE_SIZE, TILE_SIZE);
    });

    // DRAW TRAPS
    traps.current.forEach((trap) => {
      const tx = trap.x - cameraX.current;
      const ty = trap.y - cameraY.current;
      if (trap.type === 'SPIKE') {
        const sprite = SpriteSheetGenerator.get(
          trap.state === 'ACTIVE' ? 'SPIKES_ACTIVE' : 'SPIKES_IDLE'
        );
        bCtx.drawImage(sprite, tx, ty, TILE_SIZE, TILE_SIZE);
      }
    });

    // DRAW EXIT PORTAL
    const exitXPos = levelData.exitX - cameraX.current - 24;
    const exitYPos = levelData.exitY - cameraY.current - 24;
    if (levelData.portalActivated) {
      bCtx.drawImage(SpriteSheetGenerator.get('PORTAL'), exitXPos, exitYPos, TILE_SIZE, TILE_SIZE);

      // Portal sparkles!
      if (Math.random() < 0.1) {
        particles.current.push({
          x: levelData.exitX + randRange(-12, 12),
          y: levelData.exitY + randRange(-12, 12),
          vx: (Math.random() - 0.5) * 0.5,
          vy: -Math.random() * 1.5 - 0.5,
          color: '#903aff',
          size: randRange(2, 4),
          alpha: 1.0,
          life: 0,
          maxLife: randRange(40, 60),
          type: 'PORTAL',
        });
      }
    }

    // DRAW DOORS
    doors.current.forEach((door) => {
      if (!door.opened) {
        const dx = door.x - cameraX.current;
        const dy = door.y - cameraY.current;
        const sprite = SpriteSheetGenerator.get('DOOR_HORIZONTAL_LOCKED');

        if (door.type === 'HORIZONTAL') {
          // double horizontal gate
          bCtx.drawImage(sprite, dx, dy, TILE_SIZE, TILE_SIZE);
          bCtx.drawImage(sprite, dx + TILE_SIZE, dy, TILE_SIZE, TILE_SIZE);
        } else {
          bCtx.drawImage(sprite, dx, dy, TILE_SIZE, TILE_SIZE);
        }
      } else {
        const dx = door.x - cameraX.current;
        const dy = door.y - cameraY.current;
        const sprite = SpriteSheetGenerator.get('DOOR_HORIZONTAL_OPEN');

        if (door.type === 'HORIZONTAL') {
          bCtx.drawImage(sprite, dx, dy, TILE_SIZE, TILE_SIZE);
          bCtx.drawImage(sprite, dx + TILE_SIZE, dy, TILE_SIZE, TILE_SIZE);
        } else {
          bCtx.drawImage(sprite, dx, dy, TILE_SIZE, TILE_SIZE);
        }
      }
    });

    // DRAW CHESTS
    chests.current.forEach((chest) => {
      const cx = chest.x - cameraX.current;
      const cy = chest.y - cameraY.current;
      const sprite = SpriteSheetGenerator.get(chest.opened ? 'CHEST_OPENED' : 'CHEST_CLOSED');
      bCtx.drawImage(sprite, cx, cy, TILE_SIZE, TILE_SIZE);
    });

    // DRAW BOXES
    boxes.current.forEach((box) => {
      const bx = box.x - cameraX.current;
      const by = box.y - cameraY.current;
      bCtx.drawImage(SpriteSheetGenerator.get('BOX'), bx, by, TILE_SIZE, TILE_SIZE);
    });

    // DRAW NPCs
    npcs.current.forEach((npc) => {
      const nx = npc.x - cameraX.current;
      const ny = npc.y - cameraY.current;
      const sprite = SpriteSheetGenerator.get(
        npc.type === 'MERCHANT' ? 'NPC_MERCHANT' : 'NPC_WIZARD'
      );
      bCtx.drawImage(sprite, nx, ny, TILE_SIZE, TILE_SIZE);

      // Draw floating indicator "E"
      const pDx = playerX.current - (npc.x + 16);
      const pDy = playerY.current - (npc.y + 16);
      if (Math.abs(pDx) < 55 && Math.abs(pDy) < 55) {
        bCtx.fillStyle = '#ffc825';
        bCtx.font = "8px 'Courier New'";
        bCtx.textAlign = 'center';
        bCtx.fillText('Press [E] to Talk', nx + 16, ny - 6);
      }
    });

    // DRAW ENEMIES
    enemies.current.forEach((enemy) => {
      if (enemy.health <= 0) return;

      const ex = enemy.x - cameraX.current;
      const ey = enemy.y - cameraY.current;

      // Handle hit flash red
      bCtx.save();
      if (enemy.hurtTimer > 0) {
        bCtx.filter = 'brightness(2.5) sepia(1) hue-rotate(-50deg) saturate(3)'; // flash bright red/orange
      }

      const spriteName = enemy.type === 'BOSS' ? 'BOSS_SKELETON_KING' : enemy.type;
      const sprite = SpriteSheetGenerator.get(spriteName);

      // Direction flip
      if (enemy.direction === -1) {
        bCtx.translate(ex + enemy.width, ey);
        bCtx.scale(-1, 1);
        bCtx.drawImage(sprite, 0, 0, enemy.width, enemy.height);
      } else {
        bCtx.drawImage(sprite, ex, ey, enemy.width, enemy.height);
      }
      bCtx.restore();

      // Enemy Health Bar
      if (enemy.health < enemy.maxHealth) {
        const barW = enemy.width - 4;
        const barH = 3;
        const bx = ex + 2;
        const by = ey - 6;

        bCtx.fillStyle = '#141013';
        bCtx.fillRect(bx, by, barW, barH);

        const healthRatio = enemy.health / enemy.maxHealth;
        bCtx.fillStyle = '#ff2c41';
        bCtx.fillRect(bx, by, barW * healthRatio, barH);
      }
    });

    // DRAW PROJECTILES
    projectiles.current.forEach((proj) => {
      const px = proj.x - cameraX.current;
      const py = proj.y - cameraY.current;

      bCtx.fillStyle = '#ff8426';
      bCtx.beginPath();
      bCtx.arc(px, py, proj.radius, 0, Math.PI * 2);
      bCtx.fill();
    });

    // DRAW PLAYER
    if (playerStats.health > 0) {
      const px = playerX.current - cameraX.current - 16;
      const py = playerY.current - cameraY.current - 16;

      bCtx.save();
      // Flash red if hurt
      if (playerHurtTimer.current > 0) {
        playerHurtTimer.current--;
        bCtx.filter = 'brightness(2.0) sepia(1) hue-rotate(-50deg) saturate(3)';
      }

      const stateSpriteMap = {
        IDLE: 'PLAYER_IDLE',
        WALK: 'PLAYER_WALK',
        ATTACK: 'PLAYER_ATTACK',
        HURT: 'PLAYER_HURT',
        DEAD: 'PLAYER_DEAD',
      };

      const sprite = SpriteSheetGenerator.get(stateSpriteMap[playerAnimState.current]);

      if (playerDir.current === -1) {
        bCtx.translate(px + 32, py);
        bCtx.scale(-1, 1);
        bCtx.drawImage(sprite, 0, 0, 32, 32);
      } else {
        bCtx.drawImage(sprite, px, py, 32, 32);
      }
      bCtx.restore();
    }

    // DRAW EFFECTS: PARTICLES
    particles.current.forEach((part) => {
      const px = part.x - cameraX.current;
      const py = part.y - cameraY.current;

      bCtx.fillStyle = part.color;
      bCtx.globalAlpha = part.alpha;
      bCtx.fillRect(px - part.size / 2, py - part.size / 2, part.size, part.size);
    });
    bCtx.globalAlpha = 1.0; // Reset

    // ============================================
    // ATMOSPHERIC DYNAMIC TORCH LIGHTING
    // ============================================
    // Overlay canvas to draw darkness mask
    const lightCanvas = document.createElement('canvas');
    lightCanvas.width = virtualW;
    lightCanvas.height = virtualH;
    const lCtx = lightCanvas.getContext('2d')!;

    // Fill pitch darkness
    lCtx.fillStyle = 'rgba(10, 8, 11, 0.82)'; // dark fantasy slate-violet shadows
    lCtx.fillRect(0, 0, virtualW, virtualH);

    // Carve light cones!
    lCtx.globalCompositeOperation = 'destination-out';

    // 1. Light around Player
    if (playerStats.health > 0) {
      const px = playerX.current - cameraX.current;
      const py = playerY.current - cameraY.current;

      const pRadius = 110 + Math.sin(timestamp() * 0.005) * 5; // Flicker
      const grad = lCtx.createRadialGradient(px, py, 5, px, py, pRadius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
      grad.addColorStop(0.3, 'rgba(0, 0, 0, 0.8)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(px, py, pRadius, 0, Math.PI * 2);
      lCtx.fill();
    }

    // 2. Light around Level Torches
    levelData.torches.forEach((torch) => {
      const tx = torch.x - cameraX.current;
      const ty = torch.y - cameraY.current;

      const tRadius = 80 + Math.sin(timestamp() * 0.01 + torch.flickerOffset) * 6;
      const grad = lCtx.createRadialGradient(tx, ty, 2, tx, ty, tRadius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
      grad.addColorStop(0.2, 'rgba(0, 0, 0, 0.7)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(tx, ty, tRadius, 0, Math.PI * 2);
      lCtx.fill();

      // Emit soft smoke / fire particles from torches
      if (Math.random() < 0.03) {
        particles.current.push({
          x: torch.x,
          y: torch.y - 12,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -Math.random() * 0.4 - 0.2,
          color: Math.random() < 0.5 ? '#ff8426' : '#ffe762',
          size: randRange(1, 2),
          alpha: 1.0,
          life: 0,
          maxLife: randRange(20, 35),
          type: 'FLAME',
        });
      }
    });

    // 3. Light around Glowing Portals
    if (levelData.portalActivated) {
      const px = levelData.exitX - cameraX.current;
      const py = levelData.exitY - cameraY.current;

      const grad = lCtx.createRadialGradient(px, py, 10, px, py, 95);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
      grad.addColorStop(0.4, 'rgba(0, 0, 0, 0.7)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(px, py, 95, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Draw the lighting mask on top of scene!
    bCtx.drawImage(lightCanvas, 0, 0);

    // DRAW FLOATING TEXTS OVER DARKNESS SO THEY GLOW & ARE HIGH-CONTRAST!
    floatingTexts.current.forEach((text) => {
      const tx = text.x - cameraX.current;
      const ty = text.y - cameraY.current;

      bCtx.save();
      bCtx.globalAlpha = text.alpha;
      bCtx.textAlign = 'center';

      // Drop shadow for ultimate legibility!
      bCtx.fillStyle = '#141013';
      bCtx.font = `${text.isCritical ? 'bold' : 'normal'} ${text.size}px 'Courier New'`;
      bCtx.fillText(text.text, tx + 1, ty + 1);

      // Main text
      bCtx.fillStyle = text.color;
      bCtx.fillText(text.text, tx, ty);
      bCtx.restore();
    });

    bCtx.restore(); // Undo camera translates / shakes

    // Stretch virtual low-res buffer onto responsive full canvas
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bufferCanvas, 0, 0, dW, dH);
  };

  return (
    <div className="relative w-full overflow-hidden border-4 border-amber-900 rounded-lg bg-zinc-950 shadow-2xl">
      <canvas
        ref={canvasRef}
        className="block w-full h-auto cursor-crosshair select-none"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
};
