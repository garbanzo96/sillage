import { it, expect } from "vitest";
import { seed, parts, recipe, flatten } from "./calculos";
import { affinity, pairsOf, doses } from "./afinidad";

it("invierte las proporciones y el intervalo de una base sin perder la indicación", () => {
  expect(affinity("B07", "B09")).toMatchObject({
    kind: "match",
    pct: 40,
    range: [30, 50],
  });
  expect(affinity("B09", "B07")).toMatchObject({
    kind: "match",
    pct: 60,
    range: [50, 70],
  });
  expect(affinity("B11", "B07")).toMatchObject({
    pct: 30,
    range: [15, 40],
    source: "guide",
  });
  expect(affinity("B11", "B20")).toMatchObject({ pct: 20, source: "general" });
  expect(affinity("B20", "B11")).toMatchObject({ pct: 80, range: [70, 90] });
});
it("los choques no sugieren el 50/50 de relleno y explican una alternativa", () => {
  for (const x of seed.compatibilidades.filter(
    (x) => x.valoracion === "evitar",
  )) {
    const r = affinity(x.b, x.a);
    expect(r.kind).toBe("clash");
    expect(r.pct).toBeUndefined();
    expect(r.why.length).toBeGreaterThan(25);
    expect(r.tip.length).toBeGreaterThan(25);
  }
  expect(affinity("calone", "etil_maltol").kind).toBe("clash");
});
it("distingue un acorde binario de una observación y de un cruce sin datos", () => {
  expect(affinity("hedione", "bergamota_fcf")).toMatchObject({
    pct: 70,
    kind: "match",
    ref: "A01",
  });
  expect(affinity("bergamota_fcf", "hedione").pct).toBe(30);
  const r = affinity("menta", "anterior-2");
  expect(r.kind).toBe("context");
  expect(r.ref).toBe("A103");
  expect(r.pct).toBeCloseTo((100 * 0.3) / 6.3);
  expect(affinity("propia", "hedione")).toMatchObject({ kind: "unknown" });
  expect(affinity("propia", "hedione").pct).toBeUndefined();
  expect(affinity("A101", "A121").ref).toBe("B30");
});
it("todos los cruces son simétricos y las proporciones coinciden con sus fuentes", () => {
  for (const group of [seed.materiales, seed.bases, seed.acordes]) {
    for (const [a, b] of pairsOf(group.map((x) => x.id))) {
      const r = affinity(a, b),
        rev = affinity(b, a);
      expect(rev.kind).toBe(r.kind);
      if (r.pct != null) {
        expect(r.pct + rev.pct!).toBeCloseTo(100);
        if (r.ref) {
          const ls = parts(recipe(r.ref)!);
          const rows = group === seed.materiales ? flatten(ls) : ls;
          const p = (id: string) => rows.find((l) => l.ref === id)!.p;
          expect(r.pct).toBeCloseTo((100 * p(a)) / (p(a) + p(b)));
        }
      }
    }
  }
  expect(pairsOf(["a", "b", "a", "c"])).toHaveLength(3);
});
it("convierte proporción pura en gramos de frasco y respeta el peso final", () => {
  const r = doses(
    [
      { ref: "hedione", p: 1, d: 10 },
      { ref: "bergamota_fcf", p: 1, d: 5 },
    ],
    70,
    1.3,
    0.01,
  );
  expect(r.map((l) => l.grams)).toEqual(
    [0.7, 0.6].map((x) => Math.round(x * 100) * 0.01),
  );
  expect(r[0].pure / r[1].pure).toBeCloseTo(7 / 3);
});
it("para los acordes núcleo distingue la analogía del ejemplo de base", () => {
  const duo = affinity("A10", "A23");
  expect(duo).toMatchObject({ source: "analogy", kind: "match", pct: 40 });
  expect(affinity("A23", "A10").pct).toBe(60);
  expect(affinity("A09", "A07")).toMatchObject({
    source: "analogy",
    kind: "clash",
  });
  expect(affinity("A09", "A07").pct).toBeUndefined();
});
