import { Pyramid } from "./guia";
import { useState } from "react";
import { seed, uid, mix, pending, flatten, actual, type Mix } from "./calculos";
import {
  s,
  edit,
  put,
  save,
  name,
  go,
  fmt,
  find,
  toast,
  date,
  Select,
  Tabs,
  Row,
} from "./ui";
export const due = (m: Mix, now: number) =>
  pending(
    m,
    s.reviews.filter((x) => x.mix === m.id).map((x) => x.time),
    now,
  );
export function Reviews({ ids }: { ids: string[] }) {
  const list = s.reviews.filter((r) => ids.includes(r.mix));
  return list.length ? (
    <div>
      <h2>Evaluaciones</h2>
      {list.map((r) => (
        <div className="ingredient" key={r.id}>
          <b>
            {r.time} · {r.support} · {date(r.date)}
          </b>
          <small>
            Intensidad {r.power}/5 · Agrado {r.like}/5
          </small>
          <p>{r.tags.join(", ")}</p>
          {r.note}
        </div>
      ))}
    </div>
  ) : null;
}
export function Evaluate({ m, time }: { m: Mix; time?: string }) {
  const done = s.reviews.filter((x) => x.mix === m.id).map((x) => x.time);
  const [t, T] = useState(
      time ||
        due(m, Date.now())[0] ||
        seed.tiempos_evaluacion.find((x) => !done.includes(x)) ||
        "0 min",
    ),
    [support, S] = useState("Tira"),
    [power, P] = useState(0),
    [like, L] = useState(0),
    [tags, A] = useState<string[]>([]),
    [note, N] = useState("");
  return (
    <>
      <h1>Evaluar</h1>
      <p>
        {m.name} · Mod {m.mod}
      </p>
      <Tabs items={["Tira", "Piel"]} v={support} set={S} />
      {support === "Piel" && (
        <p className="warn">
          Revisa las fichas de seguridad y la dilución antes de probar en piel.
          Si tienes dudas, usa una tira.
        </p>
      )}
      <Select
        title="Tiempo desde el pesaje"
        v={t}
        opts={seed.tiempos_evaluacion}
        set={T}
      />
      {["Intensidad", "Agrado"].map((x, i) => (
        <div key={x}>
          <h2>{x}</h2>
          <Tabs
            items={["1", "2", "3", "4", "5"]}
            v={String(i ? like : power)}
            set={(v) => (i ? L : P)(+v)}
          />
        </div>
      ))}
      <h2>¿Qué notas?</h2>
      <div className="chips">
        {seed.descriptores.map((d) => (
          <button
            key={d}
            aria-pressed={tags.includes(d)}
            onClick={() =>
              A(tags.includes(d) ? tags.filter((x) => x !== d) : [...tags, d])
            }
          >
            {d}
          </button>
        ))}
      </div>
      <label>
        Observaciones
        <textarea value={note} onChange={(e) => N(e.target.value)} />
      </label>
      <button
        className="primary"
        disabled={!like || !power}
        onClick={() => {
          save({
            reviews: [
              {
                id: uid(),
                mix: m.id,
                time: t,
                support,
                like,
                power,
                tags,
                note,
                date: Date.now(),
              },
              ...s.reviews,
            ],
          });
          edit(m.id);
          toast("Evaluación guardada");
        }}
      >
        Guardar evaluación
      </button>
    </>
  );
}
export function Compare({ initial }: { initial: string }) {
  const [ids, I] = useState(
    initial
      ? initial
          .split(",")
          .filter((x) => find(x))
          .slice(0, 5)
      : [],
  );
  const list = ids.map((id) => find(id)!),
    refs = [...new Set(list.flatMap((m) => m.lines.map((l) => l.ref)))];
  const series =
    list[0]?.series && list.every((m) => m.series === list[0].series);
  return (
    <>
      <h1>Comparar</h1>
      <details open={list.length < 2}>
        <summary>Elige de 2 a 5 mezclas · {ids.length}</summary>
        {s.mixes.map((m) => (
          <label className="tick" key={m.id}>
            <input
              type="checkbox"
              checked={ids.includes(m.id)}
              disabled={ids.length >= 5 && !ids.includes(m.id)}
              onChange={(e) =>
                I(
                  e.target.checked
                    ? [...ids, m.id]
                    : ids.filter((id) => id !== m.id),
                )
              }
            />
            {m.name} · Mod {m.mod}
          </label>
        ))}
      </details>
      {list.length >= 2 && (
        <>
          <p>
            Partes puras por fórmula y porcentaje puro por material. Desliza
            para ver todas las columnas.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Fórmula</th>
                  {list.map((m) => (
                    <th key={m.id}>
                      <button onClick={() => edit(m.id)}>
                        {m.name} · Mod {m.mod}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Pirámide</th>
                  {list.map((m) => (
                    <td key={m.id}>
                      <Pyramid mini ls={actual(m).ls} />
                    </td>
                  ))}
                </tr>
                {refs.map((ref) => (
                  <tr key={ref}>
                    <th>
                      {list.flatMap((m) => m.lines).find((l) => l.ref === ref)
                        ?.alias || name(ref)}
                    </th>
                    {list.map((m) => (
                      <td key={m.id}>
                        {fmt(
                          m.lines
                            .filter((l) => l.ref === ref)
                            .reduce((n, l) => n + l.p, 0),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {[
                  ...new Set(
                    list.flatMap((m) =>
                      m.lines.length
                        ? flatten(actual(m).ls).map((l) => l.ref)
                        : [],
                    ),
                  ),
                ].map((ref) => (
                  <tr key={"mat" + ref}>
                    <th>{name(ref)} %</th>
                    {list.map((m) => (
                      <td key={m.id}>
                        {fmt(
                          (m.lines.length &&
                            flatten(actual(m).ls).find((l) => l.ref === ref)
                              ?.p) ||
                            0,
                        )}{" "}
                        %
                      </td>
                    ))}
                  </tr>
                ))}
                {seed.tiempos_evaluacion.map((t) => (
                  <tr key={t}>
                    <th>{t}</th>
                    {list.map((m) => (
                      <td key={m.id}>
                        {s.reviews
                          .filter((r) => r.mix === m.id && r.time === t)
                          .map((r) => (
                            <p key={r.id}>
                              {r.support} · Agrado {r.like}/5 · Intensidad{" "}
                              {r.power}/5 · {r.tags.join(", ")} {r.note}
                            </p>
                          ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {series && (
            <>
              <h2>Marcar punto de acorde</h2>
              <p>
                Elige el frasco en que ya no distingues los dos ingredientes.
              </p>
              <div>
                {list.map((m) => (
                  <Row
                    key={m.id}
                    title={m.name}
                    desc="Guardar como acorde"
                    action={() =>
                      put(
                        {
                          ...mix(
                            m.name,
                            m.lines.map((l) => ({ ...l, real: undefined })),
                            "Acorde",
                            m.g,
                          ),
                          parent: m.id,
                        },
                        true,
                      )
                    }
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
      {s.mixes.length < 2 && (
        <button onClick={() => go("biblioteca")}>Explorar fórmulas</button>
      )}
    </>
  );
}
