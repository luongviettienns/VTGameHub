# Session Memory

- **Goal**: VTGameHub — multiplayer web mini board game hub for 2–4 friends (Node.js + `ws`, SQLite rooms, Render auto-deploy from `main`): Guess Who (`games/guess`), Bom Nổ (`games/ember`), XẠO! (`games/xao`), Tỷ Phú Phố Việt (`games/typhu`).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room (`?room=CODE`), host-controlled game switching, `vt.gfx` quality tiers (`low`/`medium`/`high`).
  - Tỷ Phú Phố Việt: default `36` rounds (`[12, 60]`), exact 1:1 dice steps (R/B `1–6`, Y `2–12`), VND currency (`unit = 1000` = `1tr`, `step = 500` = `500k`, starting `10tr`, `Y` double/≥11 bonus `2,5tr`), Lv2 houses, Chiếu Hoa `15s/20s/12s/8s`, 9 heroes incl. `hero6` Huấn Hoa Hồng (`+1tr` + buy/build discount + `+1tr` odd steal) and `hero8` CSGT + Hỏa Lò, same-tile Kéo Búa Bao duel, District Combo (`≥3/5` same district `+1tr`, `+2tr` in `Săn Combo`).
  - Match Variants (`PhoRules.variants`, Lobby + Local): `classic` (`Chuẩn`), `gold` (`Khu Vàng` random 1/8 district `+1tr` rent + board amber highlight, keeps Blue 0đ unbuilt & reverse free), `fast` (`Chiêu Nhanh` unlock V1, 4V cooldown synced w/ COD/Mask), `combo` (`Săn Combo`), `random` (`🎲` resolves at start).
  - UX & Pacing: Smart client `Auto-done` (`2000ms` countdown when empty `manage` turn, cancelled by tile inspect / Book / MatchHud) + online Emotes (`shared/rooms.cjs` `haha|salty|mercy|gg`, 2.8s server / 3s client CD, floating seat bubbles + `Live.onEmote`).
  - VND Event Tiles (`events` 7 tiles, `draws` 5 evenly spaced `[6,15,21,46]` + tile `62`, 40 buyable plots intact): Ô 10 Sầm Sơn (`±1,5tr`), Ô 17 Ga Hà Nội (`+1tr/−500k`), Ô 25 Điểm đón xe (`±500k`), Ô 37 Vé may mắn (`0/+500k/+1,5tr/+2,5tr`), Ô 45 Bưu điện (`+1tr` or COD `-500k` `-1V` CD), Ô 58 Hàng Mã (Lantern/Mask), Ô 64 Ống heo (`+500k/+1,5tr`).
- **Done**:
  - Modules split (`5457b4c`), VND conversion (`863faa7`), 7 VND events (`b107849`), Replayability upgrades (`9d7bba6..2ce293c`), Ember simultaneous elimination (`move.outs`) + `fan`/`smoke.py` timer race fix.
  - Full audit PASS: `npm test` (116/116) + 45k Ember fuzz, `online.py --full` (80 turns), `check_cinema.py`, `check_table.py`, `check_typhu.py`, `check_hub.py`, `check_recovery.py`, `check_xao.py`, `check_hud.py`, `ember/smoke.py`, `ember_cinema.py`, `check_load.cjs --mixed`, `check_gallery.py`.
  - Ty Phu exact 1:1 dice steps (`1–6` / `2–12`, `Y` bonus `≥11`, `stickers.webp` pick sprites & docs synced) + clear forced-liquidation cut-in/toast/ARIA alerts across roll, feast, fly, magnet & RPS resume.
- **Next**: Verify Render live deploy & monitor 1:1 dice pacing/balance if further tuning is needed.
- **Gotchas**:
  - Never call `bpy.ops.wm.read_factory_settings` in `blender-mcp`. Keep `'shield'` last in `PhoGame` `cards`. Never overwrite `hero0..hero7.png`. Keep `tools/typhu/online.py` Book Page 2 string `'Trùng số hoặc tổng từ 11'` intact.
  - `rooms.cjs` `emote` kind allowlists are mode-specific (`xao` vs `typhu`); `api.emote` only reaches clients whose WS completed ≥1 message (`ws.session` set).
