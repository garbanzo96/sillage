import original from "../data/perfumeria-datos.json";
import extra from "../data/paleta.json";
import taller from "../data/taller.json";
export const seed = {
  ...original,
  materiales: [
    ...original.materiales,
    ...extra.map((m) => ({
      ...m,
      activo: false,
      forma: "",
      dosis_min: null,
      dosis_max: null,
      dilucion_trabajo: null,
      ifra_cat4: null,
      ifra_fuente: null,
      cuidados: [] as string[],
    })),
  ],
  acordes: [...original.acordes, ...taller.acordes],
  bases: [...original.bases, ...taller.bases],
};
export type Material = Omit<
  (typeof seed.materiales)[number],
  "ifra_cat4" | "dosis_min" | "dosis_max" | "dilucion_trabajo"
> & {
  ifra_cat4: number | null;
  dosis_min: number | null;
  dosis_max: number | null;
  dilucion_trabajo: number | null;
  nota?: string;
  activo?: boolean;
  semilla?: boolean;
  foto?: string;
};
export type Line = {
  ref: string;
  p: number;
  d?: number;
  sol?: string;
  real?: number;
  frasco?: string;
  sub?: Line[];
  alias?: string;
};
export type Mix = {
  id: string;
  name: string;
  kind: string;
  g: number;
  c?: number;
  lines: Line[];
  mod: number;
  date: number;
  parent?: string;
  origin?: string;
  series?: string;
  note?: string;
  weighed?: number;
  state: string;
  alcohol?: number;
  startG?: number;
  bySolution?: boolean;
  stock?: number;
};
export type Recipe = {
  id: string;
  nombre: string;
  familia?: string;
  grupo?: string;
  experimental?: boolean;
  olor: string;
  uso?: string;
  serie_carles?: string[];
  nucleo?: string;
  preparacion?: string | null;
  uso_min?: number;
  uso_max?: number;
  va_en?: string;
  tipo?: string;
  concentracion?: number;
  componentes: (
    { material: string; partes: number } | { ref: string; partes: number }
  )[];
};
export const recipes: Recipe[] = [
  ...seed.acordes,
  ...seed.bases,
  ...seed.perfumes,
];
const recipeById = new Map(recipes.map((r) => [r.id, r]));
export const recipe = (id: string) => recipeById.get(id);
export const parts = (r: Recipe) =>
  r.componentes.map((x) => ({
    ref: "material" in x ? x.material : x.ref,
    p: x.partes,
  }));
export const uid = () => crypto.randomUUID();
export function mix(
  name: string,
  lines: Line[] = [],
  kind = "Acorde",
  g = 1,
  c?: number,
): Mix {
  return {
    id: uid(),
    name,
    lines,
    kind,
    g,
    c,
    date: Date.now(),
    state: "Borrador",
    mod: 1,
  };
}
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const total = (ls: Line[]) => sum(ls.map((l) => l.p));
export function flatten(ls: Line[], path: string[] = []): Line[] {
  const out = new Map<string, number>(),
    t = total(ls);
  if (!(t > 0 && Number.isFinite(t))) throw Error("Agrega al menos una parte.");
  for (const l of ls) {
    if (path.includes(l.ref) || path.length > 30)
      throw Error("Una base se contiene a sí misma. Quita esa referencia.");
    const r = recipe(l.ref),
      children = l.sub ?? (r ? parts(r) : null);
    if (!(l.p > 0)) throw Error("Usa partes mayores que cero.");
    for (const x of children
      ? flatten(children, [...path, l.ref])
      : [{ ref: l.ref, p: 100 }]) {
      out.set(x.ref, (out.get(x.ref) || 0) + (x.p * l.p) / t);
    }
  }
  return [...out].map(([ref, p]) => ({ ref, p })).sort((a, b) => b.p - a.p);
}
export const round = (n: number, q: number) => Math.round(n / q + 1e-9) * q;
export function weigh(ls: Line[], g: number, c = 100, q = 0.01) {
  const t = total(ls);
  const rows = ls.map((l) => {
    const d = (l.d ?? 100) / 100,
      pure = (g * l.p) / t,
      w = pure / d,
      grams = round(w, q);
    return { ...l, pure, w, solvent: w - pure, grams, low: w < 10 * q - 1e-12 };
  });
  const W = sum(rows.map((x) => x.w)),
    max = W ? (100 * g) / W : 0,
    alcohol = (g * 100) / c - W;
  // Distribute scale increments by largest remainder, so rows sum to the rounded batch.
  const delta = Math.round((round(W, q) - sum(rows.map((x) => x.grams))) / q);
  if (delta) {
    const direction = Math.sign(delta);
    const ranked = rows
      .slice()
      .sort((a, b) => direction * (b.w - b.grams - (a.w - a.grams)));
    for (const row of ranked.slice(0, Math.abs(delta)))
      row.grams = round(row.grams + direction * q, q);
  }
  return {
    rows,
    W,
    max,
    solvent: W - g,
    alcohol: Math.max(0, alcohol),
    blocked: alcohol < -1e-9,
  };
}
export function check(
  p: number,
  c: number,
  m: Pick<Material, "ifra_cat4" | "cuidados" | "dosis_max">,
) {
  const final = (p * c) / 100;
  return {
    final,
    red: m.ifra_cat4 != null && final > m.ifra_cat4 + 1e-9,
    amber: m.dosis_max != null && p > m.dosis_max + 1e-9,
    review: m.ifra_cat4 == null && m.cuidados.some((x) => /ifra/i.test(x)),
  };
}
export const rescale = (l: Line, real: number, t: number) =>
  (((real * (l.d ?? 100)) / 100) * t) / l.p;
export const dilution = (g: number, y: number) => [
  (g * y) / 100,
  g - (g * y) / 100,
];
export function series(
  a: Line,
  b: Line,
  g = 0.5,
  ratios = seed.proporciones_serie_carles,
  name = "Serie",
) {
  const id = uid();
  return ratios.map(([p, q]) => ({
    ...mix(
      name + " · " + p + ":" + q,
      [
        { ...a, p },
        { ...b, p: q },
      ],
      "Serie",
      g,
    ),
    series: id,
  }));
}
export const range = ([a, b]: number[]) =>
  Array.from({ length: 5 }, (_, i) => {
    const v = a + ((b - a) * i) / 4;
    return [v, 100 - v];
  });
// A weighed bottle can differ from its recipe. Reuse its actual mass fractions.
export function actual(m: Mix) {
  const ls = m.lines.map((l) => ({
    ...l,
    p:
      l.real !== undefined
        ? (l.real * (l.d ?? 100)) / 100
        : (l.p * m.g) / total(m.lines),
  }));
  const pure = total(ls),
    weight = sum(ls.map((l) => (l.p * 100) / (l.d ?? 100)));
  return { ls, pure, weight };
}
export function asBase(m: Mix): Line {
  const { ls, pure, weight } = actual(m);
  if (!pure) throw Error("Completa la mezcla primero.");
  return {
    ref: m.id,
    alias: m.name + " · Mod " + m.mod,
    sub: flatten(ls),
    p: 1,
    d: Math.min(
      100,
      (100 * pure) /
        (weight + (m.alcohol ?? (m.c ? weigh(ls, pure, m.c).alcohol : 0))),
    ),
    sol: "mezcla",
  };
}
export const minutes = [0, 15, 60, 360, 1440, 2880];
export function pending(m: Mix, times: string[], now: number) {
  return seed.tiempos_evaluacion.filter(
    (t, i) =>
      i > 0 &&
      m.weighed &&
      now >= m.weighed + minutes[i] * 60000 &&
      !times.includes(t),
  );
}
export const tiers = ["salida", "corazón", "fondo"] as const;
// Carles (1961) ilustra su método con 25 % salida, 20 % modificadores y 55 % fondo.
export const carles = { salida: 25, corazón: 20, fondo: 55 };
// Reparte el material puro entre salida, corazón y fondo. Un nivel mixto se divide en partes iguales.
export function pyramid(
  ls: Line[],
  level: (ref: string) => string | undefined,
) {
  const out = { salida: 0, corazón: 0, fondo: 0, sin: 0 },
    who = { salida: [], corazón: [], fondo: [], sin: [] } as Record<
      keyof typeof out,
      string[]
    >;
  for (const l of flatten(ls)) {
    const ts = tiers.filter((t) => level(l.ref)?.includes(t));
    for (const t of ts.length ? ts : (["sin"] as const)) {
      out[t] += l.p / (ts.length || 1);
      who[t].push(l.ref);
    }
  }
  return { out, who };
}

// Internally all parts represent pure material. Resizing preserves that ratio.
export function finalMass(m: Mix) {
  if (!m.lines.length) return m.g;
  const { pure, weight, ls } = actual(m);
  return weight + (m.alcohol ?? (m.c ? weigh(ls, pure, m.c).alcohol : 0));
}
export function resize(m: Mix, grams: number): Mix {
  const max = m.lines.length ? weigh(m.lines, 1).max : 100;
  return {
    ...m,
    g: (grams * Math.min(max, m.lines.length ? (m.c ?? max) : 100)) / 100,
  };
}
export const shownParts = (l: Line, bySolution?: boolean) =>
  bySolution ? (l.p * 100) / (l.d ?? 100) : l.p;
export function strength(l: Line, d: number, bySolution?: boolean): Line {
  return {
    ...l,
    d,
    sol: undefined,
    frasco: undefined,
    p: bySolution ? (l.p * d) / (l.d ?? 100) : l.p,
  };
}
