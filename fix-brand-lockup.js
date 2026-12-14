const fs = require("fs");

const pagePath = "src/app/page.tsx";
const pageContent = fs.readFileSync(pagePath, "utf8");
const brandIdx = pageContent.indexOf("function Brand");
if (brandIdx !== -1) {
  console.log("--- Brand component in page.tsx ---");
  console.log(pageContent.slice(brandIdx, brandIdx + 600));
}

const cssPath = "src/app/brand.css";
let css = fs.readFileSync(cssPath, "utf8");

const lockupFix = `
/* CLEAN SIDEBAR BRAND LOCKUP & LOGO */
.sidebar-brand-lockup {
  display: flex !important;
  align-items: center !important;
  gap: 10px !important;
  padding: 6px 4px !important;
}
.sidebar-brand-lockup > :first-child {
  width: 46px !important;
  height: 46px !important;
  min-width: 46px !important;
  max-width: 46px !important;
  min-height: 46px !important;
  max-height: 46px !important;
  border-radius: 10px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  overflow: hidden !important;
  flex-shrink: 0 !important;
}
.sidebar-brand-lockup img {
  width: 100% !important;
  height: 100% !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: cover !important;
  border-radius: 10px !important;
  margin: 0 !important;
  padding: 0 !important;
}
.sidebar-brand-copy {
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  line-height: 1.2 !important;
}
`;

if (!css.includes("CLEAN SIDEBAR BRAND LOCKUP & LOGO")) {
  fs.writeFileSync(cssPath, css + "\n" + lockupFix, "utf8");
  console.log("Applied CLEAN SIDEBAR BRAND LOCKUP & LOGO to src/app/brand.css");
}
