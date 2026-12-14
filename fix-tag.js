const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");
s = s.replace(/into the guest check-in page\.\s*(?:<\/p>)?\s*<button className="scan-button"/g, 'into the guest check-in page.</p><button className="scan-button"');
fs.writeFileSync(p, s, "utf8");
console.log("Fixed JSX tag around scan-button");
