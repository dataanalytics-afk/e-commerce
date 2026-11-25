import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("Pass a logo image path");
const { data } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const bins = new Map();
for (let i = 0; i < data.length; i += 3) {
  const [r, g, b] = data.subarray(i, i + 3);
  if (r > 242 && g > 242 && b > 242) continue;
  const key = [r, g, b].map(value => Math.round(value / 8) * 8).join(",");
  bins.set(key, (bins.get(key) ?? 0) + 1);
}
for (const [rgb, pixels] of [...bins].sort((a, b) => b[1] - a[1]).slice(0, 20)) {
  const hex = `#${rgb.split(",").map(value => Math.min(255, Number(value)).toString(16).padStart(2, "0")).join("")}`;
  console.log(`${hex} ${pixels}`);
}
