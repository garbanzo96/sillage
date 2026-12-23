import { useState } from "react";
import { Pyramid } from "./guia";
import { FlaskConical, Plus, Check, ArrowRight } from "lucide-react";
import {
  seed,
  recipe,
  recipes,
  parts,
  flatten,
  mix,
  resize,
  actual,
  range,
  series,
  weigh,
  type Line,
  type Recipe,
} from "./calculos";
import {
  s,
  sortStock,
  fromStock,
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
const pairs = seed.compatibilidades
  .filter((x) => x.b !== "*")
  .sort(
    (x, y) => ratings.indexOf(x.valoracion) - ratings.indexOf(y.valoracion),
  );
export const family = (r: Recipe) => r.grupo || r.familia || r.tipo || "";
export function available(lines: Line[]) {
  if (!lines.length) return [];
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
    [only, O] = useState(false),
    [newOnly, New] = useState(false);
  const i = Math.max(0, groups.indexOf(tab || "")),
    rs = [seed.acordes, seed.bases, seed.perfumes][i] as Recipe[] | undefined;
  const order = seed.grupos_olfativos as string[];
  const options = rs
    ? [...new Set(rs.map(family))].sort(
        (a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
      )
    : ratings;
  const list = rs
    ?.filter(
      (r) =>
        (!newOnly || r.experimental) &&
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
    )
    .sort((a, b) => available(parts(a)).length - available(parts(b)).length);
  const combos = pairs.filter(
    (p) =>
      (!filter || [p.a, p.b].includes(filter)) &&
      (!f || p.valoracion === f) &&
      matches([name(p.a), name(p.b), p.resultado].join(" "), q) &&
      (!only || !available([line(p.a), line(p.b)]).length),
  );
  return (
    <>
      <div className="spread">
        <h1>Biblioteca</h1>
        <a href="#/matriz">
          Afinidades <ArrowRight />
        </a>
      </div>
      <p>
        {
          [
            "Un acorde combina materias para crear un olor. Elige uno para probarlo en tu mesa.",
            "Una base es una fórmula que puedes reutilizar en otros perfumes.",
            "Explora perfumes completos y ajusta sus ingredientes.",
            "Prueba dos bases juntas y compara distintas proporciones.",
          ][i]
        }
      </p>
      <Tabs items={groups} v={groups[i]} set={(x) => go("biblioteca/" + x)} />
      {filter && (
        <button onClick={() => go("biblioteca/Combinaciones")}>
          Con {name(filter)} · Quitar filtro
        </button>
      )}
      <div className="filters">
        <Filter q={q} set={Q} hint="Aroma, fórmula o ingrediente" />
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
      <div className="spread">
        <b>
          {(list ?? combos).length} {groups[i].toLowerCase()}
        </b>
        {i < 2 && (
          <label className="tick">
            <input
              type="checkbox"
              checked={newOnly}
              onChange={() => New(!newOnly)}
            />
            Solo nuevos
          </label>
        )}
      </div>
      <div className="catalogList">
        {list
          ? list.map((r) => <RecipeRow r={r} key={r.id} />)
          : combos.map((p) => (
              <Row
                key={p.a + p.b}
                title={name(p.a) + " + " + name(p.b)}
                tail={
                  <Pyramid
                    mini
                    ls={[
                      { ref: p.a, p: p.ratio[0] },
                      { ref: p.b, p: p.ratio[1] },
                    ]}
                  />
                }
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
export function RecipeRow({ r }: { r: Recipe }) {
  const ls = parts(r),
    missing = available(ls);
  return (
    <Row
      action={() => go("ficha/" + r.id)}
      icon={<Picture id={flatten(ls)[0].ref} />}
      title={r.nombre}
      desc={[
        r.experimental ? "Nuevo" : "",
        family(r),
        missing.length
          ? missing.length === 1
            ? "Falta 1"
            : "Faltan " + missing.length
          : "Disponible",
      ]
        .filter(Boolean)
        .join(" · ")}
      tail={<Pyramid mini ls={ls} />}
    />
  );
}
export function Detail({ id, b }: { id: string; b?: string }) {
  const r = recipe(id)!,
    pair = pairs.find((p) => p.a === id && p.b === b);
  const [g, G] = useState(5),
    [flat, F] = useState(true);
  const [stock, D] = useState(r?.concentracion ? 100 : 10);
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

  const use = (compound && flat ? flatten(lines) : lines).map((l) => ({
    ...fromStock(l.ref, stock),
    p: l.p,
  }));
  function start() {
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
    put(resize({ ...m, stock: stock }, g), true);
  }
  return (
    <>
      <a href={"#/biblioteca/" + (pair ? groups[3] : group(id))}>
        ‹ {pair ? groups[3] : group(id)}
      </a>
      <h1>{title}</h1>
      {!pair && id[0] !== "P" && (
        <a href={"#/matriz/" + id}>
          Ver con qué combina <ArrowRight />
        </a>
      )}
      <p>{pair ? pair.valoracion + " · " + pair.resultado : r.olor}</p>
      {avoid ? (
        <div className="warn">Evita esta combinación.</div>
      ) : (
        <>
          <div className="surface stack">
            <div className="two">
              <Pyramid ls={lines} />
              <Num title="Peso final (g)" v={g} set={G} />
            </div>
            <div className="stockline">
              <span>
                <b>Dilución inicial</b>
                <small>
                  Solo para ingredientes sin frasco registrado. Puedes cambiar
                  cada uno en tu copia.
                </small>
              </span>
              <Num title="Frasco (%)" v={stock} set={D} max={100} />
            </div>
            {r.experimental && (
              <small>
                Ensayo para tira olfativa. Fórmula experimental sin validar para
                piel.
              </small>
            )}
            {compound && (
              <label className="tick">
                <input
                  type="checkbox"
                  checked={flat}
                  onChange={() => F(!flat)}
                />
                {flat
                  ? "Usar las materias por separado"
                  : "Usar acordes o bases ya preparados"}
              </label>
            )}
            {!!missing.length && (
              <small>
                Te falta · {missing.join(", ")}. Puedes probar cambios en tu
                copia.
              </small>
            )}
            <button className="primary" onClick={start}>
              Probar esta fórmula <ArrowRight />
            </button>
            <small>
              Se guarda una copia en Mezclas. Ajusta las diluciones y
              proporciones antes de usar la balanza.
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
                icon={<Picture id={flatten([l])[0].ref} />}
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

export function Palette({
  pick,
  omit,
  selected = [],
  stock = 10,
  close,
}: {
  pick: (x: Line) => void;
  omit?: string;
  selected?: Line[];
  stock?: number;
  close?: () => void;
}) {
  const [q, Q] = useState(""),
    [tab, T] = useState("Materias"),
    [only, O] = useState(false);
  const ms = mats().slice().sort(sortStock);
  const own = s.mixes.filter(
    (x) =>
      x.id !== omit &&
      x.lines.length &&
      (x.weighed || !x.lines.some((l) => l.real != null)),
  );
  const options: {
    id: string;
    n: string;
    desc: string;
    img: string;
    missing: boolean;
    ls?: Line[];
    search?: string;
  }[] =
    tab === "Materias"
      ? ms.map((m) => ({
          id: m.id,
          n: m.nombre,
          desc: [m.familia, m.nivel].filter(Boolean).join(" · "),
          search: m.olor,
          img: m.id,
          missing: m.activo === false,
        }))
      : tab === "Mías"
        ? own.map((m) => ({
            id: m.id,
            n: m.name,
            desc: m.kind + " · Mod " + m.mod,
            img: flatten(m.lines)[0].ref,
            missing: !m.weighed && !!available(m.lines).length,
            ls: actual(m).ls,
          }))
        : recipes
            .filter((r) => group(r.id) === tab)
            .map((r) => ({
              id: r.id,
              n: r.nombre,
              desc: family(r),
              search: r.olor + " " + flatten(parts(r)).map(label).join(" "),
              img: flatten(parts(r))[0].ref,
              missing: !!available(parts(r)).length,
              ls: parts(r),
            }));
  const list = options
    .filter(
      (o) =>
        (!only || !o.missing) && matches([o.n, o.desc, o.search].join(" "), q),
    )
    .sort((a, b) => Number(a.missing) - Number(b.missing));
  return (
    <div className="palette">
      <Tabs
        items={["Materias", "Acordes", "Bases", "Mías"]}
        v={tab}
        set={(x) => {
          T(x);
          Q("");
        }}
      />
      <Filter q={q} set={Q} hint="Nombre, familia o aroma" />
      <div className="spread">
        <label className="tick">
          <input type="checkbox" checked={only} onChange={() => O(!only)} />
          Con lo que tengo
        </label>
        <small>{list.length} opciones</small>
      </div>
      <div className="picks" key={tab + q + only}>
        {list.map((o) => {
          const picked = selected.some((l) => l.ref === o.id);
          return (
            <button
              key={o.id}
              className={"row" + (o.missing ? " absent" : "")}
              onClick={() =>
                pick(tab === "Mías" ? line(o.id) : fromStock(o.id, stock))
              }
              aria-label={"Agregar " + o.n}
            >
              <Picture id={o.img} />
              <span className="grow">
                {o.n}
                <small>
                  {o.desc}
                  {o.missing ? " · Falta" : ""}
                  {picked ? " · Añadido" : ""}
                </small>
              </span>
              {o.ls && <Pyramid mini ls={o.ls} />}
              {picked ? <Check /> : <Plus />}
            </button>
          );
        })}
        {!list.length && (
          <p>
            {tab === "Mías" && !q
              ? "Tus otras mezclas aparecerán aquí cuando tengan ingredientes."
              : "Sin resultados. Prueba otra búsqueda."}
          </p>
        )}
      </div>
      {close && (
        <button className="primary" onClick={close}>
          Volver a la fórmula · {selected.length}
        </button>
      )}
    </div>
  );
}
export function Picker({
  pick,
  close,
}: {
  pick: (x: Line) => void;
  close: () => void;
}) {
  return (
    <Sheet title="Elegir ingrediente" close={close}>
      <Palette pick={pick} />
    </Sheet>
  );
}
export function Series({ a, b }: { a?: string; b?: string }) {
  const reverse = pairs.find((p) => p.b === a && p.a === b);
  const pair =
    pairs.find((p) => p.a === a && p.b === b) ??
    (reverse
      ? {
          ...reverse,
          rango_pct_a: [
            100 - reverse.rango_pct_a[1],
            100 - reverse.rango_pct_a[0],
          ],
        }
      : undefined);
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
  const batch = valid
    ? series(ls[0], ls[1], g, ratios, path).map((m) => resize(m, g))
    : [];
  const missing = valid ? available(ls) : [],
    tooSmall = batch.some((m) =>
      weigh(m.lines, m.g, 100, s.q).rows.some((l) => !l.grams),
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
          <Num v={g} set={G} step={0.1} title="Peso final por frasco (g)" />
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
              {weigh(m.lines, m.g, 100, s.q)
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
        {step === 3 ? "Preparar los cinco frascos" : "Continuar"}
      </button>
      {step > 1 && <button onClick={() => S(step - 1)}>Atrás</button>}
    </>
  );
}
