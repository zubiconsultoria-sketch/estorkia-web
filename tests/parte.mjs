// Una sola parte de la batería sobre una web ya construida: node tests/parte.mjs fase3 [carpeta]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync, exec } from "node:child_process";
import { servir } from "./servidor.mjs";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node-tools/node_modules/playwright"); }
const [parte, carpeta = "_site"] = process.argv.slice(2);
const RAIZ = path.resolve(carpeta), OUT = path.resolve("tests/out"); let total = 0, malos = 0;
fs.mkdirSync(path.join(OUT, "capturas"), { recursive: true });
const anota = (n, ok, d = "") => { total++; if (!ok) malos++; console.log(`${ok ? "✔" : "✘"} ${n}${d ? " — " + d : ""}`); };
const sh = (cmd, env = {}) => spawnSync(cmd, { shell: true, encoding: "utf8", env: { ...process.env, ...env } });
const sha = (cmd, env = {}) => new Promise((ok) => exec(cmd, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, ...env } }, (e, stdout, stderr) => ok({ status: e ? e.code || 1 : 0, stdout, stderr })));
const texto = (h) => h.replace(/<\/?(em|strong|b|i)>/g, "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<template[\s\S]*?<\/template>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const { srv, base } = await servir(RAIZ, 0);
if (parte === "lighthouse") {
  const { lighthouse } = await import("./lighthouse.mjs");
  const paginas = [...fs.readFileSync(path.join(RAIZ, "sitemap.xml"), "utf8").matchAll(/<loc>https:\/\/estorkia\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
  await lighthouse({ anota, sha, OUT, base, chrome: pw.chromium.executablePath(), paginas });
} else {
  const nav = await pw.chromium.launch();
  await (await import(`./${parte}.mjs`))[parte]({ anota, nav, sh, sha, OUT, servir, texto, RAIZ, base });
  await nav.close();
}
srv.close();
console.log(`${total - malos} de ${total} comprobaciones correctas.`);
process.exit(malos ? 1 : 0);
