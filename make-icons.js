// node make-icons.js -> icons/icon.svg + PNG app icons (192, 512, maskable 512, apple 180)
const fs = require("fs"), D = require("./dogs.js"), { BREEDS } = require("./breeds.js");
const puppeteer = require("puppeteer-core");
const shiba = BREEDS.find(b => b.id === "shiba");
const dog = D.svg(shiba, { id: "icon", title: false }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
// pink rounded tile with paw-dot pattern, dog centered; `pad` shrinks the dog for maskable safe zone
const icon = (pad, round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
  `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3ee"/><stop offset="1" stop-color="#ffd0e0"/></linearGradient></defs>` +
  `<rect width="200" height="200" rx="${round}" fill="url(#bg)"/>` +
  `<g fill="#ffffff" opacity=".7"><circle cx="28" cy="30" r="5"/><circle cx="172" cy="34" r="4"/><circle cx="30" cy="170" r="4"/><circle cx="174" cy="168" r="5"/></g>` +
  `<g transform="translate(${pad} ${pad}) scale(${(200 - 2 * pad) / 200})">${dog}</g></svg>`;
fs.mkdirSync(__dirname + "/icons", { recursive: true });
const svgs = { "icon.svg": icon(4, 44), "maskable.svg": icon(30, 0) };
fs.writeFileSync(__dirname + "/icons/icon.svg", svgs["icon.svg"] + "\n");
(async () => {
  const br = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox"] });
  const p = await br.newPage();
  for (const [name, src, size] of [["icon-192.png", "icon.svg", 192], ["icon-512.png", "icon.svg", 512], ["maskable-512.png", "maskable.svg", 512], ["apple-touch-icon.png", "maskable.svg", 180]]) {
    await p.setViewport({ width: size, height: size });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>` + svgs[src]);
    await p.screenshot({ path: `${__dirname}/icons/${name}`, omitBackground: true });
  }
  await br.close(); console.log("wrote icons");
})();
