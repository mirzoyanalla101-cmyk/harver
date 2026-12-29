/**
 * HRAVER's sample posters are mosaics. Each cell is two characters: a shape and a colour.
 * "Sb" is a cobalt seat, "Cy" a yellow circle, ".." an empty cell.
 */
export interface Art {
  bg: ArtColor;
  rows: string[];
}

export const artColors = {
  b: "#2B3FF2",
  t: "#FF5A3D",
  p: "#FFB0D0",
  y: "#FFC629",
  g: "#0B7A55",
  k: "#1B1730",
  w: "#FFFFFF",
  l: "#DCD6FA",
} as const;

export type ArtColor = keyof typeof artColors;
export const CELL = 100;

/** SVG path data for one shape, drawn in a CELL × CELL box at the origin. */
export const shapes: Record<string, string> = {
  X: "M0 0H100V100H0Z",
  S: "M0 100V50A50 50 0 0 1 100 50V100Z", // seat
  s: "M0 0V50A50 50 0 0 0 100 50V0Z", // seat, upside down
  r: "M0 0H50A50 50 0 0 1 50 100H0Z", // seat facing right
  l: "M100 0H50A50 50 0 0 0 50 100H100Z", // seat facing left
  C: "M0 50A50 50 0 0 1 100 50A50 50 0 0 1 0 50Z",
  c: "M25 50A25 25 0 0 1 75 50A25 25 0 0 1 25 50Z",
  O: "M0 50A50 50 0 0 1 100 50A50 50 0 0 1 0 50ZM28 50A22 22 0 0 0 72 50A22 22 0 0 0 28 50Z",
  1: "M0 0H100A100 100 0 0 1 0 100Z", // quarters, by the corner they fill
  2: "M100 0V100A100 100 0 0 1 0 0Z",
  3: "M100 100H0A100 100 0 0 1 100 0Z",
  4: "M0 100V0A100 100 0 0 1 100 100Z",
  T: "M0 100L50 0L100 100Z",
  V: "M0 0L50 100L100 0Z",
  D: "M50 0L100 50L50 100L0 50Z",
  "=": "M0 0H100V20H0ZM0 40H100V60H0ZM0 80H100V100H0Z",
  "|": "M0 0H20V100H0ZM40 0H60V100H40ZM80 0H100V100H80Z",
  H: "M0 50H100V100H0Z",
  h: "M0 0H100V50H0Z",
  I: "M30 0H70V100H30Z",
};

export interface ArtCell {
  x: number;
  y: number;
  d: string;
  fill: string;
}

export function artCells(art: Art): ArtCell[] {
  return art.rows.flatMap((row, y) =>
    (row.match(/../g) ?? []).flatMap((code, x) => {
      const d = shapes[code[0] ?? ""];
      const fill = artColors[code[1] as ArtColor];
      return d && fill ? [{ x: x * CELL, y: y * CELL, d, fill }] : [];
    }),
  );
}

export function artSize(art: Art) {
  return { width: ((art.rows[0]?.length ?? 2) / 2) * CELL, height: art.rows.length * CELL };
}

export function artToSvg(art: Art): string {
  const { width, height } = artSize(art);
  const cells = artCells(art)
    .map((c) => `<path transform="translate(${c.x} ${c.y})" d="${c.d}" fill="${c.fill}" fill-rule="evenodd"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${artColors[art.bg]}"/>${cells}</svg>`;
}
