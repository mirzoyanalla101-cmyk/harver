/** Builds sample seat maps from arcs of rows around a stage. */

interface Block {
  code: string;
  names: Record<"hy" | "en" | "ru", string>;
  /** Degrees from straight down the middle; negative is the left of someone facing the stage. */
  from: number;
  to: number;
  radius: number;
  rows: number;
}

export interface MapPlan {
  width: number;
  height: number;
  center: { x: number; y: number };
  stage: { x: number; y: number; width: number; height: number };
  rowGap: number;
  spacing: number;
  /** Numbers instead of letters for the rows. */
  blocks: Block[];
}

export interface BuiltSection {
  code: string;
  names: Record<"hy" | "en" | "ru", string>;
  position: number;
  outline: [number, number][];
  seats: { row: string; rowOrder: number; number: number; x: number; y: number; accessible: boolean }[];
}

const round = (n: number) => Math.round(n * 10) / 10;

export function buildSections(plan: MapPlan): BuiltSection[] {
  const at = (radius: number, degrees: number): [number, number] => {
    const a = (degrees * Math.PI) / 180;
    return [round(plan.center.x + radius * Math.sin(a)), round(plan.center.y + radius * Math.cos(a))];
  };
  return plan.blocks.map((block, position) => {
    const seats: BuiltSection["seats"] = [];
    const span = ((block.to - block.from) * Math.PI) / 180;
    for (let r = 0; r < block.rows; r++) {
      const radius = block.radius + r * plan.rowGap;
      const count = Math.max(2, Math.floor((span * radius) / plan.spacing));
      const step = plan.spacing / radius;
      const start = (block.from * Math.PI) / 180 + (span - step * (count - 1)) / 2;
      for (let i = 0; i < count; i++) {
        const angle = start + i * step;
        seats.push({
          row: String(r + 1),
          rowOrder: r,
          number: i + 1,
          x: round(plan.center.x + radius * Math.sin(angle)),
          y: round(plan.center.y + radius * Math.cos(angle)),
          // Step-free places at the ends of the last row.
          accessible: r === block.rows - 1 && (i < 2 || i >= count - 2),
        });
      }
    }
    const pad = plan.rowGap * 0.75;
    const inner = block.radius - pad;
    const outer = block.radius + (block.rows - 1) * plan.rowGap + pad;
    const steps = Array.from({ length: 9 }, (_, i) => block.from + ((block.to - block.from) * i) / 8);
    return {
      code: block.code,
      names: block.names,
      position,
      seats,
      outline: [...steps.map((d) => at(inner, d)), ...steps.reverse().map((d) => at(outer, d))],
    };
  });
}

const n = (hy: string, en: string, ru: string) => ({ hy, en, ru });

export const hallPlan: MapPlan = {
  width: 1240,
  height: 800,
  center: { x: 620, y: 10 },
  stage: { x: 480, y: 30, width: 280, height: 84 },
  rowGap: 23,
  spacing: 21,
  blocks: [
    { code: "SL", names: n("Պարտեր՝ ձախ", "Stalls left", "Партер, левая сторона"), from: -60, to: -25, radius: 180, rows: 13 },
    { code: "SC", names: n("Պարտեր՝ կենտրոն", "Stalls centre", "Партер, центр"), from: -23, to: 23, radius: 180, rows: 13 },
    { code: "SR", names: n("Պարտեր՝ աջ", "Stalls right", "Партер, правая сторона"), from: 25, to: 60, radius: 180, rows: 13 },
    { code: "BL", names: n("Պատշգամբ՝ ձախ", "Balcony left", "Балкон, левая сторона"), from: -56, to: -25, radius: 530, rows: 9 },
    { code: "BC", names: n("Պատշգամբ՝ կենտրոն", "Balcony centre", "Балкон, центр"), from: -23, to: 23, radius: 530, rows: 9 },
    { code: "BR", names: n("Պատշգամբ՝ աջ", "Balcony right", "Балкон, правая сторона"), from: 25, to: 56, radius: 530, rows: 9 },
  ],
};

export const theatrePlan: MapPlan = {
  width: 760,
  height: 640,
  center: { x: 380, y: -640 },
  stage: { x: 180, y: 24, width: 400, height: 70 },
  rowGap: 27,
  spacing: 25,
  blocks: [
    { code: "PL", names: n("Պարտեր՝ ձախ", "Stalls left", "Партер, левая сторона"), from: -18, to: -1, radius: 800, rows: 11 },
    { code: "PR", names: n("Պարտեր՝ աջ", "Stalls right", "Партер, правая сторона"), from: 1, to: 18, radius: 800, rows: 11 },
    { code: "BA", names: n("Պատշգամբ", "Balcony", "Балкон"), from: -15, to: 15, radius: 1150, rows: 4 },
  ],
};

const ring = (prefix: string, label: ReturnType<typeof n>, radius: number, rows: number): Block[] =>
  Array.from({ length: 10 }, (_, i) => ({
    code: `${prefix}${i + 1}`,
    names: n(`${label.hy} ${i + 1}`, `${label.en} ${i + 1}`, `${label.ru} ${i + 1}`),
    from: -105 + i * 21 + 0.8,
    to: -105 + (i + 1) * 21 - 0.8,
    radius,
    rows,
  }));

export const arenaPlan: MapPlan = {
  width: 2200,
  height: 1600,
  center: { x: 1100, y: 420 },
  stage: { x: 860, y: 130, width: 480, height: 200 },
  rowGap: 22,
  spacing: 20,
  blocks: [
    { code: "F1", names: n("Պարտեր 1", "Floor 1", "Партер 1"), from: -62, to: -22, radius: 150, rows: 12 },
    { code: "F2", names: n("Պարտեր 2", "Floor 2", "Партер 2"), from: -20, to: 20, radius: 150, rows: 12 },
    { code: "F3", names: n("Պարտեր 3", "Floor 3", "Партер 3"), from: 22, to: 62, radius: 150, rows: 12 },
    ...ring("L", n("Ստորին հարկ", "Lower tier", "Нижний ярус"), 460, 13),
    ...ring("U", n("Վերին հարկ", "Upper tier", "Верхний ярус"), 790, 14),
  ],
};
