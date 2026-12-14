const fs = require("fs");
const p = "src/app/page.tsx";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
const line = lines[1325] || "";
const pos = line.indexOf("into the guest check-in page.");
console.log("Context before button:", line.slice(Math.max(0, pos - 260), pos + 140));
