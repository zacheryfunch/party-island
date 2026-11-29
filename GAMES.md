# How to add a mini game to Party Island

Read this before building a mini game. It's written for the **mini games session**. The **main session** looks after everything else.

## Who does what
| Main session | Mini games session |
|---|---|
| Lobby, map, menus, robots, debug mode, connection | New mini games, one file each in `games/` |
| `index.html`, the version log, `HANDOFF.md` | `games/<name>.js` + the one-line `<script>` tag for it |
| Testing pull requests and merging them into `main` (which puts the game online) | Working on a branch and opening a pull request |

**Please don't** change other parts of `index.html`, the version log or the existing game files. If you need something changed in `index.html`, say so in the pull request and the main session will do it.

## ⚠️ For the 8 games already in `minigames.js` (pushed 29 Nov, 23:26)
They aren't switched on yet, and the way games plug into the lobby has changed (v1.8). The game list, the results icon and How to play now come **straight from each game**, so `GAMES`, `UNIT` and the `howTxt` box no longer exist. To switch them on:
1. On a branch (`game/eight-games`), give each game its own info, for example:
   `MG.bump={name:'💥 Bumper Island',unit:'🏝️',how:'Every 2 seconds on the island = 1 point…',len:40, …}`
   (`how` is plain text, with no `<h3>`.) Then delete the whole "plug them into the lobby" section at the bottom, and remove `typeof GAMES==='undefined'` from the check at the top.
2. Either keep them in one file (fine, since they share helpers) and add `<script src="minigames.js"></script>` after the other game scripts at the bottom of `index.html`, or split them into `games/<name>.js` files.
3. Test (see below) and open a pull request. New games are ticked automatically when they're switched on, as long as the host hasn't changed the list.

## The steps (git)
1. Get the latest: `git checkout main && git pull`
2. Make a branch for the game: `git checkout -b game/<name>` (for example `game/tug-of-war`)
3. Create `games/<name>.js` (copy the template below).
4. In `index.html`, add **one line** next to the other game scripts at the bottom:
   `<script src="games/<name>.js"></script>`
5. Test it (see "Testing" below).
6. Push the branch: `git push -u origin game/<name>`, then open a **pull request** into `main`. Give it a plain-language title and description: what the game is, how you play, what you tested.
7. **Don't merge it yourself.** The main session tests it with the map, robots and other games, adds the version log entry, merges it, and puts it online.

If `main` changed while you worked: `git pull origin main` into your branch before pushing. Since you only touch your own file plus one line, clashes should be rare.

## How a mini game works
- **One phone is the host (referee).** The host runs the game logic about 30 times a second and sends a "snapshot" to everyone about 15 times a second. Every phone (the host too) draws the snapshot.
- Other phones only send **input**: where their finger is (handled for you), or their own messages.
- The game world is **100 wide × 160 tall** (`W`, `H`), portrait. The screen scales it to fit. A score bar covers the top 12 units, so keep play below about y = 13.
- Scores: put each player's score in `G.p[id].s`. The score bar and the results screen use it automatically. In map mode, the top 3 get bonus steps.

## Template: `games/<name>.js`
```js
'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
MG.mygame={
  name:'🎯 My Game',   // shown in the lobby list and How to play (emoji first)
  unit:'🎯',           // shown next to scores on the results screen
  len:30,              // seconds (debug "fast" mode makes it 8)
  how:'One or two kid-friendly sentences: what to do and how to score.',

  // ---- runs on the HOST only ----
  init(G){ /* set up the world: G.things=[] … (G.seed is a random number shared with everyone) */ },
  add(G,id){ /* a player joins: G.p[id] already is {s:0}; add x, y, etc. */ },
  input(G,id,x,y){ /* finger position from player id (world units) */ },
  tick(G,dt){ /* move things, check catches, update G.p[id].s. dt = seconds since last tick */ },
  snap(G){ return { /* the small data every phone needs to draw: round numbers! */ } },
  over(G,dt){ return false },          // optional: return true to end early

  // ---- runs on EVERY phone ----
  draw(c,s){ /* draw snapshot s on canvas c (world units). The score bar + timer are drawn for you */ },
  reset(){ },                          // optional: clear this phone's own state when a game starts
  tap(x,y){ },                         // optional: if present, taps go here instead of finger-following
  msg(G,from,m){ },                    // optional (host): your own messages, sent with net.send({t:'gm',...},hostId)
};
```
The three existing games are good examples:
- `games/stars.js`: finger-following movement, bumping, and robots that chase things
- `games/pong.js`: each player owns a side, with speed limits and robot aim errors
- `games/beads.js`: each phone plays its own copy (from `G.seed` with `rng(seed)`), taps, its own messages, and showing everyone's progress

## Things you can use (they already exist)
- `players[id]`: `{name, pet (emoji), color, bot, lvl}`
- `lvl(id)`: **-1 for a person**, or **0 Easy / 1 Medium / 2 Hard** for a robot. Every game must let robots play, and harder robots should play better. Easy should be beatable by a young child.
- `net.id`: this phone's player id. Use it to highlight "YOU" (for example with a white ring).
- `smooth(key,x,y)`: makes movement look smooth between snapshots.
- `round(c,x,y,w,h,r)`: rounded rectangle. `beep(freq,seconds,type)`: simple sound (respects the sound switch).
- `rng(seed)`: a random-number maker that gives the same numbers on every phone.
- `FLAGS`: debug switches (for example `FLAGS.peek`).

## Rules for a good Party Island game
- **Made for kids:** big things to tap, one simple idea, explained in one or two sentences, playable in 30–60 seconds.
- **2 to 4 players at once,** plus robots. It must also work with 1 person + robots.
- **Colour plus symbol:** never use colour alone to tell things apart (for colour-blind players). Bead Sort uses ● ▲ ■ ★.
- **Small:** no image or sound files. Use emoji, canvas drawing and `beep()`. Aim for under 8 KB per game.
- **Keep snapshots small:** round numbers (`+x.toFixed(1)`), send only what's needed for drawing.
- Don't use `alert()` / `confirm()` popups.
- Snapshot keys must not reuse `t`, `g`, `len`, `seed`, `time`, `cd` or `sc` (the main game uses those).
- Put shared helpers inside your file (or wrap the file in `(function(){ … })()`), so names don't clash with other games.

## Testing
- Add `?local&fast` to the address and open it in **two tabs of the same browser**. The tabs talk to each other with no internet, and games last 8 seconds.
  For example: run `python3 -m http.server` in the project folder, then open `http://localhost:8000/?local&fast` in two tabs.
- Make a room in one tab and join it from the other. In the lobby, tick **only your game**, choose 🎮 Mini game mode, add a robot or two, and press Start.
- Check: both tabs see the same thing, scores add up, robots play at all three levels, the results screen is right, and there are no errors in the console.
- Debug mode (tap the **y** in "Zachery" in the bottom right corner) has ⏩ fast games, ⏭️ end the game now, and 🤖 fill with robots.
