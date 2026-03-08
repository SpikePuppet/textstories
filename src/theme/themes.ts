/** Theme definition used to map semantic CSS variables to concrete values. */
export interface ThemeDefinition {
  /** Stable key used in config and root dataset. */
  id: string;
  /** Human-readable label for tooling/settings UIs. */
  label: string;
  /** CSS variable map applied to the document root. */
  variables: Record<string, string>;
}

export const themes: Record<string, ThemeDefinition> = {
  matrix: {
    id: "matrix",
    label: "Matrix",
    variables: {
      "--app-font-family": '"Share Tech Mono", "Fira Mono", "Courier New", monospace',
      "--app-text-color": "#00ff41",
      "--app-text-muted": "rgba(0, 255, 65, 0.5)",
      "--app-text-glow": "0 0 8px rgba(0, 255, 65, 0.6)",
      "--app-background": "radial-gradient(ellipse at top, #020c02 0%, #000000 100%)",
      "--panel-border": "rgba(0, 255, 65, 0.18)",
      "--panel-background": "rgba(0, 8, 0, 0.75)",
      "--choice-background": "rgba(0, 255, 65, 0.08)",
      "--choice-hover-background": "rgba(0, 255, 65, 0.18)",
      "--restart-background": "rgba(0, 255, 65, 0.05)",
      "--node-scene-background": "rgba(0, 255, 65, 0.12)",
      "--node-win-background": "rgba(0, 255, 65, 0.25)",
      "--node-lose-background": "rgba(255, 40, 40, 0.2)"
    }
  },
  dev: {
    id: "dev",
    label: "Dev",
    variables: {
      "--app-font-family": '"IBM Plex Sans", "Avenir Next", "Segoe UI", sans-serif',
      "--app-text-color": "#f3f2ec",
      "--app-text-muted": "rgba(243, 242, 236, 0.5)",
      "--app-text-glow": "none",
      "--app-background": "radial-gradient(circle at top, #284444 0%, #182326 45%, #0f1518 100%)",
      "--panel-border": "rgba(255, 255, 255, 0.2)",
      "--panel-background": "rgba(9, 16, 18, 0.68)",
      "--choice-background": "rgba(53, 95, 94, 0.4)",
      "--choice-hover-background": "rgba(69, 118, 117, 0.55)",
      "--restart-background": "rgba(89, 83, 50, 0.45)",
      "--node-scene-background": "rgba(112, 188, 166, 0.2)",
      "--node-win-background": "rgba(124, 219, 130, 0.2)",
      "--node-lose-background": "rgba(220, 109, 109, 0.2)"
    }
  }
};

export const DEFAULT_THEME_ID = "matrix";

export function resolveTheme(themeId: string): ThemeDefinition {
  const fallbackTheme = themes[DEFAULT_THEME_ID];
  if (!fallbackTheme) {
    throw new Error(`Default theme '${DEFAULT_THEME_ID}' is not registered.`);
  }

  return themes[themeId] ?? fallbackTheme;
}

export function applyTheme(themeId: string): ThemeDefinition {
  const resolvedTheme = resolveTheme(themeId);
  const root = document.documentElement;

  root.dataset.theme = resolvedTheme.id;

  for (const [variableName, variableValue] of Object.entries(resolvedTheme.variables)) {
    root.style.setProperty(variableName, variableValue);
  }

  return resolvedTheme;
}
