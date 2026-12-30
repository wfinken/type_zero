# Type Zero

Words are falling on the city, and you are the giant typewriter. A monster-movie typing game.

**Play it at [typezero.williamfinken.com](https://typezero.williamfinken.com).**

![Type Zero, a typewriter robot, defends a city by the sea](public/og.jpg)

## How it plays

- **Type a word** to destroy it before it lands. Five buildings, five mistakes.
- **Streaks** raise your score multiplier every five words. A wrong letter ends the streak.
- **Enter** is the carriage return. Ten words charge it, and it clears the sky.
- **Backspace** lets go of a word. **Esc** pauses.
- **Monsters** end each night: Typosaurus, Crabslock and Inkblot. Type the line above their heads.
- **Bonus words** repair a building, freeze time, blow words back up, snipe the lowest word, double your score or shield the city.
- **Today's raid** gives everyone the same words in the same order.

There are three speeds and two word lists (Everyday and Tech). Records and settings stay in your browser.

## Working on it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the game rules |
| `npm run lint` | Lints the code |
| `npm run build` | Builds the site into `dist` |
| `npm run build:itch` | Builds into `dist-itch` with relative paths, for itch.io |

It is React and Vite, with the scene drawn on a canvas. Sounds are synthesised and fonts are bundled, so the game makes no outside requests.

| Path | What is there |
| --- | --- |
| `src/game/engine.js` | The rules: no drawing, no timers, and fully seeded |
| `src/game/scene.js` | Sky, city, words and effects |
| `src/game/actors.js` | The robot and the monsters |
| `src/data` | Word lists and monster lines |
| `src/ui` | Menus, score bar and dialogs |

## Deployment

The site runs on Cloudflare Workers. `wrangler.toml` sets the build command and domain, and `workers-site/index.js` serves the files from `dist`.
