import { it, expect } from "vitest";
import {
  weigh,
  seed,
  flatten,
  recipe,
  parts,
  check,
  dilution,
  rescale,
  series,
  range,
  asBase,
  mix,
  pending,
  pyramid,
  finalMass,
  resize,
  strength,
  shownParts,
} from "./calculos";
const a = { ref: "A", p: 6, d: 10 },
  b = { ref: "B", p: 3 },
  c = { ref: "C", p: 1, d: 10 };
it("masa, arrastre y concentración", () => {
  const r = weigh([a, b, c], 1, 20);
  expect(r.rows.map((x) => x.pure)).toEqual([0.6, 0.3, 0.1]);
  [6, 0.3, 1].forEach((x, i) => expect(r.rows[i].w).toBeCloseTo(x));
  expect(r.W).toBeCloseTo(7.3);
  expect(r.solvent).toBeCloseTo(6.3);
  expect(r.max).toBeCloseTo(13.7, 1);
  expect(r.blocked).toBe(true);
  expect(weigh([a, b, c], 1, 10).alcohol).toBeCloseTo(2.7);
});
it("aplana bases propias y suma repeticiones", () => {
  const base = asBase(
    mix("X", [
      { ref: "m1", p: 60 },
      { ref: "m2", p: 40 },
    ]),
  );
  expect(flatten([base, { ref: "m3", p: 1 }]).map((x) => x.p)).toEqual([
    50, 30, 20,
  ]);
  expect(flatten([base, { ref: "m1", p: 1 }])[0].p).toBe(80);
  expect(() => flatten([{ ...base, sub: [base] }])).toThrow(/misma/);
});
it("IFRA, ficha y dosis", () => {
  expect(
    check(10, 20, { ifra_cat4: 1.5, dosis_max: 9, cuidados: [] }),
  ).toMatchObject({ red: true, amber: true, final: 2 });
  expect(
    check(10, 20, { ifra_cat4: null, dosis_max: null, cuidados: ["IFRA"] }),
  ).toMatchObject({ review: true, red: false, amber: false });
});
it("serie, exceso y dilución", () => {
  const s = series(a, { ...b, d: 10 });
  expect(new Set(s.map((m) => m.series)).size).toBe(1);
  expect(weigh(s[0].lines, s[0].g).rows.map((x) => x.grams)).toEqual([
    4.5, 0.5,
  ]);
  expect(rescale(a, 6.6, 10)).toBeCloseTo(1.1);
  expect(dilution(5, 10)).toEqual([0.5, 4.5]);
  expect(range([30, 50]).map((r) => r[0])).toEqual([30, 35, 40, 45, 50]);
});
it("precisión de la balanza", () => {
  expect(weigh([a], 0.0045).rows[0]).toMatchObject({ low: true, grams: 0.05 });
});
it("P01 y todos los desgloses entregados", () => {
  const iso = flatten(parts(recipe("P01")!)).find(
    (x) => x.ref === "iso_e_super",
  )!;
  expect(iso.p).toBeCloseTo(24.55);
  expect(iso.p * 0.18).toBeCloseTo(4.419, 3);
  for (const p of seed.perfumes)
    for (const x of p.desglose) {
      const l = flatten(parts(p)).find((l) => l.ref === x.material)!;
      expect(l.p).toBeCloseTo(x.pct_concentrado, 2);
      expect((l.p * p.concentracion) / 100).toBeCloseTo(x.pct_final, 2);
    }
});
it("respeta pesos reales y alcohol al volver a combinar", () => {
  const x = asBase({
    ...mix("X", [
      { ...a, real: 2 },
      { ...b, real: 0.2 },
    ]),
    alcohol: 1.8,
  });
  expect(x.d).toBeCloseTo(10);
  expect(x.sub![0].p).toBeCloseTo(50);
});
it("solo propone tiempos vencidos y pendientes", () =>
  expect(pending({ ...mix("X"), weighed: 1 }, ["15 min"], 3600001)).toEqual([
    "1 h",
  ]));
it("pirámide reparte niveles mixtos y marca los que faltan", () => {
  const lv: Record<string, string> = { a: "salida", b: "salida-fondo" };
  const { out, who } = pyramid(
    [
      { ref: "a", p: 1 },
      { ref: "b", p: 2 },
      { ref: "c", p: 1 },
    ],
    (r) => lv[r],
  );
  expect(out.salida).toBeCloseTo(50);
  expect(out.fondo).toBeCloseTo(25);
  expect(out.corazón).toBe(0);
  expect(out.sin).toBeCloseTo(25);
  expect(who.fondo).toEqual(["b"]);
});

it("ajusta el peso final entre soluciones y conserva la proporción pura", () => {
  const m = resize(
    mix("Ensayo", [
      { ref: "hedione", p: 1, d: 25 },
      { ref: "limon", p: 1, d: 10 },
    ]),
    7.37,
  );
  expect(finalMass(m)).toBeCloseTo(7.37);
  expect(m.g).toBeCloseTo(7.37 / 7);
  const r = weigh(m.lines, m.g);
  expect(r.rows[0].grams).toBeCloseTo(2.11);
  expect(r.rows[1].grams).toBeCloseTo(5.26);
  expect(r.rows[0].pure).toBeCloseTo(r.rows[1].pure);
  const adjusted = resize({ ...m, c: 5 }, 7.37);
  expect(adjusted.g).toBeCloseTo(0.3685);
  expect(weigh(adjusted.lines, adjusted.g, adjusted.c).alcohol).toBeCloseTo(
    7.37 - 0.18425 / 0.25 - 0.18425 / 0.1,
  );
  expect(asBase(adjusted).d).toBeCloseTo(5);
  const blocked = resize({ ...m, c: 30 }, 7.37);
  expect(weigh(blocked.lines, blocked.g, blocked.c).blocked).toBe(true);
  expect(finalMass(blocked)).toBeCloseTo(7.37);
});
it("partes de frasco conserva masas y cambia la pirámide", () => {
  const first = { ref: "limon", p: 1, d: 10, frasco: "f" };
  const l = strength(first, 5, true);
  expect(l.frasco).toBeUndefined();
  expect(shownParts(l, true)).toBe(shownParts(first, true));
  const m = resize(mix("Ensayo", [l, { ref: "hedione", p: 1, d: 10 }]), 3);
  const rows = weigh(m.lines, m.g).rows;
  expect(rows[0].grams).toBe(rows[1].grams);
  expect(
    pyramid(m.lines, (x) => (x === "limon" ? "salida" : "corazón")).out.salida,
  ).toBeCloseTo(100 / 3);
});
it("la balanza conserva el total redondeado de las filas en todo el catálogo", () => {
  for (const r of [...seed.acordes, ...seed.bases, ...seed.perfumes]) {
    const m = resize(
      mix(
        "X",
        flatten(parts(r)).map((l, i) => ({ ...l, d: i % 2 ? 17.5 : 8 })),
      ),
      3.77,
    );
    for (const q of [0.01, 0.001]) {
      const rows = weigh(m.lines, m.g, 100, q).rows;
      expect(rows.reduce((n, l) => n + l.grams, 0)).toBeCloseTo(3.77, 6);
      for (const l of rows)
        expect(Math.abs(l.w - l.grams)).toBeLessThan(q + 1e-9);
    }
  }
});
