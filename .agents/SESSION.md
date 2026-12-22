# Session Memory

- **Goal**: VTGameHub — multiplayer web mini board game hub for 2–4 friends (Node.js + `ws`, SQLite rooms, Render auto-deploy from `main`): Guess Who (`games/guess`), Bom Nổ (`games/ember`), XẠO! (`games/xao`), Tỷ Phú Phố Việt (`games/typhu`).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room (`?room=CODE`), host-controlled game switching, `vt.gfx` quality tiers (`low`/`medium`/`high`).
  - Tỷ Phú Phố Việt: keep 4 distinct 3D heroes always visible in all POVs with overhead seat-colored nickname pills (replacing `seatPin` numbers) and a dedicated `?` HUD Quick Guide separate from the full `Book` rulebook.
- **Done**:
  - All 4 games live with shared server (`games/ember/server.cjs`, `shared/rooms.cjs`), invite links, and 97/97 `npm test` passing.
  - Bom Nổ & XẠO! graphics/bundle optimization (`assets3d.js` 3.07 MB, `gzip`/`br` >100 KB, quality-gated shaders/DPR/idle sleep).
  - Tỷ Phú Phố Việt Blender 5.3 hero polish & Cycles vertex-bake (`city.js`, `extras.webp`), overhead nicknames with 3-pass anti-overlap (`map.js`, `table.js`, `cinema.js`), and 2-page `?` HUD Quick Guide (`companion.js`, `map.js`).
- **Next**: Verify Render auto-deploy on `main` after push; iterate from live playtest feedback if needed.
- **Gotchas**:
  - Never call `bpy.ops.wm.read_factory_settings` in `blender-mcp` (unloads addon). Blender 5.3 GPU uses `CUDA` (not `OPTIX`).
  - Keep `three-bundle.min.js` + base64 `assets3d.js` classic IIFE (`file://` compatible); top-level `const` (`Ember`, `EmberFX`) not on `window`; `HoneyBrass` GLB blades need `doubleSided: true`.
  - `tools/typhu/online.py` asserts exact Vietnamese strings on `Book` `rules()` page 1 — do not alter `rules()` wording when editing Quick Guide (`helpPage`).
  - Run `tools/typhu/paint.py` / `light.py` with `PYTHONPATH=build/typhu/lib` (`skia`, `embreex` live there).
