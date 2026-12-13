import { openDB } from "idb";

export type Role = "super-admin" | "client" | "staff";
export type Account = { id: string; username: string; passwordHash: string; role: Role; propertyId: string; name: string; recoveryEmail?: string; mobile?: string };
export type Property = { id: string; name: string; location: string; rooms: string[]; adminEmail: string; clientAdminId?: string };
export type Stay = { id: string; propertyId: string; name: string; mobile: string; nationality?: string; idType: string; idNumber: string; dob: string; address: string; room: string; checkIn: string; checkOut: string; purposeOfVisit?: string; advancePayment?: number | null; bookingId?: string; status: "active" | "checked-out"; frontPhoto?: string; backPhoto?: string; livePhoto?: string; createdBy: string };
export type BookingStatus = "booked" | "checked-in" | "cancelled";
export type Booking = { id: string; propertyId: string; name: string; mobile: string; nationality?: string; room: string; rooms: string[]; arrival: string; departure: string; guests: number; purposeOfVisit: string; advancePayment: number | null; notes: string; frontPhoto?: string; backPhoto?: string; livePhoto?: string; status: BookingStatus; createdBy: string; createdAt: string; stayId?: string };
export type AppData = { installationId: string; accounts: Account[]; properties: Property[]; stays: Stay[]; bookings: Booking[]; updatedAt: string };

const DB_NAME = "staywise-offline-v1";
const STORE = "workspace";

export function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function sha256Fallback(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < paddedLen; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(7, w[j - 15]) ^ rotr(18, w[j - 15]) ^ (w[j - 15] >>> 3);
      const s1 = rotr(17, w[j - 2]) ^ rotr(19, w[j - 2]) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let j = 0; j < 64; j++) {
      const s1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + s1 + ch + k[j] + w[j]) >>> 0;
      const s0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  return h.map((v) => v.toString(16).padStart(8, "0")).join("");
}

export async function passwordHash(password: string) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const bytes = new TextEncoder().encode(password);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return sha256Fallback(password);
    }
  }
  return sha256Fallback(password);
}

async function database() {
  return openDB(DB_NAME, 1, { upgrade(db) { db.createObjectStore(STORE); } });
}

export async function saveData(data: AppData) {
  const db = await database();
  await db.put(STORE, data, "data");
}

export async function loadData(): Promise<AppData> {
  const db = await database();
  const stored = await db.get(STORE, "data") as AppData | undefined;
  if (stored) {
    const accounts = await Promise.all(stored.accounts.map(async (account) => {
      const role = ((account.role as unknown as string) === "admin" ? "client" : account.role) as Role;
      const base = { ...account, role, recoveryEmail: account.recoveryEmail || "", mobile: account.mobile || "" };
      if (role === "super-admin" && (account.username.toLowerCase() === "superadmin" || account.id === "super-admin-demo")) {
        return { ...base, username: "STARTECH77", passwordHash: await passwordHash("Nandi@2043"), name: "StarTech Admin", recoveryEmail: "nandistartech@gmail.com", mobile: "9633974974" };
      }
      return base;
    }));
    if (!accounts.some((account) => account.role === "super-admin")) {
      accounts.push({ id: "super-admin-demo", username: "STARTECH77", passwordHash: await passwordHash("Nandi@2043"), role: "super-admin", propertyId: stored.properties[0]?.id || "fern-house", name: "StarTech Admin", recoveryEmail: "nandistartech@gmail.com", mobile: "9633974974" });
    }
    const fallbackClientId = accounts.find((account) => account.role === "client")?.id || "admin-demo";
    return {
      ...stored,
      accounts,
      properties: stored.properties.map((property) => ({
        ...property,
        clientAdminId: property.clientAdminId || accounts.find((account) => account.role === "client" && account.propertyId === property.id)?.id || fallbackClientId,
      })),
      bookings: Array.isArray(stored.bookings) ? stored.bookings.map((booking) => ({
        ...booking,
        room: booking.room || booking.rooms?.[0] || "",
        rooms: Array.isArray(booking.rooms) && booking.rooms.length ? booking.rooms : booking.room ? [booking.room] : [],
        frontPhoto: booking.frontPhoto || "",
        backPhoto: booking.backPhoto || "",
        livePhoto: booking.livePhoto || "",
        nationality: booking.nationality || "",
      })) : [],
      stays: stored.stays.map((stay) => ({
        ...stay,
        purposeOfVisit: stay.purposeOfVisit || "",
        advancePayment: typeof stay.advancePayment === "number" ? stay.advancePayment : null,
        livePhoto: stay.livePhoto || "",
        nationality: stay.nationality || "",
      })),
    };
  }
  const today = new Date();
  const ago = (days: number, hour = 14) => { const d = new Date(today); d.setDate(d.getDate() - days); d.setHours(hour, 20, 0, 0); return d.toISOString(); };
  const later = (days: number) => { const d = new Date(today); d.setDate(d.getDate() + days); d.setHours(11, 0, 0, 0); return d.toISOString(); };
  const propertyId = "fern-house";
  const data: AppData = {
    installationId: makeUuid(),
    updatedAt: new Date().toISOString(),
    properties: [{ id: propertyId, name: "The Fern House", location: "Munnar, Kerala", rooms: ["101", "102", "103", "104", "105", "106", "201", "202", "203", "204", "205", "206"], adminEmail: "nandistartech@gmail.com", clientAdminId: "admin-demo" }],
    accounts: [
      { id: "super-admin-demo", username: "STARTECH77", passwordHash: await passwordHash("Nandi@2043"), role: "super-admin", propertyId, name: "StarTech Admin", recoveryEmail: "nandistartech@gmail.com", mobile: "9633974974" },
      { id: "admin-demo", username: "admin", passwordHash: await passwordHash("admin123"), role: "client", propertyId, name: "Alex Morgan", recoveryEmail: "admin@example.com" },
      { id: "staff-demo", username: "reception", passwordHash: await passwordHash("staff123"), role: "staff", propertyId, name: "Jamie Lee", recoveryEmail: "reception@example.com" },
    ],
    stays: [
      { id: "demo-1", propertyId, name: "Olivia Bennett", mobile: "9876543210", nationality: "Indian", idType: "Passport", idNumber: "P4829017", dob: "1992-06-14", address: "Bangalore, Karnataka", room: "102", checkIn: ago(1, 15), checkOut: later(1), purposeOfVisit: "Tourism", advancePayment: 2000, status: "active", createdBy: "reception" },
      { id: "demo-2", propertyId, name: "Arjun Mehta", mobile: "9898989898", idType: "Aadhaar Card", idNumber: "XXXX XXXX 4821", dob: "1988-03-22", address: "Pune, Maharashtra", room: "104", checkIn: ago(0, 10), checkOut: later(2), purposeOfVisit: "Business", advancePayment: null, status: "active", createdBy: "reception" },
      { id: "demo-3", propertyId, name: "Sophia Chen", mobile: "9123456780", nationality: "Singaporean", idType: "Passport", idNumber: "E7392048", dob: "1995-11-08", address: "Singapore", room: "203", checkIn: ago(0, 12), checkOut: later(3), purposeOfVisit: "Tourism", advancePayment: 3000, status: "active", createdBy: "admin" },
      { id: "demo-4", propertyId, name: "Noah Williams", mobile: "9001234567", idType: "Driving License", idNumber: "DL0420180042108", dob: "1990-02-18", address: "Mumbai, Maharashtra", room: "101", checkIn: ago(7), checkOut: ago(5), purposeOfVisit: "Family visit", advancePayment: 1000, status: "checked-out", createdBy: "reception" },
      { id: "demo-5", propertyId, name: "Maya Patel", mobile: "9876501234", idType: "Aadhaar Card", idNumber: "XXXX XXXX 9012", dob: "1997-09-03", address: "Ahmedabad, Gujarat", room: "205", checkIn: ago(5), checkOut: ago(3), purposeOfVisit: "Tourism", advancePayment: null, status: "checked-out", createdBy: "admin" },
    ],
    bookings: [
      { id: "booking-demo-1", propertyId, name: "Rohan Sharma", mobile: "9812345670", nationality: "Indian", room: "105", rooms: ["105", "106"], arrival: later(1), departure: later(3), guests: 4, purposeOfVisit: "Tourism", advancePayment: 1500, notes: "Called to confirm two quiet rooms.", status: "booked", createdBy: "reception", createdAt: ago(0, 9) },
      { id: "booking-demo-2", propertyId, name: "Priya Nair", mobile: "9847012345", room: "202", rooms: ["202"], arrival: later(2), departure: later(4), guests: 3, purposeOfVisit: "Family visit", advancePayment: null, notes: "", status: "booked", createdBy: "admin", createdAt: ago(1, 11) },
    ],
  };
  await saveData(data);
  return data;
}

export function toLocalInput(iso: string) {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export interface CheckoutCounts {
  totalCheckIns: number;
  totalCheckOuts: number;
}

export function applyCheckoutCleanup<TStay extends { id: string; room: string; status?: string }>(params: {
  stays: TStay[];
  stayId: string;
  currentCounts?: CheckoutCounts;
}) {
  const { stays, stayId, currentCounts } = params;
  const remainingStays = stays.filter((s) => s.id !== stayId);

  const nextCounts: CheckoutCounts = {
    totalCheckIns: currentCounts?.totalCheckIns ?? stays.length,
    totalCheckOuts: (currentCounts?.totalCheckOuts ?? 0) + 1,
  };

  return {
    stays: remainingStays,
    counts: nextCounts,
  };
}
