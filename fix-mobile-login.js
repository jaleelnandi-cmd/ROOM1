const fs = require("fs");

const cssPath = "src/app/brand.css";
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, "utf8");
  const mobileCleanCss = `
/* Clean Full-White Mobile Login & Auth Screen */
@media (max-width: 768px) {
  .auth-shell,
  .login-shell,
  .auth-page,
  .login-backdrop,
  .auth-backdrop {
    background: #ffffff !important;
    min-height: 100dvh !important;
    width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: space-between !important;
  }
  .auth-card,
  .login-card,
  .auth-panel,
  .login-panel {
    background: #ffffff !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    max-width: 100% !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 16px 18px 24px !important;
  }
  .auth-logo,
  .login-logo,
  .auth-brand-logo {
    position: static !important;
    transform: none !important;
    margin: 0 auto 8px !important;
    max-height: 52px !important;
    width: auto !important;
  }
  .auth-footer,
  .login-footer,
  .auth-links,
  .login-bottom-bar {
    width: 100% !important;
    background: #f8fafc !important;
    border-top: 1px solid #e2e8f0 !important;
    padding: 12px 14px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 10px !important;
    flex-wrap: wrap !important;
  }
}
`;
  if (!css.includes("Clean Full-White Mobile Login & Auth Screen")) {
    fs.writeFileSync(cssPath, css + "\n" + mobileCleanCss, "utf8");
    console.log("Appended clean mobile auth CSS to src/app/brand.css");
  }
}

const pagePath = "src/app/page.tsx";
let s = fs.readFileSync(pagePath, "utf8");

const signInMarker = "Sign in to StarTech";
if (s.includes(signInMarker) && !s.includes("mobile-top-app-bar")) {
  const topBarSnippet = `<div className="mobile-top-app-bar" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 4px 14px", borderBottom: "1px solid #f1f5f9", marginBottom: "14px" }}><span style={{ fontWeight: 800, fontSize: "15px", color: "#0f172a", letterSpacing: "0.02em" }}>StarTech</span><a href="#login-form-start" style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a", textDecoration: "none", padding: "5px 10px", borderRadius: "999px", background: "#f1f5f9" }}>Login</a></div><div id="login-form-start" />`;
  s = s.replace(signInMarker, topBarSnippet + signInMarker);
  fs.writeFileSync(pagePath, s, "utf8");
  console.log("Added top mobile brand/login bar in src/app/page.tsx");
}
