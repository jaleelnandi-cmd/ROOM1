const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const helperAnchor = "const upcomingBookings =";
const helperInsert = `const formatTillLabel = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return \`Till \${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · \${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}\`;
  };
  const activeStayForRoom = (roomNumber: string) => activeStays.find((st) => st.room === roomNumber);
  `;

if (!s.includes("formatTillLabel") && s.includes(helperAnchor)) {
  s = s.replace(helperAnchor, helperInsert + helperAnchor);
}

const occTextMarker = '{occupied ? "Occupied" : booked ? "Booked" : "Open"}';
const occTextReplacement = '{occupied ? "Occupied" : booked ? "Booked" : "Open"}{occupied && activeStayForRoom(room)?.checkOut ? \` · \${formatTillLabel(activeStayForRoom(room)?.checkOut)}\` : ""}';

if (s.includes(occTextMarker) && !s.includes("activeStayForRoom(room)?.checkOut")) {
  s = s.split(occTextMarker).join(occTextReplacement);
}

const stripMarker = '<div className="upcoming-section">';
const stripBlock = `${stripMarker}{activeStays.length > 0 && <div style={{ position: "sticky", bottom: "10px", zIndex: 20, margin: "12px 0", padding: "10px 12px", borderRadius: "12px", background: "rgba(255,255,255,0.96)", border: "1px solid #cbd5e1", boxShadow: "0 8px 24px rgba(15,23,42,0.12)", backdropFilter: "blur(6px)" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}><strong style={{ fontSize: "12px", color: "#0f172a" }}>Occupied Rooms — Free After</strong><span style={{ fontSize: "11px", color: "#475569" }}>{activeStays.length} active</span></div><div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{activeStays.map((st) => { const nextB = nextBookingForRoom(st.room); return <span key={st.id} style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11px", padding: "4px 9px", borderRadius: "999px", background: "#dcfce7", color: "#14532d", border: "1px solid #86efac", fontWeight: 600 }}><span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#16a34a" }} />Room {st.room}: {formatTillLabel(st.checkOut)}{nextB ? \` · Next booking: \${new Date(nextB.arrival).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}\` : ""}</span>; })}</div></div>}`;

if (s.includes(stripMarker) && !s.includes("Occupied Rooms — Free After")) {
  s = s.replace(stripMarker, stripBlock);
}

fs.writeFileSync(p, s, "utf8");
console.log("Added till-date to room tiles and sticky scroll bar!");
