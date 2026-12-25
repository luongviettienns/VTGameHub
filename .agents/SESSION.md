# Session Memory

- **Goal**: VTGameHub — multiplayer web mini board game hub for 2–4 friends (Node.js + `ws`, SQLite rooms, Render auto-deploy from `main`): Guess Who (`games/guess`), Bom Nổ (`games/ember`), XẠO! (`games/xao`), Tỷ Phú Phố Việt (`games/typhu`).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room (`?room=CODE`), host-controlled game switching, `vt.gfx` quality tiers (`low`/`medium`/`high`).
  - Tỷ Phú Phố Việt: default `36` rounds (`[12, 60]`), VND currency (`unit = 1000` = `1tr`, `step = 500` = `500k`, starting `10tr`, `Y` double/≥11 bonus `2,5tr`), Lv2 houses, Chiếu Hoa `15s/20s/12s/8s`, 9 heroes incl. `hero6` Huấn Hoa Hồng (`+1tr` + buy/build discount + `+1tr` odd steal) and `hero8` CSGT + Hỏa Lò, same-tile Kéo Búa Bao duel, District Combo (`≥3/5` same district `+1tr`, `+2tr` in `Săn Combo`).
  - Match Variants (`PhoRules.variants`, Lobby + Local): `classic` (`Chuẩn`), `gold` (`Khu Vàng` random 1/8 district `+1tr` rent + board amber highlight, keeps Blue 0đ unbuilt & reverse free), `fast` (`Chiêu Nhanh` unlock V1, 4V cooldown synced w/ COD/Mask), `combo` (`Săn Combo`), `random` (`🎲` resolves at start).
  - UX & Pacing: Smart client `Auto-done` (`2000ms` countdown when empty `manage` turn, cancelled by tile inspect / Book / MatchHud) + online Emotes (`shared/rooms.cjs` `haha|salty|mercy|gg`, 2.8s server / 3s client CD, floating seat bubbles + `Live.onEmote`).
  - VND Event Tiles (`events` 7 tiles, `draws` 5 evenly spaced `[6,15,21,46]` + tile `62`, 40 buyable plots intact): Ô 10 Sầm Sơn (`±1,5tr`), Ô 17 Ga Hà Nội (`+1tr/−500k`), Ô 25 Điểm đón xe (`±500k`), Ô 37 Vé may mắn (`0/+500k/+1,5tr/+2,5tr`), Ô 45 Bưu điện (`+1tr` or COD `-500k` `-1V` CD), Ô 58 Hàng Mã (Lantern/Mask), Ô 64 Ống heo (`+500k/+1,5tr`).
- **Done**:
  - Modules split (`5457b4c`), VND conversion (`863faa7`), 7 VND events (`b107849`), Replayability upgrades (variants, `hero6`/`Y` balance, auto-done, online emotes), Book/README/picker hitbox polish (`543daed`).
  - `npm test` (115/115), `full_balance.cjs` (`2000 86420` -> `RBYF` all 9 heroes within `22%–27.3%`, `hero6` `24.95%`), `check_table.py`, `check_cinema.py`, `tools/check_typhu.py` PASS.
- **Next**: Start next feature cleanly in a new conversation (e.g., Ty Phu solo Bot AI; optional live `online.py --full` sanity pass).
- **Gotchas**:
  - Never call `bpy.ops.wm.read_factory_settings` in `blender-mcp`. Keep `'shield'` last in `PhoGame` `cards`. Never overwrite `hero0..hero7.png`. Keep `tools/typhu/online.py` Book Page 2 string `'Trùng số hoặc tổng từ 11'` intact.
  - `rooms.cjs` `emote` kind allowlists are mode-specific (`xao` vs `typhu`); `api.emote` only reaches clients whose WS completed ≥1 message (`ws.session` set).
