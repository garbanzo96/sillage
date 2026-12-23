import { useState, useMemo } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Table2,
  Grid3X3,
  Check,
  AlertTriangle,
  FlaskConical,
  Blend,
  HelpCircle,
} from "lucide-react";
import {
  actual,
  flatten,
  mix,
  parts,
  recipe,
  resize,
  seed,
  type Recipe,
} from "./calculos";
import {
  s,
  mats,
  go,
  fromStock,
  fmt,
  Sheet,
  Picture,
  Num,
  Filter,
  Select,
  Tabs,
  put,
  find,
  matches,
  sortStock,
} from "./ui";
import { affinity, kinds, pairsOf, doses, type Kind } from "./afinidad";
import "./matriz.css";

type Item = {
  id: string;
  title: string;
  photo: string;
  odor: string;
  have: boolean;
  share?: number;
};
type Duo = readonly [Item, Item];
const icons = {
  match: Check,
  contrast: Blend,
  clash: AlertTriangle,
  context: BookOpen,
  unknown: HelpCircle,
};
const origin = {
  guide: "Guía de bases",
  analogy: "Analogía con bases",
  general: "Regla general de la guía",
  study: "Hipótesis de Sillage",
  duo: "Acorde de dos materias",
  context: "Dentro de otra fórmula",
  unknown: "Sin referencia",
};
const order: Kind[] = ["match", "clash", "contrast", "context", "unknown"];
function Badge({ kind, iconOnly = false }: { kind: Kind; iconOnly?: boolean }) {
  const Icon = icons[kind];
  return (
    <span className={"status " + kind}>
      <Icon aria-hidden="true" />
      {!iconOnly && kinds[kind]}
    </span>
  );
}
function item(r: Recipe, stock: Set<string>): Item {
  const ls = flatten(parts(r));
  return {
    id: r.id,
    title: r.nombre.replace(/^Base /, "").replace(/^./, (c) => c.toUpperCase()),
    photo: ls[0].ref,
    odor: r.olor,
    have: ls.every((l) => stock.has(l.ref)),
  };
}
function Guide() {
  return (
    <div className="stack explain">
      <p>
        Un choque es una impresión olfativa que puede ir en contra de tu
        objetivo. Si buscas un caramelo de melón, el mismo efecto puede ser
        justo lo que quieres.
      </p>
      <div>
        <b>Una nota tapa a la otra</b>
        <p>
          El peso y la intensidad se perciben distinto. Una pequeña cantidad de
          una materia potente puede dominar. Prueba con la mitad de sus partes y
          deja fija la otra materia.
        </p>
      </div>
      <div>
        <b>Aparece un tercer olor</b>
        <p>
          El cerebro puede percibir una mezcla como un olor nuevo. Por ejemplo,
          el lado de sandía del Calone junto a una nota de caramelo puede
          recordar a melón confitado.
        </p>
      </div>
      <div>
        <b>Los aromas se separan con el tiempo</b>
        <p>
          Una salida brillante puede esconder un fondo pesado al principio.
          Compara las tiras al inicio, a los 15 minutos y al cabo de una hora.
        </p>
      </div>
      <h2>Cómo probar un dúo</h2>
      <ol className="howto">
        <li>
          Huele cada materia en su propia tira y luego acerca las dos juntas.
          Aleja la más intensa.
        </li>
        <li>
          Prueba el reparto sugerido y dos variaciones, cambiando una sola
          proporción. Mantén el peso final y las diluciones.
        </li>
        <li>
          Anota si se funden, si una tapa a la otra o si aparece una nota
          distinta.
        </li>
      </ol>
      <p>
        Los porcentajes reparten la masa aromática del dúo. Con dos frascos al
        10 %, un ensayo de 1 g al 70/30 lleva 0,70 g y 0,30 g de líquido. Con
        diluciones distintas, la app compensa los pesos.
      </p>
      <div>
        {order.map((k) => (
          <div key={k} className="keyRow">
            <Badge kind={k} />
            <small>
              {
                {
                  match:
                    "Buen punto de partida según la guía o una interpretación del acorde.",
                  contrast: "La proporción puede cambiar mucho el carácter.",
                  clash:
                    "Riesgo de tapar una nota o producir un efecto no buscado.",
                  context:
                    "Se usaron juntos con más ingredientes. No hay juicio del dúo aislado.",
                  unknown: "No hay una fórmula de referencia para el par.",
                }[k]
              }
            </small>
          </div>
        ))}
      </div>
      <small>
        Los porcentajes de la tabla no son límites de uso en piel. Consulta las
        fichas de tus materias y las normas aplicables al producto final.
      </small>
      <div className="sources">
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00504/full"
        >
          Percepción de mezclas · Thomas-Danguin y otros
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.karengilbert.co.uk/how-to-create-a-perfume-accord"
        >
          Práctica con tiras · Karen Gilbert
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://ifrafragrance.org/using-the-standards"
        >
          Normas IFRA
        </a>
      </div>
    </div>
  );
}
const display = (n: number) => fmt(n, n < 1 || n > 99 ? 3 : 1);
function Detail({ duo, close }: { duo: Duo; close: () => void }) {
  const [swap, flip] = useState(false);
  const [a, b] = swap ? [duo[1], duo[0]] : duo;
  const r = affinity(a.id, b.id);
  const [portion, set] = useState(affinity(duo[0].id, duo[1].id).pct);
  const pct = portion == null ? undefined : swap ? 100 - portion : portion;
  const [grams, G] = useState(1);
  const [stocks, S] = useState(() => duo.map((x) => fromStock(x.id)));
  const ls = swap ? stocks.slice().reverse() : stocks;
  const rows = pct == null ? [] : doses(ls, pct, grams, s.q);
  const parent = r.ref && recipe(r.ref);
  const alternative = r.alternative && recipe(r.alternative);
  const first =
    a.share && b.share ? (100 * a.share) / (a.share + b.share) : undefined;
  return (
    <Sheet title="Cruce de aromas" close={close}>
      <div className="pairHeading">
        {[a, b].map((x, i) => (
          <div key={x.id}>
            <Picture id={x.photo} />
            <b>{x.title}</b>
            <small>
              {!x.have && "Falta · "}
              {x.odor}
            </small>
            {i === 0 && (
              <button
                className="swap"
                aria-label="Invertir orden"
                onClick={() => flip(!swap)}
              >
                <ArrowLeftRight />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="spread">
        <Badge kind={r.kind} />
        <small>{origin[r.source]}</small>
      </div>
      <div className="pairText">
        <h2>{r.kind === "context" ? "En " + r.aroma : r.aroma}</h2>
        {r.kind === "context" && parent && (
          <p>
            La fórmula completa huele a{" "}
            {parent.olor[0].toLocaleLowerCase() + parent.olor.slice(1)}
          </p>
        )}
        <p>{r.why}</p>
        <p>
          <b>Qué probar · </b>
          {r.tip}
        </p>
      </div>
      {alternative && (
        <a href={"#/ficha/" + alternative.id}>
          Explorar alternativa · {alternative.nombre} <ArrowRight />
        </a>
      )}
      {parent && (
        <a href={"#/ficha/" + parent.id}>
          Ver {parent.id} · {parent.nombre} <ChevronRight />
        </a>
      )}
      {first != null && (
        <p className="panel">
          En tu fórmula, el reparto entre estas dos materias es {display(first)}{" "}
          % y {display(100 - first)} %.
        </p>
      )}
      {pct != null && r.pct != null && (
        <>
          <div className="duoLab stack">
            <div>
              <b>
                {["study", "context"].includes(r.source)
                  ? "Proporción extraída del acorde o fórmula"
                  : r.source === "analogy"
                    ? "Reparto de las bases de referencia"
                    : "Punto de partida"}
              </b>
              <small>
                {a.title} {display(r.pct)} % · {b.title} {display(100 - r.pct)}{" "}
                %
              </small>
              {r.range && (
                <small>
                  Prueba entre {r.range[0]} y {r.range[1]} % de {a.title}.
                </small>
              )}
            </div>
            <div>
              <div className="spread portions">
                <b>{display(pct)} %</b>
                <small>Partes puras</small>
                <b>{display(100 - pct)} %</b>
              </div>
              <input
                type="range"
                min={0.01}
                max={99.99}
                step={0.01}
                aria-label={"Porcentaje de " + a.title}
                value={pct}
                onChange={(e) =>
                  set(
                    swap
                      ? 100 - Number(e.target.value)
                      : Number(e.target.value),
                  )
                }
              />
              <div className="spread">
                <small>{a.title}</small>
                <small>{b.title}</small>
              </div>
            </div>
            <div className="spread">
              <Num title="Peso final (g)" v={grams} set={G} />
              <button
                className="link"
                onClick={() => set(affinity(duo[0].id, duo[1].id).pct)}
              >
                Restablecer proporción
              </button>
            </div>
            {[a, b].map((x, i) => (
              <div className="duoDose" key={x.id}>
                <span>
                  {x.title}
                  <small>
                    {ls[i].frasco ? "Frasco registrado" : "Dilución editable"}
                  </small>
                </span>
                <Num
                  title="Frasco (%)"
                  max={100}
                  v={ls[i].d ?? 100}
                  set={(d) =>
                    S(
                      stocks.map((l) =>
                        l.ref === x.id ? { ref: x.id, p: 1, d } : l,
                      ),
                    )
                  }
                />
                <b>{fmt(rows[i].grams)} g</b>
              </div>
            ))}
            {rows.some((l) => l.low) && (
              <small className="warn">
                Un peso es muy pequeño para tu balanza de {fmt(s.q)} g. Aumenta
                el lote o usa una dilución más baja.
              </small>
            )}
            <small>
              Pesos para ensayo en tira. Confirma el porcentaje de tus frascos.
              El reparto del dúo no indica una dosis para piel.
            </small>
            <button
              className="primary"
              onClick={() => {
                const next = mix(
                  a.title + " + " + b.title,
                  ls.map((l, i) => ({ ...l, p: i ? 100 - pct : pct })),
                );
                put(
                  resize(
                    {
                      ...next,
                      origin: "matriz",
                      note:
                        "Ensayo en tira · " +
                        origin[r.source] +
                        (r.ref ? " · " + r.ref : ""),
                    },
                    grams,
                  ),
                  true,
                );
              }}
            >
              Crear mezcla con estos pesos <ArrowRight />
            </button>
          </div>
        </>
      )}
      {r.kind !== "clash" && (
        <button onClick={() => go("serie/" + a.id + "/" + b.id)}>
          <FlaskConical />
          Comparar cinco proporciones
        </button>
      )}
      {r.kind === "clash" && (
        <small>
          La advertencia se refiere al olor. No hay una proporción recomendada
          para este cruce.
        </small>
      )}
    </Sheet>
  );
}
function CrossGrid({
  rows,
  items,
  open,
  kind,
}: {
  rows: Item[];
  items: Item[];
  open: (p: Duo) => void;
  kind: string;
}) {
  const [start, move] = useState(0);
  const pageSize = 8;
  const offset = start >= items.length ? 0 : start;
  const columns = items.slice(offset, offset + pageSize);
  return (
    <>
      <div className="spread turn">
        <button
          aria-label="Columnas anteriores"
          disabled={!offset}
          onClick={() => move(offset - pageSize)}
        >
          <ChevronLeft />
        </button>
        <small>
          Columnas {offset + 1}–{offset + columns.length} de {items.length} ·
          Toca una celda
        </small>
        <button
          aria-label="Columnas siguientes"
          disabled={offset + pageSize >= items.length}
          onClick={() => move(offset + pageSize)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="crossScroll" key={offset}>
        <table className="cross">
          <thead>
            <tr>
              <th>Fila × columna</th>
              {columns.map((x) => (
                <th key={x.id}>
                  <Picture id={x.photo} />
                  {x.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <th scope="row">{x.title}</th>
                {columns.map((y) => {
                  const status = affinity(x.id, y.id).kind;
                  return (
                    <td key={y.id}>
                      {x.id === y.id ? (
                        "—"
                      ) : (
                        <button
                          className={
                            "plain square " +
                            status +
                            (kind && kind !== status ? " dim" : "")
                          }
                          title={
                            x.title + " + " + y.title + " · " + kinds[status]
                          }
                          aria-label={
                            x.title + " + " + y.title + " · " + kinds[status]
                          }
                          onClick={() => open([x, y])}
                        >
                          <Badge kind={status} iconOnly />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Matrix({ id }: { id: string }) {
  const current = find(id);
  const all = mats();
  const [tab, T] = useState(
    current
      ? "Mi fórmula"
      : id === "choques" || seed.bases.some((x) => x.id === id)
        ? "Bases"
        : seed.acordes.some((x) => x.id === id)
          ? "Acordes"
          : "Materias",
  );
  const [fixed, F] = useState(current || id === "choques" ? "" : id);
  const [only, O] = useState(!id);
  const [grid, V] = useState(false),
    [kind, K] = useState(id === "choques" ? "clash" : ""),
    [q, Q] = useState(""),
    [duo, D] = useState<Duo>(),
    [help, H] = useState(false),
    [page, P] = useState(0);
  const items = useMemo(() => {
    const stock = new Set(
      all.filter((x) => x.activo !== false).map((x) => x.id),
    );
    const shares = new Map(
      (current?.lines.length ? flatten(actual(current).ls) : []).map((l) => [
        l.ref,
        l.p,
      ]),
    );
    const options: Item[] =
      tab === "Bases" || tab === "Acordes"
        ? (tab === "Bases" ? seed.bases : seed.acordes).map((x) =>
            item(x, stock),
          )
        : all
            .slice()
            .sort(sortStock)
            .map((x) => ({
              id: x.id,
              title: x.nombre,
              have: stock.has(x.id),
              photo: x.id,
              odor: x.olor,
              share: shares.get(x.id),
            }));
    return options.filter((x) =>
      tab === "Mi fórmula" ? x.share != null : !only || x.have,
    );
  }, [tab, all, only, current]);
  const anchor = items.find((x) => x.id === fixed);
  const pool = useMemo(() => {
    if (grid) return [];
    const byId = new Map(items.map((x) => [x.id, x]));
    const pairs = anchor
      ? items
          .filter((x) => x.id !== anchor.id)
          .map((x) => [anchor.id, x.id] as const)
      : pairsOf(items.map((x) => x.id));
    return pairs
      .map(([a, b]) => ({
        a: byId.get(a)!,
        b: byId.get(b)!,
        r: affinity(a, b),
      }))
      .filter(({ a, b, r }) => {
        if (kind && kind !== r.kind) return false;
        if (
          !kind &&
          !anchor &&
          !q.trim() &&
          tab !== "Mi fórmula" &&
          r.kind === "unknown"
        )
          return false;
        return (
          !q.trim() ||
          q
            .trim()
            .split(/\s+/)
            .every((word) =>
              matches(
                [
                  a.title,
                  b.title,
                  a.id,
                  b.id,
                  r.aroma,
                  r.ref,
                  r.ref && recipe(r.ref)?.olor,
                ].join(" "),
                word,
              ),
            )
        );
      })
      .sort((a, b) => order.indexOf(a.r.kind) - order.indexOf(b.r.kind));
  }, [grid, anchor, items, kind, q, tab]);
  const visible = grid
    ? items.filter((x) => matches(x.title + " " + x.id, q))
    : items;
  const perPage = 24;
  const slice = pool.slice(page * perPage, (page + 1) * perPage);
  function reset() {
    P(0);
    Q("");
    F("");
    K("");
  }
  return (
    <>
      <div className="spread matrixTitle">
        <h1>Mapa de afinidades</h1>
        <button onClick={() => H(true)}>
          <HelpCircle /> <span>Por qué chocan</span>
        </button>
      </div>
      {current && (
        <a href={"#/mezclas/" + current.id}>
          <ChevronLeft />
          Volver a {current.name}
        </a>
      )}
      <p className="mapLead">
        Toca un cruce para ver el aroma, el motivo y los gramos.
      </p>
      <div className="mapSwitch">
        <Tabs
          items={
            current
              ? ["Mi fórmula", "Materias", "Bases", "Acordes"]
              : ["Materias", "Bases", "Acordes"]
          }
          v={tab}
          set={(t) => {
            if (t !== tab) {
              T(t);
              reset();
            }
          }}
        />
        <div className="viewMode">
          <button
            aria-pressed={!grid}
            onClick={() => {
              if (grid) {
                V(false);
                P(0);
                Q("");
              }
            }}
          >
            <Table2 />
            Tabla
          </button>
          <button
            aria-pressed={grid}
            onClick={() => {
              if (!grid) {
                V(true);
                P(0);
                Q(anchor?.title || "");
              }
            }}
          >
            <Grid3X3 />
            Matriz
          </button>
        </div>
      </div>
      <div className={grid ? "mapTools isGrid" : "mapTools"}>
        {!grid && (
          <Select
            title="Cruzar con"
            v={anchor?.id || ""}
            set={(x) => {
              F(x);
              Q("");
              K("");
              P(0);
            }}
            opts={[
              ["", "Todas las parejas"],
              ...items.map((x) => [x.id, x.title]),
            ]}
          />
        )}
        <Filter
          q={q}
          set={(v) => {
            Q(v);
            P(0);
          }}
          hint={grid ? "Filtrar columnas" : "Pareja, ingrediente o aroma"}
        />
        {tab !== "Mi fórmula" && (
          <label className="tick">
            <input
              type="checkbox"
              checked={only}
              onChange={() => {
                O(!only);
                P(0);
              }}
            />
            Con lo que tengo
          </label>
        )}
      </div>
      <div className="legendKeys" aria-label="Filtrar por afinidad">
        {order.map((k) => (
          <button
            key={k}
            className="plain"
            aria-pressed={kind === k}
            onClick={() => {
              K(k === kind ? "" : k);
              P(0);
            }}
          >
            <Badge kind={k} />
          </button>
        ))}
      </div>
      {grid && visible.length > 0 && items.length >= 2 ? (
        <CrossGrid
          key={tab + q + only}
          rows={items}
          items={visible}
          kind={kind}
          open={D}
        />
      ) : !grid && pool.length ? (
        <div className="pairList">
          <div className="pairSummary">
            <b>
              {pool.length} {pool.length === 1 ? "cruce" : "cruces"}
            </b>
            <small>Proporción de materia pura · A / B</small>
          </div>
          <div className="pairHead">
            <span>Pareja · A + B</span>
            <span>Afinidad</span>
            <span>Aroma o referencia</span>
            <span>A / B</span>
          </div>
          {slice.map(({ a, b, r }) => (
            <button
              className="pairRow"
              key={a.id + "+" + b.id}
              onClick={() => D([a, b])}
            >
              <span className="pairNames">
                <span className="twins">
                  <Picture id={a.photo} />
                  <Picture id={b.photo} />
                </span>
                <span>
                  {a.title} <em>+</em> {b.title}
                  {(!a.have || !b.have) && <small>Falta en inventario</small>}
                </span>
              </span>
              <Badge kind={r.kind} />
              <span className="pairAroma">
                {r.kind === "context" ? (
                  <>
                    En {r.aroma}
                    <small>{r.ref && recipe(r.ref)?.olor}</small>
                  </>
                ) : (
                  r.aroma
                )}
                {r.source === "study" && (
                  <small>Hipótesis{r.ref ? " · " + r.ref : ""}</small>
                )}
                {r.source === "analogy" && (
                  <small>Hipótesis por analogía</small>
                )}
                {r.source === "general" && <small>Regla general</small>}
              </span>
              <span className="pairRatio">
                {r.pct == null ? (
                  "—"
                ) : (
                  <>
                    {display(r.pct)} / {display(100 - r.pct)}
                    <i style={{ backgroundSize: r.pct + "% 100%,100% 100%" }} />
                  </>
                )}
              </span>
              <ChevronRight />
            </button>
          ))}
          {pool.length > perPage && (
            <div className="spread turn">
              <button
                aria-label="Página anterior"
                disabled={!page}
                onClick={() => {
                  P(page - 1);
                  window.scrollTo(0, 0);
                }}
              >
                <ChevronLeft />
              </button>
              <small>
                Página {page + 1} de {Math.ceil(pool.length / perPage)}
              </small>
              <button
                aria-label="Página siguiente"
                disabled={(page + 1) * perPage >= pool.length}
                onClick={() => {
                  P(page + 1);
                  window.scrollTo(0, 0);
                }}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="panel stack">
          <p>
            No hay parejas con estos filtros. Prueba con otra materia o explora
            todo el catálogo.
          </p>
          <button
            onClick={() => {
              reset();
              O(false);
              T(tab === "Mi fórmula" ? "Materias" : tab);
            }}
          >
            Ver todo
          </button>
        </div>
      )}
      <small>
        «En fórmula» indica que aparecen juntas en una receta. El olor es el de
        esa receta completa. Para explorar cruces sin datos, elige «Sin
        referencia».
      </small>
      <button onClick={() => go("serie")}>
        <Blend />
        Probar un dúo en cinco proporciones
      </button>
      {help && (
        <Sheet title="Por qué chocan algunos aromas" close={() => H(false)}>
          <Guide />
        </Sheet>
      )}
      {duo && <Detail duo={duo} close={() => D(undefined)} />}
    </>
  );
}
