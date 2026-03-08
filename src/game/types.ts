export type GameNodeType = "scene" | "win" | "lose";

export interface GameChoice {
  id: string;
  label: string;
  nextNodeId: string;
}

interface BaseNode {
  id: string;
  text: string;
  type: GameNodeType;
}

export interface GameSceneNode extends BaseNode {
  type: "scene";
  choices: GameChoice[];
}

export interface GameTerminalNode extends BaseNode {
  type: "win" | "lose";
  choices?: GameChoice[];
}

export type GameNode = GameSceneNode | GameTerminalNode;

export interface GameMeta {
  title: string;
  startNodeId: string;
  version?: string;
  userErrorMessage?: string;
}

export interface GameDefinition {
  meta: GameMeta;
  nodes: GameNode[];
}

export interface ValidationIssue {
  code: string;
  message: string;
  nodeId?: string;
  choiceId?: string;
}

export interface ValidationResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface StartHistoryEntry {
  type: "start";
  nodeId: string;
}

export interface ChoiceHistoryEntry {
  type: "choice";
  fromNodeId: string;
  choiceId: string;
  choiceLabel: string;
  toNodeId: string;
}

export type HistoryEntry = StartHistoryEntry | ChoiceHistoryEntry;

export interface GameRuntime {
  getCurrentNode: () => GameNode;
  choose: (choiceId: string) => GameNode;
  restart: () => GameNode;
  getHistory: () => HistoryEntry[];
  isTerminal: () => boolean;
}
