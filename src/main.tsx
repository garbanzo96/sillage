import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookOpen,
  House,
  FlaskConical,
  Settings2,
  LibraryBig,
  Plus,
  ArrowRight,
  Scale,
  Blend,
  ChevronRight,
} from "lucide-react";
import { seed, recipe, type Mix } from "./calculos";
import {
  s,
  load,
  rev,
  book,
  refresh,
  boot,
  save,
  problem,
  notice,
  saving,
  go,
  edit,
  create,
  find,
  fmt,
  label,
  name,
  matches,
  Row,
  Filter,
  Select,
  Sheet,
  kinds,
  states,
  Picture,
} from "./ui";
import { Settings, backup } from "./ajustes";
import { Editor, Weigh } from "./editor";
import { Library, Detail, Series, Picker } from "./biblioteca";
import { Inventory, MaterialPage } from "./inventario";
import { Compare, Evaluate, due } from "./evaluar";
import { Install } from "./guia";
import "./style.css";
const tabs = ["Inicio", "Mezclas", "Biblioteca", "Inventario"];
const paths = ["", "mezclas", "biblioteca", "inventario"];
const exercises = seed.programa_carles.flatMap((m, i) =>
  m.ejercicios.map((text, j) => ({ m, i, j, text, id: m.id + "-" + j })),
);
function MixRow({ m }: { m: Mix }) {
  const r = s.reviews.find((x) => x.mix === m.id);
  return (
    <Row
      title={m.name || "Sin nombre"}
      desc={
        m.kind +
        " · Mod " +
        m.mod +
        " · " +
        m.state +
        (r ? " · " + r.like + "/5" : "")
      }
      tail={<small>{fmt(m.g)} g</small>}
      action={() => edit(m.id)}
    />
  );
}
function NewMix({ close }: { close: () => void }) {
  const [pick, P] = useState(false);
  return pick ? (
    <Picker
      close={close}
      pick={(x) => {
        close();
        create([x], "Perfume");
      }}
    />
  ) : (
    <Sheet title="Nueva mezcla" close={close}>
      <Row
        icon={<Plus />}
        title="Empezar de cero"
        desc="Agrega materiales, acordes o bases."
        action={() => {
          close();
          create();
        }}
      />
      <Row
        icon={<BookOpen />}
        title="Usar una fórmula"
        desc="Elige una copia de la biblioteca."
        action={() => go("biblioteca")}
      />
      <Row
        icon={<Blend />}
        title="Combinar mezclas"
        desc="Elige la primera y agrega otra en el editor."
        action={() => P(true)}
      />
      <Row
        icon={<Scale />}
        title="Serie de Carles"
        desc="Compara cinco proporciones de un par."
        action={() => go("serie")}
      />
    </Sheet>
  );
}
function Mixes() {
  const [q, Q] = useState(""),
    [type, T] = useState(""),
    [state, S] = useState(""),
    [add, A] = useState(false);
  const list = s.mixes.filter(
    (m) =>
      matches([m.name, m.note, ...m.lines.map(label)].join(" "), q) &&
      (!type || m.kind === type) &&
      (!state || m.state === state),
  );
  return (
    <>
      <div className="spread">
        <h1>Mezclas</h1>
        {s.mixes.length > 1 && (
          <button onClick={() => go("comparar")}>Comparar</button>
        )}
      </div>
      {s.mixes.length ? (
        <>
          <Filter q={q} set={Q} hint="Buscar por nombre, notas o ingrediente" />
          <div className="two">
            <Select
              title="Tipo"
              opts={[["", "Todos"], ...kinds, "Material"]}
              v={type}
              set={T}
            />
            <Select
              title="Estado"
              opts={[["", "Todos"], ...states]}
              v={state}
              set={S}
            />
          </div>
          <div>
            {list.map((m) => (
              <MixRow key={m.id} m={m} />
            ))}
            {!list.length && <p>Sin resultados con esos filtros.</p>}
          </div>
        </>
      ) : (
        <p>Aquí se guardan las fórmulas que crees o copies de la biblioteca.</p>
      )}
      <button
        className={"primary " + (s.mixes.length ? "fab" : "")}
        onClick={() => A(true)}
      >
        <Plus />
        Nueva mezcla
      </button>
      {add && <NewMix close={() => A(false)} />}
    </>
  );
}
function Program({ id }: { id?: string }) {
  const next = exercises.find((x) => !s.done.includes(x.id)),
    step = exercises.find((x) => x.id === id) ?? next ?? exercises[0],
    { m, i, j } = step;
  const route = [
    "inventario",
    "inventario",
    "inventario",
    "inventario",
    j === 0 ? "serie" : j === 3 ? "mezclas" : "comparar",
    j ? "mezclas" : "biblioteca",
    j ? "mezclas" : "biblioteca/Bases",
    j ? "mezclas" : "biblioteca/Combinaciones",
  ][i];
  return (
    <>
      <h1>Método de Carles</h1>
      <p>
        {s.done.length} de {exercises.length} ejercicios
      </p>
      <progress value={s.done.length} max={exercises.length} />
      <h2>{m.titulo}</h2>
      <p>{m.objetivo}</p>
      <p>{step.text}</p>
      <button className="primary" onClick={() => go(route)}>
        Ir a {route.split("/")[0]} <ArrowRight />
      </button>
      <button
        onClick={() => {
          save({
            done: s.done.includes(step.id)
              ? s.done.filter((x) => x !== step.id)
              : [...s.done, step.id],
          });
          go("programa");
        }}
      >
        {s.done.includes(step.id) ? "Marcar pendiente" : "Marcar como hecho"}
      </button>
      {m.pares && (
        <div>
          {m.pares.map(([a, b]) => (
            <Row
              key={a + b}
              title={name(a) + " + " + name(b)}
              action={() => go("serie/" + a + "/" + b)}
            />
          ))}
        </div>
      )}
      {m.sugeridos && (
        <div>
          {m.sugeridos.map((x) => (
            <Row key={x} title={name(x)} action={() => go("ficha/" + x)} />
          ))}
        </div>
      )}
      {seed.programa_carles.map((mod) => (
        <details key={mod.id}>
          <summary>
            {mod.id} · {mod.titulo}
          </summary>
          {exercises
            .filter((x) => x.m === mod)
            .map((x) => (
              <Row
                key={x.id}
                title={(s.done.includes(x.id) ? "✓ " : "") + x.text}
                action={() => go("programa/" + x.id)}
              />
            ))}
        </details>
      ))}
    </>
  );
}
function Home({ now }: { now: number }) {
  const [add, A] = useState(false);
  const next = exercises.find((x) => !s.done.includes(x.id)),
    pending = s.mixes.filter((m) => due(m, now).length);
  return (
    <>
      {now - s.backup > 14 * 86400000 && (
        <button className="warn" onClick={backup}>
          Han pasado 14 días. Exportar respaldo
        </button>
      )}
      <section className="hero">
        <h1>Mi laboratorio</h1>
        <button onClick={() => A(true)}>
          <Plus />
          Nueva mezcla
        </button>
      </section>
      <Install />
      {!s.mixes.length && (
        <section>
          <h2>Cómo empezar</h2>
          <ol className="howto">
            <li>
              En <a href="#/inventario">Inventario</a>, desmarca lo que no
              tienes y registra tus diluciones.
            </li>
            <li>
              Crea una mezcla, ajusta las partes y elige cuántos gramos harás.
            </li>
            <li>Pesa siguiendo la pantalla, huele y anota.</li>
          </ol>
        </section>
      )}
      {add && <NewMix close={() => A(false)} />}
      {!!pending.length && (
        <section>
          <h2>Para oler ahora</h2>
          {pending.map((m) => (
            <Row
              key={m.id}
              title={m.name}
              desc={due(m, now).join(" · ")}
              action={() => go("evaluar/" + m.id + "/" + due(m, now).at(-1))}
            />
          ))}
        </section>
      )}
      {!!s.mixes.length && (
        <section>
          <div className="spread">
            <h2>Últimas mezclas</h2>
            <a href="#/mezclas">Ver todas</a>
          </div>
          {s.mixes.slice(0, 5).map((m) => (
            <MixRow key={m.id} m={m} />
          ))}
        </section>
      )}
      <section>
        <div className="spread">
          <h2>{s.mixes.length ? "De la biblioteca" : "Elige una fórmula"}</h2>
          <a href="#/biblioteca">Ver las 48</a>
        </div>
        {["A01", "B01", "P01"].map((id, i) => {
          const r = recipe(id)!;
          return (
            <Row
              key={id}
              title={r.nombre}
              icon={
                <Picture
                  id={["bergamota_fcf", "rosa_absoluto", "vetiver"][i]}
                />
              }
              desc={
                kinds[i] +
                " · " +
                r.componentes.length +
                (i === 2 ? " bases" : " materiales")
              }
              action={() => go("ficha/" + id)}
            />
          );
        })}
      </section>
      <section className="lesson">
        <div className="spread">
          <h2>Siguiente paso</h2>
          <small>
            {s.done.length} / {exercises.length}
          </small>
        </div>
        <progress max={exercises.length} value={s.done.length} />
        <button className="row" onClick={() => go("programa")}>
          <span className="grow">
            {next
              ? "Carles · " + next.m.titulo + " · " + (next.j + 1)
              : "Programa completado"}
            <small>{next?.text}</small>
          </span>
          <ChevronRight />
        </button>
      </section>
    </>
  );
}
function App() {
  const { pathname } = useLocation(),
    [path = "", id = "", b] = decodeURI(pathname).split("/").slice(1);
  const [, render] = useState(0),
    [now, N] = useState(Date.now);
  const live = useLiveQuery(() => book.get("local"));
  useEffect(() => {
    if (live && !problem && live.revision > rev && !saving)
      load(live.data, live.revision);
  }, [live, saving]);
  useEffect(() => {
    const f = () => render((x) => x + 1),
      tick = () => N(Date.now()),
      t = setInterval(tick, 15000);
    window.addEventListener("sillage", f);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(t);
      window.removeEventListener("sillage", f);
      window.removeEventListener("focus", tick);
    };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);
  useEffect(() => {
    if (
      !s.notify ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    )
      return;
    for (const m of s.mixes) {
      const time = due(m, now).at(-1),
        key = m.id + "-" + m.weighed + "-" + time;
      if (time && !localStorage.getItem(key)) {
        const title = "Para oler · " + m.name,
          options = { body: time, tag: key };
        try {
          if (navigator.serviceWorker?.controller)
            navigator.serviceWorker.ready
              .then((sw) => sw.showNotification(title, options))
              .catch(() => localStorage.removeItem(key));
          else new Notification(title, options);
          localStorage.setItem(key, "1");
        } catch {}
      }
    }
  }, [now]);
  const m = find(id),
    isScale = path === "pesar" && m?.lines.length,
    editor = path === "mezclas" && m;
  function page() {
    switch (path) {
      case "biblioteca":
        return <Library tab={id} filter={b} />;
      case "ficha":
      case "par":
        return <Detail id={id} b={b} />;
      case "serie":
        return <Series a={id} b={b} />;
      case "mezclas":
        return m ? <Editor m={m} add={b === "agregar"} /> : <Mixes />;
      case "pesar":
        return m?.lines.length ? <Weigh m={m} /> : <Mixes />;
      case "inventario":
        return id ? <MaterialPage id={id} /> : <Inventory />;
      case "ajustes":
        return <Settings />;
      case "evaluar":
        return m ? <Evaluate m={m} time={b} /> : <Mixes />;
      case "comparar":
        return <Compare initial={id} />;
      case "programa":
        return <Program id={id} />;
      default:
        return <Home now={now} />;
    }
  }
  const active = ["ficha", "par"].includes(path)
    ? 2
    : ["serie", "comparar", "evaluar"].includes(path)
      ? 1
      : paths.indexOf(path);
  return (
    <>
      {!isScale && (
        <header>
          <a className="brand" href="#/">
            <img src="./icon.svg" alt="" />
            Sillage
          </a>
          <button
            aria-label="Ajustes y calculadoras"
            className="plain"
            onClick={() => go("ajustes")}
          >
            <Settings2 />
          </button>
        </header>
      )}
      {problem && (
        <div className="error" role="alert">
          {problem}
        </div>
      )}
      <main className={"stack " + (editor ? "editor" : "")} key={pathname}>
        {page()}
      </main>
      {notice && (
        <div role="status" className="toast">
          {notice.text}
          {notice.undo && (
            <button
              onClick={() => {
                notice?.undo?.();
                if (notice) notice.undo = undefined;
                refresh();
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
      {!isScale && !editor && (
        <nav>
          {[House, FlaskConical, BookOpen, LibraryBig].map((Icon, i) => (
            <a
              href={"#/" + paths[i]}
              key={i}
              aria-current={active === i ? "page" : undefined}
            >
              <Icon />
              {tabs[i]}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
boot()
  .then(() =>
    createRoot(document.getElementById("root")!).render(
      <HashRouter>
        <App />
      </HashRouter>,
    ),
  )
  .catch(() => {
    document.getElementById("root")!.textContent =
      "No se pudo abrir el almacenamiento local. Permite guardar datos en el navegador y recarga.";
  });
