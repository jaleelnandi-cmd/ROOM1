const fs = require("fs");
const p = "src/app/page.tsx";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
const idx = 1299;
lines[idx] = lines[idx].replace(
  /\? " \(Booked on these dates\)" : ""/g,
  '? " (Booked/Occupied on dates)" : ""'
).replace(
  /upcomingBookings\.some\(\(b\) => bookingRooms\(b\)\.includes\(candidate\) && overlaps\(bookingForm\.arrival, bookingForm\.departure, b\.arrival, b\.departure\)\)/g,
  '(upcomingBookings.some((b) => bookingRooms(b).includes(candidate) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure)) || activeStays.some((st) => st.room === candidate && overlaps(bookingForm.arrival, bookingForm.departure, st.checkIn, st.checkOut)))'
);
fs.writeFileSync(p, lines.join("\n"), "utf8");
console.log("Updated line 1300 with both upcomingBookings and activeStays!");
