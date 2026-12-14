const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const startToken = '<div className="room-grid">';
const endToken = '</div></section><section className="panel upcoming-panel';
const i1 = s.indexOf(startToken);
const i2 = s.indexOf(endToken, i1);

if (i1 !== -1 && i2 !== -1) {
  const cleanRoomGrid = `${startToken}{property?.rooms.slice(0, 12).map((room) => { const guest = activeStays.find((st) => st.room === room); const booking = !guest ? nextBookingForRoom(room) : undefined; return <button className={\`room-tile \${guest ? "room-occupied" : booking ? "room-booked" : "room-available"}\`} key={room} onClick={() => guest ? setSelectedStay(guest) : booking ? setSelectedBooking(booking) : openCheckin(room)}><div className="room-tile-top"><BedDouble size={17} strokeWidth={1.8} /><span className="room-status-dot" /></div><strong>{room}</strong><small>{guest ? <>Occupied{guest.checkOut && <span style={{ display: "block", marginTop: "2px", color: "#dc2626", fontWeight: 700, fontSize: "10px", lineHeight: 1.15 }}>Up to {new Date(guest.checkOut).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · {new Date(guest.checkOut).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>}</> : booking ? fmtDate(booking.arrival) : "Open"}</small></button>; })}`;
  s = s.slice(0, i1) + cleanRoomGrid + s.slice(i2);
  fs.writeFileSync(p, s, "utf8");
  console.log("Cleanly rebuilt .room-grid JSX in src/app/page.tsx!");
} else {
  console.log("Could not locate .room-grid boundaries:", { i1, i2 });
}
