const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const helperAnchor = "const upcomingBookings =";
const helperInsert = `const formatUpToLabel = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return \`Up to \${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · \${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}\`;
  };
  const stayForRoomTile = (roomNumber: string) => activeStays.find((st) => st.room === roomNumber);
  `;

if (!s.includes("formatUpToLabel") && s.includes(helperAnchor)) {
  s = s.replace(helperAnchor, helperInsert + helperAnchor);
}

s = s.replace(/\s*·\s*Till\s+\$\{formatTillLabel\(activeStayForRoom\(room\)\?\.checkOut\)\}/g, "");

const occMarker = '{occupied ? "Occupied" : booked ? "Booked" : "Open"}';
const occReplacement = `<>{occupied ? "Occupied" : booked ? "Booked" : "Open"}{occupied && stayForRoomTile(room)?.checkOut && <span style={{ display: "block", marginTop: "3px", color: "#dc2626", fontWeight: 700, fontSize: "11px", lineHeight: 1.2 }}>{formatUpToLabel(stayForRoomTile(room)?.checkOut)}</span>}</>`;

if (s.includes(occMarker) && !s.includes("stayForRoomTile(room)?.checkOut")) {
  s = s.split(occMarker).join(occReplacement);
}

fs.writeFileSync(p, s, "utf8");
console.log("Added red Up-To date label on occupied home room tiles!");
