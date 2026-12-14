const fs = require("fs");

const mobileAuthCss = `
/* MOBILE FULL-WHITE LOGIN & TOP LOGO LAYOUT */
@media (max-width: 768px) {
  html,
  body,
  main,
  .main-area,
  .auth-screen,
  .login-screen,
  .login-wrap,
  .auth-wrap,
  .auth-container,
  .login-container {
    background: #ffffff !important;
    background-color: #ffffff !important;
    background-image: none !important;
    min-height: 100dvh !important;
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
  }

  .auth-card,
  .login-card,
  .auth-box,
  .login-box,
  .auth-panel,
  .login-panel {
    background: #ffffff !important;
    background-color: #ffffff !important;
    background-image: none !important;
    border: none !important;
    outline: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    min-height: 100dvh !important;
    margin: 0 !important;
    padding: 20px 18px 28px 18px !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: flex-start !important;
  }

  .auth-card::before,
  .auth-card::after,
  .login-card::before,
  .login-card::after,
  .auth-screen::before,
  .auth-screen::after,
  .login-screen::before,
  .login-screen::after {
    display: none !important;
    content: none !important;
  }

  .auth-brand,
  .login-brand,
  .auth-logo,
  .login-logo,
  .brand-wrap,
  .brand {
    order: -10 !important;
    position: static !important;
    transform: none !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    margin: 0 auto 14px auto !important;
    padding-top: 4px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
  }

  .auth-brand img,
  .login-brand img,
  .auth-logo img,
  .login-logo img,
  .brand-wrap img,
  .brand img,
  .brand-wordmark {
    width: 68px !important;
    height: 68px !important;
    max-width: 68px !important;
    max-height: 68px !important;
    object-fit: contain !important;
    border-radius: 14px !important;
    margin: 0 auto !important;
    display: block !important;
  }
}
`;

for (const file of ["src/app/brand.css", "src/app/globals.css"]) {
  if (fs.existsSync(file)) {
    let css = fs.readFileSync(file, "utf8");
    css = css.replace(/\/\* MOBILE FULL-WHITE LOGIN & TOP LOGO LAYOUT \*\/[\s\S]*?\n\}\n?/, "");
    fs.writeFileSync(file, css + "\n" + mobileAuthCss, "utf8");
    console.log("Applied mobile full-white & top logo layout to " + file);
  }
}
