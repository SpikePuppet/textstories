import { describe, expect, test } from "bun:test";
import { DEFAULT_GAME_CONFIG, loadGameConfig } from "./game-config";

describe("loadGameConfig", () => {
  test("loads valid config", async () => {
    const config = await loadGameConfig(async () => {
      return new Response(
        JSON.stringify({
          themeId: "dev",
          history: { enabled: false },
        }),
        { status: 200 },
      );
    });

    expect(config.themeId).toBe("dev");
    expect(config.history.enabled).toBe(false);
  });

  test("falls back to defaults when request fails", async () => {
    const config = await loadGameConfig(async () => {
      return new Response("", { status: 404 });
    });

    expect(config).toEqual(DEFAULT_GAME_CONFIG);
  });

  test("falls back to defaults when config shape is invalid", async () => {
    const config = await loadGameConfig(async () => {
      return new Response(
        JSON.stringify({
          history: { enabled: true },
        }),
        { status: 200 },
      );
    });

    expect(config).toEqual(DEFAULT_GAME_CONFIG);
  });
});
