# Sillage

[Abrir Sillage](https://garbanzo96.github.io/sillage/)

Laboratorio personal de perfumería. Se puede usar directamente desde GitHub Pages, sin cuenta. Las mezclas, fotos propias y notas se guardan en tu navegador. Las imágenes de referencia ilustran el perfil olfativo de cada material.

## Preparar una primera mezcla

1. Marca en **Inventario** lo que tienes. Las materias pendientes se atenúan y pasan al final. Una instalación nueva parte con las 29 materias originales disponibles. Tu inventario anterior se conserva al actualizar.
2. Toca **Nueva fórmula**, escribe el peso final en gramos y agrega materias, acordes, bases o mezclas tuyas. Con **Probar esta fórmula** en la biblioteca también puedes partir de una copia.
3. Revisa la concentración de cada frasco. Una hoja nueva propone 10 % como ejemplo editable y da prioridad a la última dilución registrada. En **Partes puras**, la app ajusta cuánto líquido pesar para preservar las proporciones aromáticas. En **Partes de frasco**, esas proporciones dependen de las diluciones.
4. Por ejemplo, para 7,37 g con dos partes puras iguales y frascos al 25 % y 10 %, agrega 2,11 g del primero y 5,26 g del segundo con una balanza de 0,01 g. La pirámide reparte cada materia entre los niveles de su ficha según la masa pura. Sirve de referencia visual, sin predecir intensidad ni duración.
5. **Variantes** crea una copia para comparar. **Notas** guarda tus observaciones. Elige **Alcohol** para fijar una concentración final y **Usar balanza** para preparar el lote paso a paso. El alcohol adicional se recalcula con los pesos reales. Si te pasas, revisa también las filas ya pesadas.

## Qué incluye

Hay 100 materias ilustradas, 140 acordes, 40 bases, 10 perfumes y 32 combinaciones de bases. La selección amplía la guía original con materias del catálogo anterior y referencias de aprendizaje como [Pell Wall](https://pellwall.com/products/100-essential-aroma-chemicals-all-five-kits-together) y [Fraterworks](https://fraterworks.com/products/learning-kit-one). Es una selección didáctica sin ranking de ventas. Las imágenes nuevas se generaron para evocar los aromas.

Las 66 propuestas de [taller](data/taller.json) son ejercicios de formulación para evaluar en tira. Sus perfiles son orientativos. No se comprobó su desempeño en laboratorio ni su aptitud para la piel. Los límites disponibles son parciales. Consulta la documentación de cada proveedor y las [normas IFRA](https://ifrafragrance.org/using-the-standards) antes de decidir el uso de un producto terminado.

## [Mapa de afinidades](https://garbanzo96.github.io/sillage/#/matriz)

En **Inicio → Afinidades**, usa **Tabla** para buscar una pareja o **Matriz** para comparar varias. Filtra por inventario o por tipo de relación. Desde una mezcla puedes revisar los cruces entre las materias que contiene, incluidas las que forman parte de bases.

La guía incluye 31 parejas de bases y una regla general de almizcle. Las parejas específicas tienen prioridad. Los cuatro [posibles choques de bases](https://garbanzo96.github.io/sillage/#/matriz/choques) llevan alternativas en vez de un reparto sugerido. En los acordes que forman el núcleo de esas bases, la misma referencia aparece como hipótesis por analogía. Para las materias, las interpretaciones de Sillage son hipótesis para comprobar en tiras. Cuando una pareja solo aparece en un conjunto mayor, **En fórmula** identifica el contexto. Su reparto se calcula normalizando las dos contribuciones puras, sin atribuir al dúo el olor completo. **Sin referencia** indica que falta información.

La [revisión sobre percepción de mezclas de Thomas-Danguin y colaboradores](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00504/full) explica el papel de la intensidad y las proporciones. La [guía práctica de Karen Gilbert](https://www.karengilbert.co.uk/how-to-create-a-perfume-accord) describe el trabajo con tiras y la comparación de proporciones. Estas fuentes sustentan el método, no validan cada hipótesis.

## Datos y respaldo

Se guarda en IndexedDB en este navegador y dispositivo. En el mismo origen, el primer inicio busca el registro local anterior y conserva el original. Para traer ensayos desde otra instalación, exporta el JSON de Mis datos en Sillage anterior e impórtalo en Ajustes. Los respaldos sillage1 y sillage2 agregan ensayos, por lo que conviene importarlos una sola vez. El formato sillage3 reemplaza los datos tras mostrar una vista previa y descargar una copia. Las observaciones anteriores aparecen en las notas.

La instalación depende del navegador y el alojamiento. Abre la app con conexión, espera la primera carga y usa la opción de instalación o de agregar a inicio. Los avisos de evaluación requieren que la app esté abierta y que el navegador permita notificaciones.

## Desarrollo

Usa Node 22.14 o superior compatible con Vite y npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Con Chrome instalado, ejecuta `node prueba.mjs` después de compilar. Usa perfiles temporales para probar en 360, 390 y 1280 px. La ampliación de materias está en [data/paleta.json](data/paleta.json) y el catálogo original en [data/perfumeria-datos.json](data/perfumeria-datos.json). Consulta también la [guía](docs/guia-de-acordes.md) y la [especificación original](docs/SPEC.md).

## Despliegue

GitHub Actions ejecuta las pruebas y la compilación al actualizar main. Cuando el repositorio es público, el mismo flujo despliega la carpeta `dist/` en GitHub Pages. Selecciona GitHub Actions como origen en Settings → Pages antes del primer despliegue. También puedes lanzar el flujo desde Actions.

El sitio anterior de Sites conserva su acceso privado. Como cada dominio guarda sus datos por separado, usa el respaldo JSON de Ajustes para traer tus fórmulas desde la instalación anterior.
