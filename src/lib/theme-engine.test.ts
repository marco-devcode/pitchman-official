import {
  UI_THRESHOLD,
  backgroundFor,
  buildTheme,
  contrastRatio,
  hexToRgb,
  rgbToHex,
  themeVariables,
} from "./theme-engine";

describe("theme-engine vivid colors with neutral text", () => {
  it("keeps vivid club colors untouched on dark background when they already meet UI 3:1", () => {
    const bg = backgroundFor("dark");
    const samples = ["#dc2626", "#2563eb", "#7c3aed", "#22c55e"];

    for (const hex of samples) {
      const built = buildTheme({ a1: hex, a2: "#0ea5e9", mode: "dark" });
      expect(contrastRatio(built.a1, bg)).toBeGreaterThanOrEqual(UI_THRESHOLD);
      expect(built.steps.a1).toBe(0);
      expect(rgbToHex(built.a1).toLowerCase()).toBe(hex);
    }
  });

  it("always resolves t1 and t2 to pure white in dark mode and pure black in light mode", () => {
    const dark = buildTheme({ a1: "#dc2626", a2: "#2563eb", mode: "dark" });
    expect(rgbToHex(dark.t1)).toBe("#ffffff");
    expect(rgbToHex(dark.t2)).toBe("#ffffff");
    expect(dark.steps.t1).toBe(0);
    expect(dark.steps.t2).toBe(0);

    const light = buildTheme({ a1: "#dc2626", a2: "#2563eb", mode: "light" });
    expect(rgbToHex(light.t1)).toBe("#000000");
    expect(rgbToHex(light.t2)).toBe("#000000");
    expect(light.steps.t1).toBe(0);
    expect(light.steps.t2).toBe(0);
  });

  it("adjusts extreme colors to reach UI_THRESHOLD on a1", () => {
    const darkBg = backgroundFor("dark");
    const blackTheme = buildTheme({ a1: "#000000", a2: "#000000", mode: "dark" });
    expect(contrastRatio(blackTheme.a1, darkBg)).toBeGreaterThanOrEqual(UI_THRESHOLD);

    const lightBg = backgroundFor("light");
    const whiteTheme = buildTheme({ a1: "#ffffff", a2: "#ffffff", mode: "light" });
    expect(contrastRatio(whiteTheme.a1, lightBg)).toBeGreaterThanOrEqual(UI_THRESHOLD);
  });

  it("picks crisp black or white text on solid fills and emits valid HSL --primary-foreground", () => {
    const neon = buildTheme({ a1: "#ace504", a2: "#00d9ff", mode: "dark" });
    expect(neon.onFill).toBe("#000000");
    expect(themeVariables(neon, "dark")["--primary-foreground"]).toBe("0 0% 0%");

    const blue = buildTheme({ a1: "#2563eb", a2: "#7c3aed", mode: "dark" });
    expect(blue.onFill).toBe("#ffffff");
    expect(themeVariables(blue, "dark")["--primary-foreground"]).toBe("0 0% 100%");

    const red = buildTheme({ a1: "#dc2626", a2: "#991b1b", mode: "dark" });
    expect(red.onFill).toBe("#ffffff");
    expect(themeVariables(red, "dark")["--primary-foreground"]).toBe("0 0% 100%");
  });

  it("emits consistent CSS variables derived from vivid accents", () => {
    const built = buildTheme({ a1: "#dc2626", a2: "#2563eb", mode: "dark" });
    const vars = themeVariables(built, "dark");

    expect(vars["--a1"]).toBe(rgbToHex(built.a1));
    expect(vars["--a2"]).toBe(rgbToHex(built.a2));
    expect(vars["--t1"]).toBe("#ffffff");
    expect(vars["--t2"]).toBe("#ffffff");
    expect(vars["--primary"]).toBe(built.hsl.primary);
    expect(vars["--brand-green"]).toBe(built.hsl.brandGreen);
    expect(contrastRatio(hexToRgb(vars["--a1"]), backgroundFor("dark"))).toBeGreaterThanOrEqual(
      UI_THRESHOLD
    );
  });
});
