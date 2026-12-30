# Conway's Game of Life

**[Play it in your browser](https://vinpalonsky.github.io/game-of-life/)**

![The game on a dark theme, with amber cells that turn blue as they age](docs/images/dark.png)

Conway's Game of Life is a cellular automaton: a grid of cells that live, die or are born depending on their neighbors. You only choose how it starts. The fun is watching three small rules turn a simple drawing into something you didn't expect.

1. A living cell stays alive with 2 or 3 living neighbors.
2. A dead cell comes alive with exactly 3.
3. All other cells die or stay dead.

This project has two versions: the web page, and the [original Python game](#the-original-python-game) it grew from.

## What you can do

- Draw, erase, zoom and move around a board of 512 × 320 cells, with a mouse, fingers or only the keyboard
- Place 15 known patterns, such as the glider gun, and turn or flip them
- Start from random boards that you can repeat using their number
- Change the speed, advance one generation at a time, or return to where the run started
- Join the edges of the board or close them with walls
- Save boards on your device, or share them with a link
- Play other rules, such as HighLife, Seeds and Maze, or write your own
- Import and export patterns in RLE, the text format used by [LifeWiki](https://conwaylife.com/wiki/) and most Game of Life programs
- Play without internet after the first visit, and install it like an app

The page has no trackers and loads nothing from other websites. Boards and imported files stay on your device. A shared board travels inside the link itself, in a part that browsers don't send to the server.

## Controls

| Action | Mouse or touch | Keyboard |
|---|---|---|
| Use the current tool | Drag | Arrow keys, then Enter |
| Erase | Right-drag, or the Erase tool | E |
| Move around | Middle-drag, two fingers, or the Move tool | Arrow keys |
| Zoom | Wheel or two fingers | + and − |
| Play or pause | Play button | Space |
| Next generation | Next button | N |
| New random board / clear | Menu | R / C |
| All shortcuts | Menu, Rules and shortcuts | ? |

## Run the web version

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/vinpalonsky/game-of-life.git
cd game-of-life
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Opens a development version that updates as you edit |
| `npm test` | Tests the rules, patterns, sharing and storage |
| `npm run build` | Checks types and creates the finished page in `dist/` |
| `npm run test:browser` | Tests the finished page in Chrome. Run the build first |

### How it works

It is written in TypeScript, with no interface framework, and drawn on a canvas.

| File in `src/` | Responsibility |
|---|---|
| `life.ts` | The board: generations, cell ages and edges |
| `rules.ts` | The rule sets, and reading rules such as B36/S23 |
| `patterns.ts`, `random.ts` | The pattern library and repeatable random boards |
| `camera.ts`, `render.ts`, `theme.ts` | Zoom and position, drawing, and colors |
| `input.ts` | Mouse, pen and touch |
| `codec.ts`, `store.ts` | Boards as text for links, and saving on the device |
| `rle.ts`, `exchange.ts` | Reading and writing RLE, and its import and export windows |
| `guide.ts` | The introduction for first-time visitors |
| `main.ts` | Connects everything to the page |
| `sw.js` | Playing without internet |

Both versions are tested against the same [known results](tests/known-results.json), so Conway's rules can't drift apart. Other rules are only in the web version. GitHub runs every test on each change, and publishes `main` only if they all pass.

Ideas and their status are in [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md).

## The original Python game

https://github.com/user-attachments/assets/a5aed11f-e68e-400d-b67d-199aef7ee917

From the `game-of-life` folder:

1. `cd python`
2. `python -m venv venv`
3. Windows: `venv\Scripts\activate`. Linux and Mac: `source venv/bin/activate`
4. `pip install -r requirements.txt`
5. `python main.py`

If you had `pygame` installed in the same environment, remove it first with `pip uninstall pygame`, because it conflicts with `pygame-ce`.

**Controls:** draw with the left mouse button and erase with the right one. Space starts and stops, R creates a random board, C clears it and Esc quits.

To run its tests, go back to the main folder, then use `pip install -r python/requirements-dev.txt` and `python -m pytest python`.

## License

[MIT](LICENSE). The [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) font has its own [open license](public/font-license.txt).

More about the Game of Life on [Wikipedia](https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life).
