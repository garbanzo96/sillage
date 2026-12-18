import { useState } from "react";
import { Download } from "lucide-react";
import { carles, pyramid, tiers, type Line, type Mix } from "./calculos";
import { mats, name, fmt, refresh, Sheet } from "./ui";

const steps = ["Ingredientes", "Proporción", "Pesar", "Oler"];
const hints = [
  "Agrega materiales, acordes o tus mezclas guardadas.",
  "Ajusta las partes, revisa la pirámide y elige cuánto concentrado harás.",
  "Toca Pesar. La app te dice cuánto agregar de cada frasco.",
  "Huele en tira a distintos tiempos y anota qué cambiarías.",
];
export function Steps({ m }: { m: Mix }) {
  const i = !m.lines.length
    ? 0
    : m.weighed
      ? 3
      : m.lines.some((l) => l.real != null)
        ? 2
        : 1;
  return (
    <div className="steps">
      <ol>
        {steps.map((x, j) => (
          <li key={x} aria-current={i === j ? "step" : undefined}>
            {j + 1}. {x}
          </li>
        ))}
      </ol>
      <small>{hints[i]}</small>
    </div>
  );
}

const level = (ref: string) => mats().find((m) => m.id === ref)?.nivel;
const short = (ref: string) => name(ref).replace(/ \(.*\)/, "");
export function Pyramid({ ls, kind }: { ls: Line[]; kind: string }) {
  const { out, who } = pyramid(ls, level);
  const whole = kind === "Perfume",
    empty = whole ? tiers.filter((t) => !out[t]) : [];
  return (
    <div className="panel pyramid">
      <div className="spread">
        <b>Pirámide</b>
        <small>Referencia de Carles: 25 · 20 · 55 %</small>
      </div>
      {tiers.map((t) => (
        <div key={t}>
          <span>
            {t[0].toUpperCase() + t.slice(1)} · {fmt(out[t], 0)} %
          </span>
          <div className="bar">
            <i style={{ width: out[t] + "%" }} />
            <u style={{ left: carles[t] + "%" }} />
          </div>
          <small>{who[t].map(short).join(", ") || "Nada todavía"}</small>
        </div>
      ))}
      {out.sin > 0 && (
        <small>
          Sin nivel: {who.sin.map(short).join(", ")}. Asígnalo en su ficha.
        </small>
      )}
      {empty.map((t) => {
        const ideas = mats()
          .filter((m) => m.activo !== false && m.nivel?.includes(t))
          .slice(0, 4)
          .map((m) => m.nombre.replace(/ \(.*\)/, ""));
        return (
          <p key={t} className="warn">
            Te falta {t}.{ideas.length ? " Prueba con " + ideas.join(", ") + "." : ""}
          </p>
        );
      })}
      {!whole && (
        <small>
          Es un {kind.toLowerCase()}: el equilibrio se revisa en el perfume
          que lo use.
        </small>
      )}
      {whole && out.fondo > 0 && out.fondo < 20 && (
        <p className="warn">
          Poco fondo: Carles advierte que así el perfume dura poco.
        </p>
      )}
    </div>
  );
}

type Prompt = Event & { prompt: () => Promise<void> };
let deferred: Prompt | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e as Prompt;
  refresh();
});
window.addEventListener("appinstalled", () => {
  deferred = undefined;
  refresh();
});
const installed = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const apple = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export function Install() {
  const [open, O] = useState(false);
  if (installed()) return null;
  return (
    <>
      <button
        className="primary"
        onClick={() => (deferred ? deferred.prompt() : O(true))}
      >
        <Download />
        Instalar en el celular
      </button>
      {open && (
        <Sheet title="Instalar Sillage" close={() => O(false)}>
          {apple() ? (
            <ol className="howto">
              <li>Abre esta página en Safari.</li>
              <li>Toca Compartir, el cuadrado con la flecha hacia arriba.</li>
              <li>Elige Agregar a pantalla de inicio y confirma.</li>
            </ol>
          ) : (
            <ol className="howto">
              <li>Abre esta página en Chrome.</li>
              <li>Toca el menú ⋮ de arriba a la derecha.</li>
              <li>Elige Instalar app o Agregar a pantalla principal.</li>
            </ol>
          )}
          <small>
            Queda como un ícono más. Deja la app abierta unos 20 segundos la
            primera vez; después funciona sin conexión. Tus datos se
            guardan solo en ese teléfono: usa Exportar respaldo en Ajustes para
            pasarlos de un aparato a otro.
          </small>
        </Sheet>
      )}
    </>
  );
}
