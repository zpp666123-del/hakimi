// 单文件构建：把所有资源打包进一个 HTML，双击即可打开（file:// 也能跑）。
// 用法：node build-inline.js  →  生成 index.inline.html
const fs = require("fs");
const path = require("path");

const root = __dirname;
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const atlas = JSON.parse(read("assets/atlas.json"));

const images = {};
for (const name of Object.keys(atlas)) {
  const bytes = fs.readFileSync(path.join(root, "assets", name + ".avif"));
  images[name] = "data:image/avif;base64," + bytes.toString("base64");
}

const payload = "<script>window.__HAKIMI_INLINE__=" + JSON.stringify({ atlas, images }) + ";</script>";
const css = read("style.css");
const app = read("app.js");

let html = read("index.html")
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + css + "\n</style>")
  .replace('<script src="app.js"></script>', () => payload + "\n<script>\n" + app + "\n</script>");

if (html === read("index.html")) throw new Error("index.html 结构已变化，找不到替换锚点");

fs.writeFileSync(path.join(root, "index.inline.html"), html);
console.log("index.inline.html", (Buffer.byteLength(html) / 1024).toFixed(0) + " KB");
