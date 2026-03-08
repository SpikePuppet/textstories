const DEV_GAME_ENDPOINT = "/__game";
const DEFAULT_GAME_ENDPOINT = "/game-definition.json";

export interface LoadGameDefinitionOptions {
  isDev?: boolean;
  fetchImpl?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  devGameEndpoint?: string;
  defaultGameEndpoint?: string;
}

async function parseJsonResponse(response: Response, sourceName: string): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error(`Game source '${sourceName}' did not return valid JSON.`);
  }
}

export async function loadGameDefinition(options: LoadGameDefinitionOptions = {}): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const isDev = options.isDev ?? import.meta.env.DEV;
  const devGameEndpoint = options.devGameEndpoint ?? DEV_GAME_ENDPOINT;
  const defaultGameEndpoint = options.defaultGameEndpoint ?? DEFAULT_GAME_ENDPOINT;

  if (isDev) {
    const devResponse = await fetchImpl(devGameEndpoint, { cache: "no-store" });
    if (devResponse.ok) {
      return parseJsonResponse(devResponse, devGameEndpoint);
    }

    const sourceHeader = devResponse.headers.get("x-game-source");
    if (sourceHeader === "env") {
      throw new Error(
        `Development game source failed to load from server path (status ${devResponse.status}).`
      );
    }

    if (devResponse.status !== 404) {
      throw new Error(`Unexpected response from ${devGameEndpoint}: ${devResponse.status}.`);
    }
  }

  const defaultResponse = await fetchImpl(defaultGameEndpoint, { cache: "no-store" });
  if (!defaultResponse.ok) {
    throw new Error(
      `Default game definition failed to load from ${defaultGameEndpoint} (status ${defaultResponse.status}).`
    );
  }

  return parseJsonResponse(defaultResponse, defaultGameEndpoint);
}
