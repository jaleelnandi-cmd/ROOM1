"use client";

import React from "react";
import { BedDouble, CalendarCheck, Plus } from "lucide-react";
import type { Booking, Stay } from "@/lib/store";

interface UserReceptionViewProps {
  propertyName: string;
  rooms: string[];
  activeStays: Stay[];
  availableRooms: string[];
  nextBookingForRoom: (room: string) => Booking | undefined;
  fmtDate: (iso: string) => string;
  onOpenCheckin: (room?: string) => void;
  onOpenBooking: (room?: string) => void;
  onSelectStay: (stay: Stay) => void;
  onSelectBooking: (booking: Booking) => void;
}

export function UserReceptionView({
  propertyName,
  rooms,
  activeStays,
  availableRooms,
  nextBookingForRoom,
  fmtDate,
  onOpenCheckin,
  onOpenBooking,
  onSelectStay,
  onSelectBooking,
}: UserReceptionViewProps) {
  const bookedOrOccupiedCount = Math.max(0, rooms.length - availableRooms.length);

  return (
    <div className="reception-mobile-view">
      <div className="page-heading reception-mobile-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> {propertyName}
          </div>
          <h1>{propertyName}</h1>
        </div>
        <div className="heading-actions reception-mobile-actions">
          <button type="button" className="btn-secondary" onClick={() => onOpenBooking()}>
            <CalendarCheck size={18} /> Advance Booking
          </button>
          <button type="button" className="btn-primary" onClick={() => onOpenCheckin()}>
            <Plus size={19} /> Check-in
          </button>
        </div>
      </div>

      <section className="panel rooms-panel reception-mobile-panel">
        <div className="panel-heading">
          <div>
            <h2>Rooms</h2>
            <p>
              Available: {availableRooms.length} · Booked / Occupied: {bookedOrOccupiedCount}
            </p>
          </div>
        </div>

        <div className="room-grid reception-mobile-grid">
          {rooms.map((room) => {
            const guest = activeStays.find((s) => s.room === room);
            const booking = !guest ? nextBookingForRoom(room) : undefined;
            const isBooked = Boolean(guest || booking);

            return (
              <button
                type="button"
                key={room}
                className={`room-tile ${isBooked ? "room-occupied" : "room-available"}`}
                style={
                  isBooked
                    ? { backgroundColor: "#ffe4e6", borderColor: "#fda4af", color: "#4c0519" }
                    : { backgroundColor: "#dcfce7", borderColor: "#86efac", color: "#052e16" }
                }
                onClick={() =>
                  guest ? onSelectStay(guest) : booking ? onSelectBooking(booking) : onOpenCheckin(room)
                }
              >
                <div className="room-tile-top">
                  <BedDouble size={18} strokeWidth={1.8} />
                  <span className="room-status-dot" />
                </div>
                <strong>Room {room}</strong>
                <small>
                  {guest
                    ? `Booked · ${guest.name}`
                    : booking
                      ? `Booked · ${booking.name} (${fmtDate(booking.arrival)})`
                      : "Available"}
                </small>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
