import {
  seed,
  flatten,
  recipe,
  uid,
  mix,
  type Line,
  type Mix,
  type Material,
} from "./calculos";
import old from "./anterior.json";
export type Bottle = {
  id: string;
  ref: string;
  d: number;
  sol: string;
  date: string;
  note?: string;
};
export type Review = {
  id: string;
  mix: string;
  time: string;
  support: string;
  like: number;
  power: number;
  tags: string[];
  note: string;
  date: number;
};
export const initial = () => ({
  format: "sillage3",
  mixes: [] as Mix[],
  bottles: [] as Bottle[],
  reviews: [] as Review[],
  edits: [] as Material[],
  done: [] as string[],
  q: 0.01,
  theme: "Sistema",
  sol: "alcohol",
  backup: Date.now(),
  notify: false,
  legacy: [] as unknown[],
});
export type Data = ReturnType<typeof initial>;
export const blank = (nombre: string, id = uid() as string): Material => ({
  nombre,
  id,
  tipo: "",
  nivel: "",
  familia: "",
  olor: "",
  forma: "",
  dosis_min: null,
  dosis_max: null,
  dilucion_trabajo: null,
  ifra_cat4: null,
  ifra_fuente: null,
  cuidados: [],
});
const catalog = new Map(seed.materiales.map((m) => [m.id, m]));
const previous = (m: Material) =>
  old.find((x) => x.name.toLowerCase() === m.nombre.trim().toLowerCase());
// Early imports assigned random IDs to entries now in the extended palette.
// Migrate only unambiguous matches and their references, including nested snapshots.
export function reconcile(s: Data): Data {
  const ids = new Set(s.edits.map((x) => x.id));
  const remap = new Map<string, string>();
  const edits = s.edits.map((m) => {
    if (catalog.has(m.id)) return m;
    const base = seed.materiales.find(
      (x) =>
        "activo" in x &&
        x.nombre.toLowerCase() === m.nombre.trim().toLowerCase(),
    );
    if (!base || ids.has(base.id)) return m;
    ids.add(base.id);
    remap.set(m.id, base.id);
    return {
      ...m,
      id: base.id,
      semilla: true,
      activo: m.activo !== false,
      olor: m.olor || base.olor,
      tipo: m.tipo || base.tipo,
    };
  });
  if (!remap.size) return s;
  const ref = (id: string) => remap.get(id) ?? id;
  const convert = (l: Line): Line =>
    l.sub ? { ...l, sub: l.sub.map(convert) } : { ...l, ref: ref(l.ref) };
  return {
    ...s,
    edits,
    bottles: s.bottles.map((b) => ({ ...b, ref: ref(b.ref) })),
    mixes: s.mixes.map((m) => ({ ...m, lines: m.lines.map(convert) })),
  };
}
function enrich(m: Material): Material {
  const base = catalog.get(m.id);
  const legacy = base ? undefined : previous(m);
  return {
    ...m,
    familia: m.familia.trim() || base?.familia || legacy?.family || "",
    nivel: m.nivel || base?.nivel || legacy?.level || "",
  };
}
export const materials = (s: Data) => [
  ...new Map(
    [
      ...seed.materiales.map((x) => ({ ...x, semilla: true })),
      ...s.edits.map(enrich),
    ].map((x) => [x.id, x as Material]),
  ).values(),
];
export function photo(id: string, m?: Material) {
  if (m?.foto) return m.foto;
  const img = catalog.has(id) ? id : m && previous(m)?.image;
  return img ? "./" + img + ".webp" : undefined;
}
type LegacyMix = {
  kind: string;
  mass: number;
  pct: number;
  items: { k: number; v: number; c: number }[];
  name: string;
  note: string;
  date?: string;
  obs: string[];
  score: number;
};
type Legacy = {
  format: string;
  logs: LegacyMix[];
  draft?: LegacyMix;
  inv: Record<string, { has: boolean; c: number; note: string }>;
  custom?: { n: string; d: string }[];
};
function migrate(x: Legacy, current: Data) {
  const s = structuredClone(current);
  s.legacy.push(x);
  const ids = new Map<number, string>();
  function translate(n: number) {
    const i = x.format === "sillage1" && n > 30 ? n + 20 : n;
    const m = old[i - 1],
      custom = x.custom?.[i - 51];
    const id = ids.get(i) ?? m?.id ?? uid();
    if (!ids.has(i) && !m?.id) {
      if (!m && !custom) throw Error("Material desconocido");
      s.edits.push({
        ...blank(m?.name || custom!.n, id),
        olor: custom?.d || "",
        activo: !!x.inv[n]?.has,
      });
    }
    ids.set(i, id);
    return id;
  }
  x.custom?.forEach((_, i) =>
    translate(i + (x.format === "sillage1" ? 31 : 51)),
  );
  for (const [key, v] of Object.entries(x.inv)) {
    const ref = translate(+key),
      mat = materials(s).find((m) => m.id === ref)!;
    if (v.note)
      s.edits = [
        ...s.edits.filter((m) => m.id !== ref),
        { ...mat, nota: [mat.nota, v.note].filter(Boolean).join("\n") },
      ];
    if (v.has && v.c > 0 && v.c < 100)
      s.bottles.push({
        id: uid(),
        ref,
        d: +v.c,
        sol: "otro",
        date: "sin dato",
        note: "Sillage anterior",
      });
  }
  const logs = x.logs.slice();
  if (
    x.draft &&
    (x.draft.items.length ||
      x.draft.name ||
      x.draft.note ||
      x.draft.obs?.some(Boolean))
  )
    logs.push(x.draft);
  for (const d of logs) {
    const lines = d.items.map((l) => ({
      ref: translate(+l.k),
      p: +l.v * (+l.k === 14 ? 0.5 : 1),
      d: +l.c,
      sol: "otro",
    }));
    const ratio = d.items.reduce((n, l) => n + Number(l.v), 0);
    const g =
      ((d.mass * d.pct) / 100) *
      (ratio ? lines.reduce((n, l) => n + l.p, 0) / ratio : 1);
    const m = mix(
      d.name || "Borrador anterior",
      lines,
      d.kind || "Acorde",
      g || 1,
      ratio ? (g / d.mass) * 100 : undefined,
    );
    m.note = [
      d.note,
      ...(d.obs || []).map((v, i) =>
        v
          ? ["Al aplicar", "15 minutos", "4 horas", "24 horas"][i] + " · " + v
          : "",
      ),
      d.score ? "Agrado original " + d.score + "/10" : "",
    ]
      .filter(Boolean)
      .join("\n");
    m.date = Date.parse(d.date || "") || Date.now();
    s.mixes.push(m);
  }
  return s;
}
export function restore(raw: string, current: Data) {
  const x = JSON.parse(raw);
  if (
    x?.format === "sillage3" &&
    (!x.mixes || !x.reviews || !x.bottles || !x.edits)
  )
    throw Error("Respaldo incompleto");
  const s: Data =
    x.format === "sillage3"
      ? { ...initial(), ...x, notify: false }
      : ["sillage1", "sillage2"].includes(x.format)
        ? migrate(x, current)
        : null;
  function assert(ok: unknown): asserts ok {
    if (!ok) throw Error("Respaldo inválido");
  }
  const str = (a: unknown) => typeof a === "string",
    num = (a: number) => Number.isFinite(a) && a > 0 && a <= 1e9;
  assert(
    s &&
      [0.01, 0.001].includes(s.q) &&
      str(s.sol) &&
      str(s.theme) &&
      Array.isArray(s.done) &&
      s.done.every(str) &&
      Array.isArray(s.legacy),
  );
  for (const arr of [s.mixes, s.edits, s.bottles, s.reviews])
    assert(
      Array.isArray(arr) &&
        new Set(arr.map((v) => v.id)).size === arr.length &&
        arr.every((v) => str(v.id) && /^[a-zA-Z0-9_-]+$/.test(v.id)),
    );
  for (const m of s.edits)
    assert(
      [
        m.nombre,
        m.olor,
        m.nivel,
        m.familia,
        m.tipo,
        m.forma,
        m.nota ?? "",
        m.ifra_fuente ?? "",
      ].every(str) &&
        (m.foto === undefined ||
          (typeof m.foto === "string" &&
            m.foto.length < 300000 &&
            /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(m.foto))) &&
        Array.isArray(m.cuidados) &&
        m.cuidados.every(str) &&
        [m.dosis_min, m.dosis_max, m.dilucion_trabajo, m.ifra_cat4].every(
          (v) => v == null || (Number.isFinite(v) && v >= 0 && v <= 100),
        ),
    );
  const ids = new Set(materials(s).map((m) => m.id));
  for (const b of s.bottles)
    assert(
      ids.has(b.ref) &&
        num(b.d) &&
        b.d <= 100 &&
        [b.sol, b.date, b.note ?? ""].every(str),
    );
  function valid(l: Line, depth = 0): boolean {
    return (
      depth < 25 &&
      str(l.ref) &&
      num(l.p) &&
      num(l.d ?? 100) &&
      (l.d ?? 100) <= 100.000001 &&
      (l.real == null || num(l.real)) &&
      str(l.alias ?? "") &&
      str(l.sol ?? "") &&
      (l.sub
        ? Array.isArray(l.sub) && l.sub.every((x) => valid(x, depth + 1))
        : !!recipe(l.ref) || ids.has(l.ref))
    );
  }
  for (const m of s.mixes) {
    assert(
      [m.name, m.kind, m.state, m.note ?? ""].every(str) &&
        num(m.g) &&
        (m.bySolution === undefined || typeof m.bySolution === "boolean") &&
        num(m.stock ?? 100) &&
        (m.stock ?? 100) <= 100 &&
        num(m.mod) &&
        (m.alcohol == null || (Number.isFinite(m.alcohol) && m.alcohol >= 0)) &&
        (m.weighed == null || Number.isFinite(m.weighed)) &&
        Number.isFinite(m.date) &&
        num(m.c ?? 100) &&
        (m.c ?? 100) <= 100.000001 &&
        Array.isArray(m.lines) &&
        m.lines.every((l) => valid(l)),
    );
    if (m.lines.length) flatten(m.lines);
  }
  for (const r of s.reviews)
    assert(
      [r.note, r.time, r.support, r.mix].every(str) &&
        Array.isArray(r.tags) &&
        r.tags.every(str) &&
        num(r.power) &&
        num(r.like) &&
        Number.isFinite(r.date),
    );
  return reconcile(s);
}
