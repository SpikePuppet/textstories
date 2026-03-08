# TextStories

Graph-based text adventure framework built with React + TypeScript.

## Install

```bash
bun install
```

## Run in development

```bash
bun run dev
```

By default, the app loads `public/game-definition.json`.
App behavior config loads from `public/game-config.json`.

### Optional: load a local disk JSON file in development

Set the server-only `GAME_FILE_PATH` environment variable before starting Vite:

```bash
GAME_FILE_PATH=/absolute/path/to/my-game.json bun run dev
```

- This path is read only by the Vite dev server (`/__game`).
- The browser bundle does not receive the filesystem path.
- If loading fails, technical details are logged to the console and players see a friendly message.

## Build

```bash
bun run build
```

## Test

```bash
bun test
```

## Guides

- Game authoring: `docs/GAME_AUTHORING_GUIDE.md`
- Framework extension: `docs/EXTENDING_FRAMEWORK_GUIDE.md`
