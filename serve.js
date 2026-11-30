// 本地开发服务器：node serve.js [端口]
// 资源用 fetch 加载，必须走 http:// 打开，直接双击 index.html（file://）会被浏览器拦截。
const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.argv[2]) || 8899;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".avif": "image/avif",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(__dirname, url === "/" ? "index.html" : url);
    if (!file.startsWith(__dirname)) {
      res.writeHead(403).end("403");
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("404 " + url);
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      res.end(data);
    });
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
