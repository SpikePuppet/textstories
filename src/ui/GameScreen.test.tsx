import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { GameScreen } from "./GameScreen";
import type { GameNode, HistoryEntry } from "../game/types";

const history: HistoryEntry[] = [
  { type: "start", nodeId: "start" },
  {
    type: "choice",
    fromNodeId: "start",
    choiceId: "open-door",
    choiceLabel: "Open the door",
    toNodeId: "hall",
  },
];

describe("GameScreen", () => {
  test("renders choices for scene nodes", () => {
    const node: GameNode = {
      id: "start",
      type: "scene",
      text: "At the beginning",
      choices: [{ id: "open-door", label: "Open the door", nextNodeId: "hall" }],
    };

    const html = renderToStaticMarkup(
      <GameScreen
        gameTitle="Test"
        currentNode={node}
        history={history}
        historyEnabled={true}
        onChoose={() => {}}
        onRestart={() => {}}
      />,
    );

    expect(html.includes("Open the door")).toBe(true);
    expect(html.includes("Hide transcript")).toBe(true);
    expect(html.includes("You won this run")).toBe(false);
    expect(html.includes("You lost this run")).toBe(false);
  });

  test("renders terminal content for win nodes", () => {
    const node: GameNode = {
      id: "win",
      type: "win",
      text: "You did it",
    };

    const html = renderToStaticMarkup(
      <GameScreen
        gameTitle="Test"
        currentNode={node}
        history={history}
        historyEnabled={true}
        onChoose={() => {}}
        onRestart={() => {}}
      />,
    );

    expect(html.includes("You won this run.")).toBe(true);
    expect(html.includes("Restart")).toBe(true);
  });

  test("renders transcript entries", () => {
    const node: GameNode = {
      id: "hall",
      type: "scene",
      text: "In the hall",
      choices: [{ id: "continue", label: "Continue", nextNodeId: "end" }],
    };

    const html = renderToStaticMarkup(
      <GameScreen
        gameTitle="Test"
        currentNode={node}
        history={history}
        historyEnabled={true}
        onChoose={() => {}}
        onRestart={() => {}}
      />,
    );

    expect(html.includes("Started at &#x27;start&#x27;.")).toBe(true);
    expect(
      html.includes(
        "From &#x27;start&#x27;, picked &#x27;Open the door&#x27; and reached &#x27;hall&#x27;.",
      ),
    ).toBe(true);
  });

  test("hides transcript and toggle when history is disabled", () => {
    const node: GameNode = {
      id: "hall",
      type: "scene",
      text: "In the hall",
      choices: [{ id: "continue", label: "Continue", nextNodeId: "end" }],
    };

    const html = renderToStaticMarkup(
      <GameScreen
        gameTitle="Test"
        currentNode={node}
        history={history}
        historyEnabled={false}
        onChoose={() => {}}
        onRestart={() => {}}
      />,
    );

    expect(html.includes("Hide transcript")).toBe(false);
    expect(html.includes("Transcript")).toBe(false);
  });
});
