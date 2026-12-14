const fs = require("fs");

const cssPath = "src/app/brand.css";
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, "utf8");
  const sidebarFixCss = `
/* Clean Sidebar Brand & Logo Arrangement (No Overlap) */
.sidebar-brand,
.sidenav-brand,
.brand-header,
.side-brand,
aside .brand,
.app-sidebar .brand-box {
  display: flex !important;
  align-items: center !important;
  gap: 10px !important;
  padding: 14px 14px !important;
  min-height: 64px !important;
  overflow: hidden !important;
  position: relative !important;
  background-image: none !important;
}
.sidebar-brand img,
.sidenav-brand img,
.brand-header img,
.side-brand img,
aside img.brand-logo,
.app-sidebar img {
  position: static !important;
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  max-width: 36px !important;
  max-height: 36px !important;
  object-fit: contain !important;
  border-radius: 8px !important;
  margin: 0 !important;
  flex-shrink: 0 !important;
}
.sidebar-brand .brand-text,
.sidenav-brand .brand-text,
.brand-header .brand-text,
.side-brand .brand-text,
.app-sidebar .brand-title,
.app-sidebar .brand-sub {
  position: static !important;
  margin: 0 !important;
  line-height: 1.2 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
`;
  if (!css.includes("Clean Sidebar Brand & Logo Arrangement (No Overlap)")) {
    fs.writeFileSync(cssPath, css + "\n" + sidebarFixCss, "utf8");
    console.log("Appended sidebar logo & text layout fix to src/app/brand.css");
  }
}

const pagePath = "src/app/page.tsx";
let s = fs.readFileSync(pagePath, "utf8");
s = s.replace(
  /<img([^>]*?)style=\{\{([^}]*?)position:\s*["']?(?:absolute|fixed)["']?([^}]*?)\}\}/g,
  '<img$1style={{$2position: "static"$3}}'
);
fs.writeFileSync(pagePath, s, "utf8");
console.log("Checked and normalized any positioned sidebar/brand images in src/app/page.tsx");
