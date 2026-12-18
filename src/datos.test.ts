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
it("todas las fórmulas usan referencias del catálogo", () => {
  expect(recipes).toHaveLength(190);
  for (const r of recipes)
    for (const l of flatten(parts(r)))
      expect(seed.materiales.some((m) => m.id === l.ref)).toBe(true);
});

import { existsSync } from "node:fs";
import { photo, blank } from "./datos";
import old from "./anterior.json";
it("incluye la foto y la familia de las 100 materias, incluso si se agotan", () => {
  const s = initial();
  s.edits = seed.materiales.map((m) => ({ ...m, activo: false, familia: "" }));
  const all = materials(s);
  expect(all).toHaveLength(100);
  const photos = new Set();
  for (const m of all) {
    expect(m.familia).toBeTruthy();
    expect(m.activo).toBe(false);
    const path = photo(m.id, m);
    expect(path).toBeTruthy();
    expect(existsSync("public/" + path)).toBe(true);
    photos.add(path);
  }
  expect(photos.size).toBe(100);
});
it("restaura las imágenes y familias de las fichas antiguas sin alterar notas propias", () => {
  const s = initial();
  s.edits = old.map((x) => ({ ...blank(x.name), nota: "propia" }));
  const result = materials(s).slice(100);
  expect(result).toHaveLength(50);
  for (const m of result) {
    expect(m.familia).toBeTruthy();
    expect(m.nota).toBe("propia");
    expect(existsSync("public/" + photo(m.id, m))).toBe(true);
  }
});
it("conserva ajustes de familia y rechaza imágenes remotas en respaldos", () => {
  const s = initial();
  s.edits = [
    {
      ...seed.materiales[0],
      familia: "A mi gusto",
      foto: "data:image/jpeg;base64,AA==",
    },
  ];
  const m = materials(restore(JSON.stringify(s), initial()))[0];
  expect(m.familia).toBe("A mi gusto");
  expect(photo(m.id, m)).toBe(s.edits[0].foto);
  s.edits[0].foto = "https://example.org/img";
  expect(() => restore(JSON.stringify(s), initial())).toThrow();
});

it("integra fichas antiguas por nombre sin duplicar ni perder frascos o mezclas", () => {
  const s = initial();
  s.edits = old
    .filter((x) => !x.id)
    .slice(0, 15)
    .map((x) => ({ ...blank(x.name), activo: true, nota: "mía" }));
  const ref = s.edits[0].id;
  s.bottles.push({ id: "old", ref, d: 5, date: "ayer", sol: "otro" });
  s.mixes.push({
    id: "x",
    name: "X",
    kind: "Acorde",
    g: 2,
    mod: 1,
    state: "Borrador",
    date: 5,
    lines: [
      { ref, p: 1 },
      { ref: "mezcla", p: 2, sub: [{ ref, p: 1 }] },
    ],
  });
  const result = restore(JSON.stringify(s), initial());
  const catalog = materials(result);
  expect(catalog).toHaveLength(100);
  expect(catalog.filter((x) => x.activo !== false)).toHaveLength(44);
  const id = catalog.find((x) => x.nombre === s.edits[0].nombre)!.id;
  expect(result.bottles[0].ref).toBe(id);
  expect(flatten(result.mixes[0].lines)).toEqual([{ ref: id, p: 100 }]);
  expect(result.edits[0].nota).toBe("mía");
  expect(restore(JSON.stringify(result), initial())).toEqual(result);
});
it("las 71 incorporaciones tienen una aplicación en el taller", () => {
  const used = new Set(
    recipes.flatMap((r) => flatten(parts(r)).map((l) => l.ref)),
  );
  expect(
    seed.materiales
      .slice(29)
      .filter((m) => !used.has(m.id))
      .map((m) => m.nombre),
  ).toEqual([]);
});
