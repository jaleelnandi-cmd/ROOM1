const fs = require("fs");

const gridFiveCss = `
/* 5-Card Room Grid Format */
.room-grid {
  display: grid !important;
  grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  gap: 10px !important;
}
@media (max-width: 900px) {
  .room-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  }
}
@media (max-width: 520px) {
  .room-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}
`;

for (const file of ["src/app/brand.css", "src/app/globals.css"]) {
  if (fs.existsSync(file)) {
    let css = fs.readFileSync(file, "utf8");
    if (!css.includes("5-Card Room Grid Format")) {
      fs.writeFileSync(file, css + "\n" + gridFiveCss, "utf8");
      console.log("Applied 5-card grid format to " + file);
    }
  }
}
