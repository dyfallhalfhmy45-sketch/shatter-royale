# Shatter Royale — مقص الخريطة (DE3)

## Rules for editing this project
- Arabic RTL UI. No background music (short Web Audio effects only). Zero console errors.
- Developer credit: DE3. Support email: dyfallhalfhmy45@gmail.com.
- Do not remove features. See README.md for the list.
- Store: exactly the four products in `GUMROAD_PRODUCTS` (js/store.js). No skins pack. Never grant currency without server verification.
- No build step: classic scripts on `window.SR`, relative paths. After edits run `node build.mjs` to regenerate play.html.
- Online worlds are seeded: use `SR.rand` for anything that shapes the match world.
- Each weapon class keeps its own reload animation; the bazooka reload cannot be cancelled by dash.

## Added in v10
- Bot levels live in `SR.BOT_DIFFICULTY_PROFILES`; all movement goes through `updateBotAI` (state machine, limited turn rate).
- Melee goes through `SR.resolveMeleeHit`; parry is J / right click with a melee weapon.
- Starter maps (js/starters.js) are read by both browser and server; keep them finishable.
- Layers: scope overlay z-index 20, combat buttons 40, pause screen 50.
- Creator earnings are recorded only, never credited: balances are client-side.

## Map editor
- State lives in the central store in js/editor.js; every edit goes through `commit()` so undo/redo works.
- Map JSON is version 1; validate on both client (`fromPayload`) and server (`clean` in functions/api/ugc/ugc.mjs).
- Prices and the 1% fee are computed on the server from the stored map, never from the client.

## Check before finishing
`npm start`, open the game, try every tab, a match, the editor playtest; no console errors.

- v11: chat.js (قبل ui.js)، rotation.js (قبل world.js)، coop.js، spectate.js، functions/api/store (Firestore من الخادم فقط). لا ردود بوتات في الشات.
