"use client";

import React from "react";

export type RoomRole = "admin" | "client" | "user";

export interface GridRoomItem {
  roomNumber: string;
  status: "available" | "occupied" | "due";
  guestName?: string;
  checkOutLabel?: string;
}

interface RoomGridProps {
  rooms: GridRoomItem[];
  role: RoomRole;
  onSelectAvailable?: (roomNumber: string) => void;
  onSelectOccupied?: (room: GridRoomItem) => void;
}

function getRoomCardClasses(status: GridRoomItem["status"]) {
  if (status === "occupied") {
    return "border-amber-300 bg-amber-50/90 text-amber-950";
  }
  if (status === "due") {
    return "border-rose-300 bg-rose-50/90 text-rose-950";
  }
  return "border-emerald-300 bg-emerald-50/90 text-emerald-950";
}

export function RoomGrid({
  rooms,
  role,
  onSelectAvailable,
  onSelectOccupied,
}: RoomGridProps) {
  const canMutate = role === "admin" || role === "user";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
      {rooms.map((room) => {
        const isOccupied = room.status === "occupied" || room.status === "due";
        const isClickable = canMutate;

        return (
          <button
            key={room.roomNumber}
            type="button"
            disabled={!isClickable}
            onClick={() => {
              if (!canMutate) return;
              if (isOccupied) {
                onSelectOccupied?.(room);
              } else {
                onSelectAvailable?.(room.roomNumber);
              }
            }}
            className={`rounded-xl border p-3 text-left transition ${getRoomCardClasses(
              room.status,
            )} ${
              isClickable
                ? "hover:shadow-sm cursor-pointer"
                : "opacity-95 cursor-default"
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-sm font-bold">Room {room.roomNumber}</span>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase bg-white/80">
                {room.status === "available"
                  ? "Vacant"
                  : room.status === "due"
                    ? "Checkout Due"
                    : "Occupied"}
              </span>
            </div>

            <div className="mt-2 text-xs truncate">
              {isOccupied ? room.guestName || "Active Guest" : "Ready for Check-in"}
            </div>

            {room.checkOutLabel && (
              <div className="mt-1 text-[11px] opacity-80 truncate">
                {room.checkOutLabel}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
