"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Activity, ArrowDownRight, ArrowRight, BedDouble, Building2, CalendarCheck, CalendarDays, Camera, Check, CheckCircle2, ChevronDown, ChevronRight, Cloud, CloudOff, Download, Home, Hotel, ImagePlus, Info, LayoutDashboard, LogOut, Mail, MapPin, Menu, MoreHorizontal, Pencil, Phone, PhoneCall, Plus, Printer, Search, Settings, Share2, ShieldCheck, Smartphone, Sparkles, UserPlus, Users, Wallet, Wifi, X } from "lucide-react";
import { loadData, makeUuid, passwordHash, saveData, toLocalInput, type Account, type AppData, type Booking, type Property, type Stay } from "@/lib/store";
import { makeReceipt } from "@/lib/receipt";
import { LOGONEW_IMAGE } from "@/lib/logonew-image";
import { extractIdDetails } from "@/lib/id-ocr";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type Tab = "overview" | "clients" | "bookings" | "guests" | "rooms" | "team" | "settings" | "contact" | "about" | "reports";
type Portal = "client" | "user" | "admin";
type ReceiptPreviewState = { stay: Stay; property: Property; receiptLabel: string; statusLabel: string };
type BookingSummaryFilter = "none" | "upcoming" | "today" | "advance" | "total";

const PORTALS: {
  id: Portal;
  title: string;
  audience: string;
  description: string;
  demo: string;
  demoUser: string;
  demoPass: string;
}[] = [
  {
    id: "client",
    title: "Client App",
    audience: "Owner / Manager",
    description: "Manage your property, rooms, guests, bookings and reception users.",
    demo: "admin / admin123",
    demoUser: "admin",
    demoPass: "admin123",
  },
  {
    id: "user",
    title: "User App",
    audience: "Reception Staff",
    description: "Day-to-day check-ins, bookings, room status and guest calls.",
    demo: "reception / staff123",
    demoUser: "reception",
    demoPass: "staff123",
  },
  {
    id: "admin",
    title: "Admin Portal",
    audience: "Client Setup",
    description: "Create client properties, client logins and open any client portal.",
    demo: "STARTECH77 / Nandi@2043",
    demoUser: "STARTECH77",
    demoPass: "Nandi@2043",
  },
];
const STARTECH_CONTACT = { mobile: "9633974974", email: "startechnandi@gmail.com", address: "StartechCSC, Pallikkara Road, Katalur post, Calicut, Kerala, 673529" };
const STARTECH_ABOUT = "Welcome to Startech CSC — your trusted partner for custom software solutions and reliable online digital services. We specialize in building user-friendly web and mobile applications alongside fast, hassle-free online service support, document processing, and digital assistance for individuals and businesses. Our goal is to make technology simple, accessible, and efficient for everyone.";
type FormValues = Omit<Stay, "id" | "propertyId" | "status" | "createdBy" | "bookingId" | "advancePayment" | "purposeOfVisit"> & { advancePayment: string; purposeOfVisit: string };
type BookingFormValues = { name: string; mobile: string; nationality: string; rooms: string[]; arrival: string; departure: string; guests: string; purposeOfVisit: string; advancePayment: string; notes: string; frontPhoto: string; backPhoto: string; livePhoto: string };
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const fmtMoney = (amount?: number | null) => typeof amount === "number" ? `₹${amount.toLocaleString("en-IN")}` : "—";
const pdfFilename = (propertyName: string, date = new Date()) => {
  const pad = (value: number) => String(value).padStart(2, "0");
  const safeProperty = propertyName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "Property";
  return `${safeProperty}_${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}.pdf`;
};
const phoneHref = (mobile: string) => `tel:${mobile.replace(/[^\d+]/g, "")}`;
const overlaps = (startA: string, endA: string, startB: string, endB: string) => new Date(startA).getTime() < new Date(endB).getTime() && new Date(startB).getTime() < new Date(endA).getTime();
const bookingRooms = (booking: Booking) => Array.isArray(booking.rooms) && booking.rooms.length ? booking.rooms : booking.room ? [booking.room] : [];
const initials = (name: string) => name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
const colors = ["peach", "lavender", "mint", "sand", "blue"];
const emptyForm = (): FormValues => { const now = new Date(); const checkout = new Date(now.getTime() + 24 * 60 * 60 * 1000); checkout.setHours(11, 0, 0, 0); return { name: "", mobile: "", nationality: "", idType: "Aadhaar Card", idNumber: "", dob: "", address: "", room: "", checkIn: now.toISOString(), checkOut: checkout.toISOString(), purposeOfVisit: "", advancePayment: "", frontPhoto: "", backPhoto: "", livePhoto: "" }; };
const emptyBookingForm = (): BookingFormValues => { const arrival = new Date(); arrival.setDate(arrival.getDate() + 1); arrival.setHours(14, 0, 0, 0); const departure = new Date(arrival); departure.setDate(departure.getDate() + 1); departure.setHours(11, 0, 0, 0); return { name: "", mobile: "", nationality: "", rooms: [], arrival: arrival.toISOString(), departure: departure.toISOString(), guests: "1", purposeOfVisit: "", advancePayment: "", notes: "", frontPhoto: "", backPhoto: "", livePhoto: "" }; };

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const scale = Math.min(1, 1300 / Math.max(img.width, img.height)); const canvas = document.createElement("canvas"); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale); const ctx = canvas.getContext("2d"); if (!ctx) { URL.revokeObjectURL(url); reject(new Error("Could not process image")); return; } ctx.drawImage(img, 0, 0, canvas.width, canvas.height); URL.revokeObjectURL(url); resolve(canvas.toDataURL("image/jpeg", 0.78)); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read image")); }; img.src = url;
  });
}

async function preprocessForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = dataUrl;
    img.onload = () => {
      try {
        const scale = Math.min(1, 2200 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = image.data;
        let min = 255, max = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          if (lum < min) min = lum;
          if (lum > max) max = lum;
        }
        const range = Math.max(1, max - min);
        for (let i = 0; i < pixels.length; i += 4) {
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          let out = ((lum - min) * 255) / range;
          out = Math.pow(out / 255, 0.85) * 255; // gentle gamma lift for faded IDs
          pixels[i] = pixels[i + 1] = pixels[i + 2] = out;
        }
        ctx.putImageData(image, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.92));
      } catch (error) { reject(error); }
    };
    img.onerror = () => reject(new Error("Could not preprocess image"));
    img.src = url;
  });
}

function Brand({ small = false }: { small?: boolean }) {
  return <div className={`brand ${small ? "brand-small" : ""}`}>
    {/* A bundled PNG keeps the reference lettering identical on every device. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="brand-wordmark" src="/startech%20logo.png?v=6" width={512} height={512} alt="StarTech" draggable={false} />
  </div>;
}

export default function HomePage() {
  const [data, setData] = useState<AppData | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab | "reports">("overview");
  const [activePropertyId, setActivePropertyId] = useState("");
  const [showPropertyMenu, setShowPropertyMenu] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [search, setSearch] = useState("");
  const [guestFilter, setGuestFilter] = useState<"all" | "active" | "checked-out">("all");
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [portal, setPortal] = useState<Portal>("client");
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryIdentifier, setRecoveryIdentifier] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [online, setOnline] = useState(true);
  const [syncState, setSyncState] = useState<"synced" | "syncing" | "offline">("synced");
  const [toast, setToast] = useState("");
  const [ocrBusy, setOcrBusy] = useState(false);
  const [returningName, setReturningName] = useState("");
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: "", username: "", password: "", propertyId: "", recoveryEmail: "", mobile: "" });
  const [reportMode, setReportMode] = useState<"month" | "day" | "range">("month");
  const [reportMonth, setReportMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [reportDay, setReportDay] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reportFrom, setReportFrom] = useState<string>(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); });
  const [reportTo, setReportTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reportPropertyId, setReportPropertyId] = useState<string>("all");
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [propertyForm, setPropertyForm] = useState({ name: "", location: "", rooms: "", adminEmail: "" });
  const [showClientForm, setShowClientForm] = useState(false);
  const [clientForm, setClientForm] = useState({ propertyName: "", location: "", ownerName: "", username: "", password: "", adminEmail: "", recoveryEmail: "", mobile: "", rooms: "" });
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [selectedStay, setSelectedStay] = useState<Stay | null>(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingForm, setBookingForm] = useState<BookingFormValues>(emptyBookingForm);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [bookingFilter, setBookingFilter] = useState<"upcoming" | "all" | "checked-in" | "cancelled">("upcoming");
  const [bookingSummaryFilter, setBookingSummaryFilter] = useState<BookingSummaryFilter>("none");
  const [bookingSearch, setBookingSearch] = useState("");
  const [receiptPreview, setReceiptPreview] = useState<ReceiptPreviewState | null>(null);
  const bookingListRef = useRef<HTMLDivElement>(null);
  const [checkinBookingId, setCheckinBookingId] = useState("");
  const [checkinBookingRooms, setCheckinBookingRooms] = useState<string[]>([]);
  const [checkinRooms, setCheckinRooms] = useState<string[]>([""]);
  const [settingEmail, setSettingEmail] = useState("");
  const [settingRooms, setSettingRooms] = useState("");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [homeInfoSection, setHomeInfoSection] = useState<"none" | "about" | "contacts" | "admin">("none");
  const usernameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData().then((loaded) => {
      setData(loaded); setActivePropertyId(loaded.properties[0]?.id || "");
      const existing = localStorage.getItem("staywise-session");
      if (existing && loaded.accounts.some((a) => a.id === existing)) setUserId(existing);
      else setShowRolePicker(true);
    }).catch(() => setToast("Unable to open local storage. Check browser permissions."));
    setOnline(navigator.onLine);
    setIsInstalled(window.matchMedia("(display-mode: standalone)").matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onOnline = () => setOnline(true); const onOffline = () => setOnline(false);
    const onBeforeInstall = (e: Event) => { e.preventDefault(); setInstallPrompt(e as BeforeInstallPromptEvent); };
    const onInstalled = () => { setIsInstalled(true); setInstallPrompt(null); setShowInstallModal(false); setToast("StarTech installed on your device."); };
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall); window.addEventListener("appinstalled", onInstalled);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => setSwReady(true))
        .catch(() => setSwReady(false));
    }
    return () => {
      window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall); window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    const desktopMenu = window.matchMedia("(min-width: 721px)");
    const syncMenuVisibility = () => setIsMenuOpen(desktopMenu.matches);
    syncMenuVisibility();
    desktopMenu.addEventListener("change", syncMenuVisibility);
    return () => desktopMenu.removeEventListener("change", syncMenuVisibility);
  }, []);

  useEffect(() => {
    if (!showRolePicker) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setShowRolePicker(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showRolePicker]);

  const triggerNativeInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") { setInstallPrompt(null); setShowInstallModal(false); }
  };

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(""), 4500); return () => clearTimeout(id); }, [toast]);
  useEffect(() => {
    if (!data) return;
    saveData(data).catch(() => setToast("Could not save locally. Free up storage and try again."));
    if (!online) { setSyncState("offline"); return; }
    setSyncState("syncing");
    const timer = setTimeout(async () => {
      try { const response = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); if (!response.ok) throw new Error("Sync failed"); setSyncState("synced"); }
      catch { setSyncState("offline"); }
    }, 1200);
    return () => clearTimeout(timer);
  }, [data, online]);

  const updateData = useCallback((updater: (prev: AppData) => AppData) => { setData((prev) => prev ? { ...updater(prev), updatedAt: new Date().toISOString() } : prev); }, []);
  const user = data?.accounts.find((a) => a.id === userId);
  const isSuperAdmin = user?.role === "super-admin";
  const isClient = user?.role === "client";
  const isStaff = user?.role === "staff";
  const canManage = Boolean(isSuperAdmin || isClient);
  const portalName = isSuperAdmin ? "Admin Portal" : isClient ? "Client App" : "User App";
  const roleLabel = isSuperAdmin ? "StarTech Admin" : isClient ? "Client Admin" : "Reception User";
  const visibleProperties = !data || !user ? [] : isSuperAdmin ? data.properties : isClient ? data.properties.filter((p) => p.clientAdminId === user.id || p.id === user.propertyId) : data.properties.filter((p) => p.id === user.propertyId);
  const property = visibleProperties.find((p) => p.id === (isStaff ? user?.propertyId : activePropertyId)) || visibleProperties[0];
  const visibleAccounts = !data || !user ? [] : isSuperAdmin ? data.accounts : isClient ? data.accounts.filter((a) => a.id === user.id || (a.role === "staff" && visibleProperties.some((p) => p.id === a.propertyId))) : data.accounts.filter((a) => a.id === user.id);
  const stays = useMemo(() => data?.stays.filter((s) => s.propertyId === property?.id).sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime()) || [], [data, property?.id]);
  const bookings = useMemo(() => data?.bookings.filter((b) => b.propertyId === property?.id).sort((a, b) => new Date(a.arrival).getTime() - new Date(b.arrival).getTime()) || [], [data, property?.id]);
  const formatTillLabel = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `Till ${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
  };
  const activeStayForRoom = (roomNumber: string) => activeStays.find((st) => st.room === roomNumber);
  const formatUpToLabel = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `Up to ${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
  };
  const stayForRoomTile = (roomNumber: string) => activeStays.find((st) => st.room === roomNumber);
  const upcomingBookings = bookings.filter((b) => b.status === "booked");
  const activeStays = stays.filter((s) => s.status === "active");
  const occupiedRooms = new Set(activeStays.map((s) => s.room));
  const availableRooms = property?.rooms.filter((r) => !occupiedRooms.has(r)) || [];
  const checkedInRoomsForBooking = (booking: Booking) => new Set(stays.filter((s) => s.bookingId === booking.id).map((s) => s.room));
  const bookedRoomNumbers = new Set(upcomingBookings.flatMap((b) => bookingRooms(b).filter((room) => !occupiedRooms.has(room) && !checkedInRoomsForBooking(b).has(room))));
  const nextBookingForRoom = (room: string) => upcomingBookings.find((b) => bookingRooms(b).includes(room) && !checkedInRoomsForBooking(b).has(room));
  const recentStays = stays.slice(0, 5);
  const allStays = data?.stays || [];
  const allBookings = data?.bookings || [];
  const clientAccounts = data?.accounts.filter((account) => account.role === "client") || [];
  const staffAccounts = data?.accounts.filter((account) => account.role === "staff") || [];
  const accountForUsername = (username: string) => data?.accounts.find((account) => account.username.toLowerCase() === username.toLowerCase());
  const bookingCountsForProperty = (propertyId: string) => {
    const advanceBookings = allBookings.filter((booking) => booking.propertyId === propertyId);
    const checkIns = allStays.filter((stay) => stay.propertyId === propertyId);
    return { advanceBookings: advanceBookings.length, checkIns: checkIns.length, total: advanceBookings.length + checkIns.length };
  };
  const bookingCountsForAccount = (account: Account) => {
    const advanceBookings = allBookings.filter((booking) => booking.createdBy.toLowerCase() === account.username.toLowerCase());
    const checkIns = allStays.filter((stay) => stay.createdBy.toLowerCase() === account.username.toLowerCase());
    return { advanceBookings: advanceBookings.length, checkIns: checkIns.length, total: advanceBookings.length + checkIns.length };
  };
  const adminActivities = [
    ...allBookings.map((booking) => {
      const actor = accountForUsername(booking.createdBy);
      const activityProperty = data?.properties.find((item) => item.id === booking.propertyId);
      return {
        id: `booking-${booking.id}`,
        time: booking.createdAt,
        type: "Advance booking" as const,
        actorName: actor?.name || booking.createdBy,
        actorUsername: booking.createdBy,
        actorRole: actor?.role || "user",
        propertyId: booking.propertyId,
        clientName: activityProperty?.name || "Client",
        guestName: booking.name,
        mobile: booking.mobile,
        details: `Room${bookingRooms(booking).length > 1 ? "s" : ""} ${bookingRooms(booking).join(", ")} · Arrives ${fmtDate(booking.arrival)} · ${fmtMoney(booking.advancePayment)} advance`,
        status: booking.status === "booked" ? "Booked" : booking.status === "checked-in" ? "Checked in" : "Cancelled",
      };
    }),
    ...allStays.map((stay) => {
      const actor = accountForUsername(stay.createdBy);
      const activityProperty = data?.properties.find((item) => item.id === stay.propertyId);
      return {
        id: `stay-${stay.id}`,
        time: stay.checkIn,
        type: "Check-in" as const,
        actorName: actor?.name || stay.createdBy,
        actorUsername: stay.createdBy,
        actorRole: actor?.role || "user",
        propertyId: stay.propertyId,
        clientName: activityProperty?.name || "Client",
        guestName: stay.name,
        mobile: stay.mobile,
        details: `Room ${stay.room} · Checked in ${fmtDate(stay.checkIn)} · ${fmtMoney(stay.advancePayment)} advance`,
        status: stay.status === "active" ? "Checked in" : "Checked out",
      };
    }),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  const todayAdminActivities = adminActivities.filter((activity) => new Date(activity.time).toDateString() === new Date().toDateString());
  const adminTotalBookingActivities = allBookings.length + allStays.length;
  const selectedCheckinRooms = [...new Set(checkinRooms.filter(Boolean))];
  const effectiveCheckinRoomCount = checkinBookingRooms.length || selectedCheckinRooms.length || 1;
  const goHome = () => {
    setTab("overview");
    if (window.innerWidth <= 720) setIsMenuOpen(false);
    window.setTimeout(() => document.querySelector(".content")?.scrollTo({ top: 0, behavior: "smooth" }), 40);
  };
  const openReceiptPreview = (stay: Stay, receiptLabel: string, statusLabel: string) => {
    if (!property) return;
    setReceiptPreview({ stay, property, receiptLabel, statusLabel });
  };
  const downloadReceiptPreview = () => {
    if (!receiptPreview) return;
    makeReceipt(receiptPreview.stay, receiptPreview.property, {
      receiptLabel: receiptPreview.receiptLabel,
      statusLabel: receiptPreview.statusLabel,
    }).save(pdfFilename(receiptPreview.property.name));
  };
  const printReceiptPreview = () => window.print();

  const sendTextEmail = async (to: string, subject: string, text: string) => {
    if (navigator.onLine) {
      try {
        const response = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, subject, text }) });
        if (response.ok) return true;
      } catch { /* fall through to mail app */ }
    }
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    return true;
  };
  const recoverAccount = async (event: FormEvent) => {
    event.preventDefault(); if (!data) return;
    setRecoveryBusy(true); setRecoveryMessage("");
    try {
      const recovery = recoveryEmail.trim().toLowerCase();
      const identifier = recoveryIdentifier.trim().toLowerCase();
      const matches = data.accounts.filter((account) => (account.recoveryEmail || "").toLowerCase() === recovery);
      const expectedRole = portal === "admin" ? "super-admin" : portal === "client" ? "client" : "staff";
      let account: Account | undefined = matches.find((item) => item.role === expectedRole) || matches.find((item) => !identifier || item.username.toLowerCase() === identifier) || matches[0];
      if (account && identifier && account.username.toLowerCase() !== identifier) account = undefined;
      if (!account) { setRecoveryMessage("If that recovery ID exists, recovery details were sent. Check the recovery mailbox."); return; }
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
      let tempPassword = "Star";
      const randomBytes = new Uint8Array(9);
      if (crypto.getRandomValues) crypto.getRandomValues(randomBytes); else for (let i = 0; i < randomBytes.length; i++) randomBytes[i] = Math.floor(Math.random() * 256);
      for (let i = 0; i < randomBytes.length; i++) tempPassword += alphabet[randomBytes[i] % alphabet.length];
      const newHash = await passwordHash(tempPassword);
      const updatedData: AppData = { ...data, accounts: data.accounts.map((item) => item.id === account.id ? { ...item, passwordHash: newHash } : item), updatedAt: new Date().toISOString() };
      setData(updatedData); await saveData(updatedData);
      const subject = "StarTech account recovery details";
      const body = `Hello ${account.name},\n\nYour StarTech ${account.role === "super-admin" ? "Admin Portal" : account.role === "client" ? "Client App" : "User App"} recovery details were requested.\n\nUser ID / username: ${account.username}\nTemporary password: ${tempPassword}\nRecovery email: ${account.recoveryEmail || recovery}\n${account.mobile ? `Mobile: ${account.mobile}\n` : ""}Please sign in and change this temporary password immediately.\n\nIf you did not request this, contact your administrator.`;
      await sendTextEmail(account.recoveryEmail || recovery, subject, body);
      setRecoveryMessage(`Recovery details sent to ${account.recoveryEmail || recovery}. A new temporary password was generated.`);
      setToast("Recovery email sent. Check the recovery mailbox.");
    } catch { setRecoveryMessage("Could not send recovery email right now. Try again when online."); }
    finally { setRecoveryBusy(false); }
  };
  const login = async (event: FormEvent) => {
    event.preventDefault(); if (!data) return;
    const hash = await passwordHash(loginPassword);
    const found = data.accounts.find((a) => a.username.toLowerCase() === loginName.trim().toLowerCase() && a.passwordHash === hash);
    if (!found) { setLoginError("That username or password doesn’t look right."); return; }
    const expectedRole = portal === "admin" ? "super-admin" : portal === "client" ? "client" : "staff";
    if (found.role !== expectedRole) {
      const correctPortal = found.role === "super-admin" ? "Admin Portal" : found.role === "client" ? "Client App" : "User App";
      setPortal(found.role === "super-admin" ? "admin" : found.role === "client" ? "client" : "user");
      setLoginError(`This account belongs to the ${correctPortal}. We switched the selection — press Sign in again to continue.`);
      return;
    }
    setUserId(found.id); setActivePropertyId(found.propertyId); localStorage.setItem("staywise-session", found.id); setLoginError(""); setLoginPassword(""); setTab("overview"); setShowRolePicker(false);
  };
  const logout = () => { localStorage.removeItem("staywise-session"); localStorage.setItem("staywise-visited", "1"); setUserId(null); setIsMenuOpen(false); setTab("overview"); setShowRolePicker(true); };
  const openPortalLogin = (target: Portal) => { localStorage.removeItem("staywise-session"); localStorage.setItem("staywise-visited", "1"); setPortal(target); setLoginError(""); setLoginName(""); setLoginPassword(""); setUserId(null); setIsMenuOpen(false); setTab("overview"); setShowRolePicker(false); };
  const openCheckin = (room = "") => { setForm({ ...emptyForm(), room }); setCheckinRooms([room]); setReturningName(""); setCheckinBookingId(""); setCheckinBookingRooms([]); setShowForm(true); };
  const openBooking = (room = "") => { setBookingForm({ ...emptyBookingForm(), rooms: room ? [room] : [] }); setShowBookingForm(true); };
  const openBookingCheckin = (booking: Booking, requestedRoom?: string) => {
    const previous = stays.find((s) => s.mobile.replace(/\D/g, "") === booking.mobile.replace(/\D/g, ""));
    const checkedRooms = checkedInRoomsForBooking(booking);
    const room = requestedRoom || bookingRooms(booking).find((value) => !checkedRooms.has(value)) || booking.room;
    const now = new Date();
    const arrival = new Date(booking.arrival);
    setForm({
      ...emptyForm(),
      name: booking.name,
      mobile: booking.mobile,
      nationality: booking.nationality || previous?.nationality || "",
      room,
      checkIn: (arrival.getTime() > now.getTime() ? arrival : now).toISOString(),
      checkOut: booking.departure,
      purposeOfVisit: booking.purposeOfVisit || previous?.purposeOfVisit || "",
      advancePayment: booking.advancePayment === null ? "" : String(booking.advancePayment),
      idType: previous?.idType || "Aadhaar Card",
      idNumber: previous?.idNumber || "",
      dob: previous?.dob || "",
      address: previous?.address || "",
      frontPhoto: booking.frontPhoto || previous?.frontPhoto || "",
      backPhoto: booking.backPhoto || previous?.backPhoto || "",
      livePhoto: booking.livePhoto || previous?.livePhoto || "",
    });
    setReturningName(previous ? previous.name : "");
    setCheckinBookingId(booking.id);
    setCheckinBookingRooms([]);
    setCheckinRooms([room]);
    setSelectedBooking(null);
    setShowForm(true);
  };
  const openAllBookingCheckin = (booking: Booking) => {
    const remainingRooms = bookingRooms(booking).filter((room) => !checkedInRoomsForBooking(booking).has(room));
    if (!remainingRooms.length) return;
    const previous = stays.find((s) => s.mobile.replace(/\D/g, "") === booking.mobile.replace(/\D/g, ""));
    const now = new Date();
    const arrival = new Date(booking.arrival);
    setForm({
      ...emptyForm(),
      name: booking.name,
      mobile: booking.mobile,
      nationality: booking.nationality || previous?.nationality || "",
      room: remainingRooms[0],
      checkIn: (arrival.getTime() > now.getTime() ? arrival : now).toISOString(),
      checkOut: booking.departure,
      purposeOfVisit: booking.purposeOfVisit || previous?.purposeOfVisit || "",
      advancePayment: booking.advancePayment === null ? "" : String(booking.advancePayment),
      idType: previous?.idType || "Aadhaar Card",
      idNumber: previous?.idNumber || "",
      dob: previous?.dob || "",
      address: previous?.address || "",
      frontPhoto: booking.frontPhoto || previous?.frontPhoto || "",
      backPhoto: booking.backPhoto || previous?.backPhoto || "",
      livePhoto: booking.livePhoto || previous?.livePhoto || "",
    });
    setReturningName(previous ? previous.name : "");
    setCheckinBookingId(booking.id);
    setCheckinBookingRooms(remainingRooms);
    setCheckinRooms(remainingRooms);
    setSelectedBooking(null);
    setShowForm(true);
  };
  const checkinRoomRows = checkinRooms.length ? checkinRooms : [""];
  const setDirectCheckinRoom = (index: number, room: string) => {
    setCheckinRooms((prev) => {
      const rows = prev.length ? [...prev] : [""];
      rows[index] = room;
      return rows;
    });
    if (index === 0) setForm((prev) => ({ ...prev, room }));
  };
  const addDirectCheckinRoom = () => {
    const rows = checkinRooms.length ? checkinRooms : [""];
    if (rows.some((room) => !room)) { setToast("Select the current room before adding another room."); return; }
    if (rows.length >= availableRooms.length) { setToast("All available rooms have already been added to this check-in."); return; }
    setCheckinRooms([...rows, ""]);
  };
  const removeDirectCheckinRoom = (index: number) => {
    setCheckinRooms((prev) => {
      const rows = prev.length ? [...prev] : [""];
      rows.splice(index, 1);
      return rows.length ? rows : [""];
    });
  };
  const changeForm = (key: keyof FormValues, value: string) => {
    if (key === "room" && !checkinBookingRooms.length) setCheckinRooms([value]);
    if (key === "mobile" && data) {
      const found = stays.find((s) => s.mobile.replace(/\D/g, "") === value.replace(/\D/g, "") && value.replace(/\D/g, "").length >= 8);
      if (found) { setForm((prev) => ({ ...prev, mobile: value, name: found.name, idType: found.idType, idNumber: found.idNumber, dob: found.dob, address: found.address, purposeOfVisit: prev.purposeOfVisit || found.purposeOfVisit || "", frontPhoto: found.frontPhoto || "", backPhoto: found.backPhoto || "", livePhoto: found.livePhoto || "", nationality: prev.nationality || found.nationality || "" })); setReturningName(found.name); return; }
      setReturningName("");
    }
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const changeBookingForm = (key: keyof BookingFormValues, value: string) => {
    if (key === "mobile") {
      const digits = value.replace(/\D/g, "");
      const previous = stays.find((s) => s.mobile.replace(/\D/g, "") === digits && digits.length >= 8) || bookings.find((b) => b.mobile.replace(/\D/g, "") === digits && digits.length >= 8);
      if (previous) {
        setBookingForm((prev) => ({ ...prev, mobile: value, name: prev.name || previous.name, nationality: prev.nationality || previous.nationality || "", purposeOfVisit: prev.purposeOfVisit || previous.purposeOfVisit || "", frontPhoto: prev.frontPhoto || previous.frontPhoto || "", backPhoto: prev.backPhoto || previous.backPhoto || "", livePhoto: prev.livePhoto || previous.livePhoto || "" }));
        return;
      }
    }
    setBookingForm((prev) => ({ ...prev, [key]: value }));
  };
  const bookingRoomRows = bookingForm.rooms.length ? bookingForm.rooms : [""];
  const setBookingRoom = (index: number, room: string) => {
    setBookingForm((prev) => {
      const rows = prev.rooms.length ? [...prev.rooms] : [""];
      rows[index] = room;
      return { ...prev, rooms: rows };
    });
  };
  const addBookingRoom = () => {
    const rows = bookingForm.rooms.length ? bookingForm.rooms : [""];
    if (rows.some((room) => !room)) { setToast("Select the current room before adding another room."); return; }
    if (rows.length >= (property?.rooms.length || 0)) { setToast("All rooms have already been added to this booking."); return; }
    setBookingForm((prev) => ({ ...prev, rooms: [...rows, ""] }));
  };
  const removeBookingRoom = (index: number) => {
    setBookingForm((prev) => {
      const rows = prev.rooms.length ? [...prev.rooms] : [""];
      rows.splice(index, 1);
      return { ...prev, rooms: rows };
    });
  };
  const uploadBookingPhoto = async (event: ChangeEvent<HTMLInputElement>, key: "frontPhoto" | "backPhoto" | "livePhoto") => {
    const file = event.target.files?.[0]; if (!file) return;
    try { changeBookingForm(key, await compressPhoto(file)); setToast(`${key === "frontPhoto" ? "Front ID" : key === "backPhoto" ? "Back ID" : "Guest live"} photo attached to this booking`); }
    catch { setToast("Photo could not be processed. Try another photo."); }
  };
  const saveBooking = (event: FormEvent) => {
    event.preventDefault(); if (!property || !user) return;
    const advancePayment = bookingForm.advancePayment.trim() ? Number(bookingForm.advancePayment) : null;
    const guests = Number(bookingForm.guests);
    const selectedRooms = [...new Set(bookingForm.rooms.filter(Boolean))];
    if (bookingForm.mobile.replace(/\D/g, "").length < 8) { setToast("Enter a valid mobile number for the booking guest."); return; }
    if (!selectedRooms.length) { setToast("Select at least one room for this advance booking."); return; }
    if (new Date(bookingForm.departure).getTime() <= new Date(bookingForm.arrival).getTime()) { setToast("Departure must be after arrival."); return; }
    if (advancePayment !== null && (!Number.isFinite(advancePayment) || advancePayment < 0)) { setToast("Advance payment cannot be negative."); return; }
    if (!Number.isInteger(guests) || guests < 1 || guests > 50) { setToast("Number of guests must be between 1 and 50."); return; }
    for (const room of selectedRooms) {
      const bookingConflict = upcomingBookings.find((b) => bookingRooms(b).includes(room) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure));
      if (bookingConflict) { setToast(`Room ${room} is already booked for ${bookingConflict.name} during those dates.`); return; }
      const stayConflict = activeStays.find((s) => s.room === room && overlaps(bookingForm.arrival, bookingForm.departure, s.checkIn, s.checkOut));
      if (stayConflict) { setToast(`Room ${room} is occupied by ${stayConflict.name} during those dates.`); return; }
    }
    const booking: Booking = { id: makeUuid(), propertyId: property.id, name: bookingForm.name.trim(), mobile: bookingForm.mobile.trim(), nationality: bookingForm.nationality.trim(), room: selectedRooms[0], rooms: selectedRooms, arrival: bookingForm.arrival, departure: bookingForm.departure, guests, purposeOfVisit: bookingForm.purposeOfVisit.trim(), advancePayment, notes: bookingForm.notes.trim(), frontPhoto: bookingForm.frontPhoto, backPhoto: bookingForm.backPhoto, livePhoto: bookingForm.livePhoto, status: "booked", createdBy: user.username, createdAt: new Date().toISOString() };
    updateData((prev) => ({ ...prev, bookings: [booking, ...prev.bookings] }));
    setShowBookingForm(false);
    setTab("bookings");
    setBookingFilter("upcoming");
    setBookingSummaryFilter("upcoming");
    openReceiptPreview({
      id: booking.id,
      propertyId: booking.propertyId,
      name: booking.name,
      mobile: booking.mobile,
      nationality: booking.nationality,
      idType: "Advance Booking",
      idNumber: booking.id.slice(0, 8).toUpperCase(),
      dob: "",
      address: "",
      room: selectedRooms.join(", "),
      checkIn: booking.arrival,
      checkOut: booking.departure,
      purposeOfVisit: booking.purposeOfVisit,
      advancePayment: booking.advancePayment,
      bookingId: booking.id,
      status: "active",
      frontPhoto: booking.frontPhoto,
      backPhoto: booking.backPhoto,
      livePhoto: booking.livePhoto,
      createdBy: booking.createdBy,
    }, "ROOM BOOKING RECEIPT", "Booked");
    setToast(`Advance booking saved for ${booking.name}. Room${selectedRooms.length > 1 ? "s" : ""} ${selectedRooms.join(", ")} reserved.`);
  };
  const cancelBooking = (booking: Booking) => {
    updateData((prev) => ({ ...prev, bookings: prev.bookings.map((b) => b.id === booking.id ? { ...b, status: "cancelled" as const } : b) }));
    setSelectedBooking(null);
    setToast(`Booking for ${booking.name} cancelled. Room${bookingRooms(booking).length > 1 ? "s" : ""} ${bookingRooms(booking).join(", ")} released.`);
  };
  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>, key: "frontPhoto" | "backPhoto" | "livePhoto") => { const file = event.target.files?.[0]; if (!file) return; try { changeForm(key, await compressPhoto(file)); setToast(`${key === "frontPhoto" ? "Front ID" : key === "backPhoto" ? "Back ID" : "Guest live"} photo saved on this device`); } catch { setToast("Image could not be processed. Try a different photo."); } };
  const scanId = async () => {
    if (!form.frontPhoto && !form.backPhoto) { setToast("Add an ID photo first to scan it."); return; }
    setOcrBusy(true);
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, { logger: () => {} });
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
      const sources = [form.frontPhoto, form.backPhoto].filter(Boolean) as string[];
      const processed = await Promise.all(sources.map((src) => preprocessForOcr(src).catch(() => src)));
      let text = "";
      let confidence = 0;
      for (const image of processed) {
        const result = await worker.recognize(image);
        text += result.data.text + "\n";
        confidence = Math.max(confidence, result.data.confidence || 0);
      }
      if (processed[0] && confidence < 62) {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
        const sparse = await worker.recognize(processed[0]);
        text += "\n" + sparse.data.text;
        confidence = Math.max(confidence, sparse.data.confidence || 0);
      }
      await worker.terminate();
      const details = extractIdDetails(text);
      setForm((prev) => ({
        ...prev,
        name: details.name || prev.name,
        idType: details.idType || prev.idType,
        idNumber: details.idNumber || prev.idNumber,
        dob: details.dob || prev.dob,
        address: details.address || prev.address,
      }));
      const filled = [details.name, details.idNumber, details.dob, details.address].filter(Boolean).length;
      setToast(filled ? `AI extracted ${details.idType} details (confidence ${Math.round(confidence)}%). Review before saving.` : "No clear details found. Please enter them manually.");
    } catch { setToast("AI scan unavailable right now. You can enter details manually."); }
    finally { setOcrBusy(false); }
  };
  const sendEmail = async (stay: Stay, currentProperty: Property, pdfBase64: string, filename: string) => {
    const subject = `New guest check-in: ${stay.name} · Room ${stay.room}`;
    const text = `New guest registration at ${currentProperty.name}\n\nGuest: ${stay.name}\nMobile: ${stay.mobile}\nNationality: ${stay.nationality || "Not provided"}\nID: ${stay.idType} — ${stay.idNumber}\nRoom: ${stay.room}\nCheck-in: ${new Date(stay.checkIn).toLocaleString()}\nExpected check-out: ${new Date(stay.checkOut).toLocaleString()}\nPurpose of visit: ${stay.purposeOfVisit || "Not provided"}\nAdvance payment: ${typeof stay.advancePayment === "number" ? `Rs. ${stay.advancePayment.toLocaleString("en-IN")}` : "Not provided"}\n\nRegistration receipt attached.`;
    if (!navigator.onLine) { setToast("Saved offline. Download the receipt; email it when you’re back online."); return; }
    try {
      const response = await fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: currentProperty.adminEmail, subject, text, pdf: pdfBase64, filename }) });
      if (!response.ok) throw new Error("Email not configured");
      setToast("Check-in saved, receipt downloaded, and admin emailed.");
    } catch {
      setToast("Check-in saved and receipt downloaded. Complete the admin email in your mail app.");
      window.location.href = `mailto:${encodeURIComponent(currentProperty.adminEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace("\n\nRegistration receipt attached.", "\n\nPlease attach the downloaded registration PDF to this email."))}`;
    }
  };
  const saveCheckin = (event: FormEvent) => {
    event.preventDefault(); if (!property || !user) return;
    const targetRooms = checkinBookingRooms.length ? checkinBookingRooms : selectedCheckinRooms.length ? selectedCheckinRooms : [form.room];
    if (!targetRooms.length || targetRooms.some((room) => !room)) { setToast("Select at least one room for this check-in."); return; }
    for (const room of targetRooms) {
      if (occupiedRooms.has(room)) { setToast(`Room ${room} is already occupied. Choose another room or check in the remaining rooms separately.`); return; }
    }
    if (new Date(form.checkOut).getTime() <= new Date(form.checkIn).getTime()) { setToast("Check-out must be after check-in."); return; }
    const advancePayment = form.advancePayment.trim() ? Number(form.advancePayment) : null;
    if (advancePayment !== null && (!Number.isFinite(advancePayment) || advancePayment < 0)) { setToast("Advance payment cannot be negative."); return; }
    const linkedBooking = checkinBookingId ? upcomingBookings.find((b) => b.id === checkinBookingId) : undefined;
    for (const room of targetRooms) {
      if (linkedBooking && bookingRooms(linkedBooking).includes(room)) {
        const conflictingBooking = upcomingBookings.find((b) => b.id !== linkedBooking.id && bookingRooms(b).includes(room) && overlaps(form.checkIn, form.checkOut, b.arrival, b.departure));
        if (conflictingBooking) { setToast(`Room ${room} has another booking for ${conflictingBooking.name} during those dates.`); return; }
      }
    }
    const newStays: Stay[] = targetRooms.map((room, index) => ({ ...form, room, purposeOfVisit: form.purposeOfVisit.trim(), advancePayment: index === 0 ? advancePayment : null, bookingId: linkedBooking?.id, id: makeUuid(), propertyId: property.id, status: "active", createdBy: user.username }));
    const stay = newStays[0];
    updateData((prev) => ({
      ...prev,
      stays: [...newStays, ...prev.stays],
      bookings: linkedBooking ? prev.bookings.map((b) => {
        if (b.id !== linkedBooking.id) return b;
        const checkedRooms = new Set(prev.stays.filter((s) => s.bookingId === b.id).map((s) => s.room));
        targetRooms.forEach((room) => checkedRooms.add(room));
        const allCheckedIn = bookingRooms(b).every((room) => checkedRooms.has(room));
        return { ...b, rooms: bookingRooms(b), status: allCheckedIn ? "checked-in" as const : "booked" as const, stayId: stay.id };
      }) : prev.bookings,
    }));
    setShowForm(false); setCheckinBookingId(""); setCheckinBookingRooms([]); setCheckinRooms([""]); setTab("overview");
    const receiptStay: Stay = { ...stay, room: targetRooms.join(", ") };
    const filename = pdfFilename(property.name);
    const pdf = makeReceipt(receiptStay, property);
    const pdfBase64 = pdf.output("datauristring").split(",")[1];
    openReceiptPreview(receiptStay, "GUEST REGISTRATION RECEIPT", "Checked in");
    void sendEmail(receiptStay, property, pdfBase64, filename);
  };
  const checkout = (stay: Stay) => { updateData((prev) => ({ ...prev, stays: prev.stays.filter((s) => s.id !== stay.id) })); setSelectedStay(null); setToast(`${stay.name} checked out and guest record removed. Room ${stay.room} is now available.`); };
  const downloadReceipt = (stay: Stay) => {
    if (!property) return;
    const filename = pdfFilename(property.name);
    const pdf = makeReceipt(stay, property);
    pdf.save(filename);
  };
  const shareReceipt = async (stay: Stay) => {
    if (!property) return;
    const filename = pdfFilename(property.name);
    const pdf = makeReceipt(stay, property);
    const blob = pdf.output("blob");
    const file = new File([blob], filename, { type: "application/pdf" });
    if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Guest receipt — ${stay.name}`, text: `${property.name} · Room ${stay.room}` });
        return;
      } catch { /* user cancelled or unsupported */ }
    }
    pdf.save(filename);
    setToast("PDF downloaded. Attach it to share with the guest.");
  };
  const openEditAccount = (account: Account) => {
    setEditingAccountId(account.id);
    setStaffForm({ name: account.name, username: account.username, password: "", propertyId: account.propertyId, recoveryEmail: account.recoveryEmail || "", mobile: account.mobile || "" });
    setShowTeamForm(true);
  };
  const saveStaff = async (event: FormEvent) => {
    event.preventDefault(); if (!data || !user) return;
    const propertyId = staffForm.propertyId || property?.id || "";
    if (!visibleProperties.some((p) => p.id === propertyId)) { setToast("Select a property inside your portal access."); return; }
    const username = staffForm.username.trim();
    if (data.accounts.some((a) => a.id !== editingAccountId && a.username.toLowerCase() === username.toLowerCase())) { setToast("That username is already taken."); return; }
    if (editingAccountId) {
      const existing = data.accounts.find((a) => a.id === editingAccountId);
      if (!existing) { setToast("User not found."); return; }
      const newPasswordHash = staffForm.password.trim() ? await passwordHash(staffForm.password) : existing.passwordHash;
      updateData((prev) => ({ ...prev, accounts: prev.accounts.map((a) => a.id === existing.id ? { ...a, name: staffForm.name.trim(), username, passwordHash: newPasswordHash, propertyId, recoveryEmail: staffForm.recoveryEmail.trim(), mobile: staffForm.mobile.trim() } : a) }));
      setShowTeamForm(false); setStaffForm({ name: "", username: "", password: "", propertyId: "", recoveryEmail: "", mobile: "" }); setEditingAccountId(null);
      setToast(`User updated: ${staffForm.name.trim()} (@${username}).`);
      return;
    }
    if (!staffForm.password.trim()) { setToast("Password is required for a new user."); return; }
    const account: Account = { id: makeUuid(), name: staffForm.name.trim(), username, passwordHash: await passwordHash(staffForm.password), role: "staff", propertyId, recoveryEmail: staffForm.recoveryEmail.trim(), mobile: staffForm.mobile.trim() };
    updateData((prev) => ({ ...prev, accounts: [...prev.accounts, account] }));
    setShowTeamForm(false); setStaffForm({ name: "", username: "", password: "", propertyId: "", recoveryEmail: "", mobile: "" }); setEditingAccountId(null);
    setToast("Staff account created. Share the credentials securely.");
  };
  const addProperty = (event: FormEvent) => { event.preventDefault(); if (!user) return; const rooms = propertyForm.rooms.split(/[\n,]+/).map((r) => r.trim()).filter(Boolean); if (!rooms.length) { setToast("Add at least one room."); return; } const newProperty: Property = { id: makeUuid(), name: propertyForm.name.trim(), location: propertyForm.location.trim(), rooms: [...new Set(rooms)], adminEmail: propertyForm.adminEmail.trim(), clientAdminId: isClient ? user.id : property?.clientAdminId || user.id }; updateData((prev) => ({ ...prev, properties: [...prev.properties, newProperty] })); setActivePropertyId(newProperty.id); setShowPropertyForm(false); setPropertyForm({ name: "", location: "", rooms: "", adminEmail: "" }); setToast("Property added successfully."); };
  const openEditClient = (clientProperty: Property) => {
    const account = data?.accounts.find((a) => a.id === clientProperty.clientAdminId) || data?.accounts.find((a) => a.role === "client" && a.propertyId === clientProperty.id);
    setEditingClientId(clientProperty.id);
    setClientForm({ propertyName: clientProperty.name, location: clientProperty.location, ownerName: account?.name || "", username: account?.username || "", password: "", adminEmail: clientProperty.adminEmail, recoveryEmail: account?.recoveryEmail || clientProperty.adminEmail, mobile: account?.mobile || "", rooms: clientProperty.rooms.join(", ") });
    setShowClientForm(true);
  };
  const saveClient = async (event: FormEvent) => {
    event.preventDefault(); if (!data || !user) return;
    const rooms = clientForm.rooms.split(/[\n,]+/).map((r) => r.trim()).filter(Boolean);
    if (!rooms.length) { setToast("Add at least one room for this client."); return; }
    const username = clientForm.username.trim();
    if (editingClientId) {
      const existingProperty = data.properties.find((p) => p.id === editingClientId);
      const existingAccount = data.accounts.find((a) => a.id === existingProperty?.clientAdminId) || data.accounts.find((a) => a.role === "client" && a.propertyId === editingClientId);
      if (!existingProperty || !existingAccount) { setToast("Client not found."); return; }
      if (data.accounts.some((a) => a.id !== existingAccount.id && a.username.toLowerCase() === username.toLowerCase())) { setToast("That client username is already taken."); return; }
      const newPasswordHash = clientForm.password.trim() ? await passwordHash(clientForm.password) : existingAccount.passwordHash;
      const recoveryEmail = clientForm.recoveryEmail.trim() || clientForm.adminEmail.trim();
      updateData((prev) => ({
        ...prev,
        properties: prev.properties.map((p) => p.id === existingProperty.id ? { ...p, name: clientForm.propertyName.trim(), location: clientForm.location.trim(), rooms: [...new Set(rooms)], adminEmail: clientForm.adminEmail.trim(), clientAdminId: existingAccount.id } : p),
        accounts: prev.accounts.map((a) => a.id === existingAccount.id ? { ...a, name: clientForm.ownerName.trim(), username, passwordHash: newPasswordHash, recoveryEmail, mobile: clientForm.mobile.trim(), propertyId: existingProperty.id } : a),
      }));
      setActivePropertyId(existingProperty.id);
      setShowClientForm(false);
      setClientForm({ propertyName: "", location: "", ownerName: "", username: "", password: "", adminEmail: "", recoveryEmail: "", mobile: "", rooms: "" });
      setEditingClientId(null);
      setToast(`Client updated: ${clientForm.propertyName.trim()} (@${username}).`);
      return;
    }
    if (!isSuperAdmin) return;
    if (data.accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) { setToast("That client username is already taken."); return; }
    const clientId = makeUuid();
    const propertyId = makeUuid();
    const recoveryEmail = clientForm.recoveryEmail.trim() || clientForm.adminEmail.trim();
    const newProperty: Property = { id: propertyId, name: clientForm.propertyName.trim(), location: clientForm.location.trim(), rooms: [...new Set(rooms)], adminEmail: clientForm.adminEmail.trim(), clientAdminId: clientId };
    const clientAccount: Account = { id: clientId, name: clientForm.ownerName.trim(), username, passwordHash: await passwordHash(clientForm.password), role: "client", propertyId, recoveryEmail, mobile: clientForm.mobile.trim() };
    updateData((prev) => ({ ...prev, properties: [...prev.properties, newProperty], accounts: [...prev.accounts, clientAccount] }));
    setActivePropertyId(propertyId);
    setShowClientForm(false);
    setClientForm({ propertyName: "", location: "", ownerName: "", username: "", password: "", adminEmail: "", recoveryEmail: "", mobile: "", rooms: "" });
    setEditingClientId(null);
    setTab("clients");
    setToast(`Client portal created for ${newProperty.name}. Client login: ${clientAccount.username}`);
  };
  const saveSettings = (event: FormEvent) => { event.preventDefault(); if (!property) return; const rooms = settingRooms.split(/[\n,]+/).map((r) => r.trim()).filter(Boolean); if (!rooms.length) { setToast("Add at least one room."); return; } updateData((prev) => ({ ...prev, properties: prev.properties.map((p) => p.id === property.id ? { ...p, adminEmail: settingEmail, rooms: [...new Set(rooms)] } : p) })); setToast("Property settings saved."); };
  useEffect(() => { if (property) { setSettingEmail(property.adminEmail); setSettingRooms(property.rooms.join(", ")); } }, [property?.id, property?.adminEmail, property?.rooms]);

  const installModal = showInstallModal && (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowInstallModal(false); }}>
      <div className="small-modal install-modal">
        <div className="modal-header">
          <div>
            <div className="small-eyebrow">INSTALLABLE WEB APP</div>
            <h2>Install StarTech</h2>
            <p>Add StarTech to your home screen and keep working without a connection.</p>
          </div>
          <button className="modal-close" onClick={() => setShowInstallModal(false)} aria-label="Close"><X size={21} /></button>
        </div>
        <div className="small-modal-body">
          <div className="install-option">
            <div className="install-option-head">
              <span className="settings-icon"><Smartphone size={20} /></span>
              <div>
                <strong>One tap install (Chrome / Edge on Android &amp; desktop)</strong>
                <p>Installs the single unified StarTech PWA with its own icon and window.</p>
              </div>
            </div>
            {isInstalled ? (
              <div className="install-done"><CheckCircle2 size={16} /> StarTech is already installed on this device.</div>
            ) : installPrompt ? (
              <button className="btn-primary install-cta" type="button" onClick={() => void triggerNativeInstall()}><Download size={16} /> Install StarTech</button>
            ) : (
              <p className="install-steps">Open this page in <b>Chrome</b> or <b>Edge</b>, tap the <b>â‹® / â‹¯ menu</b>, then choose <b>Install app</b> (or <b>Add to Home screen</b>).</p>
            )}
          </div>

          <div className="install-option">
            <div className="install-option-head">
              <span className="settings-icon"><Home size={20} /></span>
              <div>
                <strong>iPhone &amp; iPad (Safari)</strong>
                <p>Apple installs PWAs from Safari rather than a browser prompt.</p>
              </div>
            </div>
            <p className="install-steps">In <b>Safari</b>, tap <b>Share</b> â†’ <b>Add to Home Screen</b> â†’ <b>Add</b>.</p>
          </div>

          <div className="install-option">
            <div className="install-option-head">
              <span className="settings-icon"><CloudOff size={20} /></span>
              <div>
                <strong>Offline ready</strong>
                <p>Guest records, bookings, receipts and ID photos are stored on this device with IndexedDB and cached by the service worker.</p>
              </div>
            </div>
            <div className="install-done" style={{ background: swReady ? "#e8f5ec" : "#f5f6f8", color: swReady ? "#2f7d4f" : "#6b7280" }}>
              <CheckCircle2 size={16} /> {swReady ? "Offline cache active on this device" : "Offline cache will activate after the first online load"}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" type="button" onClick={() => setShowInstallModal(false)}>Close</button>
        </div>
      </div>
    </div>
  );

  if (!data) return <div className="loading-screen"><Brand /><div className="loading-line" /></div>;
  if (!user) {
    return (
      <div className="login-page hotel-corridor-stage">
        <div className="corridor-backdrop" aria-hidden="true">
          <div className="corridor-perspective">
            <div className="corridor-ceiling-glow" />
            <div className="corridor-wall-left">
              <span className="corridor-door-plate">101</span>
              <span className="corridor-sconce" />
            </div>
            <div className="corridor-wall-right">
              <span className="corridor-door-plate">102</span>
              <span className="corridor-sconce" />
            </div>
            <div className="corridor-foyer-arch">
              <span className="foyer-tag">LOUNGE &amp; FOYER</span>
            </div>
            <div className="corridor-floor" />
          </div>
          <div className="corridor-vignette" />
        </div>

        <div className="login-form-side">
          <div className="login-mobile-brand hotel-brand-plate">
            <Brand />
          </div>

          <div className="login-card hotel-glass-card">
            <div className="hotel-card-top">
              <div className="login-icon hotel-brass-badge"><ShieldCheck size={20} /></div>
              <span className="hotel-room-pill">ROOMS · LODGE · REGISTRY</span>
            </div>
            <div className="small-eyebrow hotel-eyebrow">CLASSIC HOSPITALITY SUITE</div>
            <h2><div className="mobile-top-app-bar" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 4px 14px", borderBottom: "1px solid #f1f5f9", marginBottom: "14px" }}><span style={{ fontWeight: 800, fontSize: "15px", color: "#0f172a", letterSpacing: "0.02em" }}>StarTech</span><a href="#login-form-start" style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a", textDecoration: "none", padding: "5px 10px", borderRadius: "6px", background: "#f1f5f9" }}>Login</a></div><div id="login-form-start" />Sign in to StarTech</h2>
            <p>Enter your username or mobile number and password to open your workspace.</p>

            <form onSubmit={login}>

              <label>
                Username or Mobile
                <input
                  ref={usernameInputRef}
                  autoComplete="username"
                  placeholder="Enter username or mobile number"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </label>
              {loginError && <div className="form-error">{loginError}</div>}
              <button className="btn-primary login-submit hotel-gold-btn" type="submit">
                Sign in <ArrowRight size={16} />
              </button>
            </form>

            <button
              type="button"
              className="forgot-link"
              onClick={() => { setShowRecovery(true); setRecoveryMessage(""); setRecoveryEmail(""); setRecoveryIdentifier(""); }}
            >
              Forgot password or User ID? Email recovery details
            </button>

            {!isInstalled && (
              <button type="button" className="install-login-btn" onClick={() => setShowInstallModal(true)}>
                <Download size={14} /> Install this app (PWA)
              </button>
            )}
            {isInstalled && (
              <div className="install-done" style={{ marginTop: 10 }}>
                <CheckCircle2 size={15} /> StarTech is installed on this device.
              </div>
            )}
          </div>

          <div className="home-quick-links hotel-footer-bar">
            <button type="button" className="hotel-chip-btn" onClick={() => setHomeInfoSection(homeInfoSection === "about" ? "none" : "about")}>About</button>
            <button type="button" className="hotel-chip-btn" onClick={() => setHomeInfoSection(homeInfoSection === "contacts" ? "none" : "contacts")}>Contacts</button>
            <button type="button" className="hotel-chip-btn" onClick={() => { setHomeInfoSection("none"); usernameInputRef.current?.focus(); }}>Admin Login</button>
          </div>

          {homeInfoSection === "about" && (
            <div className="login-card hotel-glass-card hotel-info-drawer">
              <div className="small-eyebrow hotel-eyebrow">ABOUT STARTECH</div>
              <p style={{ margin: "4px 0 6px", fontSize: 12, lineHeight: 1.45 }}>
                കമ്പ്യൂട്ടർ സൗകര്യങ്ങൾ ഉപയോഗിക്കാത്ത, ഗ്രാമീണ മേഖലയിലെയും ചെറിയ രീതിയിലുള്ളതുമായ ഹോട്ടലുകൾക്കും ലോഡ്ജുകൾക്കും എളുപ്പത്തിൽ മൊബൈലിൽ കൈകാര്യം ചെയ്യാൻ കഴിയുന്ന ഓഫ്‌ലൈൻ-റെഡി ഗസ്റ്റ് രജിസ്റ്റർ ആപ്പാണ് ഇത്. ചെറിയ ലോഡ്ജുകളെ ഒരു പൊതു ബുക്കിംഗ് പ്ലാറ്റ്‌ഫോമിലേക്ക് കൊണ്ടുവരുന്നതിന്റെ ആദ്യപടിയാണിത്.
              </p>
              <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.4, opacity: 0.88 }}>
                Simple, mobile-first guest &amp; room registry PWA for small hotels and lodges—built as the first step toward a shared booking platform.
              </p>
            </div>
          )}

          {homeInfoSection === "contacts" && (
            <div className="login-card hotel-glass-card hotel-info-drawer">
              <div className="small-eyebrow hotel-eyebrow">CONTACT &amp; SUPPORT</div>
              <p style={{ margin: "4px 0 2px", fontSize: 12 }}>
                <strong>Location:</strong> Moodadi, Kozhikode, Kerala
              </p>
              <p style={{ margin: "0 0 2px", fontSize: 12 }}>
                <strong>Mobile:</strong> +919633974974
              </p>
              <p style={{ margin: 0, fontSize: 12 }}>
                <strong>Email:</strong> nandistartech@gmail.com
              </p>
            </div>
          )}

          <div className="login-bottom hotel-caption">StarTech · Hospitality made simpler</div>
        </div>
      </div>
    );
  }


  const nav = [ { id: "overview" as Tab, label: "Overview", icon: LayoutDashboard }, { id: "clients" as Tab, label: "Client setup", icon: Building2 }, { id: "bookings" as Tab, label: "Advance bookings", icon: CalendarCheck }, { id: "guests" as Tab, label: "Guest records", icon: Users }, { id: "rooms" as Tab, label: "Room status", icon: BedDouble }, { id: "team" as Tab, label: "Team / Users", icon: UserPlus }, { id: "settings" as Tab, label: "Settings", icon: Settings }, { id: "contact" as Tab, label: "Contact", icon: PhoneCall }, { id: "about" as Tab, label: "About Us", icon: Info } ];
  const heading: Record<Tab, string> = { overview: "Overview", clients: "Client Portal Setup", bookings: "Advance bookings", guests: "Guest records", rooms: "Room status", team: "Team / Users", settings: "Settings", contact: "Contact", about: "About Us",
    reports: "Reports" };
  const visibleGuests = stays.filter((s) => (guestFilter === "all" || s.status === guestFilter) && (!search || `${s.name} ${s.mobile} ${s.room} ${s.idNumber}`.toLowerCase().includes(search.toLowerCase())));
  const arrivalsTodayBookings = upcomingBookings.filter((b) => new Date(b.arrival).toDateString() === new Date().toDateString());
  const advanceCollectedBookings = upcomingBookings.filter((b) => (b.advancePayment || 0) > 0);
  const matchesBookingSummary = (booking: Booking) => {
    if (bookingSummaryFilter === "today") return arrivalsTodayBookings.some((b) => b.id === booking.id);
    if (bookingSummaryFilter === "advance") return advanceCollectedBookings.some((b) => b.id === booking.id);
    if (bookingSummaryFilter === "upcoming") return booking.status === "booked";
    if (bookingSummaryFilter === "total") return true;
    return true;
  };
  const visibleBookings = bookings.filter((b) => (bookingFilter === "all" || (bookingFilter === "upcoming" ? b.status === "booked" : b.status === bookingFilter)) && matchesBookingSummary(b) && (!bookingSearch || `${b.name} ${b.mobile} ${bookingRooms(b).join(" ")} ${b.purposeOfVisit}`.toLowerCase().includes(bookingSearch.toLowerCase())));
  const arrivalsToday = arrivalsTodayBookings.length;
  const bookingAdvanceTotal = upcomingBookings.reduce((sum, b) => sum + (b.advancePayment || 0), 0);
  const bookingSummaryTitle = bookingSummaryFilter === "today" ? "Arriving today" : bookingSummaryFilter === "advance" ? "Advance collected" : bookingSummaryFilter === "total" ? "Total bookings" : bookingSummaryFilter === "upcoming" ? "Upcoming bookings" : "";
  const bookingSummaryCount = bookingSummaryFilter === "today" ? arrivalsTodayBookings.length : bookingSummaryFilter === "advance" ? advanceCollectedBookings.length : bookingSummaryFilter === "total" ? bookings.length : bookingSummaryFilter === "upcoming" ? upcomingBookings.length : visibleBookings.length;
  const applyBookingSummary = (filter: Exclude<BookingSummaryFilter, "none">) => {
    setBookingSummaryFilter(filter);
    setBookingFilter(filter === "total" ? "all" : "upcoming");
    window.setTimeout(() => bookingListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const clearBookingSummary = () => {
    setBookingSummaryFilter("none");
    setBookingFilter("all");
    window.setTimeout(() => bookingListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  return <div className="app-shell">
    <aside id="app-sidebar" className={`sidebar ${isMenuOpen ? "sidebar-open" : "sidebar-collapsed"}`} aria-hidden={!isMenuOpen}>
      <div className="sidebar-top">
        <div className="sidebar-brand-lockup">
          <Brand />
          <span className="sidebar-brand-copy"><strong>StarTech</strong><small>Hospitality Suite</small></span>
        </div>
        <button className="mobile-close" onClick={() => setIsMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      <div className={`portal-badge portal-${user.role}`}><span>{isSuperAdmin ? <ShieldCheck size={15} /> : isClient ? <Building2 size={15} /> : <Smartphone size={15} />}</span><span><b>{portalName}</b><small>{isSuperAdmin ? "Setup & manage all clients" : isClient ? "Manage your property & users" : "Reception operations app"}</small></span></div>
      {!isSuperAdmin && <div className="sidebar-property-wrap"><button className="sidebar-property" onClick={() => canManage && setShowPropertyMenu(!showPropertyMenu)}><span className="property-icon"><Hotel size={19} /></span><span className="property-text"><b>{property?.name}</b><small>{property?.location}</small></span>{canManage && <ChevronDown size={16} />}</button>{showPropertyMenu && canManage && <div className="property-dropdown">{visibleProperties.map((p) => <button key={p.id} onClick={() => { setActivePropertyId(p.id); setShowPropertyMenu(false); if (window.innerWidth <= 720) setIsMenuOpen(false); setTab("overview"); }}>{p.name}{p.id === property?.id && <Check size={15} />}</button>)}<button className="property-add" onClick={() => { setShowPropertyForm(true); setShowPropertyMenu(false); }}>+ Add property</button></div>}</div>}
      <nav className="sidebar-nav" aria-label={`${portalName} navigation`}>
        {[
          { label: "Workspace", ids: ["overview", "clients"] },
          { label: "Operations", ids: ["bookings", "guests", "rooms"] },
          { label: "Manage & support", ids: ["reports", "team", "settings", "contact", "about"] },
        ].map((group) => {
          const items = nav.filter((item) => {
            if (!group.ids.includes(item.id)) return false;
            if (item.id === "clients") return isSuperAdmin;
            if (item.id === "settings") return isClient;
            if (item.id === "reports") return Boolean(isSuperAdmin || isClient);
            if (item.id === "team") return canManage;
            if (isSuperAdmin) return ["overview", "bookings", "reports", "contact", "about"].includes(item.id);
            return true;
          });
          if (!items.length) return null;
          return (
            <div className="nav-group" key={group.label}>
              <span className="sidebar-section-label">{group.label}</span>
              {items.map((item) => (
                <button key={item.id} className={`nav-link ${tab === item.id ? "active" : ""}`} onClick={() => { setTab(item.id); if (window.innerWidth <= 720) setIsMenuOpen(false); setSearch(""); }}>
                  <item.icon size={18} strokeWidth={1.85} />
                  <span className="nav-link-label">{item.id === "bookings" && isSuperAdmin ? "Booking activities" : item.id === "team" && isSuperAdmin ? "User management" : item.label}</span>
                  {item.id === "guests" && <span className="nav-count">{stays.length}</span>}
                  {item.id === "bookings" && (isSuperAdmin ? adminTotalBookingActivities : upcomingBookings.length) > 0 && <span className="nav-count">{isSuperAdmin ? adminTotalBookingActivities : upcomingBookings.length}</span>}
                  {item.id === "clients" && <span className="nav-count">{data.properties.length}</span>}
                </button>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-help"><span className="help-icon"><Sparkles size={20} /></span><strong>{isStaff ? "User App ready." : isClient ? "Client portal ready." : "Admin portal ready."}</strong><p>{isStaff ? "Check-ins, bookings, rooms and calls for your assigned property." : isClient ? "Manage rooms, guests, bookings and your reception users." : "Create clients and open any client portal."}</p></div><div className="sidebar-user"><span className="avatar avatar-green">{initials(user.name)}</span><span className="sidebar-user-copy"><b>{user.name}</b><small>{roleLabel}</small></span><button type="button" className="sidebar-logout" onClick={logout} title="Logout"><LogOut size={16} /><span>Logout</span></button></div></div>
    </aside>
    {isMenuOpen && <div className="mobile-scrim" onClick={() => setIsMenuOpen(false)} />}
    <main className="main-area"><header className="topbar"><div className="topbar-left"><button className="mobile-menu menu-toggle" aria-label={isMenuOpen ? "Close menu" : "Open menu"} aria-expanded={isMenuOpen} aria-controls="app-sidebar" onClick={() => setIsMenuOpen((open) => !open)}>{isMenuOpen ? <X size={22} /> : <Menu size={22} />}</button><button type="button" className="topbar-home" onClick={goHome} title="Home"><Home size={17} /><span>Home</span></button><span className="breadcrumb">{portalName}</span><ChevronRight size={15} className="breadcrumb-chevron" /><strong>{tab === "bookings" && isSuperAdmin ? "Booking Activities" : tab === "clients" && isSuperAdmin ? "Client Management" : tab === "team" && isSuperAdmin ? "User Management" : heading[tab]}</strong></div><div className="topbar-right">{!isInstalled && <button type="button" className="topbar-install" onClick={() => setShowInstallModal(true)} title="Install this app"><Download size={15} /><span>Install app</span></button>}<div className={`connection ${online && syncState === "synced" ? "connected" : ""}`}>{online && syncState === "synced" ? <Cloud size={16} /> : online && syncState === "syncing" ? <Cloud size={16} /> : <CloudOff size={16} />}<span>{!online ? "Working offline" : syncState === "syncing" ? "Syncing..." : syncState === "synced" ? "All changes saved" : "Saved on device"}</span></div><div className="topbar-divider" /><span className="topbar-avatar avatar avatar-green">{initials(user.name)}</span><button type="button" className="topbar-logout" onClick={logout} title="Logout"><LogOut size={16} /><span>Logout</span></button></div></header>
    <div className="content">
      {tab === "overview" && isSuperAdmin && <>
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> ADMIN PORTAL · CLIENT & USER MANAGEMENT</div>
            <h1>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user.name.split(" ")[0]} <span className="wave">✦</span></h1>
            <p>Manage clients, users under clients, passwords and booking activities across every client.</p>
          </div>
          <div className="heading-actions">
            <button className="btn-secondary" onClick={() => { setEditingAccountId(null); setStaffForm({ name: "", username: "", password: "", propertyId: property?.id || data.properties[0]?.id || "", recoveryEmail: "", mobile: "" }); setShowTeamForm(true); }}><UserPlus size={18} /> Add User</button>
            <button className="btn-primary" onClick={() => { setEditingClientId(null); setClientForm({ propertyName: "", location: "", ownerName: "", username: "", password: "", adminEmail: "", recoveryEmail: "", mobile: "", rooms: "" }); setShowClientForm(true); }}><Plus size={19} /> Add Client</button>
          </div>
        </div>

        <div className="stats-grid booking-stats">
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-lilac"><Building2 size={20} /></span><span className="stat-detail">Clients</span></div><div className="stat-value">{data.properties.length.toString().padStart(2, "0")}</div><div className="stat-label">Total clients</div><div className="stat-sub">Client portals managed by Admin</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-green"><Users size={20} /></span><span className="stat-detail">Users</span></div><div className="stat-value">{staffAccounts.length.toString().padStart(2, "0")}</div><div className="stat-label">Active users under clients</div><div className="stat-sub">Reception users assigned to clients</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-cream"><CalendarCheck size={20} /></span><span className="stat-detail">Today</span></div><div className="stat-value">{todayAdminActivities.length.toString().padStart(2, "0")}</div><div className="stat-label">Today&apos;s bookings / activities</div><div className="stat-sub">Across all clients and users</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-pink"><Activity size={20} /></span><span className="stat-detail">All time</span></div><div className="stat-value">{adminTotalBookingActivities.toString().padStart(2, "0")}</div><div className="stat-label">Total booking activities</div><div className="stat-sub">{allBookings.length} advance bookings · {allStays.length} check-ins</div></div>
        </div>

        <div className="home-quick-actions" aria-label="Admin management actions">
          <button type="button" className="quick-action-card quick-booking" onClick={() => setTab("clients")}>
            <span className="quick-action-icon"><Building2 size={23} /></span>
            <span className="quick-action-copy"><small>CLIENT MANAGEMENT</small><strong>Manage Clients</strong><em>Add, view and edit client details, credentials and passwords</em></span>
            <ArrowRight size={20} />
          </button>
          <button type="button" className="quick-action-card quick-checkin" onClick={() => setTab("team")}>
            <span className="quick-action-icon"><UserPlus size={23} /></span>
            <span className="quick-action-copy"><small>USER MANAGEMENT</small><strong>Manage Users</strong><em>Add users under clients and edit/reset their passwords</em></span>
            <ArrowRight size={20} />
          </button>
        </div>

        <div className="dashboard-grid admin-dashboard-grid">
          <section className="panel rooms-panel admin-client-summary">
            <div className="panel-heading"><div><h2>Client booking counts</h2><p>Bookings and check-ins created for each client</p></div><button className="text-link" onClick={() => setTab("clients")}>Manage clients <ArrowRight size={16} /></button></div>
            <div className="admin-client-count-list">
              {data.properties.map((clientProperty) => {
                const counts = bookingCountsForProperty(clientProperty.id);
                const clientAccount = data.accounts.find((account) => account.id === clientProperty.clientAdminId) || data.accounts.find((account) => account.role === "client" && account.propertyId === clientProperty.id);
                const usersCount = data.accounts.filter((account) => account.role === "staff" && account.propertyId === clientProperty.id).length;
                return <button type="button" className="admin-client-count-row" key={clientProperty.id} onClick={() => { setActivePropertyId(clientProperty.id); setTab("clients"); }}>
                  <span className="avatar avatar-lavender">{initials(clientProperty.name)}</span>
                  <span className="admin-client-count-main"><b>{clientProperty.name}</b><small>{clientAccount ? `${clientAccount.name} (@${clientAccount.username})` : "Client admin not assigned"} · {usersCount} user{usersCount === 1 ? "" : "s"}</small></span>
                  <span className="admin-count-pill">{counts.advanceBookings} bookings</span>
                  <span className="admin-count-pill">{counts.checkIns} check-ins</span>
                  <strong>{counts.total} total</strong>
                </button>;
              })}
              {data.properties.length === 0 && <div className="empty-state"><Building2 size={28} /><b>No clients yet</b><p>Add your first client to start managing users and activities.</p></div>}
            </div>
          </section>

          <section className="panel activity-panel admin-activity-panel">
            <div className="panel-heading"><div><h2>Recent Activities</h2><p>Latest client & user booking actions</p></div><button className="text-link" onClick={() => setTab("bookings")}>View all <ArrowRight size={16} /></button></div>
            <div className="activity-list">
              {adminActivities.slice(0, 7).map((activity) => <div className="activity-item admin-activity-item" key={activity.id}><span className="avatar avatar-mint">{initials(activity.guestName)}</span><span className="activity-info"><b>{activity.guestName} · {activity.type}</b><small>{activity.actorName} (@{activity.actorUsername}) · {activity.clientName}</small><small>{activity.details}</small></span><span className="activity-date">{new Date(activity.time).toDateString() === new Date().toDateString() ? fmtTime(activity.time) : fmtDate(activity.time)}</span></div>)}
              {adminActivities.length === 0 && <div className="empty-state"><Activity size={28} /><b>No booking activities yet</b><p>Bookings and check-ins made by clients/users will appear here.</p></div>}
            </div>
          </section>
        </div>
      </>}
      {tab === "overview" && !isSuperAdmin && <div className="user-mobile-shell"><div className="user-mobile-header"><div><span className="user-prop-badge">{property?.name}</span><h1>Hi, {user.name.split(" ")[0]} <span className="wave">✦</span></h1></div><span className="user-live-pill"><i /> Live</span></div><div className="home-quick-actions user-primary-actions" aria-label="Home quick actions"><button type="button" className="quick-action-card quick-checkin" onClick={() => openCheckin()}><span className="quick-action-icon"><Plus size={24} /></span><span className="quick-action-copy"><small>ARRIVED NOW</small><strong>New Check-in</strong><em>Register guest</em></span><ArrowRight size={20} /></button><button type="button" className="quick-action-card quick-booking" onClick={() => openBooking()}><span className="quick-action-icon"><CalendarCheck size={24} /></span><span className="quick-action-copy"><small>RESERVATION</small><strong>Advance Booking</strong><em>{upcomingBookings.length ? `${upcomingBookings.length} upcoming` : "Reserve room"}</em></span><ArrowRight size={20} /></button></div><div className="user-mini-stats" aria-label="Property summary numbers"><button type="button" className="mini-stat-card" onClick={() => setTab("rooms")}><strong className="stat-num-green">{activeStays.length.toString().padStart(2, "0")}<small>/{property?.rooms.length.toString().padStart(2, "0")}</small></strong><span>Occupied</span></button><button type="button" className="mini-stat-card" onClick={() => setTab("rooms")}><strong className="stat-num-blue">{availableRooms.length.toString().padStart(2, "0")}</strong><span>Available</span></button><button type="button" className="mini-stat-card" onClick={() => setTab("guests")}><strong>{stays.length.toString().padStart(2, "0")}</strong><span>Total</span></button><button type="button" className="mini-stat-card" onClick={() => setTab("guests")}><strong>{stays.filter((s) => new Date(s.checkIn).toDateString() === new Date().toDateString()).length.toString().padStart(2, "0")}</strong><span>Today</span></button></div><div className="dashboard-grid user-compact-grid"><section className="panel rooms-panel user-compact-panel"><div className="panel-heading"><div><h2>Rooms</h2></div><button className="text-link" onClick={() => setTab("rooms")}>All rooms <ArrowRight size={15} /></button></div><div className="room-legend"><span><i className="legend-dot occupied" /> {occupiedRooms.size}</span><span><i className="legend-dot booking" /> {bookedRoomNumbers.size}</span><span><i className="legend-dot available" /> {availableRooms.length}</span></div><div className="room-grid">{property?.rooms.slice(0, 12).map((room) => { const guest = activeStays.find((st) => st.room === room); const booking = !guest ? nextBookingForRoom(room) : undefined; const outDate = guest?.checkOut ? new Date(guest.checkOut) : null; const shortDate = outDate && !Number.isNaN(outDate.getTime()) ? outDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : ""; return <button className={`room-tile ${guest ? "room-occupied" : booking ? "room-booked" : "room-available"}`} key={room} onClick={() => guest ? setSelectedStay(guest) : booking ? setSelectedBooking(booking) : openCheckin(room)}><div className="room-tile-top"><BedDouble size={17} strokeWidth={1.8} /><span className="room-status-dot" /></div><strong>{room}</strong><small style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px", width: "100%" }}><span>{guest ? "Occupied" : booking ? fmtDate(booking.arrival) : "Open"}</span>{guest && shortDate && <span style={{ color: "#dc2626", fontWeight: 700, fontSize: "9.5px", lineHeight: 1, whiteSpace: "nowrap" }}>{shortDate}</span>}</small></button>; })}</div></section><section className="panel upcoming-panel user-compact-panel"><div className="panel-heading"><div><h2>Upcoming bookings</h2></div><button className="text-link" onClick={() => setTab("bookings")}>All <ArrowRight size={15} /></button></div><div className="upcoming-list">{upcomingBookings.slice(0, 3).map((booking) => <div className="upcoming-item" key={booking.id}><button className="upcoming-guest" onClick={() => setSelectedBooking(booking)}><span className="avatar avatar-lavender">{initials(booking.name)}</span><span><b>{booking.name}</b><small>Rm {bookingRooms(booking).join(", ")} · {fmtDate(booking.arrival)}</small></span></button><div className="upcoming-actions"><a className="btn-secondary call-button compact" href={phoneHref(booking.mobile)} aria-label={`Call ${booking.name}`}><PhoneCall size={14} /></a><button className="btn-primary compact-action" onClick={() => bookingRooms(booking).filter((room) => !checkedInRoomsForBooking(booking).has(room)).length > 1 ? openAllBookingCheckin(booking) : openBookingCheckin(booking)}><Check size={14} /> Check-in</button></div></div>)}{upcomingBookings.length === 0 && <div className="upcoming-empty"><CalendarCheck size={19} /><span>No upcoming bookings</span></div>}</div></section><section className="panel activity-panel user-compact-panel"><div className="panel-heading"><div><h2>Recent check-ins</h2></div><button className="text-link" onClick={() => setTab("guests")}>All <ArrowRight size={15} /></button></div><div className="activity-list">{recentStays.slice(0, 4).map((stay, index) => <button className="activity-item" key={stay.id} onClick={() => setSelectedStay(stay)}><span className={`avatar avatar-${colors[index % colors.length]}`}>{initials(stay.name)}</span><span className="activity-info"><b>{stay.name}</b><small>Room {stay.room} · {stay.status === "active" ? "In" : "Out"}</small></span><span className="activity-date">{new Date(stay.checkIn).toDateString() === new Date().toDateString() ? "Today" : fmtDate(stay.checkIn).replace(`, ${new Date().getFullYear()}`, "")}</span></button>)}</div></section></div></div>}
      {tab === "clients" && isSuperAdmin && <>
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> STARTECH ADMIN PORTAL</div>
            <h1>Client Management</h1>
            <p>Add, view and edit clients, reset Client App passwords, assign users, and review booking counts per client.</p>
          </div>
          <button className="btn-primary" onClick={() => { setEditingClientId(null); setClientForm({ propertyName: "", location: "", ownerName: "", username: "", password: "", adminEmail: "", recoveryEmail: "", mobile: "", rooms: "" }); setShowClientForm(true); }}><Plus size={19} /> Add Client</button>
        </div>

        <div className="stats-grid booking-stats">
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-lilac"><Building2 size={20} /></span><span className="stat-detail">Clients</span></div><div className="stat-value">{data.properties.length.toString().padStart(2, "0")}</div><div className="stat-label">Client portals</div><div className="stat-sub">Properties configured by Admin</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-green"><Users size={20} /></span><span className="stat-detail">Client App</span></div><div className="stat-value">{data.accounts.filter((a) => a.role === "client").length.toString().padStart(2, "0")}</div><div className="stat-label">Client admins</div><div className="stat-sub">Owners / managers with portal access</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-cream"><Smartphone size={20} /></span><span className="stat-detail">User App</span></div><div className="stat-value">{data.accounts.filter((a) => a.role === "staff").length.toString().padStart(2, "0")}</div><div className="stat-label">Reception users</div><div className="stat-sub">Staff using the operational app</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-pink"><Activity size={20} /></span><span className="stat-detail">Today</span></div><div className="stat-value">{todayAdminActivities.length.toString().padStart(2, "0")}</div><div className="stat-label">Today&apos;s bookings / activities</div><div className="stat-sub">Across all clients and users</div></div>
        </div>

        <div className="client-grid">
          {data.properties.map((clientProperty) => {
            const clientAccount = data.accounts.find((a) => a.id === clientProperty.clientAdminId) || data.accounts.find((a) => a.role === "client" && a.propertyId === clientProperty.id);
            const staffCount = data.accounts.filter((a) => a.role === "staff" && a.propertyId === clientProperty.id).length;
            const counts = bookingCountsForProperty(clientProperty.id);
            const todayCount = adminActivities.filter((activity) => activity.propertyId === clientProperty.id && new Date(activity.time).toDateString() === new Date().toDateString()).length;
            return <article className="panel client-card" key={clientProperty.id}>
              <div className="client-card-head"><span className="settings-icon"><Building2 size={21} /></span><span className="status-pill status-active"><i />Client</span></div>
              <h3>{clientProperty.name}</h3>
              <p>{clientProperty.location}</p>
              <div className="client-meta">
                <span><small>CLIENT ADMIN / LOGIN</small><b>{clientAccount ? `${clientAccount.name} (@${clientAccount.username})` : "Not assigned"}</b></span>
                <span><small>CONTACT</small><b>{clientProperty.adminEmail}{clientAccount?.mobile ? ` · ${clientAccount.mobile}` : ""}</b></span>
                <span><small>USERS UNDER CLIENT</small><b>{staffCount} active user{staffCount === 1 ? "" : "s"}</b></span>
                <span><small>BOOKING COUNTS</small><b>{counts.advanceBookings} bookings · {counts.checkIns} check-ins · {counts.total} total</b></span>
                <span><small>TODAY&apos;S ACTIVITIES</small><b>{todayCount} today</b></span>
                <span><small>RECOVERY EMAIL</small><b>{clientAccount?.recoveryEmail || clientProperty.adminEmail}</b></span>
              </div>
              <div className="client-actions">
                <button className="btn-primary" onClick={() => openEditClient(clientProperty)}><Pencil size={16} /> View / Edit Client & Password</button>
                <button className="btn-secondary" onClick={() => { setEditingAccountId(null); setStaffForm({ name: "", username: "", password: "", propertyId: clientProperty.id, recoveryEmail: "", mobile: "" }); setShowTeamForm(true); }}><UserPlus size={16} /> Add User</button>
                <button className="btn-secondary" onClick={() => { setActivePropertyId(clientProperty.id); setTab("team"); }}><Users size={16} /> View Users</button>
              </div>
            </article>;
          })}
        </div>
        <div className="info-card"><ShieldCheck size={20} /><div><b>How dual-app setup works</b><p>Admin creates the client and Client App login here. The client signs in through Client App to manage rooms, bookings, guests and settings, then creates reception accounts from Team / Users. Staff sign in through User App and only see their assigned property operations.</p>{user.recoveryEmail && <p className="recovery-contact"><b>Admin recovery contact:</b> {user.recoveryEmail}{user.mobile ? ` · ${user.mobile}` : ""}</p>}</div></div>
      </>}
      {tab === "bookings" && isSuperAdmin && <>
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> CLIENT & USER BOOKING ACTIVITIES</div>
            <h1>Booking Activities</h1>
            <p>Read-only view of bookings and check-ins made by clients and their users. Room operations stay in the User / Property view.</p>
          </div>
          <div className="heading-actions">
            <button className="btn-secondary" onClick={() => setTab("clients")}><Building2 size={18} /> Manage Clients</button>
            <button className="btn-primary" onClick={() => setTab("team")}><Users size={18} /> Manage Users</button>
          </div>
        </div>

        <div className="stats-grid booking-stats">
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-lilac"><CalendarCheck size={20} /></span><span className="stat-detail">Advance</span></div><div className="stat-value">{allBookings.length.toString().padStart(2, "0")}</div><div className="stat-label">Total advance bookings</div><div className="stat-sub">Created by clients and users</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-green"><CheckCircle2 size={20} /></span><span className="stat-detail">Check-ins</span></div><div className="stat-value">{allStays.length.toString().padStart(2, "0")}</div><div className="stat-label">Total check-ins</div><div className="stat-sub">Guest registrations completed</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-cream"><Activity size={20} /></span><span className="stat-detail">Today</span></div><div className="stat-value">{todayAdminActivities.length.toString().padStart(2, "0")}</div><div className="stat-label">Today&apos;s activities</div><div className="stat-sub">Bookings / check-ins recorded today</div></div>
          <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-pink"><Users size={20} /></span><span className="stat-detail">Clients</span></div><div className="stat-value">{data.properties.length.toString().padStart(2, "0")}</div><div className="stat-label">Clients with activity</div><div className="stat-sub">{staffAccounts.length} users under clients</div></div>
        </div>

        <div className="dashboard-grid admin-dashboard-grid">
          <section className="panel rooms-panel admin-client-summary">
            <div className="panel-heading"><div><h2>Bookings per client</h2><p>Advance bookings, check-ins and users for every client</p></div><button className="text-link" onClick={() => setTab("clients")}>Manage clients <ArrowRight size={16} /></button></div>
            <div className="admin-client-count-list">
              {data.properties.map((clientProperty) => {
                const counts = bookingCountsForProperty(clientProperty.id);
                const usersCount = data.accounts.filter((account) => account.role === "staff" && account.propertyId === clientProperty.id).length;
                return <div className="admin-client-count-row static" key={clientProperty.id}><span className="avatar avatar-lavender">{initials(clientProperty.name)}</span><span className="admin-client-count-main"><b>{clientProperty.name}</b><small>{usersCount} user{usersCount === 1 ? "" : "s"} under this client</small></span><span className="admin-count-pill">{counts.advanceBookings} bookings</span><span className="admin-count-pill">{counts.checkIns} check-ins</span><strong>{counts.total} total</strong></div>;
              })}
            </div>
          </section>

          <section className="panel activity-panel admin-activity-panel">
            <div className="panel-heading"><div><h2>Recent Activities</h2><p>Who booked, for which client, and when</p></div></div>
            <div className="activity-list admin-activity-list">
              {adminActivities.slice(0, 12).map((activity) => <div className="activity-item admin-activity-item" key={activity.id}><span className="avatar avatar-mint">{initials(activity.guestName)}</span><span className="activity-info"><b>{activity.guestName} · {activity.type}</b><small>{activity.actorName} (@{activity.actorUsername}) · {activity.clientName} · {activity.mobile}</small><small>{activity.details}</small></span><span className="activity-date">{fmtDate(activity.time)} · {fmtTime(activity.time)} · {activity.status}</span></div>)}
              {adminActivities.length === 0 && <div className="empty-state"><Activity size={28} /><b>No activities yet</b><p>Client and user bookings will appear here.</p></div>}
            </div>
          </section>
        </div>
      </>}
      {tab === "bookings" && !isSuperAdmin && <>
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> RESERVE BEFORE ARRIVAL</div>
            <h1>Advance room bookings</h1>
            <p>Book rooms from phone enquiries, call guests back, and convert bookings to check-in in one tap.</p>
          </div>
          <div className="heading-actions">
            <button className="btn-secondary" onClick={() => openCheckin()}><Plus size={18} /> Walk-in check-in</button>
            <button className="btn-primary" onClick={() => openBooking()}><CalendarCheck size={18} /> New advance booking</button>
          </div>
        </div>

        <div className="stats-grid booking-stats">
          <button type="button" className={`stat-card booking-summary-card ${bookingSummaryFilter === "upcoming" ? "selected" : ""}`} onClick={() => applyBookingSummary("upcoming")} aria-pressed={bookingSummaryFilter === "upcoming"}><div className="stat-top"><span className="stat-icon stat-lilac"><CalendarCheck size={20} /></span><span className="stat-detail">View list â†“</span></div><div className="stat-value">{upcomingBookings.length.toString().padStart(2, "0")}</div><div className="stat-label">Upcoming bookings</div><div className="stat-sub">Rooms reserved for future guests</div></button>
          <button type="button" className={`stat-card booking-summary-card ${bookingSummaryFilter === "today" ? "selected" : ""}`} onClick={() => applyBookingSummary("today")} aria-pressed={bookingSummaryFilter === "today"}><div className="stat-top"><span className="stat-icon stat-green"><CalendarDays size={20} /></span><span className="stat-detail">View list â†“</span></div><div className="stat-value">{arrivalsToday.toString().padStart(2, "0")}</div><div className="stat-label">Arriving today</div><div className="stat-sub">Guests expected at reception</div></button>
          <button type="button" className={`stat-card booking-summary-card ${bookingSummaryFilter === "advance" ? "selected" : ""}`} onClick={() => applyBookingSummary("advance")} aria-pressed={bookingSummaryFilter === "advance"}><div className="stat-top"><span className="stat-icon stat-cream"><Wallet size={20} /></span><span className="stat-detail">View list â†“</span></div><div className="stat-value booking-money">{fmtMoney(bookingAdvanceTotal)}</div><div className="stat-label">Advance collected</div><div className="stat-sub">From {advanceCollectedBookings.length} upcoming booking{advanceCollectedBookings.length === 1 ? "" : "s"}</div></button>
          <button type="button" className={`stat-card booking-summary-card ${bookingSummaryFilter === "total" ? "selected" : ""}`} onClick={() => applyBookingSummary("total")} aria-pressed={bookingSummaryFilter === "total"}><div className="stat-top"><span className="stat-icon stat-pink"><PhoneCall size={20} /></span><span className="stat-detail">View list â†“</span></div><div className="stat-value">{bookings.length.toString().padStart(2, "0")}</div><div className="stat-label">Total bookings</div><div className="stat-sub">All booking records</div></button>
        </div>

        <div className="panel list-panel booking-panel" ref={bookingListRef}>
          <div className="list-toolbar booking-toolbar">
            <div className="filter-pills">{([["upcoming", "Upcoming"], ["all", "All"], ["checked-in", "Checked in"], ["cancelled", "Cancelled"]] as const).map(([value, label]) => <button className={bookingFilter === value ? "selected" : ""} onClick={() => { setBookingFilter(value); setBookingSummaryFilter("none"); }} key={value}>{label}</button>)}</div>
            <div className="search-field"><Search size={18} /><input placeholder="Search name, mobile, room..." value={bookingSearch} onChange={(e) => setBookingSearch(e.target.value)} /></div>
          </div>
          {bookingSummaryFilter !== "none" && <div className="booking-summary-filter"><span><strong>{bookingSummaryTitle}:</strong> showing {bookingSummaryCount} matching booking{bookingSummaryCount === 1 ? "" : "s"} below. Tap a booking for full details.</span><button type="button" onClick={clearBookingSummary}>Clear filter · View all</button></div>}

          <div className="booking-list">
            {visibleBookings.map((booking, index) => (
              <article className="booking-card" key={booking.id} onClick={() => setSelectedBooking(booking)}>
                <div className="booking-card-main">
                  <span className={`avatar avatar-${colors[index % colors.length]}`}>{initials(booking.name)}</span>
                  <div className="booking-guest">
                    <div className="booking-name-row"><b>{booking.name}</b><span className={`status-pill booking-status-${booking.status}`}><i />{booking.status === "booked" ? "Booked" : booking.status === "checked-in" ? "Checked in" : "Cancelled"}</span></div>
                    <a className="booking-phone" href={phoneHref(booking.mobile)} onClick={(e) => e.stopPropagation()} aria-label={`Call ${booking.name} at ${booking.mobile}`}><Phone size={14} /> {booking.mobile}</a>
                    <small>{booking.purposeOfVisit || "Purpose not provided"} · {booking.guests} guest{booking.guests > 1 ? "s" : ""}{bookingRooms(booking).length > 1 ? ` · ${checkedInRoomsForBooking(booking).size}/${bookingRooms(booking).length} rooms checked in` : ""}</small>
                  </div>
                </div>
                <div className="booking-meta">
                  <span><small>{bookingRooms(booking).length > 1 ? "ROOMS" : "ROOM"}</small><b>{bookingRooms(booking).join(", ")}</b></span>
                  <span><small>ARRIVAL</small><b>{fmtDate(booking.arrival)}</b><em>{fmtTime(booking.arrival)}</em></span>
                  <span><small>DEPARTURE</small><b>{fmtDate(booking.departure)}</b><em>{fmtTime(booking.departure)}</em></span>
                  <span><small>ADVANCE</small><b>{fmtMoney(booking.advancePayment)}</b></span>
                </div>
                <div className="booking-actions" onClick={(e) => e.stopPropagation()}>
                  <a className="btn-secondary call-button" href={phoneHref(booking.mobile)} aria-label={`Call ${booking.name}`}><PhoneCall size={16} /> Call {booking.name.split(" ")[0]}</a>
                  {booking.status === "booked" && <button className="btn-primary" onClick={() => bookingRooms(booking).filter((room) => !checkedInRoomsForBooking(booking).has(room)).length > 1 ? openAllBookingCheckin(booking) : openBookingCheckin(booking)}><Check size={16} /> {bookingRooms(booking).filter((room) => !checkedInRoomsForBooking(booking).has(room)).length > 1 ? "Check in all rooms" : "Check-in"}</button>}
                  {booking.status === "booked" && <button className="btn-secondary danger-action" onClick={() => cancelBooking(booking)}>Cancel</button>}
                </div>
              </article>
            ))}
            {visibleBookings.length === 0 && <div className="empty-state"><CalendarCheck size={30} /><b>No bookings found</b><p>Create an advance booking or try a different search.</p><button className="btn-primary" onClick={() => openBooking()}><Plus size={17} /> New advance booking</button></div>}
          </div>
          <div className="table-footer">Showing {visibleBookings.length} of {bookings.length} bookings · Call links open your phone dialer with the guest’s number.</div>
        </div>
      </>}
      {tab === "guests" && <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR GUEST REGISTER</div><h1>Guest records</h1><p>Every stay, all in one easy-to-find place.</p></div><div className="heading-actions"><button className="btn-secondary" onClick={() => openBooking()}><CalendarCheck size={18} /> Advance booking</button><button className="btn-primary" onClick={() => openCheckin()}><Plus size={19} /> New check-in</button></div></div><div className="panel list-panel"><div className="list-toolbar"><div className="filter-pills">{(["all", "active", "checked-out"] as const).map((f) => <button className={guestFilter === f ? "selected" : ""} onClick={() => setGuestFilter(f)} key={f}>{f === "all" ? "All guests" : f === "active" ? "Checked in" : "Checked out"}</button>)}</div><div className="search-field"><Search size={18} /><input placeholder="Search name, phone, room..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div><div className="table-scroll"><table className="guest-table"><thead><tr><th>GUEST</th><th>ROOM</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>STATUS</th><th></th></tr></thead><tbody>{visibleGuests.map((stay, index) => <tr key={stay.id} onClick={() => setSelectedStay(stay)}><td><span className={`avatar avatar-${colors[index % colors.length]}`}>{initials(stay.name)}</span><span><b>{stay.name}</b><small>{stay.mobile}</small></span></td><td><span className="room-number">{stay.room}</span></td><td>{fmtDate(stay.checkIn)}<small>{fmtTime(stay.checkIn)}</small></td><td>{fmtDate(stay.checkOut)}<small>{fmtTime(stay.checkOut)}</small></td><td><span className={`status-pill ${stay.status === "active" ? "status-active" : "status-done"}`}><i />{stay.status === "active" ? "Checked in" : "Checked out"}</span></td><td><ChevronRight size={17} /></td></tr>)}</tbody></table>{visibleGuests.length === 0 && <div className="empty-state"><Users size={30} /><b>No guests found</b><p>Try a different search or add a new check-in.</p></div>}</div><div className="table-footer">Showing {visibleGuests.length} of {stays.length} guest records</div></div></>}
      {tab === "rooms" && <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> LIVE AVAILABILITY</div><h1>Room status</h1><p>Know exactly what’s open, occupied, or reserved in advance.</p></div><div className="heading-actions"><button className="btn-secondary" onClick={() => openBooking()}><CalendarCheck size={18} /> Advance booking</button><button className="btn-primary" onClick={() => openCheckin()}><Plus size={19} /> New check-in</button></div></div><div className="room-summary"><div><span className="summary-dot green" /><strong>{occupiedRooms.size}</strong> Occupied</div><div><span className="summary-dot booking" /><strong>{bookedRoomNumbers.size}</strong> Advance booked</div><div><span className="summary-dot gray" /><strong>{availableRooms.length}</strong> Available now</div><span>{property?.rooms.length} total rooms at {property?.name}</span></div><div className="full-room-grid">{property?.rooms.map((room) => { const guest = activeStays.find((s) => s.room === room); const booking = !guest ? nextBookingForRoom(room) : undefined; return <button className={`full-room-card ${guest ? "full-occupied" : booking ? "full-booked" : ""}`} key={room} onClick={() => guest ? setSelectedStay(guest) : booking ? setSelectedBooking(booking) : openCheckin(room)}><div className="full-room-top"><span className="full-room-icon"><BedDouble size={22} /></span><span className={`status-pill ${guest ? "status-active" : booking ? "booking-status-booked" : "status-done"}`}><i />{guest ? "Occupied" : booking ? "Advance booked" : "Available"}</span></div><strong>Room {room}</strong><p>{guest ? guest.name : booking ? `${booking.name} · arrives ${fmtDate(booking.arrival)}` : "Ready for your next guest"}</p><div className="full-room-bottom">{guest ? <>Expected out {fmtDate(guest.checkOut)} <ChevronRight size={16} /></> : booking ? <>View booking & call guest <PhoneCall size={16} /></> : <>Start check-in <ArrowRight size={16} /></>}</div></button>; })}</div></>}
      {tab === "team" && <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {isSuperAdmin ? "USER MANAGEMENT UNDER CLIENTS" : "PEOPLE BEHIND THE DESK"}</div><h1>{isSuperAdmin ? "User Management" : "Team members"}</h1><p>{isSuperAdmin ? "Add users under a client, assign them to a client/property, edit details, and reset passwords." : "Give your team the right access to welcome guests."}</p></div><button className="btn-primary" onClick={() => { setEditingAccountId(null); setStaffForm({ name: "", username: "", password: "", propertyId: property?.id || "", recoveryEmail: "", mobile: "" }); setShowTeamForm(true); }}><Plus size={19} /> {isSuperAdmin ? "Add User" : "Add team member"}</button></div><div className="panel team-panel"><div className="team-panel-head"><h2>{isSuperAdmin ? "Users & client admins" : "Client portal users"}</h2><span>{visibleAccounts.filter((account) => !isSuperAdmin || account.role !== "super-admin").length} members</span></div>{visibleAccounts.filter((account) => !isSuperAdmin || account.role !== "super-admin").map((account, index) => <div className="team-row" key={account.id}><span className={`avatar avatar-${colors[index % colors.length]}`}>{initials(account.name)}</span><div className="team-person"><b>{account.name} {account.id === user.id && <span className="you-tag">You</span>}</b><small>@{account.username} · {data.properties.find((p) => p.id === account.propertyId)?.name}{account.recoveryEmail ? ` · ${account.recoveryEmail}` : ""}{account.mobile ? ` · ${account.mobile}` : ""} · Bookings made: {bookingCountsForAccount(account).total} ({bookingCountsForAccount(account).advanceBookings} bookings · {bookingCountsForAccount(account).checkIns} check-ins)</small></div><span className={`role-pill ${account.role !== "staff" ? "role-admin" : ""}`}>{account.role === "super-admin" ? "StarTech Admin" : account.role === "client" ? "Client Admin" : "User App Staff"}</span>{canManage && account.role !== "super-admin" && <button className="remove-user" title="View / Edit user" onClick={() => openEditAccount(account)}><Pencil size={17} /></button>}{account.role === "staff" && <button className="remove-user" title="Remove member" onClick={() => { if (confirm(`Remove ${account.name}'s account?`)) { updateData((prev) => ({ ...prev, accounts: prev.accounts.filter((a) => a.id !== account.id) })); setToast("Team member removed."); } }}><X size={17} /></button>}</div>)}</div><div className="info-card"><ShieldCheck size={20} /><div><b>Dual-app access control & storage</b><p>Client App users manage their own property and create reception users. User App staff can only access check-ins, bookings, calls and rooms for their assigned property. StarTech Admin can set up and open every client portal.</p><p className="recovery-contact">Saved in this device’s IndexedDB workspace and synced to PostgreSQL tables <code>synced_properties</code>, <code>synced_accounts</code>, <code>synced_stays</code>, and <code>synced_bookings</code> when online. ID/live photos stay only on the device.</p></div></div></>}
      {tab === "settings" && <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> MAKE IT YOURS</div><h1>Settings</h1><p>Manage the details that keep your property running.</p></div></div><div className="settings-grid"><div className="panel settings-panel"><div className="settings-panel-title"><span className="settings-icon"><Hotel size={20} /></span><div><h2>Property details</h2><p>Settings for {property?.name}</p></div></div><form onSubmit={saveSettings}>
<div className="field"><label>Property name</label><input value={property?.name || ""} disabled /></div><div className="field"><label>Location</label><input value={property?.location || ""} disabled /></div><div className="field"><label>Admin email for check-in notifications</label><input type="email" value={settingEmail} onChange={(e) => setSettingEmail(e.target.value)} required placeholder="you@yourproperty.com" /><small>We’ll send new registration details here when connected.</small></div><div className="field"><label>Room numbers</label><textarea rows={3} value={settingRooms} onChange={(e) => setSettingRooms(e.target.value)} placeholder="101, 102, 103" /><small>Separate each room number with a comma.</small></div><button className="btn-primary settings-save" type="submit">Save changes <ArrowRight size={17} /></button></form></div><div className="settings-aside"><div className="panel settings-mini"><span className="settings-icon"><Smartphone size={21} /></span><h3>Install this app</h3><p>Add the unified StarTech PWA to your home screen for a full-screen, offline-ready experience.</p><button type="button" className="btn-primary settings-install-btn" onClick={() => setShowInstallModal(true)}><Download size={15} /> {isInstalled ? "App installed" : "Install StarTech"}</button><div className="settings-state"><span className={`summary-dot ${swReady ? "green" : "gray"}`} />{swReady ? "Offline cache active" : "Cache warming up"}</div></div><div className="panel settings-mini"><span className="settings-icon"><Wifi size={21} /></span><h3>Built to work offline</h3><p>Your guest records and ID photos stay on this device. Changes are automatically backed up when you’re connected.</p><div className="settings-state"><span className={`summary-dot ${online ? "green" : "gray"}`} />{online ? "Connected to internet" : "Working offline"}</div></div><div className="panel settings-mini"><span className="settings-icon"><Mail size={21} /></span><h3>Email notifications</h3><p>With email delivery configured, a registration PDF is sent to the admin after every check-in. Otherwise your email app opens with a ready-to-send message.</p></div><div className="panel settings-mini"><span className="settings-icon"><Cloud size={21} /></span><h3>Workspace ID</h3><p>Keep this ID safe if you need to identify your cloud backup.</p><code>{data.installationId}</code></div></div></div></>}
      {tab === "reports" && (isSuperAdmin || isClient) && (() => {
        const sourceStays = (isSuperAdmin ? allStays : stays).filter((st: any) => {
          if (reportPropertyId !== "all" && st.propertyId !== reportPropertyId) return false;
          const rawDate = st.checkIn || st.createdAt || st.checkOut;
          if (!rawDate) return false;
          const dt = new Date(rawDate);
          if (Number.isNaN(dt.getTime())) return false;
          const isoDay = dt.toISOString().slice(0, 10);
          if (reportMode === "month") return isoDay.slice(0, 7) === reportMonth;
          if (reportMode === "day") return isoDay === reportDay;
          return isoDay >= reportFrom && isoDay <= reportTo;
        });

        const propLookup = new Map<string, string>();
        (data?.properties || []).forEach((pr: any) => propLookup.set(pr.id, pr.name));

        const numField = (row: any, keys: string[]) => {
          for (const k of keys) {
            const v = Number(row?.[k]);
            if (!Number.isNaN(v) && Number.isFinite(v)) return v;
          }
          return 0;
        };
        const strField = (row: any, keys: string[], fallback = "-") => {
          for (const k of keys) {
            const v = row?.[k];
            if (typeof v === "string" && v.trim()) return v.trim();
          }
          return fallback;
        };

        const totalRoomsGone = sourceStays.length;
        const totalAmount = sourceStays.reduce((sum: number, r: any) => sum + numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]), 0);
        const totalCash = sourceStays.reduce((sum: number, r: any) => {
          const mode = strField(r, ["paymentMode", "paymentMethod", "paymentType", "mode", "payMode"], "").toLowerCase();
          return mode.includes("cash") ? sum + numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]) : sum;
        }, 0);

        const exportCsv = () => {
          const headers = ["Property", "Guest Name", "Mobile", "Room", "Check-in", "Check-out", "Source / Type", "Payment Mode", "Amount", "Status"];
          const rows = sourceStays.map((r: any) => [
            propLookup.get(r.propertyId) || property?.name || "-",
            strField(r, ["name", "guestName", "fullName"]),
            strField(r, ["mobile", "phone", "contact"]),
            strField(r, ["room", "roomNumber"]),
            r.checkIn ? new Date(r.checkIn).toLocaleString("en-IN") : "-",
            r.checkOut ? new Date(r.checkOut).toLocaleString("en-IN") : "Active",
            strField(r, ["bookingSource", "source", "type", "bookingType"], "Check-in"),
            strField(r, ["paymentMode", "paymentMethod", "paymentType", "mode"], "-"),
            numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"]),
            strField(r, ["status"], "recorded"),
          ]);
          const csvContent = [headers, ...rows]
            .map((line) => line.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
            .join("\r\n");
          const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          const periodTag = reportMode === "month" ? reportMonth : reportMode === "day" ? reportDay : `${reportFrom}_to_${reportTo}`;
          a.href = url;
          a.download = `statement-${periodTag}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        };

        return <>
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {isSuperAdmin ? "ADMIN STATEMENT" : "CLIENT STATEMENT"}</div>
              <h1>Performance &amp; Statement Sheet</h1>
              <p>Select a month, single date, or date range to view room check-ins and export an Excel (.csv) statement.</p>
            </div>
            <button type="button" className="btn-primary" onClick={exportCsv}>Download Excel (.CSV)</button>
          </div>

          <div className="panel" style={{ padding: "16px", marginBottom: "16px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "end" }}>
            <div style={{ display: "flex", gap: "6px" }}>
              <button type="button" className={reportMode === "month" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("month")}>Month</button>
              <button type="button" className={reportMode === "day" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("day")}>Single Day</button>
              <button type="button" className={reportMode === "range" ? "btn-primary" : "btn-secondary"} onClick={() => setReportMode("range")}>From – To</button>
            </div>

            {reportMode === "month" && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Select Month
                <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
              </label>
            )}

            {reportMode === "day" && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Select Date
                <input type="date" value={reportDay} onChange={(e) => setReportDay(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
              </label>
            )}

            {reportMode === "range" && (
              <>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                  From Date
                  <input type="date" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                  To Date
                  <input type="date" value={reportTo} onChange={(e) => setReportTo(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} />
                </label>
              </>
            )}

            {isSuperAdmin && (
              <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", fontWeight: 600 }}>
                Client / Property
                <select value={reportPropertyId} onChange={(e) => setReportPropertyId(e.target.value)} style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <option value="all">All Clients</option>
                  {(data?.properties || []).map((pr: any) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="stats-grid booking-stats" style={{ marginBottom: "16px" }}>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-green"><BedDouble size={20} /></span><span className="stat-detail">Rooms</span></div><div className="stat-value">{totalRoomsGone}</div><div className="stat-label">Rooms went / checked-in</div><div className="stat-sub">Filtered period records</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-lilac"><Activity size={20} /></span><span className="stat-detail">Total</span></div><div className="stat-value">{totalAmount}</div><div className="stat-label">Total amount</div><div className="stat-sub">From recorded stay fields</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-icon stat-cream"><CheckCircle2 size={20} /></span><span className="stat-detail">Cash</span></div><div className="stat-value">{totalCash}</div><div className="stat-label">Cash amount</div><div className="stat-sub">Cash payment entries</div></div>
          </div>

          <div className="panel" style={{ padding: "14px", overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "8px" }}>Guest</th>
                  <th style={{ padding: "8px" }}>Mobile</th>
                  <th style={{ padding: "8px" }}>Room</th>
                  <th style={{ padding: "8px" }}>Check-in</th>
                  <th style={{ padding: "8px" }}>Check-out</th>
                  <th style={{ padding: "8px" }}>Type / Mode</th>
                  <th style={{ padding: "8px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {sourceStays.map((r: any, i: number) => (
                  <tr key={r.id || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "8px", fontWeight: 600 }}>{strField(r, ["name", "guestName", "fullName"])}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["mobile", "phone", "contact"])}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["room", "roomNumber"])}</td>
                    <td style={{ padding: "8px" }}>{r.checkIn ? new Date(r.checkIn).toLocaleString("en-IN") : "-"}</td>
                    <td style={{ padding: "8px" }}>{r.checkOut ? new Date(r.checkOut).toLocaleString("en-IN") : "Active"}</td>
                    <td style={{ padding: "8px" }}>{strField(r, ["bookingSource", "source", "type"], "Check-in")} · {strField(r, ["paymentMode", "paymentMethod", "mode"], "-")}</td>
                    <td style={{ padding: "8px" }}>{numField(r, ["amount", "totalAmount", "rent", "tariff", "price", "total"])}</td>
                  </tr>
                ))}
                {sourceStays.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: "18px", textAlign: "center", color: "#64748b" }}>No records found for the selected period.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>;
      })()}
      {tab === "contact" && <>
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> STARTECH CSC</div><h1>Contact</h1><p>Reach StarTech CSC for support, software, and digital services.</p></div></div>
        <div className="settings-grid">
          <div className="panel settings-panel">
            <div className="settings-panel-title"><span className="settings-icon"><PhoneCall size={20} /></span><div><h2>Contact details</h2><p>Call, email, or visit StarTech CSC.</p></div></div>
            <div className="detail-grid">
              <div><small>MOBILE</small><strong>{STARTECH_CONTACT.mobile}</strong></div>
              <div><small>EMAIL</small><strong>{STARTECH_CONTACT.email}</strong></div>
              <div style={{ gridColumn: "1 / -1" }}><small>ADDRESS</small><strong>{STARTECH_CONTACT.address}</strong></div>
            </div>
            <div className="heading-actions" style={{ marginTop: 22, justifyContent: "flex-start" }}>
              <a className="btn-primary" href={phoneHref(STARTECH_CONTACT.mobile)}><PhoneCall size={17} /> Call {STARTECH_CONTACT.mobile}</a>
              <a className="btn-secondary" href={`mailto:${STARTECH_CONTACT.email}`}><Mail size={17} /> Email {STARTECH_CONTACT.email}</a>
            </div>
          </div>
          <div className="settings-aside">
            <div className="panel settings-mini"><span className="settings-icon"><MapPin size={21} /></span><h3>Office address</h3><p>{STARTECH_CONTACT.address}</p></div>
            <div className="panel settings-mini"><span className="settings-icon"><Info size={21} /></span><h3>About StarTech CSC</h3><p>{STARTECH_ABOUT}</p><button className="btn-secondary settings-install-btn" onClick={() => setTab("about")}>Read About Us</button></div>
          </div>
        </div>
      </>}
      {tab === "about" && <>
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> ABOUT STARTECH</div><h1>About Us</h1><p>Custom software, web and mobile apps, and online digital services.</p></div></div>
        <div className="panel settings-panel">
          <div className="settings-panel-title"><span className="settings-icon"><Info size={20} /></span><div><h2>Welcome to Startech CSC</h2><p>Your trusted partner for custom software and reliable online digital services.</p></div></div>
          <p style={{ margin: 0, color: "#64748b", fontSize: 14, lineHeight: 1.8 }}>{STARTECH_ABOUT}</p>
          <div className="info-card" style={{ marginTop: 22 }}><MapPin size={20} /><div><b>Visit us</b><p>{STARTECH_CONTACT.address}<br />Mobile: {STARTECH_CONTACT.mobile} · Email: {STARTECH_CONTACT.email}</p></div></div>
        </div>
      </>}
    </div></main>
    {isStaff && <nav className="user-bottom-nav" aria-label="User App navigation">
      <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}><Home size={20} /><span>Home</span></button>
      <button className={tab === "bookings" ? "active" : ""} onClick={() => setTab("bookings")}><CalendarCheck size={20} /><span>Bookings</span></button>
      <button className="user-checkin-action" onClick={() => openCheckin()} aria-label="New check-in"><Plus size={23} /><span>Check-in</span></button>
      <button className={tab === "rooms" ? "active" : ""} onClick={() => setTab("rooms")}><BedDouble size={20} /><span>Rooms</span></button>
      <button className={tab === "guests" ? "active" : ""} onClick={() => setTab("guests")}><Users size={20} /><span>Guests</span></button>
    </nav>}
      {toast && <div className="toast"><CheckCircle2 size={19} />{toast}<button type="button" onClick={() => setToast("")}>×</button></div>}
    {showBookingForm && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowBookingForm(false); }}>
      <div className="checkin-modal booking-modal">
        <div className="modal-header">
          <div><div className="small-eyebrow">ADVANCE ROOM BOOKING</div><h2>Reserve room(s) for one guest</h2><p>One person can book multiple rooms on this single page. Use “Add another room” for additional rooms.</p></div>
          <button className="modal-close" onClick={() => setShowBookingForm(false)} aria-label="Close"><X size={21} /></button>
        </div>
        <form onSubmit={saveBooking}>

          <div className="modal-body">
            <div className="form-section-label"><span>01</span> Guest & calling details</div>
            <div className="form-grid">
              <div className="field"><label>Guest name <em>*</em></label><input value={bookingForm.name} onChange={(e) => changeBookingForm("name", e.target.value)} placeholder="Full name" required autoComplete="name" /></div>
              <div className="field"><label>Mobile number <em>*</em></label><input type="tel" value={bookingForm.mobile} onChange={(e) => changeBookingForm("mobile", e.target.value)} placeholder="Mobile number for calling" required autoComplete="tel" />{bookingForm.mobile.replace(/\D/g, "").length >= 8 && <a className="inline-call-link" href={phoneHref(bookingForm.mobile)}><PhoneCall size={14} /> Call {bookingForm.name.trim() || "guest"} · {bookingForm.mobile}</a>}</div>
              <div className="field"><label>Nationality <span className="optional-label">OPTIONAL</span></label><input value={bookingForm.nationality} onChange={(e) => changeBookingForm("nationality", e.target.value)} placeholder="Indian / foreigner / other" list="nationality-options" /></div>
              <div className="field"><label>Total number of guests</label><input type="number" min="1" max="50" value={bookingForm.guests} onChange={(e) => changeBookingForm("guests", e.target.value)} /></div>
            </div>

            <div className="field room-selection-field">
              <label>Rooms for this one guest <em>*</em> <span className="optional-label">ADD MULTIPLE ROOMS ON THIS SAME PAGE</span></label>
              <div className="multi-room-list">
                {bookingRoomRows.map((room, index) => (
                  <div className="multi-room-row" key={index}>
                    <span className="multi-room-label"><BedDouble size={16} /> Room {index + 1}</span>
                    <select value={room} onChange={(e) => setBookingRoom(index, e.target.value)} required={index === 0} aria-label={`Room ${index + 1}`}>
                      <option value="">Select room</option>
                      {property?.rooms.filter((candidate) => candidate === room || !bookingForm.rooms.includes(candidate)).map((candidate) => { const taken = Boolean(candidate && (upcomingBookings.some((b) => bookingRooms(b).includes(candidate) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure)) || activeStays.some((st) => st.room === candidate && overlaps(bookingForm.arrival, bookingForm.departure, st.checkIn, st.checkOut)))); return <option key={candidate} value={candidate}>Room {candidate}{taken ? " (Booked/Occupied on dates)" : ""}</option>; })}
                    </select>
                    {bookingRoomRows.length > 1 && <button type="button" className="remove-room-btn" onClick={() => removeBookingRoom(index)}><X size={15} /> Remove</button>}
                  </div>
                ))}
              </div>
              <button type="button" className="add-room-btn" onClick={addBookingRoom}><Plus size={16} /> Add another room</button>
              <small>{bookingForm.rooms.filter(Boolean).length ? `${bookingForm.rooms.filter(Boolean).length} room${bookingForm.rooms.filter(Boolean).length > 1 ? "s" : ""} selected for ${bookingForm.name.trim() || "this guest"}: ${bookingForm.rooms.filter(Boolean).join(", ")}` : "Select Room 1, then use “Add another room” for Room 2, Room 3, and more — all under the same guest booking."}</small>
            </div>

            <div className="form-section-label section-spaced"><span>02</span> Attach guest ID <span className="optional-label">OPTIONAL</span></div>
            <p className="camera-help"><Camera size={16} /> Tap <b>Use mobile camera</b> to capture the guest ID with the phone camera, or tap the card to upload an existing photo.</p>
            <div className="photo-grid">
              <label className={`photo-upload ${bookingForm.frontPhoto ? "has-photo" : ""}`}>
                {bookingForm.frontPhoto ? <img src={bookingForm.frontPhoto} alt="Front of guest ID" /> : <><ImagePlus size={25} /><b>Front of ID</b><small>Tap to upload ID photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}
                <input type="file" accept="image/*" capture="environment" onChange={(e) => uploadBookingPhoto(e, "frontPhoto")} />
              </label>
              <label className={`photo-upload ${bookingForm.backPhoto ? "has-photo" : ""}`}>
                {bookingForm.backPhoto ? <img src={bookingForm.backPhoto} alt="Back of guest ID" /> : <><Camera size={25} /><b>Back of ID</b><small>Tap to upload ID photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}
                <input type="file" accept="image/*" capture="environment" onChange={(e) => uploadBookingPhoto(e, "backPhoto")} />
              </label>
              <label className={`photo-upload ${bookingForm.livePhoto ? "has-photo" : ""}`}>
                {bookingForm.livePhoto ? <img src={bookingForm.livePhoto} alt="Guest live photo" /> : <><Camera size={25} /><b>Guest live photo</b><small>Optional · capture live guest photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}
                <input type="file" accept="image/*" capture="environment" onChange={(e) => uploadBookingPhoto(e, "livePhoto")} />
              </label>
            </div>
            {(bookingForm.frontPhoto || bookingForm.backPhoto || bookingForm.livePhoto) && <><p className="scan-hint">ID/live photos attached to this booking will automatically carry into the guest check-in page.</p></>}

            <div className="form-section-label section-spaced"><span>03</span> Booking dates</div>
            <div className="form-grid">
              <div className="field"><label>Arrival / check-in <em>*</em></label><input type="datetime-local" value={toLocalInput(bookingForm.arrival)} onChange={(e) => changeBookingForm("arrival", new Date(e.target.value).toISOString())} required /></div>
              <div className="field"><label>Departure / check-out <em>*</em></label><input type="datetime-local" value={toLocalInput(bookingForm.departure)} onChange={(e) => changeBookingForm("departure", new Date(e.target.value).toISOString())} required /></div>
            </div>

            <div className="form-section-label section-spaced"><span>04</span> Optional booking details</div>
            <div className="form-grid">
              <div className="field"><label>Purpose of visit <span className="optional-label">OPTIONAL</span></label><input value={bookingForm.purposeOfVisit} onChange={(e) => changeBookingForm("purposeOfVisit", e.target.value)} placeholder="Tourism, business, family visit..." list="purpose-options" /></div>
              <div className="field"><label>Advance payment (₹) <span className="optional-label">OPTIONAL</span></label><div className="money-input"><span>₹</span><input type="number" min="0" step="1" inputMode="decimal" value={bookingForm.advancePayment} onChange={(e) => changeBookingForm("advancePayment", e.target.value)} placeholder="0" /></div><small>Leave blank if no advance was paid.</small></div>
              <div className="field field-wide"><label>Booking notes</label><textarea rows={3} value={bookingForm.notes} onChange={(e) => changeBookingForm("notes", e.target.value)} placeholder="Pickup request, extra bed, special instructions..." /></div>
            </div>
            <datalist id="purpose-options"><option value="Tourism" /><option value="Business" /><option value="Family visit" /><option value="Function / Event" /><option value="Medical" /><option value="Transit" /></datalist>
            <datalist id="nationality-options"><option value="Indian" /><option value="Foreigner" /><option value="NRI" /><option value="Other" /></datalist>
          </div>
          <div className="modal-footer"><span><PhoneCall size={16} /> Call link uses guest name & mobile number</span><div><button className="btn-secondary" type="button" onClick={() => setShowBookingForm(false)}>Cancel</button><button className="btn-primary" type="submit">Save booking <ArrowRight size={17} /></button></div></div>
        </form>
      </div>
    </div>}
    {showForm && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}><div className="checkin-modal"><div className="modal-header"><div><div className="small-eyebrow">GUEST REGISTRATION</div><h2>New check-in</h2><p>One guest can check into multiple rooms on this single page using “Add another room”.</p></div><button className="modal-close" onClick={() => setShowForm(false)} aria-label="Close"><X size={21} /></button></div><form onSubmit={saveCheckin}>
<div className="modal-body"><div className="form-section-label"><span>01</span> Guest information</div><div className="form-grid"><div className="field"><label>Mobile number <em>*</em></label><input type="tel" value={form.mobile} onChange={(e) => changeForm("mobile", e.target.value)} placeholder="Enter mobile number" required /></div><div className="field"><label>Full name <em>*</em></label><input value={form.name} onChange={(e) => changeForm("name", e.target.value)} placeholder="As shown on ID" required /></div></div>{returningName && <div className="returning-notice"><Sparkles size={17} /><span>Welcome back, <b>{returningName}!</b> We filled in their previous details. Please review them.</span></div>}<div className="form-grid"><div className="field"><label>ID type <em>*</em></label><select value={form.idType} onChange={(e) => changeForm("idType", e.target.value)}><option>Aadhaar Card</option><option>PAN Card</option><option>Passport</option><option>Driving License</option><option>Voter ID</option><option>National ID</option><option>Other</option></select></div><div className="field"><label>ID number <em>*</em></label><input value={form.idNumber} onChange={(e) => changeForm("idNumber", e.target.value)} placeholder="Enter ID number" required /></div><div className="field"><label>Date of birth</label><input type="date" value={form.dob} onChange={(e) => changeForm("dob", e.target.value)} /></div><div className="field"><label>Address</label><input value={form.address} onChange={(e) => changeForm("address", e.target.value)} placeholder="City, state or full address" /></div><div className="field"><label>Nationality <span className="optional-label">OPTIONAL</span></label><input value={form.nationality || ""} onChange={(e) => changeForm("nationality", e.target.value)} placeholder="Indian / foreigner / other" list="nationality-options-checkin" /></div></div><div className="form-section-label section-spaced"><span>02</span> ID & guest photos <span className="optional-label">OPTIONAL</span></div><p className="camera-help"><Camera size={16} /> Attach ID and the optional live photo using the <b>mobile camera link</b>, or upload existing photos.</p><div className="photo-grid"><label className={`photo-upload ${form.frontPhoto ? "has-photo" : ""}`}>{form.frontPhoto ? <img src={form.frontPhoto} alt="Front of ID" /> : <><ImagePlus size={25} /><b>Front of ID</b><small>Tap to upload ID photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}<input type="file" accept="image/*" capture="environment" onChange={(e) => uploadPhoto(e, "frontPhoto")} /></label><label className={`photo-upload ${form.backPhoto ? "has-photo" : ""}`}>{form.backPhoto ? <img src={form.backPhoto} alt="Back of ID" /> : <><Camera size={25} /><b>Back of ID</b><small>Tap to upload ID photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}<input type="file" accept="image/*" capture="environment" onChange={(e) => uploadPhoto(e, "backPhoto")} /></label><label className={`photo-upload ${form.livePhoto ? "has-photo" : ""}`}>{form.livePhoto ? <img src={form.livePhoto} alt="Guest live photo" /> : <><Camera size={25} /><b>Guest live photo</b><small>Optional · capture live guest photo</small><span className="camera-link"><Camera size={14} /> Use mobile camera</span></>}<input type="file" accept="image/*" capture="environment" onChange={(e) => uploadPhoto(e, "livePhoto")} /></label></div><button className="scan-button" type="button" onClick={scanId} disabled={ocrBusy || (!form.frontPhoto && !form.backPhoto)}><Sparkles size={17} />{ocrBusy ? "Reading ID card..." : "Auto-fill details from ID"}<span>OCR</span></button><p className="scan-hint">Free on-device AI OCR extracts Aadhaar, PAN, Passport, and Driving License details. Always verify with the guest.</p><div className="form-section-label section-spaced"><span>03</span> Stay details</div><div className="form-grid"><div className="field field-wide"><label>{checkinBookingRooms.length > 1 ? "Rooms included in this one check-in" : "Rooms for this one guest"} <em>*</em> {!checkinBookingId && <span className="optional-label">ADD MULTIPLE ROOMS ON THIS SAME PAGE</span>}</label>{checkinBookingRooms.length > 1 ? <div className="checkin-rooms-summary"><div>{checkinBookingRooms.map((room) => <span key={room}>Room {room}</span>)}</div><small>Completing this page will check the same guest into all {checkinBookingRooms.length} rooms together.</small></div> : checkinBookingId ? <select value={form.room} onChange={(e) => changeForm("room", e.target.value)} required><option value="">Select an available room</option>{availableRooms.map((room) => <option key={room} value={room}>Room {room}</option>)}</select> : <><div className="multi-room-list">{checkinRoomRows.map((room, index) => <div className="multi-room-row" key={index}><span className="multi-room-label"><BedDouble size={16} /> Room {index + 1}</span><select value={room} onChange={(e) => setDirectCheckinRoom(index, e.target.value)} required={index === 0} aria-label={`Check-in room ${index + 1}`}><option value="">Select available room</option>{availableRooms.filter((candidate) => candidate === room || !checkinRooms.includes(candidate)).map((candidate) => { const taken = Boolean(candidate && upcomingBookings.some((b) => bookingRooms(b).includes(candidate) && overlaps(bookingForm.arrival, bookingForm.departure, b.arrival, b.departure))); return <option key={candidate} value={candidate}>Room {candidate}{taken ? " (Booked on these dates)" : ""}</option>; })}</select>{checkinRoomRows.length > 1 && <button type="button" className="remove-room-btn" onClick={() => removeDirectCheckinRoom(index)}><X size={15} /> Remove</button>}</div>)}</div><button type="button" className="add-room-btn" onClick={addDirectCheckinRoom}><Plus size={16} /> Add another room</button><small>{selectedCheckinRooms.length ? `${selectedCheckinRooms.length} room${selectedCheckinRooms.length > 1 ? "s" : ""} selected for this one guest: ${selectedCheckinRooms.join(", ")}` : "Select Room 1, then use “Add another room” for Room 2, Room 3, and more — all on this single check-in page."}</small></>}</div><div className="field"><label>Check-in <em>*</em></label><input type="datetime-local" value={toLocalInput(form.checkIn)} onChange={(e) => changeForm("checkIn", new Date(e.target.value).toISOString())} required /></div><div className="field"><label>Expected check-out <em>*</em></label><input type="datetime-local" value={toLocalInput(form.checkOut)} onChange={(e) => changeForm("checkOut", new Date(e.target.value).toISOString())} required /></div><div className="field"><label>Purpose of visit <span className="optional-label">OPTIONAL</span></label><input value={form.purposeOfVisit} onChange={(e) => changeForm("purposeOfVisit", e.target.value)} placeholder="Tourism, business, family visit..." list="checkin-purpose-options" /></div><div className="field"><label>Advance payment (₹) <span className="optional-label">OPTIONAL</span></label><div className="money-input"><span>₹</span><input type="number" min="0" step="1" inputMode="decimal" value={form.advancePayment} onChange={(e) => changeForm("advancePayment", e.target.value)} placeholder="0" /></div><small>Leave blank if no advance was paid.</small></div></div><datalist id="checkin-purpose-options"><option value="Tourism" /><option value="Business" /><option value="Family visit" /><option value="Function / Event" /><option value="Medical" /><option value="Transit" /></datalist><datalist id="nationality-options-checkin"><option value="Indian" /><option value="Foreigner" /><option value="NRI" /><option value="Other" /></datalist></div><div className="modal-footer"><span><ShieldCheck size={16} /> Saved securely on this device</span><div><button className="btn-secondary" type="button" onClick={() => { setShowForm(false); setCheckinBookingId(""); setCheckinBookingRooms([]); setCheckinRooms([""]); }}>Cancel</button><button className="btn-primary" type="submit">{effectiveCheckinRoomCount > 1 ? `Complete check-in for ${effectiveCheckinRoomCount} rooms` : "Complete check-in"} <ArrowRight size={17} /></button></div></div></form></div></div>}
    {receiptPreview && (
      <div className="modal-backdrop receipt-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setReceiptPreview(null); }}>
        <div className="receipt-modal" role="dialog" aria-modal="true" aria-label="PDF receipt preview">
          <div className="modal-header receipt-modal-header">
            <div>
              <div className="small-eyebrow">PDF RECEIPT READY</div>
              <h2>{receiptPreview.receiptLabel === "ROOM BOOKING RECEIPT" ? "Booking receipt" : "Registration receipt"}</h2>
              <p>Single-page receipt — print it or download the PDF.</p>
            </div>
            <button className="modal-close" onClick={() => setReceiptPreview(null)} aria-label="Close"><X size={21} /></button>
          </div>

          <div className="receipt-modal-body">
            <div className="receipt-print-area">
              <div className="receipt-print-kicker">{receiptPreview.receiptLabel}</div>
              <h3>{receiptPreview.property.name}</h3>
              {receiptPreview.property.location && <p className="receipt-print-location">{receiptPreview.property.location}</p>}
              <div className="receipt-print-meta">
                <span>Receipt ID: {receiptPreview.stay.id.slice(0, 8).toUpperCase()}</span>
                <span>Status: {receiptPreview.statusLabel}</span>
              </div>
              <div className="receipt-print-columns">
                <section className="receipt-print-panel">
                  <h4>Guest Details</h4>
                  {[
                    ["Guest name", receiptPreview.stay.name],
                    ["Mobile number", receiptPreview.stay.mobile],
                    ["Nationality", receiptPreview.stay.nationality || "—"],
                    ["Date of birth", receiptPreview.stay.dob || "—"],
                    ["ID type", receiptPreview.stay.idType],
                    ["ID number", receiptPreview.stay.idNumber],
                    ["Address", receiptPreview.stay.address || "—"],
                    ["Room number", receiptPreview.stay.room],
                    ["Check-in / Arrival", `${fmtDate(receiptPreview.stay.checkIn)} · ${fmtTime(receiptPreview.stay.checkIn)}`],
                    ["Check-out / Departure", `${fmtDate(receiptPreview.stay.checkOut)} · ${fmtTime(receiptPreview.stay.checkOut)}`],
                    ["Purpose of visit", receiptPreview.stay.purposeOfVisit || "—"],
                    ["Advance payment", fmtMoney(receiptPreview.stay.advancePayment)],
                    ["Status", receiptPreview.statusLabel],
                  ].map(([label, value]) => (
                    <div className="receipt-print-row" key={label}><span>{label}</span><strong>{value}</strong></div>
                  ))}
                </section>
                <section className="receipt-print-panel">
                  <h4>Attached ID Copy</h4>
                  {(receiptPreview.stay.frontPhoto || receiptPreview.stay.backPhoto || receiptPreview.stay.livePhoto) ? (
                    <div className="receipt-print-photos">
                      {receiptPreview.stay.frontPhoto && <figure><img src={receiptPreview.stay.frontPhoto} alt="Front of ID" /><figcaption>Front of ID</figcaption></figure>}
                      {receiptPreview.stay.backPhoto && <figure><img src={receiptPreview.stay.backPhoto} alt="Back of ID" /><figcaption>Back of ID</figcaption></figure>}
                      {receiptPreview.stay.livePhoto && <figure><img src={receiptPreview.stay.livePhoto} alt="Guest live photo" /><figcaption>Guest live photo</figcaption></figure>}
                    </div>
                  ) : <p className="receipt-print-empty">No ID copy attached. ID photos captured during booking/check-in will appear here.</p>}
                </section>
              </div>
              <p className="receipt-print-thanks">Thank you for staying with us. Please keep this receipt for your records.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="receipt-print-logo" src={LOGONEW_IMAGE} alt="StarTech Solutions" />
            </div>
          </div>

          <div className="modal-footer receipt-modal-actions">
            <button className="btn-secondary" type="button" onClick={printReceiptPreview}><Printer size={17} /> Print</button>
            <button className="btn-primary" type="button" onClick={downloadReceiptPreview}><Download size={17} /> Download PDF</button>
            <button className="btn-secondary" type="button" onClick={() => setReceiptPreview(null)}>Done</button>
          </div>
        </div>
      </div>
    )}
    {selectedBooking && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedBooking(null); }}>
      <div className="details-modal booking-details-modal">
        <div className="modal-header"><div><div className="small-eyebrow">ADVANCE BOOKING</div><h2>Booking details</h2></div><button className="modal-close" onClick={() => setSelectedBooking(null)} aria-label="Close"><X size={21} /></button></div>
        <div className="details-body">
          <div className="detail-person"><span className="avatar avatar-lavender">{initials(selectedBooking.name)}</span><div><h3>{selectedBooking.name}</h3><p>{selectedBooking.mobile}</p></div><span className={`status-pill booking-status-${selectedBooking.status}`}><i />{selectedBooking.status === "booked" ? "Booked" : selectedBooking.status === "checked-in" ? "Checked in" : "Cancelled"}</span></div>
          <a className="call-guest-card" href={phoneHref(selectedBooking.mobile)}><span><PhoneCall size={20} /></span><span><b>Call {selectedBooking.name}</b><small>{selectedBooking.mobile}</small></span><ArrowRight size={17} /></a>
          <div className="detail-grid">
            {[["Room(s)", bookingRooms(selectedBooking).join(", ")], ["Nationality", selectedBooking.nationality || "Not provided"], ["Guests", String(selectedBooking.guests)], ["Arrival", `${fmtDate(selectedBooking.arrival)} at ${fmtTime(selectedBooking.arrival)}`], ["Departure", `${fmtDate(selectedBooking.departure)} at ${fmtTime(selectedBooking.departure)}`], ["Purpose of visit", selectedBooking.purposeOfVisit || "Not provided"], ["Advance payment", fmtMoney(selectedBooking.advancePayment)], ["Booked by", selectedBooking.createdBy], ["Booking created", fmtDate(selectedBooking.createdAt)]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}
          </div>
          <div className="booking-room-list">
            <small>Reserved rooms — check in all rooms together, or use a room button only if needed</small>
            {bookingRooms(selectedBooking).map((room) => {
              const checkedIn = checkedInRoomsForBooking(selectedBooking).has(room);
              return <div className="booking-room-row" key={room}><span><BedDouble size={17} /> Room {room}</span><span className={`status-pill ${checkedIn ? "booking-status-checked-in" : "booking-status-booked"}`}><i />{checkedIn ? "Checked in" : "Reserved"}</span>{selectedBooking.status === "booked" && !checkedIn && <button className="btn-primary compact-action" onClick={() => openBookingCheckin(selectedBooking, room)}><Check size={15} /> Check-in Room {room}</button>}</div>;
            })}
          </div>
          {(selectedBooking.frontPhoto || selectedBooking.backPhoto || selectedBooking.livePhoto) && <><div className="booking-id-heading"><Camera size={17} /><span>Attached guest ID & photos</span></div><div className="detail-photos">{selectedBooking.frontPhoto && <img src={selectedBooking.frontPhoto} alt="Front of guest ID" />}{selectedBooking.backPhoto && <img src={selectedBooking.backPhoto} alt="Back of guest ID" />}{selectedBooking.livePhoto && <img src={selectedBooking.livePhoto} alt="Guest live photo" />}</div></>}
          {selectedBooking.notes && <div className="booking-notes"><small>Booking notes</small><p>{selectedBooking.notes}</p></div>}
        </div>
        <div className="details-footer booking-details-footer">
          <a className="btn-secondary call-button" href={phoneHref(selectedBooking.mobile)}><PhoneCall size={17} /> Call {selectedBooking.name.split(" ")[0]}</a>
          {selectedBooking.status === "booked" && <button className="btn-secondary danger-action" onClick={() => cancelBooking(selectedBooking)}>{checkedInRoomsForBooking(selectedBooking).size ? "Cancel remaining rooms" : "Cancel booking"}</button>}
          {selectedBooking.status === "booked" && <button className="btn-primary" onClick={() => bookingRooms(selectedBooking).filter((room) => !checkedInRoomsForBooking(selectedBooking).has(room)).length > 1 ? openAllBookingCheckin(selectedBooking) : openBookingCheckin(selectedBooking)}><Check size={17} /> {bookingRooms(selectedBooking).filter((room) => !checkedInRoomsForBooking(selectedBooking).has(room)).length > 1 ? "Check in all rooms" : "Check-in room"}</button>}
        </div>
      </div>
    </div>}
    {selectedStay && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedStay(null); }}><div className="details-modal"><div className="modal-header"><div><div className="small-eyebrow">REGISTRATION DETAILS</div><h2>Guest details</h2></div><button className="modal-close" onClick={() => setSelectedStay(null)}><X size={21} /></button></div><div className="details-body"><div className="detail-person"><span className="avatar avatar-mint">{initials(selectedStay.name)}</span><div><h3>{selectedStay.name}</h3><p>{selectedStay.mobile}</p></div><span className={`status-pill ${selectedStay.status === "active" ? "status-active" : "status-done"}`}><i />{selectedStay.status === "active" ? "Checked in" : "Checked out"}</span></div><a className="call-guest-card" href={phoneHref(selectedStay.mobile)}><span><PhoneCall size={20} /></span><span><b>Call {selectedStay.name}</b><small>{selectedStay.mobile}</small></span><ArrowRight size={17} /></a><div className="detail-grid">{[["Room", selectedStay.room], ["Nationality", selectedStay.nationality || "Not provided"], ["ID type", selectedStay.idType], ["ID number", selectedStay.idNumber], ["Date of birth", selectedStay.dob || "Not provided"], ["Check-in", `${fmtDate(selectedStay.checkIn)} at ${fmtTime(selectedStay.checkIn)}`], ["Check-out", `${fmtDate(selectedStay.checkOut)} at ${fmtTime(selectedStay.checkOut)}`], ["Purpose of visit", selectedStay.purposeOfVisit || "Not provided"], ["Advance payment", fmtMoney(selectedStay.advancePayment)], ["Address", selectedStay.address || "Not provided"], ["Registered by", selectedStay.createdBy]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>{(selectedStay.frontPhoto || selectedStay.backPhoto || selectedStay.livePhoto) && <div className="detail-photos">{selectedStay.frontPhoto && <img src={selectedStay.frontPhoto} alt="Front of ID" />}{selectedStay.backPhoto && <img src={selectedStay.backPhoto} alt="Back of ID" />}{selectedStay.livePhoto && <img src={selectedStay.livePhoto} alt="Guest live photo" />}</div>}</div><div className="details-footer"><button className="btn-secondary" onClick={() => downloadReceipt(selectedStay)}><Download size={17} /> Download PDF</button><button className="btn-secondary" onClick={() => void shareReceipt(selectedStay)}><Share2 size={17} /> Share PDF</button>{selectedStay.status === "active" && <button className="btn-primary" onClick={() => checkout(selectedStay)}><Check size={17} /> Check out guest</button>}</div></div></div>}
    {showTeamForm && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowTeamForm(false); setEditingAccountId(null); } }}><div className="small-modal"><div className="modal-header"><div><div className="small-eyebrow">{isSuperAdmin ? "USER MANAGEMENT" : "TEAM ACCESS"}</div><h2>{editingAccountId ? "Edit user / Reset password" : isSuperAdmin ? "Add User" : "Add team member"}</h2></div><button className="modal-close" onClick={() => { setShowTeamForm(false); setEditingAccountId(null); }}><X size={21} /></button></div><form onSubmit={saveStaff}>
<div className="small-modal-body"><div className="field"><label>Full name</label><input required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} placeholder="e.g. Jamie Lee" /></div><div className="field"><label>Username / User ID</label><input required value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} placeholder="e.g. jamie" /></div><div className="field"><label>Password {editingAccountId ? <span className="optional-label">LEAVE BLANK TO KEEP</span> : <em>*</em>}</label><input required={!editingAccountId} minLength={6} type="password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} placeholder={editingAccountId ? "Keep current password" : "At least 6 characters"} /></div><div className="form-grid modal-two-col"><div className="field"><label>Recovery email <span className="optional-label">OPTIONAL</span></label><input type="email" value={staffForm.recoveryEmail} onChange={(e) => setStaffForm({ ...staffForm, recoveryEmail: e.target.value })} placeholder="recovery@example.com" /></div><div className="field"><label>Mobile <span className="optional-label">OPTIONAL</span></label><input type="tel" value={staffForm.mobile} onChange={(e) => setStaffForm({ ...staffForm, mobile: e.target.value })} placeholder="9876543210" /></div></div><div className="field"><label>{isSuperAdmin ? "Assign under Client / Property" : "Assigned property"}</label><select value={staffForm.propertyId} onChange={(e) => setStaffForm({ ...staffForm, propertyId: e.target.value })}>{visibleProperties.map((p) => { const clientAdmin = data.accounts.find((acc) => acc.role === "client" && acc.propertyId === p.id); return <option key={p.id} value={p.id}>{p.name}{clientAdmin ? ` — Admin: ${clientAdmin.name} (@${clientAdmin.username})` : ""}</option>; })}</select></div></div><div className="modal-footer"><button className="btn-secondary" type="button" onClick={() => { setShowTeamForm(false); setEditingAccountId(null); }}>Cancel</button><button className="btn-primary" type="submit">{editingAccountId ? "Save / Reset Password" : "Create account"} <ArrowRight size={17} /></button></div></form></div></div>}
    {showPropertyForm && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowPropertyForm(false); }}><div className="small-modal"><div className="modal-header"><div><div className="small-eyebrow">GROW YOUR WORKSPACE</div><h2>Add a property</h2></div><button className="modal-close" onClick={() => setShowPropertyForm(false)}><X size={21} /></button></div><form onSubmit={addProperty}>
<div className="small-modal-body"><div className="field"><label>Property name</label><input required value={propertyForm.name} onChange={(e) => setPropertyForm({ ...propertyForm, name: e.target.value })} placeholder="e.g. Mountain View Lodge" /></div><div className="field"><label>Location</label><input required value={propertyForm.location} onChange={(e) => setPropertyForm({ ...propertyForm, location: e.target.value })} placeholder="City, region" /></div><div className="field"><label>Room numbers</label><textarea required rows={3} value={propertyForm.rooms} onChange={(e) => setPropertyForm({ ...propertyForm, rooms: e.target.value })} placeholder="101, 102, 103, 104" /></div><div className="field"><label>Admin email</label><input type="email" required value={propertyForm.adminEmail} onChange={(e) => setPropertyForm({ ...propertyForm, adminEmail: e.target.value })} placeholder="admin@example.com" /></div></div><div className="modal-footer"><button className="btn-secondary" type="button" onClick={() => setShowPropertyForm(false)}>Cancel</button><button className="btn-primary" type="submit">Add property <ArrowRight size={17} /></button></div></form></div></div>}
    {showClientForm && isSuperAdmin && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowClientForm(false); setEditingClientId(null); } }}>
      <div className="small-modal client-modal">
        <div className="modal-header"><div><div className="small-eyebrow">ADMIN & CLIENT PORTAL SETUP</div><h2>{editingClientId ? "View / Edit Client" : "Add Client"}</h2><p>{editingClientId ? "Update the property and Client App login details." : "Create a property portal and Client App login."}</p></div><button className="modal-close" onClick={() => { setShowClientForm(false); setEditingClientId(null); }} aria-label="Close"><X size={21} /></button></div>
        <form onSubmit={saveClient}>

          <div className="small-modal-body">
            <div className="field"><label>Client / Property name</label><input required value={clientForm.propertyName} onChange={(e) => setClientForm({ ...clientForm, propertyName: e.target.value })} placeholder="e.g. Mountain View Lodge" /></div>
            <div className="field"><label>Location</label><input required value={clientForm.location} onChange={(e) => setClientForm({ ...clientForm, location: e.target.value })} placeholder="City, region" /></div>
            <div className="field"><label>Client owner / manager name</label><input required value={clientForm.ownerName} onChange={(e) => setClientForm({ ...clientForm, ownerName: e.target.value })} placeholder="e.g. Rahul Sharma" /></div>
            <div className="form-grid modal-two-col">
              <div className="field"><label>Client App username / User ID</label><input required value={clientForm.username} onChange={(e) => setClientForm({ ...clientForm, username: e.target.value })} placeholder="e.g. mountainview" /></div>
              <div className="field"><label>Client App password {editingClientId && <span className="optional-label">LEAVE BLANK TO KEEP</span>}</label><input required={!editingClientId} minLength={6} type="password" value={clientForm.password} onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })} placeholder={editingClientId ? "Keep current password" : "At least 6 characters"} /></div>
            </div>
            <div className="form-grid modal-two-col">
              <div className="field"><label>Client admin email</label><input type="email" required value={clientForm.adminEmail} onChange={(e) => setClientForm({ ...clientForm, adminEmail: e.target.value })} placeholder="owner@property.com" /></div>
              <div className="field"><label>Recovery email</label><input type="email" value={clientForm.recoveryEmail} onChange={(e) => setClientForm({ ...clientForm, recoveryEmail: e.target.value })} placeholder="Defaults to admin email" /></div>
            </div>
            <div className="field"><label>Client mobile</label><input type="tel" value={clientForm.mobile} onChange={(e) => setClientForm({ ...clientForm, mobile: e.target.value })} placeholder="9876543210" /></div>
            <div className="field"><label>Room numbers</label><textarea required rows={3} value={clientForm.rooms} onChange={(e) => setClientForm({ ...clientForm, rooms: e.target.value })} placeholder="101, 102, 103, 104" /><small>Separate room numbers with commas. The client can change rooms later in Client App settings.</small></div>
          </div>
          <div className="modal-footer"><button className="btn-secondary" type="button" onClick={() => { setShowClientForm(false); setEditingClientId(null); }}>Cancel</button><button className="btn-primary" type="submit">{editingClientId ? "Save client changes" : "Create Client Portal"} <ArrowRight size={17} /></button></div>
        </form>
      </div>
    </div>}
    {installModal}
  </div>;
}



















