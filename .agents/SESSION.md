# Session Memory

- **Goal**: Build VTGameHub (web mini board game hub for 2–4 friends, Next.js + Node.js/Socket.io).
- **Decisions**:
  - Flow: Hub (`/`) -> Game page -> Create/Join room.
  - First game: Guess Who? (2–4 players), ring target (`A->B->C->A`), wrong guess = immediate elimination.
  - Decks: 3 system decks (topics TBD) + Custom mode (each player uploads 1 image + name, honor-system notice before start).
  - Power-ups/support skills dropped.
- **Done**: Documented game logic & UI spec in `README.md` and `docs/guess-who-spec.md`; initialized and pushed public GitHub repo.
- **Next**: Confirm 3 system deck themes (if ready) and scaffold `client/`, `server/`, `shared/`.
- **Gotchas**: Custom mode relies on player honor system; show reminder before match start.
