import { useState } from "react";
import { s, save, fmt, label, toast, Select, Num, Sheet } from "./ui";
import { materials, restore, type Data } from "./datos";
import { finalMass, weigh, shownParts } from "./calculos";
import { Dilution } from "./inventario";
import { Install } from "./guia";
function download(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
export function backup() {
  const backup = Date.now();
  download(
    "Sillage-" + new Date().toISOString().slice(0, 10) + ".json",
    JSON.stringify({ ...s, backup }, null, 2),
    "application/json",
  );
  save({ backup });
}
function csv() {
  const rows = [
    [
      "Nombre",
      "Mod",
      "Tipo",
      "Estado",
      "Peso final g",
      "Lote puro g",
      "Objetivo %",
      "Ingrediente",
      "Partes puras",
      "Partes de frasco",
      "Frasco %",
      "Peso previsto g",
      "Peso real g",
      "Notas",
    ],
    ...s.mixes.flatMap((m) => {
      const rows = weigh(m.lines, m.g, m.c, s.q).rows;
      return (rows.length ? rows : [null]).map((l) => [
        m.name,
        m.mod,
        m.kind,
        m.state,
        fmt(finalMass(m), 6),
        fmt(m.g, 6),
        m.c ? fmt(m.c) : "",
        l ? label(l) : "",
        l ? fmt(l.p, 6) : "",
        l ? fmt(shownParts(l, true), 6) : "",
        l ? fmt(l.d ?? 100) : "",
        l ? fmt(l.grams) : "",
        l?.real ? fmt(l.real) : "",
        m.note || "",
      ]);
    }),
  ];
  download(
    "Sillage.csv",
    "\ufeff" +
      rows
        .map((r) =>
          r
            .map(
              (cell) =>
                '"' +
                String(cell)
                  .replace(/^([\s]*[=+@-])/, "'$1")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(";"),
        )
        .join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
export function Settings() {
  const [preview, P] = useState<Data>(),
    [legacy, L] = useState(false),
    [g, G] = useState(1),
    [w, W] = useState(1),
    [c, C] = useState(20),
    [p, A] = useState(1),
    [t, T] = useState(10),
    [lot, B] = useState(1),
    [mode, M] = useState("Partes");
  const a = (g * 100) / c - w;
  return (
    <>
      <h1>Ajustes</h1>
      <Install />
      <div className="two">
        <Select
          title="Balanza"
          v={String(s.q)}
          opts={[
            [".01", "0,01 g"],
            [".001", "0,001 g"],
          ].map(([x, t]) => [String(+x), t])}
          set={(x) => save({ q: +x })}
        />
        <Select
          title="Solvente"
          v={s.sol}
          opts={["alcohol", "DPG"]}
          set={(sol) => save({ sol })}
        />
      </div>
      <Select
        title="Tema"
        v={s.theme}
        opts={["Sistema", "Claro", "Oscuro"]}
        set={(theme) => save({ theme })}
      />
      <h2>Calculadoras</h2>
      <details>
        <summary>Preparar dilución</summary>
        <div className="stack">
          <Dilution />
        </div>
      </details>
      <details>
        <summary>Alcohol a agregar</summary>
        <div className="stack">
          <Num v={g} set={G} title="Puro (g)" />
          <Num v={w} set={W} title="Total ya pesado (g)" />
          <Num v={c} set={C} title="Objetivo (%)" max={100} />
          <b>
            {w < g
              ? "El total debe incluir los gramos puros."
              : a < 0
                ? "Máximo alcanzable de " + fmt((g / w) * 100) + " %"
                : "Agrega " + fmt(a, 5) + " g de alcohol"}
          </b>
        </div>
      </details>
      <details>
        <summary>Partes, gramos y porcentaje</summary>
        <div className="stack">
          <Num v={lot} set={B} title="Lote puro (g)" />
          <Num v={t} set={T} title="Partes totales" />
          <Select
            title="Convertir desde"
            v={mode}
            set={(x) => {
              M(x);
              A(1);
            }}
            opts={["Partes", "Gramos", "Porcentaje"]}
          />
          <Num v={p} set={A} title={mode} />
          {[p / (mode === "Partes" ? t : mode === "Gramos" ? lot : 100)].map(
            (n) => (
              <b key={n}>
                {n > 1
                  ? "El valor supera el total."
                  : fmt(n * t) +
                    " partes · " +
                    fmt(n * lot, 5) +
                    " g · " +
                    fmt(n * 100) +
                    " %"}
              </b>
            ),
          )}
        </div>
      </details>
      <h2>Mis datos</h2>
      <p>
        Se guardan en este navegador. Exporta un respaldo antes de cambiar de
        dispositivo o borrar datos.
      </p>
      <button className="primary" onClick={backup}>
        Exportar respaldo JSON
      </button>
      <button onClick={csv}>Exportar mezclas a CSV</button>
      <label>
        Importar respaldo de Sillage
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const raw = await file.text();
              L(JSON.parse(raw).format !== "sillage3");
              P(restore(raw, s));
            } catch {
              toast(
                "No se pudo leer. Elige un respaldo JSON de Sillage válido.",
              );
            }
          }}
        />
      </label>
      <small>
        Para traer ensayos desde la versión anterior, abre Mis datos en esa app
        y exporta el JSON.
      </small>
      {preview && (
        <Sheet title="Revisar respaldo" close={() => P(undefined)}>
          <p>
            {legacy
              ? "Se sumarán los ensayos anteriores y se conservará el original."
              : "Se reemplazarán los datos de este navegador. Primero se descargará una copia de lo actual."}
          </p>
          <b>
            Resultado ·{" "}
            {materials(preview).filter((x) => x.activo !== false).length}{" "}
            materias disponibles, {preview.mixes.length} mezclas,{" "}
            {preview.bottles.length} frascos y {preview.reviews.length}{" "}
            evaluaciones
          </b>
          <button
            className="primary"
            onClick={() => {
              backup();
              save({ ...preview, backup: Date.now() });
              P(undefined);
              toast("Datos importados");
            }}
          >
            Confirmar importación
          </button>
        </Sheet>
      )}
      <h2>Avisos para oler</h2>
      <p>
        Funcionan mientras la app está abierta y el navegador permite
        notificaciones.
      </p>
      {"Notification" in window ? (
        <button
          onClick={async () => {
            if (s.notify) save({ notify: false });
            else if ((await Notification.requestPermission()) === "granted")
              save({ notify: true });
            else toast("Activa las notificaciones en tu navegador.");
          }}
        >
          {s.notify ? "Desactivar avisos" : "Activar avisos"}
        </button>
      ) : (
        <small>Este navegador no admite avisos. Revisa Inicio.</small>
      )}
    </>
  );
}
