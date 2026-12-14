const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const target = '<small>{guest ? "Occupied" : booking ? fmtDate(booking.arrival) : "Open"}</small>';
const replacement = `<small>{guest ? <>Occupied{(guest.checkOut || guest.checkout || guest.check_out || guest.departure || guest.endDate || guest.toDate) && <span style={{ display: "block", marginTop: "2px", color: "#dc2626", fontWeight: 700, fontSize: "10px", lineHeight: 1.15 }}>Up to {new Date(guest.checkOut || guest.checkout || guest.check_out || guest.departure || guest.endDate || guest.toDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · {new Date(guest.checkOut || guest.checkout || guest.check_out || guest.departure || guest.endDate || guest.toDate).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>}</> : booking ? fmtDate(booking.arrival) : "Open"}</small>`;

if (s.includes(target)) {
  s = s.split(target).join(replacement);
  fs.writeFileSync(p, s, "utf8");
  console.log("Updated home room tile with red Up to checkout date/time!");
} else {
  console.log("Target string not found — check line 1103.");
}
