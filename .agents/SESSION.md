# Session Memory

- **Goal**: VTGameHub — multiplayer web mini board game hub for 2–4 friends (Node.js + `ws`, SQLite rooms, Render auto-deploy from `main`): Guess Who (`games/guess`), Bom Nổ (`games/ember`), XẠO! (`games/xao`), Tỷ Phú Phố Việt (`games/typhu`).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room (`?room=CODE`), host-controlled game switching, `vt.gfx` quality tiers (`low`/`medium`/`high`).
  - Tỷ Phú Phố Việt: keep 4 distinct 3D heroes always visible in all POVs with overhead seat-colored nickname pills (replacing `seatPin` numbers) and a dedicated `?` HUD Quick Guide separate from the full `Book` rulebook.
- **Done**:
  - All 4 games live with shared server (`games/ember/server.cjs`, `shared/rooms.cjs`), invite links, `101/101` `npm test` + `check_hud.py` (39 layouts) + Chrome smoke suites passing.
  - Bom Nổ (`ember`): `assets3d.js` optimization and deferred `E.leave`/`settleDeparted` bomb recall past `room.unlockAt`.
  - XẠO! (`xao`): 1-eye swollen/dark POV (`#eye`) + 3 procedural 3D cat emotes (`Lêu lêu`, `Sợ quá sợ quá`, `Hehe`) with FK smoothness audit (`< 0.045 rad/frame`), 60 FPS wakeup/idle sleep, and ephemeral WS sync (live players only, no bot/spectator emotes).
  - Tỷ Phú Phố Việt (`typhu`): Cycles hero vertex-bake, `?` Help Quick Guide & `MatchHud`, cut-in click-through fix, `Book.colors`/`Book.glass` dedup, and bomb-shield ripple tile fix.
- **Next**: Review working tree changes and push `main` to verify Render auto-deploy; decide on optional XẠO! cinematic polish.
- **Gotchas**:
  - Never call `bpy.ops.wm.read_factory_settings` in `blender-mcp` (unloads addon). Blender 5.3 GPU uses `CUDA` (not `OPTIX`).
  - Keep `three-bundle.min.js` + base64 `assets3d.js` classic IIFE (`file://` compatible); top-level `const` (`Ember`, `EmberFX`) not on `window`; `HoneyBrass` GLB blades need `doubleSided: true`.
  - `tools/typhu/online.py` asserts exact Vietnamese strings on `Book` `rules()` page 1 — do not alter `rules()` wording when editing Quick Guide (`helpPage`).
  - Run `tools/typhu/paint.py` / `light.py` with `PYTHONPATH=build/typhu/lib` (`skia`, `embreex` live there).
