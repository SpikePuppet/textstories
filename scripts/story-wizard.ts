#!/usr/bin/env bun
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createInterface, type Interface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import type { GameNodeType } from "../src/game/types";
import {
  buildGameDefinition,
  createDraftSummary,
  normalizeStoryFileName,
  type StoryChoiceInput,
  type StoryNodeInput
} from "../src/story-wizard/wizard-helpers";

interface StoryMetadataAnswers {
  title: string;
  fileName: string;
  version: string;
  userErrorMessage?: string;
}

function parseNodeType(inputValue: string): GameNodeType | undefined {
  const value = inputValue.trim().toLowerCase();
  if (value === "scene" || value === "s") {
    return "scene";
  }
  if (value === "win" || value === "w") {
    return "win";
  }
  if (value === "lose" || value === "l") {
    return "lose";
  }
  return undefined;
}

async function ask(
  rl: Interface,
  label: string,
  defaultValue?: string
): Promise<string> {
  const promptLabel = defaultValue ? `${label} (${defaultValue}): ` : `${label}: `;
  const answer = await rl.question(promptLabel);
  const trimmed = answer.trim();

  if (trimmed.length > 0) {
    return trimmed;
  }

  return defaultValue ?? "";
}

async function askNonEmpty(
  rl: Interface,
  label: string,
  defaultValue?: string
): Promise<string> {
  while (true) {
    const value = await ask(rl, label, defaultValue);
    if (value.trim().length > 0) {
      return value.trim();
    }
    output.write("Please enter a value.\n");
  }
}

async function askYesNo(
  rl: Interface,
  label: string,
  defaultYes = true
): Promise<boolean> {
  const hint = defaultYes ? "Y/n" : "y/N";
  while (true) {
    const answer = (await ask(rl, `${label} [${hint}]`)).trim().toLowerCase();

    if (answer === "") {
      return defaultYes;
    }
    if (answer === "y" || answer === "yes") {
      return true;
    }
    if (answer === "n" || answer === "no") {
      return false;
    }

    output.write("Please answer with y or n.\n");
  }
}

async function collectMetadata(rl: Interface): Promise<StoryMetadataAnswers> {
  const title = await askNonEmpty(rl, "Story title");
  const suggestedFileName = normalizeStoryFileName("", title).replace(/\.json$/, "");
  const fileNameInput = await ask(
    rl,
    "File name for stories/ (no extension needed)",
    suggestedFileName
  );
  const version = await ask(rl, "Version", "1.0.0");
  const userErrorMessage = await ask(rl, "Player-facing load error message (optional)");

  return {
    title,
    fileName: normalizeStoryFileName(fileNameInput, title),
    version,
    userErrorMessage: userErrorMessage.length > 0 ? userErrorMessage : undefined
  };
}

async function collectNodeType(rl: Interface): Promise<GameNodeType> {
  while (true) {
    const answer = await ask(rl, "Screen type [scene|win|lose]", "scene");
    const nodeType = parseNodeType(answer);

    if (nodeType) {
      return nodeType;
    }

    output.write("Choose one of: scene, win, lose.\n");
  }
}

async function collectChoices(rl: Interface): Promise<StoryChoiceInput[]> {
  const choices: StoryChoiceInput[] = [];
  while (await askYesNo(rl, "Add a choice to this scene?", choices.length === 0)) {
    output.write("\nChoice details\n");
    const id = await askNonEmpty(rl, "Choice id");
    const label = await askNonEmpty(rl, "Choice label");
    const nextNodeId = await askNonEmpty(rl, "Target screen id");
    choices.push({ id, label, nextNodeId });
  }
  return choices;
}

async function collectNodes(rl: Interface): Promise<StoryNodeInput[]> {
  const nodes: StoryNodeInput[] = [];

  while (true) {
    output.write(`\nScreen ${nodes.length + 1}\n`);
    const id = await askNonEmpty(rl, "Screen id");
    const type = await collectNodeType(rl);
    const text = await askNonEmpty(rl, "Screen text");

    if (type === "scene") {
      const choices = await collectChoices(rl);
      nodes.push({ id, type, text, choices });
    } else {
      nodes.push({ id, type, text });
    }

    const addAnother = await askYesNo(rl, "Add another screen?", true);
    if (!addAnother) {
      break;
    }
  }

  return nodes;
}

async function run(): Promise<void> {
  const rl = createInterface({ input, output });

  try {
    output.write("Story Wizard\n");
    output.write("Create a draft story JSON in stories/ and validate it.\n\n");

    const metadata = await collectMetadata(rl);
    const nodes = await collectNodes(rl);
    const startNodeIdDefault = nodes[0]?.id ?? "start";
    const startNodeId = await askNonEmpty(rl, "Start screen id", startNodeIdDefault);

    const definition = buildGameDefinition(
      {
        title: metadata.title,
        startNodeId,
        version: metadata.version,
        userErrorMessage: metadata.userErrorMessage
      },
      nodes
    );

    const outputDirectory = join(process.cwd(), "stories");
    const outputRelativePath = join("stories", metadata.fileName);
    const outputPath = join(outputDirectory, metadata.fileName);

    await mkdir(outputDirectory, { recursive: true });

    const summary = createDraftSummary(definition, outputRelativePath);
    await Bun.write(outputPath, summary.serialized);

    output.write(`\n${summary.report}\n`);
  } finally {
    rl.close();
  }
}

run().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Story wizard failed: ${message}`);
  process.exitCode = 1;
});
