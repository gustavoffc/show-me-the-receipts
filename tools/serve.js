// Serves the folder site/ at http://localhost:8080. Modules do not load from file://, that is the only reason this exists.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("../site/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg" };

export function serve(port) {
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    const file = join(SITE, path.endsWith("\\") || path.endsWith("/") ? path + "index.html" : path);
    try {
      if (!file.startsWith(SITE)) throw new Error("outside of the site");
      const content = await readFile(file);
      response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" }).end(content);
    } catch {
      response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
    }
  });
  return new Promise((ready, fail) => server.once("error", fail).listen(port, "127.0.0.1", () => ready(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 8080);
  serve(port).then(
    () => console.log(`Show Me the Receipts is at http://localhost:${port}  (Ctrl+C to stop)`),
    error => { console.error(error.code === "EADDRINUSE" ? `Port ${port} is taken. Try another one: npm start 8090` : error); process.exit(1); },
  );
}
