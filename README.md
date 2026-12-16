# Fat Bear Simulator: Game Dashboard

A React and TypeScript dashboard for my Roblox game, Fat Bear Simulator. It shows live player numbers, the game's store with current prices, and a revenue estimator, around a 3D scene built from the game's own models.

Game: https://www.roblox.com/games/102293294473654/Fat-Bear-Simulator

## Features

- **Live numbers from Roblox**, refreshed every 30 seconds: players online, visits, favorites, like rating, and progress to the next visit milestone
- **Live store**: game passes and developer products with their current prices, falling back to a saved list if Roblox cannot be reached
- **3D scene (Three.js)** using the game's assets: the bear rebuilt from the game's part spec, the pink salmon, the capybara pet and wearable hats
- **The bear grows using the game's real growth table**, driven by the revenue estimate, and eats a salmon each time an item is added
- **Wardrobe**: dress the bear in eight hats from the game
- Search, filter and sort; summary cards and a price-tier chart
- Revenue estimator with an editable platform fee, saved between visits
- Responsive layout, and animations that switch off for reduced-motion settings

## Tech

React 19, TypeScript, Vite, Three.js. No UI or chart libraries.

The 3D models in `public/models` were exported from the game's Blender asset library as GLB files.

## Run it

```bash
npm install
npm run dev
```

Roblox does not allow web pages to call its servers directly, so the requests are forwarded: by Vite in development (`vite.config.ts`) and by Vercel rewrites when deployed (`vercel.json`).

## Notes

Built in December 2026 with AI assistance (Claude Code).
