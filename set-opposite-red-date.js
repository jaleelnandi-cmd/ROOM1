const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const startToken = '<div className="room-grid">';
const endToken = '</div></section><section className="panel upcoming-panel';
const i1 = s.indexOf(startToken);
const i2 = s.indexOf(endToken, i1);

if (i1 !== -1 && i2 !== -1) {
  const cleanRoomGrid = `${startToken}{property?.rooms.slice(0, 12).map((room) => { const guest = activeStays.find((st) => st.room === room); const booking = !guest ? nextBookingForRoom(room) : undefined; const outDate = guest?.checkOut ? new Date(guest.checkOut) : null; const shortDate = outDate && !Number.isNaN(outDate.getTime()) ? outDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : ""; return <button className={\`room-tile \${guest ? "room-occupied" : booking ? "room-booked" : "room-available"}\`} key={room} onClick={() => guest ? setSelectedStay(guest) : booking ? setSelectedBooking(booking) : openCheckin(room)}><div className="room-tile-top"><BedDouble size={17} strokeWidth={1.8} /><span className="room-status-dot" /></div><strong>{room}</strong><small style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px", width: "100%" }}><span>{guest ? "Occupied" : booking ? fmtDate(booking.arrival) : "Open"}</span>{guest && shortDate && <span style={{ color: "#dc2626", fontWeight: 700, fontSize: "9.5px", lineHeight: 1, whiteSpace: "nowrap" }}>{shortDate}</span>}</small></button>; })}`;
  s = s.slice(0, i1) + cleanRoomGrid + s.slice(i2);
  fs.writeFileSync(p, s, "utf8");
  console.log("Updated room tiles: removed Up to, placed red date on opposite side!");
} else {
  console.log("Could not locate .room-grid boundaries:", { i1, i2 });
}
