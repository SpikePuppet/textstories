/** Allowed node categories in the adventure graph. */
export type GameNodeType = "scene" | "win" | "lose";

/** A directed edge from one node to another. */
export interface GameChoice {
  /** Stable identifier unique within a node's choices list. */
  id: string;
  /** Player-facing text shown as a button label. */
  label: string;
  /** Target node id reached when this choice is selected. */
  nextNodeId: string;
}

/** Shared shape across all node types. */
interface BaseNode {
  /** Global node identifier used by edges and startNodeId. */
  id: string;
  /** Narrative text shown when the node is active. */
  text: string;
  /** Discriminator for runtime behavior. */
  type: GameNodeType;
}

/** A non-terminal node that offers one or more choices. */
export interface GameSceneNode extends BaseNode {
  type: "scene";
  /** Available actions from this scene. */
  choices: GameChoice[];
}

/** A terminal node, optionally with editor convenience metadata. */
export interface GameTerminalNode extends BaseNode {
  type: "win" | "lose";
  choices?: GameChoice[];
}

/** Any node that can exist in a game definition. */
export type GameNode = GameSceneNode | GameTerminalNode;

/** Story-level metadata and app-facing fallback behavior. */
export interface GameMeta {
  /** Title displayed in the game UI and start screen. */
  title: string;
  /** Entry node id where a new run begins. */
  startNodeId: string;
  /** Optional content version for authors. */
  version?: string;
  /** Optional player-facing fallback text used during app-level load errors. */
  userErrorMessage?: string;
}

/** Full JSON payload for one adventure game. */
export interface GameDefinition {
  meta: GameMeta;
  nodes: GameNode[];
}

/** Structured validation issue emitted by semantic checks. */
export interface ValidationIssue {
  code: string;
  message: string;
  /** Optional owning node id for easier debugging. */
  nodeId?: string;
  /** Optional owning choice id for easier debugging. */
  choiceId?: string;
}

/** Validation output split into hard errors and soft warnings. */
export interface ValidationResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

/** First transcript event marking where the run begins. */
export interface StartHistoryEntry {
  type: "start";
  nodeId: string;
}

/** Transcript event for a player choice transition. */
export interface ChoiceHistoryEntry {
  type: "choice";
  fromNodeId: string;
  choiceId: string;
  choiceLabel: string;
  toNodeId: string;
}

/** Ordered transcript entries for a playthrough. */
export type HistoryEntry = StartHistoryEntry | ChoiceHistoryEntry;

/** Minimal runtime API used by the React app. */
export interface GameRuntime {
  getCurrentNode: () => GameNode;
  choose: (choiceId: string) => GameNode;
  restart: () => GameNode;
  getHistory: () => HistoryEntry[];
  isTerminal: () => boolean;
}
