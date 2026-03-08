import { describe, expect, test } from "bun:test";
import { loadGameDefinition } from "./loader";

const gamePayload = {
  meta: { title: "Loader Game", startNodeId: "start" },
  nodes: [
    {
      id: "start",
      type: "scene",
      text: "Go",
      choices: [{ id: "end", label: "End", nextNodeId: "win" }]
    },
    {
      id: "win",
      type: "win",
      text: "Done"
    }
  ]
};

describe("loadGameDefinition", () => {
  test("loads production source when not in dev", async () => {
    const calls: string[] = [];

    const result = await loadGameDefinition({
      isDev: false,
      fetchImpl: async (input) => {
        calls.push(String(input));
        return new Response(JSON.stringify(gamePayload), { status: 200 });
      }
    });

    expect(calls).toEqual(["/game-definition.json"]);
    expect(result).toEqual(gamePayload);
  });

  test("loads development endpoint when configured", async () => {
    const calls: string[] = [];

    const result = await loadGameDefinition({
      isDev: true,
      fetchImpl: async (input) => {
        calls.push(String(input));
        return new Response(JSON.stringify(gamePayload), {
          status: 200,
          headers: { "x-game-source": "env" }
        });
      }
    });

    expect(calls).toEqual(["/__game"]);
    expect(result).toEqual(gamePayload);
  });

  test("falls back to default source when dev endpoint is not configured", async () => {
    const calls: string[] = [];

    const result = await loadGameDefinition({
      isDev: true,
      fetchImpl: async (input) => {
        calls.push(String(input));

        if (input === "/__game") {
          return new Response("", {
            status: 404,
            headers: { "x-game-source": "none" }
          });
        }

        return new Response(JSON.stringify(gamePayload), { status: 200 });
      }
    });

    expect(calls).toEqual(["/__game", "/game-definition.json"]);
    expect(result).toEqual(gamePayload);
  });

  test("throws when dev endpoint indicates an invalid configured file", async () => {
    const calls: string[] = [];

    const loadPromise = loadGameDefinition({
      isDev: true,
      fetchImpl: async (input) => {
        calls.push(String(input));
        return new Response(
          JSON.stringify({ error: "Unable to load development game file." }),
          {
            status: 500,
            headers: { "x-game-source": "env" }
          }
        );
      }
    });

    await expect(loadPromise).rejects.toThrow("Development game source failed to load");
    expect(calls).toEqual(["/__game"]);
  });

  test("ignores URL query parameters and always uses fixed source paths", async () => {
    const calls: string[] = [];

    await loadGameDefinition({
      isDev: false,
      fetchImpl: async (input) => {
        calls.push(String(input));
        return new Response(JSON.stringify(gamePayload), { status: 200 });
      }
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]).toBe("/game-definition.json");
    expect(calls[0]?.includes("?")).toBe(false);
  });
});
