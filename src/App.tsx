import React, { useState, useEffect } from 'react';
import {
  GameScreen,
  PlayerStats,
  LevelData,
  Settings,
  NPC,
  ShopItem,
  InventoryItem,
  Weapon,
  Armor
} from './types';
import { generateDungeonFloor, WEAPON_POOL, ARMOR_POOL } from './dungeon';
import { sounds } from './sound';
import { MainMenu } from './components/MainMenu';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';

const DEFAULT_SETTINGS: Settings = {
  musicVolume: 50,
  soundVolume: 60,
  fullscreen: false,
  language: 'EN',
};

const DEFAULT_PLAYER_STATS: PlayerStats = {
  health: 100,
  maxHealth: 100,
  attack: 15,
  defense: 5,
  speed: 2.2, // tiles/pixels per frame tick
  coins: 0,
  keys: 0,
  bombs: 1,
  potions: 1,
  activeWeapon: WEAPON_POOL[0] as Weapon,
  activeArmor: ARMOR_POOL[0] as Armor,
  inventory: [
    { ...WEAPON_POOL[0] },
    { ...ARMOR_POOL[0] },
    { id: 'start_pot', type: 'POTION', name: 'Health Potion', description: 'Restores 50 HP.', quantity: 1 }
  ] as InventoryItem[],
};

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hasSaveData, setHasSaveData] = useState<boolean>(false);

  // Core Orchestration States
  const [playerStats, setPlayerStats] = useState<PlayerStats>(DEFAULT_PLAYER_STATS);
  const [currentFloor, setCurrentFloor] = useState<number>(1);
  const [levelData, setLevelData] = useState<LevelData | null>(null);

  // Active overlays
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeShopNpc, setActiveShopNpc] = useState<NPC | null>(null);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [activeDialogueNpc, setActiveDialogueNpc] = useState<NPC | null>(null);

  // Run Score Trackers
  const [timePlayed, setTimePlayed] = useState<number>(0);
  const [enemiesKilled, setEnemiesKilled] = useState<number>(0);
  const [treasuresFound, setTreasuresFound] = useState<number>(0);

  // Notification Toast Banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Game over state cached summary
  const [gameOverStats, setGameOverStats] = useState<{
    enemiesKilled: number;
    coinsCollected: number;
    treasuresFound: number;
    time: number;
  } | null>(null);

  // Load settings & check save data on mount
  useEffect(() => {
    // 1. Settings
    const localSet = localStorage.getItem('PIXEL_DUNGEON_SETTINGS');
    if (localSet) {
      try {
        const parsed = JSON.parse(localSet);
        setSettings(parsed);
        sounds.setSettings(parsed);
      } catch (e) {}
    } else {
      sounds.setSettings(DEFAULT_SETTINGS);
    }

    // 2. Check Continue Save Data
    const localSave = localStorage.getItem('PIXEL_DUNGEON_SAVE_STATE');
    if (localSave) {
      setHasSaveData(true);
    }
  }, []);

  // Sync keyboard escape shortcut for pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && screen === 'GAME') {
        sounds.playSwitch();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const updateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    localStorage.setItem('PIXEL_DUNGEON_SETTINGS', JSON.stringify(newSettings));
  };

  const handleStartNewGame = () => {
    sounds.init();
    sounds.playChestOpen();

    // Reset scores & stats
    setPlayerStats(JSON.parse(JSON.stringify(DEFAULT_PLAYER_STATS)));
    setCurrentFloor(1);
    setTimePlayed(0);
    setEnemiesKilled(0);
    setTreasuresFound(0);

    // Load Floor 1 Level
    const firstFloor = generateDungeonFloor(1);
    setLevelData(firstFloor);

    // Toggle screen
    setIsPaused(false);
    setActiveShopNpc(null);
    setActiveDialogueNpc(null);
    setGameOverStats(null);
    setScreen('GAME');

    sounds.startMusic('DUNGEON');
    triggerToast('Floor 1 Tutorial: Escape the dungeon!');
  };

  const handleContinueGame = () => {
    const localSave = localStorage.getItem('PIXEL_DUNGEON_SAVE_STATE');
    if (!localSave) return;

    try {
      sounds.init();
      sounds.playUnlock();

      const save = JSON.parse(localSave);

      // Load save elements
      setPlayerStats(save.playerStats);
      setCurrentFloor(save.floor);
      setTimePlayed(save.timePlayed);
      setEnemiesKilled(save.enemiesKilled);
      setTreasuresFound(save.treasuresFound);

      // Generate the floor map
      const loadedFloor = generateDungeonFloor(save.floor);

      // Restore custom modifications to this floor from the save (e.g. chests opened, doors unlocked)
      if (save.chestsState) {
        loadedFloor.chests.forEach((chest, idx) => {
          if (save.chestsState[idx] !== undefined) {
            chest.opened = save.chestsState[idx];
          }
        });
      }
      if (save.doorsState) {
        loadedFloor.doors.forEach((door, idx) => {
          if (save.doorsState[idx] !== undefined) {
            door.opened = save.doorsState[idx];
            door.locked = !save.doorsState[idx];
          }
        });
      }

      setLevelData(loadedFloor);

      // Set screen
      setIsPaused(false);
      setActiveShopNpc(null);
      setActiveDialogueNpc(null);
      setGameOverStats(null);
      setScreen('GAME');

      sounds.startMusic(save.floor === 5 ? 'BOSS' : 'DUNGEON');
      triggerToast(`Progress Restored: Floor ${save.floor}`);
    } catch (e) {
      triggerToast('Failed to load save file!');
    }
  };

  // Automatic and Manual save triggers
  const saveProgress = (silent = false) => {
    if (!levelData) return;

    const saveObj = {
      floor: currentFloor,
      playerStats,
      timePlayed,
      enemiesKilled,
      treasuresFound,
      // Map structures progress
      chestsState: levelData.chests.map((c) => c.opened),
      doorsState: levelData.doors.map((d) => d.opened),
    };

    localStorage.setItem('PIXEL_DUNGEON_SAVE_STATE', JSON.stringify(saveObj));
    setHasSaveData(true);

    if (!silent) {
      sounds.playCoin();
      triggerToast('Progress Saved Successfully!');
    }
  };

  const handleLevelComplete = () => {
    sounds.playChestOpen();

    if (currentFloor < 5) {
      const nextFloor = currentFloor + 1;
      setCurrentFloor(nextFloor);

      // Generate next map
      const nextLevel = generateDungeonFloor(nextFloor);
      setLevelData(nextLevel);

      // Auto save on next floor start
      setTimeout(() => {
        saveProgress(true);
      }, 200);

      // Toggle music to Boss theme on Floor 5
      sounds.startMusic(nextFloor === 5 ? 'BOSS' : 'DUNGEON');
      triggerToast(`Depth reached: Floor ${nextFloor}!`);
    } else {
      // VICTORY ESCAPE PORTAL TRIGGERED!
      sounds.stopMusic();
      sounds.startMusic('VICTORY');
      setScreen('VICTORY');
    }
  };

  const handlePlayerDeath = (stats: {
    enemiesKilled: number;
    coinsCollected: number;
    treasuresFound: number;
    time: number;
  }) => {
    sounds.stopMusic();
    sounds.startMusic('GAMEOVER');
    setGameOverStats(stats);
  };

  const handleOpenShop = (npc: NPC) => {
    setActiveShopNpc(npc);
    if (levelData) {
      setShopItems(levelData.shopItems);
    }
  };

  const handleBuyItem = (shopItemId: string, price: number, item: InventoryItem) => {
    if (playerStats.coins < price) {
      sounds.playSynth({ frequencyStart: 180, frequencyEnd: 100, duration: 0.15, type: 'sawtooth' });
      triggerToast('Not enough coins!');
      return;
    }

    sounds.playCoin();

    // Mark item sold in level data reference
    if (levelData) {
      const shopIt = levelData.shopItems.find((s) => s.id === shopItemId);
      if (shopIt) {
        shopIt.sold = true;
        setShopItems([...levelData.shopItems]);
      }
    }

    // Grant benefits to player stats
    setPlayerStats((prev) => {
      let nextHealth = prev.health;
      let nextMaxHealth = prev.maxHealth;
      let nextAttack = prev.attack;
      let nextDefense = prev.defense;
      let nextSpeed = prev.speed;
      let nextPotions = prev.potions;
      let nextBombs = prev.bombs;
      let nextKeys = prev.keys;
      let nextWeapon = prev.activeWeapon;
      let nextArmor = prev.activeArmor;

      const nextInv = [...prev.inventory];

      if (item.type === 'POTION') {
        nextPotions += item.quantity;
        nextInv.push({ ...item });
      } else if (item.type === 'BOMB') {
        nextBombs += item.quantity;
        nextInv.push({ ...item });
      } else if (item.type === 'KEY') {
        nextKeys += item.quantity;
        nextInv.push({ ...item });
      } else if (item.type === 'WEAPON') {
        nextWeapon = item as Weapon;
        nextAttack = 15 + (item.damage || 0);
        // Replace previous active weapon in inventory
        const otherIdx = nextInv.findIndex((i) => i.type === 'WEAPON');
        if (otherIdx !== -1) nextInv.splice(otherIdx, 1);
        nextInv.push({ ...item });
      } else if (item.type === 'ARMOR') {
        nextArmor = item as Armor;
        nextDefense = 5 + (item.defense || 0);
        // Replace previous active armor
        const otherIdx = nextInv.findIndex((i) => i.type === 'ARMOR');
        if (otherIdx !== -1) nextInv.splice(otherIdx, 1);
        nextInv.push({ ...item });
      } else if (item.type === 'RING') {
        if (item.damageBonus) nextAttack += item.damageBonus;
        if (item.speedBonus) nextSpeed *= item.speedBonus;
        nextInv.push({ ...item });
      }

      return {
        ...prev,
        coins: prev.coins - price,
        health: nextHealth,
        maxHealth: nextMaxHealth,
        attack: nextAttack,
        defense: nextDefense,
        speed: nextSpeed,
        potions: nextPotions,
        bombs: nextBombs,
        keys: nextKeys,
        activeWeapon: nextWeapon,
        activeArmor: nextArmor,
        inventory: nextInv,
      };
    });

    triggerToast(`Purchased: ${item.name}!`);
  };

  const handleCloseDialogue = () => {
    setActiveDialogueNpc(null);
  };

  return (
    <div className="relative min-h-screen bg-zinc-950 font-sans flex flex-col justify-between overflow-x-hidden">
      {/* Toast notification banner */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 px-6 py-3 bg-zinc-900 border-2 border-amber-500 text-amber-400 font-mono text-sm font-bold rounded-md shadow-2xl shadow-black z-50 animate-fade-in flex items-center gap-2">
          <span>🛡</span> {toastMessage}
        </div>
      )}

      {/* Main Container Wrapper */}
      <main className="flex-1 flex flex-col justify-center items-center w-full max-w-4xl mx-auto p-4 md:p-8">
        {screen === 'MENU' && (
          <MainMenu
            onStartNewGame={handleStartNewGame}
            onContinueGame={handleContinueGame}
            hasSaveData={hasSaveData}
            settings={settings}
            onUpdateSettings={updateSettings}
            onChangeScreen={setScreen}
          />
        )}

        {screen === 'GAME' && levelData && (
          <div className="relative w-full flex flex-col gap-4">
            {/* Visual game canvas wrapper */}
            <GameCanvas
              playerStats={playerStats}
              levelData={levelData}
              isPaused={isPaused}
              onUpdateStats={setPlayerStats}
              onLevelComplete={handleLevelComplete}
              onPlayerDeath={handlePlayerDeath}
              onOpenShop={handleOpenShop}
              onShowDialogue={setActiveDialogueNpc}
              timePlayed={timePlayed}
              setTimePlayed={setTimePlayed}
              enemiesKilled={enemiesKilled}
              setEnemiesKilled={setEnemiesKilled}
              treasuresFound={treasuresFound}
              setTreasuresFound={setTreasuresFound}
            />

            {/* Overlays HUD / Dialogues / Shop */}
            <HUD
              playerStats={playerStats}
              currentFloor={currentFloor}
              onDrinkPotion={() => {
                if (playerStats.health >= playerStats.maxHealth) {
                  triggerToast('Health already full!');
                  return;
                }
                if (playerStats.potions > 0) {
                  sounds.playPotion();
                  setPlayerStats((prev) => ({
                    ...prev,
                    health: Math.min(prev.health + 50, prev.maxHealth),
                    potions: prev.potions - 1,
                  }));
                  triggerToast('Health Potion Consumed (+50 HP)');
                } else {
                  triggerToast('No health potions left!');
                }
              }}
              activeShopNpc={activeShopNpc}
              shopItems={shopItems}
              onCloseShop={() => setActiveShopNpc(null)}
              onBuyItem={handleBuyItem}
              activeDialogueNpc={activeDialogueNpc}
              onCloseDialogue={handleCloseDialogue}
              isPaused={isPaused}
              onResume={() => setIsPaused(false)}
              onRestart={() => {
                sounds.playSwitch();
                setIsPaused(false);
                setGameOverStats(null);
                // regenerate current floor
                const refreshed = generateDungeonFloor(currentFloor);
                setLevelData(refreshed);
                // heal player to 100 on restart
                setPlayerStats((prev) => ({ ...prev, health: prev.maxHealth }));
                triggerToast('Floor restarted!');
              }}
              onMainMenu={() => {
                sounds.playSwitch();
                sounds.stopMusic();
                setScreen('MENU');
              }}
              onManualSave={() => saveProgress(false)}
              gameOverStats={gameOverStats}
              isVictory={false}
            />
          </div>
        )}

        {screen === 'VICTORY' && (
          <HUD
            playerStats={playerStats}
            currentFloor={currentFloor}
            onDrinkPotion={() => {}}
            activeShopNpc={null}
            shopItems={[]}
            onCloseShop={() => {}}
            onBuyItem={() => {}}
            activeDialogueNpc={null}
            onCloseDialogue={() => {}}
            isPaused={false}
            onResume={() => {}}
            onRestart={() => {}}
            onMainMenu={() => {
              sounds.playSwitch();
              sounds.stopMusic();
              setScreen('MENU');
            }}
            onManualSave={() => {}}
            gameOverStats={null}
            isVictory={true}
          />
        )}
      </main>
    </div>
  );
}
