import { useEffect, useState } from "react";
import {
  createGame,
  getUserErrorMessageFromUnknown,
  isGameDefinition,
  validateGame
} from "./game/engine";
import { loadGameDefinition } from "./game/loader";
import type { GameNode, GameRuntime, HistoryEntry } from "./game/types";
import { GameScreen } from "./ui/GameScreen";

const DEFAULT_ERROR_MESSAGE =
  "The adventure is taking a short break right now. Please try again in a moment.";

type LoadStatus = "loading" | "ready" | "error";

export default function App() {
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [runtime, setRuntime] = useState<GameRuntime | null>(null);
  const [currentNode, setCurrentNode] = useState<GameNode | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [gameTitle, setGameTitle] = useState("Text Adventure");
  const [playerErrorMessage, setPlayerErrorMessage] = useState(DEFAULT_ERROR_MESSAGE);

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      setLoadStatus("loading");

      try {
        const loadedDefinition = await loadGameDefinition();
        const customMessage = getUserErrorMessageFromUnknown(loadedDefinition);
        if (customMessage && mounted) {
          setPlayerErrorMessage(customMessage);
        }

        if (!isGameDefinition(loadedDefinition)) {
          throw new Error("Loaded JSON did not match the expected game definition shape.");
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
        setLoadStatus("ready");
      } catch (error) {
        console.error("Failed to initialize game", error);

        if (!mounted) {
          return;
        }

        setRuntime(null);
        setCurrentNode(null);
        setHistory([]);
        setLoadStatus("error");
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
      setLoadStatus("error");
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
    } catch (error) {
      console.error("Failed to restart game", error);
      setLoadStatus("error");
    }
  };

  if (loadStatus === "loading") {
    return (
      <main className="status-screen">
        <h1>Loading adventure...</h1>
      </main>
    );
  }

  if (loadStatus === "error" || !runtime || !currentNode) {
    return (
      <main className="status-screen">
        <h1>Adventure unavailable</h1>
        <p>{playerErrorMessage}</p>
      </main>
    );
  }

  return (
    <GameScreen
      gameTitle={gameTitle}
      currentNode={currentNode}
      history={history}
      onChoose={handleChoice}
      onRestart={handleRestart}
    />
  );
}
