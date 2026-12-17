"use client";

import React, { useMemo, useState } from "react";
import type { MinimalStaySummary } from "@/lib/vacate-cleanup";

interface ClientOwnerViewProps {
  propertyName: string;
  totalRooms: number;
  bookedOrOccupiedRooms: number;
  records: MinimalStaySummary[];
}

export function ClientOwnerView({
  propertyName,
  totalRooms,
  bookedOrOccupiedRooms,
  records,
}: ClientOwnerViewProps) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const vacantRooms = Math.max(0, totalRooms - bookedOrOccupiedRooms);

  const filtered = useMemo(() => {
    return records.filter((item) => {
      const start = new Date(item.checkIn).getTime();
      if (Number.isNaN(start)) return false;
      const afterFrom = fromDate ? start >= new Date(`${fromDate}T00:00:00`).getTime() : true;
      const beforeTo = toDate ? start <= new Date(`${toDate}T23:59:59.999`).getTime() : true;
      return afterFrom && beforeTo;
    });
  }, [records, fromDate, toDate]);

  const totalAmount = useMemo(
    () => filtered.reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0),
    [filtered]
  );

  const exportCsv = () => {
    const header = ["Guest Name", "Room", "Check-In", "Check-Out", "Amount Paid"];
    const rows = filtered.map((r) => [
      `"${r.guestName.replace(/"/g, '""')}"`,
      `"${r.room.replace(/"/g, '""')}"`,
      `"${r.checkIn}"`,
      `"${r.checkOut}"`,
      String(Number(r.amountPaid) || 0),
    ]);
    const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${propertyName || "statement"}_${fromDate || "all"}_${toDate || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
          <div className="text-xs font-medium">Vacant Rooms</div>
          <div className="mt-1 text-2xl font-bold">{vacantRooms}</div>
        </div>
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-950">
          <div className="text-xs font-medium">Booked / Occupied</div>
          <div className="mt-1 text-2xl font-bold">{bookedOrOccupiedRooms}</div>
        </div>
      </div>

      <div className="rounded-xl border p-4 space-y-3">
        <div className="text-sm font-semibold">Date Range Statement ({propertyName})</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs space-y-1">
            <span>From Date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs space-y-1">
            <span>To Date</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-sm">
            Guests: <strong>{filtered.length}</strong> · Total Amount:{" "}
            <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-neutral-50"
          >
            Download Excel (CSV)
          </button>
        </div>
      </div>
    </div>
  );
}
