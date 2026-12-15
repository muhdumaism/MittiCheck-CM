// Renders the PWA PNG icons from public/icons/icon.svg. Run: node scripts/make-icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const svg = fs.readFileSync("public/icons/icon.svg");
const out = "public/icons";

await sharp(svg, { density: 600 }).resize(192, 192).png().toFile(`${out}/icon-192.png`);
await sharp(svg, { density: 1200 }).resize(512, 512).png().toFile(`${out}/icon-512.png`);
// Maskable: art inside the 80% safe zone on a solid background.
const inner = await sharp(svg, { density: 1200 }).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#1f5f37" } })
  .composite([{ input: inner, gravity: "center" }])
  .png()
  .toFile(`${out}/icon-maskable-512.png`);
await sharp(svg, { density: 600 }).resize(180, 180).png().toFile(`${out}/apple-touch-icon.png`);
console.log("icons written");
