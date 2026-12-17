import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { syncedAccounts, syncedBookings, syncedProperties, syncedStays } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { AppData } from "@/lib/store";
import { ensureSyncedTables } from "@/db/ensure-tables";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const data = await request.json() as AppData;
    if (!data.installationId || !/^[a-f0-9-]{36}$/i.test(data.installationId) || !Array.isArray(data.properties) || !Array.isArray(data.accounts) || !Array.isArray(data.stays) || (data.bookings !== undefined && !Array.isArray(data.bookings))) {
      return NextResponse.json({ error: "Invalid workspace data" }, { status: 400 });
    }
    const bookings = Array.isArray(data.bookings) ? data.bookings : [];
    if (data.stays.length > 10000 || bookings.length > 10000 || data.accounts.length > 100 || data.properties.length > 100) return NextResponse.json({ error: "Workspace too large" }, { status: 413 });
    await ensureSyncedTables();
    await db.transaction(async (tx) => {
      for (const property of data.properties) {
        await tx.insert(syncedProperties).values({ installationId: data.installationId, id: property.id, name: property.name, location: property.location, rooms: property.rooms, adminEmail: property.adminEmail, clientAdminId: property.clientAdminId || null }).onConflictDoUpdate({ target: [syncedProperties.installationId, syncedProperties.id], set: { name: property.name, location: property.location, rooms: property.rooms, adminEmail: property.adminEmail, clientAdminId: property.clientAdminId || null, updatedAt: new Date() } });
      }
      for (const account of data.accounts) {
        await tx.insert(syncedAccounts).values({ installationId: data.installationId, ...account, recoveryEmail: account.recoveryEmail || "", mobile: account.mobile || "" }).onConflictDoUpdate({ target: [syncedAccounts.installationId, syncedAccounts.id], set: { username: account.username, passwordHash: account.passwordHash, role: account.role, propertyId: account.propertyId, name: account.name, recoveryEmail: account.recoveryEmail || "", mobile: account.mobile || "" } });
      }
      for (const stay of data.stays) {
        const { frontPhoto: _frontPhoto, backPhoto: _backPhoto, livePhoto: _livePhoto, idType: _idType, idNumber: _idNumber, ...rawRecord } = stay;
        void _frontPhoto; void _backPhoto; void _livePhoto; void _idType; void _idNumber;
        const record = { ...rawRecord, idType: "", idNumber: "", purposeOfVisit: rawRecord.purposeOfVisit || "", nationality: rawRecord.nationality || "", advancePayment: typeof rawRecord.advancePayment === "number" ? rawRecord.advancePayment : null, bookingId: rawRecord.bookingId || null };
        await tx.insert(syncedStays).values({ installationId: data.installationId, ...record }).onConflictDoUpdate({ target: [syncedStays.installationId, syncedStays.id], set: { propertyId: record.propertyId, name: record.name, mobile: record.mobile, nationality: record.nationality, idType: record.idType, idNumber: record.idNumber, dob: record.dob, address: record.address, room: record.room, checkIn: record.checkIn, checkOut: record.checkOut, purposeOfVisit: record.purposeOfVisit, advancePayment: record.advancePayment, bookingId: record.bookingId, status: record.status, createdBy: record.createdBy } });
      }
      for (const booking of bookings) {
        const { frontPhoto: _bookingFrontPhoto, backPhoto: _bookingBackPhoto, livePhoto: _bookingLivePhoto, ...rawBooking } = booking;
        void _bookingFrontPhoto; void _bookingBackPhoto; void _bookingLivePhoto;
        const rooms = Array.isArray(rawBooking.rooms) && rawBooking.rooms.length ? rawBooking.rooms : rawBooking.room ? [rawBooking.room] : [];
        const record = { ...rawBooking, room: rawBooking.room || rooms[0] || "", rooms, purposeOfVisit: rawBooking.purposeOfVisit || "", nationality: rawBooking.nationality || "", advancePayment: typeof rawBooking.advancePayment === "number" ? rawBooking.advancePayment : null, notes: rawBooking.notes || "", stayId: rawBooking.stayId || null };
        await tx.insert(syncedBookings).values({ installationId: data.installationId, ...record }).onConflictDoUpdate({ target: [syncedBookings.installationId, syncedBookings.id], set: { propertyId: record.propertyId, name: record.name, mobile: record.mobile, nationality: record.nationality, room: record.room, rooms: record.rooms, arrival: record.arrival, departure: record.departure, guests: record.guests, purposeOfVisit: record.purposeOfVisit, advancePayment: record.advancePayment, notes: record.notes, status: record.status, createdBy: record.createdBy, createdAt: record.createdAt, stayId: record.stayId } });
      }
    });
    return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Sync failed", error);
    return NextResponse.json({ error: "Unable to sync right now" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const installationId = request.nextUrl.searchParams.get("installationId");
  if (!installationId || !/^[a-f0-9-]{36}$/i.test(installationId)) return NextResponse.json({ error: "Invalid installation ID" }, { status: 400 });
  try {
    await ensureSyncedTables();
    const [properties, accounts, stays, bookings] = await Promise.all([
      db.select().from(syncedProperties).where(eq(syncedProperties.installationId, installationId)),
      db.select().from(syncedAccounts).where(eq(syncedAccounts.installationId, installationId)),
      db.select().from(syncedStays).where(eq(syncedStays.installationId, installationId)),
      db.select().from(syncedBookings).where(eq(syncedBookings.installationId, installationId)),
    ]);
    return NextResponse.json({ properties, accounts, stays, bookings });
  } catch {
    return NextResponse.json({ error: "Unable to restore right now" }, { status: 500 });
  }
}

