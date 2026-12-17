export type AppRole = "user" | "client" | "admin";

export interface SavedDeviceCredentials {
  role: "user" | "client";
  userId: string;
  password: string;
  rememberOnDevice: boolean;
  savedAt: string;
}

const DEVICE_CRED_KEY = "startech_device_credentials_v1";
const ACTIVE_SESSION_KEY = "startech_active_role_session_v1";

export function loadDeviceCredentials(): SavedDeviceCredentials | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEVICE_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDeviceCredentials;
    if (!parsed?.rememberOnDevice || !parsed?.userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDeviceCredentials(creds: SavedDeviceCredentials | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!creds || !creds.rememberOnDevice) {
      window.localStorage.removeItem(DEVICE_CRED_KEY);
      return;
    }
    window.localStorage.setItem(DEVICE_CRED_KEY, JSON.stringify(creds));
  } catch {
    // Ignore storage errors in restricted modes
  }
}

export function setActiveRoleSession(role: AppRole, userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      ACTIVE_SESSION_KEY,
      JSON.stringify({ role, userId, at: new Date().toISOString() })
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearActiveRoleSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAdminSurfaceClass(role: AppRole | null): string {
  return role === "admin" ? "bg-rose-50 text-rose-950" : "bg-white text-neutral-900";
}
