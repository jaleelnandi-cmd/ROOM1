const fs = require("fs");

const cssPath = "src/app/brand.css";
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, "utf8");
  const logoUnclipCss = `
/* Full Unclipped Sidebar Logo */
.sidebar-brand img,
.sidenav-brand img,
.brand-header img,
.side-brand img,
aside img.brand-logo,
.app-sidebar img,
.brand-logo-img,
.sidebar-logo {
  position: static !important;
  width: 52px !important;
  height: 52px !important;
  min-width: 52px !important;
  max-width: 52px !important;
  min-height: 52px !important;
  max-height: 52px !important;
  object-fit: contain !important;
  border-radius: 6px !important;
  background: transparent !important;
  padding: 0 !important;
  margin: 0 !important;
  flex-shrink: 0 !important;
}
`;
  if (!css.includes("Full Unclipped Sidebar Logo")) {
    fs.writeFileSync(cssPath, css + "\n" + logoUnclipCss, "utf8");
    console.log("Updated src/app/brand.css to prevent logo clipping!");
  }
}

const pagePath = "src/app/page.tsx";
let s = fs.readFileSync(pagePath, "utf8");
s = s.replace(/objectFit:\s*["']?cover["']?/g, 'objectFit: "contain"');
s = s.replace(/borderRadius:\s*["']?999px["']?/g, 'borderRadius: "6px"');
s = s.replace(/borderRadius:\s*["']?50%["']?/g, 'borderRadius: "6px"');
fs.writeFileSync(pagePath, s, "utf8");
console.log("Normalized logo objectFit and borderRadius in src/app/page.tsx!");
