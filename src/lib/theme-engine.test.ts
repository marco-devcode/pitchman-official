import {
  AA_THRESHOLD,
  UI_THRESHOLD,
  backgroundFor,
  buildTheme,
  contrastRatio,
  hexToRgb,
  rgbToHex,
  themeFill,
  themeVariables,
} from "./theme-engine";

describe("theme-engine vivid colors", () => {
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

  it("adjusts extreme colors to reach UI_THRESHOLD on a1 and AA_THRESHOLD on t1 fill", () => {
    const darkBg = backgroundFor("dark");
    const blackTheme = buildTheme({ a1: "#000000", a2: "#000000", mode: "dark" });
    expect(contrastRatio(blackTheme.a1, darkBg)).toBeGreaterThanOrEqual(UI_THRESHOLD);
    expect(
      contrastRatio(blackTheme.t1, themeFill(blackTheme.t1, 22, "dark"))
    ).toBeGreaterThanOrEqual(AA_THRESHOLD);

    const lightBg = backgroundFor("light");
    const whiteTheme = buildTheme({ a1: "#ffffff", a2: "#ffffff", mode: "light" });
    expect(contrastRatio(whiteTheme.a1, lightBg)).toBeGreaterThanOrEqual(UI_THRESHOLD);
    expect(
      contrastRatio(whiteTheme.t1, themeFill(whiteTheme.t1, 22, "light"))
    ).toBeGreaterThanOrEqual(AA_THRESHOLD);
  });

  it("picks crisp black or white text on solid fills", () => {
    expect(buildTheme({ a1: "#ace504", a2: "#00d9ff", mode: "dark" }).onFill).toBe("#000000");
    expect(buildTheme({ a1: "#2563eb", a2: "#7c3aed", mode: "dark" }).onFill).toBe("#ffffff");
    expect(buildTheme({ a1: "#dc2626", a2: "#991b1b", mode: "dark" }).onFill).toBe("#ffffff");
  });

  it("emits consistent CSS variables derived from vivid accents", () => {
    const built = buildTheme({ a1: "#dc2626", a2: "#2563eb", mode: "dark" });
    const vars = themeVariables(built, "dark");

    expect(vars["--a1"]).toBe(rgbToHex(built.a1));
    expect(vars["--a2"]).toBe(rgbToHex(built.a2));
    expect(vars["--primary"]).toBe(built.hsl.primary);
    expect(vars["--brand-green"]).toBe(built.hsl.brandGreen);
    expect(vars["--primary-foreground"]).toBe(built.onFill);
    expect(contrastRatio(hexToRgb(vars["--a1"]), backgroundFor("dark"))).toBeGreaterThanOrEqual(
      UI_THRESHOLD
    );
  });
});
