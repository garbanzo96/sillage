# Sillage

[Abrir Sillage](https://garbanzo96.github.io/sillage/)

Laboratorio personal de perfumería. Se puede usar directamente desde GitHub Pages, sin cuenta. Las mezclas, fotos propias y notas se guardan en tu navegador. Las imágenes de referencia ilustran el perfil olfativo de cada material.

## Preparar una primera mezcla

1. Abre **Inventario** y registra las diluciones que ya preparaste. El catálogo comienza con los 29 materiales de la guía disponibles. Desmarca los que se agoten.
2. En **Biblioteca** busca una nota o un ingrediente. Hay 24 acordes, 14 bases, 10 perfumes y 32 combinaciones de bases. Cuatro se muestran solo como advertencia.
3. Usa **Editar copia** para elegir los frascos y ajustar las partes. **Pesar** desde una ficha supone ingredientes puros. Si el perfume lleva bases y quieres pesarlas desde cero, elige **Pesar material por material**.
4. En **Mezclas**, abre un acorde y toca **Combinar con…**. Selecciona otro acorde, base o material. Con dos ingredientes puedes mover la barra de proporción. Se guarda una copia de la composición de cada mezcla en ese momento.
5. Para comparar dos variantes, usa **Nueva versión**. Para estudiar un par en cinco proporciones, usa **Serie de Carles**.

Las partes representan material puro por peso. Si te pasas durante el pesaje, ingresa los gramos del ingrediente que acabas de agregar. La app recalcula los pesos pendientes. Los ingredientes anteriores quedan registrados con sus pesos reales y pueden requerir corrección. Revisa el desglose antes de diluir. Solo hay cuatro límites IFRA en los datos originales. Las alertas son parciales y no certifican que la fórmula sea apta para la piel.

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

Con Chrome instalado, ejecuta `node prueba.mjs` después de compilar. Usa perfiles temporales para probar en 360, 390 y 1280 px. El catálogo se mantiene en [data/perfumeria-datos.json](data/perfumeria-datos.json). Consulta también la [guía](docs/guia-de-acordes.md) y la [especificación original](docs/SPEC.md).

## Despliegue

GitHub Actions ejecuta las pruebas y la compilación al actualizar main. Cuando el repositorio es público, el mismo flujo despliega la carpeta `dist/` en GitHub Pages. Selecciona GitHub Actions como origen en Settings → Pages antes del primer despliegue. También puedes lanzar el flujo desde Actions.

El sitio anterior de Sites conserva su acceso privado. Como cada dominio guarda sus datos por separado, usa el respaldo JSON de Ajustes para traer tus fórmulas desde la instalación anterior.
