import type { Stay } from "./store";

export interface MinimalStaySummary {
  id: string;
  guestName: string;
  room: string;
  checkIn: string;
  checkOut: string;
  amountPaid: number;
}

export function vacateStayRecord(
  stay: Stay,
  finalAmountPaid?: number | null
): { cleanedStay: Stay; summary: MinimalStaySummary } {
  const paid =
    typeof finalAmountPaid === "number" && Number.isFinite(finalAmountPaid)
      ? finalAmountPaid
      : Number(stay.advancePayment) || 0;

  const checkOutIso = new Date().toISOString();

  const cleanedStay: Stay = {
    ...stay,
    status: "checked-out",
    checkOut: checkOutIso,
    advancePayment: paid,
    idNumber: "",
    idType: "",
    dob: "",
    address: "",
    frontPhoto: "",
    backPhoto: "",
    livePhoto: "",
  };

  const summary: MinimalStaySummary = {
    id: stay.id,
    guestName: stay.name,
    room: stay.room,
    checkIn: stay.checkIn,
    checkOut: checkOutIso,
    amountPaid: paid,
  };

  return { cleanedStay, summary };
}
