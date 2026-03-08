import type { GameNode, HistoryEntry } from "../game/types";

interface GameScreenProps {
  gameTitle: string;
  currentNode: GameNode;
  history: HistoryEntry[];
  onChoose: (choiceId: string) => void;
  onRestart: () => void;
}

function formatHistoryEntry(entry: HistoryEntry): string {
  if (entry.type === "start") {
    return `Started at '${entry.nodeId}'.`;
  }

  return `From '${entry.fromNodeId}', picked '${entry.choiceLabel}' and reached '${entry.toNodeId}'.`;
}

export function GameScreen({ gameTitle, currentNode, history, onChoose, onRestart }: GameScreenProps) {
  const isTerminal = currentNode.type !== "scene";

  return (
    <main className="app-shell">
      <section className="panel scene-panel">
        <h1>{gameTitle}</h1>
        <p className={`node-type node-type-${currentNode.type}`}>{currentNode.type.toUpperCase()}</p>
        <p className="scene-text">{currentNode.text}</p>

        {!isTerminal ? (
          <div className="choices">
            {currentNode.choices.map((choice) => (
              <button key={choice.id} type="button" onClick={() => onChoose(choice.id)}>
                {choice.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="terminal-message">
            {currentNode.type === "win" ? "You won this run." : "You lost this run."}
          </p>
        )}

        <button className="restart-button" type="button" onClick={onRestart}>
          Restart
        </button>
      </section>

      <aside className="panel history-panel">
        <h2>Transcript</h2>
        <ol>
          {history.map((entry, index) => (
            <li key={`${entry.type}-${index}`}>{formatHistoryEntry(entry)}</li>
          ))}
        </ol>
      </aside>
    </main>
  );
}
