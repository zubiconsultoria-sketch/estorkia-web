// Servidor estático que se comporta como GitHub Pages: index.html en carpetas,
// redirección a la barra final, 404.html con estado 404 y peticiones por rangos (vídeo)
// y, con GZIP=1, texto comprimido como en estorkia.com. Solo para Lighthouse: con gzip, linkinator se deja enlaces sin mirar.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp4": "video/mp4", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".json": "application/json" };

export function servir(raiz, puerto = 0) {
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    let ruta = path.join(raiz, decodeURIComponent(url.pathname));
    if (!ruta.startsWith(raiz)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(ruta) && fs.statSync(ruta).isDirectory()) {
      if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: url.pathname + "/" + url.search }); return res.end(); }
      ruta = path.join(ruta, "index.html");
    }
    if (!fs.existsSync(ruta)) {
      res.writeHead(404, { "Content-Type": TIPOS[".html"] });
      return res.end(fs.readFileSync(path.join(raiz, "404.html")));
    }
    const tam = fs.statSync(ruta).size, tipo = TIPOS[path.extname(ruta)] || "application/octet-stream";
    const rango = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (rango) {
      const ini = rango[1] ? +rango[1] : 0, fin = rango[2] ? +rango[2] : tam - 1;
      res.writeHead(206, { "Content-Type": tipo, "Content-Range": `bytes ${ini}-${fin}/${tam}`, "Accept-Ranges": "bytes", "Content-Length": fin - ini + 1 });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(ruta, { start: ini, end: fin }).pipe(res);
    }
    if (process.env.GZIP && /^text\/|json|xml|svg/.test(tipo) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      const cuerpo = zlib.gzipSync(fs.readFileSync(ruta));
      res.writeHead(200, { "Content-Type": tipo, "Content-Encoding": "gzip", "Content-Length": cuerpo.length, Vary: "Accept-Encoding" });
      return res.end(req.method === "HEAD" ? undefined : cuerpo);
    }
    res.writeHead(200, { "Content-Type": tipo, "Content-Length": tam, "Accept-Ranges": "bytes" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(ruta).pipe(res);
  });
  return new Promise((ok) => srv.listen(puerto, "127.0.0.1", () => ok({ srv, base: `http://127.0.0.1:${srv.address().port}` })));
}

if (process.argv[1] && process.argv[1].endsWith("servidor.mjs")) {
  const { base } = await servir(path.resolve("_site"), +(process.argv[2] || 8080));
  console.log("Sirviendo _site en", base);
}
