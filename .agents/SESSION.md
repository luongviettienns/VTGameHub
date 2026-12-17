# Session Memory

- **Goal**: Build VTGameHub (web mini board game hub for 2–4 friends, Next.js + Node.js/Socket.io).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room.
  - First game: Guess Who? (2–4 players), ring target (`A->B->C->A`), default fixed targets. Correct guesses finish the guesser's task but they must still answer. Wrong guesses force a question next turn. At round end with at most one unfinished player, rank by finish round then fewer misses, allowing ties. Only Hardcore has instant wins and elimination on a miss.
  - Decks: Phố đêm, Đoàn thám hiểm, Xưởng sáng tạo (24 per deck). Custom uses only the 2–4 submitted photos and names, one per player, with an honor-system notice. No filler.
  - Secrets are sampled independently with replacement. Random first starter. Rotate starters across 3/5/7-game series, redraw secrets, retain Custom photos. Score 5/3/2/1 less one per miss. In Hardcore skip eliminated players and reset only boards whose targets changed.
  - Remind at 20s and record unanswered at 45s. Yes, No and timeout all open private board editing for the current asker. Pause the affected turn on disconnect, resume with remaining time. Reserve each seat for 60s, then follow the mode-specific rules in docs/guess-who-spec.md.
  - Current player's POV shows a private deck HUD. Stage folds/reopens there. Confirm once, play matching 3D hand/card contact locally and an equal-duration generic gesture remotely behind opaque racks, then advance. No changes → Giữ nguyên. Guesses still resolve immediately.
  - Power-ups/support skills dropped.
- **Done**: Documented game logic & UI spec in `README.md` and `docs/guess-who-spec.md`; initialized and pushed public GitHub repo.
  - Original illustrated portrait masters and three deck catalogs in `shared/decks/` and `tools/decks/`. See `docs/decks/index.html` for the review UI. Answer hints, counts and filters are review-only. The room and fold studies use the matching Phố đêm print atlas. Keep the high-detail source on the HUD.
- **Next**: Review `docs/art/README.md`, `docs/art/turn-and-motion.md` and `docs/guess-who-phase-1.md`, then scaffold `client/`, `server/`, `shared/`. Blender studies are preproduction only. Guess Who has no runtime yet.
- **Game 02** Bom Nổ has a standalone browser and LAN prototype in games/ember. Reuses room A and night avatars. See games/ember/README.md for rules, tests and limitations.
- **Gotchas**: Custom mode relies on player honor system; show reminder before match start.
