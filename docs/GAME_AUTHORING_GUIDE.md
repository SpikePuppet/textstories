# Game Authoring Guide

This framework treats your adventure as a graph:
- each scenario is a **node**
- each player action is a **choice edge** to another node

## File location

- Default deployed game file: `public/game-definition.json`
- You can replace this file with your own story.
- App config file: `public/game-config.json`

## JSON schema

```json
{
  "meta": {
    "title": "My Adventure",
    "startNodeId": "start",
    "version": "1.0.0",
    "userErrorMessage": "The adventure is unavailable right now."
  },
  "nodes": [
    {
      "id": "start",
      "type": "scene",
      "text": "You are in a room.",
      "choices": [
        {
          "id": "go_north",
          "label": "Go north",
          "nextNodeId": "north_room"
        }
      ]
    },
    {
      "id": "north_room",
      "type": "win",
      "text": "You found the exit."
    }
  ]
}
```

## Node types

- `scene`: intermediate node; must include at least one choice.
- `win`: terminal success node.
- `lose`: terminal failure node.

## Rules to keep your game valid

- Every node needs a unique `id`.
- `meta.startNodeId` must match an existing node id.
- Every `choice.nextNodeId` must point to an existing node.
- Choice `id` values should be unique within a node.

## Authoring tips

- Keep node text short and clear.
- Add loops intentionally for exploration/retry paths.
- Keep `label` values action-oriented (for example, `Open the chest`).
- Use `meta.userErrorMessage` for a custom player-facing fallback when loading fails.

## Local development with a disk file

You can load a JSON file from disk in dev mode with:

```bash
GAME_FILE_PATH=/absolute/path/to/game.json bun run dev
```

This path is server-only and not exposed to players.

## App config options

`public/game-config.json` controls non-story behavior:

```json
{
  "themeId": "dev",
  "history": {
    "enabled": true
  }
}
```

- `themeId`: active theme key.
- `history.enabled`: if `false`, transcript UI is removed entirely.
