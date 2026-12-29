/** Draws the 1200 × 630 pictures shown when a page is shared. Run after changing an event's art. */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { artColors, artSize, artToSvg, type Art } from "../app/lib/art";
import { events } from "../supabase/seed/content";

await mkdir("public/social", { recursive: true });
const home: Art = { bg: "p", rows: ["............", "SbStSySkSbSt", "XbXtXyXkXbXt"] };
for (const [name, art] of [["hraver", home], ...events.map((e) => [e.slug, e.art] as const)] as const) {
  const { width, height } = artSize(art);
  const scale = Math.min(1200 / width, 630 / height);
  const poster = await sharp(Buffer.from(artToSvg(art)), { density: 72 * scale })
    .resize({ height: Math.round(height * scale), width: Math.round(width * scale) })
    .toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: artColors[art.bg] } })
    .composite([{ input: poster, gravity: "centre" }])
    .png({ palette: true })
    .toFile(`public/social/${name}.png`);
}
console.log(`${events.length + 1} pictures written to public/social.`);
