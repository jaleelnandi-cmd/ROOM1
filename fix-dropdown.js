const fs = require("fs");
const p = "src/app/page.tsx";
let s = fs.readFileSync(p, "utf8");

const idx = s.indexOf("bookingForm.rooms");
console.log("Found bookingForm.rooms at:", idx);

const target = 'value={candidate}>Room {candidate}</option>';
const replacement = 'value={candidate}>Room {candidate}{(upcomingBookings.some((b) => bookingRooms(b).includes(candidate) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure)) || activeStays.some((st) => st.room === candidate && overlaps(bookingForm.arrival, bookingForm.departure, st.checkIn, st.checkOut))) ? " (Booked/Occupied on dates)" : ""}</option>';

if (s.includes(target)) {
  s = s.split(target).join(replacement);
  fs.writeFileSync(p, s, "utf8");
  console.log("Updated room dropdown options with date availability!");
} else {
  console.log("Target option text not found; checking lines around bookingForm.rooms...");
  const lines = s.split(/\r?\n/);
  lines.forEach((l, i) => {
    if (l.includes("bookingForm.rooms") || l.includes("candidate")) {
      console.log((i + 1) + ": " + l.slice(0, 220));
    }
  });
}
