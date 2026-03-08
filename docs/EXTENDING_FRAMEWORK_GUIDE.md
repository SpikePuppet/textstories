# Framework Extension Guide

Welcome. This is a practical extension map for building features quickly and safely. 🧰

This project is intentionally small and split into a few extension points.

## 🧱 Core architecture

- `src/game/types.ts`: domain types for game schema and runtime.
- `src/game/engine.ts`: pure graph validation + runtime traversal.
- `src/game/loader.ts`: game-source loading policy.
- `src/App.tsx`: app orchestration and error-state behavior.
- `src/ui/GameScreen.tsx`: rendering layer for node content and transcript.

## ⚙️ Add new game mechanics

1. Extend schema in `src/game/types.ts`.
2. Add validation logic in `validateGame` (`src/game/engine.ts`).
3. Apply runtime behavior in `createGame` (`src/game/engine.ts`).
4. Render new state in `src/ui/GameScreen.tsx`.
5. Add test coverage in `src/game/*.test.ts` and `src/ui/*.test.tsx`.

## 🧪 Common extension examples

### 🎒 Inventory flags

- Add optional fields to nodes/choices (for example, `grantsItem`, `requiresItem`).
- Track inventory in runtime state.
- Disable/hide invalid choices in UI.

### 🌿 Conditional branches

- Add `conditions` to choices.
- Evaluate conditions in runtime before allowing transitions.

### 📜 Richer transcript

- Extend history entries in `src/game/types.ts`.
- Update history push logic in runtime.
- Update formatting in `GameScreen`.

## 🛡️ Error-handling contract

- Technical details should remain in `console.error`/`console.warn`.
- Player UI should show friendly text only.
- Custom user-facing fallback can come from `meta.userErrorMessage`.

## 🔒 Source-loading contract

- No player-controlled URL parameters for choosing game source.
- Production/default source is fixed (`/game-definition.json`).
- Development disk-path loading is handled by Vite middleware via `GAME_FILE_PATH`.
