import { sql } from "drizzle-orm";
import { db } from "@/db";

let ensured = false;

export async function ensureSyncedTables() {
  if (ensured) return;

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "synced_properties" (
      "installation_id" text NOT NULL,
      "id" text NOT NULL,
      "name" text NOT NULL,
      "location" text NOT NULL,
      "rooms" jsonb NOT NULL,
      "admin_email" text NOT NULL,
      "client_admin_id" text,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "synced_properties_installation_id_id_pk" PRIMARY KEY("installation_id", "id")
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "synced_accounts" (
      "installation_id" text NOT NULL,
      "id" text NOT NULL,
      "username" text NOT NULL,
      "password_hash" text NOT NULL,
      "role" text NOT NULL,
      "property_id" text NOT NULL,
      "name" text NOT NULL,
      "recovery_email" text DEFAULT '' NOT NULL,
      "mobile" text DEFAULT '' NOT NULL,
      CONSTRAINT "synced_accounts_installation_id_id_pk" PRIMARY KEY("installation_id", "id")
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "synced_stays" (
      "installation_id" text NOT NULL,
      "id" text NOT NULL,
      "property_id" text NOT NULL,
      "name" text NOT NULL,
      "mobile" text NOT NULL,
      "nationality" text DEFAULT '' NOT NULL,
      "id_type" text NOT NULL,
      "id_number" text NOT NULL,
      "dob" text NOT NULL,
      "address" text NOT NULL,
      "room" text NOT NULL,
      "check_in" text NOT NULL,
      "check_out" text NOT NULL,
      "purpose_of_visit" text DEFAULT '' NOT NULL,
      "advance_payment" integer,
      "booking_id" text,
      "status" text NOT NULL,
      "created_by" text NOT NULL,
      CONSTRAINT "synced_stays_installation_id_id_pk" PRIMARY KEY("installation_id", "id")
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "synced_bookings" (
      "installation_id" text NOT NULL,
      "id" text NOT NULL,
      "property_id" text NOT NULL,
      "name" text NOT NULL,
      "mobile" text NOT NULL,
      "nationality" text DEFAULT '' NOT NULL,
      "room" text NOT NULL,
      "rooms" jsonb DEFAULT '[]'::jsonb NOT NULL,
      "arrival" text NOT NULL,
      "departure" text NOT NULL,
      "guests" integer DEFAULT 1 NOT NULL,
      "purpose_of_visit" text DEFAULT '' NOT NULL,
      "advance_payment" integer,
      "notes" text DEFAULT '' NOT NULL,
      "status" text NOT NULL,
      "created_by" text NOT NULL,
      "created_at" text NOT NULL,
      "stay_id" text,
      CONSTRAINT "synced_bookings_installation_id_id_pk" PRIMARY KEY("installation_id", "id")
    );
  `);

  ensured = true;
}
