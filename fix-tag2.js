const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");
const idx = s.indexOf("into the guest check-in page.");
if (idx !== -1) {
  console.log("Before fix:", JSON.stringify(s.slice(idx, idx + 90)));
  s = s.replace(/into the guest check-in page\.[\s\S]*?<button className="scan-button"/g, 'into the guest check-in page.</p><button className="scan-button"');
  fs.writeFileSync(p, s, "utf8");
  const idx2 = s.indexOf("into the guest check-in page.");
  console.log("After fix:", JSON.stringify(s.slice(idx2, idx2 + 90)));
}
