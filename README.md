# StarTech — Unified Hospitality Guest Register PWA

Offline-first Progressive Web App (PWA) for homestays, lodges, hotels, and dormitories to replace traditional manual paper guest registers.

Built as **one unified installable web application** combining three role-based workspaces behind a pop-up role selector on the sign-in screen:

1. **Client App (Owner / Manager)** — Manage property details, room numbers, bookings, guest records, and reception staff accounts.
2. **User App (Reception Staff)** — Daily front-desk operations: multi-room check-ins, advance bookings, live room status, guest lookup, tap-to-call, ID OCR, and PDF receipts.
3. **Admin Portal (Client Setup)** — Create and manage client properties, owner logins, and system-wide users.

---

## Key Features

- **Offline-First PWA**: Installable on Android, iPhone/iPad (Safari → *Add to Home Screen*), and desktop browsers via `manifest.webmanifest` and `sw.js`. Stores guest data and photos locally in IndexedDB and syncs metadata to PostgreSQL (`/api/sync`) when online.
- **Pop-Up Role Selection & Auth**: Role picker modal on sign-in with role-scoped dashboards, menus, permissions, and email-based account recovery.
- **On-Device AI / OCR ID Scanner**: Client-side `Tesseract.js` preprocessing and parser for Aadhaar, PAN, Passport, and Driving License cards with full manual edit fallback.
- **Multi-Room Check-In & Advance Bookings**: Book or check in one or multiple rooms for a single guest, with returning-guest auto-fill by mobile number, optional nationality, purpose of visit, advance payment (₹), front/back ID photos, and optional live guest photo.
- **PDF Receipts & Admin Emailing**: Generates downloadable/shareable PDF registration receipts (including attached ID/live photos) named by property and timestamp, with optional Resend email delivery or `mailto:` fallback.

---

## Demo Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Client App** (Owner / Manager) | `admin` | `admin123` |
| **User App** (Reception Staff) | `reception` | `staff123` |
| **Admin Portal** (Client Setup) | `STARTECH77` | `Nandi@2043` |

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS + StarTech custom theme (`src/app/globals.css`, `src/app/brand.css`)
- **Offline Storage**: IndexedDB (`idb`) + Service Worker (`public/sw.js`)
- **Cloud Sync Database**: PostgreSQL + Drizzle ORM (`src/db/schema.ts`)
- **OCR & PDF**: `tesseract.js` + `jspdf`

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` in `.env` to point to your PostgreSQL database, then push the Drizzle schema:
   ```bash
   npx drizzle-kit push
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Production build**
   ```bash
   npm run build
   npm start
   ```
