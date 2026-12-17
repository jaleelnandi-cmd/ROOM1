"use client";

import React from "react";
import type { GridRoomItem, RoomRole } from "./RoomGrid";

interface RoomCardsProps {
  rooms: GridRoomItem[];
  role: RoomRole;
  onSelectVacant?: (roomNumber: string) => void;
  onSelectBooked?: (room: GridRoomItem) => void;
}

export function RoomCards({
  rooms,
  role,
  onSelectVacant,
  onSelectBooked,
}: RoomCardsProps) {
  const canEdit = role === "user" || role === "admin";
  const bookedCount = rooms.filter(
    (r) => r.status === "occupied" || r.status === "due"
  ).length;
  const vacantCount = rooms.length - bookedCount;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-emerald-950">
          Vacant (Available): {vacantCount}
        </span>
        <span className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-rose-950">
          Booked / Occupied: {bookedCount}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {rooms.map((room) => {
          const isBooked = room.status === "occupied" || room.status === "due";
          return (
            <button
              key={room.roomNumber}
              type="button"
              disabled={!canEdit}
              onClick={() => {
                if (!canEdit) return;
                if (isBooked) onSelectBooked?.(room);
                else onSelectVacant?.(room.roomNumber);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                isBooked
                  ? "border-rose-300 bg-rose-50 text-rose-950"
                  : "border-emerald-300 bg-emerald-50 text-emerald-950"
              } ${canEdit ? "hover:shadow-sm cursor-pointer" : "cursor-default"}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-sm font-bold">Room {room.roomNumber}</span>
                <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold">
                  {isBooked ? "Booked" : "Vacant"}
                </span>
              </div>
              <div className="mt-1.5 text-xs truncate">
                {isBooked ? room.guestName || "Booked / Occupied" : "Available"}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
