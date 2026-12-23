import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 4178, host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [360, 390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      colorScheme: width === 390 ? "dark" : "light",
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const loc = (text) => page.getByText(text, { exact: true }).first();
    const tap = async (text) =>
      page
        .getByText(text, { exact: true })
        .or(page.getByRole("button", { name: text, exact: false }))
        .first()
        .click();
    const shot = async (id) => {
      await page.waitForTimeout(160);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        id,
      );
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + id + width + ".png",
        });
    };
    const url = process.env.SILLAGE_URL || server.resolvedUrls.local[0];
    const visit = async (route, text) => {
      await page.goto(url + "#/" + route);
      await loc(text).waitFor();
    };
    try {
      await visit("matriz", "Mapa de afinidades");
      await shot("tabla");
      const button = (name) =>
        page.getByRole("button", { name, exact: true }).first();
      await button("Por qué chocan").click();
      await loc("Cómo probar un dúo").waitFor();
      await page.keyboard.press("Escape");
      await button("Bases").click();
      await button("Posible choque").click();
      assert.equal(await page.locator(".pairRow").count(), 4);
      await page.locator(".pairRow").first().click();
      assert.equal(await page.locator(".duoDose").count(), 0);
      await page.getByText(/Explorar alternativa/).waitFor();
      await shot("choque");
      await page.keyboard.press("Escape");
      await button("Matriz").click();
      await shot("mapa");
      await page.getByLabel("Filtrar columnas").fill("Acuática");
      assert.equal(await page.locator(".cross thead th").count(), 2);
      await page.getByLabel("Filtrar columnas").fill("");
      await page.locator(".cross .square.match").first().click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await button("Tabla").click();
      await button("Acordes").click();
      await loc("Hipótesis por analogía").waitFor();
      await button("Materias").click();
      await page.getByLabel("Cruzar con").selectOption("hedione");
      await page
        .locator(".pairRow")
        .filter({ hasText: "Bergamota" })
        .first()
        .click();
      await loc("70 %").waitFor();
      await button("Invertir orden").click();
      assert.match(await page.locator(".portions").innerText(), /^30 %/);
      await button("Invertir orden").click();
      await page.getByLabel("Peso final (g)").fill("1,3");
      await page.getByLabel("Frasco (%)").last().fill("5");
      await loc("0,7 g").waitFor();
      await loc("0,6 g").waitFor();
      await shot("duo");
      await tap("Crear mezcla con estos pesos");
      await page.locator(".readout").waitFor();
      assert.equal(await page.getByLabel("Peso final (g)").inputValue(), "1,3");
      await tap("Ver afinidades de mi fórmula");
      await loc("Mi fórmula").waitFor();
      assert.equal(await page.locator(".pairRow").count(), 1);
      console.log("OK matriz", width);
      if (process.env.ONLY_MATRIX) {
        assert.deepEqual(errors, []);
        await page.close();
        continue;
      }
      await page.goto(url + "#/inventario");
      await page.getByRole("combobox", { name: "Familia olfativa" }).waitFor();
      const rows = page.locator("main .stock");
      assert.equal(await rows.count(), 100);
      const images = await rows.locator("img").evaluateAll(async (imgs) =>
        Promise.all(
          imgs.map(async (img) => {
            await img.decode();
            return img.naturalWidth > 0 && img.src.endsWith(".webp");
          }),
        ),
      );
      assert.equal(images.filter(Boolean).length, 100);
      assert.equal(
        await rows.filter({ hasText: /Sin familia|Completar familia/ }).count(),
        0,
      );
      await shot("inventory");
      const toggle = page.getByRole("button", { name: /Tengo Mandarina/ });
      await toggle.click();
      assert.equal(await rows.locator("[aria-pressed=true]").count(), 30);
      await toggle.click();
      assert.equal(await rows.locator("[aria-pressed=true]").count(), 29);
      await page
        .getByRole("combobox", { name: "Familia olfativa" })
        .selectOption("frutal");
      await tap("Aldehído C-16");
      await loc("Preparar dilución").waitFor();
      await page.getByLabel("Lo tengo disponible").uncheck();
      await page.goto(url + "#/inventario");
      await page.getByRole("combobox", { name: "Familia olfativa" }).waitFor();
      assert.equal(
        await rows
          .filter({ hasText: "Aldehído C-16" })
          .locator("[aria-pressed=false]")
          .count(),
        1,
      );
      await tap("Aldehído C-16");
      await page.getByLabel("Lo tengo disponible").check();
      await shot("foto");
      await visit("", "Nueva fórmula");
      await shot("home");
      await tap("Nueva fórmula");
      await page.getByLabel("Peso final (g)", { exact: true }).fill("7,37");
      await shot("blank");
      const add = async (name) =>
        page
          .getByRole("button", { name: new RegExp("^Agregar " + name) })
          .first()
          .click();
      await add("Hedione");
      if (width < 900) await tap("Agregar ingrediente");
      await add("Bergamota");
      if (width < 900) await tap("Volver a la fórmula");
      await page
        .locator(".ingredient")
        .first()
        .getByLabel("Dilución (%)")
        .fill("25");
      await shot("lab");
      await tap("Partes de frasco");
      await page
        .locator(".ingredient")
        .first()
        .getByLabel("Dilución (%)")
        .fill("12");
      await page.reload();
      await loc("Partes de frasco").waitFor();
      assert.equal(
        await page.getByLabel("Peso final (g)").inputValue(),
        "7,37",
      );
      await tap("Diluciones");
      await page.getByRole("dialog").getByLabel("Frasco (%)").fill("7,5");
      await tap("Aplicar 7,5 %");
      assert.deepEqual(
        await page
          .locator(".ingredient")
          .getByLabel("Dilución (%)")
          .evaluateAll((els) => els.map((e) => e.value)),
        ["7,5", "7,5"],
      );
      await page.getByRole("slider").first().press("ArrowRight");
      await tap("Notas");
      await page
        .getByRole("dialog")
        .locator("textarea")
        .fill("Notas de prueba");
      await tap("Listo");
      await tap("Variantes");
      await page
        .getByRole("dialog")
        .getByText("Más salida", { exact: false })
        .first()
        .click();
      await loc("Comparar con versión anterior").waitFor();
      await visit("ficha/A01", "Probar esta fórmula");
      await page.getByLabel("Peso final (g)").fill("1");
      await tap("Probar esta fórmula");
      await tap("Usar balanza");
      await loc("0,7 g").first().waitFor();
      await page.getByRole("button", { name: "Listo", exact: true }).click();
      await loc("0,3 g").waitFor();
      await page.reload();
      await loc("0,3 g").waitFor();
      await page.getByRole("button", { name: "Listo", exact: true }).click();
      await tap("Evaluar ahora");
      await page
        .getByRole("button", { name: "4", exact: true })
        .first()
        .click();
      await page.getByRole("button", { name: "5", exact: true }).last().click();
      await tap("Guardar evaluación");
      await tap("Duplicar versión");
      await loc("Comparar con versión anterior").waitFor();
      await shot("editor");
      await tap("Comparar con versión anterior");
      await shot("compare");
      await visit("inventario/hedione", "Preparar dilución");
      await tap("Preparar dilución");
      await tap("Ya lo preparé · Guardar frasco");
      await visit("biblioteca", "Con lo que tengo");
      await shot("library");
      assert.equal(await page.locator(".catalogList .profile").count(), 140);
      await tap("Té de jazmín");
      await tap("Probar esta fórmula");
      await page
        .getByRole("combobox", { name: "Frasco", exact: true })
        .waitFor();
      await tap("Diluir a perfume");
      await page.getByLabel("Concentración final (%)").fill("35");
      await page.getByText(/Con estas diluciones/).waitFor();
      await page.keyboard.press("Escape");
      await tap("Combinar con otra");
      if (width < 900) await tap("Agregar ingrediente");
      await page.getByRole("button", { name: "Bases", exact: true }).click();
      await add("Base rosa");
      if (width < 900) await tap("Volver a la fórmula");
      await shot("blend");
      await visit("serie/hedione/bergamota_fcf", "Continuar");
      await tap("Continuar");
      await tap("Continuar");
      await tap("Preparar los cinco frascos");
      for (let i = 0; i < 5; i++) {
        await page.getByRole("button", { name: "Listo", exact: true }).click();
        await page.getByRole("button", { name: "Listo", exact: true }).click();
        await tap(i === 4 ? "Comparar serie" : "Siguiente frasco");
      }
      await loc("Marcar punto de acorde").waitFor();
      await visit("ajustes", "Exportar respaldo JSON");
      const download = page.waitForEvent("download");
      await tap("Exportar respaldo JSON");
      const file = await (await download).path();
      await page.locator("input[type=file]").setInputFiles(file);
      await tap("Confirmar importación");
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await page.context().setOffline(true);
      await page.reload();
      await loc("Exportar respaldo JSON").waitFor();
      await page.getByRole("link", { name: "Mezclas", exact: true }).click();
      await loc("Comparar").waitFor();
      assert.deepEqual(errors, []);
      console.log(
        "OK",
        width,
        "pesaje, guardado, versiones, inventario, dilución, mezcla, serie, respaldo, sin conexión",
      );
    } catch (e) {
      console.error(
        width,
        errors,
        (await page.locator("body").innerText()).slice(0, 550),
      );
      throw e;
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
