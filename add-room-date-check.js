const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const marker = '.map((candidate) => <option key={candidate} value={candidate}>Room {candidate}</option>)';
const replacement = '.map((candidate) => { const taken = Boolean(candidate && upcomingBookings.some((b) => bookingRooms(b).includes(candidate) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure))); return <option key={candidate} value={candidate}>Room {candidate}{taken ? " (Booked on these dates)" : ""}</option>; })';

if (s.includes(marker)) {
  s = s.split(marker).join(replacement);
  fs.writeFileSync(p, s, "utf8");
  console.log("Updated booking room dropdown with booked status for selected dates!");
} else {
  console.log("Marker not found or already updated.");
}
