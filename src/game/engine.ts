import type {
  GameChoice,
  GameDefinition,
  GameNode,
  GameRuntime,
  HistoryEntry,
  ValidationIssue,
  ValidationResult
} from "./types";

const NODE_TYPES = new Set(["scene", "win", "lose"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isChoice(value: unknown): value is GameChoice {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isString(value.id) &&
    value.id.length > 0 &&
    isString(value.label) &&
    value.label.length > 0 &&
    isString(value.nextNodeId) &&
    value.nextNodeId.length > 0
  );
}

function isNode(value: unknown): value is GameNode {
  if (!isRecord(value)) {
    return false;
  }

  if (!isString(value.id) || value.id.length === 0) {
    return false;
  }

  if (!isString(value.text) || value.text.length === 0) {
    return false;
  }

  if (!isString(value.type) || !NODE_TYPES.has(value.type)) {
    return false;
  }

  if (value.type === "scene") {
    return Array.isArray(value.choices) && value.choices.every(isChoice);
  }

  if (value.choices === undefined) {
    return true;
  }

  return Array.isArray(value.choices) && value.choices.every(isChoice);
}

export function isGameDefinition(value: unknown): value is GameDefinition {
  if (!isRecord(value)) {
    return false;
  }

  if (!isRecord(value.meta)) {
    return false;
  }

  if (!isString(value.meta.title) || value.meta.title.length === 0) {
    return false;
  }

  if (!isString(value.meta.startNodeId) || value.meta.startNodeId.length === 0) {
    return false;
  }

  if (value.meta.userErrorMessage !== undefined && !isString(value.meta.userErrorMessage)) {
    return false;
  }

  return Array.isArray(value.nodes) && value.nodes.every(isNode);
}

function error(code: string, message: string, nodeId?: string, choiceId?: string): ValidationIssue {
  return { code, message, nodeId, choiceId };
}

export function validateGame(definition: GameDefinition): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const nodeIds = new Set<string>();
  const nodesById = new Map<string, GameNode>();

  for (const node of definition.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(error("duplicate_node_id", `Duplicate node id: ${node.id}`, node.id));
      continue;
    }

    nodeIds.add(node.id);
    nodesById.set(node.id, node);

    if (node.type === "scene" && node.choices.length === 0) {
      errors.push(error("scene_without_choices", `Scene node '${node.id}' must include choices.`, node.id));
    }

    const seenChoiceIds = new Set<string>();
    if (Array.isArray(node.choices)) {
      for (const choice of node.choices) {
        if (seenChoiceIds.has(choice.id)) {
          errors.push(
            error(
              "duplicate_choice_id",
              `Choice id '${choice.id}' is duplicated in node '${node.id}'.`,
              node.id,
              choice.id
            )
          );
          continue;
        }

        seenChoiceIds.add(choice.id);
      }
    }
  }

  if (!nodesById.has(definition.meta.startNodeId)) {
    errors.push(
      error(
        "missing_start_node",
        `Start node '${definition.meta.startNodeId}' does not exist.`
      )
    );
  }

  for (const node of definition.nodes) {
    if (!Array.isArray(node.choices)) {
      continue;
    }

    for (const choice of node.choices) {
      if (!nodesById.has(choice.nextNodeId)) {
        errors.push(
          error(
            "missing_choice_target",
            `Choice '${choice.id}' in node '${node.id}' points to missing node '${choice.nextNodeId}'.`,
            node.id,
            choice.id
          )
        );
      }
    }
  }

  const reachable = new Set<string>();
  if (nodesById.has(definition.meta.startNodeId)) {
    const queue = [definition.meta.startNodeId];

    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId || reachable.has(currentId)) {
        continue;
      }

      reachable.add(currentId);
      const node = nodesById.get(currentId);
      if (!node || !Array.isArray(node.choices)) {
        continue;
      }

      for (const choice of node.choices) {
        if (!reachable.has(choice.nextNodeId)) {
          queue.push(choice.nextNodeId);
        }
      }
    }
  }

  for (const node of definition.nodes) {
    if (!reachable.has(node.id)) {
      warnings.push(
        error(
          "unreachable_node",
          `Node '${node.id}' is not reachable from start node '${definition.meta.startNodeId}'.`,
          node.id
        )
      );
    }
  }

  return { errors, warnings };
}

export function createGame(definition: GameDefinition): GameRuntime {
  const validation = validateGame(definition);
  if (validation.errors.length > 0) {
    throw new Error("Cannot create game runtime from invalid game definition.");
  }

  const nodesById = new Map(definition.nodes.map((node) => [node.id, node]));
  let currentNodeId = definition.meta.startNodeId;
  let history: HistoryEntry[] = [{ type: "start", nodeId: currentNodeId }];

  const getNode = (): GameNode => {
    const node = nodesById.get(currentNodeId);
    if (!node) {
      throw new Error(`Current node '${currentNodeId}' does not exist.`);
    }

    return node;
  };

  return {
    getCurrentNode: () => getNode(),
    choose: (choiceId: string) => {
      const currentNode = getNode();
      if (currentNode.type !== "scene") {
        throw new Error("Cannot choose an option from a terminal node.");
      }

      const selectedChoice = currentNode.choices.find((choice) => choice.id === choiceId);
      if (!selectedChoice) {
        throw new Error(`Choice '${choiceId}' does not exist for node '${currentNode.id}'.`);
      }

      currentNodeId = selectedChoice.nextNodeId;
      history = [
        ...history,
        {
          type: "choice",
          fromNodeId: currentNode.id,
          choiceId: selectedChoice.id,
          choiceLabel: selectedChoice.label,
          toNodeId: selectedChoice.nextNodeId
        }
      ];

      return getNode();
    },
    restart: () => {
      currentNodeId = definition.meta.startNodeId;
      history = [{ type: "start", nodeId: currentNodeId }];
      return getNode();
    },
    getHistory: () => [...history],
    isTerminal: () => getNode().type !== "scene"
  };
}

export function getUserErrorMessageFromUnknown(input: unknown): string | undefined {
  if (!isRecord(input) || !isRecord(input.meta)) {
    return undefined;
  }

  if (!isString(input.meta.userErrorMessage) || input.meta.userErrorMessage.length === 0) {
    return undefined;
  }

  return input.meta.userErrorMessage;
}
