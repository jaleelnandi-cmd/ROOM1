import type { CSSProperties } from "react";
import { getAdminSurfaceClass, type AppRole } from "./role-session";

export function getPortalContainerProps(role: AppRole | null): {
  className: string;
  style: CSSProperties;
} {
  if (role === "admin") {
    return {
      className: getAdminSurfaceClass("admin"),
      style: {
        backgroundColor: "#fff1f2",
        color: "#4c0519",
      },
    };
  }

  return {
    className: getAdminSurfaceClass(role),
    style: {},
  };
}
