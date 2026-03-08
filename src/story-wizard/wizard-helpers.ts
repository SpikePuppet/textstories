import { validateGame } from "../game/engine";
import type {
  GameChoice,
  GameDefinition,
  GameNode,
  GameNodeType,
  ValidationIssue,
  ValidationResult
} from "../game/types";

export interface StoryMetaInput {
  title: string;
  startNodeId: string;
  version?: string;
  userErrorMessage?: string;
}

export interface StoryChoiceInput {
  id: string;
  label: string;
  nextNodeId: string;
}

export interface StoryNodeInput {
  id: string;
  type: GameNodeType;
  text: string;
  choices?: StoryChoiceInput[];
}

export interface DraftSummary {
  serialized: string;
  validation: ValidationResult;
  deployable: boolean;
  deployCommand?: string;
  report: string;
}

function clean(value: string): string {
  return value.trim();
}

export function slugifyStoryName(input: string): string {
  const trimmed = clean(input).toLowerCase();
  const slug = trimmed
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug.length > 0 ? slug : "story";
}

export function normalizeStoryFileName(input: string, fallbackTitle: string): string {
  const raw = clean(input);
  const withoutJsonExt = raw.toLowerCase().endsWith(".json") ? raw.slice(0, -5) : raw;
  const base = withoutJsonExt.length > 0 ? withoutJsonExt : fallbackTitle;
  return `${slugifyStoryName(base)}.json`;
}

export function createChoice(input: StoryChoiceInput): GameChoice {
  return {
    id: clean(input.id),
    label: clean(input.label),
    nextNodeId: clean(input.nextNodeId)
  };
}

export function createNode(input: StoryNodeInput): GameNode {
  const id = clean(input.id);
  const text = clean(input.text);

  if (input.type === "scene") {
    return {
      id,
      type: "scene",
      text,
      choices: (input.choices ?? []).map(createChoice)
    };
  }

  const terminalNode: GameNode = {
    id,
    type: input.type,
    text
  };

  if (Array.isArray(input.choices) && input.choices.length > 0) {
    terminalNode.choices = input.choices.map(createChoice);
  }

  return terminalNode;
}

export function buildGameDefinition(meta: StoryMetaInput, nodes: StoryNodeInput[]): GameDefinition {
  const definition: GameDefinition = {
    meta: {
      title: clean(meta.title),
      startNodeId: clean(meta.startNodeId)
    },
    nodes: nodes.map(createNode)
  };

  const version = meta.version ? clean(meta.version) : "";
  if (version.length > 0) {
    definition.meta.version = version;
  }

  const userErrorMessage = meta.userErrorMessage ? clean(meta.userErrorMessage) : "";
  if (userErrorMessage.length > 0) {
    definition.meta.userErrorMessage = userErrorMessage;
  }

  return definition;
}

function formatIssue(issue: ValidationIssue): string {
  const refs: string[] = [];
  if (issue.nodeId) {
    refs.push(`node=${issue.nodeId}`);
  }
  if (issue.choiceId) {
    refs.push(`choice=${issue.choiceId}`);
  }

  if (refs.length === 0) {
    return `- [${issue.code}] ${issue.message}`;
  }

  return `- [${issue.code}] ${issue.message} (${refs.join(", ")})`;
}

export function formatValidationReport(
  validation: ValidationResult,
  savedPath: string,
  deployCommand?: string
): string {
  const lines: string[] = [];
  const deployable = validation.errors.length === 0;

  lines.push(`Saved draft to ${savedPath}`);
  lines.push(`Deployable: ${deployable ? "yes" : "no"}`);
  lines.push(`Errors: ${validation.errors.length}`);

  if (validation.errors.length > 0) {
    lines.push("Error details:");
    lines.push(...validation.errors.map(formatIssue));
  }

  lines.push(`Warnings: ${validation.warnings.length}`);

  if (validation.warnings.length > 0) {
    lines.push("Warning details:");
    lines.push(...validation.warnings.map(formatIssue));
  }

  if (deployable && deployCommand) {
    lines.push(`Manual deploy: ${deployCommand}`);
  }

  return lines.join("\n");
}

export function createDraftSummary(definition: GameDefinition, savedPath: string): DraftSummary {
  const validation = validateGame(definition);
  const deployable = validation.errors.length === 0;
  const deployCommand = deployable
    ? `cp ${savedPath} public/game-definition.json`
    : undefined;

  return {
    serialized: `${JSON.stringify(definition, null, 2)}\n`,
    validation,
    deployable,
    deployCommand,
    report: formatValidationReport(validation, savedPath, deployCommand)
  };
}
