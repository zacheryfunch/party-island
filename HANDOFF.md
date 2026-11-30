# Party Island — where we are (handoff note)

Paused on Sun 29 Nov 2026, ~22:15, so Zach can continue on another computer.

## The idea
A party game for phones. Everyone on the **same Wi‑Fi**, each on their own phone, playing **live mini games together** (bumping, chasing the same stars). A **map** (board path of ~30 spaces) links the rounds: roll, move, play a mini game, the winner gets bonus steps, and the first to reach the treasure wins. 2 to 4 players. No server of our own. Keep the file size small. Made for kids.

## Decisions made
- GitHub repo: `zacheryfunch/party-island` (public), so it can go on GitHub Pages.
- Connection: **Trystero 0.21.8, "nostr" version**, saved as `net.js` (19 KB). The new 0.27 version is 150 KB, too big. This is the same tool family as Pong Online.
- Phones join with a **4-letter room code**. The room creator's phone is the **referee/host**: it runs the game, the others send their finger position, and the host sends back positions about 15 times a second.
- Test mode: add `?local` to the address and tabs in the same browser talk directly, with no internet needed.
- Everything is in `index.html` (no images or sound files: emoji, canvas drawing, and beeps made in code).

## Done (stage 1 + 2)
- Home screen: name, pick an animal (🐸🐵🐱🐶🐰🦊🐼🐧🐯🐨), "Make a room" / join with a code. A `?room=ABCD` link pre-fills the code.
- Lobby: big room code, player list with colours, 👑 for the host, host has a Start button, max 4 players.
- **Star Grab**: 3‑2‑1 countdown, 30 seconds. Drag to move your animal, stars fall (🌟 big stars are worth 3), animals bump each other, score bar and timer, beeps.
- Results screen with medals, and the host takes everyone back to the lobby.
- Late joiners drop into a running game. If the host leaves, guests go back home with a message.
- **Tested automatically** with two pretend phones (local mode): joining, the lobby, a full game, results, back to the lobby. No errors.

## Next steps
1. ✅ GitHub Pages is on: https://zacheryfunch.github.io/party-island/
2. ✅ Real connection tested with two browser tabs: they found each other in about 10 seconds, a live game ran, and the "host left" message works. The room search now waits 30 seconds (it was 15).
3. Zach tests on two real phones on the same Wi‑Fi (not done yet).
4. ✅ **The map is built** (stage 3): 30 spaces snaking up the island to a 💎. Everyone rolls 🎲 at the same time (auto-roll after 25 s). 🚀 = +3, 🍌 = −2. Then Star Grab: 1st +3 steps, 2nd +2, 3rd +1 (ties share). First to the 💎 wins (ties go to the most stars), then a trophy screen and back to the lobby. Tested with two pretend phones for a whole party, no errors.
   Test tip: add `?local&fast` to the address for 6‑second mini games.
5. The other mini games, one at a time: Bumper Island, Tug of War, Hot Potato, Paint the Floor, Keep It Up (team game).
6. ✅ v1.3: QR code to join, green star counters, version number + log (bottom right; update the VERSIONS list in index.html with every change), "Make a room" moved into the name/animal box.
7. ✅ v1.4: ⚙️ menu (how to play, sound, back to lobby / leave — tap twice), 🤖 computer players (host adds in lobby; chase stars at 60% speed and sometimes pick the wrong star; roll automatically), Map mode or Mini game mode, tick which mini games to play (only Star Grab ready; others say "coming soon"). Test script ideas: ?local&fast.
8. ✅ v1.5: robot card (✏️ in lobby: name, icon, Easy/Medium/Hard — affects every game), 🏓 Pong (sides: bottom, top, left, right; top of court starts at y=13 under the score bar; misses give everyone else +1), 🟣 Bead Sort (same seeded puzzle on every phone, 4 colours with symbols ● ▲ ■ ★, 6 tubes; 1 point per full tube + 3/2/1 finishing bonus; robots finish a tube every ~17/11/6 s). Mini games live in the MG object in index.html (init/add/input/tick/snap/draw).
9. ✅ v1.6: Bead Sort lifts the whole matching group when tapped (moving already moved the group; only the drawing lifted one bead). Credits "made by Zachery Funch and Claude" next to the version; the "y" in "Zachery" is a hidden link (#debug) to the 🛠️ Debug panel: flags saved per phone (peek = see other players’ Bead Sort boards, fast = 8 s games, info = live info line), host shortcuts (fill with robots, end mini game, jump to space 27), one-computer test link. Opening the site with #debug at the end also opens it.
10. ✅ v1.7: debug switch "Keep debug mode on" (flag stay) shows a 🛠️ button top right on every screen that reopens the debug panel.
11. Polish: install to the home screen (PWA), nicer sounds.
- Later idea: phones side by side make one big playground.

## Two sessions (from 29 Nov 2026, 23:15)
- **Main session:** index.html (lobby, map, menus, robots, debug), version log, HANDOFF.md, testing + merging pull requests, publishing.
- **Mini games session:** one file per game in `games/`, on a branch `game/<name>`, then a pull request. Full rules in **GAMES.md** (also in the claude.ai project "party island").
- v1.8: the games were moved into games/stars.js, games/pong.js, games/beads.js. Games add themselves to `MG` (name, unit, how, len, init/add/input/tick/snap/draw, optional reset/tap/msg/over).

- v1.9 (29 Nov, ~23:55): merged branch game/eight-games (minigames.js: bump, potato, paint, lava, hill, fish, fruit, memory). Tested each with 2 phones + Easy and Hard robots, no errors. Note for the mini games session: Paint the Floor tells players apart by colour only, so it needs symbols or patterns (colour-blind rule).

- v1.11 (30 Nov, morning): merged 11 game branches (quickdraw, hideboom, shake, flipfind, face, tilt, micro, draw, ship, sling, pushoff). Each file is wrapped in its own (function(){…})(), so reused names like V are fine. Tested each with 2 phones + robots; the turn-based ones (hideboom, flipfind, tilt, draw) also at full length. 22 games, no errors.

## Zach's way of working
Plain, warm language. Explain → do → show what changed → let him test. Ask before new folders. Mark recommendations "(Recommended)". End by saying "Verified by me" or "test this".
