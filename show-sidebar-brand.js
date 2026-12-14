const fs = require("fs");
const p = "src/app/page.tsx";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
for (let i = 985; i < Math.min(lines.length, 1005); i++) {
  console.log((i + 1) + ": " + lines[i]);
}
