import { describe, expect, test } from "bun:test";
import {
  buildGameDefinition,
  createChoice,
  createDraftSummary,
  createNode,
  formatValidationReport,
  normalizeStoryFileName,
  slugifyStoryName
} from "./wizard-helpers";

describe("slug and file helpers", () => {
  test("slugifies mixed punctuation and spacing", () => {
    expect(slugifyStoryName("  Night Blade: Rise!!  ")).toBe("night-blade-rise");
  });

  test("falls back to a default slug when no valid characters are present", () => {
    expect(slugifyStoryName("###")).toBe("story");
  });

  test("normalizes file names and enforces json extension", () => {
    expect(normalizeStoryFileName("My Epic Story", "Ignored")).toBe("my-epic-story.json");
    expect(normalizeStoryFileName("already-good.json", "Ignored")).toBe("already-good.json");
  });

  test("uses title fallback when file name is blank", () => {
    expect(normalizeStoryFileName("", "Shadow Path")).toBe("shadow-path.json");
  });
});

describe("node and choice assembly", () => {
  test("creates trimmed choices", () => {
    expect(
      createChoice({
        id: " open_door ",
        label: " Open the door ",
        nextNodeId: " hallway "
      })
    ).toEqual({
      id: "open_door",
      label: "Open the door",
      nextNodeId: "hallway"
    });
  });

  test("creates scene nodes with choices", () => {
    expect(
      createNode({
        id: "start",
        type: "scene",
        text: "In the room",
        choices: [{ id: "go", label: "Go", nextNodeId: "win" }]
      })
    ).toEqual({
      id: "start",
      type: "scene",
      text: "In the room",
      choices: [{ id: "go", label: "Go", nextNodeId: "win" }]
    });
  });

  test("creates terminal nodes without choices by default", () => {
    expect(
      createNode({
        id: "end",
        type: "win",
        text: "Done"
      })
    ).toEqual({
      id: "end",
      type: "win",
      text: "Done"
    });
  });
});

describe("validation reporting and draft summary", () => {
  test("formats issue references with node and choice IDs", () => {
    const report = formatValidationReport(
      {
        errors: [
          {
            code: "missing_choice_target",
            message: "Broken edge.",
            nodeId: "start",
            choiceId: "bad_path"
          }
        ],
        warnings: []
      },
      "stories/broken.json"
    );

    expect(report).toContain("Saved draft to stories/broken.json");
    expect(report).toContain("Deployable: no");
    expect(report).toContain("(node=start, choice=bad_path)");
  });

  test("integration: invalid draft reports errors and is not deployable", () => {
    const definition = buildGameDefinition(
      {
        title: "Broken Story",
        startNodeId: "start"
      },
      [
        {
          id: "start",
          type: "scene",
          text: "Choose.",
          choices: [{ id: "bad_choice", label: "Break", nextNodeId: "missing_node" }]
        }
      ]
    );

    const summary = createDraftSummary(definition, "stories/broken-story.json");

    expect(summary.serialized).toContain('"title": "Broken Story"');
    expect(summary.deployable).toBe(false);
    expect(summary.deployCommand).toBeUndefined();
    expect(summary.validation.errors.some((issue) => issue.code === "missing_choice_target")).toBe(
      true
    );
    expect(summary.report).toContain("node=start");
    expect(summary.report).toContain("choice=bad_choice");
  });

  test("integration: valid minimal story is deployable and prints copy command", () => {
    const definition = buildGameDefinition(
      {
        title: "Minimal Story",
        startNodeId: "start",
        version: "1.0.0"
      },
      [
        {
          id: "start",
          type: "scene",
          text: "Begin",
          choices: [{ id: "to_end", label: "Finish", nextNodeId: "end" }]
        },
        {
          id: "end",
          type: "win",
          text: "Done"
        }
      ]
    );

    const summary = createDraftSummary(definition, "stories/minimal-story.json");

    expect(summary.validation.errors).toHaveLength(0);
    expect(summary.deployable).toBe(true);
    expect(summary.deployCommand).toBe(
      "cp stories/minimal-story.json public/game-definition.json"
    );
    expect(summary.report).toContain("Deployable: yes");
    expect(summary.report).toContain(
      "Manual deploy: cp stories/minimal-story.json public/game-definition.json"
    );
  });
});
