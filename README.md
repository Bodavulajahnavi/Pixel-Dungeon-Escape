# 🎮 Pixel Dungeon Escape

Pixel Dungeon Escape is a premium, retro-inspired 2D action rogue-lite RPG built using **React 19**, **Vite**, and **Tailwind CSS**. It combines responsive gameplay mechanics, procedural dungeon carving, interactive shop and NPC dialogue systems, and real-time audio synthesis powered directly by the Web Audio API.

---

## ✨ Features

*   **🗺️ Procedural Dungeon Carving**: Multiple unique dungeon depths culminating in an epic Boss Floor.
*   **⚔️ Real-Time Combat**: Dynamic action mechanics including player attacks, enemy pathfinding, and bomb deployment.
*   **🧪 Dynamic HUD & Inventory**: Track health, coin balances, keys, equipable weapons/armor, and consume health potions.
*   **💬 Interactive NPCs & Shops**: Chat with mysterious characters and spend your gold at the merchant's shop for high-tier upgrades.
*   **💾 Local Persistence**: Automatic and manual save-state mechanisms using browser `localStorage` so you can continue your adventure anytime.
*   **🎵 Custom Web Audio Synthesizer**: Immersive procedurally generated retro sound effects and background melodies—no large audio assets required.

---

## 🚀 Local Installation & Quick Start

Follow these steps to download, install, and run the game locally on your computer.

### 📋 Prerequisites

Make sure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (Version 18.0.0 or higher is recommended)
*   [npm](https://www.npmjs.com/) (Node Package Manager, bundled with Node.js)

---

### 📦 Step-by-Step Guide

#### 1. Clone or Download the Code
If you connected the repository to GitHub, clone it locally using your terminal:
```bash
git clone <your-repository-url>
cd <your-repository-folder>
```
*(Alternatively, extract the ZIP file if downloaded directly and navigate into the root directory.)*

#### 2. Install Dependencies
Run the package manager installation command to download all required libraries and assets (Vite, React, Motion, Lucide icons, etc.):
```bash
npm install
```

#### 3. Start the Local Development Server
Launch the local Vite server using the dev script:
```bash
npm run dev
```

#### 4. Open the Game in Your Browser
Once launched, the terminal will display the active local URL. By default, open your browser and navigate to:
```
http://localhost:3000
```

---

## 🎮 Game Controls

Explore the dangerous depths using these key configurations:

| Key | Action | Description |
| :--- | :--- | :--- |
| **`W`, `A`, `S`, `D`** / **Arrows** | **Move Hero** | Run in up, down, left, and right directions. |
| **`Spacebar`** | **Attack** | Strike adjacent monsters with your equipped weapon. |
| **`E`** | **Interact** | Talk to NPCs, open chests, push puzzle boxes, and cycle dialogs. |
| **`F`** | **Unlock Door** | Use a dungeon key to unlock locked gates and doors. |
| **`Q`** | **Heal Potion** | Immediately consume a potion to restore **+50 HP**. |
| **`Escape`** | **Pause Game** | Toggle the Pause overlay to save progress manually or restart the floor. |

---

## 📂 Project Structure

A quick map of the key files in this codebase:

```text
├── src/
│   ├── components/
│   │   ├── GameCanvas.tsx   # Core 2D canvas, movement, and collision loops
│   │   ├── HUD.tsx          # Health bar, shops, dialogue box, overlays, screens
│   │   └── MainMenu.tsx     # Animated splash screen, settings, and credit tabs
│   ├── types.ts             # Shared TypeScript structures, interfaces, and stats
│   ├── dungeon.ts           # Procedural map Carver and asset pools (weapons/armor)
│   ├── sound.ts             # Synthesizer synthesis routines (Web Audio API)
│   ├── main.tsx             # React SPA mounting point
│   ├── index.css            # Global stylesheet with Tailwind CSS
│   └── App.tsx              # Master state orchestra & screen routing controller
├── index.html               # Main entry HTML markup document
├── package.json             # Build commands and package dependency list
├── tsconfig.json            # TypeScript engine definitions
└── vite.config.ts           # Vite Bundler configuration file
```

---

## 🛠️ Build and Production

To bundle and optimize the application for live production deployment:

```bash
# Compile and output clean production-ready static assets to /dist
npm run build

# Preview the built production assets locally
npm run preview
```

---

## 🛡️ License

This project is open-source and free to customize. Have fun exploring, escaping, and designing your own custom rooms and monsters!
