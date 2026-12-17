import { it, expect } from "vitest";
import { initial, restore, materials } from "./datos";
import { weigh, seed, flatten, parts, recipes } from "./calculos";
const log = {
  name: "Prueba",
  kind: "Acorde",
  note: "Conservar",
  obs: ["verde", "", "seco", ""],
  score: 7,
  items: [
    { k: 14, v: 4, c: 50 },
    { k: 17, v: 6, c: 100 },
  ],
  mass: 10,
  pct: 20,
};
it("recupera el benjuí al 50 % y los pesos de la versión anterior", () => {
  const s = restore(
    JSON.stringify({
      format: "sillage2",
      inv: { 17: { has: true, c: 10, note: "mío" } },
      logs: [log],
      draft: { ...log, name: "Otro" },
    }),
    initial(),
  );
  expect(s.mixes).toHaveLength(2);
  const m = s.mixes[0];
  expect(m.g).toBeCloseTo(1.6);
  expect(m.c).toBeCloseTo(16);
  expect(weigh(m.lines, m.g, m.c).rows.map((l) => l.grams)).toEqual([0.8, 1.2]);
  expect(m.note).toContain("4 horas");
  expect(m.note).toContain("7/10");
  expect(s.bottles[0]).toMatchObject({ ref: "hedione", d: 10 });
  expect(restore(JSON.stringify(s), initial())).toEqual(s);
});
it("recupera materiales personalizados de sillage1 sin confundirlos con los nuevos", () => {
  const s = restore(
    JSON.stringify({
      format: "sillage1",
      inv: { 31: { has: true, c: 100 } },
      custom: [{ n: "Propio", d: "Descripción" }],
      logs: [{ ...log, items: [{ k: 31, c: 100, v: 1 }] }],
    }),
    initial(),
  );
  expect(
    materials(s).find((m) => m.id === s.mixes[0].lines[0].ref)?.nombre,
  ).toBe("Propio");
});
it("rechaza respaldos inválidos sin cambiar datos locales", () => {
  const s = initial();
  for (const bad of [
    { format: "sillage3", mixes: [{}] },
    { format: "sillage3", bottles: [{ id: "x", ref: "hedione", d: 0 }] },
    { format: "otro" },
  ])
    expect(() => restore(JSON.stringify(bad), s)).toThrow();
  expect(s.mixes).toEqual([]);
});
it("todas las fórmulas usan solo los 29 materiales de la guía", () => {
  expect(recipes).toHaveLength(48);
  for (const r of recipes)
    for (const l of flatten(parts(r)))
      expect(seed.materiales.some((m) => m.id === l.ref)).toBe(true);
});
