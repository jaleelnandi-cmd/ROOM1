import type { Booking, Stay } from "./store";

export function hasDateOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = new Date(startA).getTime();
  const a2 = new Date(endA).getTime();
  const b1 = new Date(startB).getTime();
  const b2 = new Date(endB).getTime();
  if ([a1, a2, b1, b2].some((n) => Number.isNaN(n))) return false;
  return a1 < b2 && b1 < a2;
}

export function getAvailableRoomsForRange(params: {
  allRooms: string[];
  startIso: string;
  endIso: string;
  bookings: Booking[];
  stays: Stay[];
}): string[] {
  const { allRooms, startIso, endIso, bookings, stays } = params;

  return allRooms.filter((room) => {
    const bookedClash = bookings.some((b) => {
      if (b.status !== "booked") return false;
      const rooms = Array.isArray(b.rooms) && b.rooms.length ? b.rooms : b.room ? [b.room] : [];
      return rooms.includes(room) && hasDateOverlap(startIso, endIso, b.arrival, b.departure);
    });

    const stayClash = stays.some(
      (s) => s.status === "active" && s.room === room && hasDateOverlap(startIso, endIso, s.checkIn, s.checkOut)
    );

    return !bookedClash && !stayClash;
  });
}
