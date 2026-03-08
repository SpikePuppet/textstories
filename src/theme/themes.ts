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
  dev: {
    id: "dev",
    label: "Dev",
    variables: {
      "--app-font-family": '"IBM Plex Sans", "Avenir Next", "Segoe UI", sans-serif',
      "--app-text-color": "#f3f2ec",
      "--app-background": "radial-gradient(circle at top, #284444 0%, #182326 45%, #0f1518 100%)",
      "--panel-border": "rgba(255, 255, 255, 0.2)",
      "--panel-background": "rgba(9, 16, 18, 0.68)",
      "--choice-background": "rgba(53, 95, 94, 0.4)",
      "--choice-hover-background": "rgba(69, 118, 117, 0.55)",
      "--restart-background": "rgba(89, 83, 50, 0.45)"
    }
  }
};

export const DEFAULT_THEME_ID = "dev";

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
