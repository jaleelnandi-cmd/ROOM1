import { pgTable, text, timestamp, jsonb, integer, primaryKey } from "drizzle-orm/pg-core";

export const syncedProperties = pgTable("synced_properties", {
  installationId: text("installation_id").notNull(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  rooms: jsonb("rooms").$type<string[]>().notNull(),
  adminEmail: text("admin_email").notNull(),
  clientAdminId: text("client_admin_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.installationId, table.id] })]);

export const syncedAccounts = pgTable("synced_accounts", {
  installationId: text("installation_id").notNull(),
  id: text("id").notNull(),
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  propertyId: text("property_id").notNull(),
  name: text("name").notNull(),
  recoveryEmail: text("recovery_email").default("").notNull(),
  mobile: text("mobile").default("").notNull(),
}, (table) => [primaryKey({ columns: [table.installationId, table.id] })]);

export const syncedStays = pgTable("synced_stays", {
  installationId: text("installation_id").notNull(),
  id: text("id").notNull(),
  propertyId: text("property_id").notNull(),
  name: text("name").notNull(),
  mobile: text("mobile").notNull(),
  nationality: text("nationality").default("").notNull(),
  idType: text("id_type").notNull(),
  idNumber: text("id_number").notNull(),
  dob: text("dob").notNull(),
  address: text("address").notNull(),
  room: text("room").notNull(),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  purposeOfVisit: text("purpose_of_visit").default("").notNull(),
  advancePayment: integer("advance_payment"),
  bookingId: text("booking_id"),
  status: text("status").notNull(),
  createdBy: text("created_by").notNull(),
}, (table) => [primaryKey({ columns: [table.installationId, table.id] })]);

export const syncedBookings = pgTable("synced_bookings", {
  installationId: text("installation_id").notNull(),
  id: text("id").notNull(),
  propertyId: text("property_id").notNull(),
  name: text("name").notNull(),
  mobile: text("mobile").notNull(),
  nationality: text("nationality").default("").notNull(),
  room: text("room").notNull(),
  rooms: jsonb("rooms").$type<string[]>().default([]).notNull(),
  arrival: text("arrival").notNull(),
  departure: text("departure").notNull(),
  guests: integer("guests").default(1).notNull(),
  purposeOfVisit: text("purpose_of_visit").default("").notNull(),
  advancePayment: integer("advance_payment"),
  notes: text("notes").default("").notNull(),
  status: text("status").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull(),
  stayId: text("stay_id"),
}, (table) => [primaryKey({ columns: [table.installationId, table.id] })]);
