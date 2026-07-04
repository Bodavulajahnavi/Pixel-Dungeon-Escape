import React, { useState, useEffect } from 'react';
import { PlayerStats, NPC, ShopItem, InventoryItem } from '../types';
import { sounds } from '../sound';

interface HUDProps {
  playerStats: PlayerStats;
  currentFloor: number;
  onDrinkPotion: () => void;
  // Shop states
  activeShopNpc: NPC | null;
  shopItems: ShopItem[];
  onCloseShop: () => void;
  onBuyItem: (shopItemId: string, price: number, item: InventoryItem) => void;
  // Dialogue states
  activeDialogueNpc: NPC | null;
  onCloseDialogue: () => void;
  // Overlays
  isPaused: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onManualSave: () => void;
  gameOverStats: { enemiesKilled: number; coinsCollected: number; treasuresFound: number; time: number } | null;
  isVictory: boolean;
}

// Custom typing effect for retro dialogs
const TypewriterText: React.FC<{ text: string; speed?: number }> = ({ text, speed = 30 }) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    setDisplayedText('');
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedText((prev) => prev + text.charAt(i));
      i++;
      if (i >= text.length) {
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return <p className="font-mono text-sm leading-relaxed text-stone-200">{displayedText}</p>;
};

export const HUD: React.FC<HUDProps> = ({
  playerStats,
  currentFloor,
  onDrinkPotion,
  activeShopNpc,
  shopItems,
  onCloseShop,
  onBuyItem,
  activeDialogueNpc,
  onCloseDialogue,
  isPaused,
  onResume,
  onRestart,
  onMainMenu,
  onManualSave,
  gameOverStats,
  isVictory,
}) => {
  const [dialogueIdx, setDialogueIdx] = useState(0);

  // Sync dialogue index
  useEffect(() => {
    setDialogueIdx(0);
  }, [activeDialogueNpc]);

  const handleNextDialogue = () => {
    if (!activeDialogueNpc) return;
    sounds.playSwitch();
    if (dialogueIdx < activeDialogueNpc.dialogue.length - 1) {
      setDialogueIdx((idx) => idx + 1);
    } else {
      onCloseDialogue();
    }
  };

  // Convert time to standard format
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 flex flex-col justify-between p-4">
      {/* ====================================================
          TOP STATUS BAR
          ==================================================== */}
      <div className="flex justify-between items-start w-full pointer-events-auto">
        {/* Left Side: Health and Stats */}
        <div className="flex flex-col gap-1 p-3 bg-zinc-950/90 border-2 border-amber-900 rounded shadow-lg max-w-[240px]">
          {/* Health Bar */}
          <div className="flex flex-col gap-1 mb-1">
            <div className="flex justify-between text-xs font-mono font-bold text-red-500">
              <span>♥ HEALTH</span>
              <span>
                {playerStats.health}/{playerStats.maxHealth}
              </span>
            </div>
            <div className="w-48 h-3.5 bg-zinc-900 border border-zinc-700 rounded-sm overflow-hidden flex">
              <div
                className="h-full bg-red-600 transition-all duration-150"
                style={{ width: `${(playerStats.health / playerStats.maxHealth) * 100}%` }}
              />
            </div>
          </div>

          {/* Quick Coins & Keys display */}
          <div className="flex justify-between text-xs font-mono font-semibold text-stone-300 mt-1">
            <div className="flex items-center gap-1.5">
              <span className="text-yellow-500 font-extrabold text-sm">●</span>
              <span>COINS:</span>
              <span className="text-yellow-400 font-bold">{playerStats.coins}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-amber-500 font-extrabold text-sm">🔑</span>
              <span>KEYS:</span>
              <span className="text-amber-400 font-bold">{playerStats.keys}</span>
            </div>
          </div>
        </div>

        {/* Center: Floor Identifier */}
        <div className="flex flex-col items-center px-4 py-1.5 bg-zinc-950/90 border-2 border-amber-900 rounded font-mono shadow-lg">
          <span className="text-[10px] text-amber-500 tracking-wider">DUNGEON DEPTHS</span>
          <span className="text-sm font-bold text-stone-200">
            FLOOR {currentFloor === 5 ? 'V: BOSS' : currentFloor}
          </span>
        </div>

        {/* Right Side: Active Inventory & Potions status */}
        <div className="flex flex-col gap-1 p-2 bg-zinc-950/90 border-2 border-amber-900 rounded shadow-lg min-w-[120px] font-mono text-xs">
          <div className="text-amber-500 font-bold tracking-tight uppercase mb-1">⚔ Equip</div>
          <div className="text-stone-300">
            WPN: <span className="text-amber-400">{playerStats.activeWeapon.name}</span>
          </div>
          <div className="text-stone-300">
            AMR: <span className="text-amber-400">{playerStats.activeArmor.name}</span>
          </div>
        </div>
      </div>

      {/* ====================================================
          BOTTOM INVENTORY HOTBAR
          ==================================================== */}
      <div className="flex justify-center items-end w-full pointer-events-auto">
        <div className="flex items-center gap-4 px-4 py-2 bg-zinc-950/95 border-2 border-amber-900 rounded shadow-xl">
          {/* Health Potion Shortcut */}
          <button
            onClick={onDrinkPotion}
            className="flex items-center gap-2.5 p-1.5 bg-zinc-900 border border-amber-950 hover:border-amber-500 rounded active:scale-95 transition-all text-left group cursor-pointer"
          >
            <div className="relative flex justify-center items-center w-8 h-8 bg-red-950/60 border border-red-900 rounded text-center">
              <span className="text-lg">🧪</span>
              <span className="absolute -top-1.5 -right-1.5 px-1 bg-red-600 border border-zinc-950 text-[9px] font-mono font-bold text-white rounded-full">
                {playerStats.potions}
              </span>
            </div>
            <div className="font-mono text-[10px]">
              <span className="text-red-500 font-extrabold group-hover:text-red-400">[Q] POTION</span>
              <span className="block text-stone-500 text-[8px]">Restores +50 HP</span>
            </div>
          </button>

          {/* Bomb counter shortcut */}
          <div className="flex items-center gap-2.5 p-1.5 bg-zinc-900 border border-amber-950 rounded select-none text-left">
            <div className="relative flex justify-center items-center w-8 h-8 bg-zinc-950 border border-zinc-800 rounded">
              <span className="text-lg">💣</span>
              <span className="absolute -top-1.5 -right-1.5 px-1 bg-amber-600 border border-zinc-950 text-[9px] font-mono font-bold text-white rounded-full">
                {playerStats.bombs}
              </span>
            </div>
            <div className="font-mono text-[10px]">
              <span className="text-amber-500 font-extrabold">BOMB STATE</span>
              <span className="block text-stone-500 text-[8px]">Automatic combat deployment</span>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================
          INTERACTIVE DIALOGUE PANEL OVERLAY
          ==================================================== */}
      {activeDialogueNpc && (
        <div className="absolute inset-0 bg-zinc-950/65 flex items-end justify-center p-8 pointer-events-auto z-30 animate-fade-in">
          <div className="flex flex-col md:flex-row gap-4 max-w-2xl w-full bg-zinc-950 border-4 border-amber-900 rounded-lg p-5 shadow-2xl relative">
            {/* NPC Portrait Box */}
            <div className="flex flex-col items-center justify-center w-16 h-16 md:w-20 md:h-20 bg-zinc-900 border-2 border-amber-950 rounded p-1 text-center select-none shrink-0 shadow-md">
              <span className="text-3xl md:text-4xl">
                {activeDialogueNpc.type === 'WIZARD' ? '🧙‍♂️' : '👻'}
              </span>
              <span className="text-[9px] font-mono font-bold text-amber-500 tracking-tighter mt-1 block max-w-full truncate">
                {activeDialogueNpc.name}
              </span>
            </div>

            {/* Typewriter text block */}
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono text-amber-500 uppercase tracking-widest block mb-1">
                  NPC DIALOGUE
                </span>
                <TypewriterText text={activeDialogueNpc.dialogue[dialogueIdx]} speed={25} />
              </div>

              {/* Next Dialogue Button */}
              <button
                onClick={handleNextDialogue}
                className="mt-4 self-end py-1 px-4 font-mono text-xs font-bold bg-amber-950 text-amber-400 border border-amber-900 hover:border-amber-400 rounded hover:bg-amber-900 transition-all cursor-pointer uppercase"
              >
                {dialogueIdx < activeDialogueNpc.dialogue.length - 1 ? 'Next [E]' : 'Close [E]'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          MERCHANT SHOP OVERLAY
          ==================================================== */}
      {activeShopNpc && (
        <div className="absolute inset-0 bg-zinc-950/75 flex items-center justify-center p-6 pointer-events-auto z-30 animate-fade-in">
          <div className="flex flex-col max-w-2xl w-full bg-zinc-950 border-4 border-amber-900 rounded-lg p-5 shadow-2xl">
            {/* Shop Header */}
            <div className="flex justify-between items-start border-b-2 border-amber-950 pb-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">👳‍♂️</span>
                <div>
                  <h3 className="text-amber-500 font-mono font-bold text-lg uppercase leading-none">
                    {activeShopNpc.name}
                  </h3>
                  <span className="text-[10px] text-stone-500 font-mono">
                    "I trade only in fine coins. What can I get ya?"
                  </span>
                </div>
              </div>
              <button
                onClick={onCloseShop}
                className="py-1 px-3 bg-zinc-900 border border-red-900 text-red-500 font-mono text-xs hover:bg-red-950 transition-all rounded uppercase cursor-pointer"
              >
                Close Shop
              </button>
            </div>

            {/* Merchant Dialogue */}
            <div className="bg-zinc-900 p-2.5 border border-zinc-800 rounded font-mono text-xs text-stone-400 mb-4">
              {activeShopNpc.dialogue[0]}
            </div>

            {/* Shop Goods Items Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 max-h-[220px] overflow-y-auto pr-1">
              {shopItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between p-3 bg-zinc-900 border-2 rounded ${
                    item.sold
                      ? 'border-zinc-950 opacity-40'
                      : 'border-amber-950 hover:border-amber-700 transition-all'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-stone-200 text-xs">
                      {item.item.name}
                    </span>
                    <span className="font-mono font-extrabold text-yellow-500 text-xs shrink-0">
                      ● {item.price} G
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-stone-500 mb-3 flex-1">
                    {item.item.description}
                  </p>

                  <button
                    disabled={item.sold || playerStats.coins < item.price}
                    onClick={() => onBuyItem(item.id, item.price, item.item)}
                    className={`w-full py-1.5 font-mono text-xs font-bold rounded transition-all uppercase cursor-pointer ${
                      item.sold
                        ? 'bg-zinc-950 text-stone-600'
                        : playerStats.coins >= item.price
                          ? 'bg-amber-950 text-amber-400 border border-amber-900 hover:bg-amber-900 hover:border-amber-400'
                          : 'bg-zinc-950 text-stone-600 border border-zinc-900 cursor-not-allowed'
                    }`}
                  >
                    {item.sold ? 'Sold Out' : 'Purchase Item'}
                  </button>
                </div>
              ))}
            </div>

            {/* Player available Coins balance footer */}
            <div className="flex justify-between items-center text-xs font-mono border-t border-zinc-900 pt-3 text-stone-400">
              <span>Your Coins Balance:</span>
              <span className="text-yellow-400 font-bold text-sm">● {playerStats.coins} COINS</span>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          PAUSE MENU OVERLAY
          ==================================================== */}
      {isPaused && !gameOverStats && !isVictory && (
        <div className="absolute inset-0 bg-zinc-950/80 flex items-center justify-center p-6 pointer-events-auto z-40 animate-fade-in">
          <div className="flex flex-col max-w-xs w-full bg-zinc-950 border-4 border-amber-900 rounded-lg p-6 shadow-2xl text-center">
            <h2 className="text-2xl font-mono font-bold text-amber-500 mb-6 uppercase border-b-2 border-amber-950 pb-2">
              ⏸ Game Paused
            </h2>

            <div className="flex flex-col gap-3.5">
              <button
                onClick={onResume}
                className="w-full py-2.5 px-4 font-mono font-bold bg-amber-950 text-amber-400 border border-amber-900 hover:border-amber-400 rounded hover:bg-amber-900 transition-all uppercase cursor-pointer"
              >
                ▶ Resume Play
              </button>

              <button
                onClick={onManualSave}
                className="w-full py-2.5 px-4 font-mono font-semibold bg-zinc-900 text-stone-300 border border-zinc-800 hover:border-amber-900 hover:text-amber-400 rounded transition-all uppercase cursor-pointer"
              >
                💾 Save Progress
              </button>

              <button
                onClick={onRestart}
                className="w-full py-2 px-4 font-mono text-sm bg-zinc-900 text-stone-400 hover:text-red-400 border border-zinc-800 hover:border-red-900 rounded transition-all uppercase cursor-pointer"
              >
                ⟲ Restart Floor
              </button>

              <button
                onClick={onMainMenu}
                className="w-full py-2 px-4 font-mono text-sm bg-zinc-900 text-stone-500 hover:text-stone-300 border border-zinc-800 rounded transition-all uppercase cursor-pointer"
              >
                🚪 Quit to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          GAME OVER SCREEN OVERLAY
          ==================================================== */}
      {gameOverStats && (
        <div className="absolute inset-0 bg-zinc-950/95 flex items-center justify-center p-6 pointer-events-auto z-50 animate-fade-in">
          <div className="flex flex-col max-w-sm w-full bg-zinc-950 border-4 border-red-900 rounded-lg p-6 shadow-2xl text-center">
            <span className="text-red-600 text-2xl font-mono block mb-1">☠ YOU PERISHED</span>
            <h2 className="text-3xl font-extrabold font-mono text-red-500 mb-6 uppercase border-b-2 border-red-950 pb-2">
              Game Over
            </h2>

            {/* Run Stats summary list */}
            <div className="flex flex-col gap-2 font-mono text-xs text-stone-300 bg-zinc-900/60 border border-red-950/60 rounded p-4 mb-6 leading-relaxed text-left">
              <span className="text-red-400 font-bold uppercase block mb-1">Adventure Summary:</span>
              • Floor Reached: <strong className="text-stone-200">Floor {currentFloor}</strong>
              <br />
              • Monster Kills: <strong className="text-stone-200">{gameOverStats.enemiesKilled}</strong>
              <br />
              • Coins Collected: <strong className="text-stone-200">{gameOverStats.coinsCollected} G</strong>
              <br />
              • Treasures Dug: <strong className="text-stone-200">{gameOverStats.treasuresFound} Chests</strong>
              <br />
              • Play Time duration: <strong className="text-stone-200">{formatTime(gameOverStats.time)}</strong>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={onRestart}
                className="w-full py-2.5 px-4 font-mono font-bold bg-red-950 text-red-400 border border-red-900 hover:border-red-400 rounded hover:bg-red-900 hover:text-white transition-all uppercase cursor-pointer"
              >
                ⟲ Try Again
              </button>

              <button
                onClick={onMainMenu}
                className="w-full py-2 px-4 font-mono text-sm bg-zinc-900 text-stone-400 hover:text-stone-200 border border-zinc-800 rounded transition-all uppercase cursor-pointer"
              >
                🚪 Back to Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          VICTORY ENDGAME SCREEN OVERLAY
          ==================================================== */}
      {isVictory && (
        <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 pointer-events-auto z-50 overflow-hidden animate-fade-in text-center">
          {/* Animated stars stars container background */}
          <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden animate-pulse">
            <div className="absolute w-2 h-2 bg-yellow-400 rounded-full top-1/4 left-1/3" />
            <div className="absolute w-3 h-3 bg-white rounded-full top-2/3 left-1/4" />
            <div className="absolute w-2 h-2 bg-amber-400 rounded-full top-1/3 left-2/3" />
            <div className="absolute w-1.5 h-1.5 bg-yellow-300 rounded-full top-3/4 left-2/3" />
          </div>

          <div className="max-w-md w-full p-6 border-4 border-amber-900 rounded-lg bg-zinc-950/95 shadow-2xl relative z-10 flex flex-col items-center">
            {/* Rotating glowing portal logo */}
            <div className="text-5xl animate-spin duration-1000 mb-3 select-none">🌀</div>

            <span className="text-amber-500 font-mono tracking-widest text-xs uppercase block mb-1">
              THE PORTAL ESCAPE COMPLETE
            </span>
            <h2 className="text-4xl font-extrabold font-mono text-transparent bg-clip-text bg-gradient-to-b from-amber-300 to-yellow-500 drop-shadow mb-6 uppercase">
              VICTORY!
            </h2>

            <p className="font-mono text-xs leading-relaxed text-stone-400 mb-6 max-w-sm">
              With the Skeleton King defeated, you turn the heavy golden key in the portal.
              Ancient light floods the cavern, sweeping you back to the surface.
              <br />
              <strong className="text-amber-400 block mt-2">YOU HAVE ESCAPED THE DUNGEON!</strong>
            </p>

            {/* Scoreboard block */}
            <div className="flex flex-col gap-2 font-mono text-xs text-stone-300 bg-zinc-900/60 border border-amber-950/60 rounded p-4 mb-8 w-full text-left">
              <span className="text-amber-500 font-bold uppercase block mb-1">Honor Roll Statistics:</span>
              • Survival Time: <strong className="text-stone-100">{formatTime(playerStats.potions)}</strong> {/* We'll pass the custom times in App */}
              • Final Coins: <strong className="text-stone-100">{playerStats.coins} G</strong>
              <br />
              • Total Keys Used: <strong className="text-stone-100">{playerStats.keys}</strong>
              <br />
              • Active Weapon: <strong className="text-stone-100">{playerStats.activeWeapon.name}</strong>
              <br />
              • Active Armor: <strong className="text-stone-100">{playerStats.activeArmor.name}</strong>
            </div>

            <button
              onClick={onMainMenu}
              className="py-3 px-8 font-mono font-bold text-zinc-950 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-amber-400 border-2 border-amber-950 hover:border-amber-400 rounded-md active:scale-95 transition-all shadow-lg uppercase cursor-pointer"
            >
              ★ Return to Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
