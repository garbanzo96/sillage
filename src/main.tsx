import { Matrix } from "./matriz";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookOpen,
  House,
  FlaskConical,
  Settings2,
  Sun,
  Moon,
  Shuffle,
  ArrowUpRight,
  LibraryBig,
  Plus,
  ArrowRight,
  Grid3X3,
  ChevronRight,
} from "lucide-react";
import {
  seed,
  recipe,
  recipes,
  actual,
  finalMass,
  flatten,
  parts,
  type Mix,
} from "./calculos";
import {
  s,
  mats,
  load,
  rev,
  book,
  refresh,
  boot,
  save,
  problem,
  notice,
  dismiss,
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
  kinds,
  states,
  Picture,
} from "./ui";
import { Settings, backup } from "./ajustes";
import { Editor, Weigh } from "./editor";
import { Library, Detail, Series, available } from "./biblioteca";
import { Inventory, MaterialPage } from "./inventario";
import { Compare, Evaluate, due } from "./evaluar";
import { Install, Pyramid } from "./guia";
import "./style.css";
import "./mesa.css";
import "./cristal.css";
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
        " · " +
        fmt(finalMass(m)) +
        " g" +
        (r ? " · " + r.like + "/5" : "")
      }
      icon={
        m.lines.length ? (
          <Picture id={flatten(m.lines)[0].ref} />
        ) : (
          <FlaskConical />
        )
      }
      tail={<Pyramid ls={actual(m).ls} mini />}
      action={() => edit(m.id)}
    />
  );
}
function Mixes() {
  const [q, Q] = useState(""),
    [type, T] = useState(""),
    [state, S] = useState("");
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
        onClick={() => create()}
      >
        <Plus />
        Nueva fórmula
      </button>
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
  const next = exercises.find((x) => !s.done.includes(x.id)),
    pending = s.mixes.filter((m) => due(m, now).length);
  const ready = recipes.filter((r) => !available(parts(r)).length);
  const [index, spin] = useState(0);
  const all = ready.length ? ready : recipes;
  const slides = useRef<HTMLDivElement>(null);
  const [activeSlide, setSlide] = useState(0);
  const featured = new Set<string>();
  const picks: typeof all = [];
  for (let i = 0; i < all.length && picks.length < 3; i++) {
    const start = index + picks.length * Math.floor(all.length / 3);
    const r = all[(start + i) % all.length];
    const note = flatten(parts(r))[0].ref;
    if (!featured.has(note)) {
      featured.add(note);
      picks.push(r);
    }
  }
  for (const r of all) {
    if (picks.length >= 3) break;
    if (!picks.includes(r)) picks.push(r);
  }
  return (
    <>
      {now - s.backup > 14 * 86400000 && (
        <button className="warn" onClick={backup}>
          Han pasado 14 días. Exportar respaldo
        </button>
      )}
      <section
        className="intro"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const box = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty(
            "--beam",
            ((event.clientX - box.left) / box.width) * 100 + "%",
          );
        }}
      >
        <div className="still" aria-hidden="true">
          <i />
          <i />
          <i />
          <span className="flacon">
            <img src="./flacon.svg" alt="" />
            <b />
            <b />
          </span>
        </div>
        <div className="glint" aria-hidden="true" />
        <div className="introText">
          <h1>
            Mesa de <em>mezclas</em>
          </h1>
          <button className="primary" onClick={() => create()}>
            <Plus /> Nueva fórmula
          </button>
        </div>
      </section>
      <div className="routes">
        <Row
          title="Fórmulas"
          desc={ready.length + " disponibles"}
          icon={<BookOpen />}
          action={() => go("biblioteca")}
        />
        <Row
          title="Inventario"
          desc={
            mats().filter((m) => m.activo !== false).length +
            " de " +
            mats().length +
            " materias"
          }
          icon={<LibraryBig />}
          action={() => go("inventario")}
        />
        <Row
          title="Afinidades"
          desc="Cruzar aromas"
          icon={<Grid3X3 />}
          action={() => go("matriz")}
        />
      </div>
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
      <section className="selection">
        <div className="spread">
          <h2>{ready.length ? "Con tus materias" : "Ideas para probar"}</h2>
          <button
            className="link"
            onClick={() => {
              setSlide(0);
              spin((index + 1) % all.length);
            }}
          >
            <Shuffle /> Otra selección
          </button>
        </div>
        <div
          className="gallery"
          key={index}
          ref={slides}
          onScroll={(e) => {
            const node = e.currentTarget;
            setSlide(Math.round(node.scrollLeft / (node.clientWidth + 12)));
          }}
        >
          {picks.map((r) => {
            const ls = parts(r),
              notes = flatten(ls);
            return (
              <button
                key={r.id}
                className="sample"
                onClick={() => go("ficha/" + r.id)}
              >
                <span className="art">
                  <Picture id={notes[0].ref} />
                  {notes[1] && <Picture id={notes[1].ref} />}
                  <span className="openSample">
                    <ArrowUpRight />
                  </span>
                </span>
                <span className="caption">
                  <span className="grow">
                    {r.nombre}
                    <small>{r.grupo || r.familia || r.tipo}</small>
                  </span>
                  <Pyramid mini ls={ls} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="slideNav">
          {picks.map((r, i) => (
            <button
              key={r.id}
              className="plain"
              aria-label={"Mostrar " + r.nombre}
              aria-current={i === activeSlide ? "true" : undefined}
              onClick={() => {
                const node = slides.current!;
                node.scrollTo({
                  left: (node.clientWidth + 12) * i,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
              }}
            />
          ))}
        </div>
        <a href="#/biblioteca">
          Ver las {recipes.length} fórmulas <ArrowRight />
        </a>
      </section>
      <div className="homegrid">
        <section>
          {s.mixes.length ? (
            <>
              <div className="spread">
                <h2>Últimas mezclas</h2>
                <a href="#/mezclas">Ver todas</a>
              </div>
              {s.mixes.slice(0, 3).map((m) => (
                <MixRow m={m} key={m.id} />
              ))}
            </>
          ) : (
            <div className="stack surface">
              <h2>Tu primer acorde</h2>
              <p>
                Prueba cómo cambia un cítrico al sumarle una flor. Mueve las
                barras, compara versiones y anota lo que hueles.
              </p>
              <button onClick={() => go("ficha/A01")}>
                Explorar {recipe("A01")?.nombre} <ArrowRight />
              </button>
            </div>
          )}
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
      </div>
      <Install />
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
    if (notice) dismiss();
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
      case "matriz":
        return <Matrix id={id} />;
      case "biblioteca":
        return <Library tab={id} filter={b} />;
      case "ficha":
      case "par":
        return <Detail id={id} b={b} />;
      case "serie":
        return <Series a={id} b={b} />;
      case "mezclas":
        return m ? <Editor m={m} /> : <Mixes />;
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
  const active = ["ficha", "par", "matriz"].includes(path)
    ? 2
    : ["serie", "comparar", "evaluar"].includes(path)
      ? 1
      : paths.indexOf(path);
  return (
    <>
      {!isScale && (
        <header>
          <a className="brand" href="#/">
            <span className="seal" aria-hidden="true" />
            Sillage
          </a>
          <div className="headerTools">
            <button
              className="plain"
              aria-label="Cambiar tema"
              onClick={() => {
                const dark =
                  getComputedStyle(document.documentElement).colorScheme ===
                  "dark";
                save({ theme: dark ? "Claro" : "Oscuro" });
              }}
            >
              <Moon className="night" />
              <Sun className="day" />
            </button>
            <button
              aria-label="Ajustes y calculadoras"
              className="plain"
              onClick={() => go("ajustes")}
            >
              <Settings2 />
            </button>
          </div>
        </header>
      )}
      {problem && (
        <div className="error" role="alert">
          {problem}
        </div>
      )}
      <main
        className={
          "stack " +
          (editor
            ? "editor wide"
            : !path ||
                (path === "inventario" && !id) ||
                path === "biblioteca" ||
                path === "matriz"
              ? "wide"
              : "")
        }
        data-view={path || "inicio"}
        key={pathname}
      >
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
