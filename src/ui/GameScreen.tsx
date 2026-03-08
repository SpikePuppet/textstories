import { useEffect, useState } from "react";
import type { GameNode, HistoryEntry } from "../game/types";

interface GameScreenProps {
  gameTitle: string;
  currentNode: GameNode;
  history: HistoryEntry[];
  historyEnabled: boolean;
  showDebugInfo: boolean;
  onChoose: (choiceId: string) => void;
  onRestart: () => void;
}

function formatHistoryEntry(entry: HistoryEntry): string {
  if (entry.type === "start") {
    return `Started at '${entry.nodeId}'.`;
  }

  return `From '${entry.fromNodeId}', picked '${entry.choiceLabel}' and reached '${entry.toNodeId}'.`;
}

export function GameScreen({
  gameTitle,
  currentNode,
  history,
  historyEnabled,
  showDebugInfo,
  onChoose,
  onRestart,
}: GameScreenProps) {
  const isTerminal = currentNode.type !== "scene";
  const [isHistoryVisible, setIsHistoryVisible] = useState(historyEnabled);
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    setIsHistoryVisible(historyEnabled);
  }, [historyEnabled]);

  return (
    <main className="app-shell">
      <nav className="top-bar">
        {historyEnabled ? (
          <button
            className="top-bar-button"
            type="button"
            onClick={() => setIsHistoryVisible((current) => !current)}
          >
            {isHistoryVisible ? "Hide transcript" : "Show transcript"}
          </button>
        ) : null}
        <button className="top-bar-button" type="button" onClick={onRestart}>
          Restart
        </button>
        <span className="top-bar-divider">|</span>
        <button
          className="top-bar-button"
          type="button"
          onClick={() => setShowAbout((current) => !current)}
        >
          About
        </button>
      </nav>

      {showAbout ? (
        <section className="about-screen">
          <h1>About</h1>
          <p className="about-text">
            Built with <strong>TextStories</strong>, a terminal-themed interactive
            fiction engine for the web.
          </p>
          <p className="about-text">
            Created by{" "}
            <a href="https://spikepuppet.io" target="_blank" rel="noopener noreferrer">
              Rhys Johns
            </a>{" "}
            /{" "}
            <a
              href="https://github.com/SpikePuppet"
              target="_blank"
              rel="noopener noreferrer"
            >
              SpikePuppet
            </a>
          </p>
          <button
            className="about-back"
            type="button"
            onClick={() => setShowAbout(false)}
          >
            {">"} Back
          </button>
        </section>
      ) : (
        <>
          <section className="scene-panel">
            <h1>{gameTitle}</h1>
            {showDebugInfo ? (
              <p className={`node-type node-type-${currentNode.type}`}>
                {currentNode.type.toUpperCase()}
              </p>
            ) : null}
            <p className="scene-text">{currentNode.text}</p>

            {!isTerminal ? (
              <ul className="choices">
                {currentNode.choices.map((choice) => (
                  <li
                    key={choice.id}
                    className="choice"
                    role="button"
                    tabIndex={0}
                    onClick={() => onChoose(choice.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onChoose(choice.id);
                      }
                    }}
                  >
                    {">"} {choice.label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="terminal-message">
                {currentNode.type === "win" ? "You won this run." : "You lost this run."}
              </p>
            )}
          </section>

          {historyEnabled && isHistoryVisible ? (
            <aside className="history-panel">
              <h2>Transcript</h2>
              <ol>
                {history.map((entry, index) => (
                  <li key={`${entry.type}-${index}`}>{formatHistoryEntry(entry)}</li>
                ))}
              </ol>
            </aside>
          ) : null}
        </>
      )}
    </main>
  );
}
