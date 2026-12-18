// node export-svgs.js -> svg/<id>.svg for every breed (standalone files)
const fs = require("fs"), D = require("./dogs.js"), { BREEDS } = require("./breeds.js");
fs.mkdirSync(__dirname + "/svg", { recursive: true });
BREEDS.forEach(b => fs.writeFileSync(`${__dirname}/svg/${b.id}.svg`, D.svg(b).replace('class="dog" ', "") + "\n"));
console.log("wrote", BREEDS.length, "SVGs");
