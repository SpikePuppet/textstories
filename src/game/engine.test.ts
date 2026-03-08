import { describe, expect, test } from "bun:test";
import { createGame, getUserErrorMessageFromUnknown, validateGame } from "./engine";
import type { GameDefinition } from "./types";

const validGame: GameDefinition = {
  meta: {
    title: "Test Adventure",
    startNodeId: "start"
  },
  nodes: [
    {
      id: "start",
      type: "scene",
      text: "Start here",
      choices: [
        { id: "to_win", label: "Win", nextNodeId: "win" },
        { id: "to_loop", label: "Loop", nextNodeId: "start" }
      ]
    },
    {
      id: "win",
      type: "win",
      text: "You win"
    },
    {
      id: "lose",
      type: "lose",
      text: "You lose"
    }
  ]
};

describe("validateGame", () => {
  test("returns warnings for unreachable nodes", () => {
    const result = validateGame(validGame);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings.some((issue) => issue.code === "unreachable_node")).toBe(true);
  });

  test("fails when start node is missing", () => {
    const result = validateGame({
      ...validGame,
      meta: {
        ...validGame.meta,
        startNodeId: "missing"
      }
    });

    expect(result.errors.some((issue) => issue.code === "missing_start_node")).toBe(true);
  });

  test("fails when a scene has no choices", () => {
    const result = validateGame({
      ...validGame,
      nodes: [
        {
          id: "start",
          type: "scene",
          text: "No options",
          choices: []
        },
        {
          id: "win",
          type: "win",
          text: "You win"
        }
      ]
    });

    expect(result.errors.some((issue) => issue.code === "scene_without_choices")).toBe(true);
  });

  test("fails when a choice points at a missing node", () => {
    const result = validateGame({
      ...validGame,
      nodes: [
        {
          id: "start",
          type: "scene",
          text: "Broken",
          choices: [{ id: "bad", label: "Broken", nextNodeId: "ghost" }]
        }
      ]
    });

    expect(result.errors.some((issue) => issue.code === "missing_choice_target")).toBe(true);
  });

  test("fails when duplicate node IDs are present", () => {
    const result = validateGame({
      ...validGame,
      nodes: [
        {
          id: "start",
          type: "scene",
          text: "One",
          choices: [{ id: "to_win", label: "Win", nextNodeId: "win" }]
        },
        {
          id: "start",
          type: "win",
          text: "Duplicate"
        },
        {
          id: "win",
          type: "win",
          text: "Winner"
        }
      ]
    });

    expect(result.errors.some((issue) => issue.code === "duplicate_node_id")).toBe(true);
  });
});

describe("createGame", () => {
  test("progresses through choices and reaches terminal nodes", () => {
    const game = createGame(validGame);

    expect(game.getCurrentNode().id).toBe("start");
    expect(game.isTerminal()).toBe(false);

    const next = game.choose("to_win");
    expect(next.id).toBe("win");
    expect(game.isTerminal()).toBe(true);
    expect(game.getHistory()).toEqual([
      { type: "start", nodeId: "start" },
      {
        type: "choice",
        fromNodeId: "start",
        choiceId: "to_win",
        choiceLabel: "Win",
        toNodeId: "win"
      }
    ]);
  });

  test("throws when selecting from a terminal node", () => {
    const game = createGame(validGame);
    game.choose("to_win");

    expect(() => game.choose("to_win")).toThrow();
  });

  test("restart resets node and history", () => {
    const game = createGame(validGame);
    game.choose("to_win");

    const node = game.restart();
    expect(node.id).toBe("start");
    expect(game.getHistory()).toEqual([{ type: "start", nodeId: "start" }]);
  });

  test("supports cyclic graphs", () => {
    const game = createGame(validGame);

    game.choose("to_loop");
    game.choose("to_loop");

    expect(game.getCurrentNode().id).toBe("start");
    expect(game.getHistory()).toHaveLength(3);
  });
});

describe("getUserErrorMessageFromUnknown", () => {
  test("reads a custom player-facing error message from metadata", () => {
    const message = getUserErrorMessageFromUnknown({
      meta: {
        userErrorMessage: "Custom outage message"
      }
    });

    expect(message).toBe("Custom outage message");
  });
});
