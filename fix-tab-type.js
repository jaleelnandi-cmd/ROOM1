const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

s = s.replace(
  /(type\s+Tab\s*=\s*[^;\n]+)/,
  (m) => m.includes('"reports"') ? m : `${m} | "reports"`
);

s = s.replace(
  /useState<Tab>\(([^)]+)\)/,
  (m, inner) => `useState<Tab | "reports">(${inner})`
);

fs.writeFileSync(p, s, "utf8");
console.log("Added 'reports' to Tab union type in src/app/page.tsx!");
