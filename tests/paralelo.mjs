// npm test: las mismas comprobaciones que tests/run.mjs, repartidas en partes que corren a la vez.
// Lighthouse va al final y solo, para que nada le quite velocidad (RAPIDO=1 lo salta).
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
const WEB = "/tmp/estorkia-partes";
const partes = fs.readdirSync("tests").filter((f) => /^fase\w+\.mjs$/.test(f)).map((f) => f.replace(".mjs", "")).sort();
const c = spawnSync("npx", ["@11ty/eleventy", "--quiet", `--output=${WEB}`], { encoding: "utf8" });
if (c.status !== 0) { console.log(c.stdout + c.stderr); process.exit(1); }
const lanza = (nombre, args, env = {}) => new Promise((ok) => {
  let salida = ""; const t = Date.now(), p = spawn("node", args, { env: { ...process.env, ...env } });
  p.stdout.on("data", (d) => { salida += d; }); p.stderr.on("data", (d) => { salida += d; });
  p.on("close", (cod) => { console.log(`\n── ${nombre} (${Math.round((Date.now() - t) / 1000)} s, salida ${cod})\n${salida.trim()}`); ok({ nombre, cod, salida }); });
});
const r = await Promise.all([lanza("general", ["tests/run.mjs"], { SIN_FASES: "1" }), ...partes.map((f) => lanza(f, ["tests/parte.mjs", f, WEB]))]);
if (process.env.RAPIDO) console.log("\nLighthouse saltado (RAPIDO=1)"); else r.push(await lanza("lighthouse", ["tests/parte.mjs", "lighthouse", WEB]));
const bien = (r.map((x) => x.salida).join("\n").match(/^✔/gm) || []).length, mal = (r.map((x) => x.salida).join("\n").match(/^✘/gm) || []).length;
const caidas = r.filter((x) => x.cod !== 0).map((x) => x.nombre);
console.log(`\n${bien} de ${bien + mal} comprobaciones correctas.${caidas.length ? " Con fallos: " + caidas.join(", ") : ""}`);
process.exit(caidas.length ? 1 : 0);
