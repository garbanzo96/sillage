# Sillage

[Abrir Sillage](https://sillage-estudio-gs.garbanzo.chatgpt.site/)

Laboratorio personal de perfumería. La app está alojada en Sites con acceso privado. El código y las pruebas se guardan en este repositorio.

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

El sitio privado usa los archivos de `dist/` generados por Vite. Para actualizarlo, compila y publica esa carpeta en el proyecto de Sites existente, conservando su acceso privado. GitHub Actions ejecuta las pruebas y la compilación en cada cambio a main. El despliegue alternativo a GitHub Pages queda desactivado por privacidad. Para habilitarlo si se decide publicar el catálogo, configura Pages con GitHub Actions y define la variable de repositorio `PUBLICAR_PAGES` en `true`. Un dominio distinto tiene su propio almacenamiento local.
