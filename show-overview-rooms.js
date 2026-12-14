const fs = require("fs");
const lines = fs.readFileSync("src/app/page.tsx", "utf8").split(/\r?\n/);
for (let i = 1102; i < Math.min(lines.length, 1180); i++) {
  console.log((i + 1) + ": " + lines[i]);
}
