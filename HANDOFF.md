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
1. Commit and push (done in this pause), then **turn on GitHub Pages** (Settings → Pages → main branch, root folder).
2. Test for real on two phones on the same Wi‑Fi: https://zacheryfunch.github.io/party-island/
3. Small check: in the automated test, closing the host's tab didn't show the "host left" message. That's probably just how the test closed the page, but it needs checking on real phones.
4. Build the **map** that links the rounds (stage 3).
5. The other mini games, one at a time: Bumper Island, Tug of War, Hot Potato, Paint the Floor, Keep It Up (team game).
6. Polish: install to the home screen (PWA), nicer sounds.
- Later idea: phones side by side make one big playground.

## Zach's way of working
Plain, warm language. Explain → do → show what changed → let him test. Ask before new folders. Mark recommendations "(Recommended)". End by saying "Verified by me" or "test this".
