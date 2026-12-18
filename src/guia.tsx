import { useState } from "react";
import { Download } from "lucide-react";
import { pyramid, tiers, type Line } from "./calculos";
import { mats, name, fmt, refresh, Sheet } from "./ui";

export function Pyramid({ ls, mini = false }: { ls: Line[]; mini?: boolean }) {
  if (!ls.length) return null;
  const { out, who } = pyramid(
    ls,
    (ref) => mats().find((m) => m.id === ref)?.nivel,
  );
  const keys: (keyof typeof out)[] = [...tiers];
  if (out.sin > 0) keys.push("sin");
  const names = {
    salida: "Salida",
    corazón: "Corazón",
    fondo: "Fondo",
    sin: "Sin nivel",
  };
  const values = keys.map((t) => out[t]);
  // Boundaries use sqrt so the *area* of each band matches its fraction.
  const boundary = (n: number) =>
    Math.sqrt(values.slice(0, n).reduce((a, b) => a + b, 0) / 100);
  const desc = keys
    .map((t) => names[t] + " " + fmt(out[t], 1) + " %")
    .join(", ");
  return (
    <span
      className={mini ? "profile mini" : "profile"}
      aria-label={desc}
      role="img"
    >
      <svg viewBox="0 0 104 94" aria-hidden="true">
        {keys.map((t, i) => {
          const a = boundary(i),
            b = boundary(i + 1);
          return b > a ? (
            <path
              key={t}
              fill={"var(--tier" + i + ")"}
              d={[
                "M",
                52 - 50 * a,
                2 + a * 90,
                "H",
                52 + 50 * a,
                "L",
                52 + 50 * b,
                2 + b * 90,
                "H",
                52 - 50 * b,
                "Z",
              ].join(" ")}
            />
          ) : null;
        })}
      </svg>
      <span className="legend">
        {keys.map((t, i) => (
          <span key={t} title={who[t].map(name).join(", ")}>
            <i style={{ background: "var(--tier" + i + ")" }} />
            {names[t]}
            <b>
              {out[t] > 0 && out[t] < 0.5 ? "<1" : fmt(out[t], mini ? 0 : 1)}%
            </b>
          </span>
        ))}
      </span>
    </span>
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
            primera vez; después funciona sin conexión. Tus datos se guardan
            solo en ese teléfono: usa Exportar respaldo en Ajustes para pasarlos
            de un aparato a otro.
          </small>
        </Sheet>
      )}
    </>
  );
}
