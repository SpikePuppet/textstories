import { useEffect, useState } from "react";
import {
  createGame,
  getUserErrorMessageFromUnknown,
  isGameDefinition,
  validateGame,
} from "./game/engine";
import { loadGameDefinition } from "./game/loader";
import { applyTheme, DEFAULT_THEME_ID } from "./theme/themes";
import type { GameNode, GameRuntime, HistoryEntry } from "./game/types";
import { GameScreen } from "./ui/GameScreen";
import { loadGameConfig } from "./config/game-config";

const DEFAULT_ERROR_MESSAGE =
  "The adventure is taking a short break right now. Please try again in a moment.";

enum LoadStatus {
  LOADING,
  READY,
  ERROR,
}

export default function App() {
  const [loadStatus, setLoadStatus] = useState<LoadStatus>(LoadStatus.LOADING);
  const [runtime, setRuntime] = useState<GameRuntime | null>(null);
  const [currentNode, setCurrentNode] = useState<GameNode | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [gameTitle, setGameTitle] = useState("Text Adventure");
  const [playerErrorMessage, setPlayerErrorMessage] = useState(
    DEFAULT_ERROR_MESSAGE,
  );
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    applyTheme(DEFAULT_THEME_ID);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      setLoadStatus(LoadStatus.LOADING);

      try {
        const gameConfig = await loadGameConfig();
        applyTheme(gameConfig.themeId);
        if (mounted) {
          setThemeId(gameConfig.themeId);
          setHistoryEnabled(gameConfig.history.enabled);
        }

        const loadedDefinition = await loadGameDefinition();
        const customMessage = getUserErrorMessageFromUnknown(loadedDefinition);
        if (customMessage && mounted) {
          setPlayerErrorMessage(customMessage);
        }

        if (!isGameDefinition(loadedDefinition)) {
          throw new Error(
            "Loaded JSON did not match the expected game definition shape.",
          );
        }

        const validation = validateGame(loadedDefinition);
        if (validation.warnings.length > 0) {
          console.warn("Game definition warnings", validation.warnings);
        }

        if (validation.errors.length > 0) {
          console.error("Game definition errors", validation.errors);
          throw new Error("Loaded game definition is invalid.");
        }

        const gameRuntime = createGame(loadedDefinition);

        if (!mounted) {
          return;
        }

        setGameTitle(loadedDefinition.meta.title);
        setRuntime(gameRuntime);
        setCurrentNode(gameRuntime.getCurrentNode());
        setHistory(gameRuntime.getHistory());
        setHasStarted(false);
        setLoadStatus(LoadStatus.READY);
      } catch (error) {
        console.error("Failed to initialize game", error);

        if (!mounted) {
          return;
        }

        setRuntime(null);
        setCurrentNode(null);
        setHistory([]);
        setLoadStatus(LoadStatus.ERROR);
      }
    };

    void initialize();

    return () => {
      mounted = false;
    };
  }, []);

  const handleChoice = (choiceId: string) => {
    if (!runtime) {
      return;
    }

    try {
      const nextNode = runtime.choose(choiceId);
      setCurrentNode(nextNode);
      setHistory(runtime.getHistory());
    } catch (error) {
      console.error("Failed to apply choice", error);
      setLoadStatus(LoadStatus.ERROR);
    }
  };

  const handleRestart = () => {
    if (!runtime) {
      return;
    }

    try {
      const restartedNode = runtime.restart();
      setCurrentNode(restartedNode);
      setHistory(runtime.getHistory());
      setHasStarted(false);
    } catch (error) {
      console.error("Failed to restart game", error);
      setLoadStatus(LoadStatus.ERROR);
    }
  };

  if (loadStatus === LoadStatus.LOADING) {
    return (
      <main className="status-screen">
        <h1>Loading adventure...</h1>
      </main>
    );
  }

  if (loadStatus === LoadStatus.ERROR || !runtime || !currentNode) {
    return (
      <main className="status-screen">
        <h1>Adventure unavailable</h1>
        <p>{playerErrorMessage}</p>
      </main>
    );
  }

  if (!hasStarted) {
    return (
      <main className="start-screen">
        <h1>{gameTitle}</h1>
        <p>Press start when you are ready to begin.</p>
        <button type="button" onClick={() => setHasStarted(true)}>
          Start adventure
        </button>
      </main>
    );
  }

  return (
    <GameScreen
      gameTitle={gameTitle}
      currentNode={currentNode}
      history={history}
      historyEnabled={historyEnabled}
      showDebugInfo={themeId === "dev"}
      onChoose={handleChoice}
      onRestart={handleRestart}
    />
  );
}
