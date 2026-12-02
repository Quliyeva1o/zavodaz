// Builds the WebP variants of the home hero photo (Figma 102:2063 / 669:18660, imageRef 7e31395…) into public/home/.
//   node --import tsx scripts/figma/hero-image.mts
// The source is the raw Figma image fill (design/manual-export/home/<imageRef>, gitignored, 4096×2730 JPEG). Figma applies an image
// filter saturation −0.4 to it, reproduced here (sharp modulate saturation 0.6). Widths: 640 (mobile 320 @2x), 960, 1520 (desktop 759 @2x).
// The generated files are committed; the script only has to run again when the designer replaces the photo.
import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "design/manual-export/home/7e3139595967a4c9127f35b4d23ec99c41c971d7";
const WIDTHS = [640, 960, 1520];
const SATURATION = 0.6; // Figma filters.saturation = -0.4

const input = await readFile(SOURCE);
await mkdir("public/home", { recursive: true });
for (const w of WIDTHS) {
  const info = await sharp(input).resize({ width: w }).modulate({ saturation: SATURATION }).webp({ quality: 80, effort: 6 }).toFile(`public/home/hero-${w}.webp`);
  console.log(`public/home/hero-${w}.webp ${info.width}×${info.height} ${info.size} B`);
}
