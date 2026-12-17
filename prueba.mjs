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
    page.setDefaultTimeout(process.env.SILLAGE_URL ? 15000 : 5000);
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
      await page.goto(url + "#/inventario");
      await page.getByRole("combobox", { name: "Familia olfativa" }).waitFor();
      const rows = page.locator("main .row");
      assert.equal(await rows.count(), 29);
      const images = await rows.locator("img").evaluateAll(async (imgs) =>
        Promise.all(
          imgs.map(async (img) => {
            await img.decode();
            return img.naturalWidth > 0 && img.src.endsWith(".webp");
          }),
        ),
      );
      assert.equal(images.filter(Boolean).length, 29);
      assert.equal(
        await rows.filter({ hasText: /Sin familia|Completar familia/ }).count(),
        0,
      );
      await page
        .getByRole("combobox", { name: "Familia olfativa" })
        .selectOption("frutal");
      await tap("Aldehído C-16");
      await loc("Preparar dilución").waitFor();
      await page.getByLabel("Lo tengo disponible").uncheck();
      await page.goto(url + "#/inventario");
      await page.getByRole("combobox", { name: "Familia olfativa" }).waitFor();
      assert.equal(
        await rows.filter({ hasText: "frutal · Agotado" }).count(),
        1,
      );
      await tap("Aldehído C-16");
      await page.getByLabel("Lo tengo disponible").check();
      await shot("foto");
      await visit("", "Mi laboratorio");
      await shot("home");
      await tap("Té de jazmín");
      await page.getByRole("button", { name: "Pesar", exact: true }).click();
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
      await tap("Nueva versión");
      await loc("Comparar con versión anterior").waitFor();
      await shot("editor");
      await tap("Comparar con versión anterior");
      await shot("compare");
      await visit("inventario/hedione", "Preparar dilución");
      await tap("Preparar dilución");
      await tap("Ya lo preparé · Guardar frasco");
      await visit("biblioteca", "Con lo que tengo");
      await shot("library");
      await tap("Té de jazmín");
      await tap("Editar copia");
      await page
        .getByRole("combobox", { name: "Frasco" })
        .selectOption({ index: 1 });
      await tap("Diluir a perfume");
      await page.getByText(/Con estas diluciones/).waitFor();
      await page.keyboard.press("Escape");
      await tap("Combinar con…");
      await page.getByRole("button", { name: "Bases", exact: true }).click();
      await tap("Base rosa");
      await shot("blend");
      await visit("serie/hedione/bergamota_fcf", "Continuar");
      await tap("Continuar");
      await tap("Continuar");
      await tap("Guardar y pesar la serie");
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
