# Presentation Shell — Constraints

- **Imperative shell, functional core:** no game rule may be implemented in `src/render/`, `src/input.ts`, `src/hud.ts` or `src/main.ts`; they only translate between DOM/engine and core state.
- **Determinism preserved:** simulation advances only through fixed core ticks; test mode keeps `timeScale = 0` and advances exclusively via `stepFrames` (AGENTS.md E2E conventions).
- **Dev-only test API:** `__pcTestApi` is attached only under `VITE_TEST_MODE=1` and dynamically imported, so production builds never ship it.
- **E2E is state-first (T-4):** assertions read `getState()`; screenshots only for static screens or frames frozen with `freezeForSnapshot()`.
- **No new runtime dependencies** for rendering or UI.
- **One swap per press:** OS key-repeat filtered in `src/input.ts` (spec §5).
- **Entity reuse over rebuild:** board sync reuses `<pc-entity>` elements by stable names and mutates attributes in place; full `replaceChildren` rebuilds per tick are a defect (engine entity churn, flicker). The same applies to DOM overlays: HUD and screens rebuild only when their content changes.
- **Key literals, not key codes:** the keyboard mapping is defined on `KeyboardEvent.key` values — space is `' '`, not `'Space'`. `dispatchInput` never exercises the mapping, so bindings are tested with real `KeyboardEvent`s.
- **Cursor feedback is mandatory:** the active swap pair is highlighted whenever a solo game is playing or paused; a cursor that exists only in state is an incomplete feature.
- **The clock gates on simulating phases:** `stepFrames` advances any phase that simulates (playing, bonus round), not just the `playing` phase literal.
