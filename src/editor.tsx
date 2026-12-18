import { useState, useEffect } from "react";
import {
  Scale,
  Plus,
  Trash2,
  Check,
  GitBranch,
  ChevronLeft,
} from "lucide-react";
import {
  actual,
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
import { available, Picker, Summary } from "./biblioteca";
import { Reviews } from "./evaluar";
import { Steps, Pyramid } from "./guia";
const lots = [0.5, 1, 2, 5, 10];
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
export function Editor({ m, add }: { m: Mix; add?: boolean }) {
  const [panel, P] = useState(add && !m.weighed ? "add" : ""),
    close = () => {
      P("");
      if (add) location.replace("#/mezclas/" + m.id);
    },
    change = (x: Partial<Mix>) => put({ ...m, ...x });
  const { r, alerts, ls, pure, weight } = warnings(m),
    locked = !!m.weighed || m.lines.some((l) => l.real != null),
    has = !!ls.length;
  const missing = has ? available(ls) : [];
  const tooSmall = weigh(m.lines, m.g, 100, s.q).rows.find((l) => !l.grams);
  const update = (i: number, l: Line) =>
    change({ lines: m.lines.map((v, j) => (j === i ? l : v)) });
  const group = s.mixes.filter((x) => m.series && m.series === x.series);
  function start() {
    if (!m.name.trim()) change({ name: "Sin nombre" });
    go("pesar/" + m.id);
  }
  return (
    <>
      <div className="spread">
        <a href="#/mezclas">‹ Mezclas</a>
        <small>
          {m.state} · Mod {m.mod} ·{" "}
          {problem ? "Error" : saving ? "Guardando…" : "Guardado"}
        </small>
      </div>
      <input
        className="heading"
        aria-label="Nombre de la mezcla"
        placeholder="Nombre de la mezcla"
        value={m.name}
        onChange={(e) => change({ name: e.target.value })}
        onFocus={(e) => e.target.select()}
      />
      <Steps m={m} />
      {!locked ? (
        <>
          <div className="two">
            <Select
              title="Tipo"
              v={m.kind}
              opts={kinds}
              set={(kind) => change({ kind })}
            />
            <Num
              title="Concentrado a hacer (g puros)"
              step={0.5}
              v={m.g}
              set={(g) => change({ g })}
            />
          </div>
          <div className="chips" aria-label="Tamaños de concentrado">
            {lots.map((g) => (
              <button
                key={g}
                aria-pressed={m.g === g}
                onClick={() => change({ g })}
              >
                {fmt(g)} g
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>
          {m.kind} · {fmt(pure)} g puros{" "}
          {m.weighed
            ? "· Crea una versión para cambiar la fórmula."
            : "· Pesaje en curso"}
        </p>
      )}
      {ls.length === 2 && !locked && (
        <div className="blend">
          <div className="spread">
            <b>{fmt((100 * m.lines[0].p) / total(m.lines), 1)} %</b>
            <span>Proporción</span>
            <b>{fmt((100 * m.lines[1].p) / total(m.lines), 1)} %</b>
          </div>
          <input
            type="range"
            aria-label="Proporción del primer ingrediente"
            min="1"
            max="99"
            value={(100 * m.lines[0].p) / total(m.lines)}
            onChange={(e) =>
              change({
                lines: m.lines.map((l, i) => ({
                  ...l,
                  p: +(
                    (total(m.lines) *
                      (i
                        ? 100 - Number(e.target.value)
                        : Number(e.target.value))) /
                    100
                  ).toPrecision(10),
                })),
              })
            }
          />
          <div className="spread">
            <small>{label(ls[0])}</small>
            <small>{label(ls[1])}</small>
          </div>
        </div>
      )}
      <div>
        {m.lines.map((l, i) => (
          <div key={l.ref + "-" + i} className="ingredient">
            <div className="spread">
              <b>{label(l)}</b>
              {!locked && (
                <button
                  className="plain"
                  aria-label={"Quitar " + label(l)}
                  onClick={() => {
                    change({ lines: m.lines.filter((_, j) => j !== i) });
                    toast("Ingrediente eliminado", () => {
                      const v = find(m.id);
                      if (v && !v.weighed) {
                        const lines = v.lines.slice();
                        lines.splice(i, 0, l);
                        put({ ...v, lines });
                      }
                    });
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </div>
            <div className="two">
              {locked ? (
                <small>
                  {fmt(l.p)} partes · {fmt(l.d ?? 100)} %
                </small>
              ) : (
                <Num
                  title="Partes"
                  v={l.p}
                  step={1}
                  set={(p) => update(i, { ...l, p })}
                />
              )}
              <div className="amount">
                {fmt(l.real ?? weigh(m.lines, m.g, 100, s.q).rows[i].grams)} g
                <small>
                  {(l.d ?? 100) < 100
                    ? "del frasco al " +
                      fmt(l.d!) +
                      " % = " +
                      fmt(ls[i].p) +
                      " g puros"
                    : "puro"}{" "}
                  · {fmt((ls[i].p / total(ls)) * 100, 1)} %
                </small>
              </div>
            </div>
            {!locked && <Bottles l={l} set={(x) => update(i, x)} />}
            {(l.sub || recipe(l.ref)) && !locked && (
              <button
                className="link"
                onClick={() => {
                  if (
                    (l.d ?? 100) < 99.99999 &&
                    !confirm(
                      "Se reemplazará la mezcla diluida por sus materiales puros. ¿Continuar?",
                    )
                  )
                    return;
                  change({
                    lines: m.lines.flatMap((v, j) =>
                      j !== i
                        ? v
                        : flatten([l]).map((x) => ({
                            ...x,
                            p: (x.p * l.p) / 100,
                          })),
                    ),
                  });
                }}
              >
                Separar en materiales
              </button>
            )}
          </div>
        ))}
      </div>
      {has && <Pyramid ls={ls} kind={m.kind} />}
      {!locked && (
        <button className={has ? "" : "primary"} onClick={() => P("add")}>
          <Plus />
          Agregar material o mezcla
        </button>
      )}
      {!has && (
        <p>
          Agrega un ingrediente o elige un acorde guardado en Mis mezclas. Cada
          cambio se guarda en este dispositivo.
        </p>
      )}
      {tooSmall && (
        <div className="warn">
          {label(tooSmall)} queda en 0 g al redondear. Aumenta el lote o usa un
          frasco más diluido.
        </div>
      )}
      {missing.length > 0 && (
        <div className="warn">Te falta {missing.join(", ")}</div>
      )}
      {has && (
        <>
          <div className="two">
            <button
              disabled={locked && !m.weighed}
              onClick={() => create([asBase(m)], "Perfume")}
            >
              Combinar con…
            </button>
            <button onClick={() => version(m)}>
              <GitBranch />
              Nueva versión
            </button>
            <button onClick={() => go("evaluar/" + m.id)}>Evaluar</button>
            <button
              onClick={() => {
                if (!m.c) change({ c: seed.concentraciones.EDP[0] });
                P("dilute");
              }}
            >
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
              onClick={() => go("comparar/" + group.map((x) => x.id).join(","))}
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
      <label>
        Notas
        <textarea
          value={m.note || ""}
          placeholder="Qué cambiarías en la próxima versión"
          onChange={(e) => change({ note: e.target.value })}
        />
      </label>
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
      {has && (
        <div className="dock">
          <button className="totals" onClick={() => P("alerts")}>
            <b>
              {fmt(total(m.lines))} partes · {fmt(weight)} g
            </b>
            <small>
              Máx. {fmt(r.max, 2)} % · {alerts.length}{" "}
              {alerts.length === 1 ? "alerta" : "alertas"}
            </small>
          </button>
          {m.weighed ? (
            <button className="primary" onClick={() => go("evaluar/" + m.id)}>
              Evaluar
            </button>
          ) : (
            <button
              className="primary"
              disabled={!!missing.length || !!tooSmall}
              onClick={start}
            >
              <Scale />
              {locked ? "Seguir" : "Pesar"}
            </button>
          )}
        </div>
      )}
      {panel === "add" && (
        <Picker
          omit={m.id}
          close={close}
          pick={(l) => {
            change({ lines: [...m.lines, l] });
            close();
          }}
        />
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
                v={m.c!}
                max={100}
                set={(c) => change({ c })}
              />
              {!r.blocked && (
                <div className="panel">
                  <h2>Agrega {fmt(r.alcohol, 4)} g de alcohol</h2>
                  <p>Total final de {fmt(weight + r.alcohol, 4)} g</p>
                </div>
              )}
              {!m.weighed && (
                <small>
                  Estimación. Pesa primero para calcular la cantidad definitiva.
                </small>
              )}
              <button
                className="primary"
                disabled={!m.weighed || r.blocked || alerts.some((a) => a.red)}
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
          <button onClick={() => go("evaluar/" + m.id)}>Evaluar ahora</button>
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
