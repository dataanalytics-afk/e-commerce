const tokens = {
  day: { background: "#faf8f4", surface: "#ffffff", text: "#202020", muted: "#5c554f", accent: "#f88828", accentText: "#a44d0a", border: "#d7cec2", success: "#246b42", danger: "#b0322c" },
  night: { background: "#171717", surface: "#242322", text: "#faf6ef", muted: "#cbc2b9", accent: "#f88828", accentText: "#f88828", border: "#655c53", success: "#7bd6a0", danger: "#ff9b94" },
};
const luminance = hex => {
  const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
};
let failed = false;
for (const [theme, palette] of Object.entries(tokens)) {
  for (const [foreground, background] of [["text", "background"], ["text", "surface"], ["muted", "background"], ["muted", "surface"], ["accentText", "background"], ["accentText", "surface"], ["success", "surface"], ["danger", "surface"]]) {
    const ratio = contrast(palette[foreground], palette[background]);
    console.log(`${theme} ${foreground}/${background}: ${ratio.toFixed(2)}:1`);
    if (ratio < 4.5) failed = true;
  }
  const button = contrast("#202020", palette.accent);
  console.log(`${theme} button text/accent: ${button.toFixed(2)}:1`);
  if (button < 4.5) failed = true;
}
if (failed) process.exitCode = 1;
