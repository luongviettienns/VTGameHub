# Ty Phu Replayability Upgrades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the 4 approved replayability upgrades for Tỷ Phú Phố Việt: lobby/local match variants (`classic`, `gold`, `fast`, `combo`, `random`), balance buffs (`hero6` + `Y` dice 2,5tr), smart client `auto-done` on empty `manage` turns, and online room emotes (`haha`, `salty`, `mercy`, `gg`).

**Architecture:** Extend `PhoRules` and `PhoGame` with pure deterministic variant/balance rules (`chargeRent` and `cooldown` shared across movement, fly, events, and UI). Extend `shared/rooms.cjs` to persist `room.variant`, resolve `'random'` at match kickoff, and allow `typhu` ephemeral `emote` packets via `api.emote`. Wire UI controls cleanly through `hud.js`, `table.js`, `map.js`, `lore.js`, and `companion.js` while leaving automated Playwright/node test flows race-free.

**Tech Stack:** Node.js (`node:test`, `node:sqlite`), `ws`, vanilla ES6 classic scripts, Canvas 2D HUD + Three.js, Python + Playwright verification.

**Spec:** [docs/superpowers/specs/2026-12-25-typhu-replayability-design.md](docs/superpowers/specs/2026-12-25-typhu-replayability-design.md)

## Global Constraints

- VND integer units only: `unit = 1000` (`1tr`), `step = 500` (`500k`), formatted via `PhoRules.money`/`moneySigned`.
- Classic script loading only in `games/typhu/index.html` (`file://` compatible, no bundler/ESM); existing test scripts expect global bindings (`PhoRules`, `PhoGame`, `Book`, `MatchHud`, `TownLore`, `HeroArt`).
- Preserve the Book Page 2 string `'Trùng số hoặc tổng từ 11'` asserted by `tools/typhu/online.py`.
- Keep all 40 buyable plots (`5/district`), keep Blue (`B`) rent-free (`0đ`) on unbuilt lots even inside `gold` or `combo` districts, and keep Boy Phố (`reverse`) rent-free.
- Run PowerShell commands with `;` + `$LASTEXITCODE` checks (Windows PowerShell 5.1, never `&&`/`||`).

## Review Focus

- **Random variant seeding & Gold District persistence:** Starting a `'random'` match must resolve once into `'gold' | 'fast' | 'combo'` (and `hot` in `0..7` for `'gold'`), survive SQLite reload intact without re-rolling, and leave `'classic'` / `'fast'` / `'combo'` with `hot = -1`.
- **Fast variant cooldown edge cases:** In `'fast'` mode (unlock round 1, cooldown 4 rounds), COD (`Ô 45`) and Hàng Mã Mask (`Ô 58`) must check `usedAt[i] + 4 - 1 > round(g)` so they never charge `-500k` or award a wasted `-1V` when the skill unlocks on the very next round anyway.
- **Gold District × Blue unbuilt × Boy Phố × Jack cap interaction:** `gold` (`+1tr`) only adds when `fee > 0` (so `B` still pays `0đ` on unbuilt plots and Boy Phố reverse stays `0đ`), stacks with `hasCombo` (`+1tr` in `gold` variant if ≥3/5 owned), and is still capped to `1tr` by `cap[i]` (Jack J97).
- **Online `emote` seat & mode isolation:** `typhu` must reject `xao` emote strings (`taunt`/`scared`/`hehe`), forfeited seats (`out[i]`), lobby state (`!room.game`), finished games (`phase === 'end'`), and `< 2800ms` spam; `xao` must still reject `typhu` strings (`haha`/`salty`/`mercy`/`gg`).
- **Auto-done safety against races & interrupting inspection:** `auto-done` must never fire while `Book.open`, `MatchHud.open`, `TownFx.inspectedTile() >= 0`, `TownFx.cutinLive(now)`, `travel`, `rolling`, `busy`, or after any manual tap/interaction in that `manage` turn, and must wait `>= 2200ms` so manual Playwright taps (`check_typhu.py`, `online.py`) never race.

---

### Task 1: Variants & Balance in `PhoRules` (`rules.js`)

**Files:**
- Modify: `games/typhu/rules.js:1-164`
- Test: `games/typhu/rules.test.cjs`

**Interfaces:**
- Produces on `PhoRules`:
  - `variants`: `['classic', 'gold', 'fast', 'combo']`
  - `variantPresets`: `['classic', 'gold', 'fast', 'combo', 'random']`
  - `defaultVariant`: `'classic'`
  - `validVariant(v, allowRandom = false): boolean`
  - `variantOf(g): 'classic' | 'gold' | 'fast' | 'combo'`
  - `create(count, first = 0, totalRounds = defaultRounds, variant = defaultVariant, hotDistrict = -1)` -> adds `{ ..., variant: v, hot: v === 'gold' && validHot ? hotDistrict : -1 }`
  - `chargeRent(g, i, tile, move): number` -> computes base rent (`landRent`/`houseRent`/`villaRent`), applies `+unit` for `gold` (`variantOf(g) === 'gold' && districtOf(tile) === g.hot`, setting `move.gold = true`), applies `+(variantOf(g) === 'combo' ? 2 : 1) * unit` for `hasCombo(g, tile)` (setting `move.combo = true`), applies `g.cap[i]` (`1tr` max, `move.capped = true`), pays via `pay(g, i, fee)`, credits `g.bank[other]`, sets `move.rent = paid`, returns `paid`.
  - Updated `resolve(...)`: Yellow (`Y`) `bonus = 5 * step` (`2500`) when `a === b || steps >= 15`.

- [ ] **Step 1: Write failing tests in `games/typhu/rules.test.cjs`**

Update the Yellow bonus assertion in `'all faces, selection before RNG, yellow bonus, and lap values'` from `2` to `2.5` (`(a===b||a+b>=11?5:0)*rules.step`), and add tests verifying:
1. `rules.variants`, `rules.variantPresets`, `rules.defaultVariant`, `rules.validVariant(...)`.
2. `'gold'` variant adds `+1tr` rent (`m.gold === true`, stacks with `hasCombo` for `+2tr` total), leaves Blue (`B`) unbuilt plots at `0đ` (`!m.gold`), and preserves Jack J97 `cap` (`1tr` max).
3. `'combo'` variant adds `+2tr` on `hasCombo(g, tile)` (`m.combo === true`) and drops back cleanly when liquidated below 3 plots.

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test games/typhu/rules.test.cjs`
Expected: FAIL (old `2*U` Yellow bonus + missing `validVariant`/`gold`/`combo` support).

- [ ] **Step 3: Implement variant metadata, `Y` 2,5tr bonus, and `chargeRent` in `games/typhu/rules.js`**

- Add `variants`, `variantPresets`, `defaultVariant`, `validVariant`, `variantOf`.
- Extend `create(...)` with `(count, first=0, totalRounds=defaultRounds, variant=defaultVariant, hotDistrict=-1)`.
- Update `Y` bonus in `resolve`: `if(mode==='Y' && (a===b||steps>=15))bonus=5*step`.
- Extract `chargeRent(g, i, tile, move)` and call it from `arrive(g)`. Export the new fields/helpers on `PhoRules`.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test games/typhu/rules.test.cjs`
Expected: PASS (all `rules.test.cjs` cases pass).

- [ ] **Step 5: Commit**

Run: `git add games/typhu/rules.js games/typhu/rules.test.cjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "rules: add match variants, shared chargeRent, and 2.5tr yellow bonus"`

---

### Task 2: Variants, Shared Cooldown, and Huấn Hoa Hồng Buff in `PhoGame` (`game.js`)

**Files:**
- Modify: `games/typhu/game.js:1-210, 290-335, 450-470, 520-532`
- Test: `games/typhu/game.test.cjs`

**Interfaces:**
- Consumes from `PhoRules`: `variantOf`, `validVariant`, `chargeRent`, `defaultVariant`, `step`, `unit`.
- Produces on `PhoGame`:
  - `cooldown(g): { start: number, rounds: number }` (`{ start: 1, rounds: 4 }` if `R.variantOf(g) === 'fast'` else `{ start: 2, rounds: 6 }`)
  - `start(n, now = Date.now(), first = ..., rng = Math.random, totalRounds = R.defaultRounds, variant = R.defaultVariant)`: resolves `'random'` via `['gold', 'fast', 'combo'][Math.floor(rng() * 3)]`, chooses `hot = v === 'gold' ? Math.floor(rng() * 8) : -1`, initializes `R.create(n, first, totalRounds, v, hot)`.
  - Updated `unlocked(g, i)` and `resolveEvent` COD (`Ô 45`) / Hàng Mã Mask (`Ô 58`) using `cooldown(g)`.
  - Updated `use` for `'hustle'`: always credits `g.bank[i] += U` and sets `g.discount[i] = true`; if `!selfOk && hit(g, t)`, additionally transfers `min(U, g.bank[t])` from `t` to `i`.
  - Updated `apply` `fly` branch calling `R.chargeRent(g, i, t, g.last)` (DRY with `arrive`).

- [ ] **Step 1: Write failing tests in `games/typhu/game.test.cjs`**

1. Update existing `'hero6 Huấn Hoa Hồng (hustle)'` expectations if needed (`hustle` now adds `+1tr` guaranteed + collects `1tr` on odd target = `+2tr` total cash + `discount`).
2. Add test `'match variants: random resolution, gold district fly rent, and fast 4-round cooldown incl. COD/Mask'`:
   - `G.start(4, 0, 0, seq(0, 0, 0, 0, .4), 36, 'random')` resolves to a valid non-random variant; `'gold'` assigns `g.hot` in `0..7` and charges `+1tr` on both walking and `fly` landing.
   - `'fast'` unlocks skills at round 1 (`g.turn = 0`) and re-unlocks after 4 rounds (`usedAt[0] = 0`, `round 4` -> `!unlocked`, `round 5` -> `unlocked`); COD (`Ô 45`) skips `-500k` when skill already unlocks next round (`usedAt[0] = 1` unlocks at round 5: at `turn = 8` (`round = 3`), `usedAt + 4 - 1 = 4 > 3` -> pays `-500k` and lowers `usedAt[0]` to `0`; at `turn = 12` (`round = 4`), `0 + 4 - 1 = 3` not `> 4` -> COD refunds `0đ`).
   - `'hustle'` on even use (`uses[0] = 1`) and when owning lots with no poorer rival STILL awards `+1tr` cash + `discount = true`.

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test games/typhu/game.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Implement `cooldown`, `start` variant handling, `fly` `R.chargeRent`, and `hustle` buff in `games/typhu/game.js`**

- Add `cooldown(g)`. Update `unlocked(g, i)` and `resolveEvent` (`onCd = g.usedAt[i] >= 0 && g.usedAt[i] + cooldown(g).rounds - 1 > round(g)`).
- Update `start(...)` signature and variant/hot resolution.
- Update `hustle` in `use(g, a)` to always `g.bank[i] += U; g.discount[i] = true` plus collect from `t` if `!selfOk && hit(g, t)`.
- Replace duplicate rent math in `apply`'s `fly` branch with `R.chargeRent(g, i, t, g.last)`.
- Export `cooldown` on `PhoGame`.

- [ ] **Step 4: Run tests and 8,000-game balance sim to verify pass & hero6 balance**

Run: `node --test games/typhu/rules.test.cjs games/typhu/game.test.cjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node tools/typhu/full_balance.cjs 2000 86420`
Expected: PASS; verify `hero6` winrate improved cleanly into ~`23–28%` band across `FF`/`FFF`/`FFFF`/`RBYF` (not broken/overtuned).

- [ ] **Step 5: Commit**

Run: `git add games/typhu/game.js games/typhu/game.test.cjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "game: add match variants, fast cooldown, and hero6 consistency buff"`

---

### Task 3: Server Room Variant & Online Emotes (`shared/rooms.cjs`)

**Files:**
- Modify: `shared/rooms.cjs:40-46, 86, 126-135, 198-206, 214, 286, 396`
- Test: `games/typhu/room.test.cjs`

**Interfaces:**
- Produces on `/typhu-api` and WS room RPC:
  - Accepts `variant` in `processRequest` params and `op: 'variant'` (host `i === 0`, `!room.game`, `match === room.match`, `PR.validVariant(variant, true)`). Also accepts optional `variant` on `op: 'create'` for `typhu`.
  - Returns `variant: room.variant ?? PR.defaultVariant` in room payload; SQLite `api.open` defaults missing `r.variant` cleanly.
  - Passes `room.variant ?? PR.defaultVariant` as 5th argument to `P.start(...)` on `op: 'start'`.
  - Preserves `r.variant` on `returnToLobby(r)`.
  - `op: 'emote'` supports `room.mode === 'xao'` (`['taunt','scared','hehe']`) and `room.mode === 'typhu'` (`['haha','salty','mercy','gg']`, active non-ended match and `!room.game.out[i]`, `2800ms` cooldown per seat).

- [ ] **Step 1: Write failing tests in `games/typhu/room.test.cjs`**

Add 2 tests:
1. `'host configures typhu match variant (classic/gold/fast/combo/random), resolves on start, persists across SQLite'`:
   - Checks default `'classic'`, rejects guest `op:'variant'`, rejects invalid `'mega'`, accepts `'gold'` & `'random'`, verifies SQLite persistence across `close`/`open`, verifies `start` resolves `'random'` into `['gold','fast','combo']` and locks `op:'variant'` mid-match.
2. `'typhu online emotes validate kinds, active seats, match end, and cooldown without breaking Xao'`:
   - Captures `api.emote`, verifies `haha`/`salty`/`mercy`/`gg` broadcast `{ i, kind }`, rejects `taunt`, rejects cooldown `< 2800ms`, rejects forfeited seat, rejects finished match.

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test games/typhu/room.test.cjs games/xao/room.test.cjs`
Expected: FAIL on new tests.

- [ ] **Step 3: Implement `variant` and `typhu` `emote` handling in `shared/rooms.cjs`**

- Add `variant` parameter in `processRequest` signature, allow `'variant'` in `op` check, store `variant: page === 'typhu' && PR.validVariant(variant, true) ? variant : PR.defaultVariant` on `create`, handle `op === 'variant'`, include `room.variant` in `start`, `publish` version key, and return object; default `r.variant ??= PR.defaultVariant` on SQLite load.
- Generalize `op === 'emote'` with `const emotes = xao ? ['taunt','scared','hehe'] : city ? ['haha','salty','mercy','gg'] : null` and `!(xao ? room.game.life[i] > 0 : !room.game.out[i])`.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test games/typhu/room.test.cjs games/xao/room.test.cjs`
Expected: PASS.

- [ ] **Step 5: Commit**

Run: `git add shared/rooms.cjs games/typhu/room.test.cjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "rooms: add typhu match variants and online emote broadcast"`

---

### Task 4: Variant Copy, Handbook, `MatchHud`, and Lore (`lore.js`, `companion.js`, `table.js`, `README.md`)

**Files:**
- Modify: `games/typhu/lore.js:3, 100-145, 165-205, 225-275`
- Modify: `games/typhu/companion.js:97-115, 195-218, 300-415`
- Modify: `games/typhu/table.js:15`
- Modify: `games/typhu/README.md`

**Interfaces:**
- Produces on `TownLore`:
  - `variantMeta`: `{ classic:{name:'Chuẩn',short:'Chuẩn',desc:'...'}, gold:{name:'Khu Vàng',short:'Khu Vàng',desc:'...'}, fast:{name:'Chiêu Nhanh',short:'Chiêu 4V',desc:'...'}, combo:{name:'Săn Combo',short:'Combo +2tr',desc:'...'}, random:{name:'Ngẫu nhiên',short:'Ngẫu nhiên',desc:'...'} }`
  - Updated `rollSummary`, `tileInfo`, `skillCutin` (`hustle`), `landCutin` (`move.gold` note, `combo` `+2tr` in `combo` variant).
- Updates `Book.rules()` & `Book.helpPages()` in `companion.js`:
  - Reflects Yellow (`Y`) `+2,5tr` while preserving `'Trùng số hoặc tổng từ 11'`, Huấn Hoa Hồng `+1tr + giảm giá`, dynamic cooldown & combo bonus when viewing live game, and `variant` chip + `PhoGame.cooldown(board)` in `MatchHud`.

- [ ] **Step 1: Verify existing assertions before editing**

Check `tools/typhu/online.py:100-106` mentally / verify our edits keep `'Ba cách tung · ' + count + ' người'`, `'Lấy 1tr ·'` / `'Trúng lấy 2tr'`, `'Thuê nhà 2tr'` / `'Thuê nhà 1tr'`, `'Trùng số hoặc tổng từ 11'`, `'Nhận 2tr'` / `'Nhận 3tr'`.

- [ ] **Step 2: Implement variant metadata, `gold` / `combo` / `fast` copy, and `hero6` / `Y` updates across `lore.js`, `companion.js`, `table.js`, and `README.md`**

- Wait for clean edits across all 4 files:
  - `lore.js`: export `variantMeta`; handle `move.gold` (`· Khu Vàng +1tr`) and `(g.variant==='combo'?'2tr':'1tr')` in `rollSummary`, `tileInfo`, `landCutin`, and update `skillCutin` `'hustle'` copy (`+1tr` always + `+1tr` drain when victim exists).
  - `companion.js`: update `Book.rules()` (`2,5tr`), `Book.helpPages()` (`2,5tr`, `Chiêu V1/4V` or current variant text), `MatchHud.paintPill` / `paintCard` (`PhoGame.cooldown(board)` for next-round tag, and 1 variant pill chip e.g. `Khu Vàng · Hồ Gươm`).
  - `table.js`: update `HeroArt.list[6]` (`hint: 'Nhận 1tr + giảm 2tr xây / 1tr mua'`, `tip: 'Lượt lẻ thu thêm 1tr người ít tài sản hơn'`).
  - `README.md`: document `2,5tr` Vàng, Huấn Hoa Hồng `+1tr + giảm giá`, 4 `Luật Phố`, `Emote`, and `Auto-done`.

- [ ] **Step 3: Run tests**

Run: `npm test`
Expected: PASS (`111+` tests pass).

- [ ] **Step 4: Commit**

Run: `git add games/typhu/lore.js games/typhu/companion.js games/typhu/table.js games/typhu/README.md; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "ui: add variant metadata, Gold/Fast/Combo copy, and balance docs"`

---

### Task 5: Variant Picker UI, Gold District Board Highlight, Auto-Done, and Emote HUD (`hud.js`, `table.js`, `map.js`)

**Files:**
- Modify: `games/typhu/hud.js:245-358`
- Modify: `games/typhu/table.js:1-60, 200-310, 415-455, 610-635`
- Modify: `games/typhu/map.js:1-20, 100-185, 255-315, 445-525, 660-760`
- Modify: `games/typhu/effects.js:285-310`

**Interfaces:**
- Produces in `table.js`:
  - `matchVariant` state (`'classic'`, shared between `hud.js` & `map.js` for local games).
  - Emote state & API: `EMOTE_UI` (`haha`, `salty`, `mercy`, `gg`), `triggerEmote(seat, kind, now)`, `sendEmote(kind)`, `clearEmotes()`, registered `Live.onEmote(...)` in `connectTable()`.
  - `playAction` handles `'variant*'` (lobby host only), `'emoteToggle'`, `'emote:*'`, `'emoteClose'`.
- Produces in `hud.js`:
  - `paintVariantPicker(cx, y, s, currentVariant, interactive, hotDistrict = -1)` rendered under `paintRoundPicker` in `roomHud` and local `picking` HUD (`seats > 1` or also `seats === 1`? Show on `seats > 1`, just like `paintRoundPicker`!).
  - Emote tray + bubble painter (`paintEmoteControls(now)`, `paintEmoteBubbles(now)`), plus `Auto-done` countdown badge on `'done'` button (`Xong · 2s` / `Xong · 1s`) when armed.
  - `move.gold` HUD tag (`Khu Vàng +1tr`).
- Produces in `map.js`:
  - `paintMap`: when `(travel?.before || game)?.variant === 'gold'` and `PhoRules.plots[i] && PhoRules.districtOf(i) === board.hot`, draw subtle golden dashed/warm border highlight (`#fbbf24`) around those 5 plots (when `!combo`, so combo's brighter animated gold aura still stands out cleanly!).
  - `tick(now)`: updates active emote lifetime (`dirty = true` while fading/active), arms/ticks `autoDone` (`2200ms` when empty `manage` & idle & `!Book.open && !MatchHud.open && TownFx.inspectedTile() < 0 && !TownFx.cutinLive(now)`), submits `playAction('done')` once per `(game.turn, game.rev)`. Any pointer down/action in `manage` (`activate`) sets `autoDoneBlocked = true` for that turn/rev so inspection is never interrupted.
  - `tableAction`: handles `'variant*'` when `!game && !room && picking && seats > 1` and passes `matchVariant` into `PhoGame.start(seats, Date.now(), first, Math.random, matchRounds, matchVariant)`.
  - First-turn variant banner: when entering `choose` on `turn === 0` (`before?.phase === 'pick' && g?.phase === 'choose'`) and `g.variant !== 'classic'`, set `roundNote` in `TownFx` (or via `receive`) announcing the active `Luật Phố`!

- [ ] **Step 1: Add variant picker in `hud.js` & wire `roomHud` / local setup in `table.js` + `map.js`**

- Add `paintVariantPicker` in `hud.js`, call it in `table.js` `roomHud` (shift glass card height slightly from `404*s` to `432*s` so round picker + variant picker + action buttons fit cleanly at `320x568` and `390x844`!), and in `hud.js` local `!game && picking` (`seats > 1`, check portrait mobile vertical spacing carefully so `seat`, `roundPicker`, `variantPicker`, and `Chọn nhân vật` button never overlap!).

- [ ] **Step 2: Add Emote UI, WS listener, `gold` tile highlights, and `autoDone` timer**

- Register `Live.onEmote` in `connectTable()` (`table.js`), clear emotes on `again`, room exit, or `changed` match; dismiss `emoteOpen` cleanly if player taps outside emote buttons before handling the tapped action.
- Render emote trigger button + 4-pill tray (`hud.js` / `table.js`) and `paintEmoteBubbles(now)` anchored cleanly beneath seat `i`'s wallet (board) or seat badge (`hoa`/`rps`/`pick`).
- Add `gold` plot borders in `map.js` `paintMap` and `move.gold` tag in `hud.js`.
- Add `roundNote` variant announcement in `effects.js` (`TownFx.change` on `pick -> choose` when `g.variant && g.variant !== 'classic'`), chained after opening card deal via `cutinRemaining(now)`.
- Add `autoDone` state & `2200ms` logic in `map.js` `tick(now)` + countdown label on `done` button in `hud.js` (`Xong · 2s`).

- [ ] **Step 3: Run full test & Playwright suites (`npm test`, `check_table.py`, `check_cinema.py`, `check_typhu.py`)**

Run:
`npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/typhu/check_table.py; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/typhu/check_cinema.py; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/check_typhu.py`
Expected: All PASS cleanly (zero viewport overlap, zero console/page errors, zero races on `done`).

- [ ] **Step 4: Commit**

Run: `git add games/typhu/hud.js games/typhu/table.js games/typhu/map.js games/typhu/effects.js; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "feat(typhu): add variant picker, gold district highlights, online emotes, and smart auto-done"`

---

### Task 6: E2E Online + Browser Verification, Visual Checks & Session Memory

**Files:**
- Modify: `tools/typhu/online.py`
- Modify: `.agents/SESSION.md`
- Temp verification script in artifact `scratch/`

- [ ] **Step 1: Extend `tools/typhu/online.py` to test variant selection + online emote broadcast**

- In `tools/typhu/online.py`: in lobby (`host`), test tapping a variant pill (`variantfast` or `variantrandom`), wait for guests to observe `room.variant`, tap back to `variantclassic` (or verify `game.variant` propagates when started), and during `online` turn verify tapping `'emoteToggle'` + `'emote:haha'` delivers emote packet cleanly to guest without throwing console/page errors!
- Also add an inline Playwright check in a scratch script (`scratch/verify_replay_ui.py`) testing:
  1. `roomHud` at `390×844` and `1280×720` with round picker + variant picker cleanly spaced.
  2. Local `seats=4` setup screen with variant pills cleanly spaced.
  3. `gold` district highlight on board + `MatchHud` `Khu Vàng` chip.
  4. Online `emote` tray open + active emote bubble on 2 seats at `390×844` and `900×620`.
  5. `auto-done` triggers after `~2.3s` on empty `manage` turn, AND stays paused when `TileCard` (`inspect`) is opened!

- [ ] **Step 2: Run full end-to-end & visual verification**

Run:
`npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node tools/typhu/full_balance.cjs 2000 86420; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/typhu/check_table.py; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/typhu/check_cinema.py; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python tools/check_typhu.py; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; python C:\Users\ASUS\.gemini\antigravity\brain\2cdb8374-f564-48d9-8535-40232c3fbc9f\scratch\verify_replay_ui.py`
Inspect every captured PNG with `read_file` to verify layout, readability, contrast, and non-overlapping touch targets.

- [ ] **Step 3: Update `.agents/SESSION.md` (<= 30 lines) and commit**

Run: `git add tools/typhu/online.py .agents/SESSION.md; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; git commit -m "test(typhu): cover online variants, emotes, auto-done, and update session note"`
