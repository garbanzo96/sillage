import { useState, useEffect } from "react";
import {
  Scale,
  Pipette,
  SwatchBook,
  NotebookPen,
  Droplets,
  Plus,
  Trash2,
  Check,
  GitBranch,
  ChevronLeft,
} from "lucide-react";
import {
  actual,
  pyramid,
  tiers,
  resize,
  strength,
  finalMass,
  shownParts,
  asBase,
  check,
  flatten,
  mix,
  recipe,
  rescale,
  round,
  seed,
  sum,
  total,
  weigh,
  type Mix,
  type Line,
} from "./calculos";
import {
  s,
  Picture,
  Tabs,
  fromStock,
  save,
  put,
  edit,
  go,
  version,
  create,
  name,
  label,
  mats,
  fmt,
  find,
  toast,
  Num,
  Select,
  Bottles,
  Sheet,
  kinds,
  saving,
  problem,
} from "./ui";
import { available, Palette, Summary } from "./biblioteca";
import { Reviews } from "./evaluar";
import { Pyramid } from "./guia";

function warnings(m: Mix) {
  const { ls, pure, weight } = actual(m),
    r = weigh(ls, pure, m.c, s.q),
    alerts: { t: string; red?: boolean }[] = [];
  const c = m.c ?? r.max;
  for (const x of r.rows)
    if (x.low)
      alerts.push({
        t:
          label(x) +
          " · Muy poco para tu balanza. Usa una dilución más baja o un lote más grande.",
      });
  for (const l of ls.length ? flatten(ls) : []) {
    const mat = mats().find((x) => x.id === l.ref)!;
    const a = check(l.p, c, mat);
    if (a.amber)
      alerts.push({
        t:
          mat.nombre +
          " · " +
          fmt(l.p) +
          " % supera la dosis habitual de " +
          fmt(mat.dosis_max!) +
          " % en el concentrado.",
      });
    if (a.red && m.c)
      alerts.push({
        red: true,
        t:
          mat.nombre +
          " · " +
          fmt(a.final) +
          " % final supera el límite de la ficha (" +
          fmt(mat.ifra_cat4!) +
          " %). " +
          (mat.ifra_fuente || ""),
      });
    if (a.review) alerts.push({ t: mat.nombre + " · Revisar ficha IFRA." });
  }
  if (m.c && r.blocked)
    alerts.unshift({
      red: true,
      t:
        "Con estas diluciones llegas como máximo al " +
        fmt(r.max) +
        " %. Pesa materiales más concentrados.",
    });
  return { r, alerts, ls, pure, weight };
}
function Ideas({ m }: { m: Mix }) {
  const all = mats();
  const level = (id: string) => all.find((x) => x.id === id)?.nivel;
  const grouped = pyramid(m.lines, level);
  const flat = flatten(m.lines);
  const pool = all.filter(
    (x) => x.activo !== false && !flat.some((l) => l.ref === x.id),
  );
  const shares = m.lines.map((l) => pyramid([l], level).out);
  const options = tiers.flatMap((t, i) => {
    const ix = shares.findIndex((x) => x[t] > grouped.out[t] + 0.01);
    const boost = ix >= 0;
    const candidate =
      pool.find((x) => x.nivel === t) ??
      pool.find((x) => x.nivel.includes(t) && grouped.out[t] < 50);
    if (grouped.out[t] > 99.99 || (!boost && !candidate)) return [];
    const l = boost ? m.lines[ix] : fromStock(candidate!.id, m.stock);
    const lines = boost
      ? m.lines.map((x, j) => (j === ix ? { ...x, p: x.p * 1.5 } : x))
      : [...m.lines, { ...l, p: total(m.lines) * 0.15 }];
    return [
      <button key={t} className="row" onClick={() => version(m, lines)}>
        <span className="grow">
          {["Más salida", "Más corazón", "Más fondo"][i]}
          <small>
            {boost ? "Subir un 50 % las partes de " : "Sumar "}
            {label(l)}
          </small>
        </span>
        <Pyramid mini ls={lines} />
        <Plus />
      </button>,
    ];
  });
  return (
    <div className="ideas">
      <b>Prueba otra versión</b>
      <small>Cada opción crea una copia para comparar.</small>
      {m.lines.map((l, i) => {
        const absent = all.find((x) => x.id === l.ref && x.activo === false);
        if (!absent) return null;
        const option =
          pool.find(
            (x) => x.familia === absent.familia && x.nivel === absent.nivel,
          ) ?? pool.find((x) => x.familia === absent.familia);
        if (!option) return null;
        const lines = m.lines.map((x, j) =>
          i === j ? { ...fromStock(option.id, m.stock), p: x.p } : x,
        );
        return (
          <button key={i} className="row" onClick={() => version(m, lines)}>
            <span className="grow">
              Probar {option.nombre}
              <small>
                En vez de {absent.nombre}. Comparten familia, el olor cambia.
              </small>
            </span>
            <Pyramid mini ls={lines} />
            <Plus />
          </button>
        );
      })}
      {options}
      {!options.length && (
        <small>Agrega otra materia para probar variaciones.</small>
      )}
    </div>
  );
}

export function Editor({ m }: { m: Mix }) {
  const [panel, P] = useState(""),
    close = () => P("");
  const { r, alerts, ls, pure, weight } = warnings(m);
  const has = !!ls.length,
    locked = !!m.weighed || m.lines.some((l) => l.real != null);
  const grams = finalMass(m),
    stock = m.stock ?? 10,
    by = m.bySolution;
  const change = (x: Partial<Mix>, target = grams) => {
    const next = { ...m, ...x };
    put(locked ? next : resize(next, target));
  };
  const missing = available(ls.filter((l) => !l.sub || !find(l.ref)?.weighed));
  const rows = weigh(m.lines, m.g, 100, s.q).rows;
  const tooSmall = rows.find((x) => !x.grams);
  if (missing.length)
    alerts.unshift({
      t:
        "Falta en inventario · " +
        missing.join(", ") +
        ". En Variantes puedes probar otra materia de la misma familia si la tienes.",
    });
  const update = (i: number, l: Line) =>
    change({ lines: m.lines.map((x, j) => (i === j ? l : x)) });
  function add(l: Line) {
    const p = by ? (l.d ?? 100) / 100 : 1;
    change({ lines: [...m.lines, { ...l, p }] });
  }
  const group = s.mixes.filter((x) => m.series && m.series === x.series);
  const palette = (
    <Palette
      omit={m.id}
      selected={m.lines}
      stock={stock}
      pick={add}
      close={panel === "add" ? close : undefined}
    />
  );
  const sumParts = sum(m.lines.map((l) => shownParts(l, by)));
  function remove(i: number) {
    const l = m.lines[i];
    change({ lines: m.lines.filter((_, j) => j !== i) });
    toast("Quitaste " + label(l), () => {
      const v = find(m.id);
      if (v && !v.weighed && !v.lines.some((x) => x.real != null)) {
        const lines = v.lines.slice();
        lines.splice(i, 0, l);
        put(resize({ ...v, lines }, finalMass(v)));
      }
    });
  }
  function start() {
    if (!m.name.trim()) change({ name: "Sin nombre" });
    go("pesar/" + m.id);
  }
  return (
    <>
      <div className="spread">
        <a href="#/mezclas">
          <ChevronLeft />
          Guardar y salir
        </a>
        <small>
          Versión {m.mod} ·{" "}
          {problem ? "Sin guardar" : saving ? "Guardando…" : "Autoguardado"}
        </small>
      </div>
      <div className="spread titleline">
        <input
          className="heading"
          aria-label="Nombre de la mezcla"
          placeholder="Nombra tu mezcla"
          value={m.name}
          onChange={(e) => change({ name: e.target.value })}
          onFocus={(e) => e.target.select()}
        />
        {!locked ? (
          <Select
            title="Tipo"
            v={m.kind}
            opts={kinds}
            set={(kind) => change({ kind })}
          />
        ) : (
          <b>{m.state}</b>
        )}
      </div>
      <div className={"workbench" + (locked ? " locked" : "")}>
        <div className="stack bench">
          <div className="readout">
            <div>
              {locked ? (
                <h2>{fmt(grams)} g</h2>
              ) : (
                <Num
                  title="Peso final (g)"
                  v={grams}
                  set={(g) => change({}, g)}
                />
              )}
              {has && (
                <small>
                  {fmt(pure, 3)} g puros ·{" "}
                  {fmt(m.c && !r.blocked ? m.c : r.max, 2)}%
                </small>
              )}
            </div>
            {has ? (
              <Pyramid ls={ls} />
            ) : (
              <div>
                <b>Tu primera nota</b>
                <small>Agrega una materia para ver la pirámide.</small>
              </div>
            )}
          </div>
          {has && flatten(ls).length > 1 && (
            <button
              className="mapShortcut"
              onClick={() => go("matriz/" + m.id)}
            >
              Ver afinidades de mi fórmula{" "}
              <ChevronLeft style={{ transform: "rotate(180deg)" }} />
            </button>
          )}
          {!locked && (
            <>
              {!has ? (
                <div className="stockline">
                  <span>
                    <b>Dilución de partida</b>
                    <small>
                      Ejemplo editable. Si tienes un frasco guardado, se usa el
                      más reciente.
                    </small>
                  </span>
                  <Num
                    title="Frasco (%)"
                    v={stock}
                    max={100}
                    set={(stock) => change({ stock })}
                  />
                </div>
              ) : (
                <div className="tools">
                  <button onClick={() => P("stock")}>
                    <Pipette />
                    Diluciones
                  </button>
                  <button onClick={() => P("ideas")}>
                    <SwatchBook />
                    Variantes
                  </button>
                  <button onClick={() => P("notes")}>
                    <NotebookPen />
                    Notas
                  </button>
                  <button onClick={() => P("dilute")}>
                    <Droplets />
                    {m.c ? "Meta " + fmt(m.c) + " %" : "Alcohol"}
                  </button>
                </div>
              )}
            </>
          )}
          {!has && <div className="mobilePalette">{palette}</div>}
          {has && (
            <>
              {!locked && (
                <div className="stack mode">
                  <Tabs
                    items={["Partes puras", "Partes de frasco"]}
                    v={by ? "Partes de frasco" : "Partes puras"}
                    set={(x) =>
                      change({ bySolution: x === "Partes de frasco" })
                    }
                  />
                  <small>
                    {by
                      ? "Mismas partes, mismos gramos de líquido. La dilución cambia el aroma."
                      : "El aroma se mantiene al diluir. La app ajusta los gramos de cada frasco."}
                  </small>
                </div>
              )}
              <div className="lines">
                {m.lines.map((l, i) => {
                  const share = (shownParts(l, by) / sumParts) * 100;
                  const setP = (p: number) =>
                    update(i, { ...l, p: p * (by ? (l.d ?? 100) / 100 : 1) });
                  const bs = s.bottles.filter((x) => x.ref === l.ref);
                  const id = flatten([l])[0].ref;
                  const mat = mats().find((x) => x.id === id);
                  return (
                    <section
                      className="ingredient"
                      data-tone={mat?.nivel.split("-")[0]}
                      key={i + "-" + l.ref}
                    >
                      <div className="spread">
                        <Picture id={id} />
                        <span className="grow">
                          <b>{label(l)}</b>
                          <small>
                            {l.sub
                              ? "Mezcla guardada"
                              : recipe(l.ref)
                                ? "Fórmula"
                                : mat?.nivel}{" "}
                            · {fmt(share, 1)} % de partes
                            {!l.sub && mat?.activo === false ? " · Falta" : ""}
                          </small>
                        </span>
                        {!locked && (
                          <button
                            className="plain"
                            aria-label={"Quitar " + label(l)}
                            onClick={() => remove(i)}
                          >
                            <Trash2 />
                          </button>
                        )}
                      </div>
                      <div className="ingredientsGrid">
                        {locked ? (
                          <b>{fmt(shownParts(l, by))} partes</b>
                        ) : (
                          <Num
                            title="Partes"
                            v={shownParts(l, by)}
                            set={setP}
                          />
                        )}
                        {locked ? (
                          <b>Al {fmt(l.d ?? 100)} %</b>
                        ) : (
                          <Num
                            title="Dilución (%)"
                            v={l.d ?? 100}
                            max={100}
                            set={(d) => update(i, strength(l, d, by))}
                          />
                        )}
                        <div className="amount">
                          <small>{l.real ? "Pesado" : "Agregar"}</small>
                          {fmt(l.real ?? rows[i].grams)} g
                          <small>{fmt(ls[i].p, 5)} g puros</small>
                        </div>
                      </div>
                      {!locked && m.lines.length > 1 && (
                        <input
                          type="range"
                          aria-label={"Proporción de " + label(l)}
                          min={0.1}
                          max={99.9}
                          step={0.1}
                          style={{ backgroundSize: share + "% 4px,100% 4px" }}
                          value={share}
                          onChange={(e) => {
                            const pct = +e.target.value;
                            const rest = sum(
                              m.lines.map((v, j) =>
                                i === j ? 0 : shownParts(v, by),
                              ),
                            );
                            change({
                              lines: m.lines.map((x, j) => ({
                                ...x,
                                p:
                                  i === j
                                    ? ((sumParts * pct) / 100) *
                                      (by ? (l.d ?? 100) / 100 : 1)
                                    : (x.p * (sumParts * (1 - pct / 100))) /
                                      rest,
                              })),
                            });
                          }}
                        />
                      )}
                      {!locked && !!bs.length && (
                        <Bottles
                          l={l}
                          set={(x) =>
                            update(i, {
                              ...x,
                              p: strength(l, x.d ?? 100, by).p,
                            })
                          }
                        />
                      )}
                      {!locked && (l.sub || recipe(l.ref)) && (
                        <button
                          className="link"
                          onClick={() => {
                            const lines = m.lines.flatMap((v, j) =>
                              j !== i
                                ? v
                                : flatten([l]).map((x) => ({
                                    ...fromStock(x.ref, stock),
                                    p: (x.p * l.p) / 100,
                                  })),
                            );
                            change({ lines });
                          }}
                        >
                          Separar en materias con mis diluciones
                        </button>
                      )}
                    </section>
                  );
                })}
              </div>
              {!locked && (
                <button className="primary mobileAdd" onClick={() => P("add")}>
                  <Plus />
                  Agregar otra materia o mezcla
                </button>
              )}
              {!locked && (
                <small>
                  Pesos redondeados a {fmt(s.q)} g. Confirma la dilución de cada
                  frasco antes de prepararlo. Los ensayos son para tira
                  olfativa. Las alertas no certifican el uso en piel.
                </small>
              )}
              {tooSmall && (
                <p className="warn">
                  {label(tooSmall)} queda en 0 g. Sube el peso final o baja la
                  concentración del frasco.
                </p>
              )}
              {!!missing.length && (
                <p className="warn">
                  Falta en inventario · {missing.join(", ")}. Puedes seguir
                  probando la fórmula.
                </p>
              )}
              {alerts
                .filter((a) => a.red && !r.blocked)
                .map((a) => (
                  <p key={a.t} className="error">
                    {a.t}
                  </p>
                ))}
              {m.c && (
                <p className={r.blocked ? "error" : "panel"}>
                  {r.blocked
                    ? "Con estos frascos puedes llegar al " +
                      fmt(r.max) +
                      " %. Baja el objetivo o usa frascos más concentrados."
                    : (m.alcohol != null
                        ? "Alcohol añadido · "
                        : "Alcohol por añadir · ") +
                      fmt(m.alcohol ?? r.alcohol, 4) +
                      " g"}
                </p>
              )}
              <details>
                <summary>Cómo leer la pirámide</summary>Salida es la primera
                impresión, corazón es el cuerpo y fondo es lo que permanece. La
                superficie de cada color representa la proporción en peso puro.
                Las notas mixtas se dividen por igual. Es una guía, no mide
                intensidad ni duración.
              </details>
            </>
          )}
          <label>
            Notas
            <textarea
              value={m.note || ""}
              placeholder="¿Qué hueles? ¿Qué probarías después?"
              onChange={(e) => change({ note: e.target.value })}
            />
          </label>
          {has && (
            <>
              {!locked && <Ideas m={m} />}
              <div className="two">
                <button
                  disabled={locked && !m.weighed}
                  onClick={() => create([asBase(m)], "Perfume")}
                >
                  Combinar con otra
                </button>
                <button onClick={() => version(m)}>
                  <GitBranch />
                  Duplicar versión
                </button>
                <button onClick={() => go("evaluar/" + m.id)}>
                  Anotar evaluación
                </button>
                <button onClick={() => P("dilute")}>
                  {m.alcohol != null ? "Dilución final" : "Diluir a perfume"}
                </button>
              </div>
              {m.parent && find(m.parent) && (
                <button onClick={() => go("comparar/" + m.parent + "," + m.id)}>
                  Comparar con versión anterior
                </button>
              )}
              {!!group.length && (
                <button
                  onClick={() =>
                    go("comparar/" + group.map((x) => x.id).join(","))
                  }
                >
                  Comparar serie
                </button>
              )}
              {m.weighed && m.state !== "Lista" && (
                <button onClick={() => change({ state: "Lista" })}>
                  Marcar como lista
                </button>
              )}
              <details>
                <summary>Desglose por material</summary>
                <Summary lines={ls} c={m.c} />
              </details>
            </>
          )}
          <Reviews ids={[m.id]} />
          <button
            className="plain danger"
            onClick={() => {
              if (confirm("¿Eliminar esta mezcla y sus evaluaciones?")) {
                save({
                  mixes: s.mixes.filter((x) => x.id !== m.id),
                  reviews: s.reviews.filter((x) => x.mix !== m.id),
                });
                go("mezclas");
              }
            }}
          >
            Eliminar mezcla
          </button>
        </div>
        {!locked && (
          <aside className="desktopPalette surface">
            <h2>Agregar a la mezcla</h2>
            {palette}
          </aside>
        )}
      </div>
      {has && (
        <div className="dock">
          <button className="totals" onClick={() => P("alerts")}>
            <b>
              {fmt(grams)} g · {ls.length} filas
            </b>
            <small>
              {missing.length
                ? "Ver faltantes"
                : m.c && r.blocked
                  ? "Revisar meta"
                  : tooSmall
                    ? "Revisar pesos"
                    : "Revisar · " + alerts.length + " avisos"}
            </small>
          </button>
          {m.weighed ? (
            <button
              className="primary"
              onClick={() =>
                m.c && m.alcohol == null ? P("dilute") : go("evaluar/" + m.id)
              }
            >
              {m.c && m.alcohol == null
                ? "Completar dilución"
                : "Evaluar aroma"}
            </button>
          ) : (
            <>
              <button
                className="mobilePlus"
                disabled={locked}
                aria-label="Agregar ingrediente"
                onClick={() => P("add")}
              >
                <Plus />
              </button>
              <button
                className="primary"
                disabled={
                  !!missing.length || !!tooSmall || !!(m.c && r.blocked)
                }
                onClick={start}
              >
                <Scale />
                {locked ? "Continuar" : "Usar balanza"}
              </button>
            </>
          )}
        </div>
      )}

      {panel === "stock" && (
        <Sheet title="Diluciones" close={close}>
          <div className="stockline">
            <span>
              <b>Dilución de partida</b>
              <small>
                Ejemplo editable. Si tienes un frasco guardado, se usa el más
                reciente.
              </small>
            </span>
            <Num
              title="Frasco (%)"
              v={stock}
              max={100}
              set={(stock) => change({ stock })}
            />
          </div>

          <div className="chips">
            {[1, 10, 100].map((d) => (
              <button
                key={d}
                aria-pressed={d === stock}
                onClick={() => change({ stock: d })}
              >
                {d === 100 ? "Puro" : d + " %"}
              </button>
            ))}
          </div>
          <p>
            Usa el porcentaje real que dice tu frasco. Al 10 %, cada gramo
            contiene 0,1 g de materia y 0,9 g de solvente.
          </p>
          <button className="primary" onClick={close}>
            Usar en nuevos ingredientes
          </button>
          <button
            onClick={() => {
              const previous = m.lines;
              change({
                lines: m.lines.map((l) => (l.sub ? l : strength(l, stock, by))),
              });
              close();
              toast("Diluciones actualizadas", () => {
                const v = find(m.id);
                if (
                  v &&
                  !v.weighed &&
                  v.lines.length === previous.length &&
                  v.lines.every(
                    (l, i) => l.ref === previous[i].ref && l.real == null,
                  )
                )
                  put(
                    resize(
                      {
                        ...v,
                        lines: v.lines.map((l, i) => ({
                          ...strength(l, previous[i].d ?? 100, v.bySolution),
                          sol: previous[i].sol,
                          frasco: previous[i].frasco,
                        })),
                      },
                      finalMass(v),
                    ),
                  );
              });
            }}
          >
            Aplicar {fmt(stock)} % excepto en mezclas guardadas
          </button>
        </Sheet>
      )}
      {panel === "notes" && (
        <Sheet title="Notas rápidas" close={close}>
          <textarea
            aria-label="Notas rápidas"
            placeholder="¿Qué quieres recordar?"
            value={m.note ?? ""}
            onChange={(e) => change({ note: e.target.value })}
          />
          <button className="primary" onClick={close}>
            Listo
          </button>
        </Sheet>
      )}
      {panel === "ideas" && (
        <Sheet title="Variantes" close={close}>
          <Ideas m={m} />
        </Sheet>
      )}
      {panel === "add" && (
        <Sheet title="Agregar ingredientes" close={close}>
          {palette}
        </Sheet>
      )}
      {(panel === "alerts" || panel === "dilute") && (
        <Sheet
          close={close}
          title={panel === "alerts" ? "Revisar fórmula" : "Diluir a perfume"}
        >
          {panel === "dilute" && m.alcohol == null && (
            <>
              <div className="chips">
                {Object.entries(seed.concentraciones).map(([k, [a, b]]) => (
                  <button key={k} onClick={() => change({ c: a })}>
                    {k} · {a}–{b} %
                  </button>
                ))}
              </div>
              <Num
                title="Concentración final (%)"
                v={m.c ?? Math.min(10, r.max)}
                max={100}
                set={(c) => change({ c })}
              />
              {m.c && !r.blocked && (
                <div className="panel">
                  <h2>Agrega {fmt(r.alcohol, 4)} g de alcohol</h2>
                  <p>Total final de {fmt(weight + r.alcohol, 4)} g</p>
                </div>
              )}
              {!m.c && (
                <button
                  className="primary"
                  onClick={() => change({ c: Math.min(10, r.max) })}
                >
                  Usar {fmt(Math.min(10, r.max))} %
                </button>
              )}
              {!m.weighed && !!m.c && (
                <button
                  className="primary"
                  disabled={r.blocked}
                  onClick={close}
                >
                  Volver a la fórmula
                </button>
              )}
              {!m.weighed && (
                <small>
                  Estimación. Pesa primero para calcular la cantidad definitiva.
                </small>
              )}
              <button
                className="primary"
                disabled={
                  !m.c || !m.weighed || r.blocked || alerts.some((a) => a.red)
                }
                onClick={() => {
                  change({
                    alcohol: r.alcohol,
                    state: "Macerando",
                    kind: "Perfume",
                  });
                  close();
                }}
              >
                Registrar dilución
              </button>
              <button
                onClick={() => {
                  change({ c: undefined });
                  close();
                }}
              >
                Quitar objetivo
              </button>
            </>
          )}
          {m.alcohol != null && (
            <p>
              Agregaste {fmt(m.alcohol)} g de alcohol. Concentración final de{" "}
              {fmt(m.c!)} %.
            </p>
          )}
          <p>
            {fmt(pure)} g puros y {fmt(weight - pure)} g de solvente. El DPG y
            el IPM quedan en el perfume.
          </p>
          {alerts.map((a, i) => (
            <p key={i} className={a.red ? "error" : "warn"}>
              {a.t}
            </p>
          ))}
          <small>
            La guía tiene límites IFRA para{" "}
            {mats().filter((m) => m.ifra_cat4 != null).length} materiales.
            Verifica las fichas de tus proveedores antes de usar en piel.
          </small>
        </Sheet>
      )}
    </>
  );
}
export function Weigh({ m }: { m: Mix }) {
  const [other, O] = useState(false),
    [grams, G] = useState(0),
    [msg, T] = useState("");
  useEffect(() => {
    let lock: WakeLockSentinel | undefined,
      done = false;
    const request = async () => {
      if (document.visibilityState === "visible" && navigator.wakeLock)
        try {
          const l = await navigator.wakeLock.request("screen");
          if (done) l.release();
          else lock = l;
        } catch {}
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, []);
  const index = m.lines.findIndex((l) => l.real == null),
    i = index < 0 ? m.lines.length : index;
  const row = weigh(m.lines, m.g, 100, s.q).rows[i],
    prior = sum(m.lines.slice(0, i).map((l) => l.real || 0)),
    batch = s.mixes.filter((v) => m.series && m.series === v.series),
    next = batch.find((v) => v.id !== m.id && !v.weighed);
  function record(n: number) {
    const g = n > row.grams + 1e-9 ? rescale(row, n, total(m.lines)) : m.g;
    const lines = m.lines.map((l, j) => (j === i ? { ...l, real: n } : l));
    const last = i === lines.length - 1;
    put({
      ...m,
      startG: m.startG ?? m.g,
      g,
      lines,
      ...(last ? { weighed: Date.now(), state: "Pesada" } : {}),
    });
    O(false);
    T(
      g > m.g
        ? "Lote ajustado de " +
            fmt(m.g) +
            " a " +
            fmt(g) +
            " g puros. Revisa las cantidades anteriores."
        : n < row.grams
          ? "Guardamos el peso real. Cambió la proporción."
          : "",
    );
  }
  function back() {
    if (!i) return edit(m.id);
    const lines = m.lines.map((l, j) =>
      j >= i - 1 ? { ...l, real: undefined } : l,
    );
    put({
      ...m,
      lines,
      state: "Borrador",
      weighed: undefined,
      g: lines.reduce(
        (g, l, i) =>
          l.real && l.real > weigh(lines, g, 100, s.q).rows[i].grams + 1e-9
            ? rescale(l, l.real, total(lines))
            : g,
        m.startG ?? m.g,
      ),
    });
    T(
      "Corrige la cantidad registrada. No vuelvas a agregar lo que ya pesaste.",
    );
  }
  return (
    <div className="stack scale">
      <div className="spread">
        <button onClick={() => edit(m.id)}>
          <ChevronLeft />
          Salir
        </button>
        <small>{m.name}</small>
      </div>
      <progress max={m.lines.length} value={i} />
      {msg && <p className="warn">{msg}</p>}
      {row ? (
        <>
          <p>
            Ingrediente {i + 1} de {m.lines.length} ·{" "}
            {i ? "Sin volver a tarar" : "Tara el frasco vacío"}
          </p>
          <h2>Agrega</h2>
          <strong>{fmt(row.grams)} g</strong>
          <h2>
            de {label(row)} al {fmt(row.d ?? 100)} %
          </h2>
          {row.low && (
            <p className="warn">
              Muy poco para tu balanza. Usa una dilución más baja o un lote más
              grande.
            </p>
          )}
          <div className="panel">
            La balanza debe marcar
            <h1>{fmt(round(prior + row.grams, s.q))} g</h1>
          </div>
          {other ? (
            <>
              <Num title="Cantidad de este ingrediente (g)" v={grams} set={G} />
              <button
                className="primary"
                disabled={!grams}
                onClick={() => record(grams)}
              >
                Registrar {fmt(grams)} g
              </button>
            </>
          ) : (
            <>
              <button
                className="primary"
                disabled={!row.grams}
                onClick={() => record(row.grams)}
              >
                <Check />
                Listo
              </button>
              <button
                onClick={() => {
                  G(row.grams);
                  O(true);
                }}
              >
                Pesé otra cantidad
              </button>
            </>
          )}
          <button onClick={() => (other ? O(false) : back())}>Atrás</button>
        </>
      ) : (
        <>
          <h1>Pesaje listo</h1>
          <p>
            {fmt(prior)} g en el frasco · {fmt(actual(m).pure)} g puros
          </p>
          {next ? (
            <button className="primary" onClick={() => go("pesar/" + next.id)}>
              Siguiente frasco
            </button>
          ) : (
            batch.length > 1 && (
              <button
                className="primary"
                onClick={() =>
                  go("comparar/" + batch.map((v) => v.id).join(","))
                }
              >
                Comparar serie
              </button>
            )
          )}
          {m.c && m.alcohol == null ? (
            <button className="primary" onClick={() => edit(m.id)}>
              Volver para completar la dilución
            </button>
          ) : (
            <button onClick={() => go("evaluar/" + m.id)}>Evaluar ahora</button>
          )}
          <button onClick={() => edit(m.id)}>Ver mezcla</button>
          {m.alcohol == null && (
            <button className="plain" onClick={back}>
              Corregir último peso
            </button>
          )}
        </>
      )}
    </div>
  );
}
