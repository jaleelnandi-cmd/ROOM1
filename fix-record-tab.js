const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

s = s.replace(
  /(about:\s*["'][^"']+["']\s*,?\s*\};)/,
  (m) => {
    if (m.includes("reports:")) return m;
    return m.replace(/(\s*\};)$/, ',\n    reports: "Reports"$1');
  }
);

fs.writeFileSync(p, s, "utf8");
console.log("Added 'reports' entry to Record<Tab, string> map!");
