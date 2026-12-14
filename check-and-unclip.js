const fs = require("fs");

const pagePath = "src/app/page.tsx";
const pageLines = fs.readFileSync(pagePath, "utf8").split(/\r?\n/);
console.log("--- page.tsx around line 988 ---");
for (let i = 986; i < Math.min(pageLines.length, 1002); i++) {
  console.log((i + 1) + ": " + pageLines[i].slice(0, 220));
}

const cssPath = "src/app/brand.css";
const cssLines = fs.readFileSync(cssPath, "utf8").split(/\r?\n/);
console.log("--- brand.css around line 1366 ---");
for (let i = 1364; i < Math.min(cssLines.length, 1390); i++) {
  console.log((i + 1) + ": " + cssLines[i].slice(0, 220));
}

const cleanUnclip = `
/* FINAL LOGO UNCLIP OVERRIDE */
aside img,
.sidebar img,
.sidebar-top img,
.sidebar-brand-lockup img,
[class*="sidebar"] img,
[class*="brand"] img {
  position: static !important;
  width: auto !important;
  min-width: 0 !important;
  max-width: 110px !important;
  height: 46px !important;
  max-height: 46px !important;
  min-height: 0 !important;
  aspect-ratio: auto !important;
  object-fit: contain !important;
  object-position: center !important;
  border-radius: 6px !important;
  clip-path: none !important;
  overflow: visible !important;
  transform: none !important;
}
`;

let css = fs.readFileSync(cssPath, "utf8");
if (!css.includes("FINAL LOGO UNCLIP OVERRIDE")) {
  fs.writeFileSync(cssPath, css + "\n" + cleanUnclip, "utf8");
  console.log("Applied FINAL LOGO UNCLIP OVERRIDE to src/app/brand.css");
}
