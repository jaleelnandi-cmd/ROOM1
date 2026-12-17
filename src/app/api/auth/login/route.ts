import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { syncedAccounts, syncedBookings, syncedProperties, syncedStays } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSyncedTables } from "@/db/ensure-tables";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body?.identifier || "").trim().toLowerCase();
    const pwdHash = String(body?.passwordHash || "").trim();

    if (!identifier || !pwdHash) {
      return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
    }

    await ensureSyncedTables();
    const allAccounts = await db.select().from(syncedAccounts);
    const matchedAccount = allAccounts.find(
      (a) =>
        (a.username.trim().toLowerCase() === identifier ||
          String(a.mobile || "").trim().toLowerCase() === identifier) &&
        a.passwordHash === pwdHash
    );

    if (!matchedAccount) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const instId = matchedAccount.installationId;
    const [properties, accounts, stays, bookings] = await Promise.all([
      db.select().from(syncedProperties).where(eq(syncedProperties.installationId, instId)),
      db.select().from(syncedAccounts).where(eq(syncedAccounts.installationId, instId)),
      db.select().from(syncedStays).where(eq(syncedStays.installationId, instId)),
      db.select().from(syncedBookings).where(eq(syncedBookings.installationId, instId)),
    ]);

    return NextResponse.json({
      ok: true,
      account: matchedAccount,
      workspace: {
        installationId: instId,
        properties,
        accounts,
        stays,
        bookings,
      },
    });
  } catch (error) {
    console.error("Auth login failed", error);
    return NextResponse.json({ error: "Unable to sign in right now", detail: error instanceof Error ? `${error.message} | cause: ${(error as { cause?: { message?: string; code?: string } }).cause?.message || ""} | code: ${(error as { cause?: { code?: string }; code?: string }).cause?.code || (error as { code?: string }).code || ""}` : String(error) }, { status: 500 });
  }
}
