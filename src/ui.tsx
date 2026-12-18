import { useState, useEffect, useRef, type ReactNode } from "react";
import { ChevronRight, Search, X, Minus, Plus } from "lucide-react";
import Dexie from "dexie";
import {
  reconcile,
  initial,
  materials,
  restore,
  type Data,
  photo,
} from "./datos";
import {
  resize,
  finalMass,
  recipe,
  mix,
  asBase,
  type Line,
  type Mix,
  uid,
} from "./calculos";
const db = new Dexie("sillage-lab-v3");
db.version(1).stores({ books: "id" });
export const book = db.table<{ id: string; data: Data; revision: number }>(
  "books",
);
export let s = initial(),
  rev = 0,
  saving = 0,
  problem = "";
export const refresh = () => window.dispatchEvent(new Event("sillage"));
export function load(data: Data, revision: number) {
  s = reconcile(data);
  rev = revision;
  refresh();
}
export async function boot() {
  const b = await book.get("local");
  const pending = sessionStorage.getItem("sillage-pending");
  if (pending) {
    const draft = JSON.parse(pending);
    if (draft.revision > (b?.revision ?? 0)) {
      rev = b?.revision ?? 0;
      save(reconcile(draft.data));
      return;
    }
    sessionStorage.removeItem("sillage-pending");
  }
  if (b) load(b.data, b.revision);
  else {
    const legacy = localStorage.getItem("sillage.gs.1");
    if (legacy) {
      try {
        const data = JSON.parse(legacy);
        s = restore(
          JSON.stringify({ ...data, format: data.format || "sillage1" }),
          s,
        );
      } catch {
        toast("Importa el respaldo anterior desde Ajustes.");
      }
    }
    save({});
  }
}
// An immediate reload can abort the last IndexedDB transaction.
window.addEventListener("pagehide", () => {
  if (saving && !problem)
    sessionStorage.setItem(
      "sillage-pending",
      JSON.stringify({ revision: rev, data: s }),
    );
});
export function save(change: Partial<Data>) {
  s = { ...s, ...change };
  const data = s,
    revision = ++rev;
  saving++;
  refresh();
  db.transaction("rw", book, async () => {
    if (problem || ((await book.get("local"))?.revision ?? 0) !== revision - 1)
      throw Error();
    await book.put({ id: "local", data, revision });
  })
    .catch(() => {
      problem =
        "Sin guardar. Exporta tu respaldo en Ajustes y recarga la app. Revisa el espacio libre y las otras pestañas.";
    })
    .finally(() => {
      saving--;
      refresh();
    });
}
export const go = (route: string) => {
  location.hash = "/" + route;
};
export const edit = (id: string) => go("mezclas/" + id);
export const put = (m: Mix, open = false) => {
  save({
    mixes: [
      { ...m, date: Date.now() },
      ...s.mixes.filter((v) => v.id !== m.id),
    ],
  });
  if (open) edit(m.id);
};
let lastEdits: Data["edits"] | undefined, cache: ReturnType<typeof materials>;
export function mats() {
  if (s.edits !== lastEdits) {
    cache = materials(s);
    lastEdits = s.edits;
  }
  return cache;
}
export const sortStock = (
  a: { activo?: boolean; nombre: string },
  b: { activo?: boolean; nombre: string },
) =>
  Number(a.activo === false) - Number(b.activo === false) ||
  a.nombre.localeCompare(b.nombre, "es");
export const fromStock = (ref: string, d = 10): Line => {
  const b = s.bottles.find((x) => x.ref === ref);
  return b ? { ref, p: 1, frasco: b.id, d: b.d, sol: b.sol } : { ref, p: 1, d };
};
export const find = (id: string) => s.mixes.find((m) => m.id === id);
export const name = (id: string) =>
  recipe(id)?.nombre ??
  mats().find((m) => m.id === id)?.nombre ??
  find(id)?.name ??
  "Sin nombre";
export const label = (l: Line) => l.alias || name(l.ref);
export const line = (ref: string): Line => {
  const m = find(ref);
  return m ? asBase(m) : fromStock(ref);
};
export const create = (list: Line[] = [], kind = "Acorde") => {
  const m = resize(
    { ...mix("Mezcla " + (s.mixes.length + 1), list, kind), stock: 10 },
    5,
  );
  put(m);
  go("mezclas/" + m.id);
};
const formats = new Map<number, Intl.NumberFormat>();
export function fmt(x: number, d = 3) {
  if (!formats.has(d))
    formats.set(
      d,
      new Intl.NumberFormat("es-CL", {
        maximumFractionDigits: d,
        useGrouping: false,
      }),
    );
  return formats.get(d)!.format(x);
}
export const date = (x: number) =>
  new Date(x).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const matches = (text: string, q: string) => {
  const norm = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return norm(text).includes(norm(q.trim()));
};
export const kinds = ["Acorde", "Base", "Perfume", "Serie"];
export const states = ["Borrador", "Pesada", "Macerando", "Lista"];
export let notice: { text: string; undo?: () => void } | undefined;
let timer = 0;
export function dismiss() {
  clearTimeout(timer);
  notice = undefined;
  refresh();
}
export function toast(text: string, undo?: () => void) {
  clearTimeout(timer);
  notice = { text, undo };
  refresh();
  timer = window.setTimeout(() => {
    notice = undefined;
    refresh();
  }, 3200);
}
export function Num({
  v,
  set,
  title,
  step,
  max = 1e6,
  zero = false,
}: {
  v: number;
  set: (v: number) => void;
  title: string;
  step?: number;
  max?: number;
  zero?: boolean;
}) {
  const [draft, D] = useState<string | null>(null);
  const n = Number(draft?.replace(",", ".")),
    bad =
      draft !== null &&
      (!draft || !Number.isFinite(n) || n > max || (zero ? n < 0 : n <= 0));
  return (
    <div className="field">
      {title}
      <div className="step">
        {step && (
          <button
            aria-label={"Restar " + title}
            onClick={() => v > step && set(+(v - step).toFixed(8))}
          >
            <Minus />
          </button>
        )}
        <input
          aria-label={title}
          inputMode="decimal"
          aria-invalid={bad}
          value={draft ?? fmt(v, 6)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const x = e.target.value;
            if (!/^\d*[.,]?\d*$/.test(x)) return;
            D(x);
            const val = Number(x.replace(",", "."));
            if (
              x &&
              Number.isFinite(val) &&
              val <= max &&
              (zero ? val >= 0 : val > 0)
            )
              set(val);
          }}
          onBlur={() => {
            D(null);
            if (bad) toast("Se conservó el último valor válido.");
          }}
        />
        {step && (
          <button
            aria-label={"Sumar " + title}
            onClick={() => v + step <= max && set(+(v + step).toFixed(8))}
          >
            <Plus />
          </button>
        )}
      </div>
      {bad && (
        <small>
          Usa un valor {zero ? "desde 0" : "mayor que 0"} y hasta {fmt(max)}.
        </small>
      )}
    </div>
  );
}
export function Select({
  title,
  v,
  opts,
  set,
}: {
  title: string;
  v: string;
  opts: (string | string[])[];
  set: (x: string) => void;
}) {
  return (
    <label>
      {title}
      <select
        aria-label={title}
        value={v}
        onChange={(e) => set(e.target.value)}
      >
        {opts.map((x) =>
          Array.isArray(x) ? (
            <option key={x[0]} value={x[0]}>
              {x[1]}
            </option>
          ) : (
            <option key={x}>{x}</option>
          ),
        )}
      </select>
    </label>
  );
}
export function Filter({
  q,
  set,
  hint = "Buscar por nombre o aroma",
}: {
  q: string;
  set: (x: string) => void;
  hint?: string;
}) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label={hint}
        type="search"
        placeholder={hint}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
export function Tabs({
  items,
  v,
  set,
}: {
  items: string[];
  v: string;
  set: (x: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map((x) => (
        <button key={x} aria-pressed={v === x} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Row({
  title,
  desc,
  action,
  icon,
  tail,
}: {
  title: string;
  desc?: string;
  action: () => void;
  icon?: ReactNode;
  tail?: ReactNode;
}) {
  return (
    <button className="row" onClick={action}>
      {icon}
      <span className="grow">
        {title}
        {desc && <small>{desc}</small>}
      </span>
      {tail}
      <ChevronRight />
    </button>
  );
}
export function Picture({ id }: { id: string }) {
  const img = photo(
    id,
    mats().find((m) => m.id === id),
  );
  return img ? (
    <img src={img} alt="" className="thumb" />
  ) : (
    <img src="./icon.svg" className="thumb" alt="" />
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = el.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={el}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <div className="stack">
        <div className="spread">
          <h2>{title}</h2>
          <button className="plain" aria-label="Cerrar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Bottles({ l, set }: { l: Line; set: (x: Line) => void }) {
  if (l.sub) return <small>Mezcla al {fmt(l.d ?? 100)} %</small>;
  const bs = s.bottles.filter((b) => b.ref === l.ref);
  const id =
    bs.find((b) => b.id === l.frasco)?.id || ((l.d ?? 100) < 100 ? "old" : "");
  if (!bs.length)
    return (
      <Num
        title="Dilución (%)"
        v={l.d ?? 100}
        max={100}
        set={(d) => set({ ...l, d })}
      />
    );
  return (
    <Select
      title="Frasco"
      v={id}
      opts={[
        ["", "Puro · 100 %"],
        ...(id === "old" ? [["old", fmt(l.d!) + " % anterior"]] : []),
        ...bs.map((b) => [
          b.id,
          fmt(b.d) +
            " % · " +
            b.sol +
            " · " +
            (b.note ? b.note + " · " : "") +
            b.date,
        ]),
      ]}
      set={(x) => {
        const b = bs.find((b) => b.id === x);
        set({ ...l, d: b?.d, sol: b?.sol, frasco: b?.id });
      }}
    />
  );
}
export const version = (m: Mix, lines = m.lines) => {
  const next =
    Math.max(
      m.mod,
      ...s.mixes
        .filter((v) => v.parent === m.id || v.name === m.name)
        .map((v) => v.mod),
    ) + 1;
  put(
    resize(
      {
        ...mix(
          m.name,
          lines.map((l) => ({ ...l, real: undefined })),
          m.kind,
          m.g,
          m.c,
        ),
        bySolution: m.bySolution,
        stock: m.stock,
        mod: next,
        parent: m.id,
        origin: m.origin,
        note: m.note,
      },
      finalMass(m),
    ),
    true,
  );
};
export { uid };
