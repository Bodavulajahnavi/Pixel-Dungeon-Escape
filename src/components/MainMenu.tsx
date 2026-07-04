import React, { useState, useEffect } from 'react';
import { GameScreen, Settings } from '../types';
import { sounds } from '../sound';

interface MainMenuProps {
  onStartNewGame: () => void;
  onContinueGame: () => void;
  hasSaveData: boolean;
  settings: Settings;
  onUpdateSettings: (s: Settings) => void;
  onChangeScreen: (screen: GameScreen) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartNewGame,
  onContinueGame,
  hasSaveData,
  settings,
  onUpdateSettings,
  onChangeScreen,
}) => {
  const [activeTab, setActiveTab] = useState<'MAIN' | 'SETTINGS' | 'CREDITS'>('MAIN');
  const [flicker, setFlicker] = useState<number>(1);

  // Play ambient menu music on mount
  useEffect(() => {
    sounds.startMusic('DUNGEON');
    return () => sounds.stopMusic();
  }, []);

  // Soft flame flicker in the background
  useEffect(() => {
    const interval = setInterval(() => {
      setFlicker(0.85 + Math.random() * 0.3);
    }, 120);
    return () => clearInterval(interval);
  }, []);

  const handleStartGame = () => {
    sounds.playChestOpen();
    sounds.stopMusic();
    onStartNewGame();
  };

  const handleContinue = () => {
    if (!hasSaveData) return;
    sounds.playUnlock();
    sounds.stopMusic();
    onContinueGame();
  };

  const handleVolumeChange = (type: 'music' | 'sound', val: number) => {
    const updated = {
      ...settings,
      [type === 'music' ? 'musicVolume' : 'soundVolume']: val,
    };
    onUpdateSettings(updated);
    sounds.setSettings(updated);
    if (type === 'sound') {
      sounds.playCoin();
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-[580px] w-full bg-zinc-950 font-sans text-stone-200 overflow-hidden border-4 border-amber-950 rounded-xl shadow-2xl">
      {/* Immersive Animated Dungeon Background with Soft Torches */}
      <div className="absolute inset-0 bg-radial-gradient from-zinc-900/40 to-zinc-950/90 pointer-events-none" />

      {/* Floating Sparkles & Dust Particles */}
      <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
        <div className="absolute w-2 h-2 bg-amber-400 rounded-full animate-ping top-1/4 left-1/4" />
        <div className="absolute w-1 h-1 bg-amber-200 rounded-full animate-pulse top-2/3 left-1/3" />
        <div className="absolute w-3 h-3 bg-orange-500 rounded-full animate-ping top-1/3 left-2/3" />
        <div className="absolute w-2 h-2 bg-yellow-300 rounded-full animate-pulse top-3/4 left-3/4" />
      </div>

      {/* Retro Wall Torches Left & Right */}
      <div className="absolute top-1/4 left-10 md:left-20 flex flex-col items-center">
        <div
          className="w-8 h-8 bg-orange-600 rounded-full blur-sm transition-all duration-100"
          style={{ transform: `scale(${flicker})`, filter: 'drop-shadow(0 0 10px #f97316)' }}
        />
        <div className="w-2 h-10 bg-amber-900 border border-zinc-950 rounded-b shadow-md" />
      </div>

      <div className="absolute top-1/4 right-10 md:right-20 flex flex-col items-center">
        <div
          className="w-8 h-8 bg-orange-600 rounded-full blur-sm transition-all duration-100"
          style={{ transform: `scale(${flicker})`, filter: 'drop-shadow(0 0 10px #f97316)' }}
        />
        <div className="w-2 h-10 bg-amber-900 border border-zinc-950 rounded-b shadow-md" />
      </div>

      {activeTab === 'MAIN' && (
        <div className="relative flex flex-col items-center z-10 p-6 max-w-md w-full animate-fade-in text-center">
          {/* Logo Title */}
          <div className="mb-2">
            <span className="text-amber-500 text-xs font-mono tracking-widest uppercase">
              ==================================
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-300 via-orange-400 to-amber-600 drop-shadow-[0_4px_6px_rgba(0,0,0,0.8)] font-mono uppercase my-1">
              Pixel Dungeon Escape
            </h1>
            <span className="text-amber-500 text-xs font-mono tracking-widest uppercase">
              ==================================
            </span>
          </div>

          <p className="text-stone-400 text-sm italic font-mono mb-10">
            A premium 2D retro action rogue-lite RPG
          </p>

          {/* Action buttons */}
          <div className="flex flex-col gap-4 w-full px-8">
            <button
              onClick={handleStartGame}
              className="w-full py-3.5 px-6 font-mono font-bold text-lg text-zinc-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 border-2 border-amber-950 hover:border-amber-400 rounded-md active:scale-95 transition-all shadow-lg shadow-amber-950/40 uppercase cursor-pointer"
            >
              ★ New Adventure
            </button>

            <button
              onClick={handleContinue}
              disabled={!hasSaveData}
              className={`w-full py-3 px-6 font-mono font-semibold text-md border-2 border-amber-900 rounded-md active:scale-95 transition-all shadow-md uppercase cursor-pointer ${
                hasSaveData
                  ? 'bg-zinc-900 text-amber-400 hover:bg-zinc-800 hover:border-amber-400'
                  : 'bg-zinc-950 text-stone-600 border-zinc-900 cursor-not-allowed opacity-50'
              }`}
            >
              ⌛ Continue Game
            </button>

            <div className="flex gap-4 w-full">
              <button
                onClick={() => {
                  sounds.playSwitch();
                  setActiveTab('SETTINGS');
                }}
                className="flex-1 py-2.5 px-4 font-mono text-sm bg-zinc-900 text-stone-300 hover:text-amber-400 border-2 border-zinc-800 hover:border-amber-900 rounded-md active:scale-95 transition-all cursor-pointer"
              >
                ⚙ Settings
              </button>

              <button
                onClick={() => {
                  sounds.playSwitch();
                  setActiveTab('CREDITS');
                }}
                className="flex-1 py-2.5 px-4 font-mono text-sm bg-zinc-900 text-stone-300 hover:text-amber-400 border-2 border-zinc-800 hover:border-amber-900 rounded-md active:scale-95 transition-all cursor-pointer"
              >
                ℹ Credits
              </button>
            </div>
          </div>

          <div className="mt-12 text-[10px] font-mono text-stone-600">
            v1.2.0 • Premium Web Edition • © 2026 Indie Studio
          </div>
        </div>
      )}

      {/* SETTINGS MENU */}
      {activeTab === 'SETTINGS' && (
        <div className="relative flex flex-col z-10 p-8 max-w-md w-full bg-zinc-950/95 border-2 border-amber-900/60 rounded-lg animate-fade-in">
          <h2 className="text-2xl font-mono font-bold text-amber-500 mb-6 text-center uppercase border-b-2 border-amber-950 pb-2">
            ⚙ Settings Menu
          </h2>

          <div className="flex flex-col gap-6 mb-8 font-mono text-sm">
            {/* Music Volume */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span>Music Volume:</span>
                <span className="text-amber-400 font-bold">{settings.musicVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.musicVolume}
                onChange={(e) => handleVolumeChange('music', parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-zinc-900 cursor-pointer"
              />
            </div>

            {/* Sound Volume */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span>Saves & SFX Volume:</span>
                <span className="text-amber-400 font-bold">{settings.soundVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.soundVolume}
                onChange={(e) => handleVolumeChange('sound', parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-zinc-900 cursor-pointer"
              />
            </div>

            {/* Controls Guide */}
            <div className="mt-4 p-4 bg-zinc-900/60 border border-amber-950 rounded text-xs leading-relaxed text-stone-400">
              <span className="text-amber-500 font-bold uppercase block mb-1">🎮 Control Bindings:</span>
              • <strong className="text-stone-300">W, A, S, D</strong> / Arrow keys: Move hero<br />
              • <strong className="text-stone-300">Spacebar</strong>: Attack with active weapon<br />
              • <strong className="text-stone-300">E</strong>: Action / Open chest / Push boxes / Chat<br />
              • <strong className="text-stone-300">F</strong>: Unlock locked doors / chest gates<br />
              • <strong className="text-stone-300">Q</strong>: Consume Healing Potion (+50 HP)<br />
              • <strong className="text-stone-300">ESC</strong>: Toggle Pause menu
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playSwitch();
              setActiveTab('MAIN');
            }}
            className="py-2 px-6 font-mono bg-amber-950 text-amber-400 border border-amber-900 rounded-md hover:bg-amber-900 hover:text-amber-200 transition-all cursor-pointer self-center uppercase"
          >
            ← Back to Menu
          </button>
        </div>
      )}

      {/* CREDITS PANEL */}
      {activeTab === 'CREDITS' && (
        <div className="relative flex flex-col z-10 p-8 max-w-md w-full bg-zinc-950/95 border-2 border-amber-900/60 rounded-lg animate-fade-in text-center">
          <h2 className="text-2xl font-mono font-bold text-amber-500 mb-6 uppercase border-b-2 border-amber-950 pb-2">
            ℹ Credits
          </h2>

          <div className="flex flex-col gap-4 font-mono text-xs mb-8 text-stone-300 max-h-[220px] overflow-y-auto pr-1">
            <div className="mb-2">
              <span className="text-amber-400 block font-bold uppercase">Game Concept & Art</span>
              Indie Pixel Studio Crew
            </div>
            <div className="mb-2">
              <span className="text-amber-400 block font-bold uppercase">Procedural Generation API</span>
              Dungeon Carving Algorithm Team
            </div>
            <div className="mb-2">
              <span className="text-amber-400 block font-bold uppercase">Audio Synthesis Synth</span>
              Web Audio Synthesizer Engine
            </div>
            <div className="mb-2">
              <span className="text-amber-400 block font-bold uppercase">Lead Architect</span>
              Google AI Studio Agent
            </div>
            <div className="text-stone-500 italic text-[10px] mt-4">
              "Dedicated to classic roguelike games and retro dungeon crawler developers worldwide."
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playSwitch();
              setActiveTab('MAIN');
            }}
            className="py-2 px-6 font-mono bg-amber-950 text-amber-400 border border-amber-900 rounded-md hover:bg-amber-900 hover:text-amber-200 transition-all cursor-pointer self-center uppercase"
          >
            ← Back to Menu
          </button>
        </div>
      )}
    </div>
  );
};
