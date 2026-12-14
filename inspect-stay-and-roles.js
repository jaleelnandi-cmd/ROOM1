const fs = require("fs");
const s = fs.readFileSync("src/app/page.tsx", "utf8");
const m = s.match(/type Stay\s*=\s*\{[\s\S]*?\};/);
console.log(m ? m[0] : "Stay type not matched");
const lines = s.split(/\r?\n/);
lines.forEach((l, idx) => {
  if (/isSuperAdmin|isClient|tab\s*===|csv|export/i.test(l) && idx < 1350) {
    console.log((idx + 1) + ": " + l.slice(0, 180));
  }
});
