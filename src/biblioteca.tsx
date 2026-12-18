import { useState } from "react";
import { FlaskConical, Scale, ArrowRight } from "lucide-react";
import {
  seed,
  recipe,
  recipes,
  parts,
  flatten,
  mix,
  range,
  series,
  weigh,
  type Line,
  type Recipe,
} from "./calculos";
import {
  s,
  go,
  save,
  put,
  name,
  label,
  mats,
  line,
  fmt,
  matches,
  Num,
  Filter,
  Select,
  Row,
  Tabs,
  Sheet,
  Bottles,
  Picture,
  kinds,
} from "./ui";
export const groups = ["Acordes", "Bases", "Perfumes", "Combinaciones"];
const ratings = ["excelente", "buena", "experimental", "evitar"];
const pairs = [...seed.compatibilidades].sort(
  (x, y) => ratings.indexOf(x.valoracion) - ratings.indexOf(y.valoracion),
);
export const family = (r: Recipe) => r.grupo || r.familia || r.tipo || "";
export function available(lines: Line[]) {
  return flatten(lines)
    .filter((l) => mats().find((m) => m.id === l.ref)?.activo === false)
    .map(label);
}
export function Summary({ lines, c }: { lines: Line[]; c?: number }) {
  return (
    <div>
      <div className="spread">
        <b>Material puro</b>
        <small>Concentrado {c ? " / Final" : ""}</small>
      </div>
      {flatten(lines).map((l) => (
        <div className="rule" key={l.ref}>
          <span>{label(l)}</span>
          <b>
            {fmt(l.p)} %{c ? " / " + fmt((l.p * c) / 100) + " %" : ""}
          </b>
        </div>
      ))}
    </div>
  );
}
export function Library({ tab, filter }: { tab?: string; filter?: string }) {
  const [q, Q] = useState(""),
    [f, F] = useState(""),
    [only, O] = useState(true);
  const i = Math.max(0, groups.indexOf(tab || "")),
    rs = [seed.acordes, seed.bases, seed.perfumes][i] as Recipe[] | undefined;
  const order = seed.grupos_olfativos as string[];
  const options = rs
    ? [...new Set(rs.map(family))].sort(
        (a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
      )
    : ratings;
  const list = rs?.filter(
    (r) =>
      (!f || family(r) === f) &&
      matches(
        [
          r.id,
          r.nombre,
          r.olor,
          family(r),
          ...flatten(parts(r)).map(label),
        ].join(" "),
        q,
      ) &&
      (!only || !available(parts(r)).length),
  );
  const combos = pairs.filter(
    (p) =>
      (!filter || [p.a, p.b].includes(filter)) &&
      (!f || p.valoracion === f) &&
      matches([name(p.a), name(p.b), p.resultado].join(" "), q) &&
      (!only || !available([line(p.a), line(p.b)]).length),
  );
  return (
    <>
      <h1>Biblioteca</h1>
      <Tabs items={groups} v={groups[i]} set={(x) => go("biblioteca/" + x)} />
      {filter && (
        <button onClick={() => go("biblioteca/Combinaciones")}>
          Con {name(filter)} · Quitar filtro
        </button>
      )}
      <Filter q={q} set={Q} hint="Aroma, fórmula o ingrediente" />
      <div className="two">
        <Select
          title={
            ["Grupo olfativo", "Familia", "Concentración", "Valoración"][i]
          }
          v={f}
          opts={[["", "Todas"], ...options]}
          set={F}
        />
        <label className="tick">
          <input type="checkbox" checked={only} onChange={() => O(!only)} />
          Con lo que tengo
        </label>
      </div>
      <div>
        {list
          ? list.map((r) => (
              <Row
                key={r.id}
                icon={
                  <Picture
                    id={
                      flatten(parts(r)).find((l) =>
                        [
                          "bergamota_fcf",
                          "limon",
                          "rosa_absoluto",
                          "lavanda",
                          "geranio",
                          "vetiver",
                          "pachuli",
                          "naranja_dulce",
                          "incienso",
                        ].includes(l.ref),
                      )?.ref || flatten(parts(r))[0].ref
                    }
                  />
                }
                title={r.nombre}
                desc={r.id + " · " + family(r) + " · " + r.olor}
                action={() => go("ficha/" + r.id)}
              />
            ))
          : combos.map((p) => (
              <Row
                key={p.a + p.b}
                title={name(p.a) + " + " + name(p.b)}
                desc={p.valoracion + " · " + p.resultado}
                action={() => go("par/" + p.a + "/" + p.b)}
              />
            ))}
        {!(list ?? combos).length && (
          <p>Sin resultados. Prueba con otro nombre o cambia los filtros.</p>
        )}
      </div>
    </>
  );
}
export function Detail({ id, b }: { id: string; b?: string }) {
  const r = recipe(id)!,
    pair = pairs.find((p) => p.a === id && p.b === b);
  const [g, G] = useState(1),
    [flat, F] = useState(false);
  if (!r || (b && !pair)) return <p>Fórmula no encontrada.</p>;
  const lines = pair
    ? [
        { ref: id, p: pair.ratio[0] },
        { ref: pair.b, p: pair.ratio[1] },
      ]
    : parts(r);
  const title = pair ? name(id) + " + " + name(pair.b) : r.nombre;
  const missing = available(lines),
    avoid = pair?.valoracion === "evitar",
    compound = lines.some((l) => recipe(l.ref));
  const use = flat ? flatten(lines) : lines,
    small = weigh(use, g, 100, s.q).rows.some((l) => !l.grams);
  function start(now: boolean) {
    const m = {
      ...mix(
        title,
        use,
        pair ? "Perfume" : kinds[groups.indexOf(group(id))],
        g,
        pair ? undefined : r.concentracion,
      ),
      origin: pair ? id + "+" + b : id,
    };
    put(m);
    go((now ? "pesar/" : "mezclas/") + m.id);
  }
  return (
    <>
      <a href={"#/biblioteca/" + (pair ? groups[3] : group(id))}>
        ‹ {pair ? groups[3] : group(id)}
      </a>
      <h1>{title}</h1>
      <p>{pair ? pair.valoracion + " · " + pair.resultado : r.olor}</p>
      {avoid ? (
        <div className="warn">Evita esta combinación.</div>
      ) : (
        <>
          <div className="panel stack">
            <Num title="Lote puro (g)" v={g} set={G} step={0.5} />
            {compound && (
              <label className="tick">
                <input
                  type="checkbox"
                  checked={flat}
                  onChange={() => F(!flat)}
                />
                Pesar material por material
              </label>
            )}
            {compound && !flat && (
              <small>
                Para usar bases ya preparadas al 100 %. Si están diluidas,
                selecciónalas desde Tus mezclas en el editor.
              </small>
            )}
            {missing.length > 0 && (
              <p className="warn">Te falta {missing.join(", ")}</p>
            )}
            {small && (
              <p className="warn">
                Algún peso se redondea a 0 g. Aumenta el lote o edita la copia
                para elegir una dilución.
              </p>
            )}
            <div className="two">
              <button onClick={() => start(false)}>Editar copia</button>
              <button
                className="primary"
                disabled={!!missing.length || small}
                onClick={() => start(true)}
              >
                <Scale />
                Pesar
              </button>
            </div>
            <small>
              Ambas opciones guardan una copia en Mezclas. Para elegir frascos
              diluidos, edita la copia.
            </small>
          </div>
          <h2>
            Fórmula {r.concentracion ? "· " + r.concentracion + " %" : ""}
          </h2>
          <div>
            {lines.map((l) => (
              <Row
                key={l.ref}
                title={label(l)}
                desc={fmt(l.p) + " partes"}
                action={() =>
                  go((recipe(l.ref) ? "ficha/" : "inventario/") + l.ref)
                }
              />
            ))}
          </div>
          {pair ? (
            <>
              <p>
                Prueba entre {pair.rango_pct_a.join(" y ")} % de {name(id)}.
              </p>
              <button onClick={() => go("serie/" + id + "/" + b)}>
                Probar cinco proporciones
              </button>
            </>
          ) : (
            <>
              {r.uso && <p>{r.uso}</p>}
              {r.nucleo && (
                <>
                  <p>
                    Uso del {r.uso_min} al {r.uso_max} % en {r.va_en}.{" "}
                    {r.preparacion}
                  </p>
                  <button onClick={() => go("ficha/" + r.nucleo)}>
                    Núcleo · {name(r.nucleo)}
                  </button>
                  <button onClick={() => go("biblioteca/Combinaciones/" + id)}>
                    Combinar con otra base <ArrowRight />
                  </button>
                </>
              )}
              {r.serie_carles && (
                <button
                  onClick={() => go("serie/" + r.serie_carles!.join("/"))}
                >
                  Hacer serie de Carles
                </button>
              )}
            </>
          )}
          {compound && <Summary lines={lines} c={r.concentracion} />}
        </>
      )}
    </>
  );
}
const group = (id: string) => groups["ABP".indexOf(id[0])];
export function Picker({
  pick,
  close,
  omit,
}: {
  pick: (x: Line) => void;
  close: () => void;
  omit?: string;
}) {
  const [q, Q] = useState(""),
    [tab, T] = useState("Materiales");
  const ms = mats().sort(
    (a, b) => Number(a.activo === false) - Number(b.activo === false),
  );
  const own = s.mixes.filter(
    (x) =>
      x.lines.length &&
      x.id !== omit &&
      !x.lines.some((l) => l.real !== undefined && !x.weighed),
  );
  const options =
    tab === "Materiales"
      ? ms.map((m) => ({
          id: m.id,
          n: m.nombre,
          d:
            (m.activo === false ? "Agotado · " : "") +
            (m.familia || "Familia pendiente") +
            " · " +
            m.olor,
        }))
      : tab === "Mis mezclas"
        ? own.map((m) => ({
            id: m.id,
            n: m.name,
            d: "Mod " + m.mod + " · " + m.state,
          }))
        : recipes
            .filter((r) => group(r.id) === tab)
            .map((r) => ({ id: r.id, n: r.nombre, d: r.olor }));
  const list = options.filter((o) => matches(o.n + " " + o.d, q));
  return (
    <Sheet title="Agregar a la fórmula" close={close}>
      <Filter q={q} set={Q} />
      <Tabs
        items={["Materiales", "Mis mezclas", "Acordes", "Bases"]}
        v={tab}
        set={T}
      />
      <div>
        {list.map((o) => (
          <Row
            key={o.id}
            icon={tab === "Materiales" ? <Picture id={o.id} /> : undefined}
            title={o.n}
            desc={o.d}
            action={() => pick(line(o.id))}
          />
        ))}
        {!list.length && (
          <p>No hay coincidencias. Revisa tus otras pestañas.</p>
        )}
      </div>
    </Sheet>
  );
}
export function Series({ a, b }: { a?: string; b?: string }) {
  const pair = pairs.find((p) => p.a === a && p.b === b);
  const [step, S] = useState(1),
    [ls, L] = useState<Line[]>(a && b ? [line(a), line(b)] : []),
    [pick, P] = useState(-1),
    [g, G] = useState(0.5);
  const [ratios, R] = useState(
    pair ? range(pair.rango_pct_a) : seed.proporciones_serie_carles,
  );
  const valid = ls[0] && ls[1] && ls[0].ref !== ls[1].ref;
  const path = valid ? label(ls[0]) + " + " + label(ls[1]) : "";
  const set = (i: number, l: Line) => {
    const copy = ls.slice();
    copy[i] = l;
    L(copy);
    P(-1);
  };
  const batch = valid ? series(ls[0], ls[1], g, ratios, path) : [];
  const missing = valid ? available(ls) : [],
    tooSmall = batch.some((m) =>
      weigh(m.lines, g, 100, s.q).rows.some((l) => !l.grams),
    );
  if (pair?.valoracion === "evitar") return <p>{pair.resultado}</p>;
  return (
    <>
      <h1>Serie de Carles</h1>
      <p>
        Paso {step} de 3 ·{" "}
        {
          [
            "Elige dos ingredientes",
            "Ajusta las proporciones",
            "Revisa los frascos",
          ][step - 1]
        }
      </p>
      {step === 1 ? (
        [0, 1].map((i) => (
          <div className="stack panel" key={i}>
            <button disabled={!!pair} onClick={() => P(i)}>
              {i ? "B" : "A"} · {ls[i] ? label(ls[i]) : "Elegir ingrediente"}
            </button>
            {ls[i] && <Bottles l={ls[i]} set={(l) => set(i, l)} />}
          </div>
        ))
      ) : (
        <h2>{path}</h2>
      )}
      {pick !== -1 && <Picker close={() => P(-1)} pick={(l) => set(pick, l)} />}
      {step === 2 && (
        <>
          <Num v={g} set={G} step={0.1} title="Gramos puros por frasco" />
          {ratios.map((r, i) => (
            <div key={i} className="two">
              {r.map((n, j) =>
                pair ? (
                  <b key={j}>
                    {j ? "B" : "A"} · {fmt(n)} %
                  </b>
                ) : (
                  <Num
                    key={j}
                    v={n}
                    title={i + 1 + " · Partes " + (j ? "B" : "A")}
                    set={(x) =>
                      R(
                        ratios.map((v, k) =>
                          i === k ? v.map((y, z) => (z === j ? x : y)) : v,
                        ),
                      )
                    }
                  />
                ),
              )}
            </div>
          ))}
        </>
      )}
      {step === 3 &&
        batch.map((m, i) => (
          <div className="rule" key={i}>
            <b>{ratios[i].map((x) => fmt(x)).join(" : ")}</b>
            <span>
              {weigh(m.lines, g, 100, s.q)
                .rows.map((l) => fmt(l.grams) + " g")
                .join(" + ")}
            </span>
          </div>
        ))}
      {tooSmall && step > 1 && (
        <p className="warn">
          Un peso se redondea a 0 g. Aumenta el lote por frasco.
        </p>
      )}
      {ls[0] && ls[1] && !valid && <p>Elige dos ingredientes distintos.</p>}
      {!!missing.length && (
        <p className="warn">Te falta {missing.join(", ")}</p>
      )}
      <button
        className="primary"
        disabled={!valid || !!missing.length || (step > 1 && tooSmall)}
        onClick={() => {
          if (step < 3) S(step + 1);
          else {
            save({ mixes: [...batch, ...s.mixes] });
            go("pesar/" + batch[0].id);
          }
        }}
      >
        <FlaskConical />
        {step === 3 ? "Guardar y pesar la serie" : "Continuar"}
      </button>
      {step > 1 && <button onClick={() => S(step - 1)}>Atrás</button>}
    </>
  );
}
