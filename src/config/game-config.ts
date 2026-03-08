import { DEFAULT_THEME_ID } from "../theme/themes";

export interface GameConfig {
  themeId: string;
  history: {
    enabled: boolean;
  };
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  themeId: DEFAULT_THEME_ID,
  history: {
    enabled: true,
  },
};

function isGameConfig(value: unknown): value is GameConfig {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.themeId !== "string" || record.themeId.length === 0) {
    return false;
  }

  if (typeof record.history !== "object" || record.history === null) {
    return false;
  }

  const historyRecord = record.history as Record<string, unknown>;
  return typeof historyRecord.enabled === "boolean";
}

export async function loadGameConfig(
  fetchImpl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> = fetch,
): Promise<GameConfig> {
  try {
    const response = await fetchImpl("/game-config.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Config request failed with status ${response.status}.`);
    }

    const parsed = (await response.json()) as unknown;
    if (!isGameConfig(parsed)) {
      throw new Error("Config JSON did not match expected shape.");
    }

    return parsed;
  } catch (error) {
    console.error("Falling back to default game config", error);
    return DEFAULT_GAME_CONFIG;
  }
}
