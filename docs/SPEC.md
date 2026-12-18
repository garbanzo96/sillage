# Especificación: app de laboratorio de perfumería

Esta especificación es para el agente que construye la app (Codex u otro). Léela completa antes de escribir código. Junto a ella vienen `data/perfumeria-datos.json` (datos semilla) y `docs/guia-de-acordes.md` (la misma información en formato legible).

## 0. Reglas para el agente

1. El conocimiento de perfumería sale **solo** de `data/perfumeria-datos.json`. No inventes materiales, fórmulas, dosis ni límites IFRA. Si algo falta, deja el campo vacío y muéstralo como "sin dato".
2. Toda la interfaz va en español de Chile, con coma decimal (`0,25 g`). Acepta punto o coma al escribir números.
3. Diseña primero para celular (360–430 px de ancho). En escritorio, la misma app centrada con ancho máximo de 720 px.
4. La app no tiene cuentas ni backend. Todo se guarda en el dispositivo y funciona sin conexión.
5. Prioriza la simplicidad: pocas pantallas, pocas decisiones por pantalla, nada que no esté en esta especificación.
6. Cada cálculo de la sección 3 lleva tests automáticos con los casos que se indican.
7. Si el repositorio ya tiene una versión de la app, revísala y llévala a esta especificación sin perder los datos que el usuario haya guardado (escribe una migración de la base local).

## 1. Stack y estructura

- Vite + React + TypeScript.
- Dexie (IndexedDB) para guardar datos, con `dexie-react-hooks`.
- Tailwind CSS. Sin librerías pesadas de componentes.
- React Router con `HashRouter` (para que funcione en GitHub Pages sin configuración extra).
- `vite-plugin-pwa` para instalarla en el celular y usarla sin conexión.
- Vitest para los tests.
- GitHub Actions para desplegar en GitHub Pages en cada push a `main`. Configura `base` en Vite con el nombre del repositorio.

Estructura sugerida:

```
data/perfumeria-datos.json      datos semilla (no se edita desde la app)
docs/SPEC.md                    esta especificación
docs/guia-de-acordes.md         guía legible
src/lib/calculos.ts             todas las funciones de cálculo (puras, testeadas)
src/lib/calculos.test.ts
src/db/                         esquema Dexie, migraciones, carga de la semilla
src/pantallas/                  una carpeta por pantalla
src/componentes/                componentes reutilizables
.github/workflows/deploy.yml
README.md                       cómo correr, testear y desplegar
```

## 2. Modelo de datos

La semilla se importa en el primer arranque. Los elementos de la semilla quedan marcados `semilla: true`. El usuario puede editar las fichas de materiales (sus cambios se guardan aparte y se pueden revertir), pero las fórmulas de la biblioteca no se editan: se copian a una mezcla propia.

```ts
type Nivel = 'salida' | 'salida-corazón' | 'salida-fondo' | 'corazón' | 'fondo';

interface Material {
  id: string; nombre: string; tipo: 'natural' | 'molécula'; familia: string; nivel: Nivel;
  olor: string; dosisMin: number; dosisMax: number;   // % de material puro en el concentrado
  dilucionTrabajo: number;                            // % recomendado
  forma: 'líquido' | 'sólido' | 'viscoso';
  ifraCat4: number | null; ifraFuente: string | null; // % máx. en el perfume terminado
  cuidados: string[]; semilla: boolean; notaPropia?: string;
}

interface Dilucion {                // un frasco real que el usuario preparó
  id: string; materialId: string; porcentaje: number;  // 100 = puro
  solvente: 'alcohol' | 'DPG' | 'IPM' | 'otro'; fecha: string; nota?: string;
}

interface Linea {
  id: string;
  ref: { clase: 'material' | 'mezcla'; id: string };  // una mezcla propia puede usarse como base
  partes: number;                                     // partes de material PURO
  dilucionId?: string;                                // frasco con que se pesa (si falta, puro)
  gramosReales?: number;                              // lo que marcó la balanza
}

interface Mezcla {
  id: string; nombre: string;
  tipo: 'acorde' | 'base' | 'perfume' | 'serie';
  origenId?: string;                  // id de la biblioteca (A01, B03, P02…) si vino de ahí
  version: number;                    // Mod 1, Mod 2…
  padreId?: string;                   // versión anterior
  serieId?: string;                   // agrupa los frascos de una serie de Carles
  lineas: Linea[];
  loteGramosPuros: number;            // gramos de concentrado puro a preparar
  concentracionObjetivo?: number;     // % en alcohol, si se diluye a perfume
  estado: 'borrador' | 'pesada' | 'macerando' | 'lista';
  notas?: string; creada: string; actualizada: string;
}

interface Evaluacion {
  id: string; mezclaId: string; soporte: 'tira' | 'piel';
  tiempo: '0 min' | '15 min' | '1 h' | '6 h' | '24 h' | '48 h';
  fechaHora: string; intensidad: 1|2|3|4|5; agrado: 1|2|3|4|5;
  descriptores: string[]; nota?: string;
}

interface ProgresoCarles { moduloId: string; ejercicio: number; hecho: boolean; fecha?: string; }

interface Ajustes {
  precisionBalanza: 0.01 | 0.001;     // por defecto 0.01
  solventePorDefecto: 'alcohol' | 'DPG';
  tema: 'claro' | 'oscuro' | 'sistema';
}
```

La biblioteca (acordes, bases, perfumes, compatibilidades, programa Carles, descriptores, tiempos y concentraciones) se lee directo del JSON semilla.

## 3. Cálculos (en `src/lib/calculos.ts`)

Notación: `p_i` partes del material i, `P = Σ p_i`, `M` gramos de concentrado puro del lote, `d_i` dilución del frasco usado (0–1; puro = 1), `c` concentración final (0–1).

1. **Gramos puros:** `g_i = p_i / P × M`.
2. **Gramos a pesar:** `w_i = g_i / d_i`.
3. **Solvente arrastrado:** `s_i = w_i − g_i`. Total pesado `W = Σ w_i`.
4. **Concentración máxima alcanzable:** `cMax = M / W`. Si `c > cMax`, avisa: "Con estas diluciones llegas como máximo al X%. Pesa materiales más concentrados." Bloquea el botón de diluir.
5. **Alcohol a agregar:** `A = M / c − W` (si `A < 0`, es el caso del punto 4). Aclara que el solvente arrastrado que sea DPG o IPM queda en el perfume.
6. **Aplanado de bases:** cuando una línea es una mezcla, se reemplaza recursivamente por sus materiales con `% = partes_línea / P × % dentro de la base`. Detecta ciclos y muéstralos como error.
7. **% en concentrado** de cada material (tras aplanar) y **% en el perfume final** = `% concentrado × c`.
8. **Alertas:** ámbar si el % en concentrado supera `dosisMax`; rojo si el % final supera `ifraCat4`. Si el material tiene `ifraCat4 = null` y alguno de sus `cuidados` menciona IFRA, muestra "revisar ficha".
9. **Precisión de balanza:** redondea `w_i` a la precisión elegida. Si `w_i < 10 × precisión`, avisa "muy poco para tu balanza: usa una dilución más baja o un lote más grande".
10. **Reescalar por exceso:** si en el modo pesaje el usuario se pasa en una línea, recalcula las líneas que faltan para mantener la proporción (nuevo `M = gramosReales_i × d_i × P / p_i`) y avísale cuánto subió el lote.
11. **Serie de Carles:** para materiales A y B, proporciones (por defecto `9:1, 7:3, 5:5, 3:7, 1:9`) y gramos puros por frasco, genera una mezcla por proporción con el mismo `serieId`.
12. **Preparar dilución:** para `X g` totales al `Y%`: material puro `X × Y/100`, solvente el resto.

Casos de test obligatorios:

- A 6 partes con frasco al 10%, B 3 partes puro, C 1 parte al 10%, `M = 1 g` → puros 0,6 / 0,3 / 0,1; a pesar 6,0 / 0,3 / 1,0; `W = 7,3`; `cMax ≈ 13,7%`. Para `c = 20%` debe salir el aviso del punto 4. Para `c = 10%`, alcohol a agregar = 2,7 g.
- Perfume con base X 50 partes (X = m1 60, m2 40) y m3 50 partes → m1 30%, m2 20%, m3 50%.
- 10% de un material en el concentrado con `c = 20%` → 2% final; con `ifraCat4 = 1,5` debe salir alerta roja.
- Serie A/B con 0,5 g puros por frasco y ambos al 10% → el frasco 9:1 lleva 4,5 g de A y 0,5 g de B.
- Exceso: línea de 6 partes (al 10%) de un total de 10 partes, `M = 1`, se pesan 6,6 g → nuevo `M = 1,1`.
- Comprobación con la semilla: el perfume P01 aplanado debe dar Iso E Super 24,55% en concentrado y 4,419% final (coincide con `desglose` del JSON).

## 4. Pantallas y flujos

Navegación inferior fija con cuatro pestañas: **Inicio**, **Mezclas**, **Biblioteca**, **Inventario**. Ajustes y calculadoras en un ícono arriba a la derecha.

### Inicio
- Tarjeta "Siguiente paso" del programa Carles: módulo, ejercicio y un botón que lleva directo a hacerlo.
- "Para oler ahora": evaluaciones pendientes según los tiempos (15 min, 1 h, 6 h, 24 h, 48 h) contados desde que se pesó cada mezcla. Un toque abre la evaluación.
- Últimas 5 mezclas.

### Mezclas
- Lista con buscador y filtros por tipo y estado. Cada tarjeta: nombre, `Mod N`, estado, último agrado.
- Botón flotante "+" con tres opciones: mezcla vacía, desde la biblioteca, serie de Carles.

### Editor de mezcla
- Arriba: nombre, tipo, lote en gramos puros (con botones − / +).
- Lista de líneas. Cada línea: material, partes (campo numérico con − / +), frasco con que se pesa (chips con las diluciones del inventario), gramos a pesar y % en concentrado. Agregar línea con buscador que muestra primero los materiales del inventario.
- Barra inferior fija: total de partes, gramos totales, concentración máxima alcanzable y número de alertas (al tocarla se ven).
- Acciones: **Pesar**, **Evaluar**, **Nueva versión** (copia como Mod N+1 y vincula con `padreId`), **Diluir a perfume** (elige EdC/EDT/EDP/Extrait o un % propio y muestra el alcohol a agregar).
- Guardado automático. Deshacer con un aviso breve tras borrar una línea.

### Modo pesaje
- Pantalla completa, una línea a la vez, texto grande: "Agrega 0,45 g de Hedione al 10%".
- Debajo, en grande: "La balanza debe marcar 3,20 g" (peso acumulado), para pesar todo en el mismo frasco sin volver a tarar.
- Botones grandes: **Listo**, **Pesé otra cantidad** (pide el valor y aplica el cálculo 10 si hubo exceso), **Atrás**.
- Mantiene la pantalla encendida (Wake Lock API cuando exista).
- Al terminar: marca la mezcla como `pesada`, guarda la hora y programa las evaluaciones pendientes.

### Evaluar
- Elegir soporte (tira o piel) y tiempo (se sugiere el siguiente pendiente).
- Intensidad y agrado de 1 a 5 con botones grandes.
- Descriptores como chips de la lista de la semilla; texto libre opcional.
- Guardar con un toque.

### Comparar
- Elegir de 2 a 5 mezclas (por ejemplo, los frascos de una serie o dos versiones).
- Vista lado a lado: diferencias de partes por material y evaluaciones por tiempo.
- En una serie: botón "Marcar punto de acorde", que guarda esa proporción como acorde propio.

### Serie de Carles (asistente de 3 pasos)
1. Elegir A y B (desde el inventario o desde un acorde de la biblioteca, que trae su par sugerido).
2. Proporciones (por defecto las cinco de la semilla) y gramos puros por frasco (por defecto 0,5 g).
3. Confirmar: crea las mezclas con el mismo `serieId` y abre el modo pesaje encadenado (frasco tras frasco).

### Biblioteca
- Pestañas: Acordes, Bases, Perfumes, Combinaciones.
- Filtro por grupo olfativo (campo `grupo` de los acordes y lista `grupos_olfativos` de la semilla) y buscador. La semilla trae 100 acordes.
- Ficha: olor, fórmula con nombres de materiales, uso, par de la serie (en acordes), núcleo (en bases), desglose aplanado (en perfumes).
- Acciones: **Preparar** (pide lote y crea una mezcla propia), **Hacer serie** (acordes), **Combinar con…** (bases: lista de compatibilidades ordenada por valoración; al elegir una, ofrece crear la mezcla con la proporción sugerida o una serie dentro del rango).
- Las combinaciones marcadas "evitar" se muestran con su motivo y sin botón de crear.

### Inventario
- Materiales agrupados por nivel (salida, corazón, fondo), con buscador.
- Ficha: olor, familia, dosis, dilución de trabajo, IFRA con su fuente, cuidados, notas propias, y las evaluaciones que el usuario haya hecho de ese material solo.
- Diluciones: lista de frascos del material y botón **Preparar dilución** (cálculo 12), que crea el registro del frasco.
- Botón para agregar un material nuevo (no semilla) con los mismos campos.

### Ajustes y calculadoras
- Precisión de la balanza, solvente por defecto, tema.
- Exportar todo a JSON, importar desde JSON (con vista previa y confirmación), exportar mezclas a CSV.
- Recordatorio de respaldo cada 14 días.
- Calculadoras sueltas: preparar dilución, alcohol a agregar, partes ↔ gramos ↔ %.

## 5. Criterios de UX

- Tocar para empezar a pesar una mezcla de la biblioteca: máximo 3 toques desde Inicio.
- Áreas táctiles de al menos 48 px; se tiene que poder usar con guantes de nitrilo.
- Campos numéricos con `inputmode="decimal"`.
- Contraste AA, tema claro y oscuro, tipografía del sistema.
- Ningún cálculo depende de que el usuario sume a mano.
- Mensajes de error en lenguaje simple, con la acción para corregir.
- Pantallas vacías con una sola acción clara (por ejemplo, "Prepara tu primera dilución").

## 6. Fases y criterios de aceptación

**Fase 1 (base funcional):** estructura del proyecto, carga de la semilla, Inventario con diluciones, Editor de mezcla con todos los cálculos y alertas, Modo pesaje, Evaluar, exportar e importar JSON, despliegue en GitHub Pages, tests de la sección 3 pasando.

**Fase 2 (aprendizaje guiado):** Biblioteca completa con Preparar y Hacer serie, asistente de Serie de Carles, Comparar con "Marcar punto de acorde", versiones Mod con diferencias, Inicio con "Siguiente paso" y progreso del programa.

**Fase 3 (pulido):** Combinaciones de bases con series dentro del rango, "Para oler ahora" con notificaciones locales cuando el navegador lo permita, calculadoras, exportar CSV, recordatorio de respaldo, instalación PWA revisada.

Cada fase se entrega en su propio pull request, con `npm run test` y `npm run build` pasando, y con un resumen de qué se probó.
