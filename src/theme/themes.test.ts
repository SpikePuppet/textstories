import { describe, expect, test } from "bun:test";
import { applyTheme, DEFAULT_THEME_ID, resolveTheme } from "./themes";

describe("themes", () => {
  test("resolves unknown theme IDs to dev", () => {
    const theme = resolveTheme("unknown-theme");
    expect(theme.id).toBe(DEFAULT_THEME_ID);
  });

  test("applies the dev theme variables", () => {
    const styleStore = new Map<string, string>();
    const originalDocument = globalThis.document;
    (globalThis as { document: Document }).document = {
      documentElement: {
        dataset: {},
        style: {
          setProperty: (name: string, value: string) => {
            styleStore.set(name, value);
          },
          getPropertyValue: (name: string) => styleStore.get(name) ?? ""
        }
      }
    } as unknown as Document;

    const theme = applyTheme("dev");

    expect(theme.id).toBe("dev");
    expect(document.documentElement.dataset.theme).toBe("dev");
    expect(document.documentElement.style.getPropertyValue("--app-text-color")).toBe("#f3f2ec");

    globalThis.document = originalDocument;
  });
});
