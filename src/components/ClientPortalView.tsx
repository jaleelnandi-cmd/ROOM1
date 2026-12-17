"use client";

import React, { useMemo, useState } from "react";
import type { Stay } from "@/lib/store";

interface ClientPortalViewProps {
  propertyName: string;
  totalRooms: number;
  occupiedOrBookedRooms: number;
  stays: Stay[];
}

export function ClientPortalView({
  propertyName,
  totalRooms,
  occupiedOrBookedRooms,
  stays,
}: ClientPortalViewProps) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const vacantRooms = Math.max(0, totalRooms - occupiedOrBookedRooms);

  const filteredStays = useMemo(() => {
    return stays.filter((s) => {
      const checkInTime = new Date(s.checkIn).getTime();
      if (Number.isNaN(checkInTime)) return false;
      const afterFrom = fromDate ? checkInTime >= new Date(`${fromDate}T00:00:00`).getTime() : true;
      const beforeTo = toDate ? checkInTime <= new Date(`${toDate}T23:59:59.999`).getTime() : true;
      return afterFrom && beforeTo;
    });
  }, [stays, fromDate, toDate]);

  const totalAmount = useMemo(
    () => filteredStays.reduce((acc, s) => acc + (Number(s.advancePayment) || 0), 0),
    [filteredStays]
  );

  const handleDownloadCsv = () => {
    const headers = ["Guest Name", "Room", "Check-In", "Check-Out", "Amount"];
    const rows = filteredStays.map((s) => [
      `"${String(s.name || "").replace(/"/g, '""')}"`,
      `"${String(s.room || "").replace(/"/g, '""')}"`,
      `"${String(s.checkIn || "").replace(/"/g, '""')}"`,
      `"${String(s.checkOut || "").replace(/"/g, '""')}"`,
      String(Number(s.advancePayment) || 0),
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${propertyName || "client"}_statement_${fromDate || "all"}_${toDate || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> CLIENT PORTAL
          </div>
          <h1>{propertyName}</h1>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Vacant Rooms</div>
          <div className="stat-value">{vacantRooms}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Booked / Occupied</div>
          <div className="stat-value">{occupiedOrBookedRooms}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Guests (Selected Period)</div>
          <div className="stat-value">{filteredStays.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Amount</div>
          <div className="stat-value">₹{totalAmount.toLocaleString("en-IN")}</div>
        </div>
      </div>

      <section className="panel">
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            Guests: <strong>{filteredStays.length}</strong> · Total Amount:{" "}
            <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="btn-primary"
          >
            Download Excel (CSV)
          </button>
        </div>
      </section>
    </div>
  );
}
