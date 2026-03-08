import { useEffect, useState } from "react";
import type { GameNode, HistoryEntry } from "../game/types";

interface GameScreenProps {
  gameTitle: string;
  currentNode: GameNode;
  history: HistoryEntry[];
  historyEnabled: boolean;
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
  onChoose,
  onRestart,
}: GameScreenProps) {
  const isTerminal = currentNode.type !== "scene";
  const [isHistoryVisible, setIsHistoryVisible] = useState(historyEnabled);

  useEffect(() => {
    setIsHistoryVisible(historyEnabled);
  }, [historyEnabled]);

  return (
    <main className="app-shell">
      <section className="scene-panel">
        <h1>{gameTitle}</h1>
        <p className={`node-type node-type-${currentNode.type}`}>
          {currentNode.type.toUpperCase()}
        </p>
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

        <div className="panel-controls">
          <button className="restart-button" type="button" onClick={onRestart}>
            Restart
          </button>
          {historyEnabled ? (
            <button
              className="history-toggle-button"
              type="button"
              onClick={() => setIsHistoryVisible((current) => !current)}
            >
              {isHistoryVisible ? "Hide transcript" : "Show transcript"}
            </button>
          ) : null}
        </div>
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
    </main>
  );
}
