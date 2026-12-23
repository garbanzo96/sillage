import { useState } from "react";
import { Plus, Check } from "lucide-react";
import { dilution, seed, mix, uid, type Material } from "./calculos";
import { blank, photo } from "./datos";
import {
  s,
  sortStock,
  create,
  fromStock,
  Tabs,
  save,
  put,
  go,
  mats,
  fmt,
  matches,
  toast,
  Filter,
  Select,
  Row,
  Sheet,
  Picture,
  Num,
} from "./ui";
import { Reviews } from "./evaluar";
export function Inventory() {
  const [q, Q] = useState(""),
    [family, F] = useState("");
  const [tab, T] = useState("Todo");
  const all = mats().slice().sort(sortStock),
    list = all.filter(
      (m) =>
        (tab === "Todo" || (tab === "Tengo") === (m.activo !== false)) &&
        (!family || m.familia === family) &&
        matches([m.nombre, m.familia, m.olor, m.nivel].join(" "), q),
    );
  return (
    <>
      <div className="spread">
        <h1>Inventario</h1>
        <button
          aria-label="Agregar material"
          onClick={() => go("inventario/nuevo")}
        >
          <Plus />
        </button>
      </div>
      <p>
        Marca lo que tienes en casa. Toca la foto o el nombre para ver la ficha
        y guardar diluciones.
      </p>
      <div className="filters">
        <Filter q={q} set={Q} />
        <Select
          title="Familia olfativa"
          v={family}
          set={F}
          opts={[
            ["", "Todas las familias"],
            ...new Set(
              all
                .map((m) => m.familia)
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b, "es")),
            ),
          ]}
        />
        <Tabs items={["Todo", "Tengo", "Me falta"]} v={tab} set={T} />
      </div>
      {[true, false].map((on) => {
        const group = list.filter((m) => (m.activo !== false) === on);
        return (
          !!group.length && (
            <section key={String(on)}>
              <div className="spread">
                <h2>
                  {on ? "En mi mesa" : "Por conseguir"} · {group.length}
                </h2>
                <small>{all.length} en catálogo</small>
              </div>
              <div className="inventory">
                {group.map((m) => (
                  <div className={"stock" + (on ? "" : " absent")} key={m.id}>
                    <button
                      className="plain identity"
                      onClick={() => go("inventario/" + m.id)}
                    >
                      <Picture id={m.id} />
                      <span>
                        {m.nombre}
                        <small>
                          {[
                            m.familia,
                            m.nivel,
                            ...s.bottles
                              .filter((b) => b.ref === m.id)
                              .map((b) => fmt(b.d) + " %"),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </span>
                    </button>
                    <button
                      className="stockcheck"
                      aria-label={"Tengo " + m.nombre}
                      aria-pressed={on}
                      onClick={() => {
                        const toggle = (enabled: boolean) =>
                          save({
                            edits: [
                              ...s.edits.filter((x) => x.id !== m.id),
                              { ...m, activo: enabled },
                            ],
                          });
                        toggle(!on);
                        toast(
                          m.nombre +
                            (on ? " · Por conseguir" : " · En mi mesa"),
                          () => toggle(on),
                        );
                      }}
                    >
                      {on ? <Check /> : <Plus />}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )
        );
      })}
      {!list.length && (
        <button onClick={() => go("inventario/nuevo")}>Agregar material</button>
      )}
    </>
  );
}
export function Dilution({
  mat,
  close,
}: {
  mat?: Material;
  close?: () => void;
}) {
  const [g, G] = useState(10),
    [d, D] = useState(mat?.dilucion_trabajo || 10),
    [sol, S] = useState(s.sol),
    [note, N] = useState("");
  const [pure, rest] = dilution(g, d);
  return (
    <>
      <div className="two">
        <Num v={g} set={G} title="Total (g)" />
        <Num v={d} set={D} title="Dilución (%)" max={100} />
      </div>
      <Select
        v={sol}
        set={S}
        opts={["alcohol", "DPG", "IPM", "otro"]}
        title="Solvente"
      />
      <div className="panel">
        <div className="rule">
          <span>{mat?.nombre || "Material puro"}</span>
          <b>{fmt(pure, 5)} g</b>
        </div>
        <div className="rule">
          <span>{sol}</span>
          <b>{fmt(rest, 5)} g</b>
        </div>
      </div>
      {pure < s.q * 10 && (
        <p className="warn">
          Muy poco para tu balanza. Prepara un lote más grande.
        </p>
      )}
      {mat && (
        <>
          <label>
            Etiqueta del frasco
            <input
              placeholder="Opcional"
              value={note}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <button
            className="primary"
            onClick={() => {
              save({
                bottles: [
                  {
                    id: uid(),
                    ref: mat.id,
                    d,
                    sol,
                    note,
                    date: new Date().toLocaleDateString("es-CL"),
                  },
                  ...s.bottles,
                ],
              });
              close?.();
              toast("Frasco guardado");
            }}
          >
            Ya lo preparé · Guardar frasco
          </button>
        </>
      )}
    </>
  );
}
async function resizePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/jpeg", 0.78);
  if (data.length >= 300000) throw Error();
  return data;
}
export function MaterialPage({ id }: { id: string }) {
  const [busy, Busy] = useState(false),
    m = mats().find((x) => x.id === id),
    [draft, D] = useState<Material | undefined>(
      id === "nuevo" ? blank("") : undefined,
    ),
    [open, O] = useState(false);
  function update(x: Material) {
    save({ edits: [...s.edits.filter((v) => v.id !== x.id), x] });
  }
  if (draft) {
    const x = draft,
      change = (a: Partial<Material>) => D({ ...x, ...a });
    const numeric = {
      dosis_min: "Dosis mínima (%)",
      dosis_max: "Dosis máxima (%)",
      dilucion_trabajo: "Dilución de trabajo (%)",
      ifra_cat4: "IFRA categoría 4 (%)",
    };
    const bad =
      x.dosis_min != null && x.dosis_max != null && x.dosis_min > x.dosis_max;
    return (
      <>
        <h1>{m ? "Editar ficha" : "Nuevo material"}</h1>
        {photo(x.id, x) && (
          <img className="cover" src={photo(x.id, x)} alt="" />
        )}
        <label>
          Foto propia
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              Busy(true);
              try {
                const foto = await resizePhoto(file);
                D((prev) => prev && { ...prev, foto });
              } catch {
                toast(
                  "No se pudo abrir la foto. Prueba con un JPG o PNG más pequeño.",
                );
              } finally {
                Busy(false);
              }
            }}
          />
        </label>
        {x.foto && (
          <button onClick={() => change({ foto: undefined })}>
            Quitar foto propia
          </button>
        )}
        <datalist id="familias">
          {[
            ...new Set(
              mats()
                .map((m) => m.familia)
                .filter(Boolean),
            ),
          ].map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
        {Object.entries({
          nombre: "Nombre",
          familia: "Familia",
          olor: "Olor",
          ifra_fuente: "Fuente del límite IFRA",
        }).map(([k, t]) => (
          <label key={k}>
            {t}
            <input
              list={k === "familia" ? "familias" : undefined}
              value={String(x[k as keyof Material] ?? "")}
              onChange={(e) => change({ [k]: e.target.value })}
            />
          </label>
        ))}
        {Object.entries({
          nivel: [
            "salida",
            "salida-corazón",
            "salida-fondo",
            "corazón-fondo",
            "corazón",
            "fondo",
          ],
          tipo: ["natural", "molécula"],
          forma: ["líquido", "sólido", "viscoso"],
        }).map(([k, opts]) => (
          <Select
            key={k}
            title={k}
            v={String(x[k as keyof Material])}
            opts={[["", "Sin dato"], ...opts]}
            set={(v) => change({ [k]: v })}
          />
        ))}
        {(Object.keys(numeric) as (keyof typeof numeric)[]).map((k) => (
          <div className="spread" key={k}>
            {x[k] == null ? (
              <button onClick={() => change({ [k]: 1 })}>
                Agregar {numeric[k].toLowerCase()}
              </button>
            ) : (
              <>
                <Num
                  title={numeric[k]}
                  v={x[k]!}
                  zero={k !== "dilucion_trabajo"}
                  max={100}
                  set={(v) => change({ [k]: v })}
                />
                <button onClick={() => change({ [k]: null })}>Quitar</button>
              </>
            )}
          </div>
        ))}
        <label>
          Cuidados
          <textarea
            value={x.cuidados.join("\n")}
            onChange={(e) => change({ cuidados: e.target.value.split("\n") })}
          />
        </label>
        {bad && <p>La dosis mínima supera la máxima.</p>}
        <button
          className="primary"
          disabled={!x.nombre.trim() || bad || busy}
          onClick={() => {
            update(x);
            D(undefined);
            go("inventario/" + x.id);
          }}
        >
          Guardar ficha
        </button>
        <button onClick={() => (m ? D(undefined) : go("inventario"))}>
          Cancelar
        </button>
      </>
    );
  }
  if (!m) return <p>Material no encontrado.</p>;
  const pct = (n: number | null) => (n == null ? "sin dato" : fmt(n) + " %"),
    bs = s.bottles.filter((b) => b.ref === id);
  return (
    <>
      <a href="#/inventario">‹ Inventario</a>
      {photo(id, m) && <img className="cover" src={photo(id, m)} alt="" />}
      <h1>{m.nombre}</h1>
      <p>{[m.familia, m.nivel, m.tipo, m.forma].filter(Boolean).join(" · ")}</p>
      {(!m.familia || !photo(id, m)) && (
        <button onClick={() => D(m)}>Completar foto y familia</button>
      )}
      <p>{m.olor || "Olor sin dato"}</p>
      <button className="primary" onClick={() => create([fromStock(m.id)])}>
        Crear mezcla con esta materia
      </button>
      <button onClick={() => go("matriz/" + id)}>Ver con qué combina</button>
      <label className="tick">
        <input
          type="checkbox"
          checked={m.activo !== false}
          onChange={() => update({ ...m, activo: m.activo === false })}
        />
        Lo tengo disponible
      </label>
      <div>
        <div className="rule">
          Dosis habitual
          <b>
            {pct(m.dosis_min)} a {pct(m.dosis_max)}
          </b>
        </div>
        <div className="rule">
          Dilución de trabajo<b>{pct(m.dilucion_trabajo)}</b>
        </div>
        <div className="rule">
          IFRA categoría 4<b>{pct(m.ifra_cat4)}</b>
        </div>
        <small>{m.ifra_fuente || "Revisa la ficha del proveedor."}</small>
      </div>
      {m.cuidados.filter(Boolean).map((t, i) => (
        <p className="warn" key={i}>
          {t}
        </p>
      ))}
      <h2>Frascos</h2>
      {bs.map((b) => (
        <div className="rule" key={b.id}>
          <b>
            {fmt(b.d)} % · {b.sol}
          </b>
          <span>
            {b.note} {b.date}
          </span>
        </div>
      ))}
      <button className="primary" onClick={() => O(true)}>
        Preparar dilución
      </button>
      <button
        onClick={() =>
          put(mix(m.nombre, [{ ref: id, p: 1 }], "Material"), true)
        }
      >
        Probar este material
      </button>
      <label>
        Notas propias
        <textarea
          value={m.nota || ""}
          onChange={(e) => update({ ...m, nota: e.target.value })}
        />
      </label>
      <Reviews
        ids={s.mixes
          .filter((v) => v.lines.length === 1 && v.lines[0].ref === id)
          .map((v) => v.id)}
      />
      <button onClick={() => D(m)}>Editar ficha</button>
      {seed.materiales.some((v) => v.id === id) &&
        s.edits.some((v) => v.id === id) && (
          <button
            onClick={() => {
              const orig = seed.materiales.find((v) => v.id === id)!;
              update({
                ...orig,
                nota: m.nota,
                activo: m.activo,
                semilla: true,
              });
              toast("Ficha restaurada", () => update(m));
            }}
          >
            Restaurar ficha original
          </button>
        )}
      {open && (
        <Sheet title="Preparar dilución" close={() => O(false)}>
          <Dilution mat={m} close={() => O(false)} />
        </Sheet>
      )}
    </>
  );
}
