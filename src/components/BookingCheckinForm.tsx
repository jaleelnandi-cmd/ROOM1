"use client";

import React, { useMemo, useState } from "react";
import { getAvailableRoomsForRange } from "@/lib/room-availability";
import type { Booking, Stay } from "@/lib/store";

export interface BookingCheckinPayload {
  mode: "checkin" | "advance";
  startIso: string;
  endIso: string;
  mobile: string;
  name: string;
  address: string;
  purposeOfVisit: string;
  room: string;
  paymentAmount: number;
  frontPhoto: string;
  livePhoto: string;
}

interface BookingCheckinFormProps {
  mode: "checkin" | "advance";
  allRooms: string[];
  bookings: Booking[];
  stays: Stay[];
  onScanId?: (photoDataUrl: string) => Promise<{
    name?: string;
    address?: string;
  } | null>;
  onSubmit: (payload: BookingCheckinPayload) => void;
}

function toInputDateTime(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function BookingCheckinForm({
  mode,
  allRooms,
  bookings,
  stays,
  onScanId,
  onSubmit,
}: BookingCheckinFormProps) {
  const defaultStart = useMemo(() => {
    const d = new Date();
    if (mode === "advance") d.setDate(d.getDate() + 1);
    return d;
  }, [mode]);

  const defaultEnd = useMemo(() => {
    const d = new Date(defaultStart);
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
    return d;
  }, [defaultStart]);

  const [startLocal, setStartLocal] = useState(() => toInputDateTime(defaultStart));
  const [endLocal, setEndLocal] = useState(() => toInputDateTime(defaultEnd));
  const [mobile, setMobile] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [purposeOfVisit, setPurposeOfVisit] = useState("");
  const [room, setRoom] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [frontPhoto, setFrontPhoto] = useState("");
  const [livePhoto, setLivePhoto] = useState("");
  const [scanning, setScanning] = useState(false);

  const startIso = useMemo(() => new Date(startLocal).toISOString(), [startLocal]);
  const endIso = useMemo(() => new Date(endLocal).toISOString(), [endLocal]);

  const availableRooms = useMemo(
    () =>
      getAvailableRoomsForRange({
        allRooms,
        startIso,
        endIso,
        bookings,
        stays,
      }),
    [allRooms, startIso, endIso, bookings, stays]
  );

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "id" | "live"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      if (target === "live") {
        setLivePhoto(dataUrl);
        return;
      }
      setFrontPhoto(dataUrl);
      if (onScanId) {
        setScanning(true);
        try {
          const parsed = await onScanId(dataUrl);
          if (parsed?.name && !name) setName(parsed.name);
          if (parsed?.address && !address) setAddress(parsed.address);
        } finally {
          setScanning(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;
    onSubmit({
      mode,
      startIso,
      endIso,
      mobile: mobile.trim(),
      name: name.trim(),
      address: address.trim(),
      purposeOfVisit: purposeOfVisit.trim(),
      room,
      paymentAmount: Number(paymentAmount) || 0,
      frontPhoto,
      livePhoto,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4 rounded-xl border p-4">
      <div className="text-sm font-bold">
        {mode === "checkin" ? "Check-in" : "Advance Booking"}
      </div>

      {/* 1. Date first */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs space-y-1">
          <span>1. Check-in / Arrival Date & Time</span>
          <input
            type="datetime-local"
            value={startLocal}
            onChange={(e) => {
              setStartLocal(e.target.value);
              setRoom("");
            }}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>
        <label className="text-xs space-y-1">
          <span>Check-out / Departure Date & Time</span>
          <input
            type="datetime-local"
            value={endLocal}
            onChange={(e) => {
              setEndLocal(e.target.value);
              setRoom("");
            }}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>
      </div>

      {/* 2. Mobile number */}
      <label className="block text-xs space-y-1">
        <span>2. Customer Mobile Number</span>
        <input
          type="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="Enter mobile number"
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
      </label>

      {/* 3. Photo & ID Scan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs space-y-1">
          <span>3. ID Card Scan / Upload {scanning ? "(Reading...)" : ""}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFileChange(e, "id")}
            className="w-full rounded-lg border p-2 text-xs"
          />
        </label>
        <label className="text-xs space-y-1">
          <span>Guest Photo</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFileChange(e, "live")}
            className="w-full rounded-lg border p-2 text-xs"
          />
        </label>
      </div>

      {/* 4. Guest Details (Name, Address, Purpose of Visit) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="text-xs space-y-1">
          <span>4. Customer Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>
        <label className="text-xs space-y-1">
          <span>Address</span>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>
        <label className="text-xs space-y-1">
          <span>Purpose of Visit</span>
          <input
            type="text"
            value={purposeOfVisit}
            onChange={(e) => setPurposeOfVisit(e.target.value)}
            placeholder="Reason for visit"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>
      </div>

      {/* 5. Available Rooms for selected date */}
      <label className="block text-xs space-y-1">
        <span>5. Available Rooms ({availableRooms.length} vacant for selected dates)</span>
        <select
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">
            {availableRooms.length ? "Select an available room" : "No rooms available for these dates"}
          </option>
          {availableRooms.map((r) => (
            <option key={r} value={r}>
              Room {r}
            </option>
          ))}
        </select>
      </label>

      {/* 6. Payment & Submit */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="text-xs space-y-1">
          <span>6. Payment Amount (₹)</span>
          <input
            type="number"
            min="0"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
            placeholder="0"
            className="w-40 rounded-lg border px-3 py-2 text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={!room}
          className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          {mode === "checkin" ? "Submit Check-in" : "Confirm Booking"}
        </button>
      </div>
    </form>
  );
}
