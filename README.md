# Fat Bear Simulator: Game Dashboard

A live dashboard for my Roblox game, [Fat Bear Simulator](https://www.roblox.com/games/102293294473654/Fat-Bear-Simulator), built with React, TypeScript and Three.js.

**Live site: https://fatbear-game-dashboard.vercel.app**

![The dashboard: a 3D bear standing in the game's river, above live player numbers](docs/dashboard.jpg)

## What it shows

- **A 3D scene from the game.** The bear, the Salmon Rapids river, the salmon, the capybara pet and the hats are the game's own models. Salmon swim and leap the way they do in the game; click one and the bear eats it and grows along the game's real growth table.
- **Live numbers.** Players online, visits, favorites and like rating, refreshed every 30 seconds.
- **Players and servers.** Players online over the last 24 hours, the peak and average, the peak for each day of the week, and every running server with how full it is, its frame rate and its ping. Roblox only reports the current count, so the game records it every 10 minutes and the chart is drawn from that.
- **Today against yesterday.** Fish eaten, LB gained, coins earned and boxes opened so far today, each measured against yesterday's total, with a seven-day chart.
- **Game-wide totals.** Fish eaten, LB gained, coins earned and more, summed across every server and ticking up as people play.
- **The weekly mayor election.** This week's candidates, their live share of the vote, and a countdown to the result. The portraits are rendered in the browser from the game's character models.
- **Leaderboards.** The top ten bears on each of the game's lobby boards.
- **The store.** Game passes and developer products at their current prices, with search, filters and an earnings estimator.
- **Sales.** Units and Robux per item with a seven-day chart, behind a password.

![The mayor election panel, with portraits of the six candidate bears](docs/mayor.jpg)

## How it works

```
Browser (React)  ──>  public Roblox APIs          players, visits, prices
       │
       └──────────>  /api/* on Vercel  ──>  Roblox Open Cloud   election, totals, leaderboards, sales
                     (holds the API key)     (the game's DataStores)
```

- **Front end:** React 19 and TypeScript, built with Vite. State lives in `App.tsx` and flows down as props; data loading sits in small custom hooks (`useLiveStats`, `useMayor`, `useGameTotals`, `useSales`, and so on) that each poll on a timer and clean up after themselves. No UI or chart libraries: the charts are plain HTML and CSS.
- **3D:** Three.js inside a React component. One effect builds the scene and tears it down; refs carry the latest props into the animation loop. The river and props are glTF files exported from the game's Blender library, and the bear is rebuilt part by part from the game's rig data.
- **Server functions:** the files in `api/` run on Vercel. They read the game's saved data through Roblox Open Cloud using an API key that only exists in Vercel's settings, and return just the numbers each panel needs. Sales are only returned when the request carries the right password, which is checked on the server.
- **In the game:** a small Luau script listens to events the game already fires (fish eaten, fish sold, purchases) and adds each server's counts to a DataStore once a minute. It stores no player names or ids.

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

The public Roblox numbers and the 3D scene work straight away. The panels backed by `api/` need the deployed site, because they depend on keys that are not in this repository.

## Tests

```bash
npm test
```

66 tests, run with Vitest, and run again by GitHub Actions on every push:

- **Calculations:** the earnings estimate, the bear's growth table and stage thresholds, number formatting, and the averages and day-to-day comparisons shown on the Live tab.
- **Roblox data:** live prices are merged with the local store list, items that are off sale or parked at a placeholder price are left out, and a failed request is reported so the page can fall back.
- **Server functions:** the election, totals, player history, sales and leaderboard endpoints, against simulated Roblox replies. This includes the cases that matter most: a missing key, Roblox refusing, a wrong sales password, and sales never appearing in the public totals.
- **Components:** the wardrobe locks and unlocks hats by stage, the election panel shows shares, the leader and the countdown, and the players panel lists servers and switches from this visit's readings to recorded history.

## Project layout

| Path | What is in it |
|---|---|
| `src/App.tsx` | Owns the state and lays out the page |
| `src/components/` | One file per panel, plus `BearScene.tsx` for the 3D scene |
| `src/hooks/` | Data loading and small reusable behaviours |
| `src/three/` | The bear builder, growth table and mayor portrait renderer |
| `src/data/` | The store list and the mayor cast |
| `api/` | Server functions that read the game's data |
| `tests/` | Automated tests |
| `public/models/` | 3D models exported from the game |

## Credits

The game, its art and its design are mine.
