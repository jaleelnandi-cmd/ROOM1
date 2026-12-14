const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

s = s.replace(
  /\{guest \? <>Occupied[\s\S]*?<\/small>/g,
  `<small>{guest ? <>Occupied{guest.checkOut && <span style={{ display: "block", marginTop: "2px", color: "#dc2626", fontWeight: 700, fontSize: "10px", lineHeight: 1.15 }}>Up to {new Date(guest.checkOut).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · {new Date(guest.checkOut).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>}</> : booking ? fmtDate(booking.arrival) : "Open"}</small>`
);

fs.writeFileSync(p, s, "utf8");
console.log("Fixed Stay checkOut typing on home room tiles!");
