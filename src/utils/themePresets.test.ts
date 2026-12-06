import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  THEME_PRESETS,
  resolveThemePreset,
  getThemeMode,
  isDarkTheme,
  readStoredThemePreset
} from "./themePresets";

describe("themePresets", () => {
  it("resolves known presets and falls back cleanly to dark for unknown values", () => {
    assert.equal(resolveThemePreset("midnight").id, "midnight");
    assert.equal(resolveThemePreset("CYBERPUNK").id, "cyberpunk");
    assert.equal(resolveThemePreset("light").isDark, false);
    assert.equal(resolveThemePreset("non-existent").id, "dark");
    assert.equal(resolveThemePreset(null).id, "dark");
  });

  it("derives binary theme mode accurately across all presets", () => {
    for (const preset of THEME_PRESETS) {
      const mode = getThemeMode(preset.id);
      assert.equal(mode, preset.isDark ? "dark" : "light");
      assert.equal(isDarkTheme(preset.id), preset.isDark);
    }
    assert.equal(isDarkTheme("light"), false);
    assert.equal(isDarkTheme("dark"), true);
  });

  it("reads stored preset with fallback to vibecoder_theme", () => {
    const fakeStorage = (map: Record<string, string | null>) => ({
      getItem: (k: string) => (k in map ? map[k] : null)
    });

    assert.equal(
      readStoredThemePreset(fakeStorage({ vibecoder_theme_preset: "dracula", vibecoder_theme: "dark" })),
      "dracula"
    );
    assert.equal(
      readStoredThemePreset(fakeStorage({ vibecoder_theme_preset: "invalid", vibecoder_theme: "light" })),
      "light"
    );
    assert.equal(readStoredThemePreset(fakeStorage({})), "dark");
  });
});
