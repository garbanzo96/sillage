import { flatten, parts, recipes, seed, weigh, type Line } from "./calculos";
export const kinds = {
  match: "Afinidad",
  contrast: "Contraste",
  clash: "Posible choque",
  context: "En fórmula",
  unknown: "Sin referencia",
};
export type Kind = keyof typeof kinds;
export type Reading = {
  kind: Kind;
  source:
    "analogy" | "guide" | "general" | "duo" | "study" | "context" | "unknown";
  pct?: number;
  range?: number[];
  ref?: string;
  alternative?: string;
  aroma: string;
  why: string;
  tip: string;
};
const index = new Map<string, Reading>();
const key = (a: string, b: string) => JSON.stringify([a, b]);
function add(a: string, b: string, r: Reading) {
  index.set(key(a, b), r);
  index.set(key(b, a), {
    ...r,
    pct: r.pct == null ? undefined : 100 - r.pct,
    range: r.range ? [100 - r.range[1], 100 - r.range[0]] : undefined,
  });
}
export function pairsOf(ids: string[]) {
  const unique = [...new Set(ids)];
  return unique.flatMap((a, i) =>
    unique.slice(i + 1).map((b) => [a, b] as const),
  );
}
export function doses(ls: Line[], pct: number, g: number, q: number) {
  const pair = ls.map((l, i) => ({ ...l, p: i ? 100 - pct : pct }));
  const starting = weigh(pair, 1);
  return weigh(pair, g / starting.W, 100, q).rows;
}
// Prefer short recipes. Co-occurrence describes the two shares within that
// specific recipe, never an observed rating or the smell of an isolated pair.
const examples = recipes
  .flatMap((r) => {
    const ls = parts(r);
    const nested = ls.filter((l) => /^[AB]\d+$/.test(l.ref));
    return nested.length
      ? [
          { r, ls: nested, extra: ls.length - nested.length },
          { r, ls: flatten(ls), extra: 0 },
        ]
      : [{ r, ls, extra: 0 }];
  })
  .sort((a, b) => a.ls.length + a.extra - b.ls.length - b.extra);
for (const { r, ls, extra } of examples) {
  for (const [a, b] of pairsOf(ls.map((l) => l.ref))) {
    if (index.has(key(a, b))) continue;
    const p = (id: string) => ls.find((l) => l.ref === id)!.p;
    const duo = ls.length + extra === 2 && r.id === "A01";
    add(a, b, {
      source: duo ? "duo" : "context",
      ref: r.id,
      kind: duo ? "match" : "context",
      pct: (100 * p(a)) / (p(a) + p(b)),
      aroma: duo ? r.olor : r.nombre,
      why: duo
        ? "El matiz cítrico de Hedione enlaza el jazmín con la bergamota. La bergamota le da una primera impresión de té."
        : "En " +
          r.nombre +
          " aparecen junto a " +
          (ls.length + extra - 2) +
          " " +
          (ls.length + extra === 3 ? "componente más." : "componentes más.") +
          " El olor descrito corresponde a la fórmula completa.",
      tip: duo
        ? "Para destacar el té, sube un poco la bergamota. Para dejar más espacio a la flor, sube Hedione."
        : "Compara el dúo en tiras con el acorde completo. Busca qué aroma desaparece al quitar los otros ingredientes.",
    });
  }
}
// Interpretaciones olfativas para probar sobre tira. Los pesos se extraen
// de los acordes del catálogo, no de umbrales ni de límites de seguridad.
const studies: [string, string, string, Kind, string, string, string][] = [
  [
    "anterior-4",
    "anterior-2",
    "A101",
    "match",
    "Pomelo verde y amargo",
    "La lima afila la pulpa del pomelo. Las dos salidas se superponen y pueden durar poco.",
    "Baja la lima para conservar más pulpa.",
  ],
  [
    "anterior-2",
    "anterior-8",
    "A135",
    "match",
    "Lima con pimienta rosada",
    "El lado frutal de la especia suaviza la acidez de la lima.",
    "Si la especia pica demasiado en la salida, reduce la pimienta.",
  ],
  [
    "anterior-4",
    "anterior-8",
    "A135",
    "match",
    "Pomelo rosado y brillante",
    "La pimienta añade un matiz de baya sobre la cáscara amarga.",
    "Para destacar el amargor, prueba menos pimienta.",
  ],
  [
    "anterior-32",
    "hedione",
    "A131",
    "match",
    "Jazmín de lluvia",
    "La transparencia de la flor deja que Helional aporte sensación de agua fría.",
    "Si la mezcla te recuerda a jabón, baja Helional.",
  ],
  [
    "anterior-35",
    "anterior-18",
    "A106",
    "contrast",
    "Madera seca y mineral",
    "El cuero seco de Vertofix y el ámbar mineral de Ambrofix pueden intensificar la aspereza.",
    "Compara con el almizcle de A106 para recuperar suavidad.",
  ],
  [
    "anterior-41",
    "vainillina",
    "A107",
    "match",
    "Coco y vainilla",
    "La vainilla acentúa la pulpa cremosa del coco. En exceso recuerda a confitería.",
    "Reduce la vainillina para destacar el coco.",
  ],
  [
    "anterior-41",
    "sandalo",
    "A139",
    "match",
    "Madera de coco",
    "El sándalo recoge la parte láctea del coco y le añade madera.",
    "Baja el C-18 si el coco se reconoce antes que la madera.",
  ],
  [
    "anterior-40",
    "sandalo",
    "A127",
    "contrast",
    "Crema anisada",
    "El borde anisado puede destacar demasiado sobre el sándalo suave.",
    "Prueba con la mitad del anisaldehído para que vuelva a aparecer la madera.",
  ],
  [
    "anterior-42",
    "anterior-4",
    "A124",
    "contrast",
    "Grosella y pomelo",
    "La acidez de la grosella y el amargor del pomelo pueden sentirse punzantes juntos.",
    "Baja Cassis si pierdes el jugo de pomelo.",
  ],
  [
    "anterior-42",
    "pea",
    "A137",
    "match",
    "Rosa con grosella",
    "La nota de baya recorta la miel del pétalo.",
    "Compara con una tira de rosa sola y reduce Cassis si domina la fruta.",
  ],
  [
    "anterior-46",
    "lavanda",
    "A133",
    "match",
    "Lavanda floral limpia",
    "El linalool refuerza la parte floral y cítrica de la lavanda.",
    "Si quieres conservar más hierba, reduce el linalool.",
  ],
  [
    "anterior-49",
    "anterior-33",
    "A125",
    "contrast",
    "Trébol y pasto recién cortado",
    "El golpe verde del cis-3-hexenol puede cubrir el fondo floral del salicilato.",
    "Prueba menos cis-3-hexenol y compara después de 15 minutos.",
  ],
  [
    "anterior-18",
    "anterior-15",
    "A134",
    "contrast",
    "Ámbar mineral con cuero",
    "La faceta seca de Ambrofix puede endurecer el cuero del ládano.",
    "Si queda áspero, reduce Ambrofix y compara con la versión con benjuí.",
  ],
  [
    "incienso",
    "naranja_dulce",
    "A22",
    "match",
    "Cáscara de naranja y resina",
    "El lado de limón del incienso da continuidad al cítrico al secar.",
    "Reduce el incienso para conservar una salida más jugosa.",
  ],
  [
    "fixamber",
    "iso_e_super",
    "A23",
    "match",
    "Cedro con ámbar seco",
    "La madera suave recoge las notas de tabaco y especias de Fixamber.",
    "Si queda áspero o polvoriento, baja Fixamber.",
  ],
  [
    "veramoss",
    "bergamota_fcf",
    "A13",
    "contrast",
    "Cáscara sobre musgo húmedo",
    "El inicio amargo puede desaparecer y dejar un fondo que recuerda a tinta.",
    "Revisa después de una hora. Si el musgo pesa demasiado, baja Veramoss.",
  ],
  [
    "pea",
    "citronellol",
    "A02",
    "match",
    "Rosa fresca y suave",
    "El alcohol feniletílico aporta pétalo y el citronelol acentúa la parte fresca de la rosa.",
    "Si recuerda a jabón, baja el citronelol. Para un tallo verde mira la parte de geranio en A02.",
  ],
  [
    "geranio",
    "citronellol",
    "A02",
    "match",
    "Hoja de rosa recién cortada",
    "Comparten la rosa. El geranio añade un borde verde y mentolado.",
    "Si la hoja domina, baja el geranio y compara con la rosa completa.",
  ],
  [
    "rosa_absoluto",
    "pea",
    "A03",
    "match",
    "Rosa con miel y vino",
    "La rosa absoluta oscurece el pétalo ligero del alcohol feniletílico.",
    "Prueba primero con poca rosa absoluta y observa si gana profundidad al secar.",
  ],
  [
    "metil_ionona_gamma",
    "iso_e_super",
    "A04",
    "match",
    "Violeta sobre cedro suave",
    "El lado amaderado de la ionona da continuidad a la madera de Iso E Super.",
    "Baja la ionona para quitar polvo y dejar más madera.",
  ],
  [
    "hedione",
    "iso_e_super",
    "A05",
    "match",
    "Madera transparente con jazmín",
    "La flor aireada abre espacio entre las facetas secas del cedro.",
    "Para un fondo más seco sube Iso E Super. Si queda plano, prueba más Hedione.",
  ],
  [
    "ambrettolide",
    "iso_e_super",
    "A05",
    "match",
    "Madera tibia y piel",
    "El almizcle redondea la textura del cedro sin añadir una vainilla evidente.",
    "Compara el secado después de una hora para decidir si quieres más almizcle.",
  ],
  [
    "labdano",
    "benjui",
    "A06",
    "match",
    "Ámbar balsámico",
    "El benjuí suaviza el costado de cuero del ládano. Las dos resinas sostienen el fondo.",
    "Baja el benjuí para un ámbar seco. Para más dulzor, compáralo con A06.",
  ],
  [
    "vainillina",
    "benjui",
    "A07",
    "match",
    "Vainilla cálida y resinosa",
    "Las dos materias comparten dulzor. El benjuí da más cuerpo y puede volver denso el fondo.",
    "Si queda empalagoso, baja la vainillina antes de añadir otros dulces.",
  ],
  [
    "etil_maltol",
    "vainillina",
    "A07",
    "contrast",
    "Caramelo o algodón de azúcar",
    "La nota de azúcar cocida puede cubrir el perfil de vaina incluso con pocas partes.",
    "Compara la vainillina sola con la mezcla. Si pierdes la vainilla, reduce a la mitad las partes de etil maltol.",
  ],
  [
    "aldehido_c16",
    "vainillina",
    "A08",
    "match",
    "Frutilla con crema",
    "La vainillina suaviza la acidez imaginada de la fruta y acentúa su lado de postre.",
    "Reduce el C-16 si parece dulce de frutilla en vez de pulpa.",
  ],
  [
    "calone",
    "hedione",
    "A09",
    "contrast",
    "Jazmín húmedo y brisa marina",
    "Un toque de Calone da agua y aire. Si sobresale, el matiz de sandía se come la flor.",
    "Empieza con la proporción de A09 y baja Calone si aparece melón.",
  ],
  [
    "dhm",
    "calone",
    "A09",
    "match",
    "Frescor marino y limpio",
    "La salida fría del dihidromircenol prolonga la sensación de brisa del Calone.",
    "Si el efecto acuático se vuelve frutal, reduce Calone.",
  ],
  [
    "naranja_dulce",
    "bergamota_fcf",
    "A10",
    "match",
    "Gajos dulces y cáscara amarga",
    "Comparten frescor cítrico. El amargor de la bergamota recorta el dulzor de la naranja.",
    "Para un jugo más dulce sube la naranja. Compáralas recién aplicadas.",
  ],
  [
    "naranja_dulce",
    "limon",
    "A10",
    "match",
    "Jugo de naranja con chispa ácida",
    "El limón pone filo a la naranja dulce, sobre todo al comienzo.",
    "Baja el limón si pierdes la impresión de pulpa.",
  ],
  [
    "lavanda",
    "vainillina",
    "A11",
    "contrast",
    "Lavanda cremosa",
    "La vainilla suaviza la hierba. Si pesa demasiado, el conjunto puede parecer un postre.",
    "Reduce la vainillina si buscas mantener un perfil de barbería.",
  ],
  [
    "bergamota_fcf",
    "pachuli",
    "A13",
    "contrast",
    "Cáscara amarga y tierra húmeda",
    "La salida verde contrasta con el fondo terroso. Al irse el cítrico puede quedar demasiado pachulí.",
    "Revisa la tira al inicio y una hora después. Baja el pachulí si termina muy oscuro.",
  ],
  [
    "incienso",
    "benjui",
    "A14",
    "match",
    "Humo balsámico",
    "La dulzura del benjuí suaviza la arista del incienso y da continuidad a la resina.",
    "Sube el incienso si quieres más sequedad.",
  ],
  [
    "hedione",
    "cardamomo",
    "A15",
    "contrast",
    "Té de jazmín especiado",
    "La especia comparte frescor con la flor, pero su lado alcanforado puede taparla.",
    "Si recuerda a eucalipto, baja el cardamomo.",
  ],
  [
    "bergamota_fcf",
    "vetiver",
    "A16",
    "match",
    "Pomelo seco y raíz",
    "La faceta amarga de la bergamota se enlaza con la nota de pomelo del vetiver.",
    "Usa más bergamota para aligerar la salida. Revisa la raíz al secar.",
  ],
  [
    "iso_e_super",
    "vetiver",
    "A16",
    "match",
    "Cedro seco con raíz ahumada",
    "La madera de Iso E Super sirve de transición a la raíz del vetiver.",
    "Si huele demasiado a tierra, baja el vetiver.",
  ],
  [
    "sandalo",
    "ebanol",
    "A17",
    "contrast",
    "Sándalo lechoso muy marcado",
    "Ebanol refuerza la faceta láctea y puede borrar los matices de la madera.",
    "Prueba con el sándalo solo al lado. Reduce Ebanol si se vuelve uniforme.",
  ],
  [
    "sandalo",
    "vainillina",
    "A17",
    "match",
    "Crema de madera y vainilla",
    "El fondo lácteo del sándalo y el dulzor de vainilla se refuerzan.",
    "Baja la vainillina para dejar la madera en primer plano.",
  ],
  [
    "galaxolide",
    "ethylene_brassylate",
    "A18",
    "match",
    "Ropa limpia y polvo suave",
    "Ambos almizcles redondean el fondo. Galaxolide puede llevarlo hacia detergente.",
    "Para un efecto menos jabonoso, baja Galaxolide.",
  ],
  [
    "pachuli",
    "vainillina",
    "A19",
    "contrast",
    "Cacao oscuro y tierra",
    "La vainilla destaca la faceta de cacao del pachulí. Si domina la raíz, el dulzor se esconde.",
    "Compara con el pachulí solo y decide cuánto de tierra quieres conservar.",
  ],
  [
    "naranja_dulce",
    "cardamomo",
    "A22",
    "match",
    "Cáscara de naranja especiada",
    "El lado cítrico de la especia conecta con la naranja.",
    "Baja el cardamomo si aparece un frescor medicinal.",
  ],
  [
    "bergamota_fcf",
    "lavanda",
    "A24",
    "match",
    "Colonia de hierbas y té",
    "La faceta floral de la bergamota enlaza el cítrico con la lavanda.",
    "Para una salida más brillante aumenta la bergamota.",
  ],
  [
    "limon",
    "bergamota_fcf",
    "A26",
    "match",
    "Cáscara cítrica y té amargo",
    "El limón afila el inicio y la bergamota aporta cuerpo floral.",
    "Evalúa al principio. El limón puede perderse antes que la bergamota.",
  ],
  [
    "naranja_dulce",
    "vainillina",
    "A27",
    "match",
    "Cáscara confitada",
    "La vainilla desplaza la fruta desde el jugo hacia el postre.",
    "Si queda demasiado dulce al secar, baja la vainillina.",
  ],
  [
    "incienso",
    "lavanda",
    "A32",
    "contrast",
    "Hierbas secas y humo",
    "La hierba y el incienso dejan un perfil seco. El humo puede tapar la parte floral.",
    "Para recuperar la flor, prueba menos incienso.",
  ],
  [
    "calone",
    "naranja_dulce",
    "A38",
    "contrast",
    "Cítrico acuoso con matiz de sandía",
    "En presencia de fruta, el Calone puede sentirse más como melón que como mar.",
    "Para una brisa menos dulce, compara con A09.",
  ],
  [
    "anterior-4",
    "enebro",
    "A101",
    "match",
    "Tónica de pomelo",
    "El amargor del pomelo acentúa la faceta de ginebra del enebro.",
    "Para que se note más el jugo, reduce el enebro.",
  ],
  [
    "anterior-10",
    "iso_e_super",
    "A105",
    "match",
    "Viruta seca y aterciopelada",
    "Las dos materias apuntan a cedro. Iso E Super suaviza el efecto de lápiz.",
    "Baja el cedro de Virginia para quitar filo.",
  ],
  [
    "anterior-8",
    "pea",
    "A108",
    "match",
    "Rosa chispeante",
    "La pimienta rosa da relieve a la rosa suave sin añadir más pétalo.",
    "Si la salida se vuelve picante, reduce la pimienta.",
  ],
  [
    "anterior-21",
    "lavanda",
    "A133",
    "match",
    "Lavanda de colonia",
    "El acetato de linalilo remarca el lado fresco y floral de la lavanda.",
    "Para un tono más herbal, deja que predomine la lavanda.",
  ],
  [
    "anterior-2",
    "limon",
    "A135",
    "match",
    "Limonada verde",
    "La lima recorta el limón con una nota más seca.",
    "Baja la lima si el resultado recuerda a limpiador.",
  ],
  [
    "anterior-14",
    "anterior-15",
    "A134",
    "match",
    "Resina dulce con cuero",
    "El bálsamo del benjuí suaviza el cuero del ládano.",
    "Si el cuero pesa al secar, reduce el ládano.",
  ],
];
for (const [a, b, ref, kind, aroma, why, tip] of studies) {
  const ls = parts(recipes.find((r) => r.id === ref)!);
  const p = (id: string) => ls.find((l) => l.ref === id)!.p;
  add(a, b, {
    kind,
    source: "study",
    ref,
    aroma,
    why,
    tip,
    pct: (100 * p(a)) / (p(a) + p(b)),
  });
}

const clashes = [
  [
    "B08",
    "B04",
    "calone",
    "etil_maltol",
    "Melón de caramelo",
    "El dulzor refuerza la sandía del Calone. Si buscas aire marino, la mezcla puede parecer una golosina.",
    "Para conservar el mar, cambia el caramelo por madera seca. Para una fruta dulce, compara con A60.",
  ],
  [
    "B08",
    "B03",
    "calone",
    "labdano",
    "Resina pesada sobre agua",
    "El fondo ambarado puede cubrir la frescura acuática y dejar solo un rastro de fruta.",
    "Prueba primero la base acuática con la base de madera seca B09. Compara las tiras después de 15 minutos.",
  ],
  [
    "B05",
    "B14",
    "lavanda",
    "aldehido_c16",
    "Hierba y caramelo de frutilla",
    "El lado herbal de la lavanda y la fruta confitada pueden quedar separados, como jabón junto a una golosina.",
    "Para un efecto más continuo, combina lavanda con bergamota o frutilla con vainillina.",
  ],
  [
    "B14",
    "B12",
    "aldehido_c16",
    "incienso",
    "Frutilla sobre humo seco",
    "El contraste entre fruta de confitería y humo resinoso puede dominar la mezcla sin formar un aroma común.",
    "Para conectar fruta y resina, prueba naranja con incienso. Compara con A22.",
  ],
];
const alternatives: Record<string, string> = {
  B08B04: "A60",
  B08B03: "B09",
  B05B14: "A24",
  B14B12: "A22",
};
for (const [base, other, a, b, aroma, why, tip] of clashes)
  add(a, b, {
    kind: "clash",
    source: "study",
    aroma,
    why,
    tip,
    alternative: alternatives[base + other],
  });
const baseNotes: Record<string, string> = {
  B07B09:
    "La colonia aligera la madera y el cedro da continuidad al cítrico cuando se desvanece.",
  B07B11:
    "La transparencia del almizcle deja que el cítrico se note antes de dar paso al fondo.",
  B07B08: "La salida cítrica le da tensión al agua y recorta el lado de melón.",
  B07B12:
    "La cáscara de limón del incienso conecta con la colonia antes de aparecer el humo.",
  B01B06: "El musgo equilibra la dulzura de la rosa con una faceta terrosa.",
  B01B03:
    "Las resinas prolongan el lado meloso del pétalo y pueden oscurecerlo.",
  B01B13:
    "La violeta empolvada redondea la rosa y la lleva hacia el maquillaje.",
  B01B10: "La madera lechosa suaviza el borde verde de la rosa.",
  B01B14:
    "La fruta da jugosidad al pétalo. Si domina, puede parecer mermelada.",
  B01B12:
    "La rosa es húmeda y el incienso es seco. Si pesa el humo, cuesta reconocer la flor.",
  B02B11: "La flor transparente deja espacio al efecto de piel limpia.",
  B02B07:
    "Las facetas cítricas del jazmín y la colonia enlazan salida y corazón.",
  B02B13: "El té floral aligera la textura de polvo de la base Grojsman.",
  B03B05:
    "El ámbar amortigua la aspereza herbal de la lavanda y puede taparla.",
  B03B12: "El incienso aporta aire al fondo de resina dulce.",
  B03B10: "La cremosidad del sándalo suaviza el lado de cuero del ámbar.",
  B03B04:
    "Ambas bases suman dulzor. El lado oscuro del ámbar da profundidad al caramelo.",
  B04B14: "Caramelo y fruta resaltan la faceta de postre de la frutilla.",
  B04B10:
    "El sándalo recuerda a crema y la mezcla puede evocar un postre lácteo.",
  B05B09: "La madera seca acompaña las hierbas sin reforzar el dulzor.",
  B06B09: "El cedro prolonga la sequedad del musgo y acentúa la madera.",
  B06B12: "Musgo e incienso acumulan sequedad y pueden ocultar la salida.",
  B08B09: "La madera sostiene la impresión salina sin aumentar la fruta.",
  B08B11:
    "La limpieza del almizcle se suma al agua. En exceso puede recordar a suavizante.",
  B09B12: "El humo resalta las notas secas del cedro.",
  B09B10: "El sándalo redondea la arista seca de la madera.",
  B06B04:
    "La tierra del musgo y el azúcar contrastan. Mucho caramelo puede ocultar el chipre.",
};
const guide = seed.compatibilidades;
const general = guide.find((x) => x.b === "*")!;
for (const b of seed.bases)
  if (b.id !== general.a)
    add(general.a, b.id, {
      source: "general",
      kind: "contrast",
      pct: general.ratio[0],
      range: general.rango_pct_a,
      aroma: "Fondo de almizcle suave",
      why: "La guía propone la base piel para suavizar otras bases. No evalúa este par en particular.",
      tip: "Compara con la otra base sola. Reduce el almizcle si se vuelve jabonosa.",
    });
for (const x of guide) {
  if (x.b === "*") continue;
  const clash = clashes.find(([a, b]) => a === x.a && b === x.b);
  if (clash) {
    add(x.a, x.b, {
      kind: "clash",
      source: "guide",
      aroma: clash[4],
      alternative: alternatives[x.a + x.b],
      why: clash[5],
      tip: clash[6],
    });
    continue;
  }
  add(x.a, x.b, {
    source: "guide",
    kind: x.valoracion === "experimental" ? "contrast" : "match",
    aroma: x.resultado.split(".")[0],
    why: baseNotes[x.a + x.b],
    tip: "Compara los extremos del intervalo con el punto inicial en tres tiras distintas. Anota cuándo se pierde una de las bases.",
    pct: x.ratio[0],
    range: x.rango_pct_a,
  });
}
// The guide compares finished bases. Their core accords only give a hypothesis.
const core = (id: string) => recipes.find((x) => x.id === id)?.nucleo;
for (const { a, b } of guide) {
  const left = core(a),
    right = core(b);
  if (!left || !right || index.has(key(left, right))) continue;
  const reference = index.get(key(a, b))!;
  add(left, right, {
    ...reference,
    source: "analogy",
    range: undefined,
    why:
      "Estos acordes son el núcleo de las bases " +
      a +
      " y " +
      b +
      ". La guía compara las bases completas. El resultado de los acordes puede cambiar. " +
      reference.why,
    tip:
      reference.kind === "clash"
        ? reference.tip
        : "Usa el reparto de las bases como hipótesis. Compara en tiras y reduce el acorde que tape al otro.",
  });
}
const unknown: Reading = {
  kind: "unknown",
  source: "unknown",
  aroma: "Sin ensayo registrado",
  why: "El catálogo no tiene una referencia para este par. La familia por sí sola no predice cómo se van a mezclar.",
  tip: "Prueba las dos tiras juntas antes de mezclar. Aleja la que domine y anota si aparece una tercera impresión.",
};
export const affinity = (a: string, b: string): Reading =>
  index.get(key(a, b)) ?? unknown;
